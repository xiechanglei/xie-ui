<script setup lang="ts">
// Scatter Chart 散点图 / 气泡图：基础 / 气泡 size / 多系列 / 数值标注 / 点击选择 / 动效轮播。
// 数据走 property：series = [{ name?, data: [{ x, y, size?, label?, color? }], color? }]，或 data 简写。
import Demo from '../components/Demo.vue';
import CodeBlock from '../components/CodeBlock.vue';
import ApiTable from '../components/ApiTable.vue';

type ScatterPointInput = { x: number; y: number; size?: number; label?: string; color?: string };
type ScatterSeriesInput = { name?: string; data: ScatterPointInput[]; color?: string };
type LabelCtx = { index: number; label: string; seriesIndex?: number; seriesName?: string; percent?: number };
type ScatterEl = HTMLElement & {
  series?: ScatterSeriesInput[];
  data?: ScatterPointInput[];
  formatter?: (value: number, ctx: LabelCtx) => string;
};

const SC_BASIC: ScatterPointInput[] = [
  { x: 12, y: 24 },
  { x: 18, y: 42 },
  { x: 25, y: 36 },
  { x: 31, y: 58 },
  { x: 38, y: 47 },
  { x: 44, y: 72 },
  { x: 52, y: 61 },
  { x: 58, y: 84 },
  { x: 66, y: 69 },
  { x: 74, y: 92 },
];

const SC_BUBBLE: ScatterPointInput[] = [
  { x: 1800, y: 4.9, size: 820, label: '旗舰款' },
  { x: 2400, y: 4.6, size: 640, label: '轻薄款' },
  { x: 3200, y: 4.4, size: 520, label: '游戏款' },
  { x: 1500, y: 4.1, size: 360, label: '入门款' },
  { x: 2800, y: 3.8, size: 280, label: '商务款' },
  { x: 3900, y: 4.2, size: 180, label: '概念款' },
];

const SC_MULTI: ScatterSeriesInput[] = [
  {
    name: 'A 渠道',
    data: [
      { x: 10, y: 22 },
      { x: 20, y: 38 },
      { x: 30, y: 31 },
      { x: 40, y: 52 },
      { x: 50, y: 46 },
    ],
  },
  {
    name: 'B 渠道',
    data: [
      { x: 12, y: 15 },
      { x: 22, y: 26 },
      { x: 34, y: 44 },
      { x: 44, y: 37 },
      { x: 56, y: 63 },
    ],
  },
];

const setupScatter = (id: string, series?: ScatterSeriesInput[], data?: ScatterPointInput[]) => {
  return (root: HTMLElement) => {
    const el = root.querySelector(`#${id}`) as ScatterEl | null;
    if (!el) return;
    if (series) el.series = series;
    if (data) el.data = data;
  };
};

const setupScatterValues = (root: HTMLElement) => {
  const el = root.querySelector('#sc-values') as ScatterEl | null;
  if (!el) return;
  el.data = SC_BASIC;
  el.formatter = (v) => v + ' ms';
};

const setupScatterClick = (root: HTMLElement) => {
  const el = root.querySelector('#sc-click') as ScatterEl | null;
  const log = root.querySelector('#sc-log');
  if (!el) return;
  el.data = SC_BASIC;
  el.addEventListener('x-select', (e) => {
    const d = (e as CustomEvent).detail as { label: string; value: number; item?: { x?: number } };
    if (log) log.textContent = `x-select → ${d.label}：x=${d.item?.x ?? '—'}，y=${d.value}`;
  });
};

const setupScatterCycle = setupScatter('sc-cycle', undefined, SC_BUBBLE);

const SCATTER_PROPS_ROWS = [
  ['height', '图表高度（写局部变量，纯数字按 px）', 'string', "'240px'"],
  ['label', '无障碍名；缺省按图表类型生成摘要', 'string', "''"],
  ['grid', '显示横向与纵向网格线（反射）', 'boolean', 'true'],
  ['legend', '显示图例（默认不显示；写 legend 属性或设 legend=true 才显示）（反射）', 'boolean', 'false'],
  ['values', '常驻显示每个数据点的 Y 值标注，冲突自动跳过（反射）', 'boolean', 'false'],
  ['formatter', '数值格式化函数 `(value, ctx) => string`，同时作用于常驻标注与 tooltip 的 Y 值（property）', '(value, ctx) => string', 'undefined'],
  ['animated', '动效总开关：关闭后入场 / 氛围 / 轮播全部停用（反射）', 'boolean', 'true'],
  ['effects', '氛围效果名单，空格分隔：内置 `flow`（点阵扫描高光）/ `pulse`（各系列最高点脉冲），可注册扩展（反射）', 'string', "''"],
  ['cycle', '展平所有系列数据点逐个轮播高亮并切换锚定提示；指针悬停暂停（反射）', 'boolean', 'false'],
  ['cycleInterval', '轮播间隔毫秒，范围 400–60000（反射）', 'string', "'2400'"],
  ['series', '多系列散点 `{ name?, data: ScatterPoint[], color? }[]`；ScatterPoint = `{ x, y, size?, label?, color? }`，size 有值时按 √ 映射为气泡半径（property）', 'ScatterSeries[]', '[]'],
  ['data', '单系列简写，等价 `series = [{ data }]`（property）', 'ScatterPoint[]', '[]'],
];
const SCATTER_EVENTS_ROWS = [
  ['x-select', '点击数据点时派发（冒泡且 composed）；detail 含 `{ index, label, value, seriesIndex, seriesName, item }`，item 含 `x / y / size / label / color`'],
];
const SCATTER_PARTS_ROWS = [
  ['base', 'x-scatter-chart', '根容器'],
  ['legend', 'x-scatter-chart', '图例行'],
  ['plot', 'x-scatter-chart', '绘图区（ResizeObserver 观测对象）'],
  ['svg', 'x-scatter-chart', 'SVG 画布'],
  ['empty', 'x-scatter-chart', '空态层'],
  ['tooltip', 'x-scatter-chart', '浮层提示'],
  ['point', 'x-scatter-chart', '单个散点 / 气泡圆（.chart-point）'],
  ['value-label', 'x-scatter-chart', '常驻 Y 值标注文本（.data-label）'],
];
</script>

<template>
  <div>
    <h1>Scatter Chart 散点图</h1>
    <p class="lead">图表子包 <code>@xie-work/xie-ui/charts</code> 的散点图 / 气泡图。x、y 双数值轴各自经 nice 刻度定域并绘制网格，支持多系列、气泡大小映射、常驻 Y 值标注、流光脉冲与点轮播；指针悬停命中最近数据点并浮层展示 X / Y / 大小，点击派发 <code>x-select</code>。</p>

    <h2>引入</h2>
    <p>与其他图表共用子包入口，引入一次即注册全部图表标签。</p>
    <CodeBlock code="import '@xie-work/xie-ui';&#10;import '@xie-work/xie-ui/charts';" lang="javascript" />

    <h2>示例</h2>

    <Demo
      title="基础散点"
      desc="data 传 `{ x, y }` 点数组即可；x / y 各自独立 nice 刻度，横向与纵向网格同时绘制"
      :source='`
<x-scatter-chart id="sc-basic" height="260"></x-scatter-chart>
`'
      :script='`
const chart = document.querySelector("#sc-basic");
chart.data = [
  { x: 12, y: 24 }, { x: 18, y: 42 }, { x: 25, y: 36 },
  { x: 31, y: 58 }, { x: 38, y: 47 }, { x: 44, y: 72 },
  { x: 52, y: 61 }, { x: 58, y: 84 }, { x: 66, y: 69 },
  { x: 74, y: 92 }
];
`'
      :setup="setupScatter('sc-basic', undefined, SC_BASIC)"
    />

    <Demo
      title="气泡图 size 与数据点名称"
      desc="点的 size 有值时按 √(size/max) 映射为半径（普通散点 4.5px，气泡 3.5–18px 自适应）；label 用于 tooltip 标题"
      :source='`
<x-scatter-chart id="sc-bubble" height="280"></x-scatter-chart>
`'
      :script='`
const chart = document.querySelector("#sc-bubble");
chart.data = [
  { x: 1800, y: 4.9, size: 820, label: "旗舰款" },
  { x: 2400, y: 4.6, size: 640, label: "轻薄款" },
  { x: 3200, y: 4.4, size: 520, label: "游戏款" },
  { x: 1500, y: 4.1, size: 360, label: "入门款" },
  { x: 2800, y: 3.8, size: 280, label: "商务款" },
  { x: 3900, y: 4.2, size: 180, label: "概念款" }
];
`'
      :setup="setupScatter('sc-bubble', undefined, SC_BUBBLE)"
    />

    <Demo
      title="多系列与图例"
      desc="显式写 legend 才显示系列图例（未命名系列回退「系列 N」）；悬停最近点时 tooltip 标题取点名称，无名称时回退系列名"
      :source='`
<x-scatter-chart id="sc-multi" legend height="280"></x-scatter-chart>
`'
      :script='`
const chart = document.querySelector("#sc-multi");
chart.series = [
  {
    name: "A 渠道",
    data: [{ x: 10, y: 22 }, { x: 20, y: 38 }, { x: 30, y: 31 }, { x: 40, y: 52 }, { x: 50, y: 46 }]
  },
  {
    name: "B 渠道",
    data: [{ x: 12, y: 15 }, { x: 22, y: 26 }, { x: 34, y: 44 }, { x: 44, y: 37 }, { x: 56, y: 63 }]
  }
];
`'
      :setup="setupScatter('sc-multi', SC_MULTI)"
    />

    <Demo
      title="常驻数值标注 values"
      desc="values 在每个点上方常驻显示 Y 值，碰撞时先到先得自动跳过；formatter property 同时作用于常驻标注与 tooltip 的 Y 值"
      :source='`
<x-scatter-chart id="sc-values" values height="260"></x-scatter-chart>
`'
      :script='`
const chart = document.querySelector("#sc-values");
chart.data = [
  { x: 12, y: 24 }, { x: 18, y: 42 }, { x: 25, y: 36 },
  { x: 31, y: 58 }, { x: 38, y: 47 }, { x: 44, y: 72 }
];
chart.formatter = (value) => value + " ms";
`'
      :setup="setupScatterValues"
    />

    <Demo
      title="点击选择 x-select"
      desc="点击数据点派发可冒泡事件；detail.value 为 Y 值，detail.item 含 `x / y / size / label`"
      :column="true"
      :source='`
<x-scatter-chart id="sc-click" height="240"></x-scatter-chart>
<div id="sc-log" class="demo-status">点击数据点查看 x-select 事件</div>
`'
      :script='`
const chart = document.querySelector("#sc-click");
chart.data = [
  { x: 12, y: 24 }, { x: 18, y: 42 }, { x: 25, y: 36 },
  { x: 31, y: 58 }, { x: 38, y: 47 }, { x: 44, y: 72 }
];
chart.addEventListener("x-select", (e) => {
  const { label, value, item } = e.detail;
  document.querySelector("#sc-log").textContent = \`x-select → \${label}：x=\${item.x}，y=\${value}\`;
});
`'
      :setup="setupScatterClick"
    />

    <Demo
      title="流光脉冲与点轮播"
      desc="effects=&quot;flow pulse&quot; 点阵按序错峰扫描高光 + 各系列最高点脉冲；cycle 展平所有点逐个高亮并锚定显示提示，悬停暂停、离屏或页面隐藏自动停"
      :source='`
<x-scatter-chart id="sc-cycle" effects="flow pulse" cycle cycle-interval="1500" height="280"></x-scatter-chart>
`'
      :script='`
const chart = document.querySelector("#sc-cycle");
chart.data = [
  { x: 1800, y: 4.9, size: 820, label: "旗舰款" },
  { x: 2400, y: 4.6, size: 640, label: "轻薄款" },
  { x: 3200, y: 4.4, size: 520, label: "游戏款" },
  { x: 1500, y: 4.1, size: 360, label: "入门款" },
  { x: 2800, y: 3.8, size: 280, label: "商务款" }
];
`'
      :setup="setupScatterCycle"
    />

    <h2>设计要点</h2>
    <p>绘制层同样手写 SVG DOM 并由 <code>ResizeObserver</code> 驱动重绘。x、y 两轴各自跑 <code>niceScale</code>（1/2/2.5/5×10ⁿ），网格横纵交叉，x 轴刻度文字按可用宽度自动步进避让。非有限的 x / y 点在赋值时即被过滤；若包含有效 <code>size</code>，半径按 <code>3.5 + (maxR - 3.5) × √(size/sizeMax)</code> 映射（<code>maxR</code> 取 18px 与绘图区 9% 的较小值），否则统一使用 4.5px 普通点。点按系列分组绘制为 <code>circle.chart-point</code>，描边取背景色提升重叠辨识度，填入系列色或点级 <code>color</code>。</p>
    <p><strong>交互与轮播</strong>：命中检测把指针坐标换算到 SVG 坐标系后遍历全部点，按距离阈值 <code>max(12px, 点半径 + 9px)</code> 选择最近点，命中后显示 <code>.hover-ring</code> 外圈并浮层展示系列（有点名称时）/ X / Y / 大小；未命中即收起。点击命中的点派发 <code>x-select</code>，<code>detail.item</code> 带原始点字段与 <code>x / y / size / seriesIndex / seriesName</code>。<code>cycle</code> 按系列顺序展平所有有效点跑轮播，每步移动高亮环、以点顶部为锚点显示提示并重播 <code>.hover-layer.is-switch</code>。</p>
    <p><strong>标注与动效</strong>：<code>values</code> 复用 <code>LabelPlacer</code> 在点上方 8px 尝试放置 Y 值标注，冲突跳过；<code>formatter</code> 统一作用标注与 tooltip 的 Y 值。<code>flow</code> 会把每个 <code>circle.chart-point</code> 克隆为白色 <code>.flow-dot</code> 并按序错峰缩放闪光；<code>pulse</code> 取各系列 Y 值最大点作为脉冲锚点。暴露 <code>part="base/legend/plot/svg/empty/tooltip/point/value-label"</code>，可直接覆写 <code>.chart-point</code> 或 <code>.flow-dot</code> 定制外观。</p>

    <h2>API</h2>
    <ApiTable title="属性 Attributes / Properties" :columns="['属性', '说明', '类型', '默认值']" :rows="SCATTER_PROPS_ROWS" />
    <ApiTable title="事件 Events" :columns="['事件', '说明']" :rows="SCATTER_EVENTS_ROWS" />
    <ApiTable title="样式部件 Parts" :columns="['part', '所属', '说明']" :rows="SCATTER_PARTS_ROWS" />
  </div>
</template>
