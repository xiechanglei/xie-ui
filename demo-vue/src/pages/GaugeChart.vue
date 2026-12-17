<script setup lang="ts">
// Gauge Chart 仪表盘：基础 / 阈值分段 / 自定义刻度与格式化 / 点击选择 / 氛围效果 / 中心插槽。
// 数据走属性与 property：value / min / max（量程）+ ranges（阈值分段数组，不进 attribute）。
import Demo from '../components/Demo.vue';
import CodeBlock from '../components/CodeBlock.vue';
import ApiTable from '../components/ApiTable.vue';

type GaugeRange = { to: number; color?: string; label?: string };
type GaugeEl = HTMLElement & {
  value?: number;
  min?: number;
  max?: number;
  unit?: string;
  caption?: string;
  ticks?: number;
  color?: string;
  ranges?: GaugeRange[];
  formatter?: (value: number, ctx: { index: number; label: string; percent?: number }) => string;
};

const setupGaugeBasic = (root: HTMLElement) => {
  const el = root.querySelector('#gauge-basic') as GaugeEl | null;
  if (!el) return;
  el.value = 72;
  el.caption = '完成率';
  el.unit = '%';
};

const setupGaugeRanges = (root: HTMLElement) => {
  const el = root.querySelector('#gauge-ranges') as GaugeEl | null;
  if (!el) return;
  el.value = 68;
  el.caption = 'CPU 使用率';
  el.unit = '%';
  el.ranges = [
    { to: 60, color: 'success', label: '正常' },
    { to: 85, color: 'warning', label: '偏高' },
    { to: 100, color: 'danger', label: '告警' },
  ];
};

const setupGaugeCustom = (root: HTMLElement) => {
  const el = root.querySelector('#gauge-custom') as GaugeEl | null;
  if (!el) return;
  el.value = 420;
  el.min = 0;
  el.max = 600;
  el.ticks = 7;
  el.color = 'info';
  el.caption = '本月订单';
  el.formatter = (v) => v.toLocaleString('zh-CN') + ' 单';
};

const setupGaugeClick = (root: HTMLElement) => {
  const el = root.querySelector('#gauge-click') as GaugeEl | null;
  const log = root.querySelector('#gauge-log');
  if (!el) return;
  el.value = 86;
  el.caption = '任务进度';
  el.unit = '%';
  el.addEventListener('x-select', (e) => {
    const d = (e as CustomEvent).detail as { label: string; value: number; percent?: number };
    if (log) log.textContent = `x-select → ${d.label}：${d.value}%（占比 ${d.percent ?? 0}%）`;
  });
};

const setupGaugeEffects = (root: HTMLElement) => {
  const el = root.querySelector('#gauge-effects') as GaugeEl | null;
  if (!el) return;
  el.value = 72;
  el.caption = '完成率';
  el.unit = '%';
};

const setupGaugeSlot = (root: HTMLElement) => {
  const el = root.querySelector('#gauge-slot') as GaugeEl | null;
  if (!el) return;
  el.value = 82;
};

const GAUGE_PROPS_ROWS = [
  ['height', '图表高度（写局部变量，纯数字按 px）', 'string', "'240px'"],
  ['label', '无障碍名；缺省按 caption 或「仪表盘」生成摘要', 'string', "''"],
  ['value', '当前值（超出量程时进度弧夹紧到两端，中心文本仍显示原值）（反射）', 'number', '0'],
  ['min', '量程下限（反射）', 'number', '0'],
  ['max', '量程上限；须大于 min，否则进入空态（反射）', 'number', '100'],
  ['unit', '中心数值与 tooltip 的默认后缀单位（反射）', 'string', "''"],
  ['caption', '中心数值下方的名称，同时作为 tooltip 标题（反射）', 'string', "''"],
  ['ticks', '刻度数量（含两端），夹紧在 2–12（反射）', 'number', '5'],
  ['color', '进度色（语义角色 / `--变量` / 任意 CSS 颜色）；配置 ranges 时由区间色优先（反射）', 'string', "''"],
  ['ranges', '阈值分段 `[{ to, color?, label? }]`：按数组顺序从 min 起连续分段，每段 `to` 为上限（含）；当前值落在首个 `value ≤ to` 的区间，超出取末段（property）', 'GaugeRange[]', '[]'],
  ['formatter', '数值格式化函数 `(value, ctx) => string`，ctx 含 `index` 与 `label`（caption）与 `percent`，同时作用于中心数值与 tooltip（property）', '(value, ctx) => string', 'undefined'],
  ['animated', '动效总开关：关闭后入场（进度弧描边绘制）/ 氛围全部停用（反射）', 'boolean', 'true'],
  ['effects', '氛围效果名单，空格分隔：内置 `flow`（进度弧高光呼吸）/ `pulse`（端点圆点脉冲），可注册扩展（反射）', 'string', "''"],
];
const GAUGE_EVENTS_ROWS = [
  ['x-select', '点击弧段时派发（冒泡且 composed）；detail 含 `{ index: 0, label, value, percent, item }`，item 含 `value / min / max / percent`'],
];
const GAUGE_PARTS_ROWS = [
  ['base', 'x-gauge-chart', '根容器'],
  ['plot', 'x-gauge-chart', '绘图区（ResizeObserver 观测对象）'],
  ['svg', 'x-gauge-chart', 'SVG 画布'],
  ['empty', 'x-gauge-chart', '空态层'],
  ['center', 'x-gauge-chart', '默认插槽中心层（有插槽内容时显示并隐藏 SVG 中心数值）'],
  ['tooltip', 'x-gauge-chart', '浮层提示'],
  ['track', 'x-gauge-chart', '底轨弧（.gauge-track）'],
  ['range', 'x-gauge-chart', '阈值区间底弧（.gauge-range）'],
  ['arc', 'x-gauge-chart', '进度弧（.chart-gauge）与端点圆点（.gauge-dot）'],
  ['value-label', 'x-gauge-chart', '中心数值文本（.gauge-value）'],
];
</script>

<template>
  <div>
    <h1>Gauge Chart 仪表盘</h1>
    <p class="lead">图表子包 <code>@xie-work/xie-ui/charts</code> 的仪表盘。240° 开口圆弧（150° → 390°）由底轨、阈值分段底弧、刻度、进度弧与端点圆点组成，中心绘制当前值与名称；支持 <code>ranges</code> 阈值分段自动着色、<code>formatter</code> 格式化、<code>flow / pulse</code> 氛围效果，以及用默认插槽接管中心区域。指针悬停弧段浮层展示当前值 / 占比 / 区间，点击派发 <code>x-select</code>。</p>

    <h2>引入</h2>
    <p>与其他图表共用子包入口，引入一次即注册全部图表标签。</p>
    <CodeBlock code="import '@xie-work/xie-ui';&#10;import '@xie-work/xie-ui/charts';" lang="javascript" />

    <h2>示例</h2>

    <Demo
      title="基础仪表盘"
      desc="value / min / max 描述量程与当前值，caption 与 unit 组成中心文本；进度弧为圆头描边并按百分比绘制"
      :source='`
<x-gauge-chart id="gauge-basic" value="72" caption="完成率" unit="%" height="260"></x-gauge-chart>
`'
      :script='`
const chart = document.querySelector("#gauge-basic");
chart.value = 72;
chart.caption = "完成率";
chart.unit = "%";
`'
      :setup="setupGaugeBasic"
    />

    <Demo
      title="阈值分段 ranges"
      desc="ranges 按顺序从 min 起连续分段（每段 to 为上限），底弧按区间色以低透明度渲染；当前值落在哪段，进度弧与端点即取该段颜色，tooltip 额外列出区间名称"
      :source='`
<x-gauge-chart id="gauge-ranges" value="68" caption="CPU 使用率" unit="%" height="280"></x-gauge-chart>
`'
      :script='`
const chart = document.querySelector("#gauge-ranges");
chart.value = 68;
chart.caption = "CPU 使用率";
chart.unit = "%";
chart.ranges = [
  { to: 60, color: "success", label: "正常" },
  { to: 85, color: "warning", label: "偏高" },
  { to: 100, color: "danger", label: "告警" }
];
`'
      :setup="setupGaugeRanges"
    />

    <Demo
      title="自定义刻度、颜色与格式化"
      desc="ticks 控制刻度数量（2–12），color 指定进度色，formatter 同时作用于中心数值与 tooltip 数值"
      :source='`
<x-gauge-chart id="gauge-custom" min="0" max="600" caption="本月订单" ticks="7" color="info" height="280"></x-gauge-chart>
`'
      :script='`
const chart = document.querySelector("#gauge-custom");
chart.value = 420;
chart.min = 0;
chart.max = 600;
chart.ticks = 7;
chart.color = "info";
chart.caption = "本月订单";
chart.formatter = (value) => value.toLocaleString("zh-CN") + " 单";
`'
      :setup="setupGaugeCustom"
    />

    <Demo
      title="点击选择 x-select"
      desc="点击进度弧环带（允许 8px 容差）派发可冒泡事件；detail.percent 为当前值在量程中的百分比"
      :column="true"
      :source='`
<x-gauge-chart id="gauge-click" caption="任务进度" unit="%" height="260"></x-gauge-chart>
<div id="gauge-log" class="demo-status">点击弧段查看 x-select 事件</div>
`'
      :script='`
const chart = document.querySelector("#gauge-click");
chart.value = 86;
chart.caption = "任务进度";
chart.unit = "%";
chart.addEventListener("x-select", (e) => {
  const { label, value, percent } = e.detail;
  document.querySelector("#gauge-log").textContent = \`x-select → \${label}：\${value}%（占比 \${percent}%）\`;
});
`'
      :setup="setupGaugeClick"
    />

    <Demo
      title="氛围效果 flow + pulse"
      desc="effects=&quot;flow pulse&quot; 进度弧白色高光呼吸 + 端点圆点脉冲；关闭 animated 时入场描边与氛围动画全部停用"
      :source='`
<x-gauge-chart id="gauge-effects" value="72" caption="完成率" unit="%" effects="flow pulse" height="260"></x-gauge-chart>
`'
      :script='`
const chart = document.querySelector("#gauge-effects");
chart.value = 72;
chart.caption = "完成率";
chart.unit = "%";
`'
      :setup="setupGaugeEffects"
    />

    <Demo
      title="中心插槽"
      desc="在标签内放入内容即接管中心区域（隐藏 SVG 数值与名称），适合放图标、状态徽标或自定义排版"
      :source='`
<x-gauge-chart id="gauge-slot" min="0" max="100" height="260">
  <strong style="font-size: 28px">82%</strong>
  <span style="font-size: 12px; color: var(--xie-color-muted)">服务可用</span>
</x-gauge-chart>
`'
      :script='`
const chart = document.querySelector("#gauge-slot");
chart.value = 82;
`'
      :setup="setupGaugeSlot"
    />

    <h2>设计要点</h2>
    <p>几何采用固定 150° → 390° 的 240° 开口弧：<code>start = 5π/6</code>、<code>sweep = 4π/3</code>，外半径 <code>R = min((w − 28) / 2, (h − 18) / 1.6)</code>，圆心 <code>cy = 10 + R</code>，弧宽 <code>arcW = clamp(R × 0.16, 8, 22)</code>，中心线半径 <code>arcR = R − arcW / 2</code>。轨道与进度弧由 <code>arcPath(cx, cy, arcR, start, angle)</code> 生成（自动切换 large-arc / sweep 标志），进度角按 <code>clamp((value − min) / (max − min), 0, 1) × sweep</code> 计算；进度弧在入场动画下写 <code>pathLength=1</code> 并挂 <code>.anim-line</code> 做描边绘制。刻度线位于弧外 <code>2–6px</code>，刻度文字在内侧 <code>arcR − arcW/2 − 9</code>（<code>R ≥ 54</code> 时显示），按角度余弦决定 <code>start / middle / end</code> 锚点。</p>
    <p><strong>阈值分段</strong>：<code>ranges</code> 依次把量程切成连续区间，底弧 <code>.gauge-range</code> 以 <code>opacity 0.3</code> 渲染；当前值取首个 <code>value ≤ to</code> 的区间（超出取末段）作为进度色，未配置 ranges 时使用 <code>color</code> 属性。中心数值字号 <code>clamp(R × 0.34, 20, 40)</code>，名称 12px 紧随其下；存在默认插槽内容时跳过 SVG 中心文本，并把 <code>.center</code> 定位到圆心。</p>
    <p><strong>交互与动效</strong>：命中检测把指针换算到 SVG 坐标后，要求径向距离落在 <code>arcR ± (arcW/2 + 8)</code> 且极角位于开口弧范围内；命中后浮层展示当前值 / 占比 / 区间名称，点击派发 <code>x-select</code>。<code>flow</code> 克隆进度弧为白色 <code>.flow-gauge</code> 做呼吸高光，<code>pulse</code> 在进度端点生成圆环脉冲；均遵循 <code>prefers-reduced-motion</code> 停用规则。暴露 <code>part="base/plot/svg/empty/center/tooltip/track/range/arc/value-label"</code>，可直接覆写 <code>.chart-gauge</code>、<code>.gauge-track</code>、<code>.flow-gauge</code> 等定制外观。</p>

    <h2>API</h2>
    <ApiTable title="属性 Attributes / Properties" :columns="['属性', '说明', '类型', '默认值']" :rows="GAUGE_PROPS_ROWS" />
    <ApiTable title="事件 Events" :columns="['事件', '说明']" :rows="GAUGE_EVENTS_ROWS" />
    <ApiTable title="样式部件 Parts" :columns="['part', '所属', '说明']" :rows="GAUGE_PARTS_ROWS" />
  </div>
</template>
