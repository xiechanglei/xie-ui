<script setup lang="ts">
// Radar Chart 雷达图：基础单系列 / 多系列与图例（显式写 legend）/ 数值标注与格式化 / 轮廓模式与自定义颜色 / 点击选择 / 流光脉冲与顶点轮播。
// 数据走 property：labels（维度，至少 3 个）+ series = [{ name?, data, color? }] 或 data 单系列简写。
import Demo from '../components/Demo.vue';
import CodeBlock from '../components/CodeBlock.vue';
import ApiTable from '../components/ApiTable.vue';

type RadarSeriesInput = { name?: string; data: Array<number | null>; color?: string };
type LabelCtx = { index: number; label: string; seriesIndex?: number; seriesName?: string };
type RadarEl = HTMLElement & {
  labels?: string[];
  series?: RadarSeriesInput[];
  data?: Array<number | null>;
  area: boolean;
  formatter?: (value: number, ctx: LabelCtx) => string;
};

const RC_LABELS = ['销售', '市场', '研发', '客服', '运营', '产品'];
const RC_BASIC: Array<number | null> = [78, 62, 85, 54, 70, 88];
const RC_MULTI: RadarSeriesInput[] = [
  { name: '本季度', data: [82, 65, 88, 58, 74, 90] },
  { name: '上季度', data: [68, 72, 76, 64, 60, 80] },
];
const RC_OUTLINE: RadarSeriesInput[] = [
  { name: '方案 A', data: [70, 60, 80, 50, 65, 75], color: 'primary' },
  { name: '方案 B', data: [55, 78, 62, 72, 84, 58], color: 'success' },
];

const setupRadar = (id: string, payload: { data?: Array<number | null>; series?: RadarSeriesInput[]; area?: boolean }) => {
  return (root: HTMLElement) => {
    const el = root.querySelector(`#${id}`) as RadarEl | null;
    if (!el) return;
    el.labels = RC_LABELS;
    if (payload.series) el.series = payload.series;
    if (payload.data) el.data = payload.data;
    if (payload.area === false) el.area = false; // 默认 true；关闭填充面写 property
  };
};

const setupRadarValues = (root: HTMLElement) => {
  const el = root.querySelector('#rc-values') as RadarEl | null;
  if (!el) return;
  el.labels = RC_LABELS;
  el.data = [68, 54, 82, 46, 62, 76];
  el.formatter = (v) => v + ' 分';
};

const setupRadarClick = (root: HTMLElement) => {
  const el = root.querySelector('#rc-click') as RadarEl | null;
  const log = root.querySelector('#rc-log');
  if (!el) return;
  el.labels = RC_LABELS;
  el.series = RC_MULTI;
  el.addEventListener('x-select', (e) => {
    const d = (e as CustomEvent).detail as { label: string; value: number; seriesName?: string };
    if (log) log.textContent = `x-select → ${d.seriesName} · ${d.label}：${d.value}`;
  });
};

const setupRadarCycle = setupRadar('rc-cycle', { series: RC_MULTI });

const RADAR_PROPS_ROWS = [
  ['height', '图表高度（写局部变量，纯数字按 px）', 'string', "'240px'"],
  ['label', '无障碍名；缺省按图表类型生成摘要', 'string', "''"],
  ['area', '填充数据多边形（半透明面积）；默认 true，关闭写 `el.area = false`（Vue 用 `:area="false"`）后仅绘制轮廓与顶点（反射）', 'boolean', 'true'],
  ['legend', '显示图例（默认不显示；写 legend 属性或设 legend=true 才显示，未命名系列回退「系列 N」）（反射）', 'boolean', 'false'],
  ['values', '常驻显示每个顶点的数值标注，与轴名冲突自动跳过（反射）', 'boolean', 'false'],
  ['formatter', '数值格式化函数 `(value, ctx) => string`，ctx 含 `index / label / seriesIndex / seriesName`，同时作用于常驻标注与 tooltip（property）', '(value, ctx) => string', 'undefined'],
  ['animated', '动效总开关：关闭后入场 / 氛围 / 轮播全部停用（反射）', 'boolean', 'true'],
  ['effects', '氛围效果名单，空格分隔：内置 `flow`（多边形高光）/ `pulse`（各系列峰值顶点脉冲），可注册扩展（反射）', 'string', "''"],
  ['cycle', '展平所有系列有效顶点逐个轮播高亮并切换锚定提示；指针悬停暂停（反射）', 'boolean', 'false'],
  ['cycleInterval', '轮播间隔毫秒，范围 400–60000（反射）', 'string', "'2400'"],
  ['labels', '维度（轴）名称，从 12 点方向顺时针排布，至少 3 个；缺省回退「维度 N」（property）', 'string[]', '[]'],
  ['series', '多系列 `{ name?, data: (number|null)[], color? }[]`；缺省 / 非有限值按 0 处理（property）', 'RadarSeries[]', '[]'],
  ['data', '单系列简写，等价 `series = [{ data }]`（property）', '(number|null)[]', '[]'],
];
const RADAR_EVENTS_ROWS = [
  ['x-select', '点击顶点时派发（冒泡且 composed）；detail 含 `{ index, label, value, seriesIndex, seriesName, item }`，item 含 `label / value / axisIndex / seriesIndex / seriesName`'],
];
const RADAR_PARTS_ROWS = [
  ['base', 'x-radar-chart', '根容器'],
  ['legend', 'x-radar-chart', '图例行'],
  ['plot', 'x-radar-chart', '绘图区（ResizeObserver 观测对象）'],
  ['svg', 'x-radar-chart', 'SVG 画布'],
  ['empty', 'x-radar-chart', '空态层'],
  ['tooltip', 'x-radar-chart', '浮层提示'],
  ['area', 'x-radar-chart', '数据多边形填充面（.chart-radar，仅 area 开启时）'],
  ['line', 'x-radar-chart', '数据多边形轮廓（.chart-radar-line）'],
  ['point', 'x-radar-chart', '单个顶点圆点（.dot.radar-point）'],
  ['value-label', 'x-radar-chart', '常驻顶点数值标注（.data-label）'],
];
</script>

<template>
  <div>
    <h1>Radar Chart 雷达图</h1>
    <p class="lead">图表子包 <code>@xie-work/xie-ui/charts</code> 的雷达图。全部系列取最大值后经 nice 刻度确定量程，按维度均分角度绘制多边形网格环、辐条与顶部轴刻度；支持多系列叠加、轮廓 / 面积两种形态、常驻顶点数值标注、多边形流光与峰值脉冲，指针悬停命中最近顶点并高亮当前系列、淡出其余系列，浮层展示维度 / 系列 / 数值，点击派发 <code>x-select</code>。</p>

    <h2>引入</h2>
    <p>与其他图表共用子包入口，引入一次即注册全部图表标签。</p>
    <CodeBlock code="import '@xie-work/xie-ui';&#10;import '@xie-work/xie-ui/charts';" lang="javascript" />

    <h2>示例</h2>

    <Demo
      title="基础单系列"
      desc="labels 传维度、data 传单系列数值即可；维度从 12 点方向顺时针排布，量程按 nice 刻度取整；默认不显示图例，需要时写 legend"
      :source='`
<x-radar-chart id="rc-basic" height="300"></x-radar-chart>
`'
      :script='`
const chart = document.querySelector("#rc-basic");
chart.labels = ["销售", "市场", "研发", "客服", "运营", "产品"];
chart.data = [78, 62, 85, 54, 70, 88];
`'
      :setup="setupRadar('rc-basic', { data: RC_BASIC })"
    />

    <Demo
      title="多系列与图例"
      desc="显式写 legend 才显示系列图例（未命名系列回退「系列 N」）；各系列共享同一量程，填充面 0.18 透明度叠加，便于对比差异"
      :source='`
<x-radar-chart id="rc-multi" legend height="320"></x-radar-chart>
`'
      :script='`
const chart = document.querySelector("#rc-multi");
chart.labels = ["销售", "市场", "研发", "客服", "运营", "产品"];
chart.series = [
  { name: "本季度", data: [82, 65, 88, 58, 74, 90] },
  { name: "上季度", data: [68, 72, 76, 64, 60, 80] }
];
`'
      :setup="setupRadar('rc-multi', { series: RC_MULTI })"
    />

    <Demo
      title="常驻数值标注 values"
      desc="values 在每个顶点外侧显示数值，与轴名或刻度冲突自动跳过；formatter 同时作用于常驻标注与 tooltip"
      :source='`
<x-radar-chart id="rc-values" values height="320"></x-radar-chart>
`'
      :script='`
const chart = document.querySelector("#rc-values");
chart.labels = ["销售", "市场", "研发", "客服", "运营", "产品"];
chart.data = [68, 54, 82, 46, 62, 76];
chart.formatter = (value) => value + " 分";
`'
      :setup="setupRadarValues"
    />

    <Demo
      title="轮廓模式与自定义颜色"
      desc="脚本里设 chart.area = false 关闭填充面，仅保留轮廓与顶点；series.color 支持语义角色、`--变量` 或任意 CSS 颜色"
      :source='`
<x-radar-chart id="rc-outline" legend height="320"></x-radar-chart>
`'
      :script='`
const chart = document.querySelector("#rc-outline");
chart.area = false; // 默认 true；关闭填充面写 property（Vue 用 :area="false"）
chart.labels = ["销售", "市场", "研发", "客服", "运营", "产品"];
chart.series = [
  { name: "方案 A", data: [70, 60, 80, 50, 65, 75], color: "primary" },
  { name: "方案 B", data: [55, 78, 62, 72, 84, 58], color: "success" }
];
`'
      :setup="setupRadar('rc-outline', { series: RC_OUTLINE, area: false })"
    />

    <Demo
      title="点击选择 x-select"
      desc="点击顶点派发可冒泡事件；detail 含维度下标 / 标签、数值与系列信息，detail.item 带轴下标与系列下标"
      :column="true"
      :source='`
<x-radar-chart id="rc-click" legend height="300"></x-radar-chart>
<div id="rc-log" class="demo-status">点击顶点查看 x-select 事件</div>
`'
      :script='`
const chart = document.querySelector("#rc-click");
chart.labels = ["销售", "市场", "研发", "客服", "运营", "产品"];
chart.series = [
  { name: "本季度", data: [82, 65, 88, 58, 74, 90] },
  { name: "上季度", data: [68, 72, 76, 64, 60, 80] }
];
chart.addEventListener("x-select", (e) => {
  const { label, value, seriesName } = e.detail;
  document.querySelector("#rc-log").textContent = \`x-select → \${seriesName} · \${label}：\${value}\`;
});
`'
      :setup="setupRadarClick"
    />

    <Demo
      title="流光脉冲与顶点轮播"
      desc="effects=&quot;flow pulse&quot; 数据多边形白色高光扫过 + 各系列峰值顶点脉冲；cycle 展平所有系列有效顶点逐个高亮，当前系列保持不透明、其余系列淡出"
      :source='`
<x-radar-chart id="rc-cycle" effects="flow pulse" cycle cycle-interval="1500" legend height="320"></x-radar-chart>
`'
      :script='`
const chart = document.querySelector("#rc-cycle");
chart.labels = ["销售", "市场", "研发", "客服", "运营", "产品"];
chart.series = [
  { name: "本季度", data: [82, 65, 88, 58, 74, 90] },
  { name: "上季度", data: [68, 72, 76, 64, 60, 80] }
];
`'
      :setup="setupRadarCycle"
    />

    <h2>设计要点</h2>
    <p>维度数取 <code>labels.length</code> 与最长系列数据长度的较大值，不足 3 个维度或无任何有限值时进入空态。全部系列扫描出最大值后跑 <code>niceScale(0, max, 4)</code> 得到量程上限与正刻度数组，正刻度即网格环数量；半径 <code>R = min((画布宽 − 2 × sidePad) / 2, (画布高 − 56) / 2)</code>，其中 <code>sidePad</code> 依最长轴名估算宽自适应（上限画布宽 34%），上下各留 28px 供 12 点 / 6 点方向轴名使用。每个维度角度为 <code>−π/2 + 2πi/n</code>，网格环与数据多边形共用 <code>polygonPath</code> 闭合路径；最外环加 <code>.outer</code> 强调，辐条连圆心至最外顶点，正刻度文本沿 12 点轴偏右绘制于各环上（<code>.radar-tick</code> 带背景色描边光晕避免压线）。</p>
    <p><strong>数据与标注</strong>：每个系列按 <code>max(0, min(1, value / scopeMax))</code> 映射半径，缺省 / 非有限值按 0 落在圆心（不绘制顶点）；<code>area</code> 默认开启时画 <code>path.chart-radar</code> 填充面（系列色 0.18 透明度）与 2px 轮廓，关闭后仅保留 <code>path.chart-radar-line</code> 轮廓；有限值顶点画 <code>circle.dot.radar-point</code>（半径 3px）。<code>values</code> 复用 <code>LabelPlacer</code>：先预留全部轴名与刻度盒，再在各顶点沿径向向外 10px 处尝试放置标注，按顶点所在象限选 <code>start / end / middle</code> 对齐，冲突跳过；<code>formatter</code> 的 ctx 带轴下标、轴名、系列下标与系列名。轴名与刻度节点绘制顺序排在数据系列之后，避免被半透明面积覆盖。</p>
    <p><strong>交互与动效</strong>：命中检测把指针坐标换算到 SVG 坐标系后遍历全部有效顶点，取距离 ≤ 16px 的最近点；命中后 <code>.hover-ring</code> 移至顶点并染当前系列色，其余 <code>.radar-series</code> 加 <code>.dim</code>（0.28 不透明度，带过渡），tooltip 标题为维度名、行依次列出系列（单系列无名时省略）与数值；未命中或指针离开即清除。点击派发 <code>x-select</code>。<code>cycle</code> 按系列顺序展平有效顶点轮播，每步复用同一高亮与提示逻辑并重挂 <code>.is-switch</code>。<code>flow</code> 把每个 <code>path.chart-radar</code>（无填充面时回退 <code>path.chart-radar-line</code>）克隆为白色 <code>.flow-radar</code> 错峰扫光；<code>pulse</code> 取各系列最大值顶点作为脉冲锚点。暴露 <code>part="base/legend/plot/svg/empty/tooltip/area/line/point/value-label"</code>，可直接覆写 <code>.radar-ring</code>、<code>.radar-series</code>、<code>.flow-radar</code> 或 <code>.radar-point</code> 定制外观。</p>

    <h2>API</h2>
    <ApiTable title="属性 Attributes / Properties" :columns="['属性', '说明', '类型', '默认值']" :rows="RADAR_PROPS_ROWS" />
    <ApiTable title="事件 Events" :columns="['事件', '说明']" :rows="RADAR_EVENTS_ROWS" />
    <ApiTable title="样式部件 Parts" :columns="['part', '所属', '说明']" :rows="RADAR_PARTS_ROWS" />
  </div>
</template>
