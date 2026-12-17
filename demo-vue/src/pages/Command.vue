<script setup lang="ts">
// 命令体系页：xie-ui 的跨层消息协议 command —— 触发方怎么喊、接收方怎么认领、外层如何旁听与拦截。
import Demo from '../components/Demo.vue';
import CodeBlock from '../components/CodeBlock.vue';
import ApiTable from '../components/ApiTable.vue';

// —— 触发方 / 接收方清单 ——
const TRIGGER_ROWS = [
  ['x-button command', '声明式触发（目前全库唯一带 command 属性的组件）', '点击时把属性值作为命令名向上递交；disabled / loading / x-click 被取消时不递交'],
  ['x-drawer-header / x-dialog-header', '内置触发（组件内部代码派发）', '头部关闭按钮不持有宿主浮层引用，点击即向上递交 close；链上无人认领时退化为自派 x-close 交给使用者接'],
  ['任意元素 + 手写事件', '消费者自定义触发', 'command 承载在公开的 x-command 事件上，任何元素派发同结构事件即与按钮等价（见下方示例）'],
];

const RECEIVER_ROWS = [
  ['x-form', 'submit / reset', '提交（先走校验，派发可取消的 x-submit）/ 还原初始值快照'],
  ['x-dialog', 'close', '调用 hide()（仍经过可取消的 x-close；el.closable = false 时照旧可用）'],
  ['x-drawer', 'close', '同上，关闭本抽屉'],
  ['x-popover', 'close', '关闭本气泡'],
  ['页面原生 <form>', 'submit / reset（兜底）', '链上无人认领时，自动退回最近的原生 form 代为 requestSubmit() / reset()'],
];

// —— 展示用代码片段 ——
const SNIP_PROTO = `<!-- 典型接线：一个按钮同时身处 dialog 与 form 之内 -->
<x-dialog>
  <x-form>
    <!-- 字段... -->
    <x-form-footer>
      <!-- submit 被最近的 x-form 就近认领 -->
      <x-button command="submit">提交</x-button>
      <!-- close 越过 x-form（它不认这个命令）继续上传，被 x-dialog 认领 -->
      <x-button command="close">取消</x-button>
    </x-form-footer>
  </x-form>
</x-dialog>`;

const SNIP_LISTEN = `// 旁听：任何祖先都能听——事件是公开的，只是认领语义私有
board.addEventListener('x-command', (e) => {
  const { name, source, arg } = e.detail; // 命令名 / 发起元素 / 可选参数
  // 注意认 e.detail.source 而不是 e.target：事件穿越 shadow 时 target 会被重定向
  console.log(name, source, arg, e.defaultPrevented /* true = 已有组件认领 */);
});`;

const SNIP_INTERCEPT = `// 拦截：想抢在处理者前面，必须用 capture（捕获阶段自上而下先过你这一站）
board.addEventListener('x-command', (e) => {
  if (locked) e.preventDefault(); // 软拦截：认领方见 defaultPrevented 即让路，事件继续冒、仍可旁听
  // e.stopPropagation();        // 硬截断：事件到此为止，以上所有人收不到（会连旁听一起屏蔽，慎用）
}, { capture: true });`;

const SNIP_CUSTOM = `// 自定义触发件：手写一次与 x-button 等价的派发
el.addEventListener('click', () => {
  el.dispatchEvent(new CustomEvent('x-command', {
    bubbles: true, composed: true, cancelable: true, // composed 才穿得过 shadow 边界
    detail: { name: 'close', source: el },           // 带参数时再加 arg 字段
  }));
});`;

const SNIP_EXTEND = `// 库内组件认领命令：继承 XBaseElement 后只需一行白名单声明
class XPlayer extends XBaseElement {
  static tag = 'x-player';
  static commands = { play: 'start', stop: 'pause' }; // 命令名 → 实例方法名

  start() { /* ... */ }
  pause() { /* ... */ }
}
// 之后 <x-button command="play"> 放进 x-player 内部即可驱动它，无需任何接线代码`;

// —— 演示卡交互（source 里的 script 仅展示，真实效果由此处 Vue 侧绑定）——
function setupBasic(root: HTMLElement) {
  const open = root.querySelector('#cmd1-open')!;
  const dlg = root.querySelector('#cmd1-dlg') as unknown as { show: () => void };
  open.addEventListener('click', () => dlg.show());
}

function setupBystander(root: HTMLElement) {
  const board = root.querySelector('#cmd2-board') as HTMLElement;
  const open = root.querySelector('#cmd2-open')!;
  const dlg = root.querySelector('#cmd2-dlg') as unknown as { show: () => void };
  const lock = root.querySelector('#cmd2-lock') as HTMLInputElement;
  const log = root.querySelector('#cmd2-log') as HTMLElement;
  open.addEventListener('click', () => dlg.show());

  let justIntercepted = false;
  // capture：抢在 x-dialog 认领前拦截
  board.addEventListener(
    'x-command',
    (e) => {
      justIntercepted = false;
      if (lock.checked && (e as CustomEvent).detail.name === 'close') {
        e.preventDefault();
        justIntercepted = true;
      }
    },
    { capture: true },
  );
  // bubble：记录最终归宿（拦截 / 被认领 / 无人认领）
  board.addEventListener('x-command', (e) => {
    const name = (e as CustomEvent).detail.name;
    const fate = justIntercepted ? '已被外层拦截，对话框没关' : e.defaultPrevented ? '已被 x-dialog 认领' : '无人认领，无副作用';
    const line = document.createElement('div');
    line.textContent = `x-command: ${name} → ${fate}`;
    log.prepend(line);
    while (log.children.length > 6) log.lastElementChild?.remove();
  });
}
</script>

<template>
  <div>
    <h1>命令体系 command</h1>
    <p class="lead">
      command 是组件之间的「消息协议」：触发件（如按钮）只管向上<b>喊</b>一个意图（<code>close</code>、<code>submit</code>……），
      链上登记了认领表的祖先组件接住并处理；没人认领就什么都不发生。按钮不认识对话框，也不认识表单。
    </p>

    <h2>协议如何工作</h2>
    <p>一条命令走三段路：</p>
    <ul>
      <li><b>触发侧</b>：把 <code>command</code> 属性变成一次 <code>x-command</code> 事件，向上传播（<code>composed</code>，穿得过 shadow 边界）；</li>
      <li><b>传播</b>：沿祖先链冒泡，<b>就近优先</b>——第一个认领者 <code>preventDefault()</code> 后，外层组件见到 <code>defaultPrevented</code> 自动让路，不需要谁阻断传播；</li>
      <li><b>接收侧</b>：组件用白名单认领表（<code>static commands = { 命令名: 方法名 }</code>）声明接哪些命令，未登记的一律不接。</li>
    </ul>
    <p>命令的语义是「<b>请求</b>做某事」而非「已经做了某事」：认领方有权不接，也有权后处理（如 <code>x-dialog</code> 收到 close 后走 <code>hide()</code>，内部还会派发可取消的 <code>x-close</code>）。</p>
    <CodeBlock :code="SNIP_PROTO" lang="xml" />

    <h2>触发方与接收方</h2>
    <p>
      声明式属性目前只有 <code>x-button</code> 提供；但协议并不绑定按钮——浮层头部的内置关闭按钮也是代码直接派发的，
      任何元素手写一次同结构事件即可获得同等能力。
    </p>
    <ApiTable title="可以产生 command 的（触发侧）" :columns="['来源', '方式', '说明']" :rows="TRIGGER_ROWS" />
    <ApiTable title="可以接收 command 的（认领侧）" :columns="['元素', '认领的命令', '效果']" :rows="RECEIVER_ROWS" />

    <h2>上手示例</h2>
    <Demo
      title="命令传递"
      desc="打开只绑了 click；对话框里两个按钮都没拿过它的引用、没绑过 click，关闭全靠 command=&quot;close&quot;"
      :source='`
<x-button id="cmd1-open" variant="solid">打开对话框</x-button>
<x-dialog id="cmd1-dlg" title="命令传递" subtitle="下面两个按钮都没绑过 click">
  <p style="margin: 0">取消按钮只写了 command="close"——按钮不知道对话框的存在，对话框也不需要认识这颗按钮。</p>
  <x-dialog-footer>
    <x-button command="close" variant="outline" color="default">取消</x-button>
    <x-button command="close">确定</x-button>
  </x-dialog-footer>
</x-dialog>
`'
      :setup="setupBasic"
    />

    <h2>两条使用规则</h2>
    <ul>
      <li><b>触发件必须放在目标组件内部</b>：命令只沿冒泡链（祖先链）上传，把按钮和 form 写成兄弟节点，<code>submit</code> 就够不着 form。</li>
      <li><b>就近优先</b>：嵌套浮层时命令交给最里面认领它的那个——对话框里的气泡中放 <code>command="close"</code>，先关气泡而不是整个对话框。</li>
    </ul>
    <p>链上无人认领时：<code>submit</code> / <code>reset</code> 退回最近的<b>页面原生 <code>&lt;form&gt;</code></b> 代为执行；其余命令静默无副作用。</p>

    <h2>旁听与拦截</h2>
    <p>
      协议是「<b>公开事件、私有语义</b>」：认领表藏在组件内部，但 <code>x-command</code> 事件本身在任何祖先上都可监听——
      放一个 div 包住一片区域，就能观察（埋点、日志）甚至拦截（页面级锁定、权限）下面所有命令。
    </p>
    <CodeBlock :code="SNIP_LISTEN" lang="javascript" />
    <p>拦截分两档：认领用 <code>preventDefault()</code>（软拦截，上层处理者让路但事件继续冒，旁听不受影响）；<code>stopPropagation()</code> 则彻底截断传播（连旁听者一起屏蔽，非常规手段）。想抢在处理者前面必须挂 <b>capture</b>——冒泡阶段事件先过内层组件、才轮到你。</p>
    <CodeBlock :code="SNIP_INTERCEPT" lang="javascript" />
    <Demo
      title="外层旁听与拦截"
      desc="外层 div 监听每一条 x-command；勾选锁定后在 capture 阶段 preventDefault，对话框的认领逻辑会自动让路"
      :column="true"
      :source='`
<div id="cmd2-board" style="display: flex; flex-direction: column; gap: 10px; padding: 12px; border: 1px dashed #d0d5dd; border-radius: 8px;">
  <div style="display: flex; gap: 16px; align-items: center; flex-wrap: wrap;">
    <x-button id="cmd2-open" variant="solid">打开对话框</x-button>
    <label style="display: inline-flex; gap: 6px; align-items: center; font-size: 13px;">
      <input id="cmd2-lock" type="checkbox" /> 外层拦截 close（capture preventDefault）
    </label>
    <x-button command="no-such-cmd" variant="outline" color="default">喊一条无人认领的命令</x-button>
  </div>
  <x-dialog id="cmd2-dlg" title="旁听演示">
    <x-dialog-footer>
      <x-button command="close">关闭</x-button>
    </x-dialog-footer>
  </x-dialog>
  <div id="cmd2-log" style="font-size: 12px; color: #667085; display: flex; flex-direction: column; gap: 2px;"></div>
</div>
`'
      :setup="setupBystander"
    />

    <h2>扩展 command 体系</h2>
    <h3>自定义触发件</h3>
    <p>不想用 x-button 触发时，派发一次同结构事件即可——事件名、载荷形状就是协议本身：</p>
    <CodeBlock :code="SNIP_CUSTOM" lang="javascript" />
    <h3>自定义认领组件</h3>
    <p>
      库内组件通过继承基类并声明一行认领表来接收命令（x-form / x-dialog / x-drawer / x-popover 全是这个写法）。
      注意：本库定位即插即用，<code>XBaseElement</code> 与认领机制目前属于库内部实现、未对外导出——
      外部自定义组件建议走「旁听 + 自行处理」的方式承接命令，而不是自己认领。
    </p>
    <CodeBlock :code="SNIP_EXTEND" lang="javascript" />

    <h2>设计取舍</h2>
    <ul>
      <li><b>单一事件名 <code>x-command</code> + detail.name</b>，而非每个命令一个事件名——避免与原生 <code>&lt;dialog&gt;</code> 的 close 事件撞名；</li>
      <li><b>显式白名单认领</b>，不做「链上有同名方法就调」的反射——否则 <code>command="remove"</code> 就能点到基类方法；</li>
      <li><b>认领靠 preventDefault 而非 stopPropagation</b>——外层让路但链路完整，旁听能力永远保留；</li>
      <li><b>submit/reset 保留原生 form 兜底</b>——没用 x-form、只拿原生 form 包内容的页面照样有效。</li>
    </ul>
  </div>
</template>
