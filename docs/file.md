---
id: "file"
title: "FileUpload 上传"
category: "form"
categoryLabel: "表单组件"
tag: "x-file-input"
source: "demo-vue/src/pages/File.vue"
---

# FileUpload 文件上传

包一个隐藏的原生 `input[type=file]`：系统文件选择框、accept 过滤、多选、无障碍全白送，本库只画触发按钮与文件名展示。因浏览器安全限制 `files` 不能程序化写入，故组件是「只读输出」——用 `files` 读取、`reset()` 清空。选中的文件以 name 为键计入外层 form。

## 引入

入口只做注册，引入后可直接在模板里书写 `x-file-input` 标签（Vue 侧配置见「介绍」页）。

```js
import '@xie-work/xie-ui';
```

## 示例

### 基础用法

选完在按钮右侧显示文件名；监听 x-change 读 files

```html
<x-file-input id="file-basic" name="avatar"></x-file-input>
<p id="file-out" style="margin: 12px 0 0; color: var(--xie-color-muted)">未选择</p>
```

```js
const f = document.querySelector("#file-basic");
const out = document.querySelector("#file-out");
f.addEventListener("x-change", (e) => {
  const files = e.detail.files;
  out.textContent = files.length ? "已选 " + files.length + " 个：" + files.map((x) => x.name).join("、") : "未选择";
});
```

### accept 过滤 + multiple 多选

accept 限定类型；multiple 可多选，显示「xxx 等 N 个文件」

```html
<x-file-input accept="image/*" multiple button-label="选图片"></x-file-input>
```

### 语义色 color & 尺寸 size

按钮取语义色；size 三档

```html
<x-file-input color="success"></x-file-input>
<x-file-input color="danger" size="sm"></x-file-input>
<x-file-input color="info" size="lg"></x-file-input>
```

### 禁用 & 自定义文案

disabled 半透明；button-label / placeholder 可自定义

```html
<x-file-input disabled></x-file-input>
<x-file-input button-label="上传附件" placeholder="支持 pdf / doc，≤10MB"></x-file-input>
```

### 重置

files 不可外部赋值，只能 reset() 清空

```html
<x-file-input id="file-reset"></x-file-input>
<x-button id="file-reset-btn" size="sm" style="margin-left: 12px">清空</x-button>
```

```js
const fileEl = document.querySelector("#file-reset");
document.querySelector("#file-reset-btn").addEventListener("click", () => fileEl.reset());
```

## 设计约定

出于安全，浏览器禁止脚本设置 `input[type=file]` 的 value，因此本组件不提供 value 写入，只读 `files`、可 `reset`。form 关联时每个文件以 name 为键 append 进 FormData（multiple 会同名多次出现）。

## API

### 属性 Attributes

| 属性 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| `accept` | 限定文件类型（透传原生，如 image/*、.pdf） | string | '' |
| `multiple` | 允许多选（反射） | boolean | false |
| `name` | 表单名（反射，FormData 中每个文件的键） | string | 'file' |
| `button-label` | 按钮文案（property buttonLabel） | string | '选择文件' |
| `placeholder` | 未选择时的提示文案 | string | '未选择任何文件' |
| `color` | 按钮语义色（反射） | 'primary' \| … \| 'info' | 'primary' |
| `size` | 尺寸（反射） | 'sm' \| 'md' \| 'lg' | 'md' |
| `disabled / required / label` | 禁用 / 必填校验 / 无障碍名 | — | — |

### 成员 / 方法 / 事件

| 名称 | 说明 |
| --- | --- |
| `files（只读）` | 已选文件数组 File[]（不可外部赋值） |
| `form（只读）` | 所属 form（FCCE） |
| `reset()` | 清空已选 |
| `x-change` | 选择/清空后派发，detail:{ files: File[] } |

---

> 本文由 `scripts/gen-docs.mjs` 从文档站 `demo-vue/src/pages/File.vue` 自动生成；修改示例或文档请改源页后运行 `npm run gen:docs`。
