---
id: "pagination"
title: "Pagination 分页"
category: "nav"
categoryLabel: "导航组件"
tag: "x-pagination"
source: "demo-vue/src/pages/Pagination.vue"
---

# Pagination 分页

独立分页导航件：给 `total` 和 `page-size`，页数（`pageCount`）内部自算，`page` 是唯一真源。页码用 MUI 同款窗口算法收拢（首尾恒在、当前页左右各铺 `sibling-count` 格、够不着处填「…」），单页默认整体隐藏。`x-pagination` 也是 `x-table` 的 `slot="pagination"` 内容源——由表格托管时翻页会驱动取数。

## 引入

入口只做注册，引入后可直接在模板里书写 `x-pagination` 标签（Vue 侧配置见「介绍」页）。

```js
import '@xie-work/xie-ui';
```

## 示例

### 基础用法

total=500、page-size=10 → 自动 50 页；点页码 / 上下步切换，监听 x-change 读当前页

```html
<div style="padding: 8px 0">
  <x-pagination id="pg-basic" total="500" page-size="10"></x-pagination>
  <p id="pg-basic-status" style="font-size: 13px; color: var(--xie-color-muted)">当前第 1 页</p>
</div>
```

```js
const pg = document.querySelector("#pg-basic");
pg.addEventListener("x-change", (e) => console.log(e.detail.page)); // { page, pageSize, pageCount }
```

### 样式变体

对齐 FlyonUI/daisyUI 口径三档：text 无框 ghost（缺省，悬停才上色）、soft 淡底成簇、outline 描边；当前页 text/outline 实底主色、soft 主色 soft 底

```html
<div style="display: flex; flex-direction: column; gap: 16px; padding: 8px 0">
  <x-pagination total="100" page="3"></x-pagination>
  <x-pagination total="100" page="3" variant="soft"></x-pagination>
  <x-pagination total="100" page="3" variant="outline"></x-pagination>
</div>
```

### 尺寸

size 三档：sm / md / lg

```html
<div style="display: flex; flex-direction: column; gap: 16px; padding: 8px 0">
  <x-pagination total="80" page-size="10" size="sm"></x-pagination>
  <x-pagination total="80" page-size="10" size="md"></x-pagination>
  <x-pagination total="80" page-size="10" size="lg"></x-pagination>
</div>
```

### 省略窗口

sibling-count=2：当前页左右各铺两格；大 total 下首尾恒在、中间「…」收拢

```html
<div style="padding: 8px 0">
  <x-pagination total="1000" page-size="10" sibling-count="2" page="50"></x-pagination>
</div>
```

### 每页条数选择

page-size-options 非空即条首多挂一只内嵌 x-select（候选自动并入当前档）；换档只派 x-page-size-change，页码按「原页首条仍可见」跟随，选择器宽高/禁用跟随宿主 size/disabled

```html
<div style="padding: 8px 0">
  <x-pagination id="pg-size" total="233" page-size="10" page-size-options="10,20,50,100"></x-pagination>
  <p id="pg-size-status" style="font-size: 13px; color: var(--xie-color-muted)">当前 10 条/页 · 第 1 页 / 共 24 页</p>
</div>
```

```js
const pg = document.querySelector("#pg-size");
pg.addEventListener("x-page-size-change", (e) => {
  // { pageSize, previousPageSize, page, previousPage, pageCount }
  console.log("改为", e.detail.pageSize, "条/页，落在第", e.detail.page, "页");
});
```

### 单页显隐

pageCount≤1 默认整体隐藏（无需翻页就不占位）；always-visible 强制常驻；开了 page-size-options 时不隐藏（控件不能因为只剩一页就消失）

```html
<div style="display: flex; align-items: center; gap: 24px; flex-wrap: wrap; padding: 8px 0">
  <div>
    <x-pagination total="5" page-size="10"></x-pagination>
    <div style="font-size: 12px; color: var(--xie-color-muted); margin-top: 6px">单页 → 默认整体隐藏</div>
  </div>
  <div>
    <x-pagination total="5" page-size="10" always-visible></x-pagination>
    <div style="font-size: 12px; color: var(--xie-color-muted); margin-top: 6px">always-visible → 强制常驻</div>
  </div>
  <div>
    <x-pagination total="5" page-size="10" page-size-options="10,20"></x-pagination>
    <div style="font-size: 12px; color: var(--xie-color-muted); margin-top: 6px">带条数选择器 → 单页也不隐藏</div>
  </div>
</div>
```

### 禁用

disabled 整条置灰、不可交互

```html
<div style="padding: 8px 0">
  <x-pagination total="80" page-size="10" disabled></x-pagination>
</div>
```

### 守卫式翻页

x-change 可取消：监听者 preventDefault() 即拦下翻页，page 自动回退——适合「翻页前需保存草稿」这类拦截

```html
<div style="padding: 8px 0">
  <x-pagination id="pg-guard" total="80" page-size="10"></x-pagination>
  <p id="pg-guard-status" style="font-size: 13px; color: var(--xie-color-muted)">偶数页被拦截：试试点 2、4…</p>
</div>
```

```js
const pg = document.querySelector("#pg-guard");
pg.addEventListener("x-change", (e) => {
  if (e.detail.page % 2 === 0) e.preventDefault(); // 拦下偶数页
});
```

## 设计要点

数据口径单一：消费者只管 `total / page-size / page`，**页数是派生的**（`pageCount` getter），不重复声明。翻页交互（点页码 / 上下步）收敛到内部 `__goto`：夹紧去重 → 置 `page`（单源）→ 派发**可取消的 `x-change`**，被否决则把 `page` 回退到翻页前——这就是表格「守卫式翻页」的落点。外部直接写 `el.page` 只同步高亮、**不派发**事件（避免回环，与 `x-tabs` 同口径），因此 `x-table` 能安全地单向下发页码。每页条数选择器直接**内嵌库内的 `x-select`**（不重做一只）：候选是数组，故 `x-select` 常驻模板、显隐走宿主 `has-sizes` 标记，候选/回显/尺寸/禁用由 `__sync` 命入（当前档不在候选里会自动并入，免得回显一个选不中的值）；换档与翻页同口径——**先派可取消事件、放行才写值**，页码按 MUI TablePagination 的「原页首条仍可见」换算。一个坑：内层 `x-select` 的 `x-change` 与分页自身的 `x-change` 同名，故在 select 元素上就地 `stopPropagation()`、只对外翻译成本件的 `x-page-size-change`；被上游否决时再顺手 `preventDefault()`，让选择器自己回退选中值。首/末双箭头钮暂不做：注册表只有 `chevron-left/right`，按「图标只收库内实际用到的」策略不为单件新增。

## API

### x-pagination · 属性 Attributes

| 属性 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| `total` | 总条数 | number | 0 |
| `page` | 当前页（反射，1..pageCount，读取时夹紧） | number | 1 |
| `page-size` | 每页条数（≤0 视同 1） | number | 10 |
| `page-size-options` | 每页条数候选（反射）："10,20,50,100"（逗号/空格分隔，也接受数组赋值）；非空即显内嵌选择器，当前 pageSize 不在候选里会自动并入 | string | '' |
| `sibling-count` | 当前页左右各留几格页码（MUI siblingCount） | number | 1 |
| `variant` | 样式变体（反射）：text 无框 ghost（当前页实底主色）/ soft 淡底簇（当前页主色 soft）/ outline 描边 | 'text' \| 'soft' \| 'outline' | 'text' |
| `size` | 尺寸（反射） | 'sm' \| 'md' \| 'lg' | 'md' |
| `disabled` | 禁用整条分页（反射） | boolean | false |
| `always-visible` | pageCount≤1 时是否仍常驻（反射） | boolean | false |

### 方法 Methods

| 方法 | 说明 |
| --- | --- |
| `next() / prev()` | 命令式翻下一页 / 上一页（会派发 x-change） |
| `pageCount` | 只读：总页数（至少 1） |

### 事件 Events

| 事件 | 说明 |
| --- | --- |
| `x-change` | 翻页后派发（bubbles+composed+cancelable），detail:{ page, pageSize, pageCount }；preventDefault() 即拦下、page 回退到翻页前 |
| `x-page-size-change` | 换每页条数前派发（bubbles+composed+cancelable），detail:{ pageSize, previousPageSize, page, previousPage, pageCount }——page 已按「原页首条仍可见」换算。一次动作只派这一个（不补 x-change）；preventDefault() 则档与页双双不动；外部直写 el.pageSize 不派发 |

### 样式部件 Parts

| part | 所属 | 说明 |
| --- | --- | --- |
| `nav / pages / prev / next / page / ellipsis` | — | 骨架各段，便于外部定制排布与钮样式 |
| `sizes / size-select` | — | 条首的每页条数一小段（文字 + 内嵌 x-select），定宽不抖行宽；可经 size-select 透传改宽度 |

---

> 本文由 `scripts/gen-docs.mjs` 从文档站 `demo-vue/src/pages/Pagination.vue` 自动生成；修改示例或文档请改源页后运行 `npm run gen:docs`。
