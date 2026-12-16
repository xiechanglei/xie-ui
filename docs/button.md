---
id: "button"
title: "Button 按钮"
category: "basic"
categoryLabel: "基础组件"
tag: "x-button"
source: "demo-vue/src/pages/Button.vue"
---

# Button 按钮

触发操作行为的按钮，基于原生 &lt;button&gt; 封装。形态（variant）与语义色（color）两轴正交，另有尺寸、禁用 / 加载态与命令式提交。

## 引入

入口只做注册，引入后可直接在模板里书写 `x-button` 标签（Vue 侧配置见「介绍」页）。

```js
import '@xie-work/xie-ui';
```

## 示例

### 形态 variant

solid 实心（默认）/ outline 描边 / ghost 幽灵 / soft 浅底

```html
<x-button variant="solid">Solid</x-button>
<x-button variant="outline">Outline</x-button>
<x-button variant="ghost">Ghost</x-button>
<x-button variant="soft">Soft</x-button>
```

### 语义色 color

default 中性缺省 / primary / secondary / success / warning / danger / info，与形态正交

```html
<x-button color="default">Default</x-button>
<x-button color="primary">Primary</x-button>
<x-button color="secondary">Secondary</x-button>
<x-button color="success">Success</x-button>
<x-button color="warning">Warning</x-button>
<x-button color="danger">Danger</x-button>
<x-button color="info">Info</x-button>
```

### 形态 × 语义色 组合

两轴自由组合，如 outline+danger、ghost+success、soft+info

```html
<x-button variant="outline" color="danger">Outline Danger</x-button>
<x-button variant="ghost" color="success">Ghost Success</x-button>
<x-button variant="soft" color="info">Soft Info</x-button>
<x-button variant="soft" color="warning">Soft Warning</x-button>
```

### 尺寸 size

```html
<x-button size="sm">Small</x-button>
<x-button size="md">Medium</x-button>
<x-button size="lg">Large</x-button>
```

### 图标 + 文字

在默认插槽里把 x-icon 与文字混排（前后缀皆可），间距由组件自带 gap 统一留白

```html
<x-button><x-icon name="upload"></x-icon>上传文件</x-button>
<x-button variant="outline" color="danger"><x-icon name="close"></x-icon>删除</x-button>
```

### 禁用与加载

disabled / loading 为布尔属性，存在即生效；loading 自动禁用并旋入 spinner

```html
<x-button disabled>Disabled</x-button>
<x-button loading>Loading</x-button>
<x-button variant="outline" loading>Outline Loading</x-button>
```

### 表单提交 / 重置

command=submit / reset 向上递交，由所在 x-form 就近认领；x-submit 携带聚合值，必填留空改走 x-invalid 拦截

```html
<x-form id="btn-form">
  <x-form-item label="关键词" name="kw" required><x-input placeholder="留空会被校验拦下"></x-input></x-form-item>
  <x-form-footer>
    <x-button command="submit">提交</x-button>
    <x-button command="reset" variant="outline" color="default">重置</x-button>
  </x-form-footer>
</x-form>
<span id="btn-form-status">尚未提交</span>
```

```js
const form = document.querySelector("#btn-form");
const status = document.querySelector("#btn-form-status");
form.addEventListener("x-submit", (e) => status.textContent = "x-submit：" + JSON.stringify(e.detail.values));
form.addEventListener("x-invalid", () => status.textContent = "校验未通过：关键词必填");
```

### 命令传递 command

开关靠 open / show()，关闭只需 command=close，按钮不认识对话框；命令沿祖先链冒泡递交

```html
<x-button id="btn-open-dlg">打开对话框</x-button>
<x-dialog id="btn-dlg" title="命令传递" subtitle="下面两个按钮都没绑过 click">
  <p style="margin: 0">开关靠 open / show()，关闭则根本不需要知道对话框的存在：取消按钮只写了 command="close"。</p>
  <x-dialog-footer>
    <x-button command="close" variant="outline" color="default">取消</x-button>
    <x-button command="close">确定</x-button>
  </x-dialog-footer>
</x-dialog>
```

```js
document.querySelector("#btn-open-dlg").addEventListener("click", () => document.querySelector("#btn-dlg").show());
```

### 事件监听 x-click

x-click 为 composed 事件，detail 携带 { originalEvent }；disabled / loading 时不派发

```html
<x-button id="btn-evt" variant="solid">点我</x-button>
<span id="btn-evt-status">点击按钮查看事件</span>
```

```js
let n = 0;
document.querySelector("#btn-evt").addEventListener("x-click", (e) => {
  n += 1;
  const oe = e.detail.originalEvent;
  document.querySelector("#btn-evt-status").textContent = "已触发 x-click " + n + " 次（clientX=" + Math.round(oe.clientX) + "）";
});
```

## API

### 属性 Properties

| 属性 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `variant` | 'solid' \| 'outline' \| 'ghost' \| 'soft' | 'solid' | 形态（填充样式）轴 |
| `color` | 'default' \| 'primary' \| 'secondary' \| 'success' \| 'warning' \| 'danger' \| 'info' | 'primary' | 语义色轴，与形态正交；default 为中性缺省态（次要/取消），非强调角色 |
| `size` | 'sm' \| 'md' \| 'lg' | 'md' | 尺寸 |
| `command` | string | '' | 点击后向上递交的命令名，由链上最近认领者处理：x-form 认领 submit / reset，x-dialog / x-drawer 认领 close；无人认领则无副作用 |
| `disabled` | boolean | false | 禁用（未定义外观，出现即为 true） |
| `loading` | boolean | false | 加载中（自动禁用并显示 spinner） |

### 事件 Events

| 事件 | detail | 说明 |
| --- | --- | --- |
| `x-click` | { originalEvent: MouseEvent } | 点击后派发（composed 可冒泡出 Shadow DOM）；disabled / loading 时不触发，可 preventDefault 取消 |

### 插槽 Slots

| 名称 | 说明 |
| --- | --- |
| `default` | 按钮内容：纯文本、x-icon + 文本（前后缀皆可，组件自带间距），或只放 x-icon 作图标钮 |

### 样式部件 Parts

| 名称 | 说明 |
| --- | --- |
| `base` | 内部原生 button 元素 |
| `label` | 文本容器 |
| `spinner` | 加载指示器 |

### CSS 变量 Variables

| 变量 | 说明 |
| --- | --- |
| `--xie-color-{color}` | 对应语义色（本体 / hover / soft / fg）；color 属性决定取哪一支 |
| `--xie-soft-mix` | soft 淡底混合方向（随 light / dark 翻转） |
| `--xie-radius-md` | 圆角 |

---

> 本文由 `scripts/gen-docs.mjs` 从文档站 `demo-vue/src/pages/Button.vue` 自动生成；修改示例或文档请改源页后运行 `npm run gen:docs`。
