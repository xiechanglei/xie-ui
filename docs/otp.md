---
id: "otp"
title: "OTP 验证码"
category: "form"
categoryLabel: "表单组件"
tag: "x-otp"
source: "demo-vue/src/pages/Otp.vue"
---

# OTP 验证码

多格代码输入：每输入一个字符自动跳下一格。用 `format` 结构模板定义格型与分段—— 短信验证码、带分隔符的激活码、乃至 IP 地址这类「中间有间隔符号」的分段输入都是同一个组件。

## 引入

入口只做注册，引入后可直接在模板里书写 `x-otp` 标签（Vue 侧配置见「介绍」页）。

```js
import '@xie-work/xie-ui';
```

## 示例

### 短信验证码

format 里每个 # 是一个数字格；填满自动派发 x-change，首格吃系统验证码自动填充（one-time-code）

```html
<x-otp format="######" label="短信验证码"></x-otp>
```

### 激活码（分组 + 大写归一）

分隔符 - 只是视觉呈现，不参与取值；uppercase 把字母键入归一为大写

```html
<x-otp format="****-****-****" uppercase label="激活码"></x-otp>
```

### IP 地址（分段 + 快捷跳段）

段内敲出 . 直接跳到下一段，不必填满三位——1.1.1.1 可自然输入；粘贴 192.168.1.1 自动按段对齐；未填满时 value 就是已录入的部分

```html
<x-otp format="###.###.###.###" label="IP 地址"></x-otp>
```

### 遮显与尺寸

mask 遮显字符（value 仍是真实字符）；size 三档

```html
<x-otp format="******" mask size="sm" label="短码 sm"></x-otp>
<x-otp format="******" mask label="短码 md"></x-otp>
<x-otp format="******" mask size="lg" label="短码 lg"></x-otp>
```

### 事件监听与 veto 回滚

逐字符收 x-input；收满提交 x-change——本例约定含 0 的验证码视为校验失败，preventDefault 后组件回滚最后一个字符

```html
<x-otp id="otp-demo" format="######" label="演示验证码"></x-otp>
<span id="otp-status" style="margin-left: 12px; font-size: 13px; color: var(--xie-color-muted)">未填完</span>
```

## 在 Vue 中 v-model

录入期宿主补发 `input`、收满落定补发 `change`（见 core/model.ts 契约），因此 `v-model` 开箱即用——下面的回显即为组件实时写回的 Vue 状态：

```html
<x-otp v-model="code" format="######"></x-otp>
```

## 设计要点

**结构模板单源**：格型（数字/字母/通用）、分段、分隔符全部由 `format` 一个属性表达，不需要 length/group/separator 三件套互相打架；取值时非空段以分隔符连接、空段连其分隔符不计。**受控友好**：程序化设 `value` / `reset()` 不派发事件；`x-change` 可取消——否决只回滚触发提交的那一个字符，整码清空在监听者里自行 `reset()`。**无障碍**：`role=group` + 每格「第 n 位，共 m 位」aria-label；键盘 ←/→/Home/End 移格、Backspace 空格回退前一格。**表单关联**（FCCE）：`name` 计入 FormData，`required` 校验「填满」。

## API

### 属性 Attributes

| 属性 | 说明 | 类型 | 默认值 |
| --- | --- | --- | --- |
| `format` | 结构模板：#=数字格、A=字母格、*=字母或数字格，其余字符渲染为分隔符（反射） | string | '******' |
| `value` | 当前值：非空段以分隔符连接；可读写，程序化写入不派发事件 | string | '' |
| `size` | 尺寸档位（格径/字号随档变化） | sm \| md \| lg | 'md' |
| `mask` | 遮显已输入字符（内层走 password 型，value 仍是真实字符） | boolean | false |
| `uppercase` | 字母归一为大写（激活码场景） | boolean | false |
| `disabled` | 是否禁用 | boolean | false |
| `readonly` | 是否只读 | boolean | false |
| `required` | 表单校验：要求填满全部格（配合 form/FCCE） | boolean | false |
| `autofocus` | 连接后自动聚焦首个空格 | boolean | false |
| `name` | 表单字段名（FCCE 的 FormData 键，反射） | string | '' |
| `label` | 无障碍名称（group 的 aria-label） | string | '' |

### 方法 Methods

| 方法 | 说明 |
| --- | --- |
| `reset()` | 清空全部格（程序化，不派发事件） |
| `focus()` | 聚焦首个空格（焦点委托进内层输入框） |

### 只读属性 Properties

| 属性 | 说明 |
| --- | --- |
| `cells` | 各格字符快照（空格为 ''），供自定义校验/回显 |
| `complete` | 是否所有格已填满 |

### 事件 Events

| 事件 | 说明 | 回调参数 |
| --- | --- | --- |
| `x-input` | 每键入/删除一个字符、粘贴分发后派发（不可取消） | { value, index }（粘贴 index=-1） |
| `x-change` | 全部格填满（complete）时派发，可 preventDefault 回滚本次字符；程序化设值不触发 | { value, cells } |

### 样式部件 Parts

| part | 说明 |
| --- | --- |
| `base` | 格子行容器 |
| `cell` | 每个输入格（原生 input） |
| `sep` | 分隔符（format 里的字面字符） |

### CSS 变量 Variables

| 变量 | 说明 | 默认 |
| --- | --- | --- |
| `--xie-otp-cell-size` | 格子边长（缺省按 size 档算） | — |
| `--xie-otp-gap` | 格间距（缺省吃 --xie-space-2） | — |
| `--xie-color-primary` | 聚焦/已填格主色 | — |

---

> 本文由 `scripts/gen-docs.mjs` 从文档站 `demo-vue/src/pages/Otp.vue` 自动生成；修改示例或文档请改源页后运行 `npm run gen:docs`。
