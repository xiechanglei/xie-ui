---
id: "textarea"
title: "Textarea 文本域"
category: "form"
categoryLabel: "表单组件"
tag: "x-textarea"
source: "demo-vue/src/pages/Textarea.vue"
---

# Textarea 文本域

与 Input 同源的多行版：shadow 内包原生 `<textarea>`，逐字符派发 `x-input`、失焦提交派发可取消的 `x-change`；形态 variant × 语义色 color 双轴，`autosize` 让高度随内容伸缩，同样支持 form 关联（FCCE）。

## 引入

入口只做注册，引入后可直接在模板里书写 `x-textarea` 标签（Vue 侧配置见「介绍」页）。

```js
import '@xie-work/xie-ui';
```

## 示例

### 基础用法

rows 控制初始行数；程序化设 value 不派发事件

```html
<x-textarea placeholder="请输入备注…"></x-textarea>
```

### 自适应高度 autosize

rows 作最小高度，max-rows 封顶，超出滚动

```html
<x-textarea autosize rows="2" max-rows="6" placeholder="逐行输入看看高度变化"></x-textarea>
```

### 计数 & maxLength

show-count 实时显示 n/max

```html
<x-textarea show-count maxlength="50" rows="3" placeholder="最多 50 字"></x-textarea>
```

### 形态 variant

outline / filled / flush

```html
<x-textarea variant="outline" rows="2" placeholder="outline"></x-textarea>
<x-textarea variant="filled" rows="2" placeholder="filled"></x-textarea>
<x-textarea variant="flush" rows="2" placeholder="flush"></x-textarea>
```

### 语义色 color & 尺寸 size

聚焦描边/光标取色；size 影响字号

```html
<div style="display: flex; gap: 12px; flex-wrap: wrap; align-items: flex-start">
  <x-textarea color="primary" rows="2" placeholder="primary"></x-textarea>
  <x-textarea color="success" rows="2" placeholder="success"></x-textarea>
  <x-textarea color="danger" rows="2" placeholder="danger"></x-textarea>
  <x-textarea size="sm" rows="2" placeholder="sm"></x-textarea>
  <x-textarea size="lg" rows="2" placeholder="lg"></x-textarea>
</div>
```

### 拖拽 resize & 状态

resize：vertical(默认)/none/both/auto；禁用/只读

```html
<x-textarea resize="both" rows="2" placeholder="可拖拽 both"></x-textarea>
<x-textarea disabled rows="2" value="禁用"></x-textarea>
<x-textarea readonly rows="2" value="只读，仍可选中复制"></x-textarea>
```

### 事件与受控

逐字符 x-input；失焦提交 x-change，含 bad 会被拒绝回退

```html
<div style="display: flex; gap: 12px; flex-wrap: wrap; width: 100%">
  <x-textarea id="ta-a" rows="3" placeholder="边打字边看下面" style="flex: 1; min-width: 200px"></x-textarea>
  <x-textarea id="ta-b" rows="3" placeholder="含 bad 会被拒绝（失焦触发）" style="flex: 1; min-width: 200px"></x-textarea>
</div>
<div style="display: flex; gap: 16px; margin-top: 8px">
  <span id="ta-live" style="font-size: 13px; color: var(--xie-color-muted)">x-input：—</span>
  <span id="ta-committed" style="font-size: 13px; color: var(--xie-color-muted)">x-change：—</span>
</div>
```

```js
const ta = document.querySelector("#ta-a");
ta.addEventListener("x-input", (e) => console.log("实时", e.detail.value));
const b = document.querySelector("#ta-b");
b.addEventListener("x-change", (e) => {
  if (e.detail.value.includes("bad")) e.preventDefault(); // 拒绝 → 回退 previousValue
});
```

## API

### 属性 Attributes

| 属性 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| `value` | 当前值（程序化赋值不派发事件） | string | '' |
| `rows` | 可见行数（autosize 时作最小高度） | number | 3 |
| `max-rows` | autosize 最大高度对应的行数（property maxRows） | number | undefined |
| `autosize` | 高度随内容伸缩（反射） | boolean | false |
| `resize` | 手动拖拽（反射） | 'none' \| 'vertical' \| 'both' \| 'auto' | 'vertical' |
| `variant` | 形态（反射） | 'outline' \| 'filled' \| 'flush' | 'outline' |
| `color` | 语义色（反射，聚焦描边/光标） | 'primary' \| … \| 'info' | 'primary' |
| `size` | 尺寸（反射，字号） | 'sm' \| 'md' \| 'lg' | 'md' |
| `placeholder / disabled / readonly / required` | 同语义透传原生 | — | — |
| `maxlength / show-count` | 最大长度 / 显示 n(或 n/max) 计数（property showCount） | number \| boolean | — |
| `label` | 无障碍名（aria-label） | string | '' |

### 方法 Methods

| 名称 | 说明 |
| --- | --- |
| `focus() / select()` | 委托内部原生 textarea |

### 事件 Events

| 事件 | 说明 | 回调参数 |
| --- | --- | --- |
| `x-input` | 逐字符派发（composed） | { value } |
| `x-change` | 提交时机（失焦）派发，可取消回退 | { value, previousValue } |

### 样式部件 Parts

| part | 说明 |
| --- | --- |
| `field` | 外框 |
| `input` | 内部原生 textarea |
| `count` | 字数计数 |

---

> 本文由 `scripts/gen-docs.mjs` 从文档站 `demo-vue/src/pages/Textarea.vue` 自动生成；修改示例或文档请改源页后运行 `npm run gen:docs`。
