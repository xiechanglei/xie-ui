/**
 * x-icon —— 框架内置图标组件（基础分类）。
 *
 * 渲染本 UI 库其它组件实际用到的 SVG 图标（集中登记于内部 icons.ts 注册表，不派生更多图标以保持体积精简）。
 * 通过 `name` 选择图标；`size` 设定尺寸（任意 CSS 长度或纯数字按 px，缺省 1em 随字号）；`label` 提供无障碍名，
 * 留空则视为装饰性图标（aria-hidden）。图标描边统一 `stroke="currentColor"`，颜色随文本色/主题联动。
 */

import { XBaseElement, html, define, type PropertyOptions, type TemplateResult } from '../../core/element.js';
import '../../tokens/index.js';
import iconStyles from './x-icon.css?inline';
import { getIcon, hasIcon, registerIcon, registerIcons, type XuiGlobal } from './icons.js';

class XIcon extends XBaseElement {
  static tag = 'x-icon';

  static properties: Record<string, PropertyOptions> = {
    /** 内置图标名（见图标注册表；也可经 window.Xui.registerIcon 扩展） */
    name: { type: 'String', reflect: true, default: '' },
    /** 图标尺寸：任意 CSS 长度或纯数字（按 px）；缺省 1em 随字号 */
    size: { type: 'String', default: '' },
    /** 无障碍名；留空则视为装饰性图标（aria-hidden） */
    label: { type: 'String', default: '' },
  };

  static styles = [iconStyles];

  declare name: string;
  declare size: string;
  declare label: string;

  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
  }

  protected render(): TemplateResult {
    return html`<svg
      class="svg"
      part="svg"
      viewBox="0 0 24 24"
      fill="none"
      role="img"
      aria-hidden=${this.derive(() => (this.label ? undefined : 'true'))}
      aria-label=${this.derive(() => this.label || undefined)}
    ></svg>`;
  }

  protected firstUpdated(): void {
    this.__paint();
  }

  protected override updated(): void {
    this.__paint();
  }

  /** 同步 size → 尺寸变量，并把注册表内容注入 <svg>（模板引擎不插 HTML，故用 innerHTML） */
  private __paint(): void {
    const size = numOrUnit(this.size, 'px');
    if (size) this.style.setProperty('--_icon-size', size);
    else this.style.removeProperty('--_icon-size');
    const svg = this.shadowRoot?.querySelector('svg');
    if (svg) svg.innerHTML = getIcon(this.name);
  }
}

/** 纯数字补单位（'16'→'16px'）；已带单位/令牌则原样透传；空值返回空串（spinner/progress 同款） */
function numOrUnit(v: string, unit: string): string {
  if (!v) return '';
  return /^\d*\.?\d+$/.test(v) ? v + unit : v;
}

/**
 * 全局机制挂载点 window.Xui —— 有意不进 ESM 导出面（本库对外只有组件与组件类型）。
 * 应用侧用它注册自己的图标：window.Xui?.registerIcons({ home: '<path .../>' })。
 */
declare global {
  interface Window {
    /** xie-ui 运行时机制入口；首次加载组件时创建，重复加载不覆盖 */
    Xui?: XuiGlobal;
  }
}

if (typeof window !== 'undefined' && !window.Xui) {
  window.Xui = { registerIcon, registerIcons, hasIcon };
}

declare global {
  interface HTMLElementTagNameMap {
    'x-icon': XIcon;
  }
}

export { XIcon };
export default define(XIcon);
