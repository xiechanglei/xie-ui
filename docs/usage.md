---
id: "usage"
title: "使用须知"
category: "guide"
categoryLabel: "指南"
source: "demo-vue/src/pages/Usage.vue"
---

# 使用须知

这一页汇总跨组件的高频注意点：**布尔属性怎么写**、TypeScript 里怎么拿组件类型、为什么数组/对象要走 property、WebStorm / VS Code 的提示来源，以及 demo 示例的阅读方式。

## 1. 布尔属性：出现即真，关闭默认开的开关请用 property

所有 `x-*` 自定义元素遵循标准 HTML 布尔属性语义：

- **写 `flag` 或 `flag="flag"` = true**：IDE 也会按标准语义提示成裸属性或同名值。
- **省略 attribute**：标签上没有写，组件采用该 property 的默认值（注意：不少开关默认是 `true`，如 `area`、`icon`、`collapsible`、`grouping`、`closable`、`collapsed`、`arrows`、`visible`、`animated`；所有图表的 `legend` 默认是 `false`，不写不显示，写 `legend` 才显示图例）。
- **不要在标签里写 `icon="false"` / `closable="false"` 这类显式假值**：从标准语义看只要 attribute 存在就是 true，WebStorm 等 IDE 会把它标成不符合布尔属性的写法；不同版本/框架下行为也不一致。要关闭默认 true 的开关，请用 JS property 或框架绑定（`:icon="false"` / `:closable="false"`），这也是本库全部 demo 现在的写法。

```html
<!-- 默认 false 的开关：写裸属性或 =同名 都表示 true -->
<x-alert closable color="info">可关闭提示</x-alert>

<!-- 默认 true 的开关：不要写 icon="false"；浏览器/IDE 按标准布尔属性把它当「出现即真」 -->
<x-alert id="notice" color="info" closable>可关闭提示</x-alert>
<script type="module">
  import '@xie-work/xie-ui';
  const notice = document.querySelector('#notice');
  notice.icon = false; // 关闭默认开启的图标：走 property
</script>
```

```html
<!-- Vue：默认 false 的开关写裸属性；默认 true 的开关用 :prop="false" 走 property -->
<x-alert closable color="info">可关闭提示</x-alert>
<x-alert :icon="false" color="info">无图标提示</x-alert>
<x-dialog :closable="false" title="必读协议">只能通过按钮 hide()</x-dialog>
```

```js
// 原生 TS / React：拿元素后直接写 property，而不是 setAttribute('icon', 'false')
const notice = document.querySelector<HTMLElementTagNameMap['x-alert']>('#notice')!;
notice.icon = false;
```

补充：核心基类为兼容历史代码仍会把 `attr="false"` 规范化为关闭，但这是兼容行为，**新代码不应依赖**。demo 里的 `:script` 是原生写法展示（页面不执行它），真实交互由 `:setup` 在挂载后通过 property 完成；所以示例源码里看到 `el.icon = false` / `el.arrows = false` 属于预期。

## 2. TypeScript：querySelector 为什么拿不到组件属性

`document.querySelector('#sales')` 的 DOM 签名返回 `Element | null`，而 `labels` / `items` / `show()` 定义在具体组件类上。库已经通过全局 `HTMLElementTagNameMap` 增强给每个 `x-*` 标签补了类型，但按 id/class 选择器查询时需要显式给泛型（或直接按标签名查询）。

```js
// ❌ document.querySelector(selectors: string): Element | null —— 只知道 Element，没有 labels/items
const chart = document.querySelector('#sales');
chart.labels = ['1月', '2月']; // TS 报错：Element 上不存在 labels

// ✅ 1) 按标签名查询：全局 HTMLElementTagNameMap 增强会直接给出组件类型
const byTag = document.querySelector('x-line-chart')!;
byTag.labels = ['1月', '2月'];

// ✅ 2) 按 id/选择器查询：显式传泛型（标签映射或组件类）
const byMap = document.querySelector<HTMLElementTagNameMap['x-line-chart']>('#sales')!;
byMap.effects = 'pulse';

import type { XLineChart } from '@xie-work/xie-ui/charts';
const byClass = document.querySelector<XLineChart>('#sales')!;
byClass.data = [120, 200, 150];
```

Vue 中优先用模板 ref，并给 `ref` 标注组件类或标签映射类型；React 用 `useRef<XLineChart>`：

```html
<script setup lang="ts">
import { onMounted, ref } from 'vue';
import type { XLineChart } from '@xie-work/xie-ui/charts';

const chartRef = ref<XLineChart | null>(null);

onMounted(() => {
  const chart = chartRef.value;
  if (!chart) return;
  chart.labels = ['1月', '2月', '3月'];
  chart.data = [120, 200, 150];
});
</script>

<template>
  <x-line-chart ref="chartRef" height="260"></x-line-chart>
</template>
```

```js
import { useEffect, useRef } from 'react';
import type { XLineChart } from '@xie-work/xie-ui/charts';

function Chart() {
  const ref = useRef<XLineChart>(null);
  useEffect(() => {
    const chart = ref.current;
    if (!chart) return;
    chart.labels = ['1月', '2月'];
    chart.data = [120, 200];
  }, []);
  return <x-line-chart ref={ref} height="260" />;
}
```

引入方式决定类型是否生效：主组件类型随 `@xie-work/xie-ui` 入口生效，图表类型随 `@xie-work/xie-ui/charts` 生效；项目里 import 过对应入口（或 `import type`）后 `HTMLElementTagNameMap` 就有对应标签。

## 3. attribute 与 property 的分工

- 标量字符串/数字/布尔：可直接写 attribute，也可写 property；attribute 用 kebab-case，property 用 camelCase，二者互相映射并可按组件配置反射。
- 数组、对象、函数（`items` / `data` / `series` / `options` / `labels` / `formatter` / `cell` / `cleanup` 等）：只走 property，不能写在 HTML attribute 里。
- Vue 的 `:options="langs"`、React 19 的非字符串 prop 都会命中同名 property；Vue 里静态 attribute 仍按 HTML 解析，布尔默认 true 的开关请用 `:prop="false"`。

```js
// attribute 只适合标量字符串；数组 / 对象 / 函数一律写同名 property
const select = document.querySelector('x-select')!;
select.options = [{ value: 'vue', label: 'Vue' }, { value: 'react', label: 'React' }];

// 命名映射：attribute 用 kebab-case，property 用 camelCase，两边互通
const page = document.querySelector('x-pagination')!;
page.pageSize = 20; // 等价于 attribute page-size="20"
```

## 4. 图表子包与 effects / color 枚举提示

图表组件位于 `@xie-work/xie-ui/charts`，单独引入也能工作（自包含令牌与样式），与主入口同时引入时幂等。所有图表的 `legend` 统一默认关闭：不写即不显示，只有显式写 `legend` 属性（或设 `el.legend = true`）才显示图例，不再有“多系列自动显示”的默认行为。像 `effects` 这样的枚举属性在生成 web-types 时已保留 TS 字面量联合，IDE 悬停/补全会给出 `pulse` / `flow` 等候选，同时仍允许任意自定义字符串（开放联合），不会退化成只显示 `string`。

```js
// 图表在独立子包；和主入口可一起引（令牌与全局样式注入幂等）
import '@xie-work/xie-ui';
import '@xie-work/xie-ui/charts';

const chart = document.querySelector<HTMLElementTagNameMap['x-line-chart']>('#sales')!;
chart.effects = 'pulse flow';  // 空格分隔；IDE 会给出 pulse / flow 等候选
chart.cycle = true;            // 布尔属性：出现即真，省略为默认 false
```

## 5. 事件与 detail

组件事件统一命名为 `x-*`（如 `x-change` / `x-select` / `x-click`），结构化载荷都在 `event.detail`，并以 `bubbles + composed` 穿透 Shadow DOM。命令按钮 `command="submit|reset|close"` 则沿祖先链向上冒泡，由最近的认领组件处理（详见「命令体系」页）。

```js
// 自定义事件均为 x-*，载荷在 e.detail；bubbles + composed
const select = document.querySelector('x-select')!;
select.addEventListener('x-change', (e) => {
  const detail = (e as CustomEvent<{ value: string; previousValue?: string }>).detail;
  console.log(detail.value);
});

// Vue 侧可省去断言（@xie-work/xie-ui/vue）：xDetail(e) / onXDetail((d) => ...)
// React 侧用 ref + addEventListener 监听从命令式 API 或用户操作派发的事件
```

## 6. WebStorm / VS Code 提示从哪来

组件与属性说明、枚举候选都来自构建时生成的 `src` 静态元数据：`dist/web-types.json` 供 WebStorm/JetBrains 消费，`dist/vscode-html-custom-data.json` 供 VS Code / Volar 使用；源码里的 JSDoc 就是悬停文案。若安装/升级后 IDE 仍无提示，先确认包已更新且 `dist/web-types.json` 存在，再重启 IDE 或清理缓存。

```js
// 安装/升级 @xie-work/xie-ui 后，包内自带 IDE 元数据：
// package.json
//   "web-types": "./dist/web-types.json"                 → WebStorm / JetBrains 悬停与补全
//   "html.customData": ["./dist/vscode-html-custom-data.json"] → VS Code / Volar / Web-Types

// 本地联调/升级后若悬停没刷新：先确认 dist/web-types.json 存在且已重新 build，
// 然后在 WebStorm 执行 File > Invalidate Caches… 或重新打开项目/TS 服务。
```

## 7. 主题与样式定制

全局改 `--xie-*` 令牌或 `data-xie-theme`，局部用 `::part(...)`；不要在外部用标签选择器直接改 Shadow DOM 内部节点。

```js
/* 主题：改令牌或切 data-xie-theme；组件内部样式穿透用 ::part */
:root { --xie-primary: #6f42c1; }
x-pie-chart::part(legend) { gap: 16px; }
```

## 8. 常见问题速查

- **组件没样式/没升级**：确认已 import 入口；图表需额外 import `@xie-work/xie-ui/charts`；Vue 需配置 `isCustomElement`。
- **默认开的开关关不掉**：不要写 `xxx="false"`，改用 property（`el.icon = false`）或 Vue `:icon="false"`；图表图例默认不显示，需要时显式写 `legend` 属性或 `el.legend = true`。
- **TS 报属性不存在**：按标签查询，或 `querySelector<HTMLElementTagNameMap['x-line-chart']>('#id')` / `querySelector<XLineChart>('#id')`。
- **object/array 赋值无效**：请直接赋给 property，不要试图写 attribute 字符串。
- **命令按钮没反应**：`command` 只沿祖先链找认领者，触发按钮必须放在目标组件内部。

---

> 本文由 `scripts/gen-docs.mjs` 从文档站 `demo-vue/src/pages/Usage.vue` 自动生成；修改示例或文档请改源页后运行 `npm run gen:docs`。
