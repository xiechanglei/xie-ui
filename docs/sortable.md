---
id: "sortable"
title: "Sortable 排序容器"
category: "layout"
categoryLabel: "布局组件"
tag: "x-sortable"
source: "demo-vue/src/pages/Sortable.vue"
---

# Sortable 排序容器

把列表或网格放进 `<x-sortable>`，它的直接子元素即可拖动重排；多个容器写相同的 `group` 后还能把一个子项拖到另一个容器里。原项留在流内当占位（半透明虚线框），另克隆一层 fixed 幽灵跟随指针；兄弟换位走 FLIP `translate` 过渡，松手时幽灵动画落回占位再显形。只管顺序/归属这一条行为轴，排布与外观交给消费者（flex / grid / `x-box` 均可）。

## 引入

入口只做注册，引入后可直接在模板里书写 `x-sortable` 标签（Vue 侧配置见「介绍」页）。

```js
import '@xie-work/xie-ui';
```

## 示例

### 基础：单容器内排序

整项可拖；原项半透明虚线占位，其余项 FLIP 平滑让位；x-sort-change / x-sort-end 实时回报索引与当前顺序

```html
<x-sortable id="sort-basic" style="display: flex; flex-direction: column; gap: 8px; max-width: 440px">
  <x-box variant="outline" shadow="sm" padding="sm" data-name="需求确认" style="display: flex; align-items: center; gap: 10px">
    <x-icon name="menu" size="16px"></x-icon><span>需求确认</span>
  </x-box>
  <x-box variant="outline" shadow="sm" padding="sm" data-name="方案设计" style="display: flex; align-items: center; gap: 10px">
    <x-icon name="menu" size="16px"></x-icon><span>方案设计</span>
  </x-box>
  <x-box variant="outline" shadow="sm" padding="sm" data-name="编码实现" style="display: flex; align-items: center; gap: 10px">
    <x-icon name="menu" size="16px"></x-icon><span>编码实现</span>
  </x-box>
  <x-box variant="outline" shadow="sm" padding="sm" data-name="回归测试" style="display: flex; align-items: center; gap: 10px">
    <x-icon name="menu" size="16px"></x-icon><span>回归测试</span>
  </x-box>
</x-sortable>
<x-text id="sort-basic-out" variant="caption" style="display: block; margin-top: 10px">当前顺序：需求确认 → 方案设计 → 编码实现 → 回归测试</x-text>
```

```js
const list = document.getElementById('sort-basic');
const out = document.getElementById('sort-basic-out');
const order = () => Array.from(list.children).map((el) => el.dataset.name).join(' → ');
list.addEventListener('x-sort-change', (e) => {
  out.textContent = '拖动中：索引 ' + e.detail.fromIndex + ' → ' + e.detail.toIndex + ' · 顺序：' + order();
});
list.addEventListener('x-sort-end', (e) => {
  const d = e.detail;
  out.textContent = (d.canceled ? '已取消并还原' : d.moved ? '已落位：索引 ' + d.fromIndex + ' → ' + d.toIndex : '位置未变') + ' · 顺序：' + order();
});
```

### 跨容器迁移：同 group 看板

两列写相同的 group="demo-board"，可直接把卡片拖入另一列或拖回；空容器也保留 min-height 作为落点；事件派发在源容器上，detail 里带 from / to

```html
<x-flex gap="md" wrap align="start">
  <x-box variant="soft" padding="sm" style="flex: 1 1 230px; min-width: 0">
    <strong style="font-size: 13px">待办</strong>
    <x-sortable id="sort-col-a" group="demo-board" style="display: flex; flex-direction: column; gap: 8px; margin-top: 10px; min-height: 130px">
      <x-box variant="outline" shadow="sm" padding="sm" data-name="接口评审" style="display: flex; align-items: center; gap: 8px">接口评审</x-box>
      <x-box variant="outline" shadow="sm" padding="sm" data-name="补充用例" style="display: flex; align-items: center; gap: 8px">补充用例</x-box>
      <x-box variant="outline" shadow="sm" padding="sm" data-name="文档更新" style="display: flex; align-items: center; gap: 8px">文档更新</x-box>
    </x-sortable>
  </x-box>
  <x-box variant="soft" color="primary" padding="sm" style="flex: 1 1 230px; min-width: 0">
    <strong style="font-size: 13px">进行中</strong>
    <x-sortable id="sort-col-b" group="demo-board" style="display: flex; flex-direction: column; gap: 8px; margin-top: 10px; min-height: 130px">
      <x-box variant="outline" shadow="sm" padding="sm" data-name="实现排序手势" style="display: flex; align-items: center; gap: 8px">实现排序手势</x-box>
      <x-box variant="outline" shadow="sm" padding="sm" data-name="补动画细节" style="display: flex; align-items: center; gap: 8px">补动画细节</x-box>
    </x-sortable>
  </x-box>
</x-flex>
<x-text id="sort-board-out" variant="caption" style="display: block; margin-top: 10px">把一个事项拖到另一列试试（同 group 才可互拖）</x-text>
```

```js
const colA = document.getElementById('sort-col-a');
const colB = document.getElementById('sort-col-b');
const out = document.getElementById('sort-board-out');
const nameOf = (col) => (col === colA ? '待办' : '进行中');
for (const col of [colA, colB]) {
  col.addEventListener('x-sort-end', (e) => {
    const d = e.detail;
    const task = d.item.dataset.name;
    if (d.canceled) out.textContent = '已取消：' + task + ' 回到' + nameOf(d.from) + '原位置';
    else if (d.moved) out.textContent = task + '：' + nameOf(d.from) + '[' + d.fromIndex + '] → ' + nameOf(d.to) + '[' + d.toIndex + ']';
    else out.textContent = task + '：位置未变';
  });
}
```

### 把手 handle + 内部交互件

写了 handle 后只有把手区域能起拖，item 内的按钮照常点击；把手自身可为 button/x-button（触屏请给把手加 touch-action:none，示例已加）

```html
<x-sortable id="sort-handle" handle=".sort-handle" style="display: flex; flex-direction: column; gap: 8px; max-width: 460px">
  <x-box variant="outline" shadow="sm" padding="sm" data-name="周报提醒" style="display: flex; align-items: center; gap: 10px">
    <span class="sort-handle" style="cursor: grab; touch-action: none; display: inline-flex; align-items: center; gap: 4px; padding: 2px 6px; border-radius: 6px; background: var(--xie-color-primary-soft); font-size: 12px">⠿ 拖动</span>
    <span style="flex: 1; min-width: 0">周报提醒</span>
    <x-button class="sort-action" size="sm" variant="outline">查看</x-button>
  </x-box>
  <x-box variant="outline" shadow="sm" padding="sm" data-name="代码评审" style="display: flex; align-items: center; gap: 10px">
    <span class="sort-handle" style="cursor: grab; touch-action: none; display: inline-flex; align-items: center; gap: 4px; padding: 2px 6px; border-radius: 6px; background: var(--xie-color-primary-soft); font-size: 12px">⠿ 拖动</span>
    <span style="flex: 1; min-width: 0">代码评审</span>
    <x-button class="sort-action" size="sm" variant="outline">查看</x-button>
  </x-box>
  <x-box variant="outline" shadow="sm" padding="sm" data-name="版本发布" style="display: flex; align-items: center; gap: 10px">
    <span class="sort-handle" style="cursor: grab; touch-action: none; display: inline-flex; align-items: center; gap: 4px; padding: 2px 6px; border-radius: 6px; background: var(--xie-color-primary-soft); font-size: 12px">⠿ 拖动</span>
    <span style="flex: 1; min-width: 0">版本发布</span>
    <x-button class="sort-action" size="sm" variant="outline">查看</x-button>
  </x-box>
</x-sortable>
<x-text id="sort-handle-out" variant="caption" style="display: block; margin-top: 10px">只有左侧「⠿ 拖动」区域能起拖；点右侧按钮只触发按钮 click</x-text>
```

```js
const list = document.getElementById('sort-handle');
const out = document.getElementById('sort-handle-out');
list.addEventListener('x-sort-end', (e) => {
  out.textContent = '排序结束：' + e.detail.item.dataset.name + ' → 索引 ' + e.detail.toIndex;
});
```

### 网格自动判定 & 横向列表

网格布局无需配置 direction：自动按「最近行 + 行内横向」计算插入点；单行横向排列可显式写 direction="horizontal"

```html
<x-sortable id="sort-grid" style="display: grid; grid-template-columns: repeat(auto-fill, minmax(100px, 1fr)); gap: 8px; max-width: 480px">
  <x-box variant="soft" color="primary" padding="sm" data-name="A" style="text-align: center">卡片 A</x-box>
  <x-box variant="soft" color="success" padding="sm" data-name="B" style="text-align: center">卡片 B</x-box>
  <x-box variant="soft" color="warning" padding="sm" data-name="C" style="text-align: center">卡片 C</x-box>
  <x-box variant="soft" color="info" padding="sm" data-name="D" style="text-align: center">卡片 D</x-box>
  <x-box variant="soft" color="danger" padding="sm" data-name="E" style="text-align: center">卡片 E</x-box>
  <x-box variant="soft" color="secondary" padding="sm" data-name="F" style="text-align: center">卡片 F</x-box>
</x-sortable>
<x-sortable id="sort-horiz" direction="horizontal" style="display: flex; gap: 8px; margin-top: 14px; overflow-x: auto; padding-bottom: 2px">
  <x-box variant="outline" padding="sm" data-name="标签一" width="fit">标签一</x-box>
  <x-box variant="outline" padding="sm" data-name="标签二" width="fit">标签二</x-box>
  <x-box variant="outline" padding="sm" data-name="标签三" width="fit">标签三</x-box>
  <x-box variant="outline" padding="sm" data-name="标签四" width="fit">标签四</x-box>
</x-sortable>
<x-text id="sort-layout-out" variant="caption" style="display: block; margin-top: 10px">上方网格按「最近行 + 行内横向」自动判定插入点；下方横向标签显式 direction=&quot;horizontal&quot;</x-text>
```

```js
const grid = document.getElementById('sort-grid');
const out = document.getElementById('sort-layout-out');
grid.addEventListener('x-sort-end', (e) => {
  const names = Array.from(grid.children).map((el) => el.dataset.name).join(' ');
  out.textContent = '网格顺序：' + names + '（moved=' + e.detail.moved + '）';
});
```

### 静态项 data-sort-ignore / disabled

标了 data-sort-ignore 的直接子元素不参与排序（固定表头/表尾）；disabled 容器既不可起拖也不接收拖入；拖拽中按 Esc 会取消并还原原位

```html
<x-flex gap="md" wrap align="start">
  <x-box variant="soft" padding="sm" style="flex: 1 1 230px; min-width: 0">
    <strong style="font-size: 13px">data-sort-ignore 静态头尾</strong>
    <x-sortable id="sort-ignore" style="display: flex; flex-direction: column; gap: 8px; margin-top: 10px">
      <div data-sort-ignore style="font-size: 12px; color: var(--xie-color-muted); padding: 4px 8px; border-radius: 6px; background: var(--xie-color-bg)">固定表头 · 不参与排序</div>
      <x-box variant="outline" padding="sm" data-name="任务 1">任务 1（可拖）</x-box>
      <x-box variant="outline" padding="sm" data-name="任务 2">任务 2（可拖）</x-box>
      <div data-sort-ignore style="font-size: 12px; color: var(--xie-color-muted); padding: 4px 8px; border-radius: 6px; background: var(--xie-color-bg)">固定表尾 · 不参与排序</div>
    </x-sortable>
  </x-box>
  <x-box variant="soft" padding="sm" style="flex: 1 1 230px; min-width: 0">
    <strong style="font-size: 13px">disabled 禁用</strong>
    <x-sortable disabled style="display: flex; flex-direction: column; gap: 8px; margin-top: 10px">
      <x-box variant="outline" padding="sm">被禁用：拖不动，也不接收其它容器拖入</x-box>
      <x-box variant="outline" padding="sm">拖拽中途按 Esc 取消并还原原位</x-box>
    </x-sortable>
  </x-box>
</x-flex>
```

## 设计要点与注意事项

**换位与动画**：拖动时原 item 仍留在 DOM 中实时换位（充当落点占位），另克隆一个不参与交互的 fixed 幽灵（`inert` + `aria-hidden`、去掉重复 id、放大 1.02 + 阴影浮起）跟随指针；松手时幽灵用 WAAPI 动画落回占位矩形再移除并显形。兄弟换位用 FLIP：变更前记录各直接子项的视觉矩形，DOM 变更后用 `translate` 从差值平滑归零——不覆写 `transform`，不与消费者自身的 transform/transition 冲突。动画时长由 `duration` 控制，`0` 或系统 `prefers-reduced-motion` 时跳过全部动画。换位过渡中计算插入点会剔除本组件在播的 translate，避免动画视觉偏移导致抖动。

**跨容器与落点判定**：`group` 为空串时仅支持自身内部排序；多个容器写相同非空 `group` 后，指针落在哪个目标容器（按矩形命中，嵌套容器取面积最小者）就把 item 实时移入哪个容器；目标容器需未禁用。容器内插入点按布局自动判定：单列按纵向中线、单行按横向中线、多行网格按最近行 + 行内横向；也可用 `direction` 显式指定。空容器同样可作为落点（建议给个 `min-height` 或占位）。

**拖动起点过滤**：直接子元素默认都是可排序项，标 `[data-sort-ignore]` 的子元素不参与排序；item 内部自动排除交互元素（`a`/`button`/`input`、库内表单组件等）与 `[data-sort-ignore]` 区域，item 自身即使可交互（如直接放 `x-button`）仍可整项拖起。写了 `handle` 后只有把手区域起拖，把手自身可为交互件，但把手里再套的交互件仍不触发。嵌套 `x-sortable` 时指针落在内层区域由内层处理，外层不抢。

**取消与兜底**：`x-sort-start` 可 `preventDefault()` 取消本次拖拽；拖拽中按 Esc、`pointercancel`、窗口失焦，或源容器被禁用/移除，都会把 item 还原回原容器原位置（同样带 FLIP 过渡），并在 `x-sort-end` 中标 `canceled=true`、`to=from`、`toIndex=fromIndex`、`moved=false`。拖拽结束后紧跟的一次 click 会被拦截，避免拖完误触 item 内的按钮/链接。取消与跨容器场景下用于回调的 `from`/`to` 都是容器元素本身。

**触屏与无障碍**：无 handle 且未禁用时容器给可排序项设 `cursor: grab; touch-action: none`（文档里给 item 写的 cursor 优先级更高，可自行覆盖）；用 handle 时请自行给把手加 `cursor: grab; touch-action: none`。容器在拖拽期间带 `data-sort-active`，当前命中容器带 `data-sort-over`，可据此做高亮。拖动是纯指针交互，不提供键盘排序；如需键盘可达，请在 item 内放上移/下移按钮。

## API

### 属性 Attributes

| 属性 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| `group` | 容器分组：空串只允许自身内部排序；非空且相同的多个容器可互相拖入/拖出 | string | '' |
| `handle` | 把手 CSS 选择器（匹配 item 内 light DOM 后代；空串 = 整项可拖）；把手本身可为 button/x-button | string | '' |
| `direction` | 插入点判定（反射）：auto 按子项几何自动（单列/单行/多行网格）/ vertical / horizontal | 'auto' \| 'vertical' \| 'horizontal' | 'auto' |
| `threshold` | 起拖阈值（px）：按下后移动超过它才真正起拖，避免误触吞点击 | number | 4 |
| `duration` | FLIP 换位与幽灵落回动画时长（ms）；0 关闭动画；系统 reduced-motion 时自动跳过 | number | 200 |
| `disabled` | 禁用本容器（反射）：内部不可起拖且拒绝其它容器拖入；拖拽中被禁用则取消并还原 | boolean | false |

### 方法与只读属性

| 名称 | 说明 |
| --- | --- |
| `dragging（只读）` | 当前是否正在拖拽中（boolean，仅源容器为 true） |

### 事件 Events

| 事件 | 说明 | detail |
| --- | --- | --- |
| `x-sort-start` | 越过阈值正式起拖前派发；可取消（preventDefault 则本次不启动） | { item, from, fromIndex, originalEvent } |
| `x-sort-change` | 拖拽中 item 所在容器或索引变化时派发（DOM 已实时更新）；事件派发在源容器 from 上 | { item, from, to, fromIndex, toIndex, originalEvent } |
| `x-sort-end` | 结束派发；取消时已还原原位（to=from、toIndex=fromIndex、moved=false、canceled=true） | { item, from, to, fromIndex, toIndex, moved, canceled, originalEvent } |

### 插槽 Slots

| 插槽 | 说明 |
| --- | --- |
| `default` | 任意直接子元素默认可排序；标 [data-sort-ignore] 的子元素不参与排序（静态头尾等） |

---

> 本文由 `scripts/gen-docs.mjs` 从文档站 `demo-vue/src/pages/Sortable.vue` 自动生成；修改示例或文档请改源页后运行 `npm run gen:docs`。
