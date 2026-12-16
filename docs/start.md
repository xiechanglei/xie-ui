---
id: "start"
title: "介绍"
category: "guide"
categoryLabel: "指南"
source: "demo-vue/src/pages/Start.vue"
---

# xie-ui

基于原生 Web Components 实现的 UI 组件库，零框架依赖，可在任意框架或裸 HTML 中使用。

## 特性

- 原生 Custom Elements + Shadow DOM，样式自封装、跨实例共享样式表
- 入口只做注册：`import` 一次即可直接用标签，无需具名导入组件
- 单一全量产物（已压缩），引入一次即用
- 统一的设计令牌（CSS 自定义属性），内置 light / dark 主题
- 统一的属性 / 事件 / 插槽 / a11y 规范

## 安装

```bash
yarn add @xie-work/xie-ui
```

## 引入方式

### 1. 全量引入（注册所有组件）

```js
import '@xie-work/xie-ui';
```

入口不导出任何运行时 API：`import` 即完成「注入令牌 + 注册组件」，随后直接写 `<x-button>` 标签即可。本库定位为即插即用的 UI 组件，不对外暴露内部基类 / 工具。

### 2. 浏览器中通过 &lt;script type="module"&gt;

无需打包工具，直接引用 CDN 上的全量产物（也可换成本地 `/dist/index.js`），加载即完成注册：

```html
<script type="module" src="https://unpkg.com/@xie-work/xie-ui@1.0.0/dist/index.js"></script>
<x-button variant="solid">确定</x-button>
```

## 第一个组件

引入即注册，直接在模板中书写 `<x-button>` 标签即可，无需任何额外配置。

### 开箱即用

```html
<x-button variant="solid">Solid</x-button>
<x-button variant="outline">Outline</x-button>
```

## 在 Vue 中使用

本库组件都是原生自定义元素，Vue 3 天然支持渲染。接入只需两步：入口引入一次、让 Vue 编译器识别 `x-` 前缀。

### 1. 入口引入一次

```js
// main.ts
import { createApp } from 'vue';
import '@xie-work/xie-ui';            // 一次引入 = 注入令牌 + 注册全部 x-* 组件
import App from './App.vue';

createApp(App).mount('#app');
```

### 2. 让 Vue 把 x- 前缀当作自定义元素

否则 Vue 会把 `<x-button>` 当成「未注册的组件」而告警、不渲染。用 `@vitejs/plugin-vue` 时配 `isCustomElement`：

```js
// vite.config.ts
import vue from '@vitejs/plugin-vue';

export default defineConfig({
  plugins: [
    vue({
      template: {
        compilerOptions: {
          // 关键：告诉 Vue 编译器 x- 前缀是原生自定义元素，不要当未注册组件
          isCustomElement: (tag) => tag.startsWith('x-'),
        },
      },
    }),
  ],
});
```

### 3. 模板里直接写标签

**传属性**：静态直接写；动态用 `:attr`。绑定会命中组件定义的同名 property 并反射为 attribute（布尔属性「出现即为 true」）。

```html
<template>
  <!-- 静态属性 -->
  <x-button variant="solid" color="primary">确定</x-button>

  <!-- 动态绑定：命中同名 property，并反射为 attribute -->
  <x-input :value="keyword" :disabled="loading" placeholder="搜索"></x-input>

  <!-- 布尔属性「出现即为 true」；绑定用 :attr="布尔值" -->
  <x-switch :checked="on"></x-switch>
</template>
```

**听事件**：组件的自定义事件用 `@x-*` 监听，结构化数据在 `$event.detail`；原生事件照常 `@click`。

```html
<template>
  <!-- 自定义事件（camel / kebab 均可）：结构化数据在 $event.detail -->
  <x-select :options="langs" @x-change="onChange"></x-select>

  <!-- 原生事件照常监听 -->
  <x-button @click="handleSubmit">提交</x-button>
</template>

<script setup>
import { xDetail, onXDetail } from '@xie-work/xie-ui/vue'; // detail 类型通道，免手写 (e as CustomEvent).detail
function onChange(e) {
  const { value, previousValue } = xDetail(e); // 或 onXDetail((d) => …) 直接拿类型化 detail
  console.log(value, '上一个是', previousValue);
}
</script>
```

**用插槽**：因为是原生自定义元素，内容分发用**原生 `slot` 属性**，而不是 Vue 组件的具名插槽语法。

```html
<template>
  <!-- x-* 是原生自定义元素：用原生 slot 属性分发，而非 Vue 具名插槽语法 -->
  <x-button>
    <x-icon name="upload" slot="start"></x-icon>
    上传
  </x-button>
</template>
```

**调方法 / 拿实例**：用模板 `ref` 获取元素实例，直接调用命令式 API（如 `show()`）。

```html
<template>
  <x-button @click="dlg?.show()">打开</x-button>
  <x-dialog ref="dlg" title="命令传递">对话框内容</x-dialog>
</template>

<script setup>
import { ref } from 'vue';
const dlg = ref();          // 模板 ref 拿到元素实例，直接调用其方法（show / hide 等）
</script>
```

**双向绑定**：`v-model` 开箱即用——表单控件在用户操作落定后于宿主补发原生 `input`/`change`（值被 `x-change` 拒绝回滚时同样重同步）；布尔件（`x-switch` / `x-checkbox`）配 `type="checkbox"` 让 Vue 走复选模型读写 `checked`。

```html
<template>
  <!-- v-model 开箱即用：宿主在用户操作落定后补发原生 input/change（含 veto 回滚重同步） -->
  <x-input v-model="text" clearable></x-input>
  <x-select v-model="lang" :options="langs"></x-select>

  <!-- 布尔件配 type 提示，Vue 改走复选模型读写 checked -->
  <x-switch v-model="on" type="checkbox"></x-switch>
  <x-checkbox v-model="agree" type="checkbox" value="agree">同意协议</x-checkbox>
</template>

<script setup>
import { ref } from 'vue';
const text = ref('');
const lang = ref('');
const on = ref(true);
const agree = ref(false);
</script>
```

### 4. 把 Vue 组件放进组件里：统一走原生模板通路

把**你自己的 Vue 组件**（含第三方 Vue 组件）放进 xie-ui 组件里，绝大多数容器（`x-tabs` / `x-accordion` / `x-collapse` / `x-dialog` / `x-drawer` / `x-popover` / `x-dropdown` / `x-tooltip` / `x-menu` / `x-carousel` 等）走原生 `<slot>` 分发，照常直接写 `<x-dialog><MyChart /></x-dialog>` 即可。唯一的例外是 `x-table`（单元格由组件内部按行数据在 shadow DOM 里生成，Vue 模板编译器伸不进去）——官方子包提供了 `XTable / XTableColumn` 包装组件，用 `#cell` 作用域插槽把它也变成模板里直接可见可得的写法：

```html
<script setup>
import { XTable, XTableColumn } from '@xie-work/xie-ui/vue';
import MyChart from './MyChart.vue'; // 你自己的任意 Vue 组件

const rows = ref([{ name: '订单服务', num: 128, series: [/* ... */] }]);
</script>

<template>
  <XTable :data="rows" :page-size="5" @x-sort="onSort">
    <XTableColumn field="name" title="名称" />
    <XTableColumn field="num" title="数值" sortable />
    <XTableColumn title="趋势">
      <template #cell="{ value, row, index }">
        <MyChart :data="row.series" />
      </template>
    </XTableColumn>
    <x-pagination slot="pagination" />
  </XTable>
</template>
```

包装层内部自动接上列的 `cell` / `cleanup` 并管理组件岛回收：翻页 / 排序 / 换数据时先卸旧岛再挂新岛，岛内组件的 `onUnmounted`、定时器与订阅清理都正常触发，消费者无需写也无需了解 `mountIsland`；模板 `ref` 可直接拿到 `el`（原生元素）与 `load / reload / setRows / clearSelection / selectRows / selectedRows / selectedKeys`。仅在裸 Web Component 里混用 Vue 组件时才需要底层岛胶水（正常使用不需要）：

```js
// 底层胶水（包装组件内部已自动完成，仅裸 WC 混用时才需手写）
import { mountIsland, unmountIsland } from '@xie-work/xie-ui/vue';
col.cell = (value, row) => mountIsland(() => h(MyChart, { data: row.series }));
col.cleanup = (node) => unmountIsland(node);
```

原生 HTML / 无框架场景：列内放原生 `<template>` 做 `{{value}}` 插值，或给列的 `cell` 工厂返回 DOM 节点并配 `cleanup` 回收，详见 Table 页示例。

## 在 React 中使用

组件是原生自定义元素，React 19+ 直接渲染 `<x-input>` 等标签，非字符串 prop（`value` / `options` 等）会走 DOM property。TypeScript 项目再引一次官方**接入子包**（JSX 类型增强 + 表格包装组件 + 底层岛胶水），TSX 里即可获得全部 `x-*` 标签与属性提示：

```js
// main.tsx —— 运行时 + 接入子包各引一次
import '@xie-work/xie-ui';        // 注入令牌 + 注册全部 x-* 组件
import '@xie-work/xie-ui/react';  // JSX 标签/属性类型增强 + XTable 包装组件 + 底层组件岛胶水
```

事件与双向绑定：React 的合成事件不认自定义事件名，用 `ref + addEventListener` 监听 `x-change`，读宿主 `value` 回写 `useState`（宿主值永远是终态，含 veto 回滚）：

```js
import { useEffect, useRef, useState } from 'react';

// x-* 标签直接写；value/options 等非字符串 prop 走 DOM property（React 19+）
// 自定义事件用 ref + addEventListener；双向绑定自写小 hook（等价 v-model）
function NameInput() {
  const el = useRef<HTMLElementTagNameMap['x-input']>(null);
  const [v, setV] = useState('');
  useEffect(() => {
    const node = el.current!;
    const sync = () => setV(node.value); // 宿主 value 是权威值（含 veto 回滚后的终态）
    node.addEventListener('x-change', sync);
    return () => node.removeEventListener('x-change', sync);
  }, []);
  return <x-input ref={el} value={v} clearable placeholder="名字" />;
}
```

**React 组件进单元格**：与 Vue 侧同构，由 `XTable / XTableColumn` 包装组件接管——列的 `cell` 回调直接返回 JSX，包装层自动经 `mountIsland` 挂岛、`cleanup` 同步 `unmountIsland`（内部代维容器→root 映射），无需手写岛胶水：

```js
import { XTable, XTableColumn } from '@xie-work/xie-ui/react';
import StatusBadge from './StatusBadge'; // 你自己的任意 React 组件

function HostsTable({ rows }: { rows: HostRow[] }) {
  return (
    <XTable data={rows} pageSize={5} onSort={(e) => console.log(e.detail)}>
      <XTableColumn field="host" title="服务器" />
      <XTableColumn field="state" title="状态" sortable />
      <XTableColumn
        title="状态标签"
        cell={({ value, row, index }) => <StatusBadge kind={String(value)} />}
      />
    </XTable>
  );
}
```

`mountIsland` / `unmountIsland` 仍导出为底层胶水（裸 WC 混用时才需要）。边界：React 18 会把对象/数组 prop 字符串化，复杂数据请经 ref 设 property。可运行 Vue 示例见 **Table 页的「Vue 包装组件」区**（React 侧用法同构）。

## 主题定制

覆盖 `--xie-*` 令牌即可换肤；在根元素设置 `data-xie-theme="dark"` 切换深色主题。

```js
/* 覆盖 --xie-* 令牌即可换肤 */
:root {
  --xie-color-primary: #6f42c1;
}

<!-- 深色：在根元素标注 data-xie-theme="dark" -->
<html data-xie-theme="dark"></html>
```

## 当前进度

本库持续按 **basic → layout → form → nav → feedback** 分类推进，已交付组件见左侧菜单，未迁移页会显示「规划中」占位。

---

> 本文由 `scripts/gen-docs.mjs` 从文档站 `demo-vue/src/pages/Start.vue` 自动生成；修改示例或文档请改源页后运行 `npm run gen:docs`。
