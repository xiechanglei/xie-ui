---
id: "tag"
title: "Tag 标签"
category: "basic"
categoryLabel: "基础组件"
tag: "x-tag"
source: "demo-vue/src/pages/Tag.vue"
---

# Tag 标签

轻量分类标记。双轴范式与 x-button 同源：variant 选填充形态（soft/solid/outline/ghost）、color 选 7 角色语义色，二者正交、任意组合自动成立；另有尺寸、胶囊形态与可关闭。标签本身是展示件，「关闭」只对外派发 x-close，是否移除由宿主决定。

## 引入

入口只做注册，引入后可直接在模板里书写 `x-tag` 标签（Vue 侧配置见「介绍」页）。

```js
import '@xie-work/xie-ui';
```

## 示例

### 形态 variant

soft(默认，淡底+强调字) / solid(实底) / outline(描边) / ghost(无底)

```html
<x-tag variant="soft">soft</x-tag>
<x-tag variant="solid">solid</x-tag>
<x-tag variant="outline">outline</x-tag>
<x-tag variant="ghost">ghost</x-tag>
```

### 语义色 color

全库统一 7 角色；default 为中性（随主题明暗翻转），其余 6 个强调角色

```html
<x-tag>default</x-tag>
<x-tag color="primary">primary</x-tag>
<x-tag color="secondary">secondary</x-tag>
<x-tag color="success">success</x-tag>
<x-tag color="warning">warning</x-tag>
<x-tag color="danger">danger</x-tag>
<x-tag color="info">info</x-tag>
```

### 形态 × 语义色组合 — 两轴正交，组合矩阵无需任何额外代码即自动成立

动态取值：`soft`、`solid`、`outline`、`ghost`；`default`、`primary`、`secondary`、`success`、`warning`、`danger`、`info`

### 尺寸

size 三档 sm/md/lg，高度、内边距与字号一并联动

```html
<x-tag size="sm" color="info">sm</x-tag>
<x-tag size="md" color="info">md</x-tag>
<x-tag size="lg" color="info">lg</x-tag>
```

### 胶囊 round

全圆角形态，常用于状态/筛选 chip

```html
<x-tag round color="success">圆角</x-tag>
<x-tag round variant="solid" color="danger">实心胶囊</x-tag>
<x-tag round variant="outline" color="secondary">描边胶囊</x-tag>
```

### 可关闭 closable

显 × 钮，点它派发 x-close；组件不自删，由宿主在监听里决定移除

```html
<div class="demo-stage" id="tag-closable">
  <x-tag closable color="primary">标签 A</x-tag>
  <x-tag closable color="secondary">标签 B</x-tag>
  <x-tag closable color="success">标签 C</x-tag>
</div>
<div id="tag-close-status" class="demo-status">点标签上的 × 试试</div>
```

```js
const wrap = document.querySelector("#tag-closable");
const status = document.querySelector("#tag-close-status");
wrap.addEventListener("x-close", (e) => {
  const name = e.target.textContent.trim();
  e.target.remove();                 // 宿主决定移除（x-close 可 cancelable，也能 preventDefault 拦截）
  status.textContent = "已移除「" + name + "」";
});
```

## 设计要点

与 x-button 同一双轴实现：`color` 只决定「这一支语义色」写进 `--_accent` 系变量，`variant` 只决定「如何消费它」（实底/淡底/描边/无底），两段 CSS 正交。标签是纯展示件，**关闭不自动消失**：`x-close` 派发后由宿主决定移除/隐藏。文字过长时省略号截断、不撑破容器。

## API

### 属性 Attributes

| 属性 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| `variant` | 形态（反射） | 'soft' \| 'solid' \| 'outline' \| 'ghost' | 'soft' |
| `color` | 语义色（反射，与形态正交） | 'default' \| 'primary' \| 'secondary' \| 'success' \| 'warning' \| 'danger' \| 'info' | 'default' |
| `size` | 尺寸档位（反射） | 'sm' \| 'md' \| 'lg' | 'md' |
| `closable` | 是否显示关闭钮（反射） | boolean | false |
| `round` | 胶囊形态·全圆角（反射） | boolean | false |

### 事件 Events

| 事件 | 说明 | detail |
| --- | --- | --- |
| `x-close` | 点击关闭钮派发（bubbles+composed+cancelable）；默认不自删，preventDefault 可拦截 | 无 |

### 插槽 Slots

| 插槽 | 说明 |
| --- | --- |
| `default` | 标签文字内容（过长自动省略号截断） |

### 样式部件 Parts

| part | 所属 | 说明 |
| --- | --- | --- |
| `base` | x-tag | 标签外框 |
| `label` | x-tag | 文字容器 |
| `close` | x-tag | 关闭钮（closable 时） |

---

> 本文由 `scripts/gen-docs.mjs` 从文档站 `demo-vue/src/pages/Tag.vue` 自动生成；修改示例或文档请改源页后运行 `npm run gen:docs`。
