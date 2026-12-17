---
id: "bar-chart"
title: "Bar Chart 柱状图"
category: "charts"
categoryLabel: "图表组件"
tag: "x-bar-chart"
source: "demo-vue/src/pages/BarChart.vue"
---

# Bar Chart 柱状图

图表子包 `@xie-work/xie-ui/charts` 的柱状图 / 条形图，支持分组与堆叠、横向切换、正负值双向着色、圆角柱端与网格/图例。指针悬停高亮整个分类带并浮层列出各系列数值，点击派发 `x-select`；颜色与折线图同一套语义令牌体系。

## 引入

与折线图共用图表子包入口，引入一次即注册全部图表标签。

```js
import '@xie-work/xie-ui';
import '@xie-work/xie-ui/charts';
```

## 示例

### 基础柱状

data 单系列简写；按分类等分带宽，柱宽自适应并在过大时封顶 56px

```html
<x-bar-chart id="bc-basic" height="240"></x-bar-chart>
```

```js
const chart = document.querySelector("#bc-basic");
chart.labels = ["Q1", "Q2", "Q3", "Q4"];
chart.data = [180, 240, 200, 320];
```

### 分组多系列

同分类下多系列并排；写 legend 才显示系列图例，悬停浮层逐系列列出

```html
<x-bar-chart id="bc-group" legend height="260"></x-bar-chart>
```

```js
const chart = document.querySelector("#bc-group");
chart.labels = ["周一", "周二", "周三", "周四", "周五"];
chart.series = [
  { name: "线上", data: [120, 180, 150, 220, 260] },
  { name: "线下", data: [80, 110, 95, 130, 150] }
];
```

### 横向条形 horizontal

horizontal 交换坐标轴：分类沿 y 轴、数值沿 x 轴；条形从零线向右生长，values 标注在条形末端外侧

```html
<x-bar-chart id="bc-horiz" horizontal values height="260"></x-bar-chart>
```

```js
const chart = document.querySelector("#bc-horiz");
chart.labels = ["直接访问", "搜索引擎", "邮件营销", "联盟广告", "视频广告"];
chart.data = [335, 548, 234, 135, 148];
```

### 堆叠 stacked

同分类多系列累加（正值向上、负值向下）；仅最外层一段做圆角避免内部出现缝隙

```html
<x-bar-chart id="bc-stack" stacked legend height="260"></x-bar-chart>
```

```js
const chart = document.querySelector("#bc-stack");
chart.labels = ["周一", "周二", "周三", "周四", "周五", "周六", "周日"];
chart.series = [
  { name: "自然流量", data: [120, 132, 101, 134, 90, 230, 210] },
  { name: "付费推广", data: [220, 182, 191, 234, 290, 330, 310] },
  { name: "推荐转化", data: [150, 232, 201, 154, 190, 330, 410] }
];
```

### 负值

y 轴自动同时容纳正负并含 0 基线；负值柱从零线向下生长、圆角落在柱底

```html
<x-bar-chart id="bc-neg" height="240"></x-bar-chart>
```

```js
const chart = document.querySelector("#bc-neg");
chart.labels = ["1月", "2月", "3月", "4月", "5月", "6月"];
chart.data = [-40, 20, 55, -18, 70, -30];
```

### 常驻标注与堆叠总量

stacked + values 时每组只标注正/负累计总量，避免逐段标签堆叠；formatter 同时作用于标注与 tooltip

```html
<x-bar-chart id="bc-values" stacked values legend height="260"></x-bar-chart>
```

```js
const chart = document.querySelector("#bc-values");
chart.labels = ["周一", "周二", "周三", "周四", "周五"];
chart.series = [
  { name: "线上", data: [120, 180, 150, 220, 260] },
  { name: "线下", data: [80, 110, 95, 130, 150] }
];
chart.formatter = (value) => value + " 单";
```

### 扫光动画与分类轮播

effects="flow pulse" 柱内扫光 + 最高柱脉冲；cycle 逐分类切换高亮带与锚定提示，悬停暂停、离屏或页面隐藏自动停

```html
<x-bar-chart id="bc-cycle" effects="flow pulse" cycle cycle-interval="1800" legend height="260"></x-bar-chart>
```

```js
const chart = document.querySelector("#bc-cycle");
chart.labels = ["周一", "周二", "周三", "周四", "周五"];
chart.series = [
  { name: "线上", data: [120, 180, 150, 220, 260] },
  { name: "线下", data: [80, 110, 95, 130, 150] }
];
```

## 设计要点

分类带宽 `plotW / n`，每组占带宽 66% 且封顶 56px；分组内柱间留 `min(3px, 组宽 6%)` 细缝，柱顶圆角取 `min(4px, 柱宽/2)` 并在柱高过小时自动收小，避免小值柱变胶囊。堆叠模式先按分类求正负累计再定 y 域，逐段累计绘制，只有最外层一段带圆角；负值柱圆角落在柱底，正向柱从零线向上生长、负向柱淡入。`horizontal` 仅交换坐标轴：分类标签移自左侧、数值刻度在底部，柱体用横向圆角路径绘制并从零线向右生长（负值向左），命中层改按指针 y 坐标索引分类，轮播锚点落在最长条形末端，柱体扫光也自动改为横向。与折线图共享 nice 刻度、万/亿压缩、分类标签按宽度步进、`role="img"` + `aria-label`、入场动画与 `prefers-reduced-motion` 停用策略。悬停层以整组高亮带（`.hover-band`）替代单柱高亮，提示框一次列出该分类下所有系列数值。

**常驻标注**沿用统一底层规则：`values` 开启时顶部与右侧预留空间，候选标签由 `LabelPlacer` 统一避让（分组逐柱、堆叠每组只标正/负总量），负值标在柱底下方，统一 `.data-label` 样式与 `formatter` 文本。**动效体系**与折线图一致：`flow` 用 `clipPath` 裁出柱形、渐变亮带纵向扫光；`pulse` 围绕最高正值柱顶脉冲；`cycle` 逐分类移动高亮带并显示锚定提示，悬停暂停、离开后恢复。时间参数与 `part` 暴露同折线图，并新增 `part="bar/value-label"`。

暴露 `part="base/legend/plot/svg/empty/tooltip/bar/value-label"`，颜色与高度覆写同折线图。

## API

### 属性 Attributes / Properties

| 属性 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| `height` | 图表高度（写局部变量，纯数字按 px） | string | '240px' |
| `label` | 无障碍名；缺省按图表类型生成摘要 | string | '' |
| `stacked` | 堆叠模式：同分类多系列正负分别累加（反射） | boolean | false |
| `horizontal` | 横向条形模式：交换坐标轴，分类沿 y 轴、数值沿 x 轴（反射） | boolean | false |
| `grid` | 显示横向网格线（反射） | boolean | true |
| `legend` | 显示图例（默认不显示；写 legend 属性或设 legend=true 才显示）（反射） | boolean | false |
| `values` | 常驻显示数值标注：分组柱逐柱、堆叠柱显示整组总量，碰撞自动跳过（反射） | boolean | false |
| `formatter` | 数值格式化函数 `(value, ctx) =&gt; string`，同时作用于常驻标注与 tooltip 数值（property） | (value, ctx) =&gt; string | undefined |
| `animated` | 动效总开关：关闭后入场 / 氛围 / 轮播全部停用（反射） | boolean | true |
| `effects` | 氛围效果名单，空格分隔：内置 `flow` / `pulse`，可用 registerChartEffect 扩展（反射） | string | '' |
| `cycle` | 逐分类轮播高亮带并切换锚定提示；指针悬停暂停（反射） | boolean | false |
| `cycleInterval` | 轮播间隔毫秒，范围 400–60000（反射） | string | '2400' |
| `labels` | 横轴分类标签（property，数组不进 attribute） | string[] | [] |
| `series` | 多系列数据，`{ name?, data, color? }[]` | ChartSeries[] | [] |
| `data` | 单系列简写，等价 `series = [{ data }]` | (number \| null)[] | [] |

### 事件 Events

| 事件 | 说明 |
| --- | --- |
| `x-select` | 点击分类时派发（冒泡且 composed）；detail 含 `{ index, label, value, seriesIndex, seriesName, values, item }` |

### 样式部件 Parts

| part | 所属 | 说明 |
| --- | --- | --- |
| `base` | x-bar-chart | 根容器 |
| `legend` | x-bar-chart | 图例行 |
| `plot` | x-bar-chart | 绘图区（ResizeObserver 观测对象） |
| `svg` | x-bar-chart | SVG 画布 |
| `empty` | x-bar-chart | 空态层 |
| `tooltip` | x-bar-chart | 浮层提示 |
| `bar` | x-bar-chart | 单个柱体路径（.chart-bar） |
| `value-label` | x-bar-chart | 常驻数值标注文本（.data-label） |

---

> 本文由 `scripts/gen-docs.mjs` 从文档站 `demo-vue/src/pages/BarChart.vue` 自动生成；修改示例或文档请改源页后运行 `npm run gen:docs`。
