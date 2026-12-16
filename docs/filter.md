---
id: "filter"
title: "Filter 筛选器"
category: "form"
categoryLabel: "表单组件"
tag: "x-filter"
source: "demo-vue/src/pages/Filter.vue"
---

# Filter 筛选器

单选式筛选：点一个选项（chip）后它进入选中态留在原地，其余选项横向折叠退场（grid 0fr→1fr 动画，不占位、不可聚焦）；再点选中项、或点行尾出现的重置钮（×），全部选项展开恢复。观感直接复用 x-button：未选 soft、选中 solid、重置钮 solid。语义类似 radio 但刻意不做表单关联。变化派发可取消的 `x-change`。

## 引入

入口只做注册，引入后可直接在模板里书写 `x-filter` 标签（Vue 侧配置见「介绍」页）。

```js
import '@xie-work/xie-ui';
```

## 示例

### 基础用法

点选后其余折叠，行尾出现 × 重置钮；再点选中项或 × 展开全部

```html
<x-filter>
  <x-filter-item>咖啡</x-filter-item>
  <x-filter-item>茶</x-filter-item>
  <x-filter-item>可乐</x-filter-item>
  <x-filter-item>果汁</x-filter-item>
</x-filter>
```

### 受控值 & 事件

value 读写当前选中；变化派发可取消的 x-change（这里拒绝 other 并回退）

```html
<x-filter id="flt-demo">
  <x-filter-item value="all">全部</x-filter-item>
  <x-filter-item value="doing">进行中</x-filter-item>
  <x-filter-item value="done">已完成</x-filter-item>
  <x-filter-item>other</x-filter-item>
</x-filter>
<p id="flt-out" style="margin: 12px 0 0; color: var(--xie-color-muted)">x-change：—</p>
```

```js
const filter = document.querySelector("#flt-demo");
filter.addEventListener("x-change", (e) => {
  if (e.detail.value === "other") e.preventDefault(); // 拒绝 → 回退
});
filter.value;          // 当前选中值
filter.select("done"); // 命令式选中（不派发）
filter.reset();        // 清空、展开全部
```

### 语义色 color & 禁用

color 下沉子项（选中填充色随主题语义色）；disabled 整体禁用

```html
<x-filter color="primary">
  <x-filter-item>Jungle</x-filter-item>
  <x-filter-item>Beach</x-filter-item>
  <x-filter-item>Mountain</x-filter-item>
</x-filter>
<x-filter color="success">
  <x-filter-item>Jungle</x-filter-item>
  <x-filter-item>Beach</x-filter-item>
  <x-filter-item>Mountain</x-filter-item>
</x-filter>
<x-filter color="danger">
  <x-filter-item>Jungle</x-filter-item>
  <x-filter-item>Beach</x-filter-item>
  <x-filter-item>Mountain</x-filter-item>
</x-filter>
<x-filter disabled>
  <x-filter-item>不可点 A</x-filter-item>
  <x-filter-item>不可点 B</x-filter-item>
</x-filter>
```

## API · x-filter

### 属性 Attributes

| 属性 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| `value` | 当前选中值（程序化赋值回显、不派发；空串=未选/全部展开） | string | '' |
| `color` | 语义色（反射，下沉子项选中填充） | 'primary' \| … \| 'info' | 'primary' |
| `size` | 尺寸（反射，下沉子项 chip） | 'sm' \| 'md' \| 'lg' | 'md' |
| `disabled` | 整体禁用（反射，下沉子项） | boolean | false |
| `gap` | 子项间距（CSS 长度，缺省 --xie-space-2） | string | '' |

### 方法 / 事件

| 名称 | 说明 |
| --- | --- |
| `select(value)` | 命令式选中某项（不派发 x-change）；传空串等价 reset |
| `reset()` | 清空选中、展开全部（不派发 x-change） |
| `x-change` | 用户交互变化派发，detail:{ value, previousValue }；可取消回退 |

### x-filter-item 属性

| 属性 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| `value` | 选项值；缺省回退文本内容（由 filter 读取） | string | '' |
| `active` | 选中态（由 filter 单源驱动，反射；true=solid false=soft） | boolean | false |
| `color / size` | chip 语义色 / 尺寸（一般由 filter 下沉） | string | 'primary' / 'md' |
| `disabled` | 禁用该项 | boolean | false |

---

> 本文由 `scripts/gen-docs.mjs` 从文档站 `demo-vue/src/pages/Filter.vue` 自动生成；修改示例或文档请改源页后运行 `npm run gen:docs`。
