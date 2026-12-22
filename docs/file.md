---
id: "file"
title: "FileUpload 上传"
category: "form"
categoryLabel: "表单组件"
tag: "x-file-input"
source: "demo-vue/src/pages/File.vue"
---

# FileUpload 文件上传

包一个隐藏的原生 `input[type=file]`：系统文件选择框、accept 过滤、多选、无障碍全白送。支持 `drag` 拖拽选择、`thumbnail` 缩略图列表（图片点击弹窗放大）、`multiple` 多次选择累积列表，以及 `upload` 回调驱动的独立上传。因浏览器安全限制 `files` 不能程序化写入，故组件是「只读输出」——用 `files`/`items` 读取、`reset()`/`removeItem()` 清空或移除。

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

### 拖拽选择 drag

组件变成虚线拖放区：拖入即选，按 accept 过滤，被拒文件派发 x-reject

```html
<x-file-input id="file-drag" drag multiple accept="image/*,.pdf" button-label="选择或拖入文件"></x-file-input>
<p id="file-drag-out" style="margin: 12px 0 0; color: var(--xie-color-muted)">把文件拖到虚线区域，或点按钮选择</p>
```

```js
const el = document.querySelector("#file-drag");
el.addEventListener("x-reject", (e) => {
  console.log("被拒文件", e.detail.files, "原因", e.detail.reason);
});
```

### 缩略图 + 点击放大 preview

thumbnail 以缩略图列表展示；图片点击用 x-dialog 弹窗放大显示

```html
<x-file-input accept="image/*" multiple thumbnail button-label="选择图片"></x-file-input>
```

```js
// 图片条目会生成 objectURL 缩略图；点击缩略图用 x-dialog 弹窗放大，Esc / 点遮罩 / 再点图片关闭
```

### 多文件上传 multiple

多次选择/拖入会追加成列表，每项可单独移除

```html
<x-file-input id="file-multi" multiple button-label="选择文件"></x-file-input>
<p id="file-multi-out" style="margin: 12px 0 0; color: var(--xie-color-muted)">可多次选择，列表累加；每项右侧可移除</p>
```

```js
const el = document.querySelector("#file-multi");
el.addEventListener("x-change", (e) => {
  console.log(e.detail.files, e.detail.items);
});
```

### 独立上传（上传完成把 URL 交给 form）

配置 upload 回调：选中即逐个独立上传；上传中/失败由 FCCE 校验拦住提交，全部成功后表单提交 URL

```html
<x-form id="file-upload-form">
  <x-form-item label="附件" name="attachment" required>
    <x-file-input id="file-upload" name="attachment" multiple drag thumbnail accept="image/*,.pdf" button-label="选择附件"></x-file-input>
  </x-form-item>
  <x-form-footer>
    <x-button command="submit">提交</x-button>
  </x-form-footer>
</x-form>
<p id="file-upload-out" style="margin: 12px 0 0; color: var(--xie-color-muted)">选中即独立上传；上传完成前点提交会被校验拦下</p>
```

```js
const el = document.querySelector("#file-upload");
const form = document.querySelector("#file-upload-form");

// upload 回调返回可提交的 URL；signal 可透传给 fetch，onProgress 可驱动进度条
el.upload = async (file, { signal, onProgress }) => {
  const body = new FormData();
  body.append("file", file);
  const res = await fetch("/api/upload", { method: "POST", body, signal });
  const data = await res.json();
  onProgress(100);
  return data.url;
};

// 上传全部完成后校验才放行，此时 values.attachment 是 URL（多文件为 URL 数组）
form.addEventListener("x-submit", (e) => console.log(e.detail.values));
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

reset() 清空全部条目，同时中止在途上传并释放缩略图 URL

```html
<x-file-input id="file-reset" multiple drag thumbnail accept="image/*"></x-file-input>
<x-button id="file-reset-btn" size="sm" style="margin-left: 12px">清空</x-button>
```

```js
const fileEl = document.querySelector("#file-reset");
document.querySelector("#file-reset-btn").addEventListener("click", () => fileEl.reset());
```

## 设计约定

出于安全，浏览器禁止脚本设置 `input[type=file]` 的 value，因此本组件不提供 value 写入，只读 `files`/`items`、可 `reset()`/`removeItem()`。未配置 `upload` 时，表单关联下每个文件以 name 为键 append 进 FormData（multiple 同名多次出现）。

**独立上传与表单提交：**配置 `upload` 回调后，文件在**选中那一刻**就逐项独立开始上传，不挂靠表单提交动作；组件只托管状态机与表单值，不内置请求层（发请求、鉴权、取消由回调里的 `signal` 自行处理）。上传进行中或失败时，组件通过 FCCE 写入 `customError`（「文件上传中…」/「xx 上传失败」），`x-form` 的 validate/submit 与原生 form 校验都会自然拦截提交，无需 beforeSubmit 钩子；全部成功后校验放行，`urls` 即为表单值（`x-form` 的 values/formData 也取 URL 字符串而非原始 File）。

**列表与过滤：**`multiple` 下再次选择/拖入是追加，单选则替换旧条目；`accept` 对选择框与拖拽同时生效，被拒文件派发 `x-reject`（detail.reason 为 `accept` 或 `multiple`）。

## API

### 属性 Attributes

| 属性 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| `accept` | 限定文件类型（透传原生，如 image/*、.pdf；拖入文件同样按此过滤） | string | '' |
| `multiple` | 允许多选（反射）；再次选择/拖入追加到列表，单选则替换 | boolean | false |
| `drag` | 启用拖拽选择区域，拖文件到组件上放下即选（反射） | boolean | false |
| `thumbnail` | 已选文件以缩略图列表展示，图片缩略图点击可弹窗放大（反射） | boolean | false |
| `name` | 表单名（反射；FormData 键，upload 模式下对应 URL） | string | 'file' |
| `button-label` | 按钮文案（property buttonLabel） | string | '选择文件' |
| `placeholder` | 未选择时的提示文案 | string | '未选择任何文件' |
| `color` | 按钮语义色（反射） | 'primary' \| … \| 'info' | 'primary' |
| `size` | 尺寸（反射） | 'sm' \| 'md' \| 'lg' | 'md' |
| `disabled / required / label` | 禁用 / 必填校验 / 无障碍名 | — | — |

### 成员 / 方法 / 事件

| 名称 | 说明 |
| --- | --- |
| `files（只读）` | 当前所选原始文件数组 File[]（含上传中/失败项） |
| `items（只读）` | 条目快照数组 FileInputItem[]（含 id/status/progress/url/error/previewUrl/isImage） |
| `urls（只读）` | 已上传成功条目的 URL 字符串数组（upload 模式下即表单值） |
| `uploading（只读）` | 是否仍有条目正在上传 |
| `upload（property）` | 独立上传回调 (file, { signal, onProgress }) =&gt; url \| Promise&lt;url&gt;；非 attribute，选中即自动上传 |
| `form（只读）` | 所属 form（FCCE） |
| `reset()` | 清空全部选择（中止在途上传、释放缩略图 objectURL） |
| `removeItem(id)` | 移除指定条目（上传中的条目会中止请求） |
| `retry(id?)` | 重试失败条目；不传 id 重试全部失败项 |
| `x-change` | 列表或表单值变化派发，detail:{ files, items, urls } |
| `x-upload-start / x-upload-progress / x-upload-success / x-upload-error` | 上传过程事件，detail:{ file, item, progress?, url?, error? } |
| `x-reject` | 被 accept 或单选限制拒收时派发，detail:{ files, reason: 'accept' \| 'multiple' } |

---

> 本文由 `scripts/gen-docs.mjs` 从文档站 `demo-vue/src/pages/File.vue` 自动生成；修改示例或文档请改源页后运行 `npm run gen:docs`。
