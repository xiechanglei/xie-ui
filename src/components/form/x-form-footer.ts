/**
 * x-form-footer —— 表单按钮区（提交/重置等操作）。
 *
 * 单独成件，只为把「按钮组对齐」与「左右布局下与控件列对齐」这两件事收敛到一处：
 *  - `align`：start | center | end（按钮组在行内的对齐，映射 justify-content）；
 *  - `label-offset`：布尔，横向布局（x-form 的 label-position=left）时按 label 列宽缩进，
 *    让按钮与控件列左边缘对齐，而不是压在 label 下面（Element Plus 式表单的经典细节）。
 *
 * 按钮无需手写派发：放在本区域内的 `<x-button command="submit"|"reset">` 向上递交命令，
 * 由所属 x-form 认领（见 core/command.ts），本件不参与接线。
 */

import { XBaseElement, html, define, type PropertyOptions, type TemplateResult } from '../../core/element.js';
import '../../tokens/index.js';
import footerStyles from './x-form-footer.css?inline';

export type FormFooterAlign = 'start' | 'center' | 'end';

class XFormFooter extends XBaseElement {
  static tag = 'x-form-footer';

  static properties: Record<string, PropertyOptions> = {
    /** 按钮对齐方式（start / center / end / between） */
    align: { type: 'String', reflect: true, default: 'start' },
    /** 为左侧 label 列留出缩进（与 x-form 的 label 轴对齐，反射） */
    labelOffset: { type: 'Boolean', reflect: true, default: false },
  };

  static styles = [footerStyles];

  declare align: FormFooterAlign;
  declare labelOffset: boolean;

  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
  }

  protected render(): TemplateResult {
    return html`<div class="footer" part="footer"><slot></slot></div>`;
  }

  protected override updated(): void {
    this.__syncLayout();
  }

  /** 重算对齐/缩进（供 x-form 布局变更与 auto 测量回填后显式驱动：footer 先于 form 升级时首读变量为空，不重算会漏缩进） */
  refreshLayout(): void {
    this.__syncLayout();
  }

  private __syncLayout(): void {
    const s = this.style;
    s.setProperty(
      '--_jc',
      this.align === 'center' ? 'center' : this.align === 'end' ? 'flex-end' : 'flex-start',
    );
    // 缩进：仅当开启且继承的表单为横向布局、且 label 宽度是具体长度（非 auto）时生效
    let offset = '0px';
    if (this.labelOffset) {
      const cs = getComputedStyle(this);
      const horizontal = cs.getPropertyValue('--form-label-position').trim() === 'left';
      const lw = cs.getPropertyValue('--form-label-width').trim();
      if (horizontal && lw && lw !== 'auto') offset = `calc(${lw} + 12px)`;
    }
    s.setProperty('--_fo', offset);
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'x-form-footer': XFormFooter;
  }
}

export { XFormFooter };
export default define(XFormFooter);
