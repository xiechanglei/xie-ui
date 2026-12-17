---
id: "gauge-chart"
title: "Gauge Chart 仪表盘"
category: "charts"
categoryLabel: "图表组件"
tag: "x-gauge-chart"
source: "demo-vue/src/pages/GaugeChart.vue"
---

# Gauge Chart 仪表盘

图表子包 `@xie-work/xie-ui/charts` 的仪表盘。240° 开口圆弧（150° → 390°）由底轨、阈值分段底弧、刻度、进度弧与端点圆点组成，中心绘制当前值与名称；支持 `ranges` 阈值分段自动着色、`formatter` 格式化、`flow / pulse` 氛围效果，以及用默认插槽接管中心区域。指针悬停弧段浮层展示当前值 / 占比 / 区间，点击派发 `x-select`。

## 引入

与其他图表共用子包入口，引入一次即注册全部图表标签。

```js
import '@xie-work/xie-ui';
import '@xie-work/xie-ui/charts';
```

## 示例

### 基础仪表盘

value / min / max 描述量程与当前值，caption 与 unit 组成中心文本；进度弧为圆头描边并按百分比绘制

```html
<x-gauge-chart id="gauge-basic" value="72" caption="完成率" unit="%" height="260"></x-gauge-chart>
```

```js
const chart = document.querySelector("#gauge-basic");
chart.value = 72;
chart.caption = "完成率";
chart.unit = "%";
```

### 阈值分段 ranges

ranges 按顺序从 min 起连续分段（每段 to 为上限），底弧按区间色以低透明度渲染；当前值落在哪段，进度弧与端点即取该段颜色，tooltip 额外列出区间名称

```html
<x-gauge-chart id="gauge-ranges" value="68" caption="CPU 使用率" unit="%" height="280"></x-gauge-chart>
```

```js
const chart = document.querySelector("#gauge-ranges");
chart.value = 68;
chart.caption = "CPU 使用率";
chart.unit = "%";
chart.ranges = [
  { to: 60, color: "success", label: "正常" },
  { to: 85, color: "warning", label: "偏高" },
  { to: 100, color: "danger", label: "告警" }
];
```

### 自定义刻度、颜色与格式化

ticks 控制刻度数量（2–12），color 指定进度色，formatter 同时作用于中心数值与 tooltip 数值

```html
<x-gauge-chart id="gauge-custom" min="0" max="600" caption="本月订单" ticks="7" color="info" height="280"></x-gauge-chart>
```

```js
const chart = document.querySelector("#gauge-custom");
chart.value = 420;
chart.min = 0;
chart.max = 600;
chart.ticks = 7;
chart.color = "info";
chart.caption = "本月订单";
chart.formatter = (value) => value.toLocaleString("zh-CN") + " 单";
```

### 点击选择 x-select

点击进度弧环带（允许 8px 容差）派发可冒泡事件；detail.percent 为当前值在量程中的百分比

```html
<x-gauge-chart id="gauge-click" caption="任务进度" unit="%" height="260"></x-gauge-chart>
<div id="gauge-log" class="demo-status">点击弧段查看 x-select 事件</div>
```

```js
const chart = document.querySelector("#gauge-click");
chart.value = 86;
chart.caption = "任务进度";
chart.unit = "%";
chart.addEventListener("x-select", (e) => {
  const { label, value, percent } = e.detail;
  document.querySelector("#gauge-log").textContent = `x-select → ${label}：${value}%（占比 ${percent}%）`;
});
```

### 氛围效果 flow + pulse

effects="flow pulse" 进度弧白色高光呼吸 + 端点圆点脉冲；关闭 animated 时入场描边与氛围动画全部停用

```html
<x-gauge-chart id="gauge-effects" value="72" caption="完成率" unit="%" effects="flow pulse" height="260"></x-gauge-chart>
```

```js
const chart = document.querySelector("#gauge-effects");
chart.value = 72;
chart.caption = "完成率";
chart.unit = "%";
```

### 中心插槽

在标签内放入内容即接管中心区域（隐藏 SVG 数值与名称），适合放图标、状态徽标或自定义排版

```html
<x-gauge-chart id="gauge-slot" min="0" max="100" height="260">
  <strong style="font-size: 28px">82%</strong>
  <span style="font-size: 12px; color: var(--xie-color-muted)">服务可用</span>
</x-gauge-chart>
```

```js
const chart = document.querySelector("#gauge-slot");
chart.value = 82;
```

## 设计要点

几何采用固定 150° → 390° 的 240° 开口弧：`start = 5π/6`、`sweep = 4π/3`，外半径 `R = min((w − 28) / 2, (h − 18) / 1.6)`，圆心 `cy = 10 + R`，弧宽 `arcW = clamp(R × 0.16, 8, 22)`，中心线半径 `arcR = R − arcW / 2`。轨道与进度弧由 `arcPath(cx, cy, arcR, start, angle)` 生成（自动切换 large-arc / sweep 标志），进度角按 `clamp((value − min) / (max − min), 0, 1) × sweep` 计算；进度弧在入场动画下写 `pathLength=1` 并挂 `.anim-line` 做描边绘制。刻度线位于弧外 `2–6px`，刻度文字在内侧 `arcR − arcW/2 − 9`（`R ≥ 54` 时显示），按角度余弦决定 `start / middle / end` 锚点。

**阈值分段**：`ranges` 依次把量程切成连续区间，底弧 `.gauge-range` 以 `opacity 0.3` 渲染；当前值取首个 `value ≤ to` 的区间（超出取末段）作为进度色，未配置 ranges 时使用 `color` 属性。中心数值字号 `clamp(R × 0.34, 20, 40)`，名称 12px 紧随其下；存在默认插槽内容时跳过 SVG 中心文本，并把 `.center` 定位到圆心。

**交互与动效**：命中检测把指针换算到 SVG 坐标后，要求径向距离落在 `arcR ± (arcW/2 + 8)` 且极角位于开口弧范围内；命中后浮层展示当前值 / 占比 / 区间名称，点击派发 `x-select`。`flow` 克隆进度弧为白色 `.flow-gauge` 做呼吸高光，`pulse` 在进度端点生成圆环脉冲；均遵循 `prefers-reduced-motion` 停用规则。暴露 `part="base/plot/svg/empty/center/tooltip/track/range/arc/value-label"`，可直接覆写 `.chart-gauge`、`.gauge-track`、`.flow-gauge` 等定制外观。

## API

### 属性 Attributes / Properties

| 属性 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| `height` | 图表高度（写局部变量，纯数字按 px） | string | '240px' |
| `label` | 无障碍名；缺省按 caption 或「仪表盘」生成摘要 | string | '' |
| `value` | 当前值（超出量程时进度弧夹紧到两端，中心文本仍显示原值）（反射） | number | 0 |
| `min` | 量程下限（反射） | number | 0 |
| `max` | 量程上限；须大于 min，否则进入空态（反射） | number | 100 |
| `unit` | 中心数值与 tooltip 的默认后缀单位（反射） | string | '' |
| `caption` | 中心数值下方的名称，同时作为 tooltip 标题（反射） | string | '' |
| `ticks` | 刻度数量（含两端），夹紧在 2–12（反射） | number | 5 |
| `color` | 进度色（语义角色 / `--变量` / 任意 CSS 颜色）；配置 ranges 时由区间色优先（反射） | string | '' |
| `ranges` | 阈值分段 `[{ to, color?, label? }]`：按数组顺序从 min 起连续分段，每段 `to` 为上限（含）；当前值落在首个 `value ≤ to` 的区间，超出取末段（property） | GaugeRange[] | [] |
| `formatter` | 数值格式化函数 `(value, ctx) =&gt; string`，ctx 含 `index` 与 `label`（caption）与 `percent`，同时作用于中心数值与 tooltip（property） | (value, ctx) =&gt; string | undefined |
| `animated` | 动效总开关：关闭后入场（进度弧描边绘制）/ 氛围全部停用（反射） | boolean | true |
| `effects` | 氛围效果名单，空格分隔：内置 `flow`（进度弧高光呼吸）/ `pulse`（端点圆点脉冲），可注册扩展（反射） | string | '' |

### 事件 Events

| 事件 | 说明 |
| --- | --- |
| `x-select` | 点击弧段时派发（冒泡且 composed）；detail 含 `{ index: 0, label, value, percent, item }`，item 含 `value / min / max / percent` |

### 样式部件 Parts

| part | 所属 | 说明 |
| --- | --- | --- |
| `base` | x-gauge-chart | 根容器 |
| `plot` | x-gauge-chart | 绘图区（ResizeObserver 观测对象） |
| `svg` | x-gauge-chart | SVG 画布 |
| `empty` | x-gauge-chart | 空态层 |
| `center` | x-gauge-chart | 默认插槽中心层（有插槽内容时显示并隐藏 SVG 中心数值） |
| `tooltip` | x-gauge-chart | 浮层提示 |
| `track` | x-gauge-chart | 底轨弧（.gauge-track） |
| `range` | x-gauge-chart | 阈值区间底弧（.gauge-range） |
| `arc` | x-gauge-chart | 进度弧（.chart-gauge）与端点圆点（.gauge-dot） |
| `value-label` | x-gauge-chart | 中心数值文本（.gauge-value） |

---

> 本文由 `scripts/gen-docs.mjs` 从文档站 `demo-vue/src/pages/GaugeChart.vue` 自动生成；修改示例或文档请改源页后运行 `npm run gen:docs`。
