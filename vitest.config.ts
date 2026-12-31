import { defineConfig } from 'vitest/config'
import { fileURLToPath } from 'node:url'

// Some tests read formatted text ("1,234.5", "Jan 10, 2026"). The library formats in the host's locale on purpose, so the
// test processes start in a fixed one; a developer whose machine is set to Turkish or Arabic would otherwise see failures.
process.env.LC_ALL = 'en_US.UTF-8'
process.env.LANG = 'en_US.UTF-8'

const p = (s: string): string => fileURLToPath(new URL(s, import.meta.url))

export default defineConfig({
  resolve: {
    alias: {
      '@supersolutions/super-plot-core/transforms': p('./packages/core/src/transforms.ts'),
      '@supersolutions/super-plot-core/canvas': p('./packages/core/src/canvas.ts'),
      '@supersolutions/super-plot-core/view': p('./packages/core/src/view.ts'),
      '@supersolutions/super-plot-core/charts/basic': p('./packages/core/src/groups/basic.ts'),
      '@supersolutions/super-plot-core/charts/business': p('./packages/core/src/groups/business.ts'),
      '@supersolutions/super-plot-core/charts/stats': p('./packages/core/src/groups/stats.ts'),
      '@supersolutions/super-plot-core/charts/maps': p('./packages/core/src/groups/maps.ts'),
      '@supersolutions/super-plot-core/charts/hierarchy': p('./packages/core/src/groups/hierarchy.ts'),
      '@supersolutions/super-plot-core/charts/3d': p('./packages/core/src/groups/3d.ts'),
      '@supersolutions/super-plot-core/charts/text': p('./packages/core/src/groups/text.ts'),
      '@supersolutions/super-plot-core/tools': p('./packages/core/src/tools.ts'),
      '@supersolutions/super-plot-core/adapters': p('./packages/core/src/adapters.ts'),
      '@supersolutions/super-plot-core/base': p('./packages/core/src/base.ts'),
      '@supersolutions/super-plot-core/charts': p('./packages/core/src/charts.ts'),
      '@supersolutions/super-plot-core': p('./packages/core/src/index.ts'),
      '@supersolutions/super-plot-web/element': p('./packages/bindings/web/src/element-entry.ts'),
      '@supersolutions/super-plot-web/base': p('./packages/bindings/web/src/base.ts'),
      '@supersolutions/super-plot-web': p('./packages/bindings/web/src/index.ts'),
      '@supersolutions/super-plot-react/base': p('./packages/bindings/react/src/base.tsx'),
      '@supersolutions/super-plot-react': p('./packages/bindings/react/src/index.tsx'),
      '@supersolutions/super-plot-vue/base': p('./packages/bindings/vue/src/base.ts'),
      '@supersolutions/super-plot-vue': p('./packages/bindings/vue/src/index.ts'),
      '@supersolutions/super-plot-solid/base': p('./packages/bindings/solid/src/base.ts'),
      '@supersolutions/super-plot-solid': p('./packages/bindings/solid/src/index.ts'),
      '@supersolutions/super-plot-chat-plugin': p('./packages/integrations/chat-plugin/src/index.ts')
    }
  },
  test: { include: ['tests/**/*.test.{ts,tsx}'], environment: 'node' }
})
