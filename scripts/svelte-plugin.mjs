// SPDX-License-Identifier: Apache-2.0
// Copyright 2026 SUPER SOLUTION LABS INC
// Compiles `.svelte` files for the examples build. Published components ship as source: the app compiles them.
import { readFile } from 'node:fs/promises'
import { compile } from 'svelte/compiler'

export const sveltePlugin = {
  name: 'svelte',
  setup (build) {
    build.onLoad({ filter: /\.svelte$/ }, async ({ path }) => {
      const { js } = compile(await readFile(path, 'utf8'), { filename: path, css: 'injected' })
      return { contents: js.code, loader: 'js' }
    })
  }
}
