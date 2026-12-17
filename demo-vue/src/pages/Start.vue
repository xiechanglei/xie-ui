<script setup lang="ts">
// 介绍页：xie-ui 概览 + 「在 Vue / React 中使用」专章（对应文档站诉求：说明框架侧的接入与写法）。
import { ref } from 'vue';
import Demo from '../components/Demo.vue';
import CodeBlock from '../components/CodeBlock.vue';
import { xDetail } from '@xie-work/xie-ui/vue';

/* ---------- v-model 现场验证状态（本页模板直接经 Vue 编译器编译，就是真实使用方视角） ---------- */
const liveText = ref('');
const liveVeto = ref('');
const liveLog = ref('');
const liveSel = ref('');
const liveOn = ref(true);
const liveChk = ref(false);
const liveLangs = [
  { value: 'vue', label: 'Vue' },
  { value: 'react', label: 'React' },
  { value: 'svelte', label: 'Svelte' },
];
// 含 bad 的提交被拒：组件回滚 → v-model 桥按回滚后的权威值重同步，模型不会停留在被拒值
function vetoBad(event: Event): void {
  const d = xDetail<{ value: string; previousValue?: string }>(event);
  if (d.value.includes('bad')) {
    event.preventDefault();
    liveLog.value = `x-change 已拒绝「${d.value}」（回退到「${d.previousValue ?? ''}」），看上方 model 值同步回退`;
  } else {
    liveLog.value = `x-change 接受：「${d.value}」已落定`;
  }
}

// —— Vue 接入与写法片段（纯展示，用 CodeBlock；含引号故放脚本反引号常量里）——
const SNIP_MAIN = `// main.ts
import { createApp } from 'vue';
import '@xie-work/xie-ui';            // 一次引入 = 注入令牌 + 注册全部 x-* 组件
import App from './App.vue';

createApp(App).mount('#app');`;

const SNIP_CUSTOM_ELEMENT = `// vite.config.ts
import vue from '@vitejs/plugin-vue';

export default defineConfig({
  plugins: [
    vue({
      template: {
        compilerOptions: {
          // 关键：告诉 Vue 编译器 x- 前缀是原生自定义元素，不要当未注册组件
          isCustomElement: (tag) => tag.startsWith('x-'),
        },
      },
    }),
  ],
});`;

const SNIP_PROPS = `<template>
  <!-- 静态属性 -->
  <x-button variant="solid" color="primary">确定</x-button>

  <!-- 动态绑定：命中同名 property，并反射为 attribute -->
  <x-input :value="keyword" :disabled="loading" placeholder="搜索"></x-input>

  <!-- 布尔属性「出现即为 true」；绑定用 :attr="布尔值" -->
  <x-switch :checked="on"></x-switch>
</template>`;

const SNIP_EVENTS = `<template>
  <!-- 自定义事件（camel / kebab 均可）：结构化数据在 \$event.detail -->
  <x-select :options="langs" @x-change="onChange"></x-select>

  <!-- 原生事件照常监听 -->
  <x-button @click="handleSubmit">提交</x-button>
</template>

<script setup>
import { xDetail, onXDetail } from '@xie-work/xie-ui/vue'; // detail 类型通道，免手写 (e as CustomEvent).detail
function onChange(e) {
  const { value, previousValue } = xDetail(e); // 或 onXDetail((d) => …) 直接拿类型化 detail
  console.log(value, '上一个是', previousValue);
}
<\/script>`;

const SNIP_SLOTS = `<template>
  <!-- x-* 是原生自定义元素：用原生 slot 属性分发，而非 Vue 具名插槽语法 -->
  <x-button>
    <x-icon name="upload" slot="start"></x-icon>
    上传
  </x-button>
</template>`;

const SNIP_REF = `<template>
  <x-button @click="dlg?.show()">打开</x-button>
  <x-dialog ref="dlg" title="命令传递">对话框内容</x-dialog>
</template>

<script setup>
import { ref } from 'vue';
const dlg = ref();          // 模板 ref 拿到元素实例，直接调用其方法（show / hide 等）
<\/script>`;

const SNIP_VMODEL = `<template>
  <!-- v-model 开箱即用：宿主在用户操作落定后补发原生 input/change（含 veto 回滚重同步） -->
  <x-input v-model="text" clearable></x-input>
  <x-select v-model="lang" :options="langs"></x-select>

  <!-- 布尔件配 type 提示，Vue 改走复选模型读写 checked -->
  <x-switch v-model="on" type="checkbox"></x-switch>
  <x-checkbox v-model="agree" type="checkbox" value="agree">同意协议</x-checkbox>
</template>

<script setup>
import { ref } from 'vue';
const text = ref('');
const lang = ref('');
const on = ref(true);
const agree = ref(false);
<\/script>`;

const SNIP_THEME = `/* 覆盖 --xie-* 令牌即可换肤 */
:root {
  --xie-color-primary: #6f42c1;
}

<!-- 深色：在根元素标注 data-xie-theme="dark" -->
<html data-xie-theme="dark"></html>`;

const SNIP_SCRIPT_MODULE = `<script type="module" src="https://unpkg.com/@xie-work/xie-ui@1.3.2/dist/index.js"><\/script>
<x-button variant="solid">确定</x-button>`;

const SNIP_VUE_TABLE = `<script setup>
import { XTable, XTableColumn } from '@xie-work/xie-ui/vue';
import MyChart from './MyChart.vue'; // 你自己的任意 Vue 组件

const rows = ref([{ name: '订单服务', num: 128, series: [/* ... */] }]);
<\/script>

<template>
  <XTable :data="rows" :page-size="5" @x-sort="onSort">
    <XTableColumn field="name" title="名称" />
    <XTableColumn field="num" title="数值" sortable />
    <XTableColumn title="趋势">
      <template #cell="{ value, row, index }">
        <MyChart :data="row.series" />
      </template>
    </XTableColumn>
    <x-pagination slot="pagination" />
  </XTable>
</template>`;

const SNIP_VUE_ISLAND = `// 底层胶水（包装组件内部已自动完成，仅裸 WC 混用时才需手写）
import { mountIsland, unmountIsland } from '@xie-work/xie-ui/vue';
col.cell = (value, row) => mountIsland(() => h(MyChart, { data: row.series }));
col.cleanup = (node) => unmountIsland(node);`;

const SNIP_REACT_IMPORT = `// main.tsx —— 运行时 + 接入子包各引一次
import '@xie-work/xie-ui';        // 注入令牌 + 注册全部 x-* 组件
import '@xie-work/xie-ui/react';  // JSX 标签/属性类型增强 + XTable 包装组件 + 底层组件岛胶水`;

const SNIP_REACT = `import { useEffect, useRef, useState } from 'react';

// x-* 标签直接写；value/options 等非字符串 prop 走 DOM property（React 19+）
// 自定义事件用 ref + addEventListener；双向绑定自写小 hook（等价 v-model）
function NameInput() {
  const el = useRef<HTMLElementTagNameMap['x-input']>(null);
  const [v, setV] = useState('');
  useEffect(() => {
    const node = el.current!;
    const sync = () => setV(node.value); // 宿主 value 是权威值（含 veto 回滚后的终态）
    node.addEventListener('x-change', sync);
    return () => node.removeEventListener('x-change', sync);
  }, []);
  return <x-input ref={el} value={v} clearable placeholder="名字" />;
}`;

const SNIP_REACT_TABLE = `import { XTable, XTableColumn } from '@xie-work/xie-ui/react';
import StatusBadge from './StatusBadge'; // 你自己的任意 React 组件

function HostsTable({ rows }: { rows: HostRow[] }) {
  return (
    <XTable data={rows} pageSize={5} onSort={(e) => console.log(e.detail)}>
      <XTableColumn field="host" title="服务器" />
      <XTableColumn field="state" title="状态" sortable />
      <XTableColumn
        title="状态标签"
        cell={({ value, row, index }) => <StatusBadge kind={String(value)} />}
      />
    </XTable>
  );
}`;
</script>

<template>
  <div>
    <h1>xie-ui</h1>
    <p class="lead">基于原生 Web Components 实现的 UI 组件库，零框架依赖，可在任意框架或裸 HTML 中使用。</p>

    <h2>特性</h2>
    <ul>
      <li>原生 Custom Elements + Shadow DOM，样式自封装、跨实例共享样式表</li>
      <li>入口只做注册：<code>import</code> 一次即可直接用标签，无需具名导入组件</li>
      <li>单一全量产物（已压缩），引入一次即用</li>
      <li>统一的设计令牌（CSS 自定义属性），内置 light / dark 主题</li>
      <li>统一的属性 / 事件 / 插槽 / a11y 规范</li>
    </ul>

    <h2>安装</h2>
    <CodeBlock code="yarn add @xie-work/xie-ui" />

    <h2>引入方式</h2>
    <h3>1. 全量引入（注册所有组件）</h3>
    <CodeBlock code="import '@xie-work/xie-ui';" lang="javascript" />
    <p>入口不导出任何运行时 API：<code>import</code> 即完成「注入令牌 + 注册组件」，随后直接写 <code>&lt;x-button&gt;</code> 标签即可。本库定位为即插即用的 UI 组件，不对外暴露内部基类 / 工具。</p>
    <h3>2. 浏览器中通过 &lt;script type="module"&gt;</h3>
    <p>无需打包工具，直接引用 CDN 上的全量产物（也可换成本地 <code>/dist/index.js</code>），加载即完成注册：</p>
    <CodeBlock :code="SNIP_SCRIPT_MODULE" lang="xml" />

    <h2>第一个组件</h2>
    <p>引入即注册，直接在模板中书写 <code>&lt;x-button&gt;</code> 标签即可，无需任何额外配置。</p>
    <Demo
      title="开箱即用"
      :source='`
<x-button variant="solid">Solid</x-button>
<x-button variant="outline">Outline</x-button>
`'
    />

    <h2>在 Vue 中使用</h2>
    <p>本库组件都是原生自定义元素，Vue 3 天然支持渲染。接入只需两步：入口引入一次、让 Vue 编译器识别 <code>x-</code> 前缀。</p>

    <h3>1. 入口引入一次</h3>
    <CodeBlock :code="SNIP_MAIN" lang="javascript" />

    <h3>2. 让 Vue 把 x- 前缀当作自定义元素</h3>
    <p>否则 Vue 会把 <code>&lt;x-button&gt;</code> 当成「未注册的组件」而告警、不渲染。用 <code>@vitejs/plugin-vue</code> 时配 <code>isCustomElement</code>：</p>
    <CodeBlock :code="SNIP_CUSTOM_ELEMENT" lang="javascript" />

    <h3>3. 模板里直接写标签</h3>
    <p><b>传属性</b>：静态直接写；动态用 <code>:attr</code>。绑定会命中组件定义的同名 property 并反射为 attribute（布尔属性「出现即为 true」）。</p>
    <CodeBlock :code="SNIP_PROPS" lang="xml" />

    <p><b>听事件</b>：组件的自定义事件用 <code>@x-*</code> 监听，结构化数据在 <code>$event.detail</code>；原生事件照常 <code>@click</code>。</p>
    <CodeBlock :code="SNIP_EVENTS" lang="xml" />

    <p><b>用插槽</b>：因为是原生自定义元素，内容分发用<b>原生 <code>slot</code> 属性</b>，而不是 Vue 组件的具名插槽语法。</p>
    <CodeBlock :code="SNIP_SLOTS" lang="xml" />

    <p><b>调方法 / 拿实例</b>：用模板 <code>ref</code> 获取元素实例，直接调用命令式 API（如 <code>show()</code>）。</p>
    <CodeBlock :code="SNIP_REF" lang="xml" />

    <p><b>双向绑定</b>：<code>v-model</code> 开箱即用——表单控件在用户操作落定后于宿主补发原生 <code>input</code>/<code>change</code>（值被 <code>x-change</code> 拒绝回滚时同样重同步）；布尔件（<code>x-switch</code> / <code>x-checkbox</code>）配 <code>type="checkbox"</code> 让 Vue 走复选模型读写 <code>checked</code>。</p>
    <CodeBlock :code="SNIP_VMODEL" lang="xml" />
    <div class="vmodel-live">
      <p class="vmodel-live__tip">下面是本页 Vue 模板里直接写的 <code>v-model</code>，右侧为框架侧模型实时值：</p>
      <div class="vmodel-live__row">
        <x-input v-model="liveText" clearable placeholder="随便输入点什么"></x-input>
        <code>liveText = "{{ liveText }}"</code>
      </div>
      <div class="vmodel-live__row">
        <x-input v-model="liveVeto" placeholder="输入含 bad 的内容后失焦试试" @x-change="vetoBad"></x-input>
        <code>liveVeto = "{{ liveVeto }}"</code>
      </div>
      <p v-if="liveLog" class="vmodel-live__log">{{ liveLog }}</p>
      <div class="vmodel-live__row">
        <x-select v-model="liveSel" :options="liveLangs" placeholder="选一个"></x-select>
        <code>liveSel = "{{ liveSel }}"</code>
      </div>
      <div class="vmodel-live__row">
        <x-switch v-model="liveOn" type="checkbox"></x-switch>
        <x-checkbox v-model="liveChk" type="checkbox" value="agree">同意协议</x-checkbox>
        <code>liveOn = {{ liveOn }}，liveChk = {{ liveChk }}</code>
      </div>
    </div>

    <h3>4. 把 Vue 组件放进组件里：统一走原生模板通路</h3>
    <p>把<b>你自己的 Vue 组件</b>（含第三方 Vue 组件）放进 xie-ui 组件里，绝大多数容器（<code>x-tabs</code> / <code>x-accordion</code> / <code>x-collapse</code> / <code>x-dialog</code> / <code>x-drawer</code> / <code>x-popover</code> / <code>x-dropdown</code> / <code>x-tooltip</code> / <code>x-menu</code> / <code>x-carousel</code> 等）走原生 <code>&lt;slot&gt;</code> 分发，照常直接写 <code>&lt;x-dialog&gt;&lt;MyChart /&gt;&lt;/x-dialog&gt;</code> 即可。唯一的例外是 <code>x-table</code>（单元格由组件内部按行数据在 shadow DOM 里生成，Vue 模板编译器伸不进去）——官方子包提供了 <code>XTable / XTableColumn</code> 包装组件，用 <code>#cell</code> 作用域插槽把它也变成模板里直接可见可得的写法：</p>
    <CodeBlock :code="SNIP_VUE_TABLE" lang="xml" />
    <p>包装层内部自动接上列的 <code>cell</code> / <code>cleanup</code> 并管理组件岛回收：翻页 / 排序 / 换数据时先卸旧岛再挂新岛，岛内组件的 <code>onUnmounted</code>、定时器与订阅清理都正常触发，消费者无需写也无需了解 <code>mountIsland</code>；模板 <code>ref</code> 可直接拿到 <code>el</code>（原生元素）与 <code>load / reload / setRows / clearSelection / selectRows / selectedRows / selectedKeys</code>。仅在裸 Web Component 里混用 Vue 组件时才需要底层岛胶水（正常使用不需要）：</p>
    <CodeBlock :code="SNIP_VUE_ISLAND" lang="javascript" />
    <p>原生 HTML / 无框架场景：列内放原生 <code>&lt;template&gt;</code> 做 <code>&#123;&#123;value&#125;&#125;</code> 插值，或给列的 <code>cell</code> 工厂返回 DOM 节点并配 <code>cleanup</code> 回收，详见 Table 页示例。</p>
    <h2>在 React 中使用</h2>
    <p>组件是原生自定义元素，React 19+ 直接渲染 <code>&lt;x-input&gt;</code> 等标签，非字符串 prop（<code>value</code> / <code>options</code> 等）会走 DOM property。TypeScript 项目再引一次官方<b>接入子包</b>（JSX 类型增强 + 表格包装组件 + 底层岛胶水），TSX 里即可获得全部 <code>x-*</code> 标签与属性提示：</p>
    <CodeBlock :code="SNIP_REACT_IMPORT" lang="javascript" />
    <p>事件与双向绑定：React 的合成事件不认自定义事件名，用 <code>ref + addEventListener</code> 监听 <code>x-change</code>，读宿主 <code>value</code> 回写 <code>useState</code>（宿主值永远是终态，含 veto 回滚）：</p>
    <CodeBlock :code="SNIP_REACT" lang="javascript" />
    <p><b>React 组件进单元格</b>：与 Vue 侧同构，由 <code>XTable / XTableColumn</code> 包装组件接管——列的 <code>cell</code> 回调直接返回 JSX，包装层自动经 <code>mountIsland</code> 挂岛、<code>cleanup</code> 同步 <code>unmountIsland</code>（内部代维容器→root 映射），无需手写岛胶水：</p>
    <CodeBlock :code="SNIP_REACT_TABLE" lang="javascript" />
    <p><code>mountIsland</code> / <code>unmountIsland</code> 仍导出为底层胶水（裸 WC 混用时才需要）。边界：React 18 会把对象/数组 prop 字符串化，复杂数据请经 ref 设 property。可运行 Vue 示例见 <b>Table 页的「Vue 包装组件」区</b>（React 侧用法同构）。</p>

    <h2>主题定制</h2>
    <p>覆盖 <code>--xie-*</code> 令牌即可换肤；在根元素设置 <code>data-xie-theme="dark"</code> 切换深色主题。</p>
    <CodeBlock :code="SNIP_THEME" />

    <h2>当前进度</h2>
    <p>本库持续按 <b>basic → layout → form → nav → feedback</b> 分类推进，已交付组件见左侧菜单，未迁移页会显示「规划中」占位。</p>
  </div>
</template>

<style scoped>
.vmodel-live {
  margin: 12px 0 20px;
  padding: 14px 16px;
  border: 1px solid var(--xie-color-border, #e2e8f0);
  border-radius: 10px;
  background: var(--xie-color-bg-container, rgba(0, 0, 0, 0.02));
}
.vmodel-live__tip {
  margin: 0 0 10px;
  font-size: 13px;
  opacity: 0.75;
}
.vmodel-live__row {
  display: flex;
  align-items: center;
  gap: 14px;
  flex-wrap: wrap;
  margin-bottom: 10px;
}
.vmodel-live__row > x-input,
.vmodel-live__row > x-select {
  width: 260px;
}
.vmodel-live__row code {
  font-size: 12.5px;
  padding: 2px 8px;
  border-radius: 6px;
  background: rgba(111, 66, 193, 0.08);
}
.vmodel-live__log {
  margin: 0 0 10px;
  font-size: 12.5px;
  color: var(--xie-color-warning, #b45309);
}
</style>
