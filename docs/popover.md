---
id: "popover"
title: "Popover 气泡卡片"
category: "feedback"
categoryLabel: "反馈与浮层"
tag: "x-popover"
source: "demo-vue/src/pages/Popover.vue"
---

# Popover 气泡卡片

包裹一段触发内容，点击（或悬停）在其旁弹出一张实底卡片面板。面板是 `position:fixed` 的浮层：不受祖先 overflow 裁剪、空间不足自动翻转方位、滚动缩放跟随重定位。承载富内容与交互件，打开时吃库的浮层基建——Esc 走全局关闭栈、Tab 锁在面板内、关闭后焦点归还给来源元素。

## 引入

入口只做注册，引入后可直接在模板里书写 `x-popover` 标签，触发件放默认插槽、面板内容挂 `slot="content"`（Vue 侧配置见「介绍」页）。

```js
import '@xie-work/xie-ui';
```

## 示例

### 基础用法

触发内容放默认插槽，面板内容挂 slot="content"；点触发件开合、点面板外即关

```html
<x-popover>
  <x-button variant="outline">点我展开</x-button>
  <div slot="content">
    <div style="display: flex; flex-direction: column; gap: 8px; max-width: 240px">
      <span>这是一张气泡卡片，可承载富内容与交互件；点面板外任意处或再按 Esc 即收起。</span>
      <div style="display: flex; gap: 8px">
        <x-button color="primary" size="sm">知道了</x-button>
        <x-button variant="soft" size="sm">取消</x-button>
      </div>
    </div>
  </div>
</x-popover>
```

### 四向落位

placement 指定面板方位（bottom 默认 / top / left / right）

```html
<div style="display: flex; align-items: center; gap: 18px; flex-wrap: wrap; padding: 32px 0">
  <x-popover placement="top"><x-button variant="soft">top</x-button><div slot="content"><span>面板在上方</span></div></x-popover>
  <x-popover placement="bottom"><x-button variant="soft">bottom（默认）</x-button><div slot="content"><span>面板在下方</span></div></x-popover>
  <x-popover placement="left"><x-button variant="soft">left</x-button><div slot="content"><span>面板在左侧</span></div></x-popover>
  <x-popover placement="right"><x-button variant="soft">right</x-button><div slot="content"><span>面板在右侧</span></div></x-popover>
</div>
```

### 悬停触发

trigger="hover" 移入即开、移开延时收；此模式不设焦点陷阱

```html
<x-popover trigger="hover">
  <x-button variant="outline">悬停我</x-button>
  <div slot="content">
    <div style="display: flex; flex-direction: column; gap: 8px; max-width: 240px"><span>鼠标移入即开、移开延时 150ms 自动收；此模式不设焦点陷阱，跟随指针语义。</span></div>
  </div>
</x-popover>
```

### 焦点陷阱与归还

click 模式打开即聚焦面板内首个可聚焦件，Tab 循环锁在面板内；Esc/外点后焦点回到触发按钮

```html
<x-popover>
  <x-button color="primary">展开含表单的面板</x-button>
  <div slot="content">
    <div style="display: flex; flex-direction: column; gap: 8px; max-width: 240px">
      <label style="display: flex; flex-direction: column; gap: 4px; font-size: 12px; color: var(--xie-color-muted)">打开后焦点自动落进这里，Tab 锁在面板内循环：
        <input placeholder="随手输入…">
      </label>
      <x-button variant="soft" size="sm">末尾按钮（Shift+Tab 到头会绕回这里）</x-button>
    </div>
  </div>
</x-popover>
```

### 可编程控制

open 属性 / show() / hide() / toggle() 三种途径等价，状态看反射的 open 属性

```html
<div style="display: flex; align-items: center; gap: 16px; flex-wrap: wrap; padding: 40px 0 16px">
  <x-popover id="pop-ctl" open>
    <x-button variant="outline">这个面板默认开着</x-button>
    <div slot="content"><div style="display: flex; flex-direction: column; gap: 8px; max-width: 240px"><span>外部按钮可以程序化关掉我。</span></div></div>
  </x-popover>
  <x-button id="pop-close" variant="soft" color="danger">程序化关闭</x-button>
  <x-button id="pop-open" variant="soft" color="success">程序化打开</x-button>
  <span id="pop-status" style="font-size: 13px; color: var(--xie-color-muted)">当前：开着的（open 属性直写）</span>
</div>
```

```js
pop.show(); pop.hide(); pop.toggle();
// 或直接写属性：pop.open = true;
```

### 空间不足自动翻转

请求方位放不下时翻到对侧（如紧贴视口上沿的 top 会翻到下侧），交叉轴再夹紧防出屏

```html
<div style="padding: 4px 0 40px">
  <x-popover placement="top">
    <x-button variant="outline">我上面没地方了</x-button>
    <div slot="content"><div style="display: flex; flex-direction: column; gap: 8px; max-width: 240px"><span>空间不足时主轴自动翻转到对侧，交叉轴夹紧不出屏。</span></div></div>
  </x-popover>
</div>
```

## 与其它浮层的边界

Popover 是**就地展开的轻面板**：不遮罩、不锁页面、可与触发件同时在场。纯文本补充说明用更轻的 `x-tooltip`（不可交互）；需要「点一行选一项」的菜单语义用它的孪生兄弟 `x-dropdown`；打断式确认用 `x-dialog`。面板内容完全由消费者供给（任意元素，或再套一个 `x-popover` 就是级联菜单），库不预设任何内部结构。落位计算收敛在 `core/anchor.ts`，与 Esc 栈、焦点陷阱（`core/overlay.ts`）共同构成全库浮层的共用基建。

## API

### x-popover · 属性 Attributes

| 属性 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| `open` | 面板开合（反射，可编程读写） | boolean | false |
| `placement` | 弹出方位（反射；空间不足自动翻到对侧） | 'top' \| 'bottom' \| 'left' \| 'right' | 'bottom' |
| `trigger` | 触发方式：click 点触发件开合 / hover 悬停开、移开延时 150ms 关 | 'click' \| 'hover' | 'click' |

### 方法 Methods

| 方法 | 说明 |
| --- | --- |
| `show() / hide() / toggle()` | 等价于写 open 属性；close 命令（x-command）也认领 hide |

### 插槽 Slots

| 插槽 | 说明 |
| --- | --- |
| `default` | 触发内容（按钮/图标/任意元素） |
| `content` | 面板内容（富内容与交互件皆可；点面板外/按 Esc 即关） |

### 样式部件 Parts

| part | 所属 | 说明 |
| --- | --- | --- |
| `anchor` | x-popover | 包住触发内容的行内壳（display:contents，不产生盒子） |
| `panel` | x-popover | fixed 面板本体（底色/边框/圆角/阴影全吃全局令牌，可整体覆写） |

---

> 本文由 `scripts/gen-docs.mjs` 从文档站 `demo-vue/src/pages/Popover.vue` 自动生成；修改示例或文档请改源页后运行 `npm run gen:docs`。
