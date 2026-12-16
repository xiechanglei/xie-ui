---
id: "switch"
title: "Switch 开关"
category: "form"
categoryLabel: "表单组件"
tag: "x-switch"
source: "demo-vue/src/pages/Switch.vue"
---

# Switch 开关

用于在两种状态（开/关）之间切换的二元控件。基于原生 `<button role="switch">`，可键盘聚焦、支持 Space/Enter 切换。勾选态经 form 关联（FCCE）计入外层表单。

## 引入

入口只做注册，引入后可直接在模板里书写 `x-switch` 标签（Vue 侧配置见「介绍」页）。

```js
import '@xie-work/xie-ui';
```

## 示例

### 基础用法

checked 为布尔属性，存在即选中；交互切换派发 x-change

```html
<x-switch label="开关一"></x-switch>
<x-switch label="开关二" checked></x-switch>
```

### 禁用态

disabled 为布尔属性，存在即禁用

```html
<x-switch label="禁用·关" disabled></x-switch>
<x-switch label="禁用·开" disabled checked></x-switch>
```

### 图标插槽（明暗切换）

在滑块内放 slot="on" / slot="off" 图标，随状态自动显隐

```html
<x-switch label="深色模式">
  <svg slot="off" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width: 14px; height: 14px"><circle cx="12" cy="12" r="4"></circle><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"></path></svg>
  <svg slot="on" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width: 14px; height: 14px"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"></path></svg>
</x-switch>
<x-switch label="深色模式" checked>
  <svg slot="off" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width: 14px; height: 14px"><circle cx="12" cy="12" r="4"></circle><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"></path></svg>
  <svg slot="on" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width: 14px; height: 14px"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"></path></svg>
</x-switch>
```

### 事件监听

x-change 为 composed 可取消事件，detail 携带最新 checked / value

```html
<x-switch id="sw-demo" label="受控示例" value="wifi"></x-switch>
<span id="sw-status" style="margin-left: 12px; font-size: 13px; color: var(--xie-color-muted)">当前：关</span>
```

```js
const sw = document.querySelector("#sw-demo");
const status = document.querySelector("#sw-status");
sw.addEventListener("x-change", (e) => {
  status.textContent = "当前：" + (e.detail.checked ? "开" : "关") + "（value=" + e.detail.value + "）";
});
```

## 设计要点

**受控友好**：程序化设置 `checked` 不派发事件，仅用户交互触发 `x-change`——该事件 `cancelable`，被 `preventDefault` 时状态回退。**无障碍**靠原生 button + `role="switch"` + `aria-checked`，`label` 映射 `aria-label`。**表单关联**：勾选时把 `value` 经 `setFormValue` 计入 `<form>`，`required` 要求必须开启，未勾选不计入。

## API

### 属性 Attributes

| 属性 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| `checked` | 是否选中（反射，驱动滑块与配色） | boolean | false |
| `disabled` | 是否禁用 | boolean | false |
| `required` | 表单校验：要求必须开启（配合 form/FCCE） | boolean | false |
| `name` | 表单字段名（FCCE 的 FormData 键，反射） | string | '' |
| `label` | 无障碍名称（aria-label：屏幕阅读器朗读，无视觉表现） | string | '' |
| `value` | 随事件回传 / 计入表单的自定义值 | string | 'on' |

### 方法 Methods

| 方法 | 说明 |
| --- | --- |
| `toggle(force?)` | 切换开关；可传目标态。会派发可取消的 x-change |

### 事件 Events

| 事件 | 说明 | 回调参数 |
| --- | --- | --- |
| `x-change` | 用户交互切换时派发（可 preventDefault 取消，程序化设值不触发） | { checked, value } |

### 插槽 Slots

| 插槽 | 说明 |
| --- | --- |
| `on` | 选中态滑块内图标（checked 时显示） |
| `off` | 未选中态滑块内图标（未 checked 时显示） |

### 样式部件 Parts

| part | 说明 |
| --- | --- |
| `base` | 内部原生 button |
| `track` | 轨道 |
| `thumb` | 滑块 |

### CSS 变量 Variables

| 变量 | 说明 | 默认 |
| --- | --- | --- |
| `--xie-switch-width` | 开关宽度 | 44px |
| `--xie-switch-height` | 开关高度（滑块/图标据此换算） | 24px |
| `--xie-color-primary` | 选中态轨道配色 | — |

---

> 本文由 `scripts/gen-docs.mjs` 从文档站 `demo-vue/src/pages/Switch.vue` 自动生成；修改示例或文档请改源页后运行 `npm run gen:docs`。
