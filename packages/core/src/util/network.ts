// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 SUPER SOLUTION LABS INC

export interface NetworkLink { a: number; b: number; weight: number }
export interface NetworkBox {
  /** Half the width of the room a node takes (its circle and its name). */
  halfW: number
  /** Room above the node's centre, and below it, that no other node may take. */
  top: number
  bottom: number
}
export interface NetworkMargin { left: number; right: number; top: number; bottom: number }

/** Iterations of the spring step, and the cap on rounds of pushing apart. Part of the algorithm: ports use the same. */
export const NETWORK_ITERATIONS = 300
export const NETWORK_SEPARATE_ROUNDS = 400

/**
 * Where the nodes of a network go: springs, with no random numbers, no trigonometry and no clock, so the same input always
 * gives the same picture and a port (Go, Python) gives the same numbers. Only `+ - * /` and square roots (each exact in IEEE
 * doubles) are used, in this order. `n` nodes are numbered 0..n-1 in the order they first appear in the data; `links` name
 * two of them (`a !== b`) and carry a weight above 0. The exact algorithm:
 *
 * 1. `n = 0`: no points. `n = 1`: the middle, `(w / 2, h / 2)`.
 * 2. Start on a grid in node order: `cols = ceil(sqrt(n))`, `rows = ceil(n / cols)`, node `i` at
 *    `x = w * (i % cols + 0.5) / cols`, `y = h * (floor(i / cols) + 0.5) / rows`. `cx = w / 2`, `cy = h / 2`.
 * 3. `K = sqrt(w * h / n) * 0.8`. `top` (the largest weight) is `max(weights)`; a link pulls with `k = 0.6 + (weight / top) * 0.6`.
 * 4. `NETWORK_ITERATIONS` rounds, round `it` having the step limit `t_it` (`t_0 = 50`, then `t = max(1, t * 0.985)` after each
 *    round). In a round every force is added up before any node moves, as follows. Every pair `i < j` pushes apart: with
 *    `e = p_i - p_j` (`e = (0.01 * (i + 1), 0.01 * (i + 1))` when the two are on the same point), `d = sqrt(ex * ex + ey * ey)`,
 *    `f = K * K / d`: `disp_i += e / d * f`, `disp_j -= e / d * f`. Every link pulls its ends together, pairs taken in link
 *    order: `e = p_a - p_b`, `d = max(1, sqrt(ex * ex + ey * ey))`, `f = d * d / K * k`: `disp_a -= e / d * f`, `disp_b += e / d * f`.
 *    Then every node, in order, is pulled to the middle (`disp += (c - p) * 0.6`) and moves: `d = max(1, |disp|)`,
 *    `p += disp / d * min(d, t)`.
 * 5. Every point is kept inside `margin` (`x` from `left` to `w - right`, `y` from `top` to `h - bottom`; if the box is
 *    smaller than the margins the lower bound wins).
 * 6. Nodes are pushed apart until no two boxes touch (at most `NETWORK_SEPARATE_ROUNDS` rounds, stopping after a round that
 *    moved none): for every pair `i < j`, `ox = 2 * halfW + 6 - |x_i - x_j|`, `oy = top + bottom + 6 - |y_i - y_j|`; when
 *    both are above 0 and `ox < oy`, with `s = -1` when `x_i <= x_j` and `1` otherwise, `x_i += s * ox / 2` and `x_j -= s * ox / 2`;
 *    otherwise the same with `y`, `oy` and `y_i <= y_j`. After each round the points are kept inside the margin again.
 * 7. Each coordinate is rounded to 2 decimals (`Math.round(v * 100) / 100`).
 */
export function networkLayout(n: number, links: readonly NetworkLink[], w: number, h: number, box: NetworkBox, margin: NetworkMargin): [number, number][] {
  if (n <= 0) return []
  if (n === 1) return [[round2(w / 2), round2(h / 2)]]
  const cx = w / 2
  const cy = h / 2
  const cols = Math.ceil(Math.sqrt(n))
  const rows = Math.ceil(n / cols)
  const px = new Array<number>(n)
  const py = new Array<number>(n)
  for (let i = 0; i < n; i++) {
    px[i] = (w * ((i % cols) + 0.5)) / cols
    py[i] = (h * (Math.floor(i / cols) + 0.5)) / rows
  }
  const K = Math.sqrt((w * h) / n) * 0.8
  let top = 0
  for (const l of links) if (l.weight > top) top = l.weight
  const pull = links.map(l => 0.6 + (l.weight / (top || 1)) * 0.6)
  let t = 50
  for (let it = 0; it < NETWORK_ITERATIONS; it++) {
    const dx = new Array<number>(n).fill(0)
    const dy = new Array<number>(n).fill(0)
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        let ex = px[i] - px[j]
        let ey = py[i] - py[j]
        if (ex === 0 && ey === 0) { ex = 0.01 * (i + 1); ey = 0.01 * (i + 1) }
        const d = Math.sqrt(ex * ex + ey * ey)
        const f = (K * K) / d
        dx[i] += (ex / d) * f
        dy[i] += (ey / d) * f
        dx[j] -= (ex / d) * f
        dy[j] -= (ey / d) * f
      }
    }
    links.forEach((l, q) => {
      const ex = px[l.a] - px[l.b]
      const ey = py[l.a] - py[l.b]
      const d = Math.max(1, Math.sqrt(ex * ex + ey * ey))
      const f = ((d * d) / K) * pull[q]
      dx[l.a] -= (ex / d) * f
      dy[l.a] -= (ey / d) * f
      dx[l.b] += (ex / d) * f
      dy[l.b] += (ey / d) * f
    })
    for (let i = 0; i < n; i++) {
      dx[i] += (cx - px[i]) * 0.6
      dy[i] += (cy - py[i]) * 0.6
      const d = Math.max(1, Math.sqrt(dx[i] * dx[i] + dy[i] * dy[i]))
      const step = Math.min(d, t)
      px[i] += (dx[i] / d) * step
      py[i] += (dy[i] / d) * step
    }
    t = Math.max(1, t * 0.985)
  }
  const keep = (): void => {
    for (let i = 0; i < n; i++) {
      px[i] = Math.max(margin.left, Math.min(w - margin.right, px[i]))
      py[i] = Math.max(margin.top, Math.min(h - margin.bottom, py[i]))
    }
  }
  keep()
  for (let round = 0; round < NETWORK_SEPARATE_ROUNDS; round++) {
    let moved = false
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        const ox = box.halfW * 2 + 6 - Math.abs(px[i] - px[j])
        const oy = box.top + box.bottom + 6 - Math.abs(py[i] - py[j])
        if (ox <= 0 || oy <= 0) continue
        moved = true
        if (ox < oy) {
          const s = px[i] <= px[j] ? -1 : 1
          px[i] += (s * ox) / 2
          px[j] -= (s * ox) / 2
        } else {
          const s = py[i] <= py[j] ? -1 : 1
          py[i] += (s * oy) / 2
          py[j] -= (s * oy) / 2
        }
      }
    }
    keep()
    if (!moved) break
  }
  return px.map((x, i) => [round2(x), round2(py[i])])
}

const round2 = (v: number): number => Math.round(v * 100) / 100
