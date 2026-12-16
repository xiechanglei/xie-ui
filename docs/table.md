---
id: "table"
title: "Table 数据表格"
category: "data"
categoryLabel: "数据展示"
tag: "x-table"
source: "demo-vue/src/pages/Table.vue"
---

# Table 数据表格

数据驱动的表格：用若干 `<x-table-column>` 声明「列」、用 `data` 喂「行」，交叉渲染在**单一 shadow** 里（列宽靠浏览器在同一棵 `<table>` 内互相钳制，故 thead/tbody/tr/td 皆为内部生成）。支持**本地 / 远程**两种数据模式、**分页 wiring**、**排序**、**行选择**、**三态**与**外观旋钮**。列是配置件不是渲染件——这是本库「配置件 + 根统一编排」世界观的样板。

## 引入

入口只做注册，引入后可直接在模板里书写 `x-table / x-table-column / x-pagination` 标签（Vue 侧配置见「介绍」页）。表格是 Web Component，数据通过实例的 `.data` / `.load()` 命令式喂入。

```js
import '@xie-work/xie-ui';
```

## 示例

### 基础用法（本地数据）

列用 x-table-column 声明、行经实例 .data 喂入；根件把两者交叉编排成 thead/tbody

```html
<x-table id="tb-basic">
  <x-table-column field="name" title="姓名" width="120"></x-table-column>
  <x-table-column field="role" title="角色"></x-table-column>
  <x-table-column field="dept" title="部门" align="right" width="120"></x-table-column>
</x-table>
```

```js
const t = document.querySelector("#tb-basic");
t.data = [{ name: "张薇", role: "前端工程师", dept: "研发部" } /* ... */];
```

### 分页 wiring + 排序

放 x-pagination 进 slot=pagination 即自动接线（按 page-size 内切本地数据）；分页条首挂上 page-size-options 后，换档会驱动表重切且页码按「原页首条仍可见」跟随；sortable 列表头点击循环升序→降序→原序

```html
<x-table id="tb-page" page-size="8">
  <x-table-column field="id" title="编号" width="80" sortable></x-table-column>
  <x-table-column field="name" title="商品" sortable></x-table-column>
  <x-table-column field="qty" title="库存" align="right" width="100" sortable></x-table-column>
  <x-pagination slot="pagination" page-size-options="8,16,32"></x-pagination>
</x-table>
```

```js
const t = document.querySelector("#tb-page");
t.data = rows; // 全量 40 行，表格内切 8/页并驱动分页
```

### 行选择

selection="multiple" 自动追加选择列、整行可点；row-key="id" 让选中跨页保持，监听 x-selection-change 拿选中集

```html
<x-table id="tb-sel" selection="multiple" row-key="id" page-size="5">
  <x-table-column field="id" title="编号" width="80"></x-table-column>
  <x-table-column field="name" title="姓名"></x-table-column>
  <x-table-column field="city" title="城市"></x-table-column>
  <x-pagination slot="pagination"></x-pagination>
</x-table>
<p id="tb-sel-status" style="font-size: 13px; color: var(--xie-color-muted); margin-top: 8px">已选 0 项</p>
```

```js
const t = document.querySelector("#tb-sel");
t.addEventListener("x-selection-change", (e) => console.log(e.detail.keys));
```

### 远程加载 load()

load(fn) 传数据源，表格自动注入 {page,pageSize,sortBy,sortDir} 并回填 rows/total；翻页 / 排序都会带新参数重取，期间叠 spinner 浮层

```html
<x-table id="tb-remote" page-size="6">
  <x-table-column field="id" title="ID" width="70"></x-table-column>
  <x-table-column field="title" title="工单标题"></x-table-column>
  <x-table-column field="status" title="状态" align="right" width="90"></x-table-column>
  <x-pagination slot="pagination" page-size-options="6,12,24"></x-pagination>
</x-table>
```

```js
const t = document.querySelector("#tb-remote");
t.load(async (params) => {
  const res = await fetch("/api/tickets?" + new URLSearchParams(params));
  return res.json(); // { rows, total } 或裸数组
});
```

### 三态：加载 / 失败 / 空

load 期间自动进 loading；失败进 error 态（保留旧数据不清屏）；无数据进空态。可各自投 slot=loading/empty/error 自定义面板

```html
<div style="display: flex; gap: 8px; margin-bottom: 12px; flex-wrap: wrap">
  <x-button id="ts-load" variant="soft">载入（慢）</x-button>
  <x-button id="ts-fail" variant="soft" color="danger">载入失败</x-button>
  <x-button id="ts-ok" variant="soft" color="success">载入成功</x-button>
  <x-button id="ts-clear" variant="ghost">清空</x-button>
</div>
<x-table id="tb-tri" page-size="5">
  <x-table-column field="id" title="编号" width="80"></x-table-column>
  <x-table-column field="name" title="名称"></x-table-column>
</x-table>
```

```js
const t = document.querySelector("#tb-tri");
t.load(() => Promise.reject(new Error("500"))); // 触发错误态
t.data = []; // 触发空态
```

### 富单元格（template 通道）

列内放原生 template，每行克隆作单元格：{{value}} / {{index}} / {{row.a.b}} 插值覆盖文本与属性，模板里的 x-tag / x-button 正常升级吃主题；开行选择时点格内按钮不切换选中

```html
<x-table id="tb-cell" selection="multiple" row-key="name">
  <x-table-column field="name" title="任务">
    <template><b>{{value}}</b> <span style="color: var(--xie-color-muted); font-size: 12px">（{{row.dept}}）</span></template>
  </x-table-column>
  <x-table-column field="status" title="状态" width="110">
    <template><x-tag size="sm" color="{{row.tagColor}}">{{value}}</x-tag></template>
  </x-table-column>
  <x-table-column field="seq" title="序" width="70" align="center">
    <template>#{{index}}</template>
  </x-table-column>
  <x-table-column title="操作" width="100" align="right">
    <template><x-button size="sm" variant="ghost" color="danger" data-act="del">删除</x-button></template>
  </x-table-column>
</x-table>
<p id="cell-log" style="font-size: 13px; color: var(--xie-color-muted); margin-top: 8px">点「删除」只触发按钮本身，不会切换所在行的选中（格内交互件豁免）</p>
```

```js
// 声明式：列内 <template> 接管整格，无一行 JS
// <x-table-column field="status"><template><x-tag color="{{row.tagColor}}">{{value}}</x-tag></template></x-table-column>
const t = document.querySelector("#tb-cell");
t.data = rows; // 模板每行重新克隆+插值，翻页/排序后依然成立
```

### 富单元格（cell 工厂）

列 property cell 每行调用一次：返回 Node 直接进格、字符串走文本、null 落回 template/formatter；监听可闭包直绑。cleanup 在重建丢弃旧格前回收（框架组件岛 unmount 的家）——翻页看现存计数归零重建

```html
<x-table id="tb-render" page-size="3">
  <x-table-column field="host" title="服务器"></x-table-column>
  <x-table-column field="cpu" title="CPU 负载" width="180"></x-table-column>
  <x-table-column field="state" title="状态" width="100"></x-table-column>
  <x-table-column title="操作" width="90" align="right"></x-table-column>
  <x-pagination slot="pagination"></x-pagination>
</x-table>
<p id="render-log" style="font-size: 13px; color: var(--xie-color-muted); margin-top: 8px">现存 cell 格：0</p>
```

```js
const cols = document.querySelectorAll("#tb-render x-table-column");
cols[1].cell = (v) => { const bar = document.createElement("span"); /* 拼进度条 */ return bar; };
cols[3].cell = (v, row) => { const b = document.createElement("x-button"); b.onclick = () => reboot(row); return b; };
cols[3].cleanup = (cell) => { /* Vue/React 场景：root.unmount() 在这 */ };
// 优先级：cell > template > formatter > 原值
```

### 外观旋钮

bordered 行间实线 / density 行高密度 / sticky 固定表头（宿主限高后可滚）——缺省即外框 + 内边距 + 行间虚线 + 悬停浅底（纯 CSS 反射属性驱动，可自由组合）；斑马纹已取消

```html
<div style="display: flex; flex-direction: column; gap: 22px">
  <div>
    <div id="cap1" style="font-size: 12px; color: var(--xie-color-muted); margin-bottom: 6px">缺省观感：外框 + 内边距 + 行间虚线，表头大字加粗，悬停行浅底</div>
    <x-table class="tb-ap">
      <x-table-column field="a" title="项目"></x-table-column>
      <x-table-column field="b" title="数值" align="right" width="90"></x-table-column>
    </x-table>
  </div>
  <div>
    <div style="font-size: 12px; color: var(--xie-color-muted); margin-bottom: 6px">density=compact 紧凑</div>
    <x-table class="tb-ap" density="compact" bordered>
      <x-table-column field="a" title="项目"></x-table-column>
      <x-table-column field="b" title="数值" align="right" width="90"></x-table-column>
    </x-table>
  </div>
  <div>
    <div style="font-size: 12px; color: var(--xie-color-muted); margin-bottom: 6px">sticky 固定表头（宿主限高可滚，向下滚看表头吸附）</div>
    <x-table class="tb-ap tb-sticky" sticky bordered>
      <x-table-column field="a" title="项目"></x-table-column>
      <x-table-column field="b" title="数值" align="right" width="90"></x-table-column>
    </x-table>
  </div>
</div>
```

## Vue 包装组件（推荐用法）

在 Vue 里推荐从 `@xie-work/xie-ui/vue` 引入 `XTable` / `XTableColumn`（React 侧同构，见 `@xie-work/xie-ui/react`）：模板里直接写 `#cell="{ value, row, index }"` 作用域插槽放你自己的 Vue 组件——组件实例、响应式、事件绑定全由 Vue 原生管理，**不再手写 `cell` 工厂与 `mountIsland`**。首屏每个单元格组件只挂载一次（下方计数从 **3 挂 / 0 卸** 开始）；之后每次换数据或翻页会先卸旧岛再挂新岛（计数精确 +3 挂 / +3 卸，存活数恒为 3），`onUnmounted` 正常触发。原生 HTML / 裸 WC 场景仍用 `<template>` 插值或 `cell`/`cleanup` 通道，`mountIsland` 是包装层内部使用的底层胶水。

```html
<script setup>
import { XTable, XTableColumn } from '@xie-work/xie-ui/vue';
import RetryCell from './RetryCell.vue'; // 你自己的任意 Vue 组件

const rows = ref([{ host: 'web-01', job: '夜间索引重建' } /* ... */]);
</script>

<template>
  <XTable :data="rows" :page-size="3">
    <XTableColumn field="host" title="服务器" />
    <XTableColumn field="job" title="任务" />
    <XTableColumn title="操作" width="160">
      <template #cell="{ value, row, index }">
        <RetryCell :host="row.host" />
      </template>
    </XTableColumn>
    <x-pagination slot="pagination" />
  </XTable>
</template>
```

## 设计要点

① **单一 shadow**：列宽、单元格流都靠浏览器在同一棵 `<table>` 内计算，拆进各自子件 shadow 会散架，故 thead/tbody/tr/td 一律由根件内部命令式生成（模板引擎无列表迭代指令，同 `x-select.__populate` 范式）。② **`x-table-column` 是不可见配置件**：只承载列元数据、不渲染，根件靠 `slotchange` + 子件轻推内部 `x-table-column-change` 双通道认领（规避解析期父先于子升级的时序坑）。③ **data / 函数不进 static.properties**：基类只按 String/Number/Boolean 强转，数组经 attribute 往返必失真，故 `data` 用普通字段、`load` 的 `source`、`formatter` 均为 property。④ **本地/远程互斥**：`data=` 走本地内切、`load()` 走远程受控，后写接管；`__seq` 防翻页竞态，失败 / 取消**保留旧视图**。⑤ **分页是独立件**：表格只做 wiring、不自造分页——单向下发 `total/pageSize/page`（程序化写不回环），接住 `x-pagination` 的 `x-change` / `x-page-size-change` 转表层可取消 `x-page-change` / `x-page-size-change`（后者同名，内层那条由表吞掉转译，外层一次动作只收到一份）。⑥ **选择靠 row-key 定身份**：设了 `row-key` 才谈得上跨页/跨刷新保持；选择控件 `pointer-events:none`，点整行即选中、无双触发。⑦ **框架组件：包装层收编组件岛**：Vue/React 的 VNode 进不了表格的 shadow，底层唯一通路是「挂载成真实 DOM 岛」——官方子包提供 `XTable / XTableColumn` 包装组件（Vue 写 `#cell` 作用域插槽、React 写 `cell` 回调），把它收进模板语法，组件与生命周期由框架原生管理，消费者不必手写 `mountIsland/unmountIsland`（两者仍保留为裸 WC 混用时的低层胶水）；重建先拆旧岛再挂新岛、宿主卸页时全量拆，不泄漏。注意全库只有 x-table 需要这套（其余容器组件走 slot 分发可直接写框架组件），完整讲解见「入门 → 在 Vue / React 中使用」。

## API

### x-table · 属性 Attributes

| 属性 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| `data` | 行数组（property，不走 attribute；本地模式为全量、内部按页切） | XTableRow[] | [] |
| `page` | 当前页（反射，1 起，读取时按 total/pageSize 夹紧） | number | 1 |
| `page-size` | 每页条数（反射） | number | 10 |
| `total` | 总条数（反射）：本地自动 = data.length；远程由 load 回填 | number | 0 |
| `sort-by / sort-dir` | 排序列 field 与方向（反射，空值=未排序） | string | '' |
| `loading` | 加载中（反射）：load 期间置真、叠 spinner 浮层 | boolean | false |
| `error` | 错误态（反射）：load 失败置真、下次取数自动清 | boolean | false |
| `selection` | 选择模式（反射） | 'none' \| 'single' \| 'multiple' | 'none' |
| `row-key` | 行唯一键字段（反射，支持点路径）：给定则选中跨页/跨刷新按值身份保持 | string | '' |
| `bordered / sticky` | 外观开关（反射布尔）：行间实线（缺省仅外框+行间虚线）/ 固定表头（需宿主限高） | boolean | false |
| `density` | 行高密度（反射） | 'default' \| 'compact' \| 'loose' | 'default' |

### x-table · 方法 Methods

| 方法 | 说明 |
| --- | --- |
| `load(source?, params?)` | source 为 url 或 (params)=&gt;Promise\|行 的函数；带 source 重置到第 1 页，返回 Promise |
| `reload()` | 按当前 page/排序用上次 source 重取（不重置页码） |
| `setRows(rows)` | 等价 data = rows，链式 |
| `clearSelection() / selectRows(rows)` | 程序化清空 / 设置选中（均不派发） |
| `selectedRows / selectedKeys` | 只读：当前选中行 / 选中键（keys 仅在设了 row-key 时有值） |

### x-table · 事件 Events

| 事件 | 说明 |
| --- | --- |
| `x-load` | 取数发起前（cancelable）：detail:{ params, source }；preventDefault() 中止本次取数 |
| `x-loaded` | 取数成功：detail:{ rows, total, page } |
| `x-load-error` | 取数失败：detail:{ error, params }（loading 复位、旧数据保留、error 置真） |
| `x-page-change` | 翻页前（cancelable）：detail:{ page, pageSize }；由分页 wiring 触发，被取消则页码 snap 回 |
| `x-page-size-change` | 改每页条数前（cancelable）：detail:{ pageSize, previousPageSize, page }；分页开了 page-size-options 时由表翻译上报（同名内层事件不外泄），被取消则不改档；远程模式自动带新 pageSize 重取 |
| `x-sort` | 排序变更前（cancelable）：detail:{ sortBy, sortDir } |
| `x-selection-change` | 选中变更前（cancelable）：detail:{ row, selected, rows, keys }；被取消则回退 |

### x-table · 插槽 Slots

| 插槽 | 说明 |
| --- | --- |
| `pagination` | 投 &lt;x-pagination&gt;（可带 page-size-options），表格自动双向接线（下发 total/pageSize/page、接住翻页与换档驱动本地重切或远程 reload） |
| `loading` | 自定义加载面板；缺省叠一层 x-spinner 浮层于当前数据之上 |
| `empty` | 自定义空态面板；缺省「暂无数据」 |
| `error` | 自定义错误面板；缺省「加载失败」 |
| `default` | 放置若干 &lt;x-table-column&gt;（不可见配置件），声明列 |

### x-table-column · 列配置件属性

| 属性 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| `field` | 绑定数据键；支持点路径 a.b.c 读嵌套 | string | '' |
| `title` | 表头文本 | string | '' |
| `width` | 列宽：CSS 长度或纯数字（按 px 补）；空=自适应 | string | '' |
| `align` | 水平对齐（反射） | 'left' \| 'center' \| 'right' | 'left' |
| `sortable` | 本列可排序（反射）：表头交互 + 参与排序 | boolean | false |
| `visible` | 本列是否参与渲染（反射） | boolean | true |
| `formatter` | 单元格文本格式化 (value,row,index)=&gt;string（仅 property） | function | — |
| `template（子元素）` | 富单元格：列内放原生 &lt;template&gt;，每行克隆作整格，支持 {{value}} / {{index}} / {{row.a.b}} 插值（文本+属性），让位于 cell、优先于 formatter；格内交互件点击不触发行选中 | — | — |
| `cell` | 富单元格工厂（仅 property，叫 cell 不叫 render 是为避开基类模板方法）：(value,row,index) =&gt; Node｜string｜null；Node 直接进格、字符串走 textContent、null/undefined 落回 template/formatter；动态逻辑与框架组件岛入口，须纯工厂（重建会重复调用） | function | — |
| `cleanup` | cell 格回收钩子（仅 property）：重建丢弃旧 cell Node 格前、及宿主被移出文档时调用；框架场景在此 unmount 组件岛防泄漏；template/文本格不调 | function | — |

---

> 本文由 `scripts/gen-docs.mjs` 从文档站 `demo-vue/src/pages/Table.vue` 自动生成；修改示例或文档请改源页后运行 `npm run gen:docs`。
