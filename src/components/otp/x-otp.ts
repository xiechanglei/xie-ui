/**
 * x-otp —— 多格代码输入（验证码 / 激活码 / 分段码，表单分类）。
 *
 * 核心是结构模板 `format`：`#`=数字格、`A`=字母格、`*`=字母或数字格，各渲染为一个方格；
 * 模板里的其余字符（`.` `-` 空格等）渲染为格间分隔符、不参与输入与取值。一套机制覆盖三类场景：
 * 短信验证码 `format="######"`、激活码 `format="****-****-****"`、IP 地址 `format="###.###.###.###"`。
 *
 * 交互：键入即跳下一格；敲出与「后随分隔符」相同的字符（如 IP 输入 `.`）则跳过本段剩余格——
 * `1.1.1.1` 这类短段也能自然输入；Backspace 空格时回前一格清除；←/→/Home/End 移格；
 * 粘贴从当前格起按模板对齐分发（分隔符命中即跳段，无效字符自动丢弃）。首格 autocomplete
 * 为 one-time-code，吃系统短信验证码自动填充。
 *
 * 取值：`value` = 各段已填字符拼接、段间以分隔符连接，空段连同其分隔符不计（部分录入即部分值）。
 * 事件：每键入/删除一个字符派发不可取消的 `x-input`（detail:{ value, index }，粘贴 index=-1）；
 * 全部格填满（complete）时派发可取消的 `x-change`（detail:{ value, cells }）——被
 * preventDefault 则回滚触发本次提交的那个字符（服务端校验失败清空重填等场景自行 reset()）。
 * 程序化设 value / reset() 不派发任何事件。
 *
 * v-model 桥（见 core/model.ts）：录入期宿主补发 `input`（模型实时跟随部分值），
 * complete 落定补发 `input`+`change`。本件是值型控件，双路都发。
 * FCCE：`name` 计入 FormData（值为当前 value）；`required` 要求填满全部格。
 * `mask` 用原生 password 型遮显字符（真值仍在 cells/value 里）；`uppercase` 把字母归一为大写。
 *
 * 边界（刻意的取舍）：format 末尾的字面字符忽略（尾随分隔符无输入语义）；段内字符恒左紧凑，
 * value 重组不保留「空格跳段」的位置信息（如 1..1 归一为 1.1）。
 */

import { XBaseElement, html, define, type PropertyOptions, type TemplateResult } from '../../core/element.js';
import { syncModelEvents } from '../../core/model.js';
import '../../tokens/index.js';
import otpStyles from './x-otp.css?inline';

/** 尺寸档位 */
export type OtpSize = 'sm' | 'md' | 'lg';

/** 格 token 的字符约束 */
interface CellSpec {
  re: RegExp;
  numeric: boolean;
}
const CELL_TOKENS: Record<string, CellSpec> = {
  '#': { re: /\d/, numeric: true },
  A: { re: /[a-zA-Z]/, numeric: false },
  '*': { re: /[a-zA-Z0-9]/, numeric: false },
};

/** format 解析出的「段」：同一分隔符簇下的一组格；lit = 该段前的字面分隔符（首段为 ''） */
interface SegMeta {
  cells: number[];
  lit: string;
}

class XOtp extends XBaseElement {
  static tag = 'x-otp';
  /** 开启 form 关联（FCCE）：值经 internals 计入外层 <form> 的 FormData */
  static formAssociated = true;

  static properties: Record<string, PropertyOptions> = {
    /** 结构模板：`#` 数字格、`A` 字母格、`*` 字母数字格，其余字符作为分隔符（反射） */
    format: { type: 'String', reflect: true, default: '******' },
    /** 当前拼接值（程序化赋值不派发事件） */
    value: { type: 'String', default: '' },
    /** 尺寸档位（反射） */
    size: { type: 'String', reflect: true, default: 'md' },
    /** 以密码方式遮显字符（真值仍在 value 中，反射） */
    mask: { type: 'Boolean', reflect: true, default: false },
    /** 字母自动转大写（反射） */
    uppercase: { type: 'Boolean', reflect: true, default: false },
    /** 禁用状态（反射） */
    disabled: { type: 'Boolean', reflect: true, default: false },
    /** 只读状态（反射） */
    readonly: { type: 'Boolean', reflect: true, default: false },
    /** 必填：要求填满全部格（反射） */
    required: { type: 'Boolean', reflect: true, default: false },
    /** 挂载后自动聚焦首格（反射） */
    autofocus: { type: 'Boolean', reflect: true, default: false },
    /**
     * 表单字段名（反射，FormData 键）
     *
     * name 反射：FCCE 的 FormData 键取自宿主 name attribute
     */
    name: { type: 'String', reflect: true, default: '' },
    /** 无障碍名（aria-label） */
    label: { type: 'String', default: '' },
  };

  static styles = [otpStyles];

  declare format: string;
  declare value: string;
  declare size: OtpSize;
  declare mask: boolean;
  declare uppercase: boolean;
  declare disabled: boolean;
  declare readonly: boolean;
  declare required: boolean;
  declare autofocus: boolean;
  declare name: string;
  declare label: string;

  /** FCCE 内部句柄 */
  protected internals!: ElementInternals;

  /** 权威内部态：每格字符（'' 为空），与 format 的格 token 一一对应 */
  private __cells: string[] = [];
  private __segs: SegMeta[] = [];
  /** 格索引 -> 所属段索引 / 格 token 约束（build 时并行产出） */
  private __cellSeg: number[] = [];
  private __cellSpec: CellSpec[] = [];
  private __inputs: HTMLInputElement[] = [];
  /** 上次构建格子所用的 format（变化即重建） */
  private __built = '';

  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    this.internals = this.attachInternals();
  }

  /* -------------------------------- 公开读面 -------------------------------- */

  /** 各格字符快照（含空格的 ''），供调试/自定义校验 */
  get cells(): string[] {
    return [...this.__cells];
  }
  /** 是否所有格已填满 */
  get complete(): boolean {
    return this.__cells.length > 0 && this.__cells.every((c) => c !== '');
  }

  /* ------------------------------- FCCE 样板面 ------------------------------- */

  get form(): HTMLFormElement | null {
    return this.internals.form;
  }
  get validity(): ValidityState {
    return this.internals.validity;
  }
  get validationMessage(): string {
    return this.internals.validationMessage;
  }
  checkValidity(): boolean {
    return this.internals.checkValidity();
  }
  reportValidity(): boolean {
    return this.internals.reportValidity();
  }
  formDisabledCallback(disabled: boolean): void {
    this.disabled = disabled;
  }

  /** 焦点委托给首个空格（全满则首格） */
  override focus(options?: FocusOptions): void {
    const at = this.__cells.findIndex((c) => c === '');
    (this.__inputs[at === -1 ? 0 : at] ?? this).focus(options);
  }

  /** 清空全部格（程序化：不派发任何事件） */
  reset(): void {
    this.__cells.fill('');
    this.value = '';
    this.__paintAll();
    this.__syncForm();
  }

  /* --------------------------------- 渲染 --------------------------------- */

  protected render(): TemplateResult {
    return html`<div
      class="base"
      part="base"
      role="group"
      aria-label=${this.derive(() => this.label || undefined)}
      aria-disabled=${this.derive(() => (this.disabled ? 'true' : undefined))}
    ></div>`;
  }

  protected firstUpdated(): void {
    this.__build();
    // 首连时基类不会为「连接前到达的 attribute」排更新，这里主动消化一次初始值
    this.__syncFromSignal();
    this.__syncForm();
    if (this.autofocus && !this.disabled) this.focus();
  }

  protected override updated(): void {
    if (this.format !== this.__built) this.__build();
    this.__syncFromSignal();
    this.__syncCellAttrs();
    this.__syncForm();
  }

  /** 按 format 重建 shadow 内的格子与分隔符（结构变化即整体重排，格数很小无需增量化） */
  private __build(): void {
    const base = this.shadowRoot!.querySelector<HTMLElement>('.base')!;
    base.textContent = '';
    this.__cells = [];
    this.__segs = [];
    this.__cellSeg = [];
    this.__cellSpec = [];
    this.__inputs = [];
    this.__built = this.format;

    let pendingLit = '';
    let seg: SegMeta | null = null;
    for (const ch of this.format) {
      const spec = CELL_TOKENS[ch];
      if (!spec) {
        pendingLit += ch;
        continue;
      }
      // 新段判据：首格，或此前积累了字面分隔符。format 末尾的孤立分隔符无格可领，按边界取舍忽略
      if (!seg || pendingLit) {
        seg = { cells: [], lit: pendingLit };
        pendingLit = '';
        this.__segs.push(seg);
      }
      const idx = this.__cells.length;
      this.__cells.push('');
      this.__cellSeg.push(this.__segs.length - 1);
      this.__cellSpec.push(spec);
      seg.cells.push(idx);

      const input = document.createElement('input');
      input.className = 'cell';
      input.part = 'cell';
      input.maxLength = 1;
      input.autocomplete = idx === 0 ? 'one-time-code' : 'off';
      input.spellcheck = false;
      input.inputMode = spec.numeric ? 'numeric' : 'text';
      input.type = this.mask ? 'password' : 'text';
      input.addEventListener('input', this.__onInput);
      input.addEventListener('keydown', this.__onKeydown);
      input.addEventListener('paste', this.__onPaste);
      // 聚焦即全选：再次键入直接覆盖本格，免得 maxlength=1 把新字符吞了不产生 input 事件
      input.addEventListener('focus', () => input.select());
      base.appendChild(input);
      this.__inputs.push(input);
    }
    // 分隔符 span 补挂在所属段首格之前（先攒后插：循环里段首格已先入场）
    for (let s = 1; s < this.__segs.length; s++) {
      const lit = this.__segs[s].lit;
      if (!lit) continue;
      const span = document.createElement('span');
      span.className = 'sep';
      span.part = 'sep';
      span.textContent = lit;
      base.insertBefore(span, this.__inputs[this.__segs[s].cells[0]]);
    }
    // 总格数此刻才可知，统一回填 aria-label
    const n = this.__cells.length;
    this.__inputs.forEach((inp, i) => inp.setAttribute('aria-label', `第 ${i + 1} 位，共 ${n} 位`));
  }

  /* ------------------------------ 输入交互处理 ------------------------------ */

  private __onInput = (event: Event): void => {
    const input = event.target as HTMLInputElement;
    const ci = this.__inputs.indexOf(input);
    if (ci === -1 || this.disabled || this.readonly) return;
    const chars = [...input.value];
    if (!chars.length) {
      // 原生途径的清空（全选后删除等）
      this.__commit(ci, '');
      return;
    }
    const ch = chars[chars.length - 1]!;
    // 快捷跳段：敲出后随分隔符（IP 输入 `.`），本格保持原样，直接落到下一段首格
    const next = this.__segs[this.__cellSeg[ci] + 1];
    if (next && ch === next.lit) {
      input.value = this.__cells[ci];
      this.__focusCell(next.cells[0]);
      return;
    }
    if (!this.__cellSpec[ci].re.test(ch)) {
      input.value = this.__cells[ci]; // 与格型不符的字符直接忽略
      return;
    }
    const norm = this.uppercase ? ch.toUpperCase() : ch;
    if (norm !== this.__cells[ci]) this.__commit(ci, norm);
    else input.value = norm;
    if (!this.complete) this.__focusCell(ci + 1);
  };

  private __onKeydown = (event: KeyboardEvent): void => {
    const input = event.target as HTMLInputElement;
    const ci = this.__inputs.indexOf(input);
    if (ci === -1) return;
    const at = this.__cells[ci] !== '' ? ci : ci - 1;
    switch (event.key) {
      case 'Backspace':
        event.preventDefault();
        if (this.disabled || this.readonly) return;
        if (at >= 0) {
          // keydown 被拦，内层不产生原生 input，删除路径的宿主同步全靠 settle 自补（native=false）
          this.__commit(at, '', false);
          this.__focusCell(at);
        }
        break;
      case 'ArrowLeft':
        event.preventDefault();
        this.__focusCell(ci - 1);
        break;
      case 'ArrowRight':
        event.preventDefault();
        this.__focusCell(ci + 1);
        break;
      case 'Home':
        event.preventDefault();
        this.__focusCell(0);
        break;
      case 'End':
        event.preventDefault();
        this.__focusCell(this.__cells.length - 1);
        break;
    }
  };

  private __onPaste = (event: ClipboardEvent): void => {
    if (this.disabled || this.readonly) return;
    const text = event.clipboardData?.getData('text') ?? '';
    if (!text) return;
    event.preventDefault();
    const ci = this.__inputs.indexOf(event.target as HTMLInputElement);
    const prev = [...this.__cells];
    this.__distribute(text, Math.max(ci, 0));
    this.__paintAll();
    const firstEmpty = this.__cells.findIndex((c) => c === '');
    this.__focusCell(firstEmpty === -1 ? this.__cells.length - 1 : firstEmpty);
    // 粘贴路径 preventDefault 压掉了内层原生 input 事件，宿主事件面全靠 settle 自补（native=false）
    this.__settle(prev, -1, false);
  };

  /* --------------------------------- 值内核 --------------------------------- */

  /** 单格提交：写权威态 -> 重算 value -> x-input + complete 落定流程 */
  private __commit(ci: number, ch: string, native = true): void {
    const prev = [...this.__cells];
    this.__cells[ci] = ch;
    this.__paintCell(ci);
    this.__settle(prev, ci, native);
  }

  /**
   * 一轮用户动作的收尾：回写 value 信号、派发事件、v-model 桥与表单同步。
   * x-change 被否决则整格回滚到动作前快照（value 同步回退，内层输入框经 __paintAll 复位）。
   *
   * v-model 桥取材自 x-input 先例：键入/删除期内层原生 input 事件（composed:true）自然泄到宿主，
   * 组件不再叠发（否则宿主 input 计数翻倍）；但 change 的 composed:false 泄不出（探针实证），
   * 落定需自补。native=false（粘贴：preventDefault 压掉了原生 input）时才自补 input；
   * 否决回滚也要补 input 把模型拉回权威值（x-input 回滚重同步同口径）。
   */
  private __settle(prev: string[], index: number, native = true): void {
    const val = this.__assemble();
    this.value = val;
    this.dispatchEvent(new CustomEvent('x-input', { bubbles: true, composed: true, detail: { value: val, index } }));
    if (this.complete) {
      const ok = this.dispatchEvent(
        new CustomEvent('x-change', { bubbles: true, composed: true, cancelable: true, detail: { value: val, cells: [...this.__cells] } }),
      );
      if (!ok) {
        this.__cells = prev;
        this.value = this.__assemble();
        this.__paintAll();
        syncModelEvents(this, ['input']);
        return;
      }
      syncModelEvents(this, native ? ['change'] : ['input', 'change']);
    } else if (!native) {
      // 录入期让 v-model 跟随部分值；「完成」语义由上面的 x-change 承担
      syncModelEvents(this, ['input']);
    }
    this.__syncForm();
  }

  /** value = 非空段字符拼接，段间以该段分隔符连接（首个非空段不带前导分隔符） */
  private __assemble(): string {
    let out = '';
    for (const seg of this.__segs) {
      const v = seg.cells.map((i) => this.__cells[i]).join('');
      if (!v) continue;
      out += (out ? seg.lit : '') + v;
    }
    return out;
  }

  /**
   * 从字符串按模板分发到格（from 起）。分隔符感知：
   * 当前字符 === 本段前导分隔符且处于段首 → 吃掉继续；=== 后随分隔符 → 跳到下一段首格；
   * 其余不匹配格型的字符（空格、错误分隔符、越型字母）丢弃。
   */
  private __distribute(str: string, from: number): void {
    let p = 0;
    let ci = from;
    while (ci < this.__cells.length && p < str.length) {
      const seg = this.__segs[this.__cellSeg[ci]];
      const ch = str[p];
      if (seg.cells[0] === ci && seg.lit && ch === seg.lit) {
        p++;
        continue;
      }
      const next = this.__segs[this.__cellSeg[ci] + 1];
      if (next && ch === next.lit) {
        p++;
        ci = next.cells[0];
        continue;
      }
      if (this.__cellSpec[ci].re.test(ch)) {
        this.__cells[ci] = this.uppercase ? ch.toUpperCase() : ch;
        p++;
        ci++;
        continue;
      }
      p++;
    }
  }

  /** 信号 -> 权威态的单向消化（attribute 初始值 / 程序化 set value）；用户路径下两者恒等即空转 */
  private __syncFromSignal(): void {
    if (this.value === this.__assemble()) return;
    this.__cells.fill('');
    this.__distribute(this.value ?? '', 0);
    this.__paintAll();
  }

  /* --------------------------------- 同步面 --------------------------------- */

  private __focusCell(i: number): void {
    if (i < 0 || i >= this.__inputs.length) return;
    this.__inputs[i].focus();
  }

  private __paintCell(ci: number): void {
    const input = this.__inputs[ci];
    if (!input) return;
    input.value = this.__cells[ci];
    input.classList.toggle('filled', this.__cells[ci] !== '');
  }

  private __paintAll(): void {
    for (let i = 0; i < this.__inputs.length; i++) this.__paintCell(i);
  }

  /** mask/readonly/disabled 逐格同步（内层是真 input，样式禁用不够） */
  private __syncCellAttrs(): void {
    for (const input of this.__inputs) {
      input.type = this.mask ? 'password' : 'text';
      input.readOnly = this.readonly;
      input.disabled = this.disabled;
    }
  }

  /** FCCE：值计入 FormData；required 且未填满则缺失 */
  private __syncForm(): void {
    this.internals.setFormValue(this.__assemble() || null);
    if (this.required && !this.complete) {
      const anchor = this.__inputs.find((_, i) => this.__cells[i] === '') ?? this.__inputs[0];
      this.internals.setValidity({ valueMissing: true }, '请输入完整', anchor);
    } else {
      this.internals.setValidity({});
    }
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'x-otp': XOtp;
  }
}

export { XOtp };
export default define(XOtp);
