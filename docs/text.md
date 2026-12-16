---
id: "text"
title: "Typography 排版"
category: "basic"
categoryLabel: "基础组件"
tag: "x-text"
source: "demo-vue/src/pages/Text.vue"
---

# Typography 排版

把「字号 / 字重 / 行高 / 颜色」收敛为一组语义角色（variant），内部全部消费设计令牌，随主题实时联动。用于替代各处散落的标题 / 副标题 / 说明文字样式。

## 引入

入口只做注册，引入后可直接在模板里书写 `x-text` 标签（Vue 侧配置见「介绍」页）。

```js
import '@xie-work/xie-ui';
```

## 示例

### 角色一览

variant 取 title / subtitle / body / caption / muted

```html
<x-text variant="title">Title 区块主标题</x-text>
<x-text variant="subtitle">Subtitle 次级标题</x-text>
<x-text>Body 正文（默认）</x-text>
<x-text variant="caption">Caption 次要说明</x-text>
<x-text variant="muted">Muted 弱化正文</x-text>
```

### 行内嵌入

inline 让宿主转为行内盒，可嵌入句子中

```html
<p style="margin: 0; font-size: var(--xie-font-size-md); color: var(--xie-color-fg)">请先阅读 <x-text variant="caption" inline>（次要提示）</x-text>，再确认操作。</p>
```

### 标题 + 副标题组合

块级 x-text 纵向堆叠，常见于卡片 / 抽屉头部

```html
<div style="display: flex; flex-direction: column; gap: 2px">
  <x-text variant="title">通知设置</x-text>
  <x-text variant="caption">管理此工作区的提醒方式</x-text>
</div>
```

提示：x-text 是**表现层**排版，不承担文档大纲语义。需要真正的 `<h1>~<h6>` 结构时请用语义标签，或按需通过 `part="text"` 覆盖外观。

## API

### 属性 Attributes

| 属性 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| `variant` | 排版角色（字号/字重/颜色的语义档位） | 'title' \| 'subtitle' \| 'body' \| 'caption' \| 'muted' | 'body' |
| `inline` | 行内盒排布（默认块级），便于嵌入句子 | boolean | false |

### 插槽 Slots

| 插槽 | 说明 |
| --- | --- |
| `(默认)` | 文本内容 |

### CSS 部分 Part

| part | 说明 |
| --- | --- |
| `text` | 内部包裹盒（字体属性继承自宿主） |

### 各 variant 对应的令牌

| variant | 字号 | 字重 | 颜色 |
| --- | --- | --- | --- |
| `title` | --xie-font-size-lg | 600 | --xie-color-fg |
| `subtitle` | --xie-font-size-md | 500 | --xie-color-fg |
| `body（默认）` | --xie-font-size-md | 400 | --xie-color-fg |
| `caption` | --xie-font-size-sm | 400 | --xie-color-muted |
| `muted` | --xie-font-size-md | 400 | --xie-color-muted |

---

> 本文由 `scripts/gen-docs.mjs` 从文档站 `demo-vue/src/pages/Text.vue` 自动生成；修改示例或文档请改源页后运行 `npm run gen:docs`。
