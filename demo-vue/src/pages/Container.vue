<script setup lang="ts">
// Container 应用外壳：桌面 rail 折叠（无图标时自动用短标签徽标兜底）、移动端 off-canvas 抽屉。
// 基础/右置/宽度/移动抽屉为静态；「关掉内置钮」例的宿主折叠钮由 :setup 调 toggleRail()。
import Demo from '../components/Demo.vue';
import CodeBlock from '../components/CodeBlock.vue';
import ApiTable from '../components/ApiTable.vue';

const setupHostToggle = (root: HTMLElement) => {
  const contEl = root.querySelector('#cont-demo');
  if (!contEl) return;
  const cont = contEl as unknown as { toggleRail: (force?: boolean) => void; collapsible: boolean };
  cont.collapsible = false; // 默认 true；关掉内置折叠钮要走 property
  const status = root.querySelector('#cont-status');
  root.querySelector('#cont-btn')?.addEventListener('click', () => cont.toggleRail());
  contEl.addEventListener('x-rail-change', (e) => {
    const rail = (e as CustomEvent<{ rail: boolean }>).detail.rail;
    if (status) status.textContent = rail ? '侧栏已折叠为窄栏（rail=true）' : '侧栏已展开（rail=false）';
  });
};

// 外壳内层（渲染 == 展示源码，反复复用）
const SHELL_STYLE = 'style="height: 320px; border: 1px solid var(--xie-color-border); border-radius: 10px; overflow: hidden"';
const SIDEBAR = `
    <div slot="sidebar" style="display: flex; flex-direction: column; gap: 6px; padding: 12px 0; min-width: 0">
      <x-logo mark="X" title="控制台" subtitle="Admin" style="padding: 2px 16px 10px"></x-logo>
      <x-menu>
        <x-menu-group label="概览" collapsible>
          <x-menu-item value="dash">仪表盘</x-menu-item>
          <x-menu-item value="stat">数据统计</x-menu-item>
        </x-menu-group>
        <x-menu-group label="管理" collapsible>
          <x-menu-item value="user">用户</x-menu-item>
          <x-menu-item value="set">设置</x-menu-item>
        </x-menu-group>
      </x-menu>
    </div>`;
const MAIN = `
    <div style="padding: 24px; min-height: 100%">
      <h3 style="margin: 0 0 8px">主内容区</h3>
      <p style="margin: 0; color: var(--xie-color-muted)">桌面宽度下点侧栏右上角骑跨分隔线的小钮折叠：logo 居中只剩首字母，菜单收成短标签列（无须图标，悬停看完整名称）；宿主变窄时自动切为抽屉。</p>
    </div>`;

const CONT_BASIC = `<x-container collapsible ${SHELL_STYLE}>${SIDEBAR}${MAIN}\n</x-container>`;
const CONT_RIGHT = `<x-container side="right" collapsible ${SHELL_STYLE}>${SIDEBAR}${MAIN}\n</x-container>`;
const CONT_WIDTH = `<x-container collapsible sidebar-width="220px" ${SHELL_STYLE}>${SIDEBAR}${MAIN}\n</x-container>`;

// 移动抽屉：容器自身宽度 < 768px（mobileBreakpoint）自动切换
const MOBILE_STYLE =
  'style="width: 360px; max-width: 100%; height: 360px; border: 1px solid var(--xie-color-border); border-radius: 10px; overflow: hidden"';
const CONT_MOBILE = `<x-container collapsible ${MOBILE_STYLE}>${SIDEBAR}${MAIN}\n</x-container>`;

const CONT_HOST = `<x-container id="cont-demo" ${SHELL_STYLE}>${SIDEBAR}${MAIN}\n</x-container>\n<x-button id="cont-btn" size="sm" style="margin-top: 12px">宿主自己的折叠钮</x-button>\n<span id="cont-status" style="margin-left: 12px; font-size: 13px; color: var(--xie-color-muted)">rail=false</span>`;

// API 表数据（严格对齐 src/components/container/x-container.ts）
const CONT_PROPS_ROWS = [
  ['rail', '桌面侧栏是否折叠为窄栏（下沉给 logo/menu）；菜单项有图标显图标，无图标自动使用短标签徽标', 'boolean', 'false'],
  ['side', '侧栏方位', "'left' | 'right'", "'left'"],
  ['sidebar-width', '侧栏展开宽度（property sidebarWidth）', 'CSS 长度', "'260px'"],
  ['rail-width', '侧栏折叠宽度（property railWidth）', 'CSS 长度', "'68px'"],
  ['collapsible', '是否显示内置触发钮（桌面折叠钮 / 移动端抽屉汉堡钮）；默认 true，关闭写 el.collapsible = false（Vue 用 :collapsible="false"；只影响按钮显隐，rail/sidebarOpen 与 toggle*() 仍可用）', 'boolean', 'true'],
  ['sidebar-open', '移动端抽屉是否打开（property sidebarOpen，反射）', 'boolean', 'false'],
  ['mobile-breakpoint', '移动断点：宿主自身宽度低于该值切为抽屉模式；0 关闭移动模式（property mobileBreakpoint）', 'number(px)', '768'],
  ['close-on-select', '移动端抽屉内选中菜单项（x-select）后自动关闭；默认 true，关闭写 property el.closeOnSelect = false', 'boolean', 'true'],
];
const CONT_METHODS_ROWS = [
  ['toggleRail(force?)', '桌面端切换侧栏折叠；移动端为空操作'],
  ['showSidebar()', '移动端打开侧栏抽屉（桌面端为空操作）'],
  ['hideSidebar()', '移动端关闭侧栏抽屉（桌面端为空操作）'],
  ['toggleSidebar()', '移动端开合抽屉；桌面端等价 toggleRail()'],
  ['scrollContentTop()', '主内容区滚动回顶部'],
];
const CONT_EVENTS_ROWS = [
  ['x-rail-change', '桌面折叠态变化时触发（供外部持久化）', '{ rail }'],
  ['x-sidebar-change', '移动抽屉开合变化时触发（供外部持久化）', '{ open, mode }'],
];
const CONT_SLOTS_ROWS = [
  ['header', '顶部区（存在才渲染；移动端内置汉堡钮也在这一行）'],
  ['sidebar', '侧栏（放 x-logo + x-menu 等）'],
  ['(默认)', '主内容区（自身滚动）'],
  ['footer', '底部区（存在才渲染）'],
];
const CONT_PARTS_ROWS = [
  ['base', '整体网格容器'],
  ['header', '顶部容器'],
  ['sidebar', '侧栏容器'],
  ['main', '主内容容器'],
  ['footer', '底部容器'],
  ['rail-toggle', '桌面内置折叠按钮'],
  ['mobile-toggle', '移动端内置抽屉触发按钮（汉堡钮）'],
  ['scrim', '移动端抽屉遮罩'],
];
</script>

<template>
  <div>
    <h1>Container 布局容器</h1>
    <p class="lead">面向后台常见的「侧栏 + 内容」应用外壳：可选 header、sidebar 侧栏、默认主内容、可选 footer。桌面宽度下侧栏可折叠为窄栏（rail，菜单项有图标显图标，无图标自动以短标签徽标兜底）；宿主变窄到断点以下时侧栏自动切换为 off-canvas 抽屉（汉堡钮 + 遮罩 + Esc 关闭）。</p>

    <h2>引入</h2>
    <p>入口只做注册，引入后可直接在模板里书写 <code>x-container</code> 标签（Vue 侧配置见「介绍」页）。</p>
    <CodeBlock code="import '@xie-work/xie-ui';" lang="javascript" />

    <h2>示例</h2>

    <Demo title="基础外壳（左侧栏 + 可折叠）" desc="sidebar 放 x-logo + x-menu；菜单项无需图标，桌面点内置小钮折叠后自动显示短标签徽标" :column="true" :source="CONT_BASIC" />
    <Demo title="侧栏在右" desc='side="right"' :column="true" :source="CONT_RIGHT" />
    <Demo title="自定义侧栏宽度" desc='sidebar-width="220px"' :column="true" :source="CONT_WIDTH" />
    <Demo
      title="移动端抽屉（容器宽度 &lt; 768px 自动切换）"
      desc="容器自身宽度低于 mobileBreakpoint 即切为单列 + off-canvas 抽屉：顶部出现汉堡钮，打开后遮罩可点、Esc 可关、选中菜单项自动关闭；拉宽回到桌面后恢复原 rail 状态"
      :column="true"
      :source="CONT_MOBILE"
    />
    <Demo
      title="不要内置折叠钮：collapsible = false"
      desc="内置折叠钮默认开；在脚本里设 el.collapsible = false 即隐藏小钮（标准布尔属性只表达出现即真，关默认开走 property / Vue :collapsible=&quot;false&quot;）；折叠能力没消失，用 rail 属性或 toggleRail() 由宿主自己接管"
      :column="true"
      :source="CONT_HOST"
      :script='`
const cont = document.querySelector("#cont-demo");
cont.collapsible = false; // 默认 true；关闭写 property（Vue 用 :collapsible="false"）
document.querySelector("#cont-btn").addEventListener("click", () => cont.toggleRail());
cont.addEventListener("x-rail-change", (e) => console.log("rail =", e.detail.rail));
`'
      :setup="setupHostToggle"
    />

    <p>交互：桌面端内置折叠钮（<code>collapsible</code> 时显示）切换 rail 并派发 <code>x-rail-change</code>，rail 会被容器下沉给子树里的 <code>x-logo</code> 与 <code>x-menu</code>，菜单再扇出到每一项——rail 下菜单项有 <code>slot="icon"</code> 显图标，无图标则由 <code>x-menu-item</code> 自动取标签前两字符作为短标签徽标兜底（也可用 <code>abbr</code> 自定义），文字保留在无障碍树并以 <code>title</code> 悬停显示全名。宿主宽度小于 <code>mobileBreakpoint</code>（默认 768px，按容器自身宽度而非视口）时进入移动模式：侧栏变成覆盖抽屉，由 header 行的汉堡钮 / <code>toggleSidebar()</code> 开合，开合派发 <code>x-sidebar-change</code>，抽屉内始终显示完整菜单（不受桌面 rail 影响）。选中态仍由 <code>x-menu</code> 负责，容器不含路由/菜单逻辑。</p>

    <h2>API</h2>
    <ApiTable title="属性 Attributes" :columns="['属性', '说明', '类型', '默认值']" :rows="CONT_PROPS_ROWS" />
    <ApiTable title="方法 Methods" :columns="['方法', '说明']" :rows="CONT_METHODS_ROWS" />
    <ApiTable title="事件 Events" :columns="['事件', '说明', '回调参数']" :rows="CONT_EVENTS_ROWS" />
    <ApiTable title="插槽 Slots" :columns="['插槽', '说明']" :rows="CONT_SLOTS_ROWS" />
    <ApiTable title="CSS 部分 Part" :columns="['part', '说明']" :rows="CONT_PARTS_ROWS" />
  </div>
</template>
