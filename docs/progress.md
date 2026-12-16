---
id: "progress"
title: "Progress 进度条"
category: "basic"
categoryLabel: "基础组件"
tag: "x-progress"
source: "demo-vue/src/pages/Progress.vue"
---

# Progress 进度条

线性完成度指示。写 value（0–100）即定值模式，填充条按比例伸展；不写 value（或加 indeterminate）即不确定模式，小条来回扫动。与 x-spinner 分工：知道完成度用 progress、只知道「在忙」用 spinner。颜色走全库统一 7 角色语义色。

## 引入

入口只做注册，引入后可直接在模板里书写 `x-progress` 标签（Vue 侧配置见「介绍」页）。

```js
import '@xie-work/xie-ui';
```

## 示例

### 定值 value

0–100，越界自动夹紧；变更带 width 补间（时长由 duration 调，缺省 250ms）

```html
<x-progress value="25"></x-progress>
<x-progress value="60" color="success"></x-progress>
<x-progress value="100" color="info"></x-progress>
```

### 动态推进

value 就是普通 property：bar.value = 42 即更新（可绑定进度事件）

```html
<x-progress id="pg-live" value="0" color="warning"></x-progress>
<div><x-button id="pg-run" variant="outline" size="sm">跑起来</x-button></div>
```

```js
const bar = document.querySelector("#pg-live");
document.querySelector("#pg-run").addEventListener("click", () => {
  let v = 0;
  bar.value = 0;
  const timer = setInterval(() => {
    v = Math.min(v + 7 + Math.round(Math.random() * 10), 100);
    bar.value = v;
    if (v >= 100) clearInterval(timer);
  }, 260);
});
```

### 不确定模式

不写 value 即扫动；或显式 indeterminate 忽略 value

```html
<x-progress></x-progress>
<x-progress indeterminate color="danger"></x-progress>
```

### 语义色 color

7 角色与 tag/spinner 同族；default 为中性

```html
<x-progress value="30" color="primary"></x-progress>
<x-progress value="40" color="secondary"></x-progress>
<x-progress value="50" color="success"></x-progress>
<x-progress value="60" color="warning"></x-progress>
<x-progress value="70" color="danger"></x-progress>
<x-progress value="80" color="info"></x-progress>
<x-progress value="90" color="default"></x-progress>
```

### 尺寸 size

任意 CSS 长度或纯数字（按 px），轨道圆角随高度联动

```html
<x-progress value="70" size="4px" color="info"></x-progress>
<x-progress value="70"></x-progress>
<x-progress value="70" size="16px" color="success"></x-progress>
```

## 设计要点

填充条宽度靠**细粒度 style 绑定**直写：value 变更只动这一条属性，不重渲结构；伸展过程由 CSS `transition: width var(--_pg-dur, 250ms)` 补间（duration 属性写 `--_pg-dur`，0 即无过渡）。`role="progressbar"` + `aria-valuenow/min/max` 挂在填充条上，不确定模式自动省略 valuenow 并改播「加载中」。`prefers-reduced-motion: reduce` 下扫动停为半透明静态满条、补间关闭。单一非 7 角色颜色覆写 `--_pg-color` 即可。

## API

### 属性 Attributes

| 属性 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| `value` | 完成度（反射，0–100）；未设置 = 不确定模式；变化时默认 250ms 宽度补间 | number | — |
| `indeterminate` | 强制不确定（反射），忽略 value | boolean | false |
| `color` | 语义色（反射） | 'primary' \| 'secondary' \| 'success' \| 'warning' \| 'danger' \| 'info' \| 'default' | 'primary' |
| `size` | 轨道高度（写局部变量，纯数字按 px） | string | '8px' |
| `duration` | 值变化补间时长 ms；0 = 直接落定 | number | 250 |
| `label` | 无障碍名（不确定模式自动改播「加载中」） | string | '进度' |

### 样式部件 Parts

| part | 所属 | 说明 |
| --- | --- | --- |
| `track` | x-progress | 轨道 |
| `fill` | x-progress | 填充条 |

---

> 本文由 `scripts/gen-docs.mjs` 从文档站 `demo-vue/src/pages/Progress.vue` 自动生成；修改示例或文档请改源页后运行 `npm run gen:docs`。
