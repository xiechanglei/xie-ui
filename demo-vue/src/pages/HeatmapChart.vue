<script setup lang="ts">
// Heatmap Chart 热力图：基础 / 数值标注与格式化 / 空单元格与自定义颜色 / 点击选择 / 扫描脉冲与单元格轮播。
// 数据走 property：labels（列）+ rows（行）+ data（行优先二维数值矩阵，null 视为空格）。
import Demo from '../components/Demo.vue';
import CodeBlock from '../components/CodeBlock.vue';
import ApiTable from '../components/ApiTable.vue';

type HeatValue = number | null;
type LabelCtx = { index: number; label: string };
type HeatmapEl = HTMLElement & {
  labels?: string[];
  rows?: string[];
  data?: HeatValue[][];
  formatter?: (value: number, ctx: LabelCtx) => string;
};

const HM_LABELS = ['周一', '周二', '周三', '周四', '周五', '周六', '周日'];
const HM_ROWS = ['00-06', '06-12', '12-18', '18-24'];
const HM_DATA: HeatValue[][] = [
  [12, 8, 10, 9, 14, 22, 18],
  [64, 72, 68, 75, 70, 58, 42],
  [88, 96, 92, 104, 98, 86, 74],
  [124, 142, 136, 152, 168, 188, 146],
];

const HM_MONTHS = ['1 月', '2 月', '3 月', '4 月', '5 月', '6 月'];
const HM_REGIONS = ['华东', '华南', '华北', '西南'];
const HM_SPARSE: HeatValue[][] = [
  [82, 91, null, 76, 88, 95],
  [64, 72, 68, null, 74, 81],
  [48, 55, 51, 62, null, 70],
  [null, 38, 42, 36, 45, 52],
];

const setupHeatmap = (id: string, data: HeatValue[][], labels: string[] = HM_LABELS, rows: string[] = HM_ROWS) => {
  return (root: HTMLElement) => {
    const el = root.querySelector(`#${id}`) as HeatmapEl | null;
    if (!el) return;
    el.labels = labels;
    el.rows = rows;
    el.data = data;
  };
};

const setupHeatmapValues = (root: HTMLElement) => {
  const el = root.querySelector('#hm-values') as HeatmapEl | null;
  if (!el) return;
  el.labels = HM_LABELS;
  el.rows = HM_ROWS;
  el.data = HM_DATA;
  el.formatter = (v) => v + ' 单';
};

const setupHeatmapClick = (root: HTMLElement) => {
  const el = root.querySelector('#hm-click') as HeatmapEl | null;
  const log = root.querySelector('#hm-log');
  if (!el) return;
  el.labels = HM_LABELS;
  el.rows = HM_ROWS;
  el.data = HM_DATA;
  el.addEventListener('x-select', (e) => {
    const d = (e as CustomEvent).detail as { label: string; value: number; item?: { row: string; col: string } };
    if (log) log.textContent = `x-select → ${d.label}：${d.value}（${d.item?.row ?? ''} · ${d.item?.col ?? ''}）`;
  });
};

const setupHeatmapColor = setupHeatmap('hm-color', HM_SPARSE, HM_MONTHS, HM_REGIONS);
const setupHeatmapCycle = setupHeatmap('hm-cycle', HM_DATA);

const HEATMAP_PROPS_ROWS = [
  ['height', '图表高度（写局部变量，纯数字按 px）', 'string', "'240px'"],
  ['label', '无障碍名；缺省按图表类型生成摘要', 'string', "''"],
  ['legend', '显示右上角连续色阶条与极值刻度（min → max）；默认不显示，写 legend 属性或设 legend=true 才显示（反射）', 'boolean', 'false'],
  ['values', '常驻显示每个有效单元格的数值，宽高不足或放不下时自动跳过（反射）', 'boolean', 'false'],
  ['color', '强度基色（语义角色 / `--变量` / 任意 CSS 颜色）；缺省取 `var(--_chart-1)`（反射）', 'string', "''"],
  ['formatter', '数值格式化函数 `(value, ctx) => string`，ctx 含 `index` 与 `label`（行 · 列），同时作用于常驻标注与 tooltip（property）', '(value, ctx) => string', 'undefined'],
  ['animated', '动效总开关：关闭后入场 / 氛围 / 轮播全部停用（反射）', 'boolean', 'true'],
  ['effects', '氛围效果名单，空格分隔：内置 `flow`（单元格柔和微光扫描）/ `pulse`（最高值单元格轻描边脉冲），可注册扩展（反射）', 'string', "''"],
  ['cycle', '按行优先遍历所有有效单元格轮播高亮并切换锚定提示；指针悬停暂停（反射）', 'boolean', 'false'],
  ['cycleInterval', '轮播间隔毫秒，范围 400–60000（反射）', 'string', "'2400'"],
  ['labels', '列标签（从左到右）；缺省回退「列 N」（property）', 'string[]', '[]'],
  ['rows', '行标签（从上到下）；缺省回退「行 N」（property）', 'string[]', '[]'],
  ['data', '行优先二维数值矩阵 `(number|null)[][]`；null / 非有限值视为空格（property）', 'HeatmapMatrix', '[]'],
];
const HEATMAP_EVENTS_ROWS = [
  ['x-select', '点击有效单元格时派发（冒泡且 composed）；detail 含 `{ index, label, value, item }`，index 为行优先扁平下标，item 含 `row / col / rowIndex / colIndex / value`'],
];
const HEATMAP_PARTS_ROWS = [
  ['base', 'x-heatmap-chart', '根容器'],
  ['plot', 'x-heatmap-chart', '绘图区（ResizeObserver 观测对象）'],
  ['svg', 'x-heatmap-chart', 'SVG 画布'],
  ['empty', 'x-heatmap-chart', '空态层'],
  ['tooltip', 'x-heatmap-chart', '浮层提示'],
  ['cell', 'x-heatmap-chart', '单个单元格（.chart-cell，空格加 .heat-empty）'],
  ['value-label', 'x-heatmap-chart', '单元格中心数值标注（.data-label.heat-value）'],
];
</script>

<template>
  <div>
    <h1>Heatmap Chart 热力图</h1>
    <p class="lead">图表子包 <code>@xie-work/xie-ui/charts</code> 的热力图。二维矩阵经 min–max 归一化为强度，统一色相按 0.14–1 透明度映射深浅；默认不绘制图例，写 <code>legend</code> 后在右上角绘制连续色阶图例。支持空单元格、常驻数值标注、柔和扫描微光与最高值轻脉冲，悬停高亮当前单元格并浮层展示行 / 列 / 数值，点击派发 <code>x-select</code>。</p>

    <h2>引入</h2>
    <p>与其他图表共用子包入口，引入一次即注册全部图表标签。</p>
    <CodeBlock code="import '@xie-work/xie-ui';&#10;import '@xie-work/xie-ui/charts';" lang="javascript" />

    <h2>示例</h2>

    <Demo
      title="基础热力图"
      desc="labels 传列、rows 传行、data 传行优先二维矩阵；数值按 min–max 归一化控制单元格透明度，写 legend 在右上角显示色阶条并标注极值"
      :source='`
<x-heatmap-chart id="hm-basic" legend height="300"></x-heatmap-chart>
`'
      :script='`
const chart = document.querySelector("#hm-basic");
chart.labels = ["周一", "周二", "周三", "周四", "周五", "周六", "周日"];
chart.rows = ["00-06", "06-12", "12-18", "18-24"];
chart.data = [
  [12, 8, 10, 9, 14, 22, 18],
  [64, 72, 68, 75, 70, 58, 42],
  [88, 96, 92, 104, 98, 86, 74],
  [124, 142, 136, 152, 168, 188, 146]
];
`'
      :setup="setupHeatmap('hm-basic', HM_DATA)"
    />

    <Demo
      title="常驻数值标注 values"
      desc="values 在每个有效单元格中心显示数值，按强度自动切换白色 / 前景色文字；formatter 同时作用于标注与 tooltip"
      :source='`
<x-heatmap-chart id="hm-values" values height="300"></x-heatmap-chart>
`'
      :script='`
const chart = document.querySelector("#hm-values");
chart.labels = ["周一", "周二", "周三", "周四", "周五", "周六", "周日"];
chart.rows = ["00-06", "06-12", "12-18", "18-24"];
chart.data = [
  [12, 8, 10, 9, 14, 22, 18],
  [64, 72, 68, 75, 70, 58, 42],
  [88, 96, 92, 104, 98, 86, 74],
  [124, 142, 136, 152, 168, 188, 146]
];
chart.formatter = (value) => value + " 单";
`'
      :setup="setupHeatmapValues"
    />

    <Demo
      title="空单元格与自定义颜色"
      desc="矩阵中的 null 渲染为低透明度边框色空格（不参与交互与轮播）；color 支持语义角色（如 success）、`--变量` 或任意 CSS 颜色"
      :source='`
<x-heatmap-chart id="hm-color" color="success" values height="280"></x-heatmap-chart>
`'
      :script='`
const chart = document.querySelector("#hm-color");
chart.labels = ["1 月", "2 月", "3 月", "4 月", "5 月", "6 月"];
chart.rows = ["华东", "华南", "华北", "西南"];
chart.data = [
  [82, 91, null, 76, 88, 95],
  [64, 72, 68, null, 74, 81],
  [48, 55, 51, 62, null, 70],
  [null, 38, 42, 36, 45, 52]
];
`'
      :setup="setupHeatmapColor"
    />

    <Demo
      title="点击选择 x-select"
      desc="点击有效单元格派发可冒泡事件；detail.index 为行优先扁平下标，detail.item 含行列名称与下标"
      :column="true"
      :source='`
<x-heatmap-chart id="hm-click" height="280"></x-heatmap-chart>
<div id="hm-log" class="demo-status">点击单元格查看 x-select 事件</div>
`'
      :script='`
const chart = document.querySelector("#hm-click");
chart.labels = ["周一", "周二", "周三", "周四", "周五", "周六", "周日"];
chart.rows = ["00-06", "06-12", "12-18", "18-24"];
chart.data = [
  [12, 8, 10, 9, 14, 22, 18],
  [64, 72, 68, 75, 70, 58, 42],
  [88, 96, 92, 104, 98, 86, 74],
  [124, 142, 136, 152, 168, 188, 146]
];
chart.addEventListener("x-select", (e) => {
  const { label, value, item } = e.detail;
  document.querySelector("#hm-log").textContent = \`x-select → \${label}：\${value}（\${item.row} · \${item.col}）\`;
});
`'
      :setup="setupHeatmapClick"
    />

    <Demo
      title="扫描脉冲与单元格轮播"
      desc="effects=&quot;flow pulse&quot; 非空单元格按序错峰柔光扫描 + 最高值单元格轻描边脉冲；cycle 按行优先逐个高亮有效单元格并锚定提示，悬停暂停、离屏或页面隐藏自动停"
      :source='`
<x-heatmap-chart id="hm-cycle" effects="flow pulse" cycle cycle-interval="1400" height="300"></x-heatmap-chart>
`'
      :script='`
const chart = document.querySelector("#hm-cycle");
chart.labels = ["周一", "周二", "周三", "周四", "周五", "周六", "周日"];
chart.rows = ["00-06", "06-12", "12-18", "18-24"];
chart.data = [
  [12, 8, 10, 9, 14, 22, 18],
  [64, 72, 68, 75, 70, 58, 42],
  [88, 96, 92, 104, 98, 86, 74],
  [124, 142, 136, 152, 168, 188, 146]
];
`'
      :setup="setupHeatmapCycle"
    />

    <h2>设计要点</h2>
    <p>绘制层手写 SVG DOM 并由 <code>ResizeObserver</code> 驱动重绘。左侧留白依最长行标签宽度自适应（上限画布宽 32%），开启 <code>legend</code> 时顶部为色阶图例预留 34px、默认关闭时仅留 10px，底部留 24px 给列标签；单元格间隙取 <code>min(3px, 最小单元格边长 12%)</code>，圆角 <code>min(4px, 单元格宽高 16%)</code>。有效值按 <code>t = (v − min) / (max − min)</code> 归一化，统一取 <code>color</code> 解析后的颜色叠加 <code>0.14 + 0.86 × t</code> 填充透明度（全部同值时 t 取 1）；<code>null</code> / 非有限值渲染为边框色 35% 透明度的 <code>.heat-empty</code> 空格，不进入交互与轮播索引。开启 <code>legend</code> 时图例为右上游标式渐变条：<code>linearGradient</code> 两档 <code>stop-opacity</code> 0.14 → 1，两端按 <code>formatTick</code> 标注最小 / 最大值。</p>
    <p><strong>标注与轴标签</strong>：<code>values</code> 开启时在每个有效单元格中心尝试放置数值标注（<code>.data-label.heat-value</code>，10px 半粗体），要求估算文本宽 + 4px ≤ 单元格宽且单元格高 ≥ 12px，否则跳过；强度 <code>t &gt; 0.55</code> 用白色文字，否则用前景色。列标签按 <code>floor(绘图宽 / max(24, 最长列标签宽 + 10))</code> 计算步进，行标签按 <code>floor(绘图高 / 14)</code> 计算步进，超宽文本以 <code>…</code> 裁切，避免小画布下相邻标签挤压。</p>
    <p><strong>交互与动效</strong>：命中检测把指针坐标换算到 SVG 坐标系后按网格与单元格间距定位（允许半个间隙容差），空格命中视为未命中；命中后在 <code>.hover-layer</code> 内绘制比单元格外扩 1px 的描边高亮 <code>rect.heat-hover</code> 并浮层展示「行 · 列」标题与数值；点击派发 <code>x-select</code>。<code>cycle</code> 按行优先展平有效单元格轮播，每步定位高亮并锚定显示提示、重挂 <code>.is-switch</code>。<code>flow</code> 把每个非空 <code>rect.chart-cell</code> 克隆为白色 <code>.flow-cell</code> 按序错峰轻微提亮（峰值不透明度 0.09，避免大色块闪烁）；<code>pulse</code> 以最高值单元格为矩形锚点生成 <code>.pulse-ring.pulse-square</code> 轻描边呼吸（仅 1.025 倍微扩）。暴露 <code>part="base/plot/svg/empty/tooltip/cell/value-label"</code>，可直接覆写 <code>.chart-cell</code>、<code>.flow-cell</code> 或 <code>.heat-hover</code> 定制外观。</p>

    <h2>API</h2>
    <ApiTable title="属性 Attributes / Properties" :columns="['属性', '说明', '类型', '默认值']" :rows="HEATMAP_PROPS_ROWS" />
    <ApiTable title="事件 Events" :columns="['事件', '说明']" :rows="HEATMAP_EVENTS_ROWS" />
    <ApiTable title="样式部件 Parts" :columns="['part', '所属', '说明']" :rows="HEATMAP_PARTS_ROWS" />
  </div>
</template>
