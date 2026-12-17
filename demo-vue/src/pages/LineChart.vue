<script setup lang="ts">
// Line Chart 折线图：基础 / 多系列 / 面积平滑 / 堆叠 / 阶梯 / 空值断线 / 动态更新。
// 数据走 property（labels / series / data），数组不通过 HTML attribute 传递。
import Demo from '../components/Demo.vue';
import CodeBlock from '../components/CodeBlock.vue';
import ApiTable from '../components/ApiTable.vue';

type SeriesInput = { name?: string; data: Array<number | null | undefined>; color?: string };
type LabelCtx = { index: number; label: string; seriesIndex?: number; seriesName?: string; percent?: number };
type LineEl = HTMLElement & {
  labels: string[];
  series?: SeriesInput[];
  data?: Array<number | null | undefined>;
  formatter?: (value: number, ctx: LabelCtx) => string;
};

const L_MONTHS = ['1月', '2月', '3月', '4月', '5月', '6月'];
const L_7 = ['1月', '2月', '3月', '4月', '5月', '6月', '7月'];
const L_WEEK = ['周一', '周二', '周三', '周四', '周五', '周六', '周日'];
const D_BASIC = [120, 200, 150, 280, 240, 320, 380];
const L_DAYS = ['1日', '2日', '3日', '4日', '5日', '6日', '7日', '8日', '9日', '10日'];

// 演示台交互：把数据写进自定义元素的 property
const setupLine = (id: string, labels: string[], series?: SeriesInput[], data?: Array<number | null | undefined>) => {
  return (root: HTMLElement) => {
    const el = root.querySelector(`#${id}`) as LineEl | null;
    if (!el) return;
    el.labels = labels;
    if (series) el.series = series;
    if (data) el.data = data;
  };
};

const setupLineValues = (root: HTMLElement) => {
  const el = root.querySelector('#lc-values') as LineEl | null;
  if (!el) return;
  el.labels = L_MONTHS;
  el.data = [1200, 2400, 1850, 3600, 2900, 4200];
  el.formatter = (v) => (v / 1000).toFixed(1) + 'k';
};

const setupLineLive = (root: HTMLElement) => {
  const el = root.querySelector('#lc-live') as LineEl | null;
  if (!el) return;
  el.labels = L_WEEK;
  el.data = D_BASIC;
  root.querySelector('#lc-refresh')?.addEventListener('click', () => {
    el.data = L_WEEK.map(() => 100 + Math.round(Math.random() * 280));
  });
};

const LINE_PROPS_ROWS = [
  ['height', '图表高度（写局部变量，纯数字按 px）', 'string', "'240px'"],
  ['label', '无障碍名；缺省按图表类型生成摘要', 'string', "''"],
  ['area', '启用面积渐变填充（反射）', 'boolean', 'false'],
  ['smooth', '单调三次平滑曲线，不过冲（反射）', 'boolean', 'false'],
  ['stacked', '堆叠模式：同分类多系列按正负分别累加，area 会在各自基线与顶部之间填充（反射）', 'boolean', 'false'],
  ['step', '阶梯线：水平-垂直步进，优先于 smooth（反射）', 'boolean', 'false'],
  ['dots', '显示数据点（反射）', 'boolean', 'true'],
  ['grid', '显示横向网格线（反射）', 'boolean', 'true'],
  ['legend', '显示图例（默认不显示；写 legend 属性或设 legend=true 才显示）（反射）', 'boolean', 'false'],
  ['values', '常驻显示每个数据点的数值标注，冲突自动跳过（反射）', 'boolean', 'false'],
  ['formatter', '数值格式化函数 `(value, ctx) => string`，同时作用于常驻标注与 tooltip 数值（property）', '(value, ctx) => string', 'undefined'],
  ['animated', '动效总开关：关闭后入场 / 氛围 / 轮播全部停用（反射）', 'boolean', 'true'],
  ['effects', '氛围效果名单，空格分隔：内置 `flow` / `pulse`，可用 registerChartEffect 扩展（反射）', 'string', "''"],
  ['cycle', '逐节点轮播高亮并切换锚定提示；指针悬停暂停（反射）', 'boolean', 'false'],
  ['cycleInterval', '轮播间隔毫秒，范围 400–60000（反射）', 'string', "'2400'"],
  ['labels', '横轴分类标签（property，数组不进 attribute）', 'string[]', '[]'],
  ['series', '多系列数据，`{ name?, data, color? }[]`；data 中的 null 会断线', 'ChartSeries[]', '[]'],
  ['data', '单系列简写，等价 `series = [{ data }]`', '(number | null)[]', '[]'],
];
const LINE_EVENTS_ROWS = [
  ['x-select', '点击分类时派发（冒泡且 composed）；detail 含 `{ index, label, value, seriesIndex, seriesName, values, item }`'],
];
const LINE_PARTS_ROWS = [
  ['base', 'x-line-chart', '根容器'],
  ['legend', 'x-line-chart', '图例行'],
  ['plot', 'x-line-chart', '绘图区（ResizeObserver 观测对象）'],
  ['svg', 'x-line-chart', 'SVG 画布'],
  ['empty', 'x-line-chart', '空态层'],
  ['tooltip', 'x-line-chart', '浮层提示'],
  ['value-label', 'x-line-chart', '常驻数值标注文本（.data-label）'],
];
</script>

<template>
  <div>
    <h1>Line Chart 折线图</h1>
    <p class="lead">图表子包 <code>@xie-work/xie-ui/charts</code> 的折线图，零第三方依赖、手写 SVG。按容器真实像素重绘，支持多系列、面积渐变、单调平滑、阶梯步进、堆叠、数据点与空值断线；指针悬停吸附最近分类并浮层展示各系列数值，点击派发 <code>x-select</code>。颜色默认引用语义令牌（<code>--_chart-1..6</code>），切换主题或明暗零重绘。</p>

    <h2>引入</h2>
    <p>图表组件独立自包含在子包入口，一次引入即注册全部图表标签；与主入口可同时引入（令牌注入幂等）。</p>
    <CodeBlock code="import '@xie-work/xie-ui';&#10;import '@xie-work/xie-ui/charts';" lang="javascript" />

    <h2>示例</h2>

    <Demo
      title="基础折线"
      desc="labels + 单系列 data 简写；缺省带数据点、横向网格与 y 轴刻度"
      :source='`
<x-line-chart id="lc-basic" height="240"></x-line-chart>
`'
      :script='`
const chart = document.querySelector("#lc-basic");
chart.labels = ["1月", "2月", "3月", "4月", "5月", "6月", "7月"];
chart.data = [120, 200, 150, 280, 240, 320, 380];
`'
      :setup="setupLine('lc-basic', L_7, undefined, D_BASIC)"
    />

    <Demo
      title="多系列与图例"
      desc="写 legend 才显示系列图例（未命名系列回退「系列 N」）；悬停时提示框列出所有系列数值"
      :source='`
<x-line-chart id="lc-multi" legend height="260"></x-line-chart>
`'
      :script='`
const chart = document.querySelector("#lc-multi");
chart.labels = ["1月", "2月", "3月", "4月", "5月", "6月"];
chart.series = [
  { name: "访问量", data: [120, 180, 160, 240, 280, 320] },
  { name: "转化量", data: [60, 90, 85, 130, 150, 190] }
];
`'
      :setup="setupLine('lc-multi', L_MONTHS, [
        { name: '访问量', data: [120, 180, 160, 240, 280, 320] },
        { name: '转化量', data: [60, 90, 85, 130, 150, 190] },
      ])"
    />

    <Demo
      title="面积与平滑"
      desc="area 叠加系列色渐变填充，smooth 使用单调三次 Hermite（曲线不过冲）"
      :source='`
<x-line-chart id="lc-area" area smooth height="220"></x-line-chart>
`'
      :script='`
const chart = document.querySelector("#lc-area");
chart.labels = ["1日", "2日", "3日", "4日", "5日", "6日", "7日", "8日", "9日", "10日"];
chart.data = [32, 48, 41, 68, 59, 84, 76, 98, 88, 112];
`'
      :setup="setupLine('lc-area', L_DAYS, undefined, [32, 48, 41, 68, 59, 84, 76, 98, 88, 112])"
    />

    <Demo
      title="堆叠面积 stacked"
      desc="stacked 开启后同分类多系列按正负分别累加；area 在每个系列顶部与自身基线之间填充渐变带，悬停与标注仍按各系列原始值展示"
      :source='`
<x-line-chart id="lc-stack" stacked area legend height="280"></x-line-chart>
`'
      :script='`
const chart = document.querySelector("#lc-stack");
chart.labels = ["1月", "2月", "3月", "4月", "5月", "6月"];
chart.series = [
  { name: "自然流量", data: [120, 132, 101, 134, 90, 230] },
  { name: "付费推广", data: [220, 182, 191, 234, 290, 330] },
  { name: "推荐转化", data: [150, 232, 201, 154, 190, 330] }
];
`'
      :setup="setupLine('lc-stack', L_MONTHS, [
        { name: '自然流量', data: [120, 132, 101, 134, 90, 230] },
        { name: '付费推广', data: [220, 182, 191, 234, 290, 330] },
        { name: '推荐转化', data: [150, 232, 201, 154, 190, 330] },
      ])"
    />

    <Demo
      title="阶梯线 step"
      desc="step 以水平-垂直步进连接相邻数据点，优先于 smooth；适合阶梯计费、分层阈值等离散跳变场景"
      :source='`
<x-line-chart id="lc-step" step height="220"></x-line-chart>
`'
      :script='`
const chart = document.querySelector("#lc-step");
chart.labels = ["1月", "2月", "3月", "4月", "5月", "6月", "7月"];
chart.data = [120, 200, 150, 280, 240, 320, 380];
`'
      :setup="setupLine('lc-step', L_7, undefined, D_BASIC)"
    />

    <Demo
      title="空值断线与自定义颜色"
      desc="data 中的 null 把折线断开；color 可写语义角色（primary/success/warning/danger/info/secondary/default）、`--变量` 或任意 CSS 颜色"
      :source='`
<x-line-chart id="lc-gap" legend height="220"></x-line-chart>
`'
      :script='`
const chart = document.querySelector("#lc-gap");
chart.labels = ["周一", "周二", "周三", "周四", "周五", "周六", "周日"];
chart.series = [
  { name: "A 渠道", color: "secondary", data: [140, 180, null, 250, 220, null, 320] },
  { name: "B 渠道", color: "info", data: [90, 130, 150, null, 190, 230, 260] }
];
`'
      :setup="setupLine('lc-gap', L_WEEK, [
        { name: 'A 渠道', color: 'secondary', data: [140, 180, null, 250, 220, null, 320] },
        { name: 'B 渠道', color: 'info', data: [90, 130, 150, null, 190, 230, 260] },
      ])"
    />

    <Demo
      title="常驻数值标注 values"
      desc="values 在每个数据点上方常驻显示数值，碰撞时先到先得自动跳过；formatter property 同时作用于常驻标注与 tooltip 数值"
      :source='`
<x-line-chart id="lc-values" values height="260"></x-line-chart>
`'
      :script='`
const chart = document.querySelector("#lc-values");
chart.labels = ["1月", "2月", "3月", "4月", "5月", "6月"];
chart.data = [1200, 2400, 1850, 3600, 2900, 4200];
chart.formatter = (value) => (value / 1000).toFixed(1) + "k";
`'
      :setup="setupLineValues"
    />

    <Demo
      title="流动动画与节点轮播"
      desc="effects 空格组合内置效果（flow 沿折线流动高光 / pulse 末点脉冲），cycle 逐节点轮播并切换锚定提示；指针进入暂停、离屏或页面隐藏自动停"
      :source='`
<x-line-chart id="lc-cycle" effects="flow pulse" cycle cycle-interval="1800" height="260"></x-line-chart>
`'
      :script='`
const chart = document.querySelector("#lc-cycle");
chart.labels = ["1月", "2月", "3月", "4月", "5月", "6月", "7月"];
chart.data = [120, 200, 150, 280, 240, 320, 380];
`'
      :setup="setupLine('lc-cycle', L_7, undefined, D_BASIC)"
    />

    <Demo
      title="数据更新"
      desc="重新赋 data 即触发重绘并播放一次入场动画；尺寸变化只重绘不重播"
      :column="true"
      :source='`
<x-line-chart id="lc-live" height="220"></x-line-chart>
<div><x-button id="lc-refresh" variant="outline" size="sm">换一组数据</x-button></div>
`'
      :script='`
const chart = document.querySelector("#lc-live");
chart.labels = ["周一", "周二", "周三", "周四", "周五", "周六", "周日"];
chart.data = [120, 200, 150, 280, 240, 320, 380];
document.querySelector("#lc-refresh").addEventListener("click", () => {
  chart.data = chart.labels.map(() => 100 + Math.round(Math.random() * 280));
});
`'
      :setup="setupLineLive"
    />

    <h2>设计要点</h2>
    <p>绘制层全部手写 SVG DOM（<code>createElementNS</code>，零 innerHTML 注入），由 <code>ResizeObserver</code> 观测绘图区并按真实像素重绘，不用 <code>viewBox</code> 缩放文字。y 轴经 nice 刻度算法（1/2/2.5/5×10ⁿ）自动含 0，大数按万/亿压缩；x 标签按可用宽度自动步进避让。<code>smooth</code> 采用 Fritsch–Carlson 限幅的单调三次 Hermite，保持拐点不过冲；<code>step</code> 改用水平-垂直步进且优先于平滑；<code>stacked</code> 先按分类正负分别累加得到每段基线与顶部，面积路径用 <code>bandAreaPath</code> 在两者之间闭合填充，悬停点、values 标注与轮播锚点都跟随堆叠后的真实坐标，tooltip 仍显示各系列原始值。系列色只存 CSS 变量引用（角色 → <code>--xie-color-*</code>，缺省按序取 <code>--_chart-1..6</code>），主题或明暗切换零重绘；圆角线帽与 2px 线宽、数据点描边底色，整体偏现代简洁。</p>
    <p><strong>常驻标注</strong>是所有图表的底层规则：统一由 <code>core/label.ts</code> 的 <code>LabelPlacer</code> 做宽度估算与矩形碰撞避让（2px 间距、先到先得，冲突跳过），标注用 <code>.data-label</code> 带背景色 halo、不接管指针事件；<code>values</code> 开启时绘图区自动在顶部/右侧预留空间，<code>formatter</code> 同时统一标注与 tooltip 文本。<strong>动效体系</strong>分四类生命周期：入场（首绘/数据更新一次）、氛围（<code>effects</code> 常驻循环）、轮播（<code>cycle</code> 逐节点）、交互（悬停吸附/切换）；<code>animated</code> 为总开关，<code>prefers-reduced-motion</code> 下全部停用，页面隐藏或滚出视口时自动暂停无限动画与轮播，轮播在指针进入时暂停、离开 700ms 后恢复。时间与节奏由 CSS 令牌 <code>--xie-chart-duration</code> / <code>--xie-chart-duration-fast</code> / <code>--xie-chart-easing</code> / <code>--xie-chart-stagger</code> / <code>--xie-chart-flow-duration</code> 控制。暴露 <code>part="base/legend/plot/svg/empty/tooltip/value-label"</code>，系列色可覆写 <code>--_chart-1..6</code>，高度覆写 <code>--_chart-height</code>；<code>role="img"</code> + <code>aria-label</code> 提供无障碍摘要。</p>

    <h2>动效扩展</h2>
    <p>扩展分三层：① 样式层直接覆写令牌、<code>::part()</code> 或图元类名（<code>.chart-line</code> / <code>.chart-bar</code> / <code>.chart-slice</code> / <code>.data-label</code>）；② JS 层用 <code>registerChartEffect(name, factory)</code> 注册自定义氛围效果，与内置 <code>flow</code> / <code>pulse</code> 走同一注册表与清理机制；③ 子类层继承 <code>XChartElement</code>，读取 <code>effectMeta</code> 或覆写 <code>drawChart</code> / <code>cycleLength</code> / <code>showCycle</code> / <code>clearCycle</code>。</p>
    <CodeBlock
      lang="javascript"
      :code='`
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
`'
    />

    <h2>API</h2>
    <ApiTable title="属性 Attributes / Properties" :columns="['属性', '说明', '类型', '默认值']" :rows="LINE_PROPS_ROWS" />
    <ApiTable title="事件 Events" :columns="['事件', '说明']" :rows="LINE_EVENTS_ROWS" />
    <ApiTable title="样式部件 Parts" :columns="['part', '所属', '说明']" :rows="LINE_PARTS_ROWS" />
  </div>
</template>
