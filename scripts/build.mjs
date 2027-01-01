// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 SUPER SOLUTION LABS INC
import { build } from 'esbuild'
import { execFileSync } from 'node:child_process'
import { createRequire } from 'node:module'
import { copyFileSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { packages } from './packages.mjs'

// Run the repo's own TypeScript through node: `npx` is `npx.cmd` on Windows and cannot be spawned without a shell.
const tsc = createRequire(import.meta.url).resolve('typescript/bin/tsc')

/** Every source module of a package (`.d.ts` files excluded). */
function sources(dir) {
  const out = []
  for (const f of readdirSync(dir)) {
    const p = join(dir, f)
    if (statSync(p).isDirectory()) out.push(...sources(p))
    else if (/\.tsx?$/.test(f) && !f.endsWith('.d.ts')) out.push(p)
  }
  return out
}

const noDts = process.argv.includes('--no-dts')
for (const p of packages) {
  rmSync(join(p.dir, 'dist'), { recursive: true, force: true })
  // One output file per source module, not a bundle: the user's bundler then sees the same files as the sources,
  // so `sideEffects` and tree shaking drop what a page does not import, and a dynamic `import()` (the canvas,
  // WebGL, navigator, toolbar, map-control and transition code) stays its own chunk in the user's build.
  await build({
    entryPoints: sources(join(p.dir, 'src')),
    outdir: join(p.dir, 'dist'),
    outbase: join(p.dir, 'src'),
    bundle: false,
    format: 'esm',
    target: 'es2022',
    platform: 'neutral',
    jsx: 'automatic',
    sourcemap: true,
    logLevel: 'warning'
  })
  if (p.global) {
    await build({ entryPoints: [join(p.dir, p.global)], outfile: join(p.dir, 'dist/super-plot.global.js'), bundle: true, format: 'iife', target: 'es2020', platform: 'browser', minify: true, logLevel: 'warning' })
  }
  // Svelte components ship as source (the app compiles them), each with its hand-written types.
  for (const f of readdirSync(join(p.dir, 'src'))) if (f.endsWith('.svelte') || f.endsWith('.svelte.d.ts')) copyFileSync(join(p.dir, 'src', f), join(p.dir, 'dist', f))
  if (!noDts) execFileSync(process.execPath, [tsc, '-p', join(p.dir, 'tsconfig.build.json')], { stdio: 'inherit' })
  // The JavaScript imports `./X.svelte`; a declaration has to say `./X.svelte.js`, or a consumer with
  // moduleResolution node16 cannot find `X.svelte.d.ts`.
  if (!noDts) for (const f of readdirSync(join(p.dir, 'dist')).filter(f => f.endsWith('.d.ts'))) {
    const file = join(p.dir, 'dist', f)
    writeFileSync(file, readFileSync(file, 'utf8').replace(/((?:from|import\()\s*['"]\.[^'"]*\.svelte)(?=['"])/g, '$1.js'))
  }
  console.log(`built ${p.name}`)
}
