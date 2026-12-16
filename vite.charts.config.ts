import { defineConfig, type Plugin } from 'vite'
import { resolve } from 'node:path'
import { transform } from 'esbuild'

/**
 * charts 子包独立构建配置（在主库构建之后运行，emptyOutDir:false 保留主产物）。
 *
 * 为什么不并进 vite.config.ts 的多入口：
 *  - 主入口 index 必须保持「单一全量产物」（dist/index.js 内联 core/tokens/组件）；
 *    若把 charts 作为同一次多入口构建的第二个 entry，Rollup 会把共享的 core/tokens 拆成独立 chunk，
 *    导致主入口不再是单文件、引入变成多次请求。
 *  - 独立构建让 dist/charts/index.js 自包含（内联一份 core + tokens + 全部图表组件），
 *    `import '@xie-work/xie-ui/charts'` 一次引入零额外请求；令牌与全局样式经 globalThis 标记跨产物幂等。
 *  - 类型声明仍由主构建的 vite-plugin-dts(include:['src']) 统一产出到 dist/charts/，这里不重复跑 dts。
 */
function fullEsMinify(): Plugin {
  return {
    name: 'xie:full-es-minify',
    apply: 'build',
    renderChunk: {
      order: 'post',
      async handler(code) {
        const r = await transform(code, {
          minify: true,
          target: 'es2022',
          format: 'esm',
          legalComments: 'none',
          sourcemap: true,
          sourcefile: 'charts-index.js',
        })
        return { code: r.code, map: r.map }
      },
    },
  }
}

export default defineConfig({
  plugins: [fullEsMinify()],
  build: {
    target: 'es2022',
    outDir: 'dist',
    emptyOutDir: false,
    minify: 'esbuild',
    cssMinify: 'esbuild',
    sourcemap: true,
    lib: {
      entry: { 'charts/index': resolve(__dirname, 'src/charts/index.ts') },
      formats: ['es'],
      fileName: (_format, entryName) => `${entryName}.js`,
    },
  },
})
