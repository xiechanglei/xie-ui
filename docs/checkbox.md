---
id: "checkbox"
title: "Checkbox 复选"
category: "form"
categoryLabel: "表单组件"
tag: "x-checkbox"
source: "demo-vue/src/pages/Checkbox.vue"
---

# Checkbox 复选框

三段式：`x-checkbox` 是纯方框原子件，`x-checkbox-item` 附带文字标签（点整行即切换），`x-checkbox-group` 作容器统一下发公共属性、聚合选择结果并可做数量约束。内部包原生 input，键盘/无障碍/勾选态全部白送；首个支持 form 关联（FCCE）的组件。

## 引入

入口只做注册，引入后可直接在模板里书写 `x-checkbox*` 标签（Vue 侧配置见「介绍」页）。

```js
import '@xie-work/xie-ui';
```

## 示例

### 基础用法

带文字项用 label 属性；checked 反射，程序化赋值不派发事件

```html
<x-checkbox-item label="同意协议"></x-checkbox-item>
<x-checkbox-item label="默认勾选" checked></x-checkbox-item>
```

### 原子 x-checkbox

只要方框、文字自己排；也可单独用 indeterminate 三方态

```html
<div style="display: flex; gap: 8px; align-items: center">
  <x-checkbox></x-checkbox>
  <x-text>裸方框</x-text>
  <x-checkbox indeterminate></x-checkbox>
  <x-text>三方态</x-text>
</div>
```

### 容器 group

公共 size/color/name 写一次；监听 x-change 读聚合 value 数组

```html
<x-checkbox-group id="cb-group" name="fruit" color="success">
  <x-checkbox-item label="苹果" value="apple" checked></x-checkbox-item>
  <x-checkbox-item label="香蕉" value="banana"></x-checkbox-item>
  <x-checkbox-item label="橙子" value="orange"></x-checkbox-item>
</x-checkbox-group>
<p id="cb-out" style="margin: 12px 0 0; color: var(--xie-color-muted)">已选：—</p>
```

```js
const g = document.querySelector("#cb-group");
const out = document.querySelector("#cb-out");
g.addEventListener("x-change", (e) => {
  out.textContent = "已选：" + (e.detail.value.join("、") || "—");
});
```

### 数量约束 min / max

借子项 x-change 的可取消语义，越界直接挡下这次切换

```html
<x-checkbox-group min="1" max="2">
  <x-checkbox-item label="最多选 2 个" value="a"></x-checkbox-item>
  <x-checkbox-item label="尝试第 3 个" value="b"></x-checkbox-item>
  <x-checkbox-item label="再多" value="c"></x-checkbox-item>
</x-checkbox-group>
```

### 形态 shape × 语义色 color

shape: square/rounded(默认)/circle；color 决定选中底色

```html
<x-checkbox-item label="square" shape="square" color="primary" checked></x-checkbox-item>
<x-checkbox-item label="rounded" shape="rounded" color="primary" checked></x-checkbox-item>
<x-checkbox-item label="circle" shape="circle" color="primary" checked></x-checkbox-item>
<div style="display: flex; gap: 16px; flex-wrap: wrap; margin-top: 8px">
  <x-checkbox-item label="primary" color="primary" checked></x-checkbox-item>
  <x-checkbox-item label="success" color="success" checked></x-checkbox-item>
  <x-checkbox-item label="warning" color="warning" checked></x-checkbox-item>
  <x-checkbox-item label="danger" color="danger" checked></x-checkbox-item>
  <x-checkbox-item label="info" color="info" checked></x-checkbox-item>
</div>
```

### 尺寸 & 禁用

size 档位；disabled 半透明不可交互

```html
<x-checkbox-item label="sm" size="sm" checked></x-checkbox-item>
<x-checkbox-item label="md" size="md" checked></x-checkbox-item>
<x-checkbox-item label="lg" size="lg" checked></x-checkbox-item>
<x-checkbox-item label="禁用" disabled checked></x-checkbox-item>
```

## API · x-checkbox / x-checkbox-item

| 属性 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| `checked` | 是否选中（反射） | boolean | false |
| `indeterminate` | 三方态（仅 x-checkbox 常用，反射） | boolean | false |
| `value` | 选中时提交/聚合的值 | string | 'on' |
| `name` | 表单名（反射，作为 FormData 键） | string | '' |
| `label` | item 的可见文字 / 原子的无障碍名 | string | '' |
| `disabled` | 禁用（反射） | boolean | false |
| `required` | 必填（走原生校验） | boolean | false |
| `shape` | 形态（反射） | 'square' \| 'rounded' \| 'circle' | 'rounded' |
| `color` | 语义色（反射） | 'primary' \| … \| 'info' | 'primary' |
| `size` | 尺寸（反射） | 'sm' \| 'md' \| 'lg' | 'md' |

### 方法 / 事件

| 名称 | 说明 | detail |
| --- | --- | --- |
| `toggle(force?)` | 受控切换，派发可取消的 x-change | — |
| `x-change` | 用户切换时派发，可 preventDefault 回退 | { checked, value } |

## API · x-checkbox-group

| 属性/成员 | 说明 | 类型 |
| --- | --- | --- |
| `name/disabled/size/shape/color` | 条件下沉给未显式设置该属性的子项 | — |
| `min / max` | 勾选数量下限/上限（越界挡下切换） | number |
| `direction` | 子项排布（反射） | 'column' \| 'row' |
| `gap` | 子项间距（CSS 长度） | string |
| `value（只读）` | 当前选中项 value 数组 | string[] |
| `checkedItems（只读）` | 当前选中子项元素 | Element[] |
| `setAllChecked(b)` | 全选 / 全不选（受 min/max 约束） | (boolean) =&gt; void |
| `x-change` | 聚合选择变化 | { value: string[], checked: Element[] } |

---

> 本文由 `scripts/gen-docs.mjs` 从文档站 `demo-vue/src/pages/Checkbox.vue` 自动生成；修改示例或文档请改源页后运行 `npm run gen:docs`。
