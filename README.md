# xie-ui

基于原生 Web Components 实现的 UI 组件库，零框架依赖，可在任意框架或裸 HTML 中使用。

> 🌐 **在线浏览文档站 / Demo**：<https://unpkg.com/@xie-work/xie-ui@1.3.7/dist/demo-vue/index.html>（随包发布的静态产物，无需本地构建即可体验全部已交付组件）

> 当前进度：**M0–M4 已基本落地**（62 个组件条目，覆盖基础/布局/表单/导航/数据展示/反馈与浮层六大分类，含主题面板；table、tree、timeline、otp、chat-bubble、video 等均已交付并接入 demo），M5 工程化进行中——已完成框架接入子包（`@xie-work/xie-ui/vue` / `@xie-work/xie-ui/react`）、图表附加子包（`@xie-work/xie-ui/charts`，Line / Bar / Pie / Sparkline / Scatter / Funnel / Heatmap / Radar / Gauge / Combo / Treemap 十一个组件）、IDE 元数据生成（web-types / html custom data）与 Markdown 文档提取（`docs/` + `llms.txt`）；CI、自动化测试与发布流程仍待补齐。
> 全局架构与规划设计见 [design.md](./design.md)，下一阶段优先序与决策倾向见 [plan.md](./plan.md)。
>
> 📚 **Markdown 文档 / AI 检索入口**：文档站全部示例与 API 已提取为纯 Markdown（`docs/`，65 篇），索引入口见 [docs/README.md](./docs/README.md)，llms.txt 风格清单见 [llms.txt](./llms.txt)；随文档站更新运行 `npm run gen:docs`。

## 特性

- 原生 Custom Elements + Shadow DOM 封装，外部通过 `::part` 与 CSS 令牌定制
- 单一全量产物（已压缩），`import` 一次即用，零额外网络请求
- 图表作为自包含附加子包按需引入（`@xie-work/xie-ui/charts`），手写 SVG、零第三方依赖
- 统一的设计令牌（CSS Custom Properties），内置 light / dark 主题
- 统一的属性、事件、插槽、a11y 规范
- **入口只做注册**：`import` 一次即可直接用标签，无需具名导入任何组件

## 引入方式

> 入口**不导出任何运行时 API**：`import` 即＝注入设计令牌 + 注册所有组件，之后直接写 `<x-button>` 等标签即可。组件的 TS 类型通过全局 `HTMLElementTagNameMap` 增强自动生效（`document.querySelector('x-button')` 直接有类型）。

### 1. 全量引入（推荐）

```ts
import '@xie-work/xie-ui';
```

### 2. 图表子包（按需附加）

图表组件放在独立子包 `@xie-work/xie-ui/charts`（自包含产物，内部自带 core/tokens/样式，单独引入也会自动注入令牌与注册全部图表标签），与主入口使用方式一致——引入一次即注册 `x-line-chart` / `x-bar-chart` / `x-pie-chart` / `x-sparkline` / `x-scatter-chart` / `x-funnel-chart` / `x-heatmap-chart` / `x-radar-chart` / `x-gauge-chart` / `x-combo-chart` / `x-treemap-chart` 十一个标签：

```ts
import '@xie-work/xie-ui/charts';
```

与主入口一起使用时两个入口的令牌/全局样式注入是幂等的，可同时引入：

```html
<x-line-chart id="sales" height="240"></x-line-chart>
<script type="module">
  import '@xie-work/xie-ui';
  import '@xie-work/xie-ui/charts';
  const chart = document.querySelector('#sales');
  chart.labels = ['1月', '2月', '3月'];
  chart.data = [120, 200, 150];
</script>
```

### 3. 浏览器直接通过 `<script type="module">` 引入

```html
<script type="module" src="https://unpkg.com/@xie-work/xie-ui@1.3.7/dist/index.js"></script>
<x-button variant="solid">确定</x-button>
```

## 使用示例

组件统一使用 `x-` 前缀，直接在 HTML 中书写标签即可，无需任何注册配置。

### Button

```html
<x-button variant="solid" color="primary" size="md">主要按钮</x-button>
<x-button variant="outline" color="danger" size="sm">描边危险按钮</x-button>
<x-button variant="soft" color="success">柔和成功按钮</x-button>
<x-button variant="ghost">幽灵按钮</x-button>
<x-button disabled loading>加载中</x-button>
```

> `variant`（形态：solid/outline/ghost/soft）与 `color`（语义色：primary/secondary/success/warning/danger/info）两轴正交，可任意组合。
>
> `command="submit" | "reset" | "close" | …` 把点击意图向上递交，由链上最近的认领者处理（`x-form` 认领 submit/reset，`x-dialog`/`x-drawer` 认领 close），无需监听 `x-click` 再手写 `form.submit()` / `dialog.hide()`。

```ts
const btn = document.querySelector('x-button')!;
btn.addEventListener('x-click', (e) => console.log(e.detail));
```

### Form + Input

```html
<x-form layout="vertical">
  <x-form-item label="用户名" name="username" required help="1-20 个字符">
    <x-input name="username" placeholder="请输入用户名" required maxlength="20"></x-input>
  </x-form-item>
  <x-form-footer>
    <x-button command="submit" variant="solid" color="primary">提交</x-button>
    <x-button command="reset" variant="ghost">重置</x-button>
  </x-form-footer>
</x-form>
```

```ts
const form = document.querySelector('x-form')!;
form.addEventListener('x-submit', (e) => {
  e.preventDefault(); // 校验已通过，e.detail.values 是聚合值
  console.log(e.detail.values);
});
```

## 通用 API 约定

所有组件遵循统一规范：

| 类别 | 约定 |
|---|---|
| 属性命名 | kebab-case；布尔属性遵循标准 HTML 语义：**出现即真**（`disabled` / `disabled=""` / `disabled="disabled"` 等价），省略则取该 property 的默认值（不少开关默认 `true`，如 `area`、`icon`、`collapsible`、`grouping`、`closable`、`collapsed`、`arrows`、`visible`、`animated`；图表 `legend` 默认 `false`，写 `legend` 才显示图例）。**关闭默认 true 的开关不要写 `attr="false"`**（标准语义下它仍为真，IDE 也会提示非标准写法），请用 property（`el.closable = false`）或 Vue 绑定（`:closable="false"`）。核心基类仍保留把 `attr="false"` 规范化为关闭的历史兼容，但仅用于兼容旧代码，新代码不应依赖 |
| 尺寸 | `size: 'sm' \| 'md' \| 'lg'` |
| 状态 | `disabled`、`loading`、`readonly`、`required` 跨组件同名同义 |
| 事件 | `{component}-{action}`，如 `x-change`、`x-input`、`x-close`；载荷在 `event.detail` |
| 跨层命令 | 触发件（如 `x-button`）写 `command="名字"`，意图包成 `x-command` 向上冒泡，由**第一个认领它的祖先组件**接走（就近优先，内层认领后外层自动让路）：`x-form` 认领 `submit`/`reset`，`x-dialog`/`x-drawer` 认领 `close`；链上无人认领则退回页面原生 `<form>`，再没有就什么都不做。**命令只沿祖先链上传**，故触发件必须是目标组件的后代（把 footer 与 form 写成兄弟节点时 `submit` 就够不着 form）。发起方/接收方清单与扩展方式详见 [command.md](./command.md) |
| 插槽 | 默认插槽放主内容；图标场景提供 `icon-start` / `icon-end` |
| 样式定制 | 每个组件暴露 `::part(base/...)`，见各组件文档 |

## 主题定制

字体、尺寸、圆角、颜色、阴影等可全局定义与切换的风格维度，都由**设计令牌（CSS 自定义属性）**驱动。组件通过 `var(--xie-*)` 读取，自定义属性可穿透 Shadow DOM 继承，因此改写 `:root` 上的令牌即**全站实时联动**，无需任何 JS 逐个更新。

令牌分三层：`primitive`（原始调色板）→ `knob` 旋钮（6 个强调色 primary/secondary/success/warning/danger/info + 圆角/尺寸/字号/阴影强度）→ `derived` 派生（经 `calc`/`color-mix` 自动算出，组件消费此层）。

### 1. 预设档位（纯 CSS，零 JS）

在 `<html>` 上设 data 属性，各维度正交、互不干扰：

```html
<html data-xie-theme="dark" data-xie-radius="none" data-xie-size="compact" data-xie-shadow="strong"></html>
```

- `data-xie-theme`：`light` | `dark`
- `data-xie-radius`：`none` | `sm` | `md` | `lg` | `full`
- `data-xie-size`：`compact` | `default` | `comfortable`
- `data-xie-shadow`：`none` | `soft` | `strong`

### 2. 任意值（覆盖旋钮）

取色器、自定义 px 等，直接改旋钮令牌，派生层自动重算。每个强调色都会自动派生 `hover`/`active`/`soft`，并根据背景亮度**自动选取黑/白前景**保证可读：

```css
:root {
  --xie-primary: #6f42c1;   /* 主色，hover/active/soft 自动派生 */
  --xie-success: #0a7d43;   /* 成功色 */
  --xie-danger:  #c02626;   /* 危险色 */
  --xie-radius: 10px;       /* 圆角基准，0 = 直角 */
}
```

### 3. 可视化配置抽屉

内置 `<x-theme-panel>`（基于通用 `<x-drawer>` 的右侧滑入面板），调用 `show()` 唤出，选择即写入 `:root` 令牌，变化时派发 `x-theme-change`。面板支持为每个强调色选预设色卡或用取色器任意调，且配置**自动持久化到 localStorage**（刷新保持，“恢复默认”会清除）：

```html
<x-button onclick="panel.show()">打开主题设置</x-button>
<x-theme-panel id="panel"></x-theme-panel>
```

## 在框架中使用

组件都是原生自定义元素，框架侧不需要任何运行时包装层；官方另发两个**接入子包**把各框架需要的少量胶水收编进来：

| 子包 | 内容 | 运行时 |
|---|---|---|
| `@xie-work/xie-ui` | 主入口：注入令牌 + 注册全部 `x-*` 组件 | 全量产物 |
| `@xie-work/xie-ui/charts` | 图表附加子包：注册 `x-line-chart` / `x-bar-chart` / `x-pie-chart` / `x-sparkline` / `x-scatter-chart` / `x-funnel-chart` / `x-heatmap-chart` / `x-radar-chart` / `x-gauge-chart` / `x-combo-chart` / `x-treemap-chart`（自包含，手写 SVG + 图表基类） | 独立产物（124.28 kB / gzip 33.49 kB） |
| `@xie-work/xie-ui/vue` | `xDetail` / `onXDetail`（事件 detail 类型通道）+ `XTable` / `XTableColumn`（x-table 包装组件，模板里直接写 `#cell` 插槽）+ `mountIsland` / `unmountIsland`（底层组件岛胶水） | 极小（依赖应用的 vue） |
| `@xie-work/xie-ui/react` | TSX 里 `x-*` 标签与属性的 JSX 类型增强 + `XTable` / `XTableColumn`（x-table 包装组件，`cell` 回调直接返回 JSX）+ `mountIsland` / `unmountIsland`（底层组件岛胶水） | 极小（依赖应用的 react / react-dom） |

### Vue

Vue 3 原生支持自定义元素，需在编译配置中识别 `x-` 前缀：

```ts
// vite 插件配置
template: {
  compilerOptions: {
    isCustomElement: (tag) => tag.startsWith('x-'),
  },
}
```

配好后即可直接使用框架语法：

- **`v-model` 开箱即用**：表单控件（input / textarea / select / checkbox(-group) / radio(-group) / switch / slider / filter）在用户操作落定后于宿主补发原生样式 `input`/`change`，Vue 内置的自定义元素 v-model 据此工作；值被 `x-change` 监听者 `preventDefault()` 拒绝时，组件回滚并按回滚后的权威值重同步模型。约定两点：值型件发 `input`+`change`；布尔件（`x-switch` / `x-checkbox`）写 `type="checkbox"` 让 Vue 改走复选模型读写 `checked`。
- **对象/数组绑定直接给**：`:options="[{value,label}]` 这类绑定命中组件同名 property（camelCase 亦可），无需序列化成字符串。
- **事件 detail 类型免断言**（可选，来自 `@xie-work/xie-ui/vue`）：`xDetail(e)` 取类型化 detail，`onXDetail((d) => …)` 直接包回调；不引子包也能用，只是得手写 `(e as CustomEvent<T>).detail`。
- **Vue 组件进单元格（仅 x-table）**：`<x-dialog><MyVueComp/></x-dialog>` 这类 slot 通路零胶水；x-table 的 `<td>` 在 shadow 内生成，Vue 模板编译器跨不过去，官方子包提供 `XTable` / `XTableColumn` 包装组件，用 `#cell` 作用域插槽把 Vue 组件直接写进模板（岛的挂载与回收由包装层接管，`onUnmounted` 正常触发）：

```vue
<script setup>
import { XTable, XTableColumn } from '@xie-work/xie-ui/vue';
import StatusBadge from './StatusBadge.vue';
const rows = [{ host: 'web-01', state: 'online' }];
</script>

<template>
  <XTable :data="rows" :page-size="5">
    <XTableColumn field="host" title="服务器" />
    <XTableColumn field="state" title="状态">
      <template #cell="{ value, row, index }">
        <StatusBadge :kind="value" :row="row" />
      </template>
    </XTableColumn>
    <x-pagination slot="pagination" />
  </XTable>
</template>
```

没有 `#cell` 的列不接管，原生 `<template>` 插值 / `formatter` 通道照旧。模板 `ref` 可直接拿到 `el`（原生元素）与 `load / reload / setRows / clearSelection / selectRows / selectedRows / selectedKeys`。仅在裸 Web Component 里混用 Vue 组件时，才需要底层胶水 `mountIsland` / `unmountIsland` 配列的 `cell` / `cleanup` 钩子（包装组件内部也用它）。

### React

React 19+ 直接渲染自定义元素标签，非字符串 prop（`value` / `options` 等）自动走 DOM property；对象/数组 prop 在 React 18 会被字符串化，复杂数据请经 `ref` 设 property。TypeScript 项目再引一次接入子包（JSX 类型增强 + 表格包装组件 + 底层组件岛胶水），TSX 即可获得全部 `x-*` 标签与属性提示：

```tsx
import '@xie-work/xie-ui';        // 注册组件（运行时）
import '@xie-work/xie-ui/react';  // JSX 标签/属性类型（编译期）

<x-input value={v} clearable placeholder="名字" />
```

自定义事件不在 React 合成事件表里，用 `ref` + `addEventListener` 监听（宿主 `value` 恒为用户动作落定后的权威终态，含 veto 回滚），双向绑定自写 `useState` + 事件回写的小 hook：

```tsx
const el = useRef<HTMLElementTagNameMap['x-input']>(null);
useEffect(() => {
  const node = el.current!;
  const sync = () => setV(node.value);
  node.addEventListener('x-change', sync);
  return () => node.removeEventListener('x-change', sync);
}, []);
```

除 x-table 包装组件外，其余组件的「事件当 props 写」通用包装工厂仍在规划（P3，见 [plan.md](./plan.md)），当前按上述原生写法即可。

**React 组件进单元格（仅 x-table）**：根因与框架无关——x-table 的 `<td>` 在 shadow 内命令式生成，React 的声明树同样跨不过去。与 Vue 侧对称，子包提供 `XTable` / `XTableColumn` 包装组件，列的 `cell` 回调直接返回 JSX：

```tsx
import { XTable, XTableColumn } from '@xie-work/xie-ui/react';

<XTable data={rows} pageSize={5} onSort={(e) => console.log(e.detail)}>
  <XTableColumn field="host" title="服务器" />
  <XTableColumn field="state" title="状态" sortable />
  <XTableColumn
    title="状态标签"
    cell={({ value, row, index }) => <StatusBadge kind={String(value)} />}
  />
</XTable>
```

包装层自动把 `cell` 经 `mountIsland` 挂岛、`cleanup` 接 `unmountIsland`（内部 `createRoot` 封装并代维「容器→root」映射——React 的根句柄不像 Vue 实例藏在容器上，缺这张表 cleanup 拿到节点也卸不了），翻页 / 换数据 / 宿主移除时 effect cleanup 同步触发（x-table 先回收旧岛再生成新岛，存活岛数不会瞬时翻倍）。`mountIsland` / `unmountIsland` 仍导出为底层胶水，仅裸 Web Component 混用时才需手写。

### IDE 补全（属性 / 事件 / 插槽提示）

包里随构建附带两份 **IDE 元数据**（`dist/web-types.json` + `dist/vscode-html-custom-data.json`，由 `scripts/gen-ide-metadata.mjs` 从组件源码的 `static properties`、JSDoc 注释、事件派发点、`<slot>` 模板自动抽取），并在 `package.json` 以 `web-types` / `html.customData` 声明——**应用侧装包即生效，零配置**：

- **WebStorm / JetBrains**：Vue SFC、裸 HTML 里写 `<x-button>` 即有组件/属性中文说明、枚举候选（如 `variant="soft"`、图表 `effects` 的 `pulse` / `flow`）、默认值与布尔属性标准写法提示；事件、插槽同样补全。
- **VSCode / Volar**：内置 HTML / Vue 语言服务自动扫描 `html.customData`，同套数据生效。
- **React TSX**：走 `@xie-work/xie-ui/react` 的 TS 类型（见上节），不依赖元数据文件。

提示内容以组件 JSDoc 为准，组件加了属性注释后重新 `yarn build` 即同步进元数据。更完整的使用注意点（布尔属性、TS `querySelector` 类型、property 分工等）见文档站「指南 → 使用须知」页。

## 组件列表

| 组件 | 标签 | 状态 |
|---|---|---|
| Button | `<x-button>` | ✅ 已交付（M0，`command=submit\|reset\|close` 向上递交意图、由祖先组件认领，无需手写派发） |
| Switch | `<x-switch>` | ✅ 已交付（M0，二元开关：`<button role=switch>` 受控切换；FCCE form 关联（`name`/`required`，勾选才计入 FormData）） |
| Slider | `<x-slider>` | ✅ 已交付（M0，离散选项滑块，档位吸附拖动；已用于主题面板圆角/尺寸/阴影；FCCE form 关联（`name`，提交当前档位标签）） |
| Menu | `<x-menu>` / `<x-menu-group>` / `<x-menu-item>` | ✅ 已交付（M0，导航菜单三件套） |
| Tabs | `<x-tabs>` / `<x-tab>` / `<x-tab-panel>` | ✅ 已交付（P1，标签页三件套：`x-tabs` 按 `value` 一对一协调单选、`x-tab` 连接时自动挂 `slot=tab` 进卡条（同 x-dropdown-content 套路）、`x-tab-panel` 显隐由根挂/摘 `hidden`（内容惰性保留状态不丢）；`value` 程序化设置只同步不高亮不派发避回环，用户切换派发 `x-select`（detail:{value}）；`fill` 等分铺满、`tab disabled` 跳过；ARIA tablist/tab/tabpanel 齐备 + roving tabindex + ←→/↑↓/Home/End 键盘漫游即时激活；激活下划线 `::after scaleX` 动画不量几何） |
| Accordion | `<x-accordion>` + `<x-accordion-item>` | ✅ 已交付（P1，折叠面板：`x-accordion-item` 是「标题栏 + 可折叠内容」，`expanded`（反射）驱动 grid `0fr↔1fr` 高度自适应动画（复用 x-menu-group 经验，常驻内边距落在裁切区更内一层——放轨道项上会抬高 0fr 下限致收起回不了零、随状态跳变则动画起收帧突变）、标题区两段式（`label` 快捷单行省略 / `slot=header` 任意复杂呈现样式自控、图标也在其中自摆，不设专用 icon 插槽）、`disabled`；`x-accordion` 协调单开互斥（`multiple` 关闭互斥可同时展开），用户切换后派发 `x-change`（detail:{value,expanded,values}）、`getValues()`；程序化改 `expanded` 不触发互斥与事件；item 可脱离根单独使用） |
| Collapse | `<x-collapse>` | ✅ 已交付（P1，折叠区域：「触发钮 + 可折叠内容」的独立自由片段，与 accordion-item 分工——item 是自带分隔线、可被根收编单开互斥的「面板行」，本件容器不表态（无框无底零留白，外观交消费方/x-box 自理）不与任何根协调；折叠动画同走 grid `0fr↔1fr` 高度自适应（三层结构沿用 accordion 防坑结论）；`open`（反射）写它即开合，`label` 快捷 / `slot=trigger` 自定义两段式；`placement` top/bottom——bottom 把钮缀到内容尾部即「展开全文/Read more」形态（column-reverse 只翻视觉序，DOM/朗读序不变）；用户点钮派发 `x-change`（detail:{open}，程序化写不派发）、`toggle(force?)`；钮默认轻呈现（链接感文本+尖角，展开旋转 180°）；aria-expanded/controls + role=region，reduced-motion 瞬变） |
| Breadcrumb | `<x-breadcrumb>` + `<x-breadcrumb-item>` | ✅ 已交付（P1，面包屑：根单源下沉 `separator`（slash/chevron/none，chevron 吃内部已登记图标）并把末项回写 `current`（不可点 + `aria-current=page`）；`max-items` 收纳过长路径——首项与末项恒在、中间折成「…」挂到第一个被折叠项上，点它全展开并派发 `x-toggle`（「…」不占格，至少能合并两项才折）；`size` 只下发字号与间距；item 写了 `href` 即真链接（右键/新标签页等原生能力都在），点击先派发可取消 `x-select`（detail:{href,text}）——`preventDefault()` 即换前端路由，不写 href 退为占位锚（链接与文本共用一个 `<a>`，靠 href 有无可点，免拆二选一也不会出现两个无名 slot）；`nav` 地标 + role=list/listitem，格内文字单行不折字） |
| Carousel | `<x-carousel>` + `<x-carousel-item>` | ✅ 已交付（P1，轮播图：实现走**原生 scroll-snap**（滑轨 overflow-x:auto + 每张自声明 flex:0 0 100%，拖拽/触控板/惯性全免费，JS 只做翻页协调）；`value` 当前张序（不反射，写它即滚向该张，静态 attribute 也生效）；`loop` 无限滚动（首尾克隆哨兵 data-clone 不计张数，环绕/拖过端点都只挪一步、落定同位瞬移真张，哨兵 aria-hidden+inert；关则端点箭头置灰、自动播放停）；每张 `scroll-snap-stop:always` 快速甩动逐站停靠不跳张；`interval` 自动播放 ms（悬停/聚焦内部/页签隐藏暂停，移开恢复）；`arrows` 左右圆钮（缺省开，Boolean 缺省真值不落 attribute 故不反射、镜像成宿主 no-arrows 假标记供 CSS 消费——tabs 同款坑）；`indicator` dot/line/none；`next()/prev()/goTo(i)`；落定优先 scrollend（老浏览器退回 120ms debounce）取整回写并统一派发 `x-change`（拖拽/按钮/自动/程序化同一条路径）；无障碍全套（region+carousel 描述、每张自动「第 n 张共 m 张」、指示钮 aria-current）；reduced-motion 切张瞬移；高度由消费方给或张内容撑开；键盘不截←→防误伤张内横向内容；part=track/prev/next/indicators） |
| Pagination | `<x-pagination>` | ✅ 已交付（P1，分页独立件（为未来 x-table 的 `slot="pagination"` 内容源）：`total`÷`page-size` 内部算 `pageCount`，`page`（反射）单源；页码省略走 MUI 同款窗口算法（首尾恒在、当前页摆 `sibling-count` 格、够不着填「…」）；首/末页时上一步/下一步自动禁用，单页默认整体隐藏（`always-visible` 强常驻）；观感对齐 FlyonUI/daisyUI 口径：`variant` 三档 text 无框 ghost（缺省，悬停才上色、当前页实底主色）/ soft 淡底簇（当前页主色 soft）/ outline 描边；点页码/翻页派发可取消 `x-change`（detail:{page,pageSize,pageCount}，`preventDefault()` 即 page 回退），程序化写 page 只同步不派发避回环（x-tabs 同口径）；`next()/prev()`；`size` sm/md/lg 走宿主局部变量；**每页条数选择**——`page-size-options="10,20,50"`（数组 property 亦可）即在最左侧内嵌库内 `<x-select>` 列出候选，当前 `page-size` 不在表内会自动并入并排进升序位（不写候选即不显，选择器本身与库内 select 行为一致：点选即 `x-change` 可取消）；换档先派可取消 `x-page-size-change`（detail:{pageSize,page}，veto 则 select 回退选中值、page/pageSize 双双不动；成功才写 `pageSize` 并按 MUI 锚定换算 `page`（`floor((page-1)*old/new)+1` 夹紧，换档后首行尽量不变），且**不再补发 `x-change`**——同一次动作只一条事件），换算后页码窗口/省略号随之重算；候选文本变化即重灌 select 的 `options`（内嵌撞名：select 自身的 `x-change` 就地 `stopPropagation()`，veto 靠 `preventDefault()` 让 select 自己回退）；开了选择器即不再「单页自动隐藏」（`always-visible` 语义让位给常驻的条数档）；定宽 88px（够放三位候选 + 右侧 chevron 留位，防行宽随档位抖动）；`size` sm/md→select sm、lg→md，`disabled` 一并传导；当前页 `aria-current=page`、首/末双箭头暂不做（注册表无 chevrons-left，按「图标只收库内实际用到的」不新增）；part=nav/pages/sizes/size-select/prev/next/page/ellipsis |
| Tree | `<x-tree>` + `<x-tree-node>` | ✅ 已交付（M4，树形控件两件套：`x-tree` 是 `role="tree"` 壳，**DOM 嵌套即树结构**——不另存数据，异步晚到节点由 `slotchange` + MutationObserver 双保险自愈；`x-tree-node` 是「箭头 + 复选框（可选）+ 标题」节点行，`value` 缺省按文档序补 `t0/t1…`、`label` 快捷单行省略 / `slot=header` 任意复杂行（徽标/权限码/操作钮，点其中交互件不触发展开）、`expanded` 驱动 grid 高度动画、`disabled` 不参与联动聚合；根负责父子勾选联动 `checkable`/`cascade`（勾父全选后代、自底向上聚合半选，`getCheckedKeys(includeHalf?)` 一次拿「勾中 + 半选祖先」提交集、`setCheckedKeys()` 静默回填、`expandAll()/collapseAll()` 静默批量），事件 `x-change`（detail:{value,half,source,checked}）/`x-toggle`；roving tabindex 键盘导航（↑↓/→←/Home/End/Space/Enter）；节点可脱离根单独使用；part=tree/row/toggle/box/label/children） |
| Drawer | `<x-drawer>` + `<x-drawer-header>` / `<x-drawer-footer>` | ✅ 已交付（M0；快捷用法只给 `title`/`subtitle` 即自动生成带关闭按钮的头部（显式 header 时让位），footer 自动贴底、按钮写 `command="close"` 即可关本抽屉；与内容无分隔线；Esc 走与对话框共享的浮层栈，只关最上层） |
| ThemePanel | `<x-theme-panel>` | ✅ 已交付（M0，基于抽屉的右侧设置面板） |
| Icon | `<x-icon>` | ✅ 已交付（M0，仅收录本库内部组件实际使用的图标，不派生更多） |
| Typography | `<x-text>` | ✅ 已交付（M0，排版原子件：`variant` = title/subtitle/body/caption/muted，内部吃令牌、随主题联动） |
| Avatar | `<x-avatar>` | ✅ 已交付（M0，头像/标识方块：内容优先级 `src` 图片 > `text` 文字 > `name` 第一个字 > 占位图标；`shape`/`size`/`color`，加载失败自动回退，logo 的 mark 即复用本组件） |
| Badge | `<x-badge>` | ✅ 已交付（M0，徽标/角标：不塞内容即行内胶囊/圆点（独立态）、塞了子元素即浮到其四角（锚定态、带背景色环）；`value`+`max` 纯数字溢出折叠为 `${max}+`、`dot` 圆点、`show-zero`、`placement` 四角、`size` 三档、`color` 7 角色实底（default 中性反色）；锚定/独立由 slot 有无内容自动切换） |
| Status | `<x-status>` | ✅ 已交付（P1，状态灯：文档流里的小圆点常与文字并排（「● 在线」），与 badge 的角标 dot 分工明确；`color` 7 角色（default=currentColor 随上下文联动，`--_st-color` 逃生舱）、`size` xs/sm/md/lg（4/6/8/12px）；双动画轴 `pulse` 呼吸灯=活跃、`halo` 雷达波=强提醒（纯 CSS 可叠加，reduced-motion 自动静止）；`label` 写了才 role=img+aria-label，不写即 aria-hidden 纯装饰 |
| Spinner | `<x-spinner>` | ✅ 已交付（P1，旋转加载指示器：圆环缺一段匀速旋转，库里所有「等待中」视觉的收敛点（x-button 的 loading 内嵌即它）；`size`/`stroke`/`speed` 走宿主局部变量（纯数字补 px/s，缺省 1em/2px/.6s）、`color` 7 角色（default=currentColor 随上下文联动）、`label` 无障碍名（空则退为 aria-hidden 纯装饰）；`prefers-reduced-motion` 停转补成静态圆环；单一非角色色用 `--_sp-color` 逃生舱） |
| Tag | `<x-tag>` | ✅ 已交付（P1，标签：与 x-button 同源双轴 `variant`（soft/solid/outline/ghost）×`color`（7 角色，正交任意组合）+ `size` 三档；`round` 胶囊、`closable` 显关闭钮（点它派发可取消 `x-close`，组件不自删、由宿主决定移除）；纯展示件，文字过长省略号截断） |
| Chat Bubble | `<x-chat-bubble>` | ✅ 已交付（P1，聊天气泡：一条消息一个气泡，`side` 定收/发——start 缺省靠左、end 靠右并整行镜像（`row-reverse`，含头像落位与贴边）；三段结构 avatar / header（发送者名+时间）/ footer（送达状态，`read` 一键已读态：自动「已读 + success 色✓」，与 `footer` 文本可叠加作标签）全可缺席——`name`+`time` 快捷拼 header、`footer` 快捷放一行状态文本，同名 `slot` 有内容即整体覆盖快捷路径，空段自动不占位（slotchange+updated 双路 presence 幂等判定，静态解析期子件渐进挂入也收敛）；外观沿用 x-box/x-button 双轴范式 `variant`（solid/soft/outline/ghost，缺省 soft）×`color`（7 角色，缺省 default 中性面），两轴不互相窥探；方向感靠「面朝头像侧的上角收小圆角」（角圆差在任意底色下都成立；物理尾巴经多轮方案尝试后按用户决定整体移除，历史见 design.md）；行宽为内容宽且封顶宿主局部变量 `--_bubble-maxw`（缺省 80%），长文自动折行不撑破、`word-break` 兜底超长 URL、头像 `align-items:flex-start` 不随多行漂；图片/图集/附件等富内容不是 API 维度——往默认插槽自由组合原子件即可；part=row/avatar/header/bubble/footer） |
| Video | `<x-video>` | ✅ 已交付（P1，MP4 视频播放器：底层原生 `<video>` 只做美化与交互增强，不接管解码、不集成 HLS/FLV，无插槽；自绘影院风控制条（播放/进度拖动+悬停时间提示/时间/音量滑块+静音/倍速菜单 0.5x–2x/画中画/全屏）与状态层（中央播放键、缓冲 spinner、错误重试、手势 HUD）；手势：单击或触屏轻点播放暂停、双击或双点全屏、长按 300ms 按 `fast-rate`（默认 2x）加速松手恢复、触屏横滑调进度（实时拖动画面松手提交）、左半屏纵滑调音量、右半屏纵滑调亮度（`brightness` 0.2–1 CSS filter）、触屏轻点自行处理并屏蔽合成 click；全屏优先原生失败自动回退 CSS 伪全屏（`data-fullscreen="pseudo"`）；键盘 Space/K、←→/J/L ±5s、↑↓ 音量 ±10%、M/F、Home/End、Esc；播放中 2.5s 无操作控制条自动隐藏；错误遮罩+重新加载；事件 `x-play`/`x-pause`/`x-timeupdate`/`x-seek`(含 source)/`x-ended`/`x-volumechange`/`x-ratechange`/`x-fullscreenchange`/`x-error`；宿主镜像 data-playing/paused/ended/loading/error/muted/empty/fullscreen/idle/fast/gesture/seeking/pip；part=video/stage/surface/center/spinner/hud/error/controls/progress/play-button/mute-button/volume-slider/rate-button/pip-button/fullscreen-button/rate-menu） |
| Progress | `<x-progress>` | ✅ 已交付（P1，线性进度条：与 spinner 分工——知道完成度用它、只知道「在忙」用 spinner；`value` 0–100 越界自动夹紧，不写 value（或 `indeterminate`）即不确定模式小条扫动；`color` 7 角色、`size` 任意长度（纯数字按 px）轨道圆角随高度联动；填充条宽靠细粒度 style 绑定直写；`role=progressbar` + aria 全套，reduced-motion 停为静态半条；单色逃生舱 `--_pg-color`） |
| Radial Progress | `<x-radial-progress>` | ✅ 已交付（P1，圆环进度：x-progress 的圆形同族——占地小、中心能放内容，适合仪表盘/卡片角；画法 conic-gradient 扇形 + radial-gradient mask 抠环带，任意 size/thickness 组合零数学不依赖 SVG 周长；`value` 0–100 越界夹紧、环从 12 点方向上色，不写（或 `indeterminate`）即不确定转环；`color` 7 角色与 progress/spinner 同族，轨道余量色自动取主色 18% 淡染（`--_rp-track` 可覆写）；`size`（缺省 64px）/`thickness`（缺省 size/10）纯数字按 px；中心两段式：定值自动显百分比（tabular-nums 不抖宽），默认插槽放内容即整体覆盖；百分比经 `--_rp-pct` 变量细粒度直写不重渲；aria progressbar 全套，reduced-motion 停为静态半弧；part=base/ring/center） |
| CountUp | `<x-count-up>` | ✅ 已交付（P1，数字渐变：rAF 补间把数字从起点滚到目标（「打开页面从 0 涨上去」）；核心是监听 `value`——已起播后改值从画面当前值续滚不回 0，中途改目标也不回跳；`duration`/`easing`（linear/ease-out/ease-in-out）、`decimals` 缺省自动跟目标小数位、`grouping`+`separator` 千分位、`prefix`/`suffix`；`trigger` mount（缺省即挂即滚）/visible（首次进视口才滚，未知值按 mount 兜底）；`play(target?)`/`immediate(target?)` 可选目标一步到位（传参=先写 value 含反射）、`reset()` 退 0 不清起播态；落定派发 `x-finish`；tabular-nums 不抖宽、reduced-motion 直落 |
| Timeline | `<x-timeline>` + `<x-timeline-item>` | ✅ 已交付（P1，时间线两件套：容器协调流向/首尾线段淡出/左右交替与全局 dot-color/line-color（项同名属性可覆盖），item 是「节点列 + 时间标签 + 任意内容体」；线段由节点列 `::before/::after` 自绘（不像 flyonui 靠用户手插 `<hr>`），首项无上半段、末项无下半段由容器下发 `data-tl-first/last` 单源标记；`orientation` vertical（缺省）/horizontal（节点横躺内容上方，下发 `data-tl-orient`）；`alternate` 一行开启——容器对各项轮流指派 `side=start/end`，全体统一三列中轴布局保证中轴同一 x（两列/三列混排会错位断线，故下发 `data-tl-alt` 给所有项）；`line-color` 语义 = 本节点「之前」那段线的颜色，下一项的 line-color 同时接管上一项的下半段，同段线两端始终同色；色值走全库 7 角色（primary/success…）；缺省线色比主题边框再淡一档（color-mix 55%），线段与节点间恒留 3px 呼吸空隙不贴死；节点三态互斥靠 CSS：缺省光晕+大核心小圆点、`icon` 只换 glyph 体量与点档一致、`slot=icon` 放 x-avatar 等覆盖节点本体（presence 回写宿主假标记 `has-icon-content` 隐光晕）；`dot-color` 7 角色驱动节点色、`time` 内容上方 muted 小字（缺省整行 hidden）；内容体结构不预设（要卡片壳可自行用 x-box 包裹），脱离容器单独用也成立（缺省垂直、线段画满）；role=list/listitem，part=base/node/content/time，定制变量 `--_tl-color`/`--_tl-line`/`--_tl-line-below` |
| Flex | `<x-flex>` | ✅ 已交付（M0，弹性布局原子：`direction`/`align`/`justify`/`wrap`/`inline`/`gap`（令牌别名）） |
| Box | `<x-box>` | ✅ 已交付（M0，通用视觉容器（表面件）：外观沿用 Button 双轴范式 `variant`（ghost 缺省全透明/solid/outline/soft）×`color`（7 角色，两轴正交——写 color 不反推 variant，要实底卡面显式 `variant="solid"`）；`width` full 横向充满父元素/fit 只包住子元素；`padding`/`radius` 吃令牌别名或任意长度、`shadow` 三档、`hoverable` 悬停浮起可点暗示；外观全落宿主本身（shadow 只留 slot），直接 CSS 覆写无需 part；只管面不管排布（x-flex）与骨架（x-container）） |
| Container | `<x-container>` | ✅ 已交付（M0，应用外壳：header/sidebar/main/footer + 桌面侧栏折叠为窄栏 `rail`（菜单项有 `slot="icon"` 显图标，无图标由 x-menu-item 自动以标签前两字符短标签徽标兜底、可用 `abbr` 自定义），rail 单源下沉给 logo/menu；宿主宽度窄于 `mobileBreakpoint`（默认 768）时切为单列 + off-canvas 抽屉（`sidebarOpen` / 汉堡钮 / 遮罩 / Esc / 焦点陷阱 / `closeOnSelect`），抽屉内始终完整菜单、回到桌面恢复原 rail；`collapsible` 默认显内置触发钮，关闭写 `el.collapsible = false`（Vue 用 `:collapsible="false"`；也可 `toggleRail()` / `toggleSidebar()` 命令式切换）；**高度约定**：宿主 `height:100%` 吃满父元素（需祖先给确定高，如 `html,body{height:100%}`），内部 `minmax(0,1fr)` 把中间行锁在剩余空间、溢出全交给 main/侧栏内部滚（不外溢产生整页滚动条）；两处滚动条 `scrollbar-gutter:stable` 预留轨道槽防抖动 + 细窄主题化样式） |
| Divider | `<x-divider>` | ✅ 已交付（P1，分割线：横（默认）/`direction=vertical` 纵，纵线 `align-self:stretch` 吃 flex 父项高；可选文字—往默认插槽放内容即断线，`label-placement` start/center/end；`dashed` 虚线用 background 渐变平铺画段（不用 border-style:dashed，两段相位不连续）；线色吃 `--xie-color-border` 随主题联动） |
| Draggable | `<x-draggable>` | ✅ 已交付（拖动容器：按住整容器或 `handle` 把手拖动改变位置（`x`/`y` 位移，程序化写不派发）；宿主 relative 流内偏移 / `fixed` 视口定位，位置走内联 `--_x`/`--_y` 驱动 left/top（不用 transform，避免生成 fixed 包含块钉住内部浮层）；`axis` both/x/y 锁轴、`grid` 网格吸附、`bounds` 约束（viewport/parent/选择器，拖拽中夹紧且程序化越界/resize 自动 re-clamp）、`threshold` 启动阈值防误触；无 handle 时自动排除交互元素与 `[data-drag-ignore]`，有 handle 时只从把手起拖；pointer capture + window 监听跟手，Esc/pointercancel/失焦取消并还原起点、拖完拦一次误触 click；事件 `x-drag-start`（可取消）/`x-drag`/`x-drag-end`，`dragging` 只读、`reset()`；不带面板外观（配 x-box 组合）） |
| Sortable | `<x-sortable>` | ✅ 已交付（排序容器：直接子元素即可拖动重排，同 `group` 容器间可互相拖入/拖出；原项留流内当占位（半透明虚线框），克隆 fixed 幽灵跟手（inert/去 id/放大阴影），兄弟换位走 FLIP `translate`（不碰 transform）+ 松手幽灵动画落回占位，`duration` 可关且尊重 reduced-motion；`group` 空=仅自身排序、非空相同=跨容器，指针按矩形命中目标（嵌套取最小），`direction` auto 按几何识别单列/单行/多行网格或显式 vertical/horizontal，`handle` 把手过滤、`threshold` 起拖阈值、`disabled` 禁拖且拒收；子项 `[data-sort-ignore]` 不参与排序、item 内部自动排除交互元素与忽略区（item 自身可交互仍可整项拖起），嵌套 x-sortable 由内层处理；Esc/pointercancel/失焦/源容器禁用或移除取消并带 FLIP 还原原位，拖完拦一次误触 click；事件 `x-sort-start`（可取消）/`x-sort-change`/`x-sort-end`（detail 含 item/from/to/fromIndex/toIndex/moved/canceled），拖拽中源容器 `data-sort-active`、命中目标 `data-sort-over`、被拖项 `data-sort-dragging`） |
| Animation | `<x-animation>` | ✅ 已交付（P1，动效包裹件：把任意内容包进去即按预设运转，与外观件职责正交；`name` 九预设 spin/flip-x/flip-y(3D 透视内置)/pulse/float/bounce/jelly/shake/wobble，连续档缺省 infinite、抖动档缺省 1 轮；`duration`/`delay`/`easing`/`iterations` 自由值覆盖预设档（命令式同步 CSS 变量）；`trigger` always/hover/click（click 重放是全局唯一 JS 点：摘类→回流→挂回）；`pause` 定格当前帧、`block` 切 display；动画落 shadow 内 .fx 包裹层而非宿主（@keyframes 只被同 tree scope 元素引用）；reduced-motion 一票否决含 hover/click 门控；part=fx） |
| Logo | `<x-logo>` | ✅ 已交付（M0，品牌标识：mark 复用 x-avatar，`mark`/`src`/`title`/`subtitle`，rail 窄栏只显首字母；窄栏折叠/展开动画期文字不换行、随轨道宽被平滑裁切（不瞬时报出多行致行高跳动）） |
| Input | `<x-input>` | ✅ 已交付（M0，单行输入：内包原生 input；`variant`(outline/filled/flush) × `color`(6 角色) 双轴 + `size`，`clearable`/`show-password` 显密切换/`show-count`/前后缀插槽；逐字符 `x-input`、提交 `x-change`（可取消回退）；FCCE form 关联（`name`，required/type/maxlength 镜像内层原生 validity）） |
| OTP | `<x-otp>` | ✅ 已交付（P1，多格代码输入：结构模板 `format` 单源定义一切——`#`数字格/`A`字母格/`*`字母数字格，其余字符渲染为分隔符；验证码 `######`、激活码 `****-****-****`、IP `###.###.###.###` 同一机制；键入即跳格，段中敲出后随分隔符直接跳下一段（短段 IP 1.1.1.1 自然输入）；粘贴按模板对齐分发；`value` 非空段以分隔符连接、空段不计；逐字符 `x-input`、填满派发可取消 `x-change`（veto 回滚末字符）；v-model 桥（键入靠内层泄漏、落定自补 change）+ FCCE（required 验填满）；`mask` 遮显/`uppercase` 归一/`size` 三档；首格 one-time-code 吃系统验证码自动填充） |
| Textarea | `<x-textarea>` | ✅ 已交付（M0，多行文本域：与 Input 同源事件模型 + `variant`×`color` 双轴，`autosize`/`max-rows` 自适应高度、`resize`、`show-count`；FCCE form 关联） |
| Checkbox | `<x-checkbox>` / `<x-checkbox-item>` / `<x-checkbox-group>` | ✅ 已交付（M0，复选框三件套：原子/带文字项/容器；`shape`×`color` 双轴 + `indeterminate` 三方态；group 条件下沉公共属性、`min`/`max` 数量约束、聚合 `x-change`；本库首个 FCCE form 关联） |
| Radio | `<x-radio>` / `<x-radio-item>` / `<x-radio-group>` | ✅ 已交付（M0，单选框三件套：与 Checkbox 同源，互斥由 group 维护（跨 shadow 无法靠原生同名），`value` 以字符串聚合；FCCE form 关联） |
| Select | `<x-select>` | ✅ 已交付（M0，下拉选择：自绘弹层 listbox（吃全局令牌、选中打勾、不足向上翻转），触发件右侧常驻一枚 `chevron-down` 展开指示（`::part(chevron)`，开弹层翻转 180°）+ 键盘导航（↑↓/Home/End/Enter/Esc）；`multiple` 多选（选中不关弹层、`values` 数组、同名多项进 FormData）；`filterable` 可搜索（触发件为可键入 input，键入派发 `x-search` 抛关键词，组件不内置过滤、由开发者筛后回设 `options`；远程场景 `delay` 防抖事件派发（不防回显）、`loading` 弹层 spinner 等待态顶掉旧列表，请求竞态/取消仍归开发者）；选项来自 light DOM `<option>` 或 `options` 数组；`placeholder`/`variant`×`color`；FCCE form 关联；弹层刻意不复用 `<x-popover>`——本件是 combobox（焦点留触发件 + `aria-activedescendant`），与 popover/dropdown 的 dialog/menu 焦点陷阱是两套模型） |
| FileUpload | `<x-file-input>` | ✅ 已交付（文件选择/上传：隐藏原生 file + 自绘按钮；`accept`/`multiple`（多次选择/拖入累积成列表、逐项移除）/`drag` 拖拽选择区（accept 过滤，被拒派发 `x-reject`）/`thumbnail` 缩略图列表（图片 objectURL，点击经 x-dialog 弹窗放大预览）；`files`/`items` 只读、`reset()`/`removeItem()`/`retry()`；`upload` 回调（property）驱动独立上传——选中即逐项自动上传（进度/失败重试/中止），上传中或失败以 FCCE `customError` 拦住表单提交，全部成功后 `urls` 即表单值（x-form 也取 URL 而非原始 File）；未配置 `upload` 时选中文件以 `name` 计入 FormData） |
| Filter | `<x-filter>` / `<x-filter-item>` | ✅ 已交付（M0，筛选器：单选 chip 行，观感复用 x-button（未选 soft、选中 solid、重置钮 solid）；选中项保留、其余横向折叠退场（grid 0fr→1fr 动画 + inert）；行尾 × 重置钮展开；`value` 聚合、可取消 `x-change`；`color`/`size`/`disabled` 下沉；刻意不做 form 关联（视图过滤用） |
| Form | `<x-form>` / `<x-form-item>` / `<x-form-footer>` | ✅ 已交付（M0，表单三件套：正交布局（`layout` 管输入项纵排（默认）/横排换行；`label-position` 管 label 在上/在左，默认 left，与 layout 无关；`label-width` 不写时自动测量最宽 label 回填对齐，`label-align` 管文本对齐；`gap` 间距默认 20px；`columns`=N 等宽 grid 列根治长短不齐（文本类控件拉满格宽，纵向可用双列表单）；footer `align` + `label-offset`，且无条件通栏沉底不参与流向）；字段统一在 x-form-item 声明（label/name/required/help，`name` 为权威绑定键强制下沉给控件）；x-form 统一遍历「最外层」控件、按公开值面聚合 `values`/`formData`（表单归属不跨 shadow，slot 进来的控件 `new FormData()` 收不到，故手动收集；控件自带 FCCE 仍在，直接放页面原生 form 可自动计入），`validate`/`submit`/`reset`/`setValues`，可取消 `x-submit`；校验以控件原生约束为底层（required/type/pattern），叠加函数式自定义规则 `validate(rules?)`——rules 为「字段名→断言函数」（返回 `true/undefined` 通过、非空字符串即错误消息，第二参拿整表单 `values` 做跨字段、可异步），`validate()` 统一返回 `Promise<boolean>`；提交入口不写监听——footer 里 `<x-button command="submit"|"reset">` 即就近交给本 form 认领（footer 须在 `<x-form>` 内：命令只沿祖先链上传）；`disabled` 显式下发各控件） |
| Dialog | `<x-dialog>` + `<x-dialog-header>` / `<x-dialog-footer>` | ✅ 已交付（M0，与抽屉同模式的居中浮层：遮罩 + 面板、Esc 关闭、滚动锁（与抽屉共享计数与 Esc 栈，一次 Esc 只关最上层）；快捷用法只给 `title`/`subtitle` 即自动生成带关闭按钮的头部（显式 header 时让位）；`el.closable = false`（Vue `:closable="false"`）一次性禁用遮罩点击/Esc/关闭按钮三条路径（footer 里的 `command="close"` 与 `hide()` 照旧可用）；`width` 默认 480px，内容超高只有中部滚动、header/footer 常驻） |
| Toast | `<x-toast>` | ✅ 已交付（M0，轻提示容器：页面挂一个 `<x-toast>`（不占布局）、调 `add(文本, opts)` 即在其内堆叠；不锁滚动/不拦操作、`pointer-events` 只落条上；`color` 语义色自动配图标、`duration` 自动关（hover 暂停）、`closable` 手关、`placement` 六向（四角+顶/底居中）、`max` 堆叠上限；每条关闭前派发可取消 `x-close`；内容仅纯文本） |
| Alert | `<x-alert>` | ✅ 已交付（P1，警告提示：toast 的常驻版，页面内联不自消失；双轴 `variant`（soft 淡底/solid 实底）×`color`（7 角色）；图标名跟随 color 自动配（与 toast 同表，default/primary 无图标自动收起）、`el.icon = false`（Vue `:icon="false"`）可关；`title` 属性起标题层 + 默认插槽放富内容；`closable` 派发可取消 `x-close` 组件不自删（与 x-tag 同契约）；`role=alert` 出现即播报） |
| Tooltip | `<x-tooltip>` | ✅ 已交付（M0，文字提示：包裹触发内容（同 x-badge 锚定态的包裹结构）、悬停/聚焦弹一枚深色小气泡；`content` 纯文本（空则不弹）、`placement` 四向、`delay` 显示延时（默认 150ms）、`open` 强制常开；气泡 `pointer-events:none` 不拦操作、shadow 内 absolute 定位（会被祖先 overflow 裁剪、与 x-select 同取舍）；反色实底随主题联动） |
| Popover | `<x-popover>` | ✅ 已交付（P1，气泡卡片：包裹结构（默认插槽触发件 + `slot=content` 面板内容），面板为 shadow 内 `position:fixed` 实底卡片（不受祖先 overflow 裁剪），坐标由 `core/anchor.ts` 按 `placement` 四向算出（主轴空间不足自动翻转、交叉轴居中后视口夹紧）；`trigger` click/hover（hover 移开 150ms 延时收、不设陷阱）；click 模式吃 P0-1 基建：打开即聚焦、Tab 锁面板内、关闭归还来源，Esc 走全局浮层栈只关最上层，面板外 pointerdown 即关；滚动/缩放跟随重定位；`show()/hide()/toggle()` 与反射 `open` 等价；认领 `close` 命令） |
| Dropdown | `<x-dropdown>` + `<x-dropdown-content>` | ✅ 已交付（P1，下拉菜单：x-popover 的菜单化子类（只覆盖四个旋钮：起边对齐、面板 minWidth 跟触发件宽、点内容行即关、haspopup=menu），开合/Esc 栈/外部点关/焦点归还/fixed 落位零重复实现；菜单行用配套部件 `<x-dropdown-content>` 归组（自动挂 slot="content"、默认纵排铺满，行与触发件不再平铺成兄弟；轻量也可直接多元素挂 slot="content"），点行派发 `x-select`（detail:{item} = 被点的行）；超高 320px 滚动） |
| ContextMenu | `<x-context-menu>` + `<x-context-content>` + `<x-context-item>` | ✅ 已交付（右键菜单：x-popover 的「跟手」子类——与 dropdown 的分野只在锚点，覆写 `anchorRect()` 把锚点换成右击处的**零尺寸虚拟锚点** + `anchorGap=0`，翻转/夹紧照旧由 `core/anchor.ts` 兜；宿主区域整体就是触发面（默认插槽），不开了 `for` 选择器也不开 `showAt()` 双轨；`closeOnScroll=true`（指针锚点跟随无意义，对齐原生右键菜单）、焦点陷阱**范围收在面板**（`trapScope()`，不把宿主正文区的控件纳进 Tab 环）；**可取消的 `x-open`**（detail:{x,y,target,originalEvent}）是动态菜单唯一入口——先派发后落位，开发者按 target 同步改行不会二次跳动，`preventDefault()` 即本次不弹；`disabled` 则完全不介入（不弹也不压原生菜单）；行件语义自洽：`x-select` 的 `detail.item` 恒为 `<x-context-item>` 本体（value/label/note/color/disabled + slot=icon；`note` 是右侧弱化备注（纯展示、不绑按键），`color` 走全库七档语义色轴），`role=menu`/`role=menuitem` 由容器与行件自带；子菜单/级联与面板内 ↑↓ 漫游未做（见 plan.md） |
| Table | `<x-table>` + `<x-table-column>` | ✅ 已交付（M4，数据驱动：`x-table-column`（不可见配置件：field支持a.b.c点路径/title/width/align/sortable/visible + `formatter`）声明列、`data` 喂行，根在单一 shadow 内命令式交叉渲染 thead/tbody；**本地/远程双模式**——`data=` 本地内切页、`load(url|fn, params?)` 远程受控（自动注入 page/pageSize/sort 参数、回填 rows/total、`reload()` 保页重取、`__seq` 防翻页竞态、失败/取消保留旧视图）；事件 `x-load`(可取消)/`x-loaded`/`x-load-error`/`x-page-change`(可取消)/`x-page-size-change`(可取消)/`x-sort`(可取消)/`x-selection-change`(可取消)；**分页 wiring**——放 `<x-pagination slot="pagination">` 即自动双向接线（单向下发 total/pageSize/page、接住翻页转可取消 `x-page-change`、接住换每页条数转可取消 `x-page-size-change`（分页自身那条同名事件由表就地吞掉转译，外层一次动作只收到一份））；**排序**——`x-table-column sortable` 表头点击/键盘循环 none→asc→desc、`sortBy/sortDir` 反射，本地排全量再切页、远程注入参数重取；**行选择**——`selection=single|multiple` 自动追加选择列（`x-checkbox`，控件 pointer-events:none 点整行即选）、`row-key` 定身份令选中跨页/跨重取保持、`selectedRows/selectedKeys` 只读 + `clearSelection()/selectRows()`（均不派发）；**三态**——`loading` 叠 spinner 浮层、`error` 失败态（保留旧数据不清屏）、空态，各可投 `slot=loading/empty/error` 自定义面板；**外观**——缺省即外框+内边距+行间虚线分隔、表头大字加粗、悬停行浅底；`bordered` 行间实线/`density=default|compact|loose` 行高密度/`sticky` 固定表头（:host flex 列 + .scroll flex 项，宿主限高即吸附可滚），纯 CSS 反射属性驱动；**富单元格（template + cell 工厂双通道）**——列内放原生 `<template>` 每行克隆+插值 `{{value}}/{{index}}/{{row.a.b}}`（文本与属性）；列 property `cell` 工厂每行返 Node/字符串/null，动态逻辑与框架组件岛入口（叫 cell 不叫 render 是避开基类模板方法；优先级 cell > template > formatter > 原值，配 `cleanup` 在重建丢弃旧格前/宿主移出文档时回收卸载防泄漏）；模板/节点里的组件正常升级吃主题；行选择开启时格内交互件点击豁免行选中；**框架接入**：官方子包提供 `XTable` / `XTableColumn` 包装组件（Vue `#cell` 作用域插槽 / React `cell` 回调），自动管理组件岛生命周期，原生 HTML 仍走 template/cell 通道） |

### 图表子包（`@xie-work/xie-ui/charts`）

自包含附加子包，零第三方依赖（手写 SVG 渲染），沿用同一套设计令牌、`::part` 与 dark 主题；数据统一走 property（`labels` / `series` / `data` / `items` / `ranges` / 树图 `data`），交互统一为悬停浮层 + 点击派发 `x-select`。所有带图例的图表（Line / Bar / Pie / Scatter / Heatmap / Radar / Combo / Treemap）中 `legend` 均默认关闭：不写不显示，仅显式写 `legend` 属性或设 `legend=true` 才显示图例；不再有“多系列自动显示图例”的默认行为，热力图对应右上角连续色阶条。

**底层规则——常驻标注**：Line/Bar/Pie/Scatter/Funnel/Heatmap/Radar/Combo/Treemap 支持 `values` 常驻显示数值（不依赖悬停），统一由 `core/label.ts` 画宽度估算与碰撞避让，`formatter` property 同时作用于常驻标注与 tooltip 文本；饼图采用「弧边 → 径向外延 → 水平引导线 → 名称/数值两行」外置标注，自动分侧推挤并预留半径；漏斗图在阶段中心常驻名称与可选数值（阶段够高时拆两行）；散点图在点上方放 Y 值并在冲突时跳过；热力图在单元格中心放数值并按强度自动切换白色/前景色；雷达图在顶点沿径向外侧放置数值并预留轴名与刻度避让盒；柱线组合图同时标注柱顶与折线点（LabelPlacer 避让）；矩形树图在叶子内按格子尺寸裁切名称与数值占比；仪表盘中心固定显示当前值与名称（非 `values` 开关，默认插槽可接管）。**底层规则——动效体系**：统一生命周期（入场 / 氛围 / 轮播 / 交互），属性 `animated`（总开关）、`effects`（空格名单，内置 `flow` 流动 / `pulse` 脉冲；flow 覆盖折线流光、柱体扫光、扇区/漏斗/雷达高光、热力单元格/树图叶子扫描与仪表盘进度弧高光，pulse 覆盖各图焦点双环/矩形锚点，仪表盘脉冲端点圆点、树图脉冲最大叶子矩形）、`cycle` + `cycle-interval`（逐节点轮播并切换锚定提示，悬停暂停、离屏/页面隐藏自动停、reduced-motion 全停；仪表盘不支持轮播，仅入场与氛围动效）；时间节奏由 CSS 令牌 `--xie-chart-duration` / `--xie-chart-duration-fast` / `--xie-chart-easing` / `--xie-chart-stagger` / `--xie-chart-flow-duration` 控制；扩展三层：① 覆写令牌 / `::part()` / `.chart-line` `.chart-bar` `.chart-bar-h` `.chart-slice` `.chart-point` `.chart-funnel` `.chart-cell` `.chart-radar` `.chart-gauge` `.treemap-leaf` `.data-label` 等类名；② `registerChartEffect(name, factory)` 注册自定义氛围效果（与内置效果同一注册表与自动清理）；③ 继承 `XChartElement` 覆写 `drawChart` / `cycleLength` / `showCycle` / `clearCycle`。

| 组件 | 标签 | 状态 |
|---|---|---|
| Line Chart | `<x-line-chart>` | ✅ 已交付（折线/面积/平滑曲线：`labels` + `series`（或 `data` 简写），写 `legend` 显示图例，空值断线、`null` 跳过连点；单调三次平滑不过冲，圆角线帽/节点可关；横向网格与 nice 刻度（万/亿压缩）；支持 `stacked` 堆叠（正负分别累加、面积盖在上一层之上）与 `step` 阶梯折线；悬停吸附最近分类显示浮层、点击派发 `x-select`；`values` 常驻数值标注（LabelPlacer 避让）+ `formatter`；`animated`/`effects`（flow/pulse）/`cycle`/`cycleInterval` 节点轮播切换；`height`/`label`/`area`/`smooth`/`dots`/`grid`/`legend`/`stacked`/`step`；part=base/legend/plot/svg/empty/tooltip/value-label） |
| Bar Chart | `<x-bar-chart>` | ✅ 已交付（柱状图：`labels` + `series`/`data`，支持分组与 `stacked` 堆叠、正负值双向绘制（负值向下且圆角落底）、零基线、圆角柱顶自动夹紧；`horizontal` 切换横向条形图（分类在左、数值刻度在底、竖向网格、柱端外侧标注）；分类带宽自适应、组宽封顶 56px；悬停整组高亮带 + 浮层逐系列列值、点击派发 `x-select`；`values` 常驻标注（分组逐柱/堆叠总量）+ `formatter`；`animated`/`effects`（flow 扫光（含横向）、pulse 最高柱脉冲）/`cycle` 分类轮播；`height`/`label`/`stacked`/`horizontal`/`grid`/`legend`；part=base/legend/plot/svg/empty/tooltip/bar/value-label） |
| Pie Chart | `<x-pie-chart>` | ✅ 已交付（饼图/圆环图：`items`（或 `data` 别名）= `{ label, value, color? }[]`，`donut` 开启圆环并支持默认插槽居中展示汇总；`rose` 切换玫瑰图（等角扇区、半径按 √(value/max) 映射）；扇区间留极细间隙，单扇区贴合整圆；value ≤ 0/非有限自动忽略，全无效空态；悬停高亮当前扇区并淡出其余、浮层显数值与占比，点击派发 `x-select`（detail 含 `percent`）；`values` 外置折线引导线标注（名称 + 数值/占比，两侧推挤避让）+ `formatter`；`animated`/`effects`（flow 绕圈高光）/`cycle` 扇区轮播；`height`/`label`/`donut`/`rose`/`legend`；part=base/legend/plot/svg/empty/center/tooltip/slice/leader/value-label） |
| Sparkline | `<x-sparkline>` | ✅ 已交付（迷你趋势图：缺省高 56px，无坐标轴/图例/浮层，适合表格单元格与卡片；`data`/`series`（取首个系列），`area` 面积渐变、`smooth` 平滑、`color` 指定线色，末点自动强调；点击按横坐标吸附最近数据点派发 `x-select`；`animated`/`effects`（flow 流光 / pulse 末点脉冲，不提供 values/cycle 轮播）；`height`/`label`/`area`/`smooth`/`color`；part=base/plot/svg/empty/line/area/dot） |
| Scatter Chart | `<x-scatter-chart>` | ✅ 已交付（散点/气泡图：`series`（多系列，`{ name?, data: { x, y, size?, label?, color? }[], color? }[]`）或 `data` 简写；x/y 双数值轴各自 nice 刻度与网格；`size` 有值时 √ 映射为气泡半径（3.5–18px 自适应），否则普通散点；悬停按距离阈值命中最近点显示 `.hover-ring` 与浮层（系列 / X / Y / 大小），点击派发 `x-select`；`values` 点上方常驻 Y 值（LabelPlacer 冲突跳过）+ `formatter`；`animated`/`effects`（flow 点阵扫描、pulse 各系列最高点）/`cycle` 展平所有点轮播；`height`/`label`/`grid`/`legend`；part=base/legend/plot/svg/empty/tooltip/point/value-label） |
| Funnel Chart | `<x-funnel-chart>` | ✅ 已交付（漏斗图：`items`（或 `data`）= `{ label, value, color? }[]`，value ≤ 0 或非有限自动忽略；有效阶段按等高分带连续梯形（上沿当前宽、下沿衔接下一段）按 `value/max` 归一化；阶段中心常驻名称，`values` 且阶段够高时拆成名称 + 数值/占比两行；`formatter` 的 ctx 带 `percent`；悬停高亮当前阶段并淡出其余、浮层展示数值 / 占比 / 转化率（相对上一阶段），点击派发 `x-select`（detail 含 `percent`）；`animated`/`effects`（flow 高光顺层错峰）/`cycle` 阶段轮播；`height`/`label`/`values`/`formatter`；part=base/plot/svg/empty/tooltip/stage/value-label） |
| Heatmap Chart | `<x-heatmap-chart>` | ✅ 已交付（热力图：`labels`（列）+ `rows`（行）+ `data`（行优先二维矩阵 `(number|null)[][]`，null / 非有限值渲染为 `.heat-empty` 空格并跳过交互与轮播）；数值按 min–max 归一化为强度，统一 `color` 色相叠加 0.14–1 透明度（`color` 支持语义角色 / `--变量` / 任意 CSS 颜色），右上角绘 `linearGradient` 连续色阶条与极值刻度；`values` 单元格中心常驻数值（按强度自动切换白/前景色，宽高不足跳过）+ `formatter`；行/列轴标签按可用空间自动步进与裁字；悬停高亮 `rect.heat-hover` 描边并浮层展示「行 · 列」+ 数值，点击派发 `x-select`（detail.item 含 row/col/rowIndex/colIndex/value）；`animated`/`effects`（flow 非空单元格错峰扫描高光、pulse 最高值单元格矩形脉冲）/`cycle` 行优先有效单元格轮播；`height`/`label`/`legend`；part=base/plot/svg/empty/tooltip/cell/value-label） |
| Radar Chart | `<x-radar-chart>` | ✅ 已交付（雷达图：`labels`（维度，从 12 点顺时针，至少 3 个）+ `series`（`{ name?, data: (number|null)[], color? }[]`）或 `data` 简写；全系列最大值经 `niceScale(0, max, 4)` 定量程，绘制多边形网格环（最外环 `.outer`）、辐条、12 点轴刻度与外围轴名；`area`（默认 true）控制半透明填充面 `path.chart-radar`，轮廓恒为 `path.chart-radar-line`，有限值顶点画 `.radar-point`；`values` 顶点外侧常驻标注（LabelPlacer 预留轴名/刻度并冲突跳过）+ `formatter`；悬停命中最近顶点（阈值 16px）显示 `.hover-ring`、其余系列 `.dim` 淡出，浮层展示维度 / 系列 / 数值，点击派发 `x-select`（detail 含 seriesIndex/seriesName）；`animated`/`effects`（flow 多边形高光、pulse 各系列峰值顶点）/`cycle` 展平有效顶点轮播；`height`/`label`/`legend`；part=base/legend/plot/svg/empty/tooltip/area/line/point/value-label） |
| Gauge Chart | `<x-gauge-chart>` | ✅ 已交付（仪表盘：240° 开口圆弧（150°→390°），由底轨、阈值分段底弧、刻度、进度弧与端点圆点组成，中心绘制当前值与名称（有默认插槽内容时由插槽接管中心并隐藏 SVG 数值）；`value`/`min`/`max`（量程非法进入空态，超界进度夹紧）、`unit`/`caption`、`ticks`（2–12）、`color`；`ranges` property 阈值分段 `[{ to, color?, label? }]` 按序从 min 连续分段，当前值取首个 `value ≤ to` 的区间决定进度色，底弧低透明度示意，tooltip 追加区间名；`formatter` 同时作用于中心数值与 tooltip；使用 `core/path.ts` 的 `arcPath`；悬停弧段（径向环带 + 极角命中）浮层展示当前值/占比/区间，点击派发 `x-select`（detail 含 `percent` 与 `item`）；`animated`（进度弧描边绘制）/`effects`（flow 进度弧高光、pulse 端点圆点），不支持 `cycle`；`height`/`label`；part=base/plot/svg/empty/center/tooltip/track/range/arc/value-label） |
| Combo Chart | `<x-combo-chart>` | ✅ 已交付（柱线组合图：`labels` + `series`（`{ name?, type?: "bar"|"line", axis?: "left"|"right", data: (number|null)[], color?, smooth?, area? }[]`）或 `data` 单柱简写；左右数值轴各自 `niceScale`（含 0 基线，一侧无系列时借用对侧量程），网格线优先取左轴刻度，左右刻度按最长文字估算留白（上限画布宽 35%），分类标签按宽度步进；柱系列分组并排（组宽封顶 56px、柱顶/底圆角、正负双向），线系列按分类中心取点（null 断线、`smooth` 平滑、`area` 渐变面积）；`values` 常驻数值标注（LabelPlacer 避让）+ `formatter`（ctx 含 `seriesName`）；悬停整分类高亮带 + 浮层逐系列列值，点击派发 `x-select`（detail 含 `values` 逐系列数组）；`animated`/`effects`（flow 柱体扫光与折线流光 / pulse 各系列焦点，柱系列取最高正值柱顶、线系列取末个有效点）/`cycle` 分类轮播；`height`/`label`/`grid`/`legend`；part=base/legend/plot/svg/empty/tooltip/bar/line/point/area/value-label） |
| Treemap Chart | `<x-treemap-chart>` | ✅ 已交付（矩形树图：`data` 树形 `[{ name, value?, color?, children? }]`，有有效 children 的节点视为分组（值 = 子节点之和），叶子须 `value > 0`，无效节点剔除；`core/layout.ts` 的 `squarify` 按权重降序 worst-ratio 成行递归切分，分组绘低透明度容器底色与标题（与父组递归嵌套），叶子留 1px 缝隙并按序取调色板 / 显式 `color` / 沿用父色；名称与可选 `values` 数值占比标注按格子尺寸与估算宽度 `…` 裁切，过小跳过；`formatter` 的 ctx 含 `percent`；悬停描边当前叶子并淡出其余至 30%，浮层展示层级路径/数值/占比，点击派发 `x-select`（detail 含 `percent` 与 `item.path`）；`animated`/`effects`（flow 叶子错峰白高光扫描 / pulse 最大叶子矩形脉冲）/`cycle` 按叶子顺序轮播；`height`/`label`/`legend`/`values`/`formatter`；part=base/legend/plot/svg/empty/tooltip/leaf/value-label） |

> 完整路线图见 [design.md](./design.md#7-组件路线图分期)，下一阶段优先序与决策倾向见 [plan.md](./plan.md)。

## License

MIT
