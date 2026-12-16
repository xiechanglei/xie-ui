---
id: "flex"
title: "Flex 弹性布局"
category: "layout"
categoryLabel: "布局组件"
tag: "x-flex"
source: "demo-vue/src/pages/Flex.vue"
---

# Flex 弹性布局

把常见的 display:flex 排布收敛为几个可配置属性；gap 可直接吃设计令牌别名（none/xs/sm/md/lg），随主题尺寸档位联动。默认往「开箱即用即常用」靠拢：默认带 sm 间距、justify 从首、align 不强加。用于替代各处手写的 display:flex;gap:… 样式。

## 引入

入口只做注册，引入后可直接在模板里书写 `x-flex` 标签（Vue 侧配置见「介绍」页）。

```js
import '@xie-work/xie-ui';
```

## 示例

### 默认（横排）

不写任何属性：direction=row、默认 gap=sm（≈8px）、justify=flex-start、align=normal

```html
<x-flex>
  <div style="width: 48px; height: 48px; border-radius: 8px; display: flex; align-items: center; justify-content: center; font-size: 13px; color: #fff; background: #3b82f6">1</div><div style="width: 48px; height: 48px; border-radius: 8px; display: flex; align-items: center; justify-content: center; font-size: 13px; color: #fff; background: #8b5cf6">2</div><div style="width: 48px; height: 48px; border-radius: 8px; display: flex; align-items: center; justify-content: center; font-size: 13px; color: #fff; background: #f59e0b">3</div><div style="width: 48px; height: 48px; border-radius: 8px; display: flex; align-items: center; justify-content: center; font-size: 13px; color: #fff; background: #10b981">4</div>
</x-flex>
```

### 横向 + 间距

direction=row（默认），gap 用令牌别名 md

```html
<x-flex gap="md">
  <div style="width: 48px; height: 48px; border-radius: 8px; display: flex; align-items: center; justify-content: center; font-size: 13px; color: #fff; background: #3b82f6">1</div><div style="width: 48px; height: 48px; border-radius: 8px; display: flex; align-items: center; justify-content: center; font-size: 13px; color: #fff; background: #8b5cf6">2</div><div style="width: 48px; height: 48px; border-radius: 8px; display: flex; align-items: center; justify-content: center; font-size: 13px; color: #fff; background: #f59e0b">3</div><div style="width: 48px; height: 48px; border-radius: 8px; display: flex; align-items: center; justify-content: center; font-size: 13px; color: #fff; background: #10b981">4</div>
</x-flex>
```

### 纵向

direction=column，gap=sm

```html
<x-flex direction="column" gap="sm">
  <div style="width: 48px; height: 48px; border-radius: 8px; display: flex; align-items: center; justify-content: center; font-size: 13px; color: #fff; background: #3b82f6">A</div><div style="width: 48px; height: 48px; border-radius: 8px; display: flex; align-items: center; justify-content: center; font-size: 13px; color: #fff; background: #8b5cf6">B</div><div style="width: 48px; height: 48px; border-radius: 8px; display: flex; align-items: center; justify-content: center; font-size: 13px; color: #fff; background: #f59e0b">C</div>
</x-flex>
```

### 主轴对齐

justify=between，撑满一行

```html
<x-flex justify="space-between" gap="md" style="width: 100%">
  <div style="width: 48px; height: 48px; border-radius: 8px; display: flex; align-items: center; justify-content: center; font-size: 13px; color: #fff; background: #3b82f6">L</div>
  <div style="width: 48px; height: 48px; border-radius: 8px; display: flex; align-items: center; justify-content: center; font-size: 13px; color: #fff; background: #10b981">R</div>
</x-flex>
```

### 交叉轴对齐 + 高度

align=end，容器高 80px

```html
<x-flex align="flex-end" gap="sm" style="height: 80px; border: 1px dashed var(--xie-color-border)">
  <div style="width: 48px; height: 48px; border-radius: 8px; display: flex; align-items: center; justify-content: center; font-size: 13px; color: #fff; background: #3b82f6">a</div>
  <div style="width: 48px; height: 64px; border-radius: 8px; background: #8b5cf6"></div>
  <div style="width: 48px; height: 48px; border-radius: 8px; display: flex; align-items: center; justify-content: center; font-size: 13px; color: #fff; background: #f59e0b">c</div>
</x-flex>
```

### 换行

wrap + gap=md，容器宽度受限

```html
<x-flex wrap gap="md" style="width: 200px">
  <div style="width: 48px; height: 48px; border-radius: 8px; display: flex; align-items: center; justify-content: center; font-size: 13px; color: #fff; background: #3b82f6">1</div><div style="width: 48px; height: 48px; border-radius: 8px; display: flex; align-items: center; justify-content: center; font-size: 13px; color: #fff; background: #8b5cf6">2</div><div style="width: 48px; height: 48px; border-radius: 8px; display: flex; align-items: center; justify-content: center; font-size: 13px; color: #fff; background: #f59e0b">3</div><div style="width: 48px; height: 48px; border-radius: 8px; display: flex; align-items: center; justify-content: center; font-size: 13px; color: #fff; background: #10b981">4</div><div style="width: 48px; height: 48px; border-radius: 8px; display: flex; align-items: center; justify-content: center; font-size: 13px; color: #fff; background: #3b82f6">5</div><div style="width: 48px; height: 48px; border-radius: 8px; display: flex; align-items: center; justify-content: center; font-size: 13px; color: #fff; background: #8b5cf6">6</div>
</x-flex>
```

提示：x-flex 是**表现层**容器。gap 别名 `none/xs/sm/md/lg` 映射到 `--xie-space-1..4`；更大或自定义间距直接传 CSS 长度（如 `gap="20px"`）。

## API

### 属性 Attributes

| 属性 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| `direction` | 主轴方向 | 'row' \| 'row-reverse' \| 'column' \| 'column-reverse' | 'row' |
| `align` | 交叉轴对齐（align-items） | CSS 值，如 center / flex-end | 'normal'（=stretch，不强加 center） |
| `justify` | 主轴对齐（justify-content） | CSS 值，如 space-between / center | 'flex-start' |
| `wrap` | 是否换行（flex-wrap:wrap） | boolean | false |
| `inline` | 行内盒（inline-flex 而非 flex） | boolean | false |
| `gap` | 间距：令牌别名或 CSS 长度 | 'none' \| 'xs' \| 'sm' \| 'md' \| 'lg' \| &lt;长度&gt; | 'sm'（≈8px） |

### 插槽 Slots

| 插槽 | 说明 |
| --- | --- |
| `(默认)` | 弹性内容 |

### CSS 部分 Part

| part | 说明 |
| --- | --- |
| `base` | 内部包裹盒（display:contents，仅作定制钩子） |

---

> 本文由 `scripts/gen-docs.mjs` 从文档站 `demo-vue/src/pages/Flex.vue` 自动生成；修改示例或文档请改源页后运行 `npm run gen:docs`。
