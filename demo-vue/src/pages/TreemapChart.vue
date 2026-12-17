<script setup lang="ts">
// Treemap Chart 矩形树图：基础分组 / 常驻标注 / 自定义颜色与格式化 / 点击选择 / 氛围效果与轮播。
// 数据走 property：data 为树形结构 [{ name, value?, color?, children? }]。
import Demo from '../components/Demo.vue';
import CodeBlock from '../components/CodeBlock.vue';
import ApiTable from '../components/ApiTable.vue';

type TreemapNode = { name: string; value?: number; color?: string; children?: TreemapNode[] };
type TreemapEl = HTMLElement & {
  data?: TreemapNode[];
  formatter?: (value: number, ctx: { index: number; label: string; percent?: number }) => string;
};

const TM_BASIC: TreemapNode[] = [
  {
    name: '电子产品',
    children: [
      { name: '手机', value: 420 },
      { name: '笔记本', value: 310 },
      { name: '平板', value: 180 },
      { name: '配件', value: 90 },
    ],
  },
  {
    name: '家居生活',
    children: [
      { name: '家具', value: 260 },
      { name: '厨具', value: 150 },
      { name: '家纺', value: 110 },
    ],
  },
  {
    name: '服饰鞋包',
    children: [
      { name: '女装', value: 220 },
      { name: '男装', value: 160 },
      { name: '鞋履', value: 130 },
    ],
  },
  {
    name: '食品生鲜',
    children: [
      { name: '零食', value: 120 },
      { name: '生鲜', value: 95 },
      { name: '饮料', value: 80 },
    ],
  },
];

const TM_TOP3: TreemapNode[] = [
  {
    name: '电子产品',
    children: [
      { name: '手机', value: 420 },
      { name: '笔记本', value: 310 },
      { name: '平板', value: 180 },
    ],
  },
  {
    name: '家居生活',
    children: [
      { name: '家具', value: 260 },
      { name: '厨具', value: 150 },
      { name: '家纺', value: 110 },
    ],
  },
  {
    name: '服饰鞋包',
    children: [
      { name: '女装', value: 220 },
      { name: '男装', value: 160 },
      { name: '鞋履', value: 130 },
    ],
  },
  {
    name: '食品生鲜',
    children: [
      { name: '零食', value: 120 },
      { name: '生鲜', value: 95 },
      { name: '饮料', value: 80 },
    ],
  },
];

const TM_VALUES: TreemapNode[] = TM_BASIC.slice(0, 2);

const TM_COLOR: TreemapNode[] = TM_TOP3.map((n, i) => ({
  ...n,
  color: ['primary', 'success', 'warning', 'info'][i],
}));

const TM_CLICK: TreemapNode[] = [
  {
    name: '电子产品',
    children: [
      { name: '手机', value: 420 },
      { name: '笔记本', value: 310 },
    ],
  },
  {
    name: '家居生活',
    children: [
      { name: '家具', value: 260 },
      { name: '厨具', value: 150 },
    ],
  },
  {
    name: '食品生鲜',
    children: [
      { name: '零食', value: 120 },
      { name: '生鲜', value: 95 },
    ],
  },
];

const TM_EFFECTS: TreemapNode[] = TM_TOP3.slice(0, 3);

const setupTreemapBasic = (root: HTMLElement) => {
  const el = root.querySelector('#tm-basic') as TreemapEl | null;
  if (!el) return;
  el.data = TM_BASIC;
};

const setupTreemapValues = (root: HTMLElement) => {
  const el = root.querySelector('#tm-values') as TreemapEl | null;
  if (!el) return;
  el.data = TM_VALUES;
};

const setupTreemapColor = (root: HTMLElement) => {
  const el = root.querySelector('#tm-color') as TreemapEl | null;
  if (!el) return;
  el.data = TM_COLOR;
  el.formatter = (value, ctx) => `${value} 万 · ${ctx.percent ?? 0}%`;
};

const setupTreemapClick = (root: HTMLElement) => {
  const el = root.querySelector('#tm-click') as TreemapEl | null;
  const log = root.querySelector('#tm-log');
  if (!el) return;
  el.data = TM_CLICK;
  el.addEventListener('x-select', (e) => {
    const d = (e as CustomEvent).detail as {
      label: string;
      value: number;
      percent?: number;
      item?: { path?: string[] };
    };
    const pathText = (d.item?.path ?? [d.label]).join(' / ');
    if (log) log.textContent = `x-select → ${pathText}：${d.value}（占比 ${d.percent ?? 0}%）`;
  });
};

const setupTreemapEffects = (root: HTMLElement) => {
  const el = root.querySelector('#tm-effects') as TreemapEl | null;
  if (!el) return;
  el.data = TM_EFFECTS;
};

const TREEMAP_PROPS_ROWS = [
  ['height', '图表高度（写局部变量，纯数字按 px）', 'string', "'240px'"],
  ['label', '无障碍名；缺省按图表类型生成摘要', 'string', "''"],
  ['legend', '显示顶层节点图例（默认不显示；写 legend 属性或设 legend=true 才显示）（反射）', 'boolean', 'false'],
  ['values', '常驻显示每个叶子的数值与占比；按格子尺寸与文本宽度自动省略（反射）', 'boolean', 'false'],
  ['data', '树形数据 `[{ name, value?, color?, children? }]`：有有效 children 的节点视为分组（值 = 子节点之和），叶子须 `value > 0`；name 为空或无效节点自动剔除（property）', 'TreemapNode[]', '[]'],
  ['formatter', '数值格式化函数 `(value, ctx) => string`，ctx 含 `index`、`label` 与 `percent`；设置后常驻数值标注的整段文本由 formatter 决定，tooltip 数值同步生效（property）', '(value, ctx) => string', 'undefined'],
  ['animated', '动效总开关：关闭后入场 / 氛围 / 轮播全部停用（反射）', 'boolean', 'true'],
  ['effects', '氛围效果名单，空格分隔：内置 `flow`（叶子柔和微光扫描）/ `pulse`（最大叶子轻描边脉冲），可注册扩展（反射）', 'string', "''"],
  ['cycle', '按叶子顺序轮播高亮并切换锚定提示；指针悬停暂停（反射）', 'boolean', 'false'],
  ['cycleInterval', '轮播间隔毫秒，范围 400–60000（反射）', 'string', "'2400'"],
];
const TREEMAP_EVENTS_ROWS = [
  ['x-select', '点击叶子时派发（冒泡且 composed）；detail 含 `{ index, label, value, percent, item }`，item 含 `name / value / path（顶层到叶子的名称数组）/ color`'],
];
const TREEMAP_PARTS_ROWS = [
  ['base', 'x-treemap-chart', '根容器'],
  ['legend', 'x-treemap-chart', '顶层节点图例条'],
  ['plot', 'x-treemap-chart', '绘图区（ResizeObserver 观测对象）'],
  ['svg', 'x-treemap-chart', 'SVG 画布'],
  ['empty', 'x-treemap-chart', '空态层'],
  ['tooltip', 'x-treemap-chart', '浮层提示'],
  ['leaf', 'x-treemap-chart', '叶子矩形（.chart-leaf.treemap-leaf）'],
  ['value-label', 'x-treemap-chart', '叶子名称与数值标注（.data-label.treemap-name / .treemap-value）'],
];
</script>

<template>
  <div>
    <h1>Treemap Chart 矩形树图</h1>
    <p class="lead">图表子包 <code>@xie-work/xie-ui/charts</code> 的矩形树图。按 <code>squarified</code> 算法把权重折算为面积成比例的嵌套矩形：分组节点绘制低透明度容器底色与标题，叶子按调色板 / 显式颜色填充并自动裁切标注名称与数值占比。指针悬停淡出其余叶子并描边当前叶子，浮层展示层级路径、数值与占比；点击派发 <code>x-select</code>。</p>

    <h2>引入</h2>
    <p>与其他图表共用子包入口，引入一次即注册全部图表标签。</p>
    <CodeBlock code="import '@xie-work/xie-ui';&#10;import '@xie-work/xie-ui/charts';" lang="javascript" />

    <h2>示例</h2>

    <Demo
      title="基础分组树图"
      desc="顶层节点为分组（自动累加子节点 value），子节点在组内递归 squarify 切分；顶层节点按序取调色板，子节点缺省沿用父色；写 legend 显示顶层节点图例"
      :source='`
<x-treemap-chart id="tm-basic" legend height="320"></x-treemap-chart>
`'
      :script='`
const chart = document.querySelector("#tm-basic");
chart.data = [
  {
    name: "电子产品",
    children: [
      { name: "手机", value: 420 },
      { name: "笔记本", value: 310 },
      { name: "平板", value: 180 },
      { name: "配件", value: 90 }
    ]
  },
  {
    name: "家居生活",
    children: [
      { name: "家具", value: 260 },
      { name: "厨具", value: 150 },
      { name: "家纺", value: 110 }
    ]
  },
  {
    name: "服饰鞋包",
    children: [
      { name: "女装", value: 220 },
      { name: "男装", value: 160 },
      { name: "鞋履", value: 130 }
    ]
  },
  {
    name: "食品生鲜",
    children: [
      { name: "零食", value: 120 },
      { name: "生鲜", value: 95 },
      { name: "饮料", value: 80 }
    ]
  }
];
`'
      :setup="setupTreemapBasic"
    />

    <Demo
      title="常驻标注 values"
      desc="叶子面积足够时自动显示名称（12px 半粗）与数值占比（10px）；文本按格子宽度以 … 裁切，过小格子自动跳过"
      :source='`
<x-treemap-chart id="tm-values" values height="320"></x-treemap-chart>
`'
      :script='`
const chart = document.querySelector("#tm-values");
chart.data = [
  {
    name: "电子产品",
    children: [
      { name: "手机", value: 420 },
      { name: "笔记本", value: 310 },
      { name: "平板", value: 180 },
      { name: "配件", value: 90 }
    ]
  },
  {
    name: "家居生活",
    children: [
      { name: "家具", value: 260 },
      { name: "厨具", value: 150 },
      { name: "家纺", value: 110 }
    ]
  }
];
`'
      :setup="setupTreemapValues"
    />

    <Demo
      title="自定义颜色与格式化"
      desc="顶层节点 color 支持语义角色 / `--变量` / 任意 CSS 颜色；formatter 的 ctx 含 percent，设置后整段常驻数值文本由 formatter 决定，tooltip 数值同步格式化"
      :source='`
<x-treemap-chart id="tm-color" values height="300"></x-treemap-chart>
`'
      :script='`
const chart = document.querySelector("#tm-color");
chart.data = [
  { name: "电子产品", color: "primary", children: [{ name: "手机", value: 420 }, { name: "笔记本", value: 310 }, { name: "平板", value: 180 }] },
  { name: "家居生活", color: "success", children: [{ name: "家具", value: 260 }, { name: "厨具", value: 150 }, { name: "家纺", value: 110 }] },
  { name: "服饰鞋包", color: "warning", children: [{ name: "女装", value: 220 }, { name: "男装", value: 160 }, { name: "鞋履", value: 130 }] },
  { name: "食品生鲜", color: "info", children: [{ name: "零食", value: 120 }, { name: "生鲜", value: 95 }, { name: "饮料", value: 80 }] }
];
chart.formatter = (value, ctx) => value + " 万 · " + ctx.percent + "%";
`'
      :setup="setupTreemapColor"
    />

    <Demo
      title="点击选择 x-select"
      desc="点击叶子派发可冒泡事件；detail.item.path 为顶层到叶子的名称路径，detail.percent 为占整棵树总和的百分比"
      :column="true"
      :source='`
<x-treemap-chart id="tm-click" height="300"></x-treemap-chart>
<div id="tm-log" class="demo-status">点击叶子查看 x-select 事件</div>
`'
      :script='`
const chart = document.querySelector("#tm-click");
chart.data = [
  { name: "电子产品", children: [{ name: "手机", value: 420 }, { name: "笔记本", value: 310 }] },
  { name: "家居生活", children: [{ name: "家具", value: 260 }, { name: "厨具", value: 150 }] },
  { name: "食品生鲜", children: [{ name: "零食", value: 120 }, { name: "生鲜", value: 95 }] }
];
chart.addEventListener("x-select", (e) => {
  const { label, value, percent, item } = e.detail;
  const path = (item.path || [label]).join(" / ");
  document.querySelector("#tm-log").textContent = \`x-select → \${path}：\${value}（占比 \${percent}%）\`;
});
`'
      :setup="setupTreemapClick"
    />

    <Demo
      title="扫描脉冲与叶子轮播"
      desc="effects=&quot;flow pulse&quot; 叶子按序错峰柔光扫描 + 最大叶子轻描边脉冲；cycle 按叶子顺序轮播高亮（其余叶子淡出至 30%）并锚定提示，悬停暂停、离屏或页面隐藏自动停"
      :source='`
<x-treemap-chart id="tm-effects" effects="flow pulse" cycle cycle-interval="1600" height="320"></x-treemap-chart>
`'
      :script='`
const chart = document.querySelector("#tm-effects");
chart.data = [
  { name: "电子产品", children: [{ name: "手机", value: 420 }, { name: "笔记本", value: 310 }, { name: "平板", value: 180 }] },
  { name: "家居生活", children: [{ name: "家具", value: 260 }, { name: "厨具", value: 150 }, { name: "家纺", value: 110 }] },
  { name: "服饰鞋包", children: [{ name: "女装", value: 220 }, { name: "男装", value: 160 }, { name: "鞋履", value: 130 }] }
];
`'
      :setup="setupTreemapEffects"
    />

    <h2>设计要点</h2>
    <p><strong>数据归一化与布局</strong>：setter 递归过滤无效节点（name 为空或 value ≤ 0 的叶子被剔除），有有效 children 的节点视为分组并累加得到权重；空树或无有效叶子进入空态。绘制区四周留 4px 后调用 <code>squarify(values, x, y, w, h)</code>——按权重降序贪心成行、以最差宽高比决定换行，输出与输入下标一一对应的矩形（非正 / 非有限权重得到零尺寸）。分组节点绘制 <code>fillOpacity 0.09</code> 的圆角容器底色，当宽 ≥ 40px 且高 ≥ 32px 时预留 17px 标题行并裁切显示组名，内边距取 <code>min(4px, min(w, h) × 6%)</code>，其余区域继续递归切分子节点。</p>
    <p><strong>颜色与标注</strong>：顶层节点用 <code>resolveColor(color, topIndex)</code> 取色，子节点显式配置 color 时按语义角色解析，否则沿用父色。叶子矩形四周各内缩 0.5px 形成 1px 视觉缝隙，圆角 <code>min(4px, w/4, h/4)</code>，填充透明度 0.9；占比按占整棵树总和计算并保留两位小数。开启 <code>values</code> 后，格子宽 ≥ 34px 且高 ≥ 18px 时标注名称（12px 半粗），宽 ≥ 44px 且高 ≥ 30px 时第二行标注数值与占比（10px）；文本均按格子宽度用 <code>estimateTextWidth</code> 预估并加 … 裁切，统一由 <code>createDataLabel</code> 输出 <code>.data-label</code>。</p>
    <p><strong>交互与动效</strong>：命中检测把指针换算到 SVG 坐标后按叶子矩形包含关系判定；悬停 / 轮播时在 <code>.hover-layer</code> 中绘制当前叶子的 2px 前景色描边，其余 <code>.treemap-leaf</code> 加 <code>.dim</code> 淡出至 30%，浮层标题为「顶层 / … / 叶子」完整路径。<code>flow</code> 把每个 <code>rect.treemap-leaf</code> 克隆为白色 <code>.flow-leaf</code> 按序错峰轻微提亮（峰值不透明度 0.09，避免大片叶面闪烁），<code>pulse</code> 以最大叶子的矩形为锚点生成 <code>.pulse-ring.pulse-square</code> 轻描边呼吸（仅 1.025 倍微扩）。暴露 <code>part="base/legend/plot/svg/empty/tooltip/leaf/value-label"</code>，可直接覆写 <code>.treemap-leaf</code>、<code>.flow-leaf</code>、<code>.treemap-hover</code> 等定制外观。</p>

    <h2>API</h2>
    <ApiTable title="属性 Attributes / Properties" :columns="['属性', '说明', '类型', '默认值']" :rows="TREEMAP_PROPS_ROWS" />
    <ApiTable title="事件 Events" :columns="['事件', '说明']" :rows="TREEMAP_EVENTS_ROWS" />
    <ApiTable title="样式部件 Parts" :columns="['part', '所属', '说明']" :rows="TREEMAP_PARTS_ROWS" />
  </div>
</template>
