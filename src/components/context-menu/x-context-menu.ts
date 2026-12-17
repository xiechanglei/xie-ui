/**
 * x-context-menu —— 右键菜单（反馈分类）。
 *
 * x-popover 的「跟手」子集：不靠点击触发件开合，而是宿主区域内**右键**（移动端长按在安卓 Chrome
 * 天然同路径）在鼠标指针处弹出菜单。开合副作用（外部点关、Esc 栈、焦点陷阱+归还、断连清理、
 * 点行即关并派发 x-select）全部继承 x-popover，此处只换锚点、加触发器。
 *
 * 结构（与 dropdown 同构的包裹式，语义自成一套不蹭 dropdown 件）：
 *   <x-context-menu>
 *     <div class="editor">在这片区域右键…</div>          ← 默认插槽：可右击的宿主内容
 *     <x-context-content>                                ← 自动挂 slot="content"
 *       <x-context-item value="copy" note="⌘C">复制</x-context-item>
 *       <x-context-item value="paste">粘贴</x-context-item>
 *     </x-context-content>
 *   </x-context-menu>
 * 行用 <x-context-item>（禁用/图标/备注/语义色都在件上），也可用 <hr> 分隔、<x-context-content label> 分节。
 *
 * 与 dropdown 的分野在锚点：dropdown 贴触发件矩形，本件贴**指针**（零尺寸虚拟锚点、gap=0），
 * 因此滚动不再有意义地跟随——closeOnScroll 置真（对齐原生右键菜单）。
 *
 * 属性：open / placement 继承自 x-popover（placement 缺省 bottom，即面板左上角落在指针右下）；
 * 另新增 `disabled`（反射）：整体停用本菜单——右击不再压原生菜单（x-open 取消只是「不弹」，
 * 原生菜单已被压制不会回来，要交回原生就靠本属性）。
 * 事件：
 *  - x-open    右击命中、即将弹出时派发（bubbles/composed，<b>可取消</b>），detail:{ x, y, target, originalEvent }。
 *              这是动态菜单的唯一入口：在处理器里按 target（如 `e.target.closest('tr')`）同步改行
 *              （禁用/增删/改文案）；`preventDefault()` 则本次不弹出（无效区域交回原生菜单语义）。
 *  - x-select  继承并扩展：点行即关，detail:{ item, originalEvent }——item 是被点的 <x-context-item>
 *              （读它的 value/label 即可），originalEvent 是那次 contextmenu，需要更细上下文时自取。
 * 方法：show()/hide()/toggle() 仍可用（无右击记录时退回宿主矩形定位，等同 popover）。
 * 定制：暴露 part="anchor" / part="panel"，item 侧 part="base"/"label"/"note"。
 *
 * 已知边界：iOS Safari 长按不派发 contextmenu（触屏需自备长按逻辑）；宿主内选词后松开右键不触发，
 * 与文本选择并不冲突。子菜单/级联与面板内 ↑↓ 漫游未做（见 plan.md）。
 */

import { define, type PropertyOptions } from '../../core/element.js';
import type { AnchorAlign, AnchorRect } from '../../core/anchor.js';
// 面板皮肤沿用 popover（fixed 落位/阴影/动画），收口参数（内边距/最大高/滚动条）写在本件 CSS
import popoverStyles from '../popover/x-popover.css?inline';
import { XPopover } from '../popover/x-popover.js';
import contextMenuStyles from './x-context-menu.css?inline';
import './x-context-content.js';
import './x-context-item.js';

/** 指针虚拟锚点（零尺寸矩形的位置） */
type Point = { x: number; y: number };

class XContextMenu extends XPopover {
  static override tag = 'x-context-menu';

  /** 基座读 ctor.properties（静态自字段）会遮蔽父类声明，新增属性必须显式展开继承项 */
  static override properties: Record<string, PropertyOptions> = {
    ...XPopover.properties,
    /** 整体停用自定义右键菜单：右击交回浏览器原生菜单（反射） */
    disabled: { type: 'Boolean', reflect: true, default: false },
  };

  static override styles = [popoverStyles, contextMenuStyles];

  /** —— 覆盖父类旋钮：菜单行语义 + 贴指针 + 滚动即关 —— */
  protected override panelAlign: AnchorAlign = 'start';
  protected override closeOnChoose = true;
  protected override popupKind = 'menu';
  protected override anchorGap = 0;
  protected override closeOnScroll = true;

  declare disabled: boolean;

  /** 最近一次右击的指针位置（虚拟锚点）；未记录时 anchorRect 退回宿主矩形 */
  private __point: Point | undefined;
  /** 最近一次 contextmenu 事件，供 x-select 的 detail 带回上下文 */
  private __contextEvent: MouseEvent | undefined;

  protected override firstUpdated(): void {
    super.firstUpdated();
    this.addEventListener('contextmenu', this.__onContextMenu);
  }

  override disconnectedCallback(): void {
    this.removeEventListener('contextmenu', this.__onContextMenu);
    super.disconnectedCallback();
  }

  /** 锚点矩形取源：指针处零尺寸矩形，使面板左上角落在右击点（翻转/夹紧由 placePanel 兜） */
  protected override anchorRect(): AnchorRect {
    const p = this.__point;
    if (!p) return super.anchorRect();
    return { left: p.x, top: p.y, width: 0, height: 0 };
  }

  /** 陷阱只锁面板：宿主那块区域是被操作的正文/目标内容，不该混进 Tab 环（面板引用稳定，供 releaseFocus 回查） */
  protected override trapScope(): HTMLElement {
    return this.shadowRoot!.querySelector<HTMLElement>('.panel')!;
  }

  /** 点行派发 x-select 时带回那次右击事件，开发者据此取原始命中目标 */
  protected override __emitSelect(target: Element): void {
    super.__emitSelect(target, { originalEvent: this.__contextEvent });
  }

  private __onContextMenu = (event: MouseEvent): void => {
    if (this.disabled) return; // 关掉自定义菜单时不动原生菜单（交还浏览器）
    const panel = this.shadowRoot?.querySelector<HTMLElement>('.panel');
    // 面板内右击（含选词后的右键）：压掉原生菜单即可，不该把已开的菜单挪到指针下重开
    if (panel && event.composedPath().includes(panel)) {
      event.preventDefault();
      return;
    }
    event.preventDefault();
    this.__point = { x: event.clientX, y: event.clientY };
    this.__contextEvent = event;
    const request = new CustomEvent('x-open', {
      bubbles: true,
      composed: true,
      cancelable: true,
      detail: {
        x: event.clientX,
        y: event.clientY,
        target: event.target as Element,
        originalEvent: event,
      },
    });
    // 先派发的意义：处理器里同步改完行，本帧之后面板尺寸即新内容，落位一次到位（无需二次重排）
    if (!this.dispatchEvent(request)) {
      this.__point = undefined;
      this.__contextEvent = undefined;
      return;
    }
    if (this.open) {
      // 已开着（同一宿主内换处右击）：值没变不会走 updated，直接重定位
      this.__position();
      return;
    }
    this.open = true;
  };
}

declare global {
  interface HTMLElementTagNameMap {
    'x-context-menu': XContextMenu;
  }
}

export { XContextMenu };
export default define(XContextMenu);
