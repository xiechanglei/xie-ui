/**
 * x-radio —— 单选框（表单分类，原子件）。
 *
 * 与 x-checkbox 同源：shadow 内包原生 `<input type="radio">`（appearance 关自绘，键盘/无障碍白送），
 * 选中点由 CSS `:checked` 驱动；语义色 `color`、尺寸 `size` 双轴走令牌，随主题联动。
 * FCCE form 关联：选中时把 `value` 经 `internals.setFormValue` 计入外层 form（同名单选靠组互斥保证只提交一个）。
 *
 * 注意：跨自定义元素无法用原生同名互斥（radio 分组只在同一渲染树内生效），故互斥交由 x-radio-group 管理；
 * 单个裸 x-radio 独立存在时仅表现为「可勾选、点自己不会取消」的开关，需配 group 才有单选语义。
 * 事件沿用可取消的 `x-change`（detail:{ checked:true, value }）。
 */

import { XBaseElement, html, define, type PropertyOptions, type TemplateResult } from '../../core/element.js';
import { syncModelEvents } from '../../core/model.js';
import '../../tokens/index.js';
import radioStyles from './x-radio.css?inline';

export type RadioColor = 'primary' | 'secondary' | 'success' | 'warning' | 'danger' | 'info';
export type RadioSize = 'sm' | 'md' | 'lg';

class XRadio extends XBaseElement {
  static tag = 'x-radio';
  static formAssociated = true;

  static properties: Record<string, PropertyOptions> = {
    /** 是否选中（反射） */
    checked: { type: 'Boolean', reflect: true, default: false },
    /** 禁用状态（反射） */
    disabled: { type: 'Boolean', reflect: true, default: false },
    /** 必填（走原生 FCCE 校验，反射） */
    required: { type: 'Boolean', reflect: true, default: false },
    /** 表单字段名（反射） */
    name: { type: 'String', reflect: true, default: '' },
    /** 选项值（组内互斥的依据） */
    value: { type: 'String', default: '' },
    /** 标签文本（显示在圆点旁，也是无障碍名） */
    label: { type: 'String', default: '' },
    /** 尺寸档位（反射） */
    size: { type: 'String', reflect: true, default: 'md' },
    /** 强调语义色（反射） */
    color: { type: 'String', reflect: true, default: 'primary' },
  };

  static styles = [radioStyles];

  declare checked: boolean;
  declare disabled: boolean;
  declare required: boolean;
  declare name: string;
  declare value: string;
  declare label: string;
  declare size: RadioSize;
  declare color: RadioColor;

  protected internals!: ElementInternals;

  constructor() {
    super();
    this.attachShadow({ mode: 'open', delegatesFocus: true });
    this.internals = this.attachInternals();
  }

  get form(): HTMLFormElement | null {
    return this.internals.form;
  }

  /** 校验态只读接口（供 x-form / x-form-item 读取渲染错误） */
  get validity(): ValidityState {
    return this.internals.validity;
  }
  get validationMessage(): string {
    return this.internals.validationMessage;
  }
  get willValidate(): boolean {
    return this.internals.willValidate;
  }
  checkValidity(): boolean {
    return this.internals.checkValidity();
  }
  reportValidity(): boolean {
    return this.internals.reportValidity();
  }

  protected render(): TemplateResult {
    return html`<span class="box" part="box">
      <input
        class="native"
        part="native"
        type="radio"
        disabled=${this.derive(() => this.disabled)}
        aria-label=${this.derive(() => this.label || undefined)}
        aria-checked=${this.derive(() => String(!!this.checked))}
      /><span class="mark" part="mark"></span>
    </span>`;
  }

  protected firstUpdated(): void {
    this.__native().addEventListener('change', this.__onChange);
    this.__sync();
  }

  protected override updated(): void {
    this.__sync();
  }

  override disconnectedCallback(): void {
    const native = this.shadowRoot?.querySelector('input');
    if (native) native.removeEventListener('change', this.__onChange);
    super.disconnectedCallback();
  }

  formDisabledCallback(disabled: boolean): void {
    this.disabled = disabled;
  }

  /** 选中/取消。单选正常只会被置 true；force=false 供 group 清空他人时程序化调用。 */
  select(force = true): void {
    if (force && (this.disabled || this.checked)) return;
    if (!this.__dispatchChange(force)) return;
    this.checked = force;
    // v-model 桥：选中是用户意图路径（item 点击即走此处），落定后补发 change；
    // 取消选中（force=false，group 程序化清空）不补，免把本项 value 灌进框架模型
    if (force) syncModelEvents(this, ['change']);
  }

  protected __native(): HTMLInputElement {
    return this.shadowRoot!.querySelector<HTMLInputElement>('.native')!;
  }

  private __onChange = (): void => {
    const native = this.__native();
    if (native.checked === this.checked) return;
    if (!this.__dispatchChange(native.checked)) {
      this.__sync();
      return;
    }
    this.checked = native.checked;
    // v-model 桥：原生 change 跨不出 shadow（composed:false），选中落定后补发（同 x-checkbox）
    if (native.checked) syncModelEvents(this, ['change']);
  };

  private __dispatchChange(next: boolean): boolean {
    return this.dispatchEvent(
      new CustomEvent('x-change', {
        bubbles: true,
        composed: true,
        cancelable: true,
        detail: { checked: next, value: this.value },
      }),
    );
  }

  private __sync(): void {
    const native = this.shadowRoot?.querySelector<HTMLInputElement>('.native');
    if (!native) return;
    native.checked = !!this.checked;
    this.internals.setFormValue(this.checked ? this.value : null);
    if (this.required && !this.checked) {
      this.internals.setValidity({ valueMissing: true }, '请选择一项', native);
    } else {
      this.internals.setValidity({});
    }
  }

  override focus(options?: FocusOptions): void {
    const native = this.shadowRoot?.querySelector<HTMLInputElement>('.native');
    (native ?? this).focus(options);
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'x-radio': XRadio;
  }
}

export { XRadio };
export default define(XRadio);
