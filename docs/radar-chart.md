---
id: "radar-chart"
title: "Radar Chart 雷达图"
category: "charts"
categoryLabel: "图表组件"
tag: "x-radar-chart"
source: "demo-vue/src/pages/RadarChart.vue"
---

# Radar Chart 雷达图

图表子包 `@xie-work/xie-ui/charts` 的雷达图。全部系列取最大值后经 nice 刻度确定量程，按维度均分角度绘制多边形网格环、辐条与顶部轴刻度；支持多系列叠加、轮廓 / 面积两种形态、常驻顶点数值标注、多边形流光与峰值脉冲，指针悬停命中最近顶点并高亮当前系列、淡出其余系列，浮层展示维度 / 系列 / 数值，点击派发 `x-select`。

## 引入

与其他图表共用子包入口，引入一次即注册全部图表标签。

```js
import '@xie-work/xie-ui';
import '@xie-work/xie-ui/charts';
```

## 示例

### 基础单系列

labels 传维度、data 传单系列数值即可；维度从 12 点方向顺时针排布，量程按 nice 刻度取整；默认不显示图例，需要时写 legend

```html
<x-radar-chart id="rc-basic" height="300"></x-radar-chart>
```

```js
const chart = document.querySelector("#rc-basic");
chart.labels = ["销售", "市场", "研发", "客服", "运营", "产品"];
chart.data = [78, 62, 85, 54, 70, 88];
```

### 多系列与图例

显式写 legend 才显示系列图例（未命名系列回退「系列 N」）；各系列共享同一量程，填充面 0.18 透明度叠加，便于对比差异

```html
<x-radar-chart id="rc-multi" legend height="320"></x-radar-chart>
```

```js
const chart = document.querySelector("#rc-multi");
chart.labels = ["销售", "市场", "研发", "客服", "运营", "产品"];
chart.series = [
  { name: "本季度", data: [82, 65, 88, 58, 74, 90] },
  { name: "上季度", data: [68, 72, 76, 64, 60, 80] }
];
```

### 常驻数值标注 values

values 在每个顶点外侧显示数值，与轴名或刻度冲突自动跳过；formatter 同时作用于常驻标注与 tooltip

```html
<x-radar-chart id="rc-values" values height="320"></x-radar-chart>
```

```js
const chart = document.querySelector("#rc-values");
chart.labels = ["销售", "市场", "研发", "客服", "运营", "产品"];
chart.data = [68, 54, 82, 46, 62, 76];
chart.formatter = (value) => value + " 分";
```

### 轮廓模式与自定义颜色

脚本里设 chart.area = false 关闭填充面，仅保留轮廓与顶点；series.color 支持语义角色、`--变量` 或任意 CSS 颜色

```html
<x-radar-chart id="rc-outline" legend height="320"></x-radar-chart>
```

```js
const chart = document.querySelector("#rc-outline");
chart.area = false; // 默认 true；关闭填充面写 property（Vue 用 :area="false"）
chart.labels = ["销售", "市场", "研发", "客服", "运营", "产品"];
chart.series = [
  { name: "方案 A", data: [70, 60, 80, 50, 65, 75], color: "primary" },
  { name: "方案 B", data: [55, 78, 62, 72, 84, 58], color: "success" }
];
```

### 点击选择 x-select

点击顶点派发可冒泡事件；detail 含维度下标 / 标签、数值与系列信息，detail.item 带轴下标与系列下标

```html
<x-radar-chart id="rc-click" legend height="300"></x-radar-chart>
<div id="rc-log" class="demo-status">点击顶点查看 x-select 事件</div>
```

```js
const chart = document.querySelector("#rc-click");
chart.labels = ["销售", "市场", "研发", "客服", "运营", "产品"];
chart.series = [
  { name: "本季度", data: [82, 65, 88, 58, 74, 90] },
  { name: "上季度", data: [68, 72, 76, 64, 60, 80] }
];
chart.addEventListener("x-select", (e) => {
  const { label, value, seriesName } = e.detail;
  document.querySelector("#rc-log").textContent = `x-select → ${seriesName} · ${label}：${value}`;
});
```

### 流光脉冲与顶点轮播

effects="flow pulse" 数据多边形白色高光扫过 + 各系列峰值顶点脉冲；cycle 展平所有系列有效顶点逐个高亮，当前系列保持不透明、其余系列淡出

```html
<x-radar-chart id="rc-cycle" effects="flow pulse" cycle cycle-interval="1500" legend height="320"></x-radar-chart>
```

```js
const chart = document.querySelector("#rc-cycle");
chart.labels = ["销售", "市场", "研发", "客服", "运营", "产品"];
chart.series = [
  { name: "本季度", data: [82, 65, 88, 58, 74, 90] },
  { name: "上季度", data: [68, 72, 76, 64, 60, 80] }
];
```

## 设计要点

维度数取 `labels.length` 与最长系列数据长度的较大值，不足 3 个维度或无任何有限值时进入空态。全部系列扫描出最大值后跑 `niceScale(0, max, 4)` 得到量程上限与正刻度数组，正刻度即网格环数量；半径 `R = min((画布宽 − 2 × sidePad) / 2, (画布高 − 56) / 2)`，其中 `sidePad` 依最长轴名估算宽自适应（上限画布宽 34%），上下各留 28px 供 12 点 / 6 点方向轴名使用。每个维度角度为 `−π/2 + 2πi/n`，网格环与数据多边形共用 `polygonPath` 闭合路径；最外环加 `.outer` 强调，辐条连圆心至最外顶点，正刻度文本沿 12 点轴偏右绘制于各环上（`.radar-tick` 带背景色描边光晕避免压线）。

**数据与标注**：每个系列按 `max(0, min(1, value / scopeMax))` 映射半径，缺省 / 非有限值按 0 落在圆心（不绘制顶点）；`area` 默认开启时画 `path.chart-radar` 填充面（系列色 0.18 透明度）与 2px 轮廓，关闭后仅保留 `path.chart-radar-line` 轮廓；有限值顶点画 `circle.dot.radar-point`（半径 3px）。`values` 复用 `LabelPlacer`：先预留全部轴名与刻度盒，再在各顶点沿径向向外 10px 处尝试放置标注，按顶点所在象限选 `start / end / middle` 对齐，冲突跳过；`formatter` 的 ctx 带轴下标、轴名、系列下标与系列名。轴名与刻度节点绘制顺序排在数据系列之后，避免被半透明面积覆盖。

**交互与动效**：命中检测把指针坐标换算到 SVG 坐标系后遍历全部有效顶点，取距离 ≤ 16px 的最近点；命中后 `.hover-ring` 移至顶点并染当前系列色，其余 `.radar-series` 加 `.dim`（0.28 不透明度，带过渡），tooltip 标题为维度名、行依次列出系列（单系列无名时省略）与数值；未命中或指针离开即清除。点击派发 `x-select`。`cycle` 按系列顺序展平有效顶点轮播，每步复用同一高亮与提示逻辑并重挂 `.is-switch`。`flow` 把每个 `path.chart-radar`（无填充面时回退 `path.chart-radar-line`）克隆为白色 `.flow-radar` 错峰扫光；`pulse` 取各系列最大值顶点作为脉冲锚点。暴露 `part="base/legend/plot/svg/empty/tooltip/area/line/point/value-label"`，可直接覆写 `.radar-ring`、`.radar-series`、`.flow-radar` 或 `.radar-point` 定制外观。

## API

### 属性 Attributes / Properties

| 属性 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| `height` | 图表高度（写局部变量，纯数字按 px） | string | '240px' |
| `label` | 无障碍名；缺省按图表类型生成摘要 | string | '' |
| `area` | 填充数据多边形（半透明面积）；默认 true，关闭写 `el.area = false`（Vue 用 `:area="false"`）后仅绘制轮廓与顶点（反射） | boolean | true |
| `legend` | 显示图例（默认不显示；写 legend 属性或设 legend=true 才显示，未命名系列回退「系列 N」）（反射） | boolean | false |
| `values` | 常驻显示每个顶点的数值标注，与轴名冲突自动跳过（反射） | boolean | false |
| `formatter` | 数值格式化函数 `(value, ctx) =&gt; string`，ctx 含 `index / label / seriesIndex / seriesName`，同时作用于常驻标注与 tooltip（property） | (value, ctx) =&gt; string | undefined |
| `animated` | 动效总开关：关闭后入场 / 氛围 / 轮播全部停用（反射） | boolean | true |
| `effects` | 氛围效果名单，空格分隔：内置 `flow`（多边形高光）/ `pulse`（各系列峰值顶点脉冲），可注册扩展（反射） | string | '' |
| `cycle` | 展平所有系列有效顶点逐个轮播高亮并切换锚定提示；指针悬停暂停（反射） | boolean | false |
| `cycleInterval` | 轮播间隔毫秒，范围 400–60000（反射） | string | '2400' |
| `labels` | 维度（轴）名称，从 12 点方向顺时针排布，至少 3 个；缺省回退「维度 N」（property） | string[] | [] |
| `series` | 多系列 `{ name?, data: (number\|null)[], color? }[]`；缺省 / 非有限值按 0 处理（property） | RadarSeries[] | [] |
| `data` | 单系列简写，等价 `series = [{ data }]`（property） | (number\|null)[] | [] |

### 事件 Events

| 事件 | 说明 |
| --- | --- |
| `x-select` | 点击顶点时派发（冒泡且 composed）；detail 含 `{ index, label, value, seriesIndex, seriesName, item }`，item 含 `label / value / axisIndex / seriesIndex / seriesName` |

### 样式部件 Parts

| part | 所属 | 说明 |
| --- | --- | --- |
| `base` | x-radar-chart | 根容器 |
| `legend` | x-radar-chart | 图例行 |
| `plot` | x-radar-chart | 绘图区（ResizeObserver 观测对象） |
| `svg` | x-radar-chart | SVG 画布 |
| `empty` | x-radar-chart | 空态层 |
| `tooltip` | x-radar-chart | 浮层提示 |
| `area` | x-radar-chart | 数据多边形填充面（.chart-radar，仅 area 开启时） |
| `line` | x-radar-chart | 数据多边形轮廓（.chart-radar-line） |
| `point` | x-radar-chart | 单个顶点圆点（.dot.radar-point） |
| `value-label` | x-radar-chart | 常驻顶点数值标注（.data-label） |

---

> 本文由 `scripts/gen-docs.mjs` 从文档站 `demo-vue/src/pages/RadarChart.vue` 自动生成；修改示例或文档请改源页后运行 `npm run gen:docs`。
