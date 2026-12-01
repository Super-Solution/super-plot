import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { chartCatalog, validatePlot } from '../../packages/core/src'

// docs/SPEC.md is generated; its examples are what a reader copies, so each must be a whole, valid spec.
describe('docs/SPEC.md examples', () => {
  const text = readFileSync(new URL('../../docs/SPEC.md', import.meta.url), 'utf8')
  const blocks = [...text.matchAll(/^## `([^`]+)`[^\n]*\n[\s\S]*?```json\n([\s\S]*?)\n```/gm)].map(m => ({ type: m[1]!, json: m[2]! }))

  it('has an example for every chart type', () => {
    expect(blocks.map(b => b.type).sort()).toEqual(chartCatalog().map(c => c.type).sort())
  })

  it('each example is complete JSON and a valid spec', () => {
    for (const b of blocks) {
      let spec: unknown
      expect(() => { spec = JSON.parse(b.json) }, `${b.type} example is cut off`).not.toThrow()
      const r = validatePlot(spec)
      expect(r.ok, `${b.type}: ${JSON.stringify((r as { issues?: unknown }).issues)}`).toBe(true)
    }
  })
})
