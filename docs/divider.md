---
id: "divider"
title: "Divider 分割线"
category: "layout"
categoryLabel: "布局组件"
tag: "x-divider"
source: "demo-vue/src/pages/Divider.vue"
---

# Divider 分割线

一条线把内容切成两段。横向（默认）分隔上下区块；`direction="vertical"` 分隔行内元素，高度靠 flex 父项 stretch 撑满。往默认插槽放内容即得带文字的断线，label-placement 调锚位；dashed 切虚线。

## 引入

入口只做注册，引入后可直接在模板里书写 `x-divider` 标签（Vue 侧配置见「介绍」页）。

```js
import '@xie-work/xie-ui';
```

## 示例

### 横向分隔

默认形态，块级铺满一行

```html
<div style="width: 100%">
  <div style="padding: 14px; background: var(--xie-color-surface); border-radius: 8px; text-align: center">上区块</div>
  <x-divider></x-divider>
  <div style="padding: 14px; background: var(--xie-color-surface); border-radius: 8px; text-align: center">下区块</div>
</div>
```

### 带文字

标签走默认插槽；label-placement 调锚位

```html
<div style="width: 100%">
  <x-divider>或</x-divider>
  <x-divider label-placement="start">开始</x-divider>
  <x-divider label-placement="end">结束</x-divider>
</div>
```

### 虚线 dashed

纯线与带文字都支持；虚线段两侧明暗一致

```html
<div style="width: 100%">
  <x-divider dashed></x-divider>
  <x-divider dashed>虚线分隔</x-divider>
</div>
```

### 纵向 direction

行内场景竖向分隔；处于 flex stretch 容器时自动撑满父高

```html
<div style="display: flex; align-items: center; gap: 4px">
  <a href="#">编辑</a>
  <x-divider direction="vertical"></x-divider>
  <a href="#">复制</a>
  <x-divider direction="vertical"></x-divider>
  <a href="#" style="color: var(--xie-color-danger)">删除</a>
</div>
<div style="display: flex; align-items: stretch; gap: 12px; height: 64px; margin-top: 14px">
  <div style="padding: 14px; background: var(--xie-color-surface); border-radius: 8px">左</div>
  <x-divider direction="vertical"></x-divider>
  <div style="padding: 14px; background: var(--xie-color-surface); border-radius: 8px">右</div>
</div>
```

## 设计要点

线色吃全局令牌 `--xie-color-border`，随主题明暗联动。**带文字的线**由 ::before/::after 两段断线实现，插槽留空时自动收起标签层、退化为一根纯线。**虚线不用 `border-style:dashed`**：改用 background 渐变平铺画段，左右天然一致。纵向线高度不写死——`align-self:stretch` 让它在 flex 父项里自己长满。

## API

### 属性 Attributes

| 属性 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| `direction` | 方向（反射） | 'horizontal' \| 'vertical' | 'horizontal' |
| `dashed` | 虚线（反射） | boolean | false |
| `label-placement` | 标签锚位（反射 property labelPlacement，仅带标签时生效） | 'start' \| 'center' \| 'end' | 'center' |

### 插槽 Slots

| 插槽 | 说明 |
| --- | --- |
| `default` | 标签内容（放即成断线文字，留空为纯线） |

### 样式部件 Parts

| part | 所属 | 说明 |
| --- | --- | --- |
| `line` | x-divider | 线本体（含两段断线） |
| `label` | x-divider | 标签层 |

---

> 本文由 `scripts/gen-docs.mjs` 从文档站 `demo-vue/src/pages/Divider.vue` 自动生成；修改示例或文档请改源页后运行 `npm run gen:docs`。
