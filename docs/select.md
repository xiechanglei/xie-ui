---
id: "select"
title: "Select 选择器"
category: "form"
categoryLabel: "表单组件"
tag: "x-select"
source: "demo-vue/src/pages/Select.vue"
---

# Select 选择器

自绘下拉：触发件是无边框输入框（不可搜索时只读），弹层是吃全局令牌的 listbox（圆角/阴影/语义色/暗色随主题实时联动，选中项高亮打勾，空间不足自动向上翻转）。键盘完整：↑↓ 开合与移动、Home/End、Enter 选中、Esc 关闭，点击外部自动收起。选项来源二选一（数组优先）。支持 form 关联（FCCE）；`filterable` 可键入搜索，组件只抛 `x-search` 关键词、过滤逻辑由开发者接管；远程场景用 `delay` 防抖事件、`loading` 展示等待态。

## 引入

入口只做注册，引入后可直接在模板里书写 `x-select` 标签（Vue 侧配置见「介绍」页）。

```js
import '@xie-work/xie-ui';
```

## 示例

### 基础用法（light DOM option）

直接写原生 &lt;option&gt;；placeholder 作未选占位

```html
<x-select placeholder="请选择城市" style="width: 200px">
  <option value="bj">北京</option>
  <option value="sh">上海</option>
  <option value="gz">广州</option>
</x-select>
```

### options 数组

JS 传 { value, label, disabled } 数组或字符串项，适合动态数据

```html
<x-select id="sel-fr" placeholder="挑一个框架" style="width: 220px"></x-select>
```

```js
const sel = document.querySelector("#sel-fr");
sel.options = [
  { value: "vue", label: "Vue" },
  { value: "react", label: "React" },
  { value: "svelte", label: "Svelte", disabled: true },
  "原生字符串项",
];
```

### 受控默认值 & 事件

设 value 回显；变化派发可取消的 x-change（选 other 被拒绝回退）

```html
<x-select id="sel-demo" value="sh" style="width: 180px"></x-select>
<p id="sel-out" style="margin: 12px 0 0; color: var(--xie-color-muted)">x-change：上海</p>
```

```js
const sel = document.querySelector("#sel-demo");
sel.options = [
  { value: "bj", label: "北京" },
  { value: "sh", label: "上海" },
  { value: "other", label: "其他" },
];
sel.addEventListener("x-change", (e) => {
  if (e.detail.value === "other") e.preventDefault(); // 拒绝 → 回退 previousValue
});
```

### 可搜索 filterable

触发件变可键入输入框；每次键入派发 x-search（detail.value 为关键词），组件不内置过滤——开发者筛好数据回设 options 即刷新弹层（无命中显「无匹配数据」）

```html
<x-select id="sel-search" filterable placeholder="搜索框架（直接键入）" style="width: 220px"></x-select>
<p id="sel-search-out" style="margin: 12px 0 0; color: var(--xie-color-muted)">x-search：—</p>
```

```js
const sel = document.querySelector("#sel-search");
const ALL = [
  { value: "vue", label: "Vue" },
  { value: "react", label: "React" },
  { value: "angular", label: "Angular" },
  { value: "svelte", label: "Svelte" },
  { value: "solid", label: "SolidJS" },
  { value: "jquery", label: "jQuery" },
];
sel.options = ALL;
sel.addEventListener("x-search", (e) => {
  const q = (e.detail.value || "").trim().toLowerCase();
  sel.options = ALL.filter((o) => o.label.toLowerCase().includes(q));
});
```

### 远程搜索 delay + loading

delay=300 只防事件不防回显；发请求前置 loading、回来置假（谁设谁关）；竞态防护在开发者侧：seq 序号丢弃过期响应

```html
<x-select id="sel-remote" filterable delay="300" placeholder="远程搜索（模拟 600ms）" style="width: 240px"></x-select>
<p id="sel-remote-out" style="margin: 12px 0 0; color: var(--xie-color-muted)">状态：—</p>
```

```js
let seq = 0;
sel.addEventListener("x-search", async (e) => {
  const my = ++seq;
  sel.loading = true; // 弹层显 spinner，防误点旧命中
  const hits = await fakeFetch(e.detail.value); // 模拟 600ms 远程
  if (my !== seq) return; // 过期响应丢弃
  sel.loading = false;
  sel.options = hits;
});
```

### 多选 multiple

选中不关弹层、可连点多项；用 values 数组读写，展示文本用「、」拼接

```html
<x-select id="sel-multi" multiple placeholder="选框架（可多选）" style="width: 240px"></x-select>
<p id="sel-multi-out" style="margin: 12px 0 0; color: var(--xie-color-muted)">x-change：—</p>
```

```js
const sel = document.querySelector("#sel-multi");
sel.options = ["Vue", "React", "Svelte", { value: "jquery", label: "jQuery（禁用）", disabled: true }];
sel.values = ["Vue"]; // 程序化设置不派发事件
sel.addEventListener("x-change", (e) => console.log(JSON.stringify(e.detail.value)));
```

### 形态 variant & 尺寸 size

outline / filled / flush；sm / md / lg

```html
<x-select variant="outline" placeholder="outline" style="width: 140px"><option>A</option><option>B</option></x-select>
<x-select variant="filled" placeholder="filled" style="width: 140px"><option>A</option><option>B</option></x-select>
<x-select variant="flush" placeholder="flush" style="width: 140px"><option>A</option><option>B</option></x-select>
<x-select size="sm" placeholder="sm" style="width: 120px"><option>A</option></x-select>
<x-select size="lg" placeholder="lg" style="width: 120px"><option>A</option></x-select>
```

### 语义色 color & 状态

聚焦描边取色；disabled 不可开合

```html
<x-select color="primary" placeholder="primary" style="width: 120px"><option>A</option><option>B</option></x-select>
<x-select color="success" placeholder="success" style="width: 120px"><option>A</option><option>B</option></x-select>
<x-select color="danger" placeholder="danger" style="width: 120px"><option>A</option><option>B</option></x-select>
<x-select disabled placeholder="禁用" style="width: 120px"><option>A</option></x-select>
```

## API

### 属性 Attributes

| 属性 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| `value` | 选中值（程序化赋值回显，不派发事件） | string | '' |
| `options` | 选项数组（JS 设置；优先于 light DOM option） | ({value,label,disabled}\|string)[] | undefined |
| `placeholder` | 未选占位（muted 色展示，不进弹层列表） | string | '' |
| `multiple` | 多选模式（反射；选中不关弹层） | boolean | false |
| `filterable` | 可搜索（反射；触发件可键入，键入派发 x-search，过滤由开发者回设 options） | boolean | false |
| `delay` | x-search 派发防抖毫秒（只防事件不防回显；0 = 逐字符抛；关弹层作废待发） | number | 0 |
| `loading` | 远程等待态（反射；弹层用 spinner 顶掉列表与空态、屏蔽选中；谁设谁关） | boolean | false |
| `name` | 表单名（反射，FormData 键） | string | '' |
| `variant` | 形态（反射） | 'outline' \| 'filled' \| 'flush' | 'outline' |
| `color` | 语义色（反射，聚焦描边） | 'primary' \| … \| 'info' | 'primary' |
| `size` | 尺寸（反射） | 'sm' \| 'md' \| 'lg' | 'md' |
| `disabled / required / label` | 禁用 / 必填校验 / 无障碍名 | — | — |

### 方法 / 事件

| 名称 | 说明 |
| --- | --- |
| `focus()` | 聚焦触发件（弹层可用键盘操作） |
| `values（读写）` | 多选选中值数组（程序化设置不派发事件） |
| `x-change` | 单选 detail:{ value, previousValue }（string）；多选为 string[]；可取消回退 |
| `x-search` | filterable 键入时派发，detail:{ value: 关键词 }；不可取消，组件不内置过滤；受 delay 防抖 |

### 选项来源

| 方式 | 说明 |
| --- | --- |
| `light DOM <option>` | 写原生 &lt;option value=..&gt;文本&lt;/option&gt;，或 &lt;x-select-option value label&gt; |
| `options 数组` | 元素可为字符串或 { value, label, disabled }；设置后覆盖 slot 来源 |

---

> 本文由 `scripts/gen-docs.mjs` 从文档站 `demo-vue/src/pages/Select.vue` 自动生成；修改示例或文档请改源页后运行 `npm run gen:docs`。
