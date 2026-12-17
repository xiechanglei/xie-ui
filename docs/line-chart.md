---
id: "line-chart"
title: "Line Chart 折线图"
category: "charts"
categoryLabel: "图表组件"
tag: "x-line-chart"
source: "demo-vue/src/pages/LineChart.vue"
---

# Line Chart 折线图

图表子包 `@xie-work/xie-ui/charts` 的折线图，零第三方依赖、手写 SVG。按容器真实像素重绘，支持多系列、面积渐变、单调平滑、阶梯步进、堆叠、数据点与空值断线；指针悬停吸附最近分类并浮层展示各系列数值，点击派发 `x-select`。颜色默认引用语义令牌（`--_chart-1..6`），切换主题或明暗零重绘。

## 引入

图表组件独立自包含在子包入口，一次引入即注册全部图表标签；与主入口可同时引入（令牌注入幂等）。

```js
import '@xie-work/xie-ui';
import '@xie-work/xie-ui/charts';
```

## 示例

### 基础折线

labels + 单系列 data 简写；缺省带数据点、横向网格与 y 轴刻度

```html
<x-line-chart id="lc-basic" height="240"></x-line-chart>
```

```js
const chart = document.querySelector("#lc-basic");
chart.labels = ["1月", "2月", "3月", "4月", "5月", "6月", "7月"];
chart.data = [120, 200, 150, 280, 240, 320, 380];
```

### 多系列与图例

写 legend 才显示系列图例（未命名系列回退「系列 N」）；悬停时提示框列出所有系列数值

```html
<x-line-chart id="lc-multi" legend height="260"></x-line-chart>
```

```js
const chart = document.querySelector("#lc-multi");
chart.labels = ["1月", "2月", "3月", "4月", "5月", "6月"];
chart.series = [
  { name: "访问量", data: [120, 180, 160, 240, 280, 320] },
  { name: "转化量", data: [60, 90, 85, 130, 150, 190] }
];
```

### 面积与平滑

area 叠加系列色渐变填充，smooth 使用单调三次 Hermite（曲线不过冲）

```html
<x-line-chart id="lc-area" area smooth height="220"></x-line-chart>
```

```js
const chart = document.querySelector("#lc-area");
chart.labels = ["1日", "2日", "3日", "4日", "5日", "6日", "7日", "8日", "9日", "10日"];
chart.data = [32, 48, 41, 68, 59, 84, 76, 98, 88, 112];
```

### 堆叠面积 stacked

stacked 开启后同分类多系列按正负分别累加；area 在每个系列顶部与自身基线之间填充渐变带，悬停与标注仍按各系列原始值展示

```html
<x-line-chart id="lc-stack" stacked area legend height="280"></x-line-chart>
```

```js
const chart = document.querySelector("#lc-stack");
chart.labels = ["1月", "2月", "3月", "4月", "5月", "6月"];
chart.series = [
  { name: "自然流量", data: [120, 132, 101, 134, 90, 230] },
  { name: "付费推广", data: [220, 182, 191, 234, 290, 330] },
  { name: "推荐转化", data: [150, 232, 201, 154, 190, 330] }
];
```

### 阶梯线 step

step 以水平-垂直步进连接相邻数据点，优先于 smooth；适合阶梯计费、分层阈值等离散跳变场景

```html
<x-line-chart id="lc-step" step height="220"></x-line-chart>
```

```js
const chart = document.querySelector("#lc-step");
chart.labels = ["1月", "2月", "3月", "4月", "5月", "6月", "7月"];
chart.data = [120, 200, 150, 280, 240, 320, 380];
```

### 空值断线与自定义颜色

data 中的 null 把折线断开；color 可写语义角色（primary/success/warning/danger/info/secondary/default）、`--变量` 或任意 CSS 颜色

```html
<x-line-chart id="lc-gap" legend height="220"></x-line-chart>
```

```js
const chart = document.querySelector("#lc-gap");
chart.labels = ["周一", "周二", "周三", "周四", "周五", "周六", "周日"];
chart.series = [
  { name: "A 渠道", color: "secondary", data: [140, 180, null, 250, 220, null, 320] },
  { name: "B 渠道", color: "info", data: [90, 130, 150, null, 190, 230, 260] }
];
```

### 常驻数值标注 values

values 在每个数据点上方常驻显示数值，碰撞时先到先得自动跳过；formatter property 同时作用于常驻标注与 tooltip 数值

```html
<x-line-chart id="lc-values" values height="260"></x-line-chart>
```

```js
const chart = document.querySelector("#lc-values");
chart.labels = ["1月", "2月", "3月", "4月", "5月", "6月"];
chart.data = [1200, 2400, 1850, 3600, 2900, 4200];
chart.formatter = (value) => (value / 1000).toFixed(1) + "k";
```

### 流动动画与节点轮播

effects 空格组合内置效果（flow 沿折线流动高光 / pulse 末点脉冲），cycle 逐节点轮播并切换锚定提示；指针进入暂停、离屏或页面隐藏自动停

```html
<x-line-chart id="lc-cycle" effects="flow pulse" cycle cycle-interval="1800" height="260"></x-line-chart>
```

```js
const chart = document.querySelector("#lc-cycle");
chart.labels = ["1月", "2月", "3月", "4月", "5月", "6月", "7月"];
chart.data = [120, 200, 150, 280, 240, 320, 380];
```

### 数据更新

重新赋 data 即触发重绘并播放一次入场动画；尺寸变化只重绘不重播

```html
<x-line-chart id="lc-live" height="220"></x-line-chart>
<div><x-button id="lc-refresh" variant="outline" size="sm">换一组数据</x-button></div>
```

```js
const chart = document.querySelector("#lc-live");
chart.labels = ["周一", "周二", "周三", "周四", "周五", "周六", "周日"];
chart.data = [120, 200, 150, 280, 240, 320, 380];
document.querySelector("#lc-refresh").addEventListener("click", () => {
  chart.data = chart.labels.map(() => 100 + Math.round(Math.random() * 280));
});
```

## 设计要点

绘制层全部手写 SVG DOM（`createElementNS`，零 innerHTML 注入），由 `ResizeObserver` 观测绘图区并按真实像素重绘，不用 `viewBox` 缩放文字。y 轴经 nice 刻度算法（1/2/2.5/5×10ⁿ）自动含 0，大数按万/亿压缩；x 标签按可用宽度自动步进避让。`smooth` 采用 Fritsch–Carlson 限幅的单调三次 Hermite，保持拐点不过冲；`step` 改用水平-垂直步进且优先于平滑；`stacked` 先按分类正负分别累加得到每段基线与顶部，面积路径用 `bandAreaPath` 在两者之间闭合填充，悬停点、values 标注与轮播锚点都跟随堆叠后的真实坐标，tooltip 仍显示各系列原始值。系列色只存 CSS 变量引用（角色 → `--xie-color-*`，缺省按序取 `--_chart-1..6`），主题或明暗切换零重绘；圆角线帽与 2px 线宽、数据点描边底色，整体偏现代简洁。

**常驻标注**是所有图表的底层规则：统一由 `core/label.ts` 的 `LabelPlacer` 做宽度估算与矩形碰撞避让（2px 间距、先到先得，冲突跳过），标注用 `.data-label` 带背景色 halo、不接管指针事件；`values` 开启时绘图区自动在顶部/右侧预留空间，`formatter` 同时统一标注与 tooltip 文本。**动效体系**分四类生命周期：入场（首绘/数据更新一次）、氛围（`effects` 常驻循环）、轮播（`cycle` 逐节点）、交互（悬停吸附/切换）；`animated` 为总开关，`prefers-reduced-motion` 下全部停用，页面隐藏或滚出视口时自动暂停无限动画与轮播，轮播在指针进入时暂停、离开 700ms 后恢复。时间与节奏由 CSS 令牌 `--xie-chart-duration` / `--xie-chart-duration-fast` / `--xie-chart-easing` / `--xie-chart-stagger` / `--xie-chart-flow-duration` 控制。暴露 `part="base/legend/plot/svg/empty/tooltip/value-label"`，系列色可覆写 `--_chart-1..6`，高度覆写 `--_chart-height`；`role="img"` + `aria-label` 提供无障碍摘要。

## 动效扩展

扩展分三层：① 样式层直接覆写令牌、`::part()` 或图元类名（`.chart-line` / `.chart-bar` / `.chart-slice` / `.data-label`）；② JS 层用 `registerChartEffect(name, factory)` 注册自定义氛围效果，与内置 `flow` / `pulse` 走同一注册表与清理机制；③ 子类层继承 `XChartElement`，读取 `effectMeta` 或覆写 `drawChart` / `cycleLength` / `showCycle` / `clearCycle`。

```js
import { registerChartEffect } from "@xie-work/xie-ui/charts";

// 工厂收到本次绘制的 svg 与几何 meta，可返回清理函数（重绘/断连时自动调用）
registerChartEffect("glow", ({ svg, meta }) => {
  const rings = (meta.pulsePoints || []).map((p) => {
    const ring = document.createElementNS("http://www.w3.org/2000/svg", "circle");
    ring.setAttribute("cx", p.x);
    ring.setAttribute("cy", p.y);
    ring.setAttribute("r", 6);
    ring.setAttribute("fill", "none");
    ring.setAttribute("stroke", p.color || "var(--xie-color-primary)");
    ring.setAttribute("class", "pulse-ring");
    svg.appendChild(ring);
    return ring;
  });
  return () => rings.forEach((el) => el.remove());
});

// 使用：<x-line-chart effects="flow glow" cycle></x-line-chart>
```

## API

### 属性 Attributes / Properties

| 属性 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| `height` | 图表高度（写局部变量，纯数字按 px） | string | '240px' |
| `label` | 无障碍名；缺省按图表类型生成摘要 | string | '' |
| `area` | 启用面积渐变填充（反射） | boolean | false |
| `smooth` | 单调三次平滑曲线，不过冲（反射） | boolean | false |
| `stacked` | 堆叠模式：同分类多系列按正负分别累加，area 会在各自基线与顶部之间填充（反射） | boolean | false |
| `step` | 阶梯线：水平-垂直步进，优先于 smooth（反射） | boolean | false |
| `dots` | 显示数据点（反射） | boolean | true |
| `grid` | 显示横向网格线（反射） | boolean | true |
| `legend` | 显示图例（默认不显示；写 legend 属性或设 legend=true 才显示）（反射） | boolean | false |
| `values` | 常驻显示每个数据点的数值标注，冲突自动跳过（反射） | boolean | false |
| `formatter` | 数值格式化函数 `(value, ctx) =&gt; string`，同时作用于常驻标注与 tooltip 数值（property） | (value, ctx) =&gt; string | undefined |
| `animated` | 动效总开关：关闭后入场 / 氛围 / 轮播全部停用（反射） | boolean | true |
| `effects` | 氛围效果名单，空格分隔：内置 `flow` / `pulse`，可用 registerChartEffect 扩展（反射） | string | '' |
| `cycle` | 逐节点轮播高亮并切换锚定提示；指针悬停暂停（反射） | boolean | false |
| `cycleInterval` | 轮播间隔毫秒，范围 400–60000（反射） | string | '2400' |
| `labels` | 横轴分类标签（property，数组不进 attribute） | string[] | [] |
| `series` | 多系列数据，`{ name?, data, color? }[]`；data 中的 null 会断线 | ChartSeries[] | [] |
| `data` | 单系列简写，等价 `series = [{ data }]` | (number \| null)[] | [] |

### 事件 Events

| 事件 | 说明 |
| --- | --- |
| `x-select` | 点击分类时派发（冒泡且 composed）；detail 含 `{ index, label, value, seriesIndex, seriesName, values, item }` |

### 样式部件 Parts

| part | 所属 | 说明 |
| --- | --- | --- |
| `base` | x-line-chart | 根容器 |
| `legend` | x-line-chart | 图例行 |
| `plot` | x-line-chart | 绘图区（ResizeObserver 观测对象） |
| `svg` | x-line-chart | SVG 画布 |
| `empty` | x-line-chart | 空态层 |
| `tooltip` | x-line-chart | 浮层提示 |
| `value-label` | x-line-chart | 常驻数值标注文本（.data-label） |

---

> 本文由 `scripts/gen-docs.mjs` 从文档站 `demo-vue/src/pages/LineChart.vue` 自动生成；修改示例或文档请改源页后运行 `npm run gen:docs`。
