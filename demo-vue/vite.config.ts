import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';

/**
 * demo-vue 独立配置（文档站 Vue 版）。
 * - root 指向 demo-vue/，index.html 为入口；产物输出到 dist/demo-vue/（在发布包 files:["dist"] 白名单内，
 *   unpkg 可直接当静态站打开：https://unpkg.com/@xie-work/xie-ui@<ver>/dist/demo-vue/）。
 *   注意主库 vite build 的 emptyOutDir 会清空整个 dist，故构建顺序必须先库后 demo（见 build:all）。
 * - @xie-work/xie-ui 及其子包（/vue /react）别名直连库源码：dev 随库改动热更新，build 时库被一并打进 dist/demo-vue（自包含产物）。
 *   因 src/ 在 root(demo-vue) 之外，需 server.fs.allow 放行仓库根。别名用数组正则态：
 *   对象短键会前缀命中 '/vue'，子包必须排在主入口之前精确匹配。
 * - isCustomElement：让 Vue 把 <x-*> 当原生自定义元素渲染（走 attribute，不报未知组件警告），对齐本库 kebab attribute API。
 */
const demoVueDir = fileURLToPath(new URL('.', import.meta.url));
const projectRoot = fileURLToPath(new URL('../', import.meta.url));

export default defineConfig({
  root: demoVueDir,
  base: './',
  plugins: [
    vue({
      template: {
        compilerOptions: {
          isCustomElement: (tag) => tag.startsWith('x-'),
        },
      },
    }),
  ],
  resolve: {
    alias: [
      { find: /^@xie-work\/xie-ui\/vue$/, replacement: resolve(projectRoot, 'src/integrations/vue/index.ts') },
      { find: /^@xie-work\/xie-ui\/react$/, replacement: resolve(projectRoot, 'src/integrations/react/index.ts') },
      { find: /^@xie-work\/xie-ui\/charts$/, replacement: resolve(projectRoot, 'src/charts/index.ts') },
      { find: /^@xie-work\/xie-ui$/, replacement: resolve(projectRoot, 'src/index.ts') },
    ],
  },
  server: {
    host:"0.0.0.0",
    fs: { allow: [projectRoot] },
    // 别名吃库源码：把 src 纳入监听，改组件即 HMR（node_modules 仍忽略）
    watch: { ignored: ['**/node_modules/**'] },
  },
  optimizeDeps: {
    // Start.vue 文档片段里展示用的 `import vue from '@vitejs/plugin-vue'`（模板字符串内）会被
    // dev 依赖扫描器 es-module-lexer 误判为真实浏览器导入（字符串态被模板里的反引号带偏），
    // 进而把 Node 端插件预构建成浏览器依赖，撞上 esbuild 不支持 `export {} as "module.exports"` 而崩。
    // 构建走 Rollup 无此扫描器，故只有 dev 受害；显式 exclude 挡掉误报。
    exclude: ['@vitejs/plugin-vue'],
  },
  build: {
    outDir: resolve(projectRoot, 'dist/demo-vue'),
    emptyOutDir: true,
    target: 'es2022',
    sourcemap: true,
  },
});
