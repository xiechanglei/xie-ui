<script setup lang="ts">
// Table 数据表格：数据驱动（x-table-column 声明列 + data 喂行）。本地/远程双模式、分页 wiring、排序、行选择、三态、外观旋钮一站式。
// 表格是 Web Component（非 Vue 组件），数据经 x-table 实例的 .data / .load() 命令式喂入，交互由 setup(root) 绑定。
import { defineComponent, h, onMounted, onUnmounted, ref } from 'vue';
import Demo from '../components/Demo.vue';
import CodeBlock from '../components/CodeBlock.vue';
import ApiTable from '../components/ApiTable.vue';
import { XTable, XTableColumn } from '@xie-work/xie-ui/vue';

/* ---------- 基础（本地数据） ---------- */
const BASIC_SOURCE = `<x-table id="tb-basic">
  <x-table-column field="name" title="姓名" width="120"></x-table-column>
  <x-table-column field="role" title="角色"></x-table-column>
  <x-table-column field="dept" title="部门" align="right" width="120"></x-table-column>
</x-table>`;
const setupBasic = (root: HTMLElement) => {
  const t = root.querySelector('#tb-basic') as any;
  if (!t) return;
  t.data = [
    { name: '张薇', role: '前端工程师', dept: '研发部' },
    { name: '李航', role: '产品经理', dept: '产品部' },
    { name: '王琪', role: 'UI 设计师', dept: '设计部' },
    { name: '赵敏', role: '后端工程师', dept: '研发部' },
  ];
};

/* ---------- 分页 wiring + 排序 ---------- */
const PAGESORT_SOURCE = `<x-table id="tb-page" page-size="8">
  <x-table-column field="id" title="编号" width="80" sortable></x-table-column>
  <x-table-column field="name" title="商品" sortable></x-table-column>
  <x-table-column field="qty" title="库存" align="right" width="100" sortable></x-table-column>
  <x-pagination slot="pagination" page-size-options="8,16,32"></x-pagination>
</x-table>`;
const setupPageSort = (root: HTMLElement) => {
  const t = root.querySelector('#tb-page') as any;
  if (!t) return;
  t.data = Array.from({ length: 40 }, (_, i) => ({ id: i + 1, name: '商品 ' + (i + 1), qty: ((i * 37) % 200) + 1 }));
};

/* ---------- 行选择 ---------- */
const SELECTION_SOURCE = `<x-table id="tb-sel" selection="multiple" row-key="id" page-size="5">
  <x-table-column field="id" title="编号" width="80"></x-table-column>
  <x-table-column field="name" title="姓名"></x-table-column>
  <x-table-column field="city" title="城市"></x-table-column>
  <x-pagination slot="pagination"></x-pagination>
</x-table>
<p id="tb-sel-status" style="font-size: 13px; color: var(--xie-color-muted); margin-top: 8px">已选 0 项</p>`;
const setupSelection = (root: HTMLElement) => {
  const t = root.querySelector('#tb-sel') as any;
  const status = root.querySelector('#tb-sel-status');
  if (!t || !status) return;
  t.data = Array.from({ length: 12 }, (_, i) => ({ id: i + 1, name: '用户' + (i + 1), city: ['北京', '上海', '广州', '深圳'][i % 4] }));
  t.addEventListener('x-selection-change', (e: CustomEvent) => {
    const keys = e.detail.keys as string[];
    status.textContent = keys.length ? `已选 ${keys.length} 项：编号 ${keys.join('、')}（翻页后仍保持）` : '已选 0 项';
  });
};

/* ---------- 远程加载 load() ---------- */
const REMOTE_SOURCE = `<x-table id="tb-remote" page-size="6">
  <x-table-column field="id" title="ID" width="70"></x-table-column>
  <x-table-column field="title" title="工单标题"></x-table-column>
  <x-table-column field="status" title="状态" align="right" width="90"></x-table-column>
  <x-pagination slot="pagination" page-size-options="6,12,24"></x-pagination>
</x-table>`;
const setupRemote = (root: HTMLElement) => {
  const t = root.querySelector('#tb-remote') as any;
  if (!t) return;
  // 假数据源：按 params.page/pageSize 返回当页 + 服务端 total；翻页/排序由表格自动带上参数重取
  const fakeLoad = (params: any) =>
    new Promise((resolve) =>
      setTimeout(() => {
        const total = 57;
        const start = (params.page - 1) * params.pageSize;
        const rows = Array.from({ length: Math.max(0, Math.min(params.pageSize, total - start)) }, (_, i) => ({
          id: start + i + 1,
          title: '工单 #' + (start + i + 1) + '（' + (params.sortBy ? '按' + params.sortBy + ' ' + params.sortDir : '默认序') + '）',
          status: ['待处理', '处理中', '已解决'][(start + i) % 3],
        }));
        resolve({ rows, total });
      }, 300),
    );
  t.load(fakeLoad);
};

/* ---------- 三态：载入 / 失败 / 空 ---------- */
const TRISTATE_SOURCE = `<div style="display: flex; gap: 8px; margin-bottom: 12px; flex-wrap: wrap">
  <x-button id="ts-load" variant="soft">载入（慢）</x-button>
  <x-button id="ts-fail" variant="soft" color="danger">载入失败</x-button>
  <x-button id="ts-ok" variant="soft" color="success">载入成功</x-button>
  <x-button id="ts-clear" variant="ghost">清空</x-button>
</div>
<x-table id="tb-tri" page-size="5">
  <x-table-column field="id" title="编号" width="80"></x-table-column>
  <x-table-column field="name" title="名称"></x-table-column>
</x-table>`;
const setupTristate = (root: HTMLElement) => {
  const t = root.querySelector('#tb-tri') as any;
  if (!t) return;
  const bind = (id: string, fn: () => void) => (root.querySelector('#' + id) as HTMLElement)?.addEventListener('click', fn);
  bind('ts-load', () => t.load(() => new Promise((r) => setTimeout(() => r({ rows: [{ id: 1, name: '数据 A' }, { id: 2, name: '数据 B' }], total: 2 }), 1200))));
  bind('ts-fail', () => t.load(() => Promise.reject(new Error('mock'))));
  bind('ts-ok', () => t.load(() => ({ rows: Array.from({ length: 7 }, (_, i) => ({ id: i + 1, name: '条目 ' + (i + 1) })), total: 7 })));
  bind('ts-clear', () => (t.data = []));
};

/* ---------- 富单元格（template 通道） ---------- */
const CELL_SOURCE = `<x-table id="tb-cell" selection="multiple" row-key="name">
  <x-table-column field="name" title="任务">
    <template><b>{{value}}</b> <span style="color: var(--xie-color-muted); font-size: 12px">（{{row.dept}}）</span></template>
  </x-table-column>
  <x-table-column field="status" title="状态" width="110">
    <template><x-tag size="sm" color="{{row.tagColor}}">{{value}}</x-tag></template>
  </x-table-column>
  <x-table-column field="seq" title="序" width="70" align="center">
    <template>#{{index}}</template>
  </x-table-column>
  <x-table-column title="操作" width="100" align="right">
    <template><x-button size="sm" variant="ghost" color="danger" data-act="del">删除</x-button></template>
  </x-table-column>
</x-table>
<p id="cell-log" style="font-size: 13px; color: var(--xie-color-muted); margin-top: 8px">点「删除」只触发按钮本身，不会切换所在行的选中（格内交互件豁免）</p>`;
const setupCell = (root: HTMLElement) => {
  const t = root.querySelector('#tb-cell') as any;
  const log = root.querySelector('#cell-log');
  if (!t || !log) return;
  t.data = [
    { name: '发布流水线迁移', dept: '平台组', status: '进行中', tagColor: 'info' },
    { name: '详情页设计走查', dept: '体验设计', status: '待评审', tagColor: 'warning' },
    { name: '分页越界修复', dept: '平台组', status: '已解决', tagColor: 'success' },
    { name: '数据看板原型', dept: '数据智能', status: '未开始', tagColor: 'default' },
  ];
  // shadow 内的事件冒泡到宿主时 target 被 retarget，用 composedPath 反查格内按钮
  t.addEventListener('click', (e: Event) => {
    const btn = e.composedPath().find((n) => n instanceof Element && n.matches?.('x-button[data-act="del"]'));
    if (!btn) return;
    const tr = e.composedPath().find((n) => n instanceof HTMLElement && n.tagName === 'TR') as HTMLElement | undefined;
    log.textContent = `已点第 ${Number(tr?.dataset.ri ?? -1) + 1} 行的「删除」（行选中态未变）`;
  });
};

/* ---------- 富单元格（cell 工厂） ---------- */
const RENDER_SOURCE = `<x-table id="tb-render" page-size="3">
  <x-table-column field="host" title="服务器"></x-table-column>
  <x-table-column field="cpu" title="CPU 负载" width="180"></x-table-column>
  <x-table-column field="state" title="状态" width="100"></x-table-column>
  <x-table-column title="操作" width="90" align="right"></x-table-column>
  <x-pagination slot="pagination"></x-pagination>
</x-table>
<p id="render-log" style="font-size: 13px; color: var(--xie-color-muted); margin-top: 8px">现存 cell 格：0</p>`;
const setupRender = (root: HTMLElement) => {
  const t = root.querySelector('#tb-render') as any;
  const log = root.querySelector('#render-log');
  if (!t || !log) return;
  let live = 0;
  const cols = t.querySelectorAll('x-table-column');
  // CPU 列：cell 工厂拼迷你进度条，颜色按负载切档（纯 DOM，原生场景也能用，但优势在「有逻辑」）
  cols[1].cell = (v: unknown) => {
    const n = Number(v) || 0;
    const wrap = document.createElement('span');
    wrap.style.cssText = 'display:inline-flex;align-items:center;gap:8px;width:100%';
    const track = document.createElement('span');
    track.style.cssText = 'flex:1;height:6px;border-radius:3px;background:var(--xie-color-surface);overflow:hidden;display:inline-block';
    const bar = document.createElement('span');
    bar.style.cssText = `display:block;height:100%;width:${n}%;background:var(--xie-color-${n > 80 ? 'danger' : n > 50 ? 'warning' : 'success'})`;
    track.appendChild(bar);
    const num = document.createElement('span');
    num.textContent = n + '%';
    num.style.cssText = 'font-size:12px;color:var(--xie-color-muted);min-width:36px;text-align:right';
    wrap.append(track, num);
    live++;
    log.textContent = `现存 cell 格：${live}（翻页/换数据时旧格先 cleanup 归零、再重新生成）`;
    return wrap;
  };
  // cleanup 与 cell 成对：重建丢弃旧 CPU 格前回收计数（框架场景这里换成 root.unmount()）
  cols[1].cleanup = () => {
    live = Math.max(0, live - 1);
  };
  // 状态列：按值动态选组件配色（template 静态插值做不到的那类逻辑）
  cols[2].cell = (v: unknown) => {
    const tag = document.createElement('x-tag');
    tag.size = 'sm';
    tag.color = v === '在线' ? 'success' : v === '告警' ? 'danger' : 'default';
    tag.textContent = String(v ?? '');
    return tag;
  };
  // 操作列：cell 工厂直接闭包绑监听（不需 composedPath 反查、不需宿主监听里判源）
  cols[3].cell = (_v: unknown, row: Record<string, unknown>) => {
    const btn = document.createElement('x-button');
    btn.size = 'sm';
    btn.variant = 'soft';
    btn.textContent = '重启';
    btn.addEventListener('click', () => (log.textContent = `已下发重启指令：${String((row as { host: string }).host)}（行选择未开启，点按钮不干扰翻页）`));
    return btn;
  };
  t.data = [
    { host: 'web-01', cpu: 32, state: '在线' },
    { host: 'web-02', cpu: 68, state: '在线' },
    { host: 'db-01', cpu: 91, state: '告警' },
    { host: 'cache-01', cpu: 12, state: '在线' },
    { host: 'mq-01', cpu: 55, state: '维护' },
    { host: 'web-03', cpu: 77, state: '在线' },
  ];
};

/* ---------- Vue 包装组件（XTable / XTableColumn + #cell 作用域插槽） ---------- */
// 单元格里放的就是普通 Vue 组件：响应式倒计时 + interval；挂载/卸载由包装层随表格重建自动触发
const vueAlive = ref(0);
const vueMounted = ref(0);
const vueUnmounted = ref(0);
const RetryCell = defineComponent({
  props: { host: { type: String, required: true } },
  setup(props) {
    const secs = ref(3);
    const timer = window.setInterval(() => {
      if (secs.value > 0) {
        secs.value -= 1;
        if (secs.value === 0) clearInterval(timer);
      }
    }, 1000);
    onMounted(() => {
      vueMounted.value += 1;
      vueAlive.value += 1;
    });
    onUnmounted(() => {
      clearInterval(timer);
      vueUnmounted.value += 1;
      vueAlive.value -= 1;
    });
    return () =>
      h(
        'x-button',
        { size: 'sm', variant: 'soft', color: secs.value > 0 ? 'warning' : 'success', disabled: secs.value > 0 },
        secs.value > 0 ? `冷却 ${secs.value}s` : `重启 ${props.host}`,
      );
  },
});

const vueRows = ref([
  { host: 'web-01', job: '夜间索引重建' },
  { host: 'web-02', job: '缓存预热' },
  { host: 'db-01', job: '慢查询巡检' },
  { host: 'cache-01', job: '碎片整理' },
  { host: 'mq-01', job: '死信回放' },
  { host: 'web-03', job: '证书轮换' },
]);
// 换一批：替换数据数组即触发表格重建（旧岛先卸、新岛再挂）
const rotateVueRows = () => {
  const rows = vueRows.value;
  vueRows.value = [...rows.slice(1), rows[0]];
};
const VUE_WRAPPER_SOURCE = `<script setup>
import { XTable, XTableColumn } from '@xie-work/xie-ui/vue';
import RetryCell from './RetryCell.vue'; // 你自己的任意 Vue 组件

const rows = ref([{ host: 'web-01', job: '夜间索引重建' } /* ... */]);
<\/script>

<template>
  <XTable :data="rows" :page-size="3">
    <XTableColumn field="host" title="服务器" />
    <XTableColumn field="job" title="任务" />
    <XTableColumn title="操作" width="160">
      <template #cell="{ value, row, index }">
        <RetryCell :host="row.host" />
      </template>
    </XTableColumn>
    <x-pagination slot="pagination" />
  </XTable>
</template>`;

/* ---------- 外观旋钮 ---------- */
const APPEAR_SOURCE = `<div style="display: flex; flex-direction: column; gap: 22px">
  <div>
    <div id="cap1" style="font-size: 12px; color: var(--xie-color-muted); margin-bottom: 6px">缺省观感：外框 + 内边距 + 行间虚线，表头大字加粗，悬停行浅底</div>
    <x-table class="tb-ap">
      <x-table-column field="a" title="项目"></x-table-column>
      <x-table-column field="b" title="数值" align="right" width="90"></x-table-column>
    </x-table>
  </div>
  <div>
    <div style="font-size: 12px; color: var(--xie-color-muted); margin-bottom: 6px">density=compact 紧凑</div>
    <x-table class="tb-ap" density="compact" bordered>
      <x-table-column field="a" title="项目"></x-table-column>
      <x-table-column field="b" title="数值" align="right" width="90"></x-table-column>
    </x-table>
  </div>
  <div>
    <div style="font-size: 12px; color: var(--xie-color-muted); margin-bottom: 6px">sticky 固定表头（宿主限高可滚，向下滚看表头吸附）</div>
    <x-table class="tb-ap tb-sticky" sticky bordered>
      <x-table-column field="a" title="项目"></x-table-column>
      <x-table-column field="b" title="数值" align="right" width="90"></x-table-column>
    </x-table>
  </div>
</div>`;
const setupAppear = (root: HTMLElement) => {
  const tables = root.querySelectorAll('.tb-ap');
  const mk = (n: number) => Array.from({ length: n }, (_, i) => ({ a: '指标 ' + (i + 1), b: (i + 1) * 12 }));
  tables.forEach((el, idx) => {
    (el as any).data = mk(idx === 2 ? 12 : 4); // 第三个（sticky）给足行以体现滚动
  });
  const sticky = root.querySelector('.tb-sticky') as HTMLElement;
  if (sticky) sticky.style.height = '180px';
};

// API
const T_PROPS_ROWS = [
  ['data', '行数组（property，不走 attribute；本地模式为全量、内部按页切）', 'XTableRow[]', '[]'],
  ['page', '当前页（反射，1 起，读取时按 total/pageSize 夹紧）', 'number', '1'],
  ['page-size', '每页条数（反射）', 'number', '10'],
  ['total', '总条数（反射）：本地自动 = data.length；远程由 load 回填', 'number', '0'],
  ['sort-by / sort-dir', '排序列 field 与方向（反射，空值=未排序）', 'string', "''"],
  ['loading', '加载中（反射）：load 期间置真、叠 spinner 浮层', 'boolean', 'false'],
  ['error', '错误态（反射）：load 失败置真、下次取数自动清', 'boolean', 'false'],
  ['selection', '选择模式（反射）', "'none' | 'single' | 'multiple'", "'none'"],
  ['row-key', '行唯一键字段（反射，支持点路径）：给定则选中跨页/跨刷新按值身份保持', 'string', "''"],
  ['bordered / sticky', '外观开关（反射布尔）：行间实线（缺省仅外框+行间虚线）/ 固定表头（需宿主限高）', 'boolean', 'false'],
  ['density', '行高密度（反射）', "'default' | 'compact' | 'loose'", "'default'"],
];
const T_METHODS_ROWS = [
  ['load(source?, params?)', 'source 为 url 或 (params)=>Promise|行 的函数；带 source 重置到第 1 页，返回 Promise'],
  ['reload()', '按当前 page/排序用上次 source 重取（不重置页码）'],
  ['setRows(rows)', '等价 data = rows，链式'],
  ['clearSelection() / selectRows(rows)', '程序化清空 / 设置选中（均不派发）'],
  ['selectedRows / selectedKeys', '只读：当前选中行 / 选中键（keys 仅在设了 row-key 时有值）'],
];
const T_EVENTS_ROWS = [
  ['x-load', '取数发起前（cancelable）：detail:{ params, source }；preventDefault() 中止本次取数'],
  ['x-loaded', '取数成功：detail:{ rows, total, page }'],
  ['x-load-error', '取数失败：detail:{ error, params }（loading 复位、旧数据保留、error 置真）'],
  ['x-page-change', '翻页前（cancelable）：detail:{ page, pageSize }；由分页 wiring 触发，被取消则页码 snap 回'],
  ['x-page-size-change', '改每页条数前（cancelable）：detail:{ pageSize, previousPageSize, page }；分页开了 page-size-options 时由表翻译上报（同名内层事件不外泄），被取消则不改档；远程模式自动带新 pageSize 重取'],
  ['x-sort', '排序变更前（cancelable）：detail:{ sortBy, sortDir }'],
  ['x-selection-change', '选中变更前（cancelable）：detail:{ row, selected, rows, keys }；被取消则回退'],
];
const T_SLOTS_ROWS = [
  ['pagination', '投 <x-pagination>（可带 page-size-options），表格自动双向接线（下发 total/pageSize/page、接住翻页与换档驱动本地重切或远程 reload）'],
  ['loading', '自定义加载面板；缺省叠一层 x-spinner 浮层于当前数据之上'],
  ['empty', '自定义空态面板；缺省「暂无数据」'],
  ['error', '自定义错误面板；缺省「加载失败」'],
  ['default', '放置若干 <x-table-column>（不可见配置件），声明列'],
];
const T_COL_ROWS = [
  ['field', '绑定数据键；支持点路径 a.b.c 读嵌套', 'string', "''"],
  ['title', '表头文本', 'string', "''"],
  ['width', '列宽：CSS 长度或纯数字（按 px 补）；空=自适应', 'string', "''"],
  ['align', '水平对齐（反射）', "'left' | 'center' | 'right'", "'left'"],
  ['sortable', '本列可排序（反射）：表头交互 + 参与排序', 'boolean', 'false'],
  ['visible', '本列是否参与渲染（反射）', 'boolean', 'true'],
  ['formatter', '单元格文本格式化 (value,row,index)=>string（仅 property）', 'function', '—'],
  ['template（子元素）', '富单元格：列内放原生 <template>，每行克隆作整格，支持 {{value}} / {{index}} / {{row.a.b}} 插值（文本+属性），让位于 cell、优先于 formatter；格内交互件点击不触发行选中', '—', '—'],
  ['cell', '富单元格工厂（仅 property，叫 cell 不叫 render 是为避开基类模板方法）：(value,row,index) => Node｜string｜null；Node 直接进格、字符串走 textContent、null/undefined 落回 template/formatter；动态逻辑与框架组件岛入口，须纯工厂（重建会重复调用）', 'function', '—'],
  ['cleanup', 'cell 格回收钩子（仅 property）：重建丢弃旧 cell Node 格前、及宿主被移出文档时调用；框架场景在此 unmount 组件岛防泄漏；template/文本格不调', 'function', '—'],
];
</script>

<template>
  <div>
    <h1>Table 数据表格</h1>
    <p class="lead">数据驱动的表格：用若干 <code>&lt;x-table-column&gt;</code> 声明「列」、用 <code>data</code> 喂「行」，交叉渲染在<b>单一 shadow</b> 里（列宽靠浏览器在同一棵 <code>&lt;table&gt;</code> 内互相钳制，故 thead/tbody/tr/td 皆为内部生成）。支持<b>本地 / 远程</b>两种数据模式、<b>分页 wiring</b>、<b>排序</b>、<b>行选择</b>、<b>三态</b>与<b>外观旋钮</b>。列是配置件不是渲染件——这是本库「配置件 + 根统一编排」世界观的样板。</p>

    <h2>引入</h2>
    <p>入口只做注册，引入后可直接在模板里书写 <code>x-table / x-table-column / x-pagination</code> 标签（Vue 侧配置见「介绍」页）。表格是 Web Component，数据通过实例的 <code>.data</code> / <code>.load()</code> 命令式喂入。</p>
    <CodeBlock code="import '@xie-work/xie-ui';" lang="javascript" />

    <h2>示例</h2>

    <Demo
      title="基础用法（本地数据）"
      desc="列用 x-table-column 声明、行经实例 .data 喂入；根件把两者交叉编排成 thead/tbody"
      :source="BASIC_SOURCE"
      :script='`
const t = document.querySelector("#tb-basic");
t.data = [{ name: "张薇", role: "前端工程师", dept: "研发部" } /* ... */];
`'
      :setup="setupBasic"
    />

    <Demo
      title="分页 wiring + 排序"
      desc="放 x-pagination 进 slot=pagination 即自动接线（按 page-size 内切本地数据）；分页条首挂上 page-size-options 后，换档会驱动表重切且页码按「原页首条仍可见」跟随；sortable 列表头点击循环 升序→降序→原序"
      :source="PAGESORT_SOURCE"
      :script='`
const t = document.querySelector("#tb-page");
t.data = rows; // 全量 40 行，表格内切 8/页并驱动分页
`'
      :setup="setupPageSort"
    />

    <Demo
      title="行选择"
      desc='selection="multiple" 自动追加选择列、整行可点；row-key="id" 让选中跨页保持，监听 x-selection-change 拿选中集'
      :source="SELECTION_SOURCE"
      :script='`
const t = document.querySelector("#tb-sel");
t.addEventListener("x-selection-change", (e) => console.log(e.detail.keys));
`'
      :setup="setupSelection"
    />

    <Demo
      title="远程加载 load()"
      desc="load(fn) 传数据源，表格自动注入 {page,pageSize,sortBy,sortDir} 并回填 rows/total；翻页 / 排序都会带新参数重取，期间叠 spinner 浮层"
      :source="REMOTE_SOURCE"
      :script='`
const t = document.querySelector("#tb-remote");
t.load(async (params) => {
  const res = await fetch("/api/tickets?" + new URLSearchParams(params));
  return res.json(); // { rows, total } 或裸数组
});
`'
      :setup="setupRemote"
    />

    <Demo
      title="三态：加载 / 失败 / 空"
      desc="load 期间自动进 loading；失败进 error 态（保留旧数据不清屏）；无数据进空态。可各自投 slot=loading/empty/error 自定义面板"
      :source="TRISTATE_SOURCE"
      :script='`
const t = document.querySelector("#tb-tri");
t.load(() => Promise.reject(new Error("500"))); // 触发错误态
t.data = []; // 触发空态
`'
      :setup="setupTristate"
    />

    <Demo
      title="富单元格（template 通道）"
      desc="列内放原生 template，每行克隆作单元格：{{value}} / {{index}} / {{row.a.b}} 插值覆盖文本与属性，模板里的 x-tag / x-button 正常升级吃主题；开行选择时点格内按钮不切换选中"
      :source="CELL_SOURCE"
      :script='`
// 声明式：列内 <template> 接管整格，无一行 JS
// <x-table-column field="status"><template><x-tag color="{{row.tagColor}}">{{value}}</x-tag></template></x-table-column>
const t = document.querySelector("#tb-cell");
t.data = rows; // 模板每行重新克隆+插值，翻页/排序后依然成立
`'
      :setup="setupCell"
    />

    <Demo
      title="富单元格（cell 工厂）"
      desc="列 property cell 每行调用一次：返回 Node 直接进格、字符串走文本、null 落回 template/formatter；监听可闭包直绑。cleanup 在重建丢弃旧格前回收（框架组件岛 unmount 的家）——翻页看现存计数归零重建"
      :source="RENDER_SOURCE"
      :script='`
const cols = document.querySelectorAll("#tb-render x-table-column");
cols[1].cell = (v) => { const bar = document.createElement("span"); /* 拼进度条 */ return bar; };
cols[3].cell = (v, row) => { const b = document.createElement("x-button"); b.onclick = () => reboot(row); return b; };
cols[3].cleanup = (cell) => { /* Vue/React 场景：root.unmount() 在这 */ };
// 优先级：cell > template > formatter > 原值
`'
      :setup="setupRender"
    />

    <Demo
      title="外观旋钮"
      desc="bordered 行间实线 / density 行高密度 / sticky 固定表头（宿主限高后可滚）——缺省即外框 + 内边距 + 行间虚线 + 悬停浅底（纯 CSS 反射属性驱动，可自由组合）；斑马纹已取消"
      :source="APPEAR_SOURCE"
      :setup="setupAppear"
    />

    <h2>Vue 包装组件（推荐用法）</h2>
    <p>
      在 Vue 里推荐从 <code>@xie-work/xie-ui/vue</code> 引入 <code>XTable</code> / <code>XTableColumn</code>（React 侧同构，见 <code>@xie-work/xie-ui/react</code>）：
      模板里直接写 <code>#cell="{{ '{' }} value, row, index }"</code> 作用域插槽放你自己的 Vue 组件——组件实例、响应式、事件绑定全由 Vue 原生管理，<b>不再手写 <code>cell</code> 工厂与 <code>mountIsland</code></b>。
      首屏每个单元格组件只挂载一次（下方计数从 <b>3 挂 / 0 卸</b> 开始）；之后每次换数据或翻页会先卸旧岛再挂新岛（计数精确 +3 挂 / +3 卸，存活数恒为 3），<code>onUnmounted</code> 正常触发。
      原生 HTML / 裸 WC 场景仍用 <code>&lt;template&gt;</code> 插值或 <code>cell</code>/<code>cleanup</code> 通道，<code>mountIsland</code> 是包装层内部使用的底层胶水。
    </p>
    <div class="vt-live">
      <XTable :data="vueRows" :page-size="3">
        <XTableColumn field="host" title="服务器"></XTableColumn>
        <XTableColumn field="job" title="任务"></XTableColumn>
        <XTableColumn title="Vue 组件" width="160">
          <template #cell="{ row }">
            <RetryCell :host="row.host" />
          </template>
        </XTableColumn>
        <x-pagination slot="pagination"></x-pagination>
      </XTable>
      <div class="vt-live__bar">
        <x-button size="sm" variant="soft" @click="rotateVueRows">换一批数据（触发重建）</x-button>
        <span class="vt-live__log">现存 Vue 组件：{{ vueAlive }}（累计挂载 {{ vueMounted }} / 卸载 {{ vueUnmounted }}）</span>
      </div>
    </div>
    <CodeBlock :code="VUE_WRAPPER_SOURCE" lang="xml" />

    <h2>设计要点</h2>
    <p>① <b>单一 shadow</b>：列宽、单元格流都靠浏览器在同一棵 <code>&lt;table&gt;</code> 内计算，拆进各自子件 shadow 会散架，故 thead/tbody/tr/td 一律由根件内部命令式生成（模板引擎无列表迭代指令，同 <code>x-select.__populate</code> 范式）。② <b><code>x-table-column</code> 是不可见配置件</b>：只承载列元数据、不渲染，根件靠 <code>slotchange</code> + 子件轻推内部 <code>x-table-column-change</code> 双通道认领（规避解析期父先于子升级的时序坑）。③ <b>data / 函数不进 static.properties</b>：基类只按 String/Number/Boolean 强转，数组经 attribute 往返必失真，故 <code>data</code> 用普通字段、<code>load</code> 的 <code>source</code>、<code>formatter</code> 均为 property。④ <b>本地/远程互斥</b>：<code>data=</code> 走本地内切、<code>load()</code> 走远程受控，后写接管；<code>__seq</code> 防翻页竞态，失败 / 取消<b>保留旧视图</b>。⑤ <b>分页是独立件</b>：表格只做 wiring、不自造分页——单向下发 <code>total/pageSize/page</code>（程序化写不回环），接住 <code>x-pagination</code> 的 <code>x-change</code> / <code>x-page-size-change</code> 转表层可取消 <code>x-page-change</code> / <code>x-page-size-change</code>（后者同名，内层那条由表吞掉转译，外层一次动作只收到一份）。⑥ <b>选择靠 row-key 定身份</b>：设了 <code>row-key</code> 才谈得上跨页/跨刷新保持；选择控件 <code>pointer-events:none</code>，点整行即选中、无双触发。⑦ <b>框架组件：包装层收编组件岛</b>：Vue/React 的 VNode 进不了表格的 shadow，底层唯一通路是「挂载成真实 DOM 岛」——官方子包提供 <code>XTable / XTableColumn</code> 包装组件（Vue 写 <code>#cell</code> 作用域插槽、React 写 <code>cell</code> 回调），把它收进模板语法，组件与生命周期由框架原生管理，消费者不必手写 <code>mountIsland/unmountIsland</code>（两者仍保留为裸 WC 混用时的低层胶水）；重建先拆旧岛再挂新岛、宿主卸页时全量拆，不泄漏。注意全库只有 x-table 需要这套（其余容器组件走 slot 分发可直接写框架组件），完整讲解见「入门 → 在 Vue / React 中使用」。</p>

    <h2>API</h2>
    <ApiTable title="x-table · 属性 Attributes" :columns="['属性', '说明', '类型', '默认值']" :rows="T_PROPS_ROWS" />
    <ApiTable title="x-table · 方法 Methods" :columns="['方法', '说明']" :rows="T_METHODS_ROWS" />
    <ApiTable title="x-table · 事件 Events" :columns="['事件', '说明']" :rows="T_EVENTS_ROWS" />
    <ApiTable title="x-table · 插槽 Slots" :columns="['插槽', '说明']" :rows="T_SLOTS_ROWS" />
    <ApiTable title="x-table-column · 列配置件属性" :columns="['属性', '说明', '类型', '默认值']" :rows="T_COL_ROWS" />
  </div>
</template>

<style scoped>
.vt-live {
  margin: 14px 0 18px;
  padding: 16px;
  border: 1px solid var(--xie-color-border, #e2e8f0);
  border-radius: 10px;
  background: var(--xie-color-bg-container, rgba(0, 0, 0, 0.02));
}
.vt-live__bar {
  display: flex;
  align-items: center;
  gap: 14px;
  flex-wrap: wrap;
  margin-top: 12px;
}
.vt-live__log {
  font-size: 13px;
  color: var(--xie-color-muted, #64748b);
}
</style>
