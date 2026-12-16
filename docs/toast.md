---
id: "toast"
title: "Toast 轻提示"
category: "feedback"
categoryLabel: "反馈与浮层"
tag: "x-toast"
source: "demo-vue/src/pages/Toast.vue"
---

# Toast 轻提示

页面里挂一个 `<x-toast>`（不占布局），调 `add()` 即在其内堆叠出轻量提示：不锁滚动、不拦操作，自动消失，hover 暂停计时。内容只支持纯文本，富内容请改用对话框/抽屉。

## 引入

入口只做注册，引入后可在页面挂一个 `x-toast` 容器，再命令式调用 `add()`（Vue 侧配置见「介绍」页）。

```js
import '@xie-work/xie-ui';
```

## 示例

### 基础用法

挂一个容器，add(文本) 即弹出一条中性提示（默认 3s 自动关）

```html
<x-button id="toast-base-btn" variant="solid">弹一条默认提示</x-button>
<x-toast id="toast-base"></x-toast>
```

```js
const toast = document.querySelector("#toast-base");
btn.addEventListener("click", () => toast.add("已保存草稿，可随时恢复"));
```

### 语义色（图标自动配）

color 走全库统一的强调角色；非 default 自动配对应图标，default 中性无图标

```html
<x-button id="tc-success" variant="soft" color="success">success</x-button>
<x-button id="tc-warning" variant="soft" color="warning">warning</x-button>
<x-button id="tc-danger" variant="soft" color="danger">danger</x-button>
<x-button id="tc-info" variant="soft" color="info">info</x-button>
<x-button id="tc-primary" variant="soft" color="primary">primary</x-button>
<x-toast id="toast-color"></x-toast>
```

```js
const toast = document.querySelector("#toast-color");
toast.add("操作成功", { color: "success" });
toast.add("网络异常，请重试", { color: "danger" });
```

### 时长 / hover 暂停 / 常驻

duration 毫秒、0 = 不自动关；自动关闭期间悬停暂停、移开续时

```html
<x-button id="tt-short" variant="outline">1.5s 短提示</x-button>
<x-button id="tt-pause" variant="outline" color="secondary">6s 长提示（悬停试试暂停）</x-button>
<x-button id="tt-sticky" variant="outline" color="danger">duration=0 常驻</x-button>
<x-toast id="toast-time"></x-toast>
```

```js
toast.add("这条 1.5 秒后消失", { duration: 1500 });
toast.add("鼠标移上去计时会暂停", { duration: 6000, color: "info" });
toast.add("我不会自动关", { duration: 0, closable: true, color: "warning" });
```

### 手动关闭（句柄）

add() 返回 { close() }，可在任意时机提前关掉那一条

```html
<x-button id="th-open" variant="soft" color="success">弹一条可句柄关闭的提示</x-button>
<x-button id="th-kill" variant="soft" color="danger">handle.close()</x-button>
<x-toast id="toast-manual"></x-toast>
```

```js
let handle = null;
openBtn.addEventListener("click", () => {
  handle = toast.add("拿好句柄", { duration: 10000, color: "success" });
});
killBtn.addEventListener("click", () => handle && handle.close());
```

### 六向锚位（placement）与堆叠上限

placement 支持四角 + 顶/底居中六向；连点同一按钮即在同列堆叠，超出 max（默认 5）挤掉最旧一条

```html
<x-button id="tp-tl" variant="outline" color="info">top-left</x-button>
<x-button id="tp-t" variant="outline" color="info">top</x-button>
<x-button id="tp-tr" variant="outline" color="info">top-right</x-button>
<x-button id="tp-bl" variant="outline" color="info">bottom-left</x-button>
<x-button id="tp-b" variant="outline" color="info">bottom</x-button>
<x-button id="tp-br" variant="outline" color="info">bottom-right</x-button>
<x-toast id="toast-tl" placement="top-left"></x-toast>
<x-toast id="toast-t" placement="top"></x-toast>
<x-toast id="toast-tr" placement="top-right"></x-toast>
<x-toast id="toast-bl" placement="bottom-left"></x-toast>
<x-toast id="toast-b" placement="bottom"></x-toast>
<x-toast id="toast-br" placement="bottom-right"></x-toast>
```

```js
<!-- 每个锚位各挂一个容器 -->
<x-toast placement="top-right"></x-toast>
<!-- top | top-left | top-right | bottom | bottom-left | bottom-right -->
toast.add("placement="top-right"", { duration: 5000 });
```

### 可取消的 x-close

每条关闭前派发 x-close（detail.message），preventDefault() 可拦下这次关闭

```html
<x-button id="te-btn" variant="soft" color="warning">弹一条并在关闭前拦一问</x-button>
<x-toast id="toast-evt"></x-toast>
<div id="te-out" style="margin-top: 8px; color: var(--xie-color-muted)">事件：无</div>
```

```js
const toast = document.querySelector("#toast-evt");
toast.add("我关闭前会先派发 x-close", { color: "warning", duration: 2000 });
toast.addEventListener("x-close", (e) => {
  // e.detail.message 是哪条；e.preventDefault() 可取消这次关闭
});
```

## 与其它浮层的边界

Toast 是**不打断**的轻反馈：不锁滚动、不进 Esc 栈、整列 `pointer-events:none`（只有提示条本身可点），层级压过对话框/抽屉（z-index 1100）。需要用户表态、承载表单或长内容时，用 `x-dialog` / `x-drawer`。容器不渲染 `slot`，往 `<x-toast>` 里塞子元素不会显示。

## API

### x-toast · 属性 Attributes

| 属性 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| `placement` | 堆叠列锚位：四角 + 顶/底居中（反射属性） | 'top' \| 'top-left' \| 'top-right' \| 'bottom' \| 'bottom-left' \| 'bottom-right' | 'top' |
| `max` | 同屏最多存活条数，超出挤掉最旧一条；0 = 不限 | number | 5 |

### 方法 Methods

| 方法 | 说明 |
| --- | --- |
| `add(message, opts?)` | 追加一条提示；opts 也可整包写成 add({ message, ... })。返回句柄 { close() }。空文本不弹 |
| `clear()` | 清空全部（各条照常派发可取消的 x-close，被取消的留下） |

### add() 选项

| 字段 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| `message` | 提示文本（纯文本，无 HTML） | string | — |
| `color` | 语义色，非 default 自动配图标 | 'default' \| 'primary' \| 'secondary' \| 'success' \| 'warning' \| 'danger' \| 'info' | 'default' |
| `duration` | 自动关闭延时（毫秒），0 = 不自动关 | number | 3000 |
| `closable` | 显示 × 关闭按钮 | boolean | false |

### 事件 Events

| 事件 | 说明 | detail |
| --- | --- | --- |
| `x-close` | 某条关闭前派发，cancelable（preventDefault 则该条不关）；自动关/手动关/被 max 挤掉都会经过它 | { message } |

### 样式部件 Parts

| part | 所属 | 说明 |
| --- | --- | --- |
| `list` | x-toast | fixed 定位的堆叠列 |

---

> 本文由 `scripts/gen-docs.mjs` 从文档站 `demo-vue/src/pages/Toast.vue` 自动生成；修改示例或文档请改源页后运行 `npm run gen:docs`。
