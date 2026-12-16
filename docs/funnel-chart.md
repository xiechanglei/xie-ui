---
id: "funnel-chart"
title: "Funnel Chart 漏斗图"
category: "charts"
categoryLabel: "图表组件"
tag: "x-funnel-chart"
source: "demo-vue/src/pages/FunnelChart.vue"
---

# Funnel Chart 漏斗图

图表子包 `@xie-work/xie-ui/charts` 的漏斗图。有效阶段按等高分带排列，每段为连续梯形（下沿宽度衔接下一段上沿），中心常驻阶段名称、可选显示数值与占比；悬停高亮当前阶段并淡出其余，浮层展示数值 / 占比 / 转化率，点击派发 `x-select`。

## 引入

与其他图表共用子包入口，引入一次即注册全部图表标签。

```js
import '@xie-work/xie-ui';
import '@xie-work/xie-ui/charts';
```

## 示例

### 基础漏斗

items 传 label/value 即可；宽度按 value / max(value) 比例映射，每段中心常驻阶段名称

```html
<x-funnel-chart id="fc-basic" height="280"></x-funnel-chart>
```

```js
const chart = document.querySelector("#fc-basic");
chart.items = [
  { label: "访问网站", value: 1000 },
  { label: "注册账号", value: 760 },
  { label: "完善资料", value: 520 },
  { label: "提交订单", value: 340 },
  { label: "完成支付", value: 210 }
];
```

### 数值标注与格式化 values

values 在阶段中心显示名称 + 数值/占比（相对首阶段）；formatter 的 ctx.percent 可参与自定义文本

```html
<x-funnel-chart id="fc-values" values height="300"></x-funnel-chart>
```

```js
const chart = document.querySelector("#fc-values");
chart.items = [
  { label: "访问网站", value: 1000 },
  { label: "注册账号", value: 760 },
  { label: "完善资料", value: 520 },
  { label: "提交订单", value: 340 },
  { label: "完成支付", value: 210 }
];
chart.formatter = (value, ctx) => value + " 人 · " + ctx.percent + "%";
```

### 自定义颜色

item.color 可按阶段覆写（语义角色 / `--变量` / CSS 颜色）；legend 对漏斗不生成，聚焦阶段本身

```html
<x-funnel-chart id="fc-color" values height="280"></x-funnel-chart>
```

```js
const chart = document.querySelector("#fc-color");
chart.items = [
  { label: "曝光", value: 1200, color: "primary" },
  { label: "点击", value: 880, color: "info" },
  { label: "加购", value: 560, color: "warning" },
  { label: "下单", value: 320, color: "success" }
];
```

### 流光与阶段轮播

effects="flow" 高光顺层错峰亮起；cycle 逐阶段高亮并锚定提示（含转化率），悬停暂停、离开 700ms 后恢复，离屏或页面隐藏自动停

```html
<x-funnel-chart id="fc-cycle" effects="flow" cycle cycle-interval="1600" height="300"></x-funnel-chart>
```

```js
const chart = document.querySelector("#fc-cycle");
chart.items = [
  { label: "访问网站", value: 1000 },
  { label: "注册账号", value: 760 },
  { label: "完善资料", value: 520 },
  { label: "提交订单", value: 340 },
  { label: "完成支付", value: 210 }
];
```

### 点击选择 x-select

点击阶段派发可冒泡事件；detail.percent 为相对首阶段占比（0–100 两位小数），detail.item 为原始项

```html
<x-funnel-chart id="fc-click" height="280"></x-funnel-chart>
<div id="fc-log" class="demo-status">点击阶段查看 x-select 事件</div>
```

```js
const chart = document.querySelector("#fc-click");
chart.items = [
  { label: "访问网站", value: 1000 },
  { label: "注册账号", value: 760 },
  { label: "完善资料", value: 520 },
  { label: "提交订单", value: 340 },
  { label: "完成支付", value: 210 }
];
chart.addEventListener("x-select", (e) => {
  const { label, value, percent } = e.detail;
  document.querySelector("#fc-log").textContent = `x-select → ${label}：${value}（${percent}%）`;
});
```

## 设计要点

有效阶段（value 为有限正数）先过滤再按 `max(value)` 归一化宽度，左右留 `min(24px, 画布宽 6%)` 边距，上下各留 8px；阶段等分高度并留 `min(4px, 绘图高 4%)` 细缝。每段用四点多边形绘制梯形：上沿宽为当前阶段宽度，下沿宽取下一阶段宽度（末段为矩形），因此段与段之间形成连续收窄的漏斗轮廓；宽度下限 6px 保证极小阶段仍可见。占比 `percent` 相对首阶段计算，转化率 `conversion` 相对上一阶段计算（首阶段为空），均四舍五入到两位小数；非有限或 ≤ 0 项过滤后无有效阶段进入空态「暂无数据」。

**标签与交互**：阶段名称始终以 `.data-label` 居中显示在阶段内；`values` 开启且阶段高度 ≥ 34px 时拆分名称 / 数值两行（`.data-label-name` + `.data-label-value`），否则合并为单行；`formatter` 同时作用于标签数值与 tooltip 数值。悬停事件通过目标元素向上查找 `[data-stage]`，当前阶段保持不透明，其余 `.funnel-stage` 降到 30% 不透明度并带 0.15s 过渡；tooltip 固定列出数值、占比，非首阶段追加转化率。点击派发 `x-select`（含原始项与 percent）。

**动效与轮播**：入场时阶段路径以 `.anim-fade` 错峰淡入；`flow` 复用饼图同一套效果，把每个 `path.chart-funnel` 克隆为白色高光副本 `.flow-slice` 并按阶段顺序错峰亮起；`pulse` 对漏斗无锚点故不生效。`cycle` 逐阶段轮播：激活阶段重挂 `.is-switch` 重播淡入，其余阶段淡出，并以阶段顶部中心为锚点显示锚定提示。暴露 `part="base/plot/svg/empty/tooltip/stage/value-label"`，阶段色可用 `item.color` 覆写，高度覆写同其他图表。

## API

### 属性 Attributes / Properties

| 属性 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| `height` | 图表高度（写局部变量，纯数字按 px） | string | '240px' |
| `label` | 无障碍名；缺省按图表类型生成摘要 | string | '' |
| `values` | 常驻显示阶段数值与占比：阶段高度 ≥34px 时名称与数值分两行，否则合并一行（反射） | boolean | false |
| `formatter` | 数值格式化函数 `(value, ctx) =&gt; string`，ctx.percent 为相对首阶段占比，同时作用于常驻标注与 tooltip 数值（property） | (value, ctx) =&gt; string | undefined |
| `animated` | 动效总开关：关闭后入场 / 氛围 / 轮播全部停用（反射） | boolean | true |
| `effects` | 氛围效果名单，空格分隔：内置 `flow`（高光顺层亮起；pulse 无锚点）（反射） | string | '' |
| `cycle` | 逐阶段轮播高亮并切换锚定提示；指针悬停暂停（反射） | boolean | false |
| `cycleInterval` | 轮播间隔毫秒，范围 400–60000（反射） | string | '2400' |
| `items` | 阶段数据 `{ label, value, color? }[]`（property）；value ≤ 0 或非有限的项自动忽略 | FunnelItem[] | [] |
| `data` | items 别名（与 line/bar 的 data 命名习惯一致） | FunnelItem[] | [] |

### 事件 Events

| 事件 | 说明 |
| --- | --- |
| `x-select` | 点击阶段时派发（冒泡且 composed）；detail 含 `{ index, label, value, percent, item }`，percent 为相对首阶段占比 |

### 样式部件 Parts

| part | 所属 | 说明 |
| --- | --- | --- |
| `base` | x-funnel-chart | 根容器 |
| `plot` | x-funnel-chart | 绘图区（ResizeObserver 观测对象） |
| `svg` | x-funnel-chart | SVG 画布 |
| `empty` | x-funnel-chart | 空态层 |
| `tooltip` | x-funnel-chart | 浮层提示 |
| `stage` | x-funnel-chart | 单个阶段梯形路径（.chart-funnel） |
| `value-label` | x-funnel-chart | 阶段中心标签文本（.data-label-name / .data-label-value） |

---

> 本文由 `scripts/gen-docs.mjs` 从文档站 `demo-vue/src/pages/FunnelChart.vue` 自动生成；修改示例或文档请改源页后运行 `npm run gen:docs`。
