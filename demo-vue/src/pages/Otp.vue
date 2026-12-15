<script setup lang="ts">
// OTP 验证码：多格代码输入。静态示例走 Demo 卡；「v-model」例为本页 Vue 直绑 live 区。
import { ref } from 'vue';
import Demo from '../components/Demo.vue';
import CodeBlock from '../components/CodeBlock.vue';
import ApiTable from '../components/ApiTable.vue';

const vmodelVal = ref('');

// 事件监听 + veto 回滚：含 0 的完成值被拒绝（模拟服务端校验失败）
const EVENT_SOURCE = `<x-otp id="otp-demo" format="######" label="演示验证码"></x-otp>
<span id="otp-status" style="margin-left: 12px; font-size: 13px; color: var(--xie-color-muted)">未填完</span>`;

const setupOtpEvent = (root: HTMLElement) => {
  const otp = root.querySelector('#otp-demo');
  const status = root.querySelector('#otp-status');
  if (!otp) return;
  otp.addEventListener('x-input', (e: Event) => {
    const d = (e as CustomEvent<{ value: string }>).detail;
    if (status) status.textContent = d.value ? `录入中：${d.value}` : '未填完';
  });
  otp.addEventListener('x-change', (e: Event) => {
    const d = (e as CustomEvent<{ value: string }>).detail;
    if (d.value.includes('0')) {
      e.preventDefault(); // 拒绝本次提交：组件回滚触发提交的最后一个字符
      if (status) status.textContent = `「${d.value}」校验失败（含 0），已回滚`;
      return;
    }
    if (status) status.textContent = `校验通过：${d.value}`;
  });
};

// API 表数据（严格对齐 src/components/otp/x-otp.ts）
const OTP_PROPS_ROWS = [
  ['format', '结构模板：#=数字格、A=字母格、*=字母或数字格，其余字符渲染为分隔符（反射）', 'string', "'******'"],
  ['value', '当前值：非空段以分隔符连接；可读写，程序化写入不派发事件', 'string', "''"],
  ['size', '尺寸档位（格径/字号随档变化）', 'sm | md | lg', "'md'"],
  ['mask', '遮显已输入字符（内层走 password 型，value 仍是真实字符）', 'boolean', 'false'],
  ['uppercase', '字母归一为大写（激活码场景）', 'boolean', 'false'],
  ['disabled', '是否禁用', 'boolean', 'false'],
  ['readonly', '是否只读', 'boolean', 'false'],
  ['required', '表单校验：要求填满全部格（配合 form/FCCE）', 'boolean', 'false'],
  ['autofocus', '连接后自动聚焦首个空格', 'boolean', 'false'],
  ['name', '表单字段名（FCCE 的 FormData 键，反射）', 'string', "''"],
  ['label', '无障碍名称（group 的 aria-label）', 'string', "''"],
];
const OTP_METHODS_ROWS = [
  ['reset()', '清空全部格（程序化，不派发事件）'],
  ['focus()', '聚焦首个空格（焦点委托进内层输入框）'],
];
const OTP_READS_ROWS = [
  ['cells', "各格字符快照（空格为 ''），供自定义校验/回显"],
  ['complete', '是否所有格已填满'],
];
const OTP_EVENTS_ROWS = [
  ['x-input', '每键入/删除一个字符、粘贴分发后派发（不可取消）', '{ value, index }（粘贴 index=-1）'],
  ['x-change', '全部格填满（complete）时派发，可 preventDefault 回滚本次字符；程序化设值不触发', '{ value, cells }'],
];
const OTP_PARTS_ROWS = [
  ['base', '格子行容器'],
  ['cell', '每个输入格（原生 input）'],
  ['sep', '分隔符（format 里的字面字符）'],
];
const OTP_VARS_ROWS = [
  ['--xie-otp-cell-size', '格子边长（缺省按 size 档算）', '—'],
  ['--xie-otp-gap', '格间距（缺省吃 --xie-space-2）', '—'],
  ['--xie-color-primary', '聚焦/已填格主色', '—'],
];
</script>

<template>
  <div>
    <h1>OTP 验证码</h1>
    <p class="lead">
      多格代码输入：每输入一个字符自动跳下一格。用 <code>format</code> 结构模板定义格型与分段——
      短信验证码、带分隔符的激活码、乃至 IP 地址这类「中间有间隔符号」的分段输入都是同一个组件。
    </p>

    <h2>引入</h2>
    <p>入口只做注册，引入后可直接在模板里书写 <code>x-otp</code> 标签（Vue 侧配置见「介绍」页）。</p>
    <CodeBlock code="import '@xie-work/xie-ui';" lang="javascript" />

    <h2>示例</h2>

    <Demo
      title="短信验证码"
      desc="format 里每个 # 是一个数字格；填满自动派发 x-change，首格吃系统验证码自动填充（one-time-code）"
      :source='`
<x-otp format="######" label="短信验证码"></x-otp>
`'
    />

    <Demo
      title="激活码（分组 + 大写归一）"
      desc='分隔符 - 只是视觉呈现，不参与取值；uppercase 把字母键入归一为大写'
      :source='`
<x-otp format="****-****-****" uppercase label="激活码"></x-otp>
`'
    />

    <Demo
      title="IP 地址（分段 + 快捷跳段）"
      desc="段内敲出 . 直接跳到下一段，不必填满三位——1.1.1.1 可自然输入；粘贴 192.168.1.1 自动按段对齐；未填满时 value 就是已录入的部分"
      :source='`
<x-otp format="###.###.###.###" label="IP 地址"></x-otp>
`'
    />

    <Demo
      title="遮显与尺寸"
      desc="mask 遮显字符（value 仍是真实字符）；size 三档"
      :source='`
<x-otp format="******" mask size="sm" label="短码 sm"></x-otp>
<x-otp format="******" mask label="短码 md"></x-otp>
<x-otp format="******" mask size="lg" label="短码 lg"></x-otp>
`'
    />

    <Demo
      title="事件监听与 veto 回滚"
      desc="逐字符收 x-input；收满提交 x-change——本例约定含 0 的验证码视为校验失败，preventDefault 后组件回滚最后一个字符"
      :source="EVENT_SOURCE"
      :setup="setupOtpEvent"
    />

    <h2>在 Vue 中 v-model</h2>
    <p>
      录入期宿主补发 <code>input</code>、收满落定补发 <code>change</code>（见 core/model.ts 契约），
      因此 <code>v-model</code> 开箱即用——下面的回显即为组件实时写回的 Vue 状态：
    </p>
    <div style="display: flex; align-items: center; gap: 16px; flex-wrap: wrap">
      <x-otp v-model="vmodelVal" format="######" label="v-model 演示" />
      <span style="font-size: 13px; color: var(--xie-color-muted)">模型值：<code>{{ vmodelVal || '（空）' }}</code></span>
    </div>
    <CodeBlock
      code='<x-otp v-model="code" format="######"></x-otp>'
      lang="xml"
    />

    <h2>设计要点</h2>
    <p>
      <b>结构模板单源</b>：格型（数字/字母/通用）、分段、分隔符全部由 <code>format</code> 一个属性表达，
      不需要 length/group/separator 三件套互相打架；取值时非空段以分隔符连接、空段连其分隔符不计。
      <b>受控友好</b>：程序化设 <code>value</code> / <code>reset()</code> 不派发事件；
      <code>x-change</code> 可取消——否决只回滚触发提交的那一个字符，整码清空在监听者里自行 <code>reset()</code>。
      <b>无障碍</b>：<code>role=group</code> + 每格「第 n 位，共 m 位」aria-label；键盘 ←/→/Home/End 移格、Backspace 空格回退前一格。
      <b>表单关联</b>（FCCE）：<code>name</code> 计入 FormData，<code>required</code> 校验「填满」。
    </p>

    <h2>API</h2>
    <ApiTable title="属性 Attributes" :columns="['属性', '说明', '类型', '默认值']" :rows="OTP_PROPS_ROWS" />
    <ApiTable title="方法 Methods" :columns="['方法', '说明']" :rows="OTP_METHODS_ROWS" />
    <ApiTable title="只读属性 Properties" :columns="['属性', '说明']" :rows="OTP_READS_ROWS" />
    <ApiTable title="事件 Events" :columns="['事件', '说明', '回调参数']" :rows="OTP_EVENTS_ROWS" />
    <ApiTable title="样式部件 Parts" :columns="['part', '说明']" :rows="OTP_PARTS_ROWS" />
    <ApiTable title="CSS 变量 Variables" :columns="['变量', '说明', '默认']" :rows="OTP_VARS_ROWS" />
  </div>
</template>
