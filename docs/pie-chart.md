---
id: "pie-chart"
title: "Pie Chart 饼图"
category: "charts"
categoryLabel: "图表组件"
tag: "x-pie-chart"
source: "demo-vue/src/pages/PieChart.vue"
---

# Pie Chart 饼图

图表子包 `@xie-work/xie-ui/charts` 的饼图 / 圆环图 / 南丁格尔玫瑰图。items 按 value 占比切分扇区，扇区间留极细间隙提升清晰度；开启 `donut` 变为圆环，默认插槽内容会居中显示在环心；开启 `rose` 则等角分布并按 `√(value/max)` 映射半径。悬停扇区高亮并淡出其余部分，浮层展示数值与占比，点击派发 `x-select`。

## 引入

与其他图表共用子包入口，引入一次即注册全部图表标签。

```js
import '@xie-work/xie-ui';
import '@xie-work/xie-ui/charts';
```

## 示例

### 基础饼图

items 传 label/value 即可；缺省按顺序取 --_chart-1..6，顶部图例自动同步

```html
<x-pie-chart id="pc-basic" height="260"></x-pie-chart>
```

```js
const chart = document.querySelector("#pc-basic");
chart.items = [
  { label: "直接访问", value: 335 },
  { label: "搜索引擎", value: 548 },
  { label: "邮件营销", value: 234 },
  { label: "联盟广告", value: 135 },
  { label: "视频广告", value: 148 }
];
```

### 圆环 donut 与中心插槽

donut 开启环心镂空；默认插槽放汇总数字，仅插槽非空时显示，随尺寸重绘保持居中

```html
<x-pie-chart id="pc-donut" donut height="260">
  <div style="line-height:1.3">
    <div style="font-size:12px;color:var(--xie-color-muted)">总访问</div>
    <div style="font-size:22px;font-weight:700;font-variant-numeric:tabular-nums">1,400</div>
  </div>
</x-pie-chart>
```

```js
const chart = document.querySelector("#pc-donut");
chart.items = [
  { label: "直接访问", value: 335 },
  { label: "搜索引擎", value: 548 },
  { label: "邮件营销", value: 234 },
  { label: "联盟广告", value: 135 },
  { label: "视频广告", value: 148 }
];
```

### 南丁格尔玫瑰 rose

rose 让所有扇区等角分布、半径按 √(value/max) 映射；values 引导线按每个扇区实际半径避让，不会压到较小扇区

```html
<x-pie-chart id="pc-rose" rose values height="320"></x-pie-chart>
```

```js
const chart = document.querySelector("#pc-rose");
chart.items = [
  { label: "直接访问", value: 335 },
  { label: "搜索引擎", value: 548 },
  { label: "邮件营销", value: 234 },
  { label: "联盟广告", value: 135 },
  { label: "视频广告", value: 148 }
];
chart.legend = false; // 默认 true；关闭图例写 property（Vue 用 :legend="false"）
```

### 自定义颜色与关闭图例

item.color 可按扇区覆写（语义角色 / `--变量` / CSS 颜色）；脚本里设 chart.legend = false 关闭顶部图例

```html
<x-pie-chart id="pc-color" donut height="240"></x-pie-chart>
```

```js
const chart = document.querySelector("#pc-color");
chart.legend = false; // 默认 true；关闭图例写 property（Vue 用 :legend="false"）
chart.items = [
  { label: "主色", value: 40, color: "primary" },
  { label: "成功", value: 25, color: "success" },
  { label: "警告", value: 20, color: "warning" },
  { label: "危险", value: 15, color: "danger" }
];
```

### 点击选择 x-select

点击扇区派发可冒泡事件；detail.percent 为 0–100 两位小数占比

```html
<x-pie-chart id="pc-click" donut height="240"></x-pie-chart>
<div id="pc-log" class="demo-status">点击扇区查看 x-select 事件</div>
```

```js
const chart = document.querySelector("#pc-click");
chart.items = [
  { label: "直接访问", value: 335 },
  { label: "搜索引擎", value: 548 },
  { label: "邮件营销", value: 234 },
  { label: "联盟广告", value: 135 },
  { label: "视频广告", value: 148 }
];
chart.addEventListener("x-select", (e) => {
  const { label, value, percent } = e.detail;
  document.querySelector("#pc-log").textContent = `x-select → ${label}：${value}（${percent}%）`;
});
```

### 常驻引导线标注 values

values 在扇区外绘制引导线并在旁显示名称 + 数值/占比；布局自动预留半径、左右分侧推挤避让，拥挤时优先保留大扇区

```html
<x-pie-chart id="pc-values" donut values height="300">
  <div style="line-height:1.3">
    <div style="font-size:12px;color:var(--xie-color-muted)">总访问</div>
    <div style="font-size:22px;font-weight:700;font-variant-numeric:tabular-nums">1,400</div>
  </div>
</x-pie-chart>
```

```js
const chart = document.querySelector("#pc-values");
chart.items = [
  { label: "直接访问", value: 335 },
  { label: "搜索引擎", value: 548 },
  { label: "邮件营销", value: 234 },
  { label: "联盟广告", value: 135 },
  { label: "视频广告", value: 148 }
];
chart.legend = false; // 默认 true；关闭图例写 property（Vue 用 :legend="false"）
chart.formatter = (value, ctx) => value + " (" + ctx.percent + "%)";
```

### 流光与扇区轮播

effects="flow" 让高光绕圈流动；cycle 逐扇区高亮并切换锚定提示，悬停暂停、离开 700ms 后恢复，离屏或页面隐藏自动停

```html
<x-pie-chart id="pc-cycle" donut effects="flow" cycle cycle-interval="1800" height="260"></x-pie-chart>
```

```js
const chart = document.querySelector("#pc-cycle");
chart.items = [
  { label: "直接访问", value: 335 },
  { label: "搜索引擎", value: 548 },
  { label: "邮件营销", value: 234 },
  { label: "联盟广告", value: 135 },
  { label: "视频广告", value: 148 }
];
```

## 设计要点

扇区用 SVG 弧段路径绘制（`slicePath`，12 点方向起始、顺时针），实心与圆环同一套几何：`donut` 仅把内半径设为外半径的 0.62。多扇区时每段两端共收 `min(0.018rad, 15% 扇角)` 的细缝，小扇区也不会被缝隙吃掉；单扇区自动贴合整圆。`rose` 模式下每个扇区均分 `2π/n` 角度，外半径以 `innerR + (outerR-innerR) × (0.42 + 0.58 × √(value/max))` 映射，记录到 `PieSlice.outerR` 后供引导线与轮播锚点共用。value ≤ 0 或非有限项过滤后若总和 ≤ 0 进入空态「暂无数据」。图例由当前有效扇区生成（默认开启，关闭写 `el.legend = false`）；悬停委托读取扇区 `data-slice`，其余扇区降到 32% 不透明度并显示浮层（数值 + 占比）。圆环中心插槽层由绝对定位对齐圆心，仅 `donut` 且插槽有内容时显示，`slotchange` 与重绘都会重新同步；指针事件不拦截，不影响扇区悬停。

**常驻标注**遵循图表底层规则：`values` 开启后先按最长标签估算并预留两侧文字宽度，再收缩扇区半径；`layoutPieCallouts` 从弧边起点向径向外延 10px，再水平引 14px 到文字前，文字固定两行（名称 + 数值/占比）。左右按 `cos(midAngle)` 分侧，各自按 y 排序后做推挤避让并夹紧画布边界，容量不足时按扇区权重优先保留大扇区。悬停或轮播时当前扇区保持高亮，其余扇区与引导线同步降到 28% 不透明度。**动效体系**中 `flow` 用白色高光扇区副本按序错峰亮起绕圈流动；`pulse` 对饼图无锚点故不产生效果；`cycle` 逐扇区轮播并以扇区外缘为锚点显示提示。暴露 `part="base/legend/plot/svg/empty/center/tooltip/slice/leader/value-label"`，扇区颜色与高度覆写同其他图表。

## API

### 属性 Attributes / Properties

| 属性 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| `height` | 图表高度（写局部变量，纯数字按 px） | string | '240px' |
| `label` | 无障碍名；缺省按图表类型生成摘要 | string | '' |
| `donut` | 圆环模式（中间镂空，可放默认插槽内容）（反射） | boolean | false |
| `rose` | 南丁格尔玫瑰图：等角扇区，半径按 √(value/max) 映射；与 donut 叠加即玫瑰环形（反射） | boolean | false |
| `legend` | 显示图例（反射）；默认 true，关闭写 el.legend = false（Vue 用 :legend="false"） | boolean | true |
| `values` | 显示常驻数值标注：扇区向外引导线 + 名称/数值/占比（反射） | boolean | false |
| `formatter` | 数值格式化函数 `(value, ctx) =&gt; string`，同时作用于引导线数值与 tooltip（property） | (value, ctx) =&gt; string | undefined |
| `animated` | 动效总开关：关闭后入场 / 氛围 / 轮播全部停用（反射） | boolean | true |
| `effects` | 氛围效果名单，空格分隔：内置 `flow`（饼图支持，pulse 无锚点）（反射） | string | '' |
| `cycle` | 逐扇区轮播高亮并切换锚定提示；指针悬停暂停（反射） | boolean | false |
| `cycleInterval` | 轮播间隔毫秒，范围 400–60000（反射） | string | '2400' |
| `items` | 扇区数据 `{ label, value, color? }[]`（property）；value ≤ 0 或非有限的项自动忽略 | PieItem[] | [] |
| `data` | items 别名（与 line/bar 的 data 命名习惯一致） | PieItem[] | [] |

### 插槽 Slots

| 插槽 | 说明 |
| --- | --- |
| `default` | 圆环中心内容（仅 donut 且插槽非空时显示）；放汇总数字、标题或任意节点 |

### 事件 Events

| 事件 | 说明 |
| --- | --- |
| `x-select` | 点击扇区时派发（冒泡且 composed）；detail 含 `{ index, label, value, percent, item }` |

### 样式部件 Parts

| part | 所属 | 说明 |
| --- | --- | --- |
| `base` | x-pie-chart | 根容器 |
| `legend` | x-pie-chart | 图例行 |
| `plot` | x-pie-chart | 绘图区（ResizeObserver 观测对象） |
| `svg` | x-pie-chart | SVG 画布 |
| `empty` | x-pie-chart | 空态层 |
| `center` | x-pie-chart | 圆环中心插槽层 |
| `tooltip` | x-pie-chart | 浮层提示 |
| `slice` | x-pie-chart | 单个扇区路径（.chart-slice） |
| `leader` | x-pie-chart | 外置引导线与弧边锚点（.leader-line / .leader-dot） |
| `value-label` | x-pie-chart | 引导线旁两行标注文本（.data-label-name / .data-label-value） |

---

> 本文由 `scripts/gen-docs.mjs` 从文档站 `demo-vue/src/pages/PieChart.vue` 自动生成；修改示例或文档请改源页后运行 `npm run gen:docs`。
