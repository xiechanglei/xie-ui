---
id: "combo-chart"
title: "Combo Chart 组合图"
category: "charts"
categoryLabel: "图表组件"
tag: "x-combo-chart"
source: "demo-vue/src/pages/ComboChart.vue"
---

# Combo Chart 柱线组合图

图表子包 `@xie-work/xie-ui/charts` 的柱线组合图：同一画布内混排柱系列与折线系列，可把系列分别绑定到左 / 右数值轴。`series` 逐项声明 `type`（bar / line）与 `axis`（left / right），支持折线平滑、面积渐变、null 断线、常驻数值标注、`flow / pulse` 氛围效果与轮播；悬停按分类高亮并列出各系列数值，点击派发 `x-select`。

## 引入

与其他图表共用子包入口，引入一次即注册全部图表标签。

```js
import '@xie-work/xie-ui';
import '@xie-work/xie-ui/charts';
```

## 示例

### 基础柱线组合（单轴）

series 中 type 为 bar 的按分类分组并排，type 为 line 的叠加绘制；smooth 平滑、area 开启折线下方面积渐变，同轴系列共享 nice 刻度

```html
<x-combo-chart id="combo-basic" legend height="280"></x-combo-chart>
```

```js
const chart = document.querySelector("#combo-basic");
chart.labels = ["1 月", "2 月", "3 月", "4 月", "5 月", "6 月"];
chart.series = [
  { name: "销量", type: "bar", axis: "left", data: [120, 200, 150, 180, 210, 160] },
  { name: "利润", type: "line", axis: "left", smooth: true, area: true, data: [60, 90, 75, 88, 102, 84] }
];
```

### 左右双数值轴

axis="right" 的系列独立计算量程并在右侧标注刻度；左侧柱图与右侧折线各有自己的 nice 刻度，互不挤压

```html
<x-combo-chart id="combo-dual" legend height="280"></x-combo-chart>
```

```js
const chart = document.querySelector("#combo-dual");
chart.labels = ["1 月", "2 月", "3 月", "4 月", "5 月", "6 月"];
chart.series = [
  { name: "销售额", type: "bar", axis: "left", color: "primary", data: [320, 420, 380, 510, 460, 600] },
  { name: "环比增长", type: "line", axis: "right", color: "warning", smooth: true, data: [8, 12, -4, 15, 6, 18] }
];
```

### 常驻数值标注 values + formatter

values 同时标注柱顶与折线点，LabelPlacer 自动避让冲突；formatter 接收 seriesName 可按系列定制文本，tooltip 同步生效

```html
<x-combo-chart id="combo-values" values legend height="300"></x-combo-chart>
```

```js
const chart = document.querySelector("#combo-values");
chart.labels = ["1 月", "2 月", "3 月", "4 月", "5 月", "6 月"];
chart.series = [
  { name: "销量", type: "bar", axis: "left", data: [120, 200, 150, 180, 210, 160] },
  { name: "利润", type: "line", axis: "left", smooth: true, area: true, data: [60, 90, 75, 88, 102, 84] }
];
chart.formatter = (value, ctx) => (ctx.seriesName === "利润" ? value + " 万" : value + " 件");
```

### 点击选择 x-select

点击分类带派发可冒泡事件；detail.values 逐系列列出数值，detail.value 取首个系列

```html
<x-combo-chart id="combo-click" legend height="280"></x-combo-chart>
<div id="combo-log" class="demo-status">点击分类带查看 x-select 事件</div>
```

```js
const chart = document.querySelector("#combo-click");
chart.labels = ["1 月", "2 月", "3 月", "4 月", "5 月", "6 月"];
chart.series = [
  { name: "销售额", type: "bar", axis: "left", color: "primary", data: [320, 420, 380, 510, 460, 600] },
  { name: "环比增长", type: "line", axis: "right", color: "warning", smooth: true, data: [8, 12, -4, 15, 6, 18] }
];
chart.addEventListener("x-select", (e) => {
  const { label, values } = e.detail;
  const parts = values.map((v) => v.seriesName + " " + v.value).join(" / ");
  document.querySelector("#combo-log").textContent = `x-select → ${label}：${parts}`;
});
```

### 扫光动画与分类轮播

effects="flow pulse" 柱内扫光 + 折线流光 + 各系列焦点脉冲（柱系列最高正值柱顶 / 线系列末个有效点）；cycle 逐分类切换高亮带与锚定提示，悬停暂停、离屏或页面隐藏自动停

```html
<x-combo-chart id="combo-effects" effects="flow pulse" cycle cycle-interval="1600" legend height="280"></x-combo-chart>
```

```js
const chart = document.querySelector("#combo-effects");
chart.labels = ["1 月", "2 月", "3 月", "4 月", "5 月", "6 月"];
chart.series = [
  { name: "销量", type: "bar", axis: "left", data: [120, 200, 150, 180, 210, 160] },
  { name: "利润", type: "line", axis: "left", smooth: true, area: true, data: [60, 90, 75, 88, 102, 84] }
];
```

## 设计要点

绘制前先按 `axis` 拆分系列：左右两侧各自用 `niceScale` 计算含 0 基线的刻度（一侧无系列时借用对侧量程），网格线优先取左轴刻度；左轴标签右对齐于 `padL − 8`，右轴标签左对齐于 `w − padR + 8`，两侧留白依最长刻度文字估算（上限画布宽 35%），底部留 26px 给分类标签并按宽度自动步进。柱系列只在 `type === "bar"` 之间分组：组宽 `min(72% 分类带宽, 56px)`，组内柱间留 `min(3px, 组宽 6%)` 细缝，柱顶 / 柱底圆角取 `min(4px, 柱宽/2)`，柱体从各自轴上的零线向上或向下生长。

**折线与标注**：线系列按分类中心取点，遇到 `null` 或非有限值即断开分段；每段 ≥ 2 点绘制折线（`smooth` 走单调三次样条），开启 `area` 时先用 `addAreaGradient` 在 `<defs>` 生成系列色渐变并绘制闭合面积。所有有效点绘制 `r=3` 数据点并参与 `values` 标注（候选先经 `LabelPlacer` 统一避让）；`formatter` 收到的 ctx 含 `seriesIndex` 与 `seriesName`。

**交互与动效**：指针横坐标换算到 SVG 后按 `floor((px − padL) / bandW)` 吸附分类，移动整条高亮带并浮层逐系列列值；点击派发 `x-select`（含 `values` 与 `item`）。`cycle` 用各分类所有系列最小顶部坐标作为提示锚点；`flow` 复用柱体扫光与折线流光，`pulse` 为每个系列生成一个焦点脉冲。暴露 `part="base/legend/plot/svg/empty/tooltip/bar/line/point/area/value-label"`。

## API

### 属性 Attributes / Properties

| 属性 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| `height` | 图表高度（写局部变量，纯数字按 px） | string | '240px' |
| `label` | 无障碍名；缺省按图表类型生成摘要 | string | '' |
| `grid` | 显示横向网格线（反射） | boolean | true |
| `legend` | 显示图例（默认不显示；写 legend 属性或设 legend=true 才显示，未命名系列回退「系列 N」）（反射） | boolean | false |
| `values` | 常驻显示每个柱 / 折线点的数值标注；空间不足时由 LabelPlacer 自动避让（反射） | boolean | false |
| `labels` | 分类标签；缺省回退「1..n」（property） | string[] | [] |
| `series` | 系列列表：`{ name?, type?: "bar"\|"line", axis?: "left"\|"right", data: (number\|null)[], color?, smooth?, area? }`；缺省 type=bar、axis=left；null 在折线上断线（property） | ComboSeries[] | [] |
| `data` | 单柱系列简写，等价于 `series = [{ type: "bar", data }]`（property） | (number\|null)[] | [] |
| `formatter` | 数值格式化函数 `(value, ctx) =&gt; string`，ctx 含 `index`、`label`、`seriesIndex`、`seriesName`，同时作用于常驻标注与 tooltip（property） | (value, ctx) =&gt; string | undefined |
| `animated` | 动效总开关：关闭后入场 / 氛围 / 轮播全部停用（反射） | boolean | true |
| `effects` | 氛围效果名单，空格分隔：内置 `flow`（柱体扫光 / 折线流光）/ `pulse`（各系列焦点脉冲），可注册扩展（反射） | string | '' |
| `cycle` | 按分类轮播高亮带与锚定提示；指针悬停暂停（反射） | boolean | false |
| `cycleInterval` | 轮播间隔毫秒，范围 400–60000（反射） | string | '2400' |

### 事件 Events

| 事件 | 说明 |
| --- | --- |
| `x-select` | 点击分类带时派发（冒泡且 composed）；detail 含 `{ index, label, value, seriesIndex, seriesName, values, item }`，`values` 逐系列列出 `{ seriesIndex, seriesName?, value }` |

### 样式部件 Parts

| part | 所属 | 说明 |
| --- | --- | --- |
| `base` | x-combo-chart | 根容器 |
| `legend` | x-combo-chart | 图例条 |
| `plot` | x-combo-chart | 绘图区（ResizeObserver 观测对象） |
| `svg` | x-combo-chart | SVG 画布 |
| `empty` | x-combo-chart | 空态层 |
| `tooltip` | x-combo-chart | 浮层提示 |
| `bar` | x-combo-chart | 柱体路径（.chart-bar） |
| `line` | x-combo-chart | 折线路径（.chart-line） |
| `point` | x-combo-chart | 折线数据点（.chart-dot.dot） |
| `area` | x-combo-chart | 折线下方渐变面积（.chart-area） |
| `value-label` | x-combo-chart | 常驻数值标注文本（.data-label） |

---

> 本文由 `scripts/gen-docs.mjs` 从文档站 `demo-vue/src/pages/ComboChart.vue` 自动生成；修改示例或文档请改源页后运行 `npm run gen:docs`。
