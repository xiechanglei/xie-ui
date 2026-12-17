---
id: "breadcrumb"
title: "Breadcrumb 面包屑"
category: "nav"
categoryLabel: "导航组件"
tag: "x-breadcrumb"
source: "demo-vue/src/pages/Breadcrumb.vue"
---

# Breadcrumb 面包屑

路径导航两件套：`<x-breadcrumb>` 负责分隔符/当前页/超长收纳的协调与 `nav` 地标，`<x-breadcrumb-item>` 是其中一格路径（写了 `href` 即真链接）。

## 引入

入口只做注册，引入后可直接在模板里书写 `x-breadcrumb / x-breadcrumb-item` 标签（Vue 侧配置见「介绍」页）。

```js
import '@xie-work/xie-ui';
```

## 示例

### 基础用法

末项自动识别为当前页（不可点 + aria-current），前项写了 href 即真链接

```html
<x-breadcrumb>
  <x-breadcrumb-item href="/">首页</x-breadcrumb-item>
  <x-breadcrumb-item href="/orders">订单管理</x-breadcrumb-item>
  <x-breadcrumb-item>订单详情</x-breadcrumb-item>
</x-breadcrumb>
```

### 分隔符形态

separator=slash（默认）/ chevron / none，由根扇出给各项

```html
<x-breadcrumb separator="slash">
  <x-breadcrumb-item href="/a">首页</x-breadcrumb-item>
  <x-breadcrumb-item href="/b">会员</x-breadcrumb-item>
  <x-breadcrumb-item>等级规则</x-breadcrumb-item>
</x-breadcrumb>
<div style="height: 8px"></div>
<x-breadcrumb separator="chevron">
  <x-breadcrumb-item href="/a">首页</x-breadcrumb-item>
  <x-breadcrumb-item href="/b">会员</x-breadcrumb-item>
  <x-breadcrumb-item>等级规则</x-breadcrumb-item>
</x-breadcrumb>
<div style="height: 8px"></div>
<x-breadcrumb separator="none">
  <x-breadcrumb-item href="/a">首页</x-breadcrumb-item>
  <x-breadcrumb-item href="/b">会员</x-breadcrumb-item>
  <x-breadcrumb-item>等级规则</x-breadcrumb-item>
</x-breadcrumb>
```

### 尺寸

size=sm / md（默认）/ lg，只下发字号与间距

```html
<x-breadcrumb size="sm">
  <x-breadcrumb-item href="/a">首页</x-breadcrumb-item>
  <x-breadcrumb-item href="/b">设置</x-breadcrumb-item>
  <x-breadcrumb-item>安全</x-breadcrumb-item>
</x-breadcrumb>
<div style="height: 6px"></div>
<x-breadcrumb size="md">
  <x-breadcrumb-item href="/a">首页</x-breadcrumb-item>
  <x-breadcrumb-item href="/b">设置</x-breadcrumb-item>
  <x-breadcrumb-item>安全</x-breadcrumb-item>
</x-breadcrumb>
<div style="height: 6px"></div>
<x-breadcrumb size="lg">
  <x-breadcrumb-item href="/a">首页</x-breadcrumb-item>
  <x-breadcrumb-item href="/b">设置</x-breadcrumb-item>
  <x-breadcrumb-item>安全</x-breadcrumb-item>
</x-breadcrumb>
```

### 超长路径收纳

max-items 限定最多显示几格真实路径，中间折成「…」；点它展开全部

```html
<x-breadcrumb max-items="3" label="订单路径">
  <x-breadcrumb-item href="/">工作台</x-breadcrumb-item>
  <x-breadcrumb-item href="/orders">订单管理</x-breadcrumb-item>
  <x-breadcrumb-item href="/detail">订单详情</x-breadcrumb-item>
  <x-breadcrumb-item href="/refund">退款审批</x-breadcrumb-item>
  <x-breadcrumb-item>审批记录</x-breadcrumb-item>
</x-breadcrumb>
<div id="bc-toggle-log" style="margin-top: 8px; color: var(--xie-color-muted)">点「…」可展开</div>
```

```js
const bc = document.querySelector("x-breadcrumb");
bc.addEventListener("x-toggle", (e) => console.log(e.detail.collapsed)); // 点「…」展开全部并派发
```

### 受控展开 / 拦截跳转

脚本里设 bc.collapsed = false 直接全展开；preventDefault 掉 x-select 即可换成前端路由

```html
<x-breadcrumb max-items="2">
  <x-breadcrumb-item href="/工作台">工作台</x-breadcrumb-item>
  <x-breadcrumb-item href="/订单管理">订单管理</x-breadcrumb-item>
  <x-breadcrumb-item href="/订单详情">订单详情</x-breadcrumb-item>
  <x-breadcrumb-item href="/退款审批">退款审批</x-breadcrumb-item>
  <x-breadcrumb-item>审批记录</x-breadcrumb-item>
</x-breadcrumb>
<div id="bc-select-log" style="margin-top: 8px; color: var(--xie-color-muted)">点任意前项试试（已拦截跳转）</div>
```

```js
const bc = document.querySelector("x-breadcrumb");
bc.collapsed = false; // 默认 true（折叠）；关闭写 property（Vue 用 :collapsed="false"）
bc.addEventListener("x-select", (e) => {
  e.preventDefault();           // 阻止 <a> 原生跳转
  console.log(e.detail.href, e.detail.text); // detail:{ href, text }
});
```

### 格内放图标

默认插槽收富内容，图标 + 文字随意组合

```html
<x-breadcrumb separator="chevron">
  <x-breadcrumb-item href="/home"><x-icon name="user" size="1em"></x-icon>首页</x-breadcrumb-item>
  <x-breadcrumb-item href="/set"><x-icon name="settings" size="1em"></x-icon>设置</x-breadcrumb-item>
  <x-breadcrumb-item>主题</x-breadcrumb-item>
</x-breadcrumb>
```

## 说明

无障碍：根渲染为 `<nav aria-label>` 地标，内部列表挂 `role=list`，各路由 `x-breadcrumb-item` 自补 `role=listitem`；当前页带 `aria-current=page`，分隔符 `aria-hidden` 不朗读。需要 `target`/`rel` 等原生链接属性时：不写 `href`，把 `<a>` 自己放进默认插槽。项与项之间靠换行收纳长路径，格内文字固定单行不折字。

## API · x-breadcrumb

### 属性 Attributes

| 属性 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| `separator` | 分隔符形态（反射，扇出给各项）：slash / chevron / none | string | 'slash' |
| `size` | 尺寸（反射）：sm / md / lg，下发字号与间距 | string | 'md' |
| `max-items` | 最多显示几格真实路径（反射，0/不写 = 不限）；「…」不占格，至少能合并两项才折 | number | 0 |
| `collapsed` | 折叠态（反射）：仅与 max-items 配合有意义；默认 true，展开写 el.collapsed = false（Vue 用 :collapsed="false"） | boolean | true |
| `label` | nav 的无障碍名 | string | '面包屑' |

### 方法 / 事件 / Part

| 名称 | 说明 |
| --- | --- |
| `expand()` | 命令式展开全部（不派发 x-toggle，避免与外部状态回环） |
| `x-toggle` | 点「…」展开时派发（bubbles+composed），detail:{ collapsed: false } |
| `part` | nav / list |

## API · x-breadcrumb-item

### 属性 Attributes

| 属性 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| `href` | 链接目标（不反射）：写了即真链接；当前页/折叠态下自动失效 | string | '' |
| `separator` | 分隔符形态（反射）：通常由根下沉，脱离根单独用时可自写 | string | 'slash' |
| `current` | 当前页（反射）：由根按「末项」回写；不可点 + aria-current="page" | boolean | false |
| `ellipsis` | 折叠占位（反射）：由根回写，本项代表被折叠的前段渲染成「…」 | boolean | false |

### 方法 / 事件 / Part

| 名称 | 说明 |
| --- | --- |
| `linkable` | 只读：此刻是否为真链接（非当前页、非折叠占位且写了 href） |
| `x-select` | 链接项点击时派发（bubbles+composed+cancelable），detail:{ href, text }；preventDefault 即阻止跳转 |
| `part` | base / separator / crumb / more |

---

> 本文由 `scripts/gen-docs.mjs` 从文档站 `demo-vue/src/pages/Breadcrumb.vue` 自动生成；修改示例或文档请改源页后运行 `npm run gen:docs`。
