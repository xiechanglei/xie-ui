<script setup lang="ts">
// Pagination 分页：独立导航件（total ÷ pageSize 自算页数，page 单源）。省略用 MUI 窗口算法；x-change 可取消供守卫式翻页。
import Demo from '../components/Demo.vue';
import CodeBlock from '../components/CodeBlock.vue';
import ApiTable from '../components/ApiTable.vue';

const BASIC_SOURCE = `<div style="padding: 8px 0">
  <x-pagination id="pg-basic" total="500" page-size="10"></x-pagination>
  <p id="pg-basic-status" style="font-size: 13px; color: var(--xie-color-muted)">当前第 1 页</p>
</div>`;

const setupBasic = (root: HTMLElement) => {
  const pg = root.querySelector('#pg-basic');
  const status = root.querySelector('#pg-basic-status');
  if (!pg || !status) return;
  pg.addEventListener('x-change', (e) => {
    const d = (e as CustomEvent<{ page: number; pageCount: number }>).detail;
    status.textContent = `当前第 ${d.page} 页 / 共 ${d.pageCount} 页`;
  });
};

const SIZE_SOURCE = `<div style="display: flex; flex-direction: column; gap: 16px; padding: 8px 0">
  <x-pagination total="80" page-size="10" size="sm"></x-pagination>
  <x-pagination total="80" page-size="10" size="md"></x-pagination>
  <x-pagination total="80" page-size="10" size="lg"></x-pagination>
</div>`;

const VARIANT_SOURCE = `<div style="display: flex; flex-direction: column; gap: 16px; padding: 8px 0">
  <x-pagination total="100" page="3"></x-pagination>
  <x-pagination total="100" page="3" variant="soft"></x-pagination>
  <x-pagination total="100" page="3" variant="outline"></x-pagination>
</div>`;

const SIBLING_SOURCE = `<div style="padding: 8px 0">
  <x-pagination total="1000" page-size="10" sibling-count="2" page="50"></x-pagination>
</div>`;

const PAGESIZE_SOURCE = `<div style="padding: 8px 0">
  <x-pagination id="pg-size" total="233" page-size="10" page-size-options="10,20,50,100"></x-pagination>
  <p id="pg-size-status" style="font-size: 13px; color: var(--xie-color-muted)">当前 10 条/页 · 第 1 页 / 共 24 页</p>
</div>`;

const setupPageSize = (root: HTMLElement) => {
  const pg = root.querySelector('#pg-size');
  const status = root.querySelector('#pg-size-status');
  if (!pg || !status) return;
  const show = (pageSize: number, page: number, pageCount: number) => {
    status.textContent = `当前 ${pageSize} 条/页 · 第 ${page} 页 / 共 ${pageCount} 页`;
  };
  // 换档只派 x-page-size-change（detail.page 已按「原页首条仍可见」换算），翻页派 x-change
  pg.addEventListener('x-page-size-change', (e) => {
    const d = (e as CustomEvent<{ pageSize: number; page: number; pageCount: number }>).detail;
    show(d.pageSize, d.page, d.pageCount);
  });
  pg.addEventListener('x-change', (e) => {
    const d = (e as CustomEvent<{ pageSize: number; page: number; pageCount: number }>).detail;
    show(d.pageSize, d.page, d.pageCount);
  });
};

const ALWAYS_SOURCE = `<div style="display: flex; align-items: center; gap: 24px; flex-wrap: wrap; padding: 8px 0">
  <div>
    <x-pagination total="5" page-size="10"></x-pagination>
    <div style="font-size: 12px; color: var(--xie-color-muted); margin-top: 6px">单页 → 默认整体隐藏</div>
  </div>
  <div>
    <x-pagination total="5" page-size="10" always-visible></x-pagination>
    <div style="font-size: 12px; color: var(--xie-color-muted); margin-top: 6px">always-visible → 强制常驻</div>
  </div>
  <div>
    <x-pagination total="5" page-size="10" page-size-options="10,20"></x-pagination>
    <div style="font-size: 12px; color: var(--xie-color-muted); margin-top: 6px">带条数选择器 → 单页也不隐藏</div>
  </div>
</div>`;

const DISABLED_SOURCE = `<div style="padding: 8px 0">
  <x-pagination total="80" page-size="10" disabled></x-pagination>
</div>`;

const GUARD_SOURCE = `<div style="padding: 8px 0">
  <x-pagination id="pg-guard" total="80" page-size="10"></x-pagination>
  <p id="pg-guard-status" style="font-size: 13px; color: var(--xie-color-muted)">偶数页被拦截：试试点 2、4…</p>
</div>`;

const setupGuard = (root: HTMLElement) => {
  const pg = root.querySelector('#pg-guard');
  const status = root.querySelector('#pg-guard-status');
  if (!pg || !status) return;
  pg.addEventListener('x-change', (e) => {
    const d = (e as CustomEvent<{ page: number }>).detail;
    if (d.page % 2 === 0) {
      e.preventDefault(); // 拦下偶数页翻页，page 自动回退
      status.textContent = `第 ${d.page} 页被拦截（只允许落在奇数页）`;
    } else {
      status.textContent = `已翻到第 ${d.page} 页`;
    }
  });
};

// API
const PG_PROPS_ROWS = [
  ['total', '总条数', 'number', '0'],
  ['page', '当前页（反射，1..pageCount，读取时夹紧）', 'number', '1'],
  ['page-size', '每页条数（≤0 视同 1）', 'number', '10'],
  ['page-size-options', '每页条数候选（反射）："10,20,50,100"（逗号/空格分隔，也接受数组赋值）；非空即显内嵌选择器，当前 pageSize 不在候选里会自动并入', 'string', "''"],
  ['sibling-count', '当前页左右各留几格页码（MUI siblingCount）', 'number', '1'],
  ['variant', '样式变体（反射）：text 无框 ghost（当前页实底主色）/ soft 淡底簇（当前页主色 soft）/ outline 描边', "'text' | 'soft' | 'outline'", "'text'"],
  ['size', '尺寸（反射）', "'sm' | 'md' | 'lg'", "'md'"],
  ['disabled', '禁用整条分页（反射）', 'boolean', 'false'],
  ['always-visible', 'pageCount≤1 时是否仍常驻（反射）', 'boolean', 'false'],
];
const PG_METHODS_ROWS = [
  ['next() / prev()', '命令式翻下一页 / 上一页（会派发 x-change）'],
  ['pageCount', '只读：总页数（至少 1）'],
];
const PG_EVENTS_ROWS = [
  ['x-change', '翻页后派发（bubbles+composed+cancelable），detail:{ page, pageSize, pageCount }；preventDefault() 即拦下、page 回退到翻页前'],
  ['x-page-size-change', '换每页条数前派发（bubbles+composed+cancelable），detail:{ pageSize, previousPageSize, page, previousPage, pageCount }——page 已按「原页首条仍可见」换算。一次动作只派这一个（不补 x-change）；preventDefault() 则档与页双双不动；外部直写 el.pageSize 不派发'],
];
const PG_PARTS_ROWS = [
  ['nav / pages / prev / next / page / ellipsis', '—', '骨架各段，便于外部定制排布与钮样式'],
  ['sizes / size-select', '—', '条首的每页条数一小段（文字 + 内嵌 x-select），定宽不抖行宽；可经 size-select 透传改宽度'],
];
</script>

<template>
  <div>
    <h1>Pagination 分页</h1>
    <p class="lead">独立分页导航件：给 <code>total</code> 和 <code>page-size</code>，页数（<code>pageCount</code>）内部自算，<code>page</code> 是唯一真源。页码用 MUI 同款窗口算法收拢（首尾恒在、当前页左右各铺 <code>sibling-count</code> 格、够不着处填「…」），单页默认整体隐藏。<code>x-pagination</code> 也是 <code>x-table</code> 的 <code>slot="pagination"</code> 内容源——由表格托管时翻页会驱动取数。</p>

    <h2>引入</h2>
    <p>入口只做注册，引入后可直接在模板里书写 <code>x-pagination</code> 标签（Vue 侧配置见「介绍」页）。</p>
    <CodeBlock code="import '@xie-work/xie-ui';" lang="javascript" />

    <h2>示例</h2>

    <Demo
      title="基础用法"
      desc="total=500、page-size=10 → 自动 50 页；点页码 / 上下步切换，监听 x-change 读当前页"
      :source="BASIC_SOURCE"
      :script='`
const pg = document.querySelector("#pg-basic");
pg.addEventListener("x-change", (e) => console.log(e.detail.page)); // { page, pageSize, pageCount }
`'
      :setup="setupBasic"
    />

    <Demo
      title="样式变体"
      desc="对齐 FlyonUI/daisyUI 口径三档：text 无框 ghost（缺省，悬停才上色）、soft 淡底成簇、outline 描边；当前页 text/outline 实底主色、soft 主色 soft 底"
      :source="VARIANT_SOURCE"
    />

    <Demo
      title="尺寸"
      desc="size 三档：sm / md / lg"
      :source="SIZE_SOURCE"
    />

    <Demo
      title="省略窗口"
      desc="sibling-count=2：当前页左右各铺两格；大 total 下首尾恒在、中间「…」收拢"
      :source="SIBLING_SOURCE"
    />

    <Demo
      title="每页条数选择"
      desc="page-size-options 非空即条首多挂一只内嵌 x-select（候选自动并入当前档）；换档只派 x-page-size-change，页码按「原页首条仍可见」跟随，选择器宽高/禁用跟随宿主 size/disabled"
      :source="PAGESIZE_SOURCE"
      :script='`
const pg = document.querySelector("#pg-size");
pg.addEventListener("x-page-size-change", (e) => {
  // { pageSize, previousPageSize, page, previousPage, pageCount }
  console.log("改为", e.detail.pageSize, "条/页，落在第", e.detail.page, "页");
});
`'
      :setup="setupPageSize"
    />

    <Demo
      title="单页显隐"
      desc="pageCount≤1 默认整体隐藏（无需翻页就不占位）；always-visible 强制常驻；开了 page-size-options 时不隐藏（控件不能因为只剩一页就消失）"
      :source="ALWAYS_SOURCE"
    />

    <Demo
      title="禁用"
      desc="disabled 整条置灰、不可交互"
      :source="DISABLED_SOURCE"
    />

    <Demo
      title="守卫式翻页"
      desc="x-change 可取消：监听者 preventDefault() 即拦下翻页，page 自动回退——适合「翻页前需保存草稿」这类拦截"
      :source="GUARD_SOURCE"
      :script='`
const pg = document.querySelector("#pg-guard");
pg.addEventListener("x-change", (e) => {
  if (e.detail.page % 2 === 0) e.preventDefault(); // 拦下偶数页
});
`'
      :setup="setupGuard"
    />

    <h2>设计要点</h2>
    <p>数据口径单一：消费者只管 <code>total / page-size / page</code>，<b>页数是派生的</b>（<code>pageCount</code> getter），不重复声明。翻页交互（点页码 / 上下步）收敛到内部 <code>__goto</code>：夹紧去重 → 置 <code>page</code>（单源）→ 派发<b>可取消的 <code>x-change</code></b>，被否决则把 <code>page</code> 回退到翻页前——这就是表格「守卫式翻页」的落点。外部直接写 <code>el.page</code> 只同步高亮、<b>不派发</b>事件（避免回环，与 <code>x-tabs</code> 同口径），因此 <code>x-table</code> 能安全地单向下发页码。每页条数选择器直接<b>内嵌库内的 <code>x-select</code></b>（不重做一只）：候选是数组，故 <code>x-select</code> 常驻模板、显隐走宿主 <code>has-sizes</code> 标记，候选/回显/尺寸/禁用由 <code>__sync</code> 命入（当前档不在候选里会自动并入，免得回显一个选不中的值）；换档与翻页同口径——<b>先派可取消事件、放行才写值</b>，页码按 MUI TablePagination 的「原页首条仍可见」换算。一个坑：内层 <code>x-select</code> 的 <code>x-change</code> 与分页自身的 <code>x-change</code> 同名，故在 select 元素上就地 <code>stopPropagation()</code>、只对外翻译成本件的 <code>x-page-size-change</code>；被上游否决时再顺手 <code>preventDefault()</code>，让选择器自己回退选中值。首/末双箭头钮暂不做：注册表只有 <code>chevron-left/right</code>，按「图标只收库内实际用到的」策略不为单件新增。</p>

    <h2>API</h2>
    <ApiTable title="x-pagination · 属性 Attributes" :columns="['属性', '说明', '类型', '默认值']" :rows="PG_PROPS_ROWS" />
    <ApiTable title="方法 Methods" :columns="['方法', '说明']" :rows="PG_METHODS_ROWS" />
    <ApiTable title="事件 Events" :columns="['事件', '说明']" :rows="PG_EVENTS_ROWS" />
    <ApiTable title="样式部件 Parts" :columns="['part', '所属', '说明']" :rows="PG_PARTS_ROWS" />
  </div>
</template>
