/**
 * v-model 桥 —— 宿主「原生式」input/change 事件补发。
 *
 * 背景（Vue 3.4+ 的自定义元素 v-model 机制，读源码确认）：
 * `v-model` 编译到命中 isCustomElement 的标签时挂内置 vModelText 指令——它在**宿主**上
 * 监听 `input`（非 lazy）/`change`（lazy / vModelCheckbox / vModelRadio），回调读宿主
 * `value` / `checked` 权威属性写回框架状态。React 19 的 onChange/onInput 绑定同理。
 * 因此组件只要在「用户操作落定终态」后于宿主补发这两个原生样式事件
 * （bubbles + composed、不 cancelable、无 detail），标准 `v-model="foo"` 语法即开箱可用，
 * 无需自造 `v-x-model` 指令（自定义指令拿不到框架编译出的写回闭包，属运行时私有通道）。
 *
 * 契约（与原生控件语义对齐）：
 * - 只在用户动作落定路径派发：含 toggle()/select() 这类「用户意图委托」方法
 *   （对应原生 `input.click()` 会触发 change 的口径），纯程序性 setter 写入一律不派发；
 * - x-change 被 preventDefault 取消的值型组件**不补发**（宿主状态没变，模型无需回写）；
 *   文本型（x-input/x-textarea）回滚例外——键入期原生 input 事件已把模型带偏，
 *   回滚后必须补发 `input` 拉回权威值；
 * - 值型组件（input/textarea/select/slider/filter/group）发 input+change 两路；
 *   布尔型（checkbox/switch）只发 change——若也发 input，Vue 会把 value 字符串（'on'）
 *   灌进 v-model，布尔模型被污染；布尔件配 `type="checkbox"` 走 vModelCheckbox 读 checked。
 * - **不要幻想内层原生控件事件的「天然泄漏」**：`change` 的 composed:false，
 *   从 shadow 内的原生 input/select 根本到不了宿主（探针实测），凡用户动作落定在
 *   内层原生 change 处理里的路径必须显式补发；`input` 虽 composed:true 会泄漏，
 *   但到达宿主时组件同步处理链已跑完，两种情形都以内层监听里补发为准。
 */

/** 在宿主补发原生样式事件，供框架 v-model 回读 value/checked。kinds 缺省 input+change。 */
export function syncModelEvents(
  el: HTMLElement,
  kinds: readonly ('input' | 'change')[] = ['input', 'change'],
): void {
  for (const kind of kinds) {
    el.dispatchEvent(new Event(kind, { bubbles: true, composed: true }));
  }
}
