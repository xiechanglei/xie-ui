<script setup lang="ts">
// Sparkline 迷你趋势图：基础 / 面积与平滑 / 自定义颜色 / 卡片内嵌与点击选择。
// 适合表格单元格、卡片角等小尺寸趋势展示；无坐标轴 / 图例 / 浮层。
import Demo from '../components/Demo.vue';
import CodeBlock from '../components/CodeBlock.vue';
import ApiTable from '../components/ApiTable.vue';

type SparkEl = HTMLElement & { data?: Array<number | null | undefined> };

const S_BASE = [12, 18, 15, 24, 20, 30, 26, 38];
const S_AREA = [20, 14, 26, 22, 34, 28, 40, 36, 48];
const S_UP = [18, 16, 20, 17, 22, 24, 21, 28, 30, 34];
const S_DOWN = [34, 36, 30, 32, 26, 28, 22, 24, 18, 16];

const setupSpark = (root: HTMLElement, entries: Array<[string, Array<number | null | undefined>]>) => {
  for (const [id, data] of entries) {
    const el = root.querySelector(`#${id}`) as SparkEl | null;
    if (el) el.data = data;
  }
};

const setupSparkRow = (root: HTMLElement) => {
  setupSpark(root, [
    ['sp-basic', S_BASE],
    ['sp-area', S_AREA],
    ['sp-smooth', S_UP],
    ['sp-both', S_DOWN],
  ]);
};

const setupSparkColors = (root: HTMLElement) => {
  setupSpark(root, [
    ['sp-c1', S_UP],
    ['sp-c2', S_AREA],
    ['sp-c3', S_DOWN],
    ['sp-c4', S_BASE],
  ]);
};

const setupSparkEffects = (root: HTMLElement) => {
  setupSpark(root, [
    ['sp-flow', S_AREA],
    ['sp-flow-smooth', S_UP],
    ['sp-flow-pulse', S_UP],
    ['sp-pulse', S_DOWN],
  ]);
};

const setupSparkCard = (root: HTMLElement) => {
  const el = root.querySelector('#sp-card') as SparkEl | null;
  const log = root.querySelector('#sp-card-log');
  if (!el) return;
  el.data = [18, 22, 19, 26, 24, 31, 28, 35, 33, 40];
  el.addEventListener('x-select', (e) => {
    const d = (e as CustomEvent).detail as { index: number; value: number | null };
    if (log) log.textContent = `x-select → 第 ${d.index + 1} 点：${d.value}`;
  });
};

const SPARK_PROPS_ROWS = [
  ['height', '高度（写局部变量，纯数字按 px）；缺省 56px', 'string', "'56px'"],
  ['label', '无障碍名；缺省为「迷你趋势图」', 'string', "''"],
  ['area', '启用面积渐变填充（反射）', 'boolean', 'false'],
  ['smooth', '单调三次平滑曲线，不过冲（反射）', 'boolean', 'false'],
  ['color', '指定线色：语义角色 / `--变量` / CSS 颜色；缺省取 --_chart-1（反射）', 'string', "''"],
  ['animated', '动效总开关：关闭后入场 / 氛围全停（反射）', 'boolean', 'true'],
  ['effects', '氛围效果名单，空格分隔：内置 `flow`（流光）/ `pulse`（末点脉冲），可注册扩展（反射）', 'string', "''"],
  ['cycle', '轮播开关（迷你图不做轮播，仅保留与基类属性一致）（反射）', 'boolean', 'false'],
  ['cycleInterval', '轮播间隔毫秒（迷你图不做轮播）（反射）', 'string', "'2400'"],
  ['data', '单系列数据简写（property）；null 断线', '(number | null)[]', '[]'],
  ['series', '系列数组（property）；只绘制首个系列，支持 `{ data, color }`', 'ChartSeries[]', '[]'],
];
const SPARK_EVENTS_ROWS = [
  ['x-select', '点击时按横坐标吸附最近数据点派发（冒泡且 composed）；detail 含 `{ index, label, value, seriesIndex, seriesName, values, item }`'],
];
const SPARK_PARTS_ROWS = [
  ['base', 'x-sparkline', '根容器'],
  ['plot', 'x-sparkline', '绘图区（ResizeObserver 观测对象）'],
  ['svg', 'x-sparkline', 'SVG 画布'],
  ['empty', 'x-sparkline', '空态层（迷你图空态仅留白不显示文案）'],
  ['line', 'x-sparkline', '趋势折线路径（.chart-line）'],
  ['area', 'x-sparkline', '面积渐变路径（.chart-area）'],
  ['dot', 'x-sparkline', '孤立点与末点强调圆点'],
];
</script>

<template>
  <div>
    <h1>Sparkline 迷你趋势图</h1>
    <p class="lead">图表子包 <code>@xie-work/xie-ui/charts</code> 的迷你趋势图，默认高度仅 56px，无坐标轴、图例与浮层，适合塞进表格单元格、卡片角与列表行。支持面积渐变、平滑曲线与自定义线色，末点自动强调；点击派发 <code>x-select</code> 便于与外部联动。</p>

    <h2>引入</h2>
    <p>与其他图表共用子包入口，引入一次即注册全部图表标签。</p>
    <CodeBlock code="import '@xie-work/xie-ui';&#10;import '@xie-work/xie-ui/charts';" lang="javascript" />

    <h2>示例</h2>

    <Demo
      title="基础 / 面积 / 平滑"
      desc="同一组数据尺寸由外层容器或 style 控制；area 叠渐变、smooth 用单调三次曲线"
      :source='`
<x-sparkline id="sp-basic" style="width:180px"></x-sparkline>
<x-sparkline id="sp-area" area style="width:180px"></x-sparkline>
<x-sparkline id="sp-smooth" smooth style="width:180px"></x-sparkline>
<x-sparkline id="sp-both" area smooth style="width:180px"></x-sparkline>
`'
      :script='`
document.querySelector("#sp-basic").data = [12, 18, 15, 24, 20, 30, 26, 38];
document.querySelector("#sp-area").data = [20, 14, 26, 22, 34, 28, 40, 36, 48];
document.querySelector("#sp-smooth").data = [18, 16, 20, 17, 22, 24, 21, 28, 30, 34];
document.querySelector("#sp-both").data = [34, 36, 30, 32, 26, 28, 22, 24, 18, 16];
`'
      :setup="setupSparkRow"
    />

    <Demo
      title="自定义颜色 color"
      desc="color 可写语义角色（primary/success/warning/danger/info/secondary/default）、`--变量` 或任意 CSS 颜色"
      :source='`
<x-sparkline id="sp-c1" color="success" area style="width:180px"></x-sparkline>
<x-sparkline id="sp-c2" color="warning" area smooth style="width:180px"></x-sparkline>
<x-sparkline id="sp-c3" color="danger" area style="width:180px"></x-sparkline>
<x-sparkline id="sp-c4" color="info" area smooth style="width:180px"></x-sparkline>
`'
      :script='`
const up = [18, 16, 20, 17, 22, 24, 21, 28, 30, 34];
document.querySelector("#sp-c1").data = up;
document.querySelector("#sp-c2").data = [20, 14, 26, 22, 34, 28, 40, 36, 48];
document.querySelector("#sp-c3").data = [34, 36, 30, 32, 26, 28, 22, 24, 18, 16];
document.querySelector("#sp-c4").data = [12, 18, 15, 24, 20, 30, 26, 38];
`'
      :setup="setupSparkColors"
    />

    <Demo
      title="卡片内嵌与点击选择"
      desc="迷你图默认占满父宽；点击折线任意位置按横坐标吸附最近数据点并派发 x-select"
      :column="true"
      :source='`
<div class="demo-box" style="width:260px">
  <div style="font-size:12px;color:var(--xie-color-muted)">近 30 日活跃用户</div>
  <div style="font-size:22px;font-weight:700;font-variant-numeric:tabular-nums;margin:4px 0 6px">8,642</div>
  <x-sparkline id="sp-card" area smooth height="44"></x-sparkline>
  <div id="sp-card-log" style="font-size:12px;color:var(--xie-color-muted);margin-top:6px">点击折线查看 x-select</div>
</div>
`'
      :script='`
const chart = document.querySelector("#sp-card");
chart.data = [18, 22, 19, 26, 24, 31, 28, 35, 33, 40];
chart.addEventListener("x-select", (e) => {
  const { index, value } = e.detail;
  document.querySelector("#sp-card-log").textContent = \`x-select → 第 \${index + 1} 点：\${value}\`;
});
`'
      :setup="setupSparkCard"
    />

    <Demo
      title="流光与末点脉冲"
      desc="effects=&quot;flow&quot; 沿折线叠加流动高光；effects=&quot;flow pulse&quot; 额外在末点外圈脉冲（pulse 锚点为最后一个有效数据点）"
      :source='`
<x-sparkline id="sp-flow" effects="flow" area style="width:180px"></x-sparkline>
<x-sparkline id="sp-flow-smooth" effects="flow" smooth style="width:180px"></x-sparkline>
<x-sparkline id="sp-flow-pulse" effects="flow pulse" smooth style="width:180px"></x-sparkline>
<x-sparkline id="sp-pulse" effects="pulse" color="danger" style="width:180px"></x-sparkline>
`'
      :script='`
const up = [18, 16, 20, 17, 22, 24, 21, 28, 30, 34];
document.querySelector("#sp-flow").data = [20, 14, 26, 22, 34, 28, 40, 36, 48];
document.querySelector("#sp-flow-smooth").data = up;
document.querySelector("#sp-flow-pulse").data = up;
document.querySelector("#sp-pulse").data = [34, 36, 30, 32, 26, 28, 22, 24, 18, 16];
`'
      :setup="setupSparkEffects"
    />

    <h2>设计要点</h2>
    <p>迷你图复用图表公共基类与 SVG 几何，但不绘制坐标轴、网格、图例与浮层，空态也只留白不显示文案；默认高度由私有样式覆写为 <code>--_chart-default-height: 56px</code>。y 域取数据最小/最大并上下留 4px 绘制内边距，全部相等时自动撑开成居中水平线；x 均匀分布并左右各留 4px，单点自动居中。数据中的 <code>null</code> 会断线，孤立单点画小圆点；末点始终叠一个带背景描边的 2.5px 圆点强调最新值。线宽 1.75px、圆角线帽、面积渐变顶淡底透，整体与折线图同一视觉语言。点击按横坐标取最近下标派发 <code>x-select</code>（label 为 1 起始序号字符串，与 labels 缺省规则一致）。迷你图不提供 <code>values</code> 标注与 <code>cycle</code> 轮播（空间过小且无 tooltip），但预留了基类的 <code>animated / effects / cycle / cycleInterval</code> 属性与统一动效调度：<code>effects="flow"</code> 在折线上叠加白色高光短划，<code>effects="pulse"</code> 在最后一个有效数据点外圈脉冲，受 <code>animated</code>、<code>prefers-reduced-motion</code> 与离屏/页面隐藏暂停规则约束。暴露 <code>part="base/plot/svg/empty/line/area/dot"</code>，线色覆写 <code>--_chart-1</code> 或直接用 <code>color</code> 属性，高度覆写 <code>--_chart-height</code>。</p>

    <h2>API</h2>
    <ApiTable title="属性 Attributes / Properties" :columns="['属性', '说明', '类型', '默认值']" :rows="SPARK_PROPS_ROWS" />
    <ApiTable title="事件 Events" :columns="['事件', '说明']" :rows="SPARK_EVENTS_ROWS" />
    <ApiTable title="样式部件 Parts" :columns="['part', '所属', '说明']" :rows="SPARK_PARTS_ROWS" />
  </div>
</template>
