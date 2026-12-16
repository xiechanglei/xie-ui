---
id: "radio"
title: "Radio 单选"
category: "form"
categoryLabel: "表单组件"
tag: "x-radio"
source: "demo-vue/src/pages/Radio.vue"
---

# Radio 单选框

与 Checkbox 同源：`x-radio` 原子件、`x-radio-item` 带文字、`x-radio-group` 容器。原生 radio 的同名互斥无法跨自定义元素边界，故互斥交由 group 统一维护；选中值以字符串聚合（区别于 checkbox 的数组）。

## 引入

入口只做注册，引入后可直接在模板里书写 `x-radio*` 标签（Vue 侧配置见「介绍」页）。

```js
import '@xie-work/xie-ui';
```

## 示例

### 基础用法

group 里写一次 name，子项给 value；监听 x-change 读选中的 value

```html
<x-radio-group id="rd-group" name="gender">
  <x-radio-item label="男" value="male" checked></x-radio-item>
  <x-radio-item label="女" value="female"></x-radio-item>
  <x-radio-item label="保密" value="secret"></x-radio-item>
</x-radio-group>
<p id="rd-out" style="margin: 12px 0 0; color: var(--xie-color-muted)">当前：male</p>
```

```js
const g = document.querySelector("#rd-group");
const out = document.querySelector("#rd-out");
g.addEventListener("x-change", (e) => {
  out.textContent = "当前：" + (e.detail.value || "—");
});
```

### 横向排布 + 统一下发

direction=row；group 的 size/color 自动下发给未自写的子项

```html
<x-radio-group direction="row" color="danger" size="lg">
  <x-radio-item label="选项 A" value="a" checked></x-radio-item>
  <x-radio-item label="选项 B" value="b"></x-radio-item>
  <x-radio-item label="选项 C" value="c"></x-radio-item>
</x-radio-group>
```

### 语义色 color

选中底色随 color 轴变化

```html
<div style="display: flex; gap: 16px; flex-wrap: wrap">
  <x-radio-item label="primary" color="primary" checked></x-radio-item>
  <x-radio-item label="success" color="success" checked></x-radio-item>
  <x-radio-item label="warning" color="warning" checked></x-radio-item>
  <x-radio-item label="danger" color="danger" checked></x-radio-item>
  <x-radio-item label="info" color="info" checked></x-radio-item>
</div>
```

### 原子 x-radio & 禁用

原子裸圆点自己配文字；disabled 半透明不可交互

```html
<div style="display: flex; gap: 8px; align-items: center">
  <x-radio checked></x-radio>
  <x-text>裸圆点</x-text>
  <x-radio-item label="禁用" disabled checked></x-radio-item>
</div>
```

## API · x-radio / x-radio-item

| 属性 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| `checked` | 是否选中（反射） | boolean | false |
| `value` | 选中时提交/聚合的值 | string | '' |
| `name` | 表单名（反射，作为 FormData 键） | string | '' |
| `label` | item 的可见文字 / 原子的无障碍名 | string | '' |
| `disabled` | 禁用（反射） | boolean | false |
| `required` | 必填（走原生校验） | boolean | false |
| `color` | 语义色（反射） | 'primary' \| … \| 'info' | 'primary' |
| `size` | 尺寸（反射） | 'sm' \| 'md' \| 'lg' | 'md' |

### 方法 / 事件

| 名称 | 说明 | detail |
| --- | --- | --- |
| `select(force=true)` | 选中/取消（force=false 供 group 清空他人） | — |
| `x-change` | 用户选中时派发，可取消回退 | { checked, value } |

## API · x-radio-group

| 属性/成员 | 说明 | 类型 |
| --- | --- | --- |
| `name/disabled/size/color` | 条件下沉给未显式设置该属性的子项 | — |
| `value` | 当前选中项 value（双向：设置可回显） | string |
| `selectedValue（只读）` | 同 value 的只读视图 | string |
| `direction` | 子项排布（反射） | 'column' \| 'row' |
| `gap` | 子项间距 | string |
| `clear()` | 清空选择 | () =&gt; void |
| `x-change` | 选择变化 | { value, checked } |

---

> 本文由 `scripts/gen-docs.mjs` 从文档站 `demo-vue/src/pages/Radio.vue` 自动生成；修改示例或文档请改源页后运行 `npm run gen:docs`。
