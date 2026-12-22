---
id: "draggable"
title: "Draggable 拖动容器"
category: "layout"
categoryLabel: "布局组件"
tag: "x-draggable"
source: "demo-vue/src/pages/Draggable.vue"
---

# Draggable 拖动容器

把任意内容放进 `<x-draggable>`，按住整块（或指定把手）拖动即可改变它的位置。职责单一：只管「拖动位移」这一条行为轴，不内置背景/圆角/阴影——浮窗观感往默认插槽里放 `x-box` 或直接覆写宿主。位置走宿主 `left/top` + 内联变量 `--_x/--_y`（不用 transform，避免生成 fixed 包含块把内部浮层钉住）。

## 引入

入口只做注册，引入后可直接在模板里书写 `x-draggable` 标签（Vue 侧配置见「介绍」页）。

```js
import '@xie-work/xie-ui';
```

## 示例

### 基础拖动 + 事件 + reset()

整张卡片可拖；bounds="parent" 把它限制在虚线舞台内；x-drag 实时回报位置，按钮调 reset() 程序化复位（不派发事件）

```html
<div style="position: relative; height: 230px; overflow: hidden; border: 1px dashed var(--xie-color-border); border-radius: 12px; background: var(--xie-color-bg)">
  <x-draggable id="drag-basic" bounds="parent" style="width: fit-content">
    <x-box variant="solid" color="primary" shadow="md" padding="md" style="width: 180px">
      <strong>拖动我</strong>
      <p style="margin: 6px 0 0; font-size: 12px; opacity: 0.85">按住整张卡片拖动，bounds="parent" 限制在舞台内</p>
    </x-box>
  </x-draggable>
</div>
<x-flex gap="sm" align="center" style="margin-top: 12px">
  <x-button id="drag-basic-reset" size="sm" variant="outline">复位 reset()</x-button>
  <x-text id="drag-basic-out" variant="caption">x = 0, y = 0</x-text>
</x-flex>
```

```js
const el = document.getElementById('drag-basic');
const out = document.getElementById('drag-basic-out');
el.addEventListener('x-drag', (e) => {
  const { x, y } = e.detail;
  out.textContent = `x = ${Math.round(x)}, y = ${Math.round(y)}`;
});
document.getElementById('drag-basic-reset').addEventListener('click', () => {
  el.reset(); // 程序化复位：不派发事件
  out.textContent = 'x = 0, y = 0';
});
```

### 把手 handle

只有 handle 匹配的区域能起拖；把手里面的输入框、按钮照常交互，不触发拖动（触屏请给把手加 touch-action:none，示例已加）

```html
<div style="position: relative; height: 250px; overflow: hidden; border: 1px dashed var(--xie-color-border); border-radius: 12px; background: var(--xie-color-bg)">
  <x-draggable id="drag-handle" handle=".drag-handle" bounds="parent" style="width: fit-content">
    <x-box variant="outline" shadow="sm" padding="none" style="width: 270px">
      <div class="drag-handle" style="cursor: grab; touch-action: none; display: flex; align-items: center; gap: 8px; padding: 10px 12px; border-bottom: 1px solid var(--xie-color-border); font-weight: 600">
        <x-icon name="menu" size="16px"></x-icon> 按住标题栏拖动
      </div>
      <div style="padding: 12px">
        <x-input placeholder="输入框不触发拖动" size="sm" style="margin-bottom: 8px"></x-input>
        <x-button size="sm" color="primary">按钮不触发拖动</x-button>
      </div>
    </x-box>
  </x-draggable>
</div>
```

### 轴向锁定 axis / 网格吸附 grid

axis="x" 只横移、axis="y" 只纵移；grid="25" 位置按 25px 取整吸附

```html
<x-flex gap="md" wrap>
  <div style="position: relative; height: 150px; flex: 1 1 150px; overflow: hidden; border: 1px dashed var(--xie-color-border); border-radius: 12px; background: var(--xie-color-bg)">
    <x-draggable axis="x" bounds="parent" x="16" y="16" style="width: fit-content">
      <x-box variant="soft" color="primary" padding="sm" width="fit">axis="x" 仅横向</x-box>
    </x-draggable>
  </div>
  <div style="position: relative; height: 150px; flex: 1 1 150px; overflow: hidden; border: 1px dashed var(--xie-color-border); border-radius: 12px; background: var(--xie-color-bg)">
    <x-draggable axis="y" bounds="parent" x="16" y="16" style="width: fit-content">
      <x-box variant="soft" color="success" padding="sm" width="fit">axis="y" 仅纵向</x-box>
    </x-draggable>
  </div>
  <div style="position: relative; height: 150px; flex: 1 1 150px; overflow: hidden; border: 1px dashed var(--xie-color-border); border-radius: 12px; background: var(--xie-color-bg)">
    <x-draggable grid="25" bounds="parent" x="16" y="16" style="width: fit-content">
      <x-box variant="soft" color="warning" padding="sm" width="fit">grid="25" 25px 吸附</x-box>
    </x-draggable>
  </div>
</x-flex>
```

### 浮窗：fixed + bounds="viewport"

fixed 不占文档流，x/y 即视口坐标；bounds="viewport" 拖到边缘被夹住；面板里的按钮属于交互元素，照常可点、不触发拖动

```html
<x-flex gap="sm" align="center">
  <x-button id="drag-fixed-btn" size="sm">打开浮动面板</x-button>
  <x-text variant="caption">fixed + bounds="viewport"：不占文档流，x/y 即视口坐标，拖到视口边缘被夹住</x-text>
</x-flex>
<x-draggable id="drag-fixed" fixed bounds="viewport" x="120" y="120" hidden style="z-index: 999; width: fit-content">
  <x-box variant="solid" color="primary" shadow="lg" padding="md" style="width: 230px">
    <x-flex direction="column" gap="xs">
      <strong>浮动面板</strong>
      <span style="font-size: 12px; opacity: 0.85">按住整块拖动；内部按钮可正常点击</span>
      <x-button id="drag-fixed-close" size="sm" variant="soft" color="default" style="margin-top: 4px; width: fit-content">关闭</x-button>
    </x-flex>
  </x-box>
</x-draggable>
```

```js
const panel = document.getElementById('drag-fixed');
document.getElementById('drag-fixed-btn').addEventListener('click', () => {
  panel.hidden = false;
  panel.reset();
  panel.x = 120;
  panel.y = 120;
});
document.getElementById('drag-fixed-close').addEventListener('click', () => {
  panel.hidden = true;
});
```

### 禁用 disabled / 忽略区域 data-drag-ignore

disabled 不响应拖动；无 handle 时自动排除交互元素，标了 data-drag-ignore 的区域也可排除（如需要选中文字）

```html
<x-flex gap="md" wrap align="center">
  <x-draggable disabled style="width: fit-content">
    <x-box variant="outline" padding="sm" width="fit">disabled：拖不动</x-box>
  </x-draggable>
  <x-draggable style="width: fit-content">
    <x-box variant="outline" padding="sm" width="fit">
      整块可拖，但
      <span data-drag-ignore style="cursor: text; padding: 2px 6px; border-radius: 6px; background: var(--xie-color-primary-soft)">这段 data-drag-ignore 可选中文字</span>
      不触发拖动
    </x-box>
  </x-draggable>
</x-flex>
```

## 设计要点与注意事项

**位移与定位**：缺省宿主 `position: relative`，x/y 是流内相对偏移（不破坏兄弟布局）；写 `fixed` 切视口定位。位置由 x/y 全权控制，请勿在宿主上直接写 inline `left/top`。由于不用 transform，拖动不会生成新的包含块，内部 `x-dialog`/`x-dropdown` 等浮层行为不受影响。

**起拖过滤**：无 `handle` 时整容器可拖，但自动跳过交互元素（`a`/`button`/`input`、库内表单组件等）与 `[data-drag-ignore]` 区域；写了 `handle` 后只从把手起拖，把手自身可以是按钮，但把手里再套的交互件仍不触发拖动。写入非法 handle 选择器时不启用拖动。

**边界与取消**：`bounds` 在拖拽中按起拖时的矩形夹紧；非拖拽状态下程序化写 x/y 越界、改变 bounds 或窗口 resize 会自动夹回边界内（容器大于边界时贴左/上对齐）。`x-drag-start` 可 `preventDefault()` 取消本次拖拽；拖拽中按 Esc、`pointercancel` 或窗口失焦同样取消并把位置还原到起点；拖拽结束后紧跟的一次 click 会被拦截，避免拖完误触把手/内部按钮。

**光标与触屏**：无 handle 且未禁用时宿主自动 `cursor: grab` + `touch-action: none`；使用 handle 时组件无法跨 shadow 命中 light DOM 把手，请自行给把手加 `cursor: grab; touch-action: none`。拖动期间全局光标与文字选择由组件临时改写并精确还原。拖动是纯指针交互，不提供键盘移动。

## API

### 属性 Attributes

| 属性 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| `x` | 横向位移（px）；可作 attribute 初值，不反射；程序化写入不派发事件，越界会被 bounds 夹回 | number | 0 |
| `y` | 纵向位移（px）；语义同 x | number | 0 |
| `axis` | 轴向锁定（反射）：both 双轴 / x 仅横向 / y 仅纵向 | 'both' \| 'x' \| 'y' | 'both' |
| `handle` | 把手 CSS 选择器（匹配 light DOM 后代；空串 = 整容器可拖）；把手本身可为 button/x-button | string | '' |
| `bounds` | 边界约束：空或 none 不限 / viewport 视口 / parent 父元素 / 任意 CSS 选择器 | string | '' |
| `grid` | 网格吸附步长（px）；0 不吸附，对可动轴按绝对值取整 | number | 0 |
| `threshold` | 起拖阈值（px）：按下后移动超过它才真正起拖，避免误触吞点击 | number | 3 |
| `fixed` | 宿主 position: fixed（视口定位，x/y 即相对视口左上角坐标）（反射） | boolean | false |
| `disabled` | 禁用拖动（反射） | boolean | false |

### 方法与只读属性

| 名称 | 说明 |
| --- | --- |
| `reset()` | 中止进行中的拖拽并把 x / y 归 0（程序化写入，不派发事件） |
| `dragging（只读）` | 当前是否正在拖拽中（boolean） |

### 事件 Events

| 事件 | 说明 | detail |
| --- | --- | --- |
| `x-drag-start` | 越过阈值正式起拖前派发；可取消（preventDefault 则本次不启动拖拽） | { x, y, originalEvent } |
| `x-drag` | 拖拽过程中位置变化时派发（连续） | { x, y, dx, dy, originalEvent }，dx/dy 为相对本次起点的偏移 |
| `x-drag-end` | 拖拽结束派发；Esc / pointercancel / 窗口失焦取消时 canceled=true 且位置已还原起点 | { x, y, canceled, originalEvent } |

### 插槽 Slots

| 插槽 | 说明 |
| --- | --- |
| `default` | 任意内容；本件不内置面板外观，浮窗观感请配 x-box 组合 |

---

> 本文由 `scripts/gen-docs.mjs` 从文档站 `demo-vue/src/pages/Draggable.vue` 自动生成；修改示例或文档请改源页后运行 `npm run gen:docs`。
