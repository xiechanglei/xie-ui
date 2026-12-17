<script setup lang="ts">
// Bar Chart 柱状图：基础 / 分组多系列 / 横向 / 堆叠 / 负值。数据走 property（labels / series / data）。
import Demo from '../components/Demo.vue';
import CodeBlock from '../components/CodeBlock.vue';
import ApiTable from '../components/ApiTable.vue';

type SeriesInput = { name?: string; data: Array<number | null | undefined>; color?: string };
type LabelCtx = { index: number; label: string; seriesIndex?: number; seriesName?: string; percent?: number };
type BarEl = HTMLElement & {
  labels: string[];
  series?: SeriesInput[];
  data?: Array<number | null | undefined>;
  formatter?: (value: number, ctx: LabelCtx) => string;
};

const B_WEEK = ['周一', '周二', '周三', '周四', '周五', '周六', '周日'];
const B_QUARTER = ['Q1', 'Q2', 'Q3', 'Q4'];
const B_6M = ['1月', '2月', '3月', '4月', '5月', '6月'];

const setupBar = (id: string, labels: string[], series?: SeriesInput[], data?: Array<number | null | undefined>) => {
  return (root: HTMLElement) => {
    const el = root.querySelector(`#${id}`) as BarEl | null;
    if (!el) return;
    el.labels = labels;
    if (series) el.series = series;
    if (data) el.data = data;
  };
};

const B_TOTALS: SeriesInput[] = [
  { name: '线上', data: [120, 180, 150, 220, 260] },
  { name: '线下', data: [80, 110, 95, 130, 150] },
];
const B_TOTAL_LABELS = ['周一', '周二', '周三', '周四', '周五'];

const setupBarValues = (root: HTMLElement) => {
  const el = root.querySelector('#bc-values') as BarEl | null;
  if (!el) return;
  el.labels = B_TOTAL_LABELS;
  el.series = B_TOTALS;
  el.formatter = (v) => v + ' 单';
};

const setupBarCycle = setupBar('bc-cycle', B_TOTAL_LABELS, B_TOTALS);

const BAR_PROPS_ROWS = [
  ['height', '图表高度（写局部变量，纯数字按 px）', 'string', "'240px'"],
  ['label', '无障碍名；缺省按图表类型生成摘要', 'string', "''"],
  ['stacked', '堆叠模式：同分类多系列正负分别累加（反射）', 'boolean', 'false'],
  ['horizontal', '横向条形模式：交换坐标轴，分类沿 y 轴、数值沿 x 轴（反射）', 'boolean', 'false'],
  ['grid', '显示横向网格线（反射）', 'boolean', 'true'],
  ['legend', '显示图例（默认不显示；写 legend 属性或设 legend=true 才显示）（反射）', 'boolean', 'false'],
  ['values', '常驻显示数值标注：分组柱逐柱、堆叠柱显示整组总量，碰撞自动跳过（反射）', 'boolean', 'false'],
  ['formatter', '数值格式化函数 `(value, ctx) => string`，同时作用于常驻标注与 tooltip 数值（property）', '(value, ctx) => string', 'undefined'],
  ['animated', '动效总开关：关闭后入场 / 氛围 / 轮播全部停用（反射）', 'boolean', 'true'],
  ['effects', '氛围效果名单，空格分隔：内置 `flow` / `pulse`，可用 registerChartEffect 扩展（反射）', 'string', "''"],
  ['cycle', '逐分类轮播高亮带并切换锚定提示；指针悬停暂停（反射）', 'boolean', 'false'],
  ['cycleInterval', '轮播间隔毫秒，范围 400–60000（反射）', 'string', "'2400'"],
  ['labels', '横轴分类标签（property，数组不进 attribute）', 'string[]', '[]'],
  ['series', '多系列数据，`{ name?, data, color? }[]`', 'ChartSeries[]', '[]'],
  ['data', '单系列简写，等价 `series = [{ data }]`', '(number | null)[]', '[]'],
];
const BAR_EVENTS_ROWS = [
  ['x-select', '点击分类时派发（冒泡且 composed）；detail 含 `{ index, label, value, seriesIndex, seriesName, values, item }`'],
];
const BAR_PARTS_ROWS = [
  ['base', 'x-bar-chart', '根容器'],
  ['legend', 'x-bar-chart', '图例行'],
  ['plot', 'x-bar-chart', '绘图区（ResizeObserver 观测对象）'],
  ['svg', 'x-bar-chart', 'SVG 画布'],
  ['empty', 'x-bar-chart', '空态层'],
  ['tooltip', 'x-bar-chart', '浮层提示'],
  ['bar', 'x-bar-chart', '单个柱体路径（.chart-bar）'],
  ['value-label', 'x-bar-chart', '常驻数值标注文本（.data-label）'],
];
</script>

<template>
  <div>
    <h1>Bar Chart 柱状图</h1>
    <p class="lead">图表子包 <code>@xie-work/xie-ui/charts</code> 的柱状图 / 条形图，支持分组与堆叠、横向切换、正负值双向着色、圆角柱端与网格/图例。指针悬停高亮整个分类带并浮层列出各系列数值，点击派发 <code>x-select</code>；颜色与折线图同一套语义令牌体系。</p>

    <h2>引入</h2>
    <p>与折线图共用图表子包入口，引入一次即注册全部图表标签。</p>
    <CodeBlock code="import '@xie-work/xie-ui';&#10;import '@xie-work/xie-ui/charts';" lang="javascript" />

    <h2>示例</h2>

    <Demo
      title="基础柱状"
      desc="data 单系列简写；按分类等分带宽，柱宽自适应并在过大时封顶 56px"
      :source='`
<x-bar-chart id="bc-basic" height="240"></x-bar-chart>
`'
      :script='`
const chart = document.querySelector("#bc-basic");
chart.labels = ["Q1", "Q2", "Q3", "Q4"];
chart.data = [180, 240, 200, 320];
`'
      :setup="setupBar('bc-basic', B_QUARTER, undefined, [180, 240, 200, 320])"
    />

    <Demo
      title="分组多系列"
      desc="同分类下多系列并排；写 legend 才显示系列图例，悬停浮层逐系列列出"
      :source='`
<x-bar-chart id="bc-group" legend height="260"></x-bar-chart>
`'
      :script='`
const chart = document.querySelector("#bc-group");
chart.labels = ["周一", "周二", "周三", "周四", "周五"];
chart.series = [
  { name: "线上", data: [120, 180, 150, 220, 260] },
  { name: "线下", data: [80, 110, 95, 130, 150] }
];
`'
      :setup="setupBar('bc-group', ['周一', '周二', '周三', '周四', '周五'], [
        { name: '线上', data: [120, 180, 150, 220, 260] },
        { name: '线下', data: [80, 110, 95, 130, 150] },
      ])"
    />

    <Demo
      title="横向条形 horizontal"
      desc="horizontal 交换坐标轴：分类沿 y 轴、数值沿 x 轴；条形从零线向右生长，values 标注在条形末端外侧"
      :source='`
<x-bar-chart id="bc-horiz" horizontal values height="260"></x-bar-chart>
`'
      :script='`
const chart = document.querySelector("#bc-horiz");
chart.labels = ["直接访问", "搜索引擎", "邮件营销", "联盟广告", "视频广告"];
chart.data = [335, 548, 234, 135, 148];
`'
      :setup="setupBar('bc-horiz', ['直接访问', '搜索引擎', '邮件营销', '联盟广告', '视频广告'], undefined, [335, 548, 234, 135, 148])"
    />

    <Demo
      title="堆叠 stacked"
      desc="同分类多系列累加（正值向上、负值向下）；仅最外层一段做圆角避免内部出现缝隙"
      :source='`
<x-bar-chart id="bc-stack" stacked legend height="260"></x-bar-chart>
`'
      :script='`
const chart = document.querySelector("#bc-stack");
chart.labels = ["周一", "周二", "周三", "周四", "周五", "周六", "周日"];
chart.series = [
  { name: "自然流量", data: [120, 132, 101, 134, 90, 230, 210] },
  { name: "付费推广", data: [220, 182, 191, 234, 290, 330, 310] },
  { name: "推荐转化", data: [150, 232, 201, 154, 190, 330, 410] }
];
`'
      :setup="setupBar('bc-stack', B_WEEK, [
        { name: '自然流量', data: [120, 132, 101, 134, 90, 230, 210] },
        { name: '付费推广', data: [220, 182, 191, 234, 290, 330, 310] },
        { name: '推荐转化', data: [150, 232, 201, 154, 190, 330, 410] },
      ])"
    />

    <Demo
      title="负值"
      desc="y 轴自动同时容纳正负并含 0 基线；负值柱从零线向下生长、圆角落在柱底"
      :source='`
<x-bar-chart id="bc-neg" height="240"></x-bar-chart>
`'
      :script='`
const chart = document.querySelector("#bc-neg");
chart.labels = ["1月", "2月", "3月", "4月", "5月", "6月"];
chart.data = [-40, 20, 55, -18, 70, -30];
`'
      :setup="setupBar('bc-neg', B_6M, undefined, [-40, 20, 55, -18, 70, -30])"
    />

    <Demo
      title="常驻标注与堆叠总量"
      desc="stacked + values 时每组只标注正/负累计总量，避免逐段标签堆叠；formatter 同时作用于标注与 tooltip"
      :source='`
<x-bar-chart id="bc-values" stacked values legend height="260"></x-bar-chart>
`'
      :script='`
const chart = document.querySelector("#bc-values");
chart.labels = ["周一", "周二", "周三", "周四", "周五"];
chart.series = [
  { name: "线上", data: [120, 180, 150, 220, 260] },
  { name: "线下", data: [80, 110, 95, 130, 150] }
];
chart.formatter = (value) => value + " 单";
`'
      :setup="setupBarValues"
    />

    <Demo
      title="扫光动画与分类轮播"
      desc="effects=&quot;flow pulse&quot; 柱内扫光 + 最高柱脉冲；cycle 逐分类切换高亮带与锚定提示，悬停暂停、离屏或页面隐藏自动停"
      :source='`
<x-bar-chart id="bc-cycle" effects="flow pulse" cycle cycle-interval="1800" legend height="260"></x-bar-chart>
`'
      :script='`
const chart = document.querySelector("#bc-cycle");
chart.labels = ["周一", "周二", "周三", "周四", "周五"];
chart.series = [
  { name: "线上", data: [120, 180, 150, 220, 260] },
  { name: "线下", data: [80, 110, 95, 130, 150] }
];
`'
      :setup="setupBarCycle"
    />

    <h2>设计要点</h2>
    <p>分类带宽 <code>plotW / n</code>，每组占带宽 66% 且封顶 56px；分组内柱间留 <code>min(3px, 组宽 6%)</code> 细缝，柱顶圆角取 <code>min(4px, 柱宽/2)</code> 并在柱高过小时自动收小，避免小值柱变胶囊。堆叠模式先按分类求正负累计再定 y 域，逐段累计绘制，只有最外层一段带圆角；负值柱圆角落在柱底，正向柱从零线向上生长、负向柱淡入。<code>horizontal</code> 仅交换坐标轴：分类标签移自左侧、数值刻度在底部，柱体用横向圆角路径绘制并从零线向右生长（负值向左），命中层改按指针 y 坐标索引分类，轮播锚点落在最长条形末端，柱体扫光也自动改为横向。与折线图共享 nice 刻度、万/亿压缩、分类标签按宽度步进、<code>role="img"</code> + <code>aria-label</code>、入场动画与 <code>prefers-reduced-motion</code> 停用策略。悬停层以整组高亮带（<code>.hover-band</code>）替代单柱高亮，提示框一次列出该分类下所有系列数值。</p>
    <p><strong>常驻标注</strong>沿用统一底层规则：<code>values</code> 开启时顶部与右侧预留空间，候选标签由 <code>LabelPlacer</code> 统一避让（分组逐柱、堆叠每组只标正/负总量），负值标在柱底下方，统一 <code>.data-label</code> 样式与 <code>formatter</code> 文本。<strong>动效体系</strong>与折线图一致：<code>flow</code> 用 <code>clipPath</code> 裁出柱形、渐变亮带纵向扫光；<code>pulse</code> 围绕最高正值柱顶脉冲；<code>cycle</code> 逐分类移动高亮带并显示锚定提示，悬停暂停、离开后恢复。时间参数与 <code>part</code> 暴露同折线图，并新增 <code>part="bar/value-label"</code>。</p>
    <p>暴露 <code>part="base/legend/plot/svg/empty/tooltip/bar/value-label"</code>，颜色与高度覆写同折线图。</p>

    <h2>API</h2>
    <ApiTable title="属性 Attributes / Properties" :columns="['属性', '说明', '类型', '默认值']" :rows="BAR_PROPS_ROWS" />
    <ApiTable title="事件 Events" :columns="['事件', '说明']" :rows="BAR_EVENTS_ROWS" />
    <ApiTable title="样式部件 Parts" :columns="['part', '所属', '说明']" :rows="BAR_PARTS_ROWS" />
  </div>
</template>
