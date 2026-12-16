/**
 * 图表标注层（常驻数值标注的统一底层）。
 *
 * 规则：
 *  - 所有图表的常驻数值标注都必须走这里：统一样式（.data-label + 背景色 halo）、
 *    统一宽度估算与碰撞避让、统一布局预留；
 *  - 饼图的向外汇总线由 layoutPieCallouts 计算（弧边起点 → 径向外延 → 水平引线 → 两行文字），
 *    左右两侧分别按 y 排序推挤，极端拥挤时按权重保留大扇区；
 *  - 标注只做静态信息，不接管指针事件，tooltip 仍是交互补充层。
 */

import { svgEl } from './chart-base.js';
import { polarPoint, type Pt } from './path.js';

const r2 = (v: number): number => Math.round(v * 100) / 100;

/** 粗略估算文本宽度（CJK 按 1em，西文/数字按 0.58em），用于避让与半径预留 */
export function estimateTextWidth(text: string, fontSize = 11): number {
  let w = 0;
  for (const ch of text) {
    const code = ch.codePointAt(0) ?? 0;
    if (code > 0x2e7f) w += fontSize;
    else if (ch === ' ' || ch === '.' || ch === ',' || ch === ':' || ch === 'i' || ch === 'l') w += fontSize * 0.34;
    else w += fontSize * 0.6;
  }
  return w;
}

export interface LabelBounds {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** 矩形碰撞避让：先到先得，冲突（含 2px 间距）返回 null */
export class LabelPlacer {
  private boxes: LabelBounds[] = [];

  constructor(private bounds: LabelBounds) {}

  /**
   * 尝试放置一段水平文本。
   * @param x 文本锚点 x（对应 anchor）
   * @param baselineY 文本基线 y
   */
  tryPlace(
    text: string,
    x: number,
    baselineY: number,
    anchor: 'start' | 'middle' | 'end',
    fontSize = 11,
  ): LabelBounds | null {
    const w = estimateTextWidth(text, fontSize) + 2;
    const h = fontSize + 2;
    let left = anchor === 'middle' ? x - w / 2 : anchor === 'end' ? x - w : x;
    let top = baselineY - fontSize;
    const { bounds } = this;
    if (left < bounds.x) left = bounds.x;
    if (left + w > bounds.x + bounds.w) left = bounds.x + bounds.w - w;
    if (top < bounds.y) top = bounds.y;
    if (top + h > bounds.y + bounds.h) top = bounds.y + bounds.h - h;
    const rect: LabelBounds = { x: left, y: top, w, h };
    const hit = this.boxes.some(
      (b) =>
        !(
          rect.x + rect.w + 2 <= b.x ||
          b.x + b.w + 2 <= rect.x ||
          rect.y + rect.h + 1 <= b.y ||
          b.y + b.h + 1 <= rect.y
        ),
    );
    if (hit) return null;
    this.boxes.push(rect);
    return rect;
  }
}

export interface DataLabelOptions {
  anchor?: 'start' | 'middle' | 'end';
  /** 追加类名（如 data-label-name / data-label-value） */
  className?: string;
  animate?: boolean;
  delayMs?: number;
  part?: string;
}

/** 创建统一风格的 SVG 数值标注文本 */
export function createDataLabel(text: string, x: number, y: number, opts: DataLabelOptions = {}): SVGTextElement {
  const cls = ['data-label', opts.className, opts.animate ? 'anim-fade' : ''].filter(Boolean).join(' ');
  const el = svgEl('text', {
    class: cls,
    part: opts.part ?? 'value-label',
    x: r2(x),
    y: r2(y),
    'text-anchor': opts.anchor ?? 'middle',
    'aria-hidden': 'true',
  });
  if (opts.animate && opts.delayMs) el.style.animationDelay = `${opts.delayMs}ms`;
  el.textContent = text;
  return el;
}

/* -------------------------------------------------------------------------- */
/*                              饼图外置引导线布局                              */
/* -------------------------------------------------------------------------- */

export interface PieCalloutItem {
  /** 有效扇区序号（数组下标） */
  index: number;
  /** 扇区中点角度（弧度，-π/2 为 12 点方向） */
  midAngle: number;
  label: string;
  valueText: string;
  /** 权重（扇区数值），用于拥挤时优先保留大扇区 */
  weight: number;
  color?: string;
  /** 该扇区的实际外半径（玫瑰图各扇区半径不同时覆盖全局 outerR） */
  outerR?: number;
}

export interface PieCalloutLayout {
  index: number;
  side: 1 | -1;
  color?: string;
  /** 弧边起点 */
  start: Pt;
  /** 径向外延点 */
  radial: Pt;
  /** 引线水平段末端（文字前 4px） */
  leaderEnd: Pt;
  textX: number;
  labelY: number;
  valueY: number;
  anchor: 'start' | 'end';
  label: string;
  valueText: string;
}

export interface PieCalloutOptions {
  cx: number;
  cy: number;
  outerR: number;
  width: number;
  height: number;
  items: PieCalloutItem[];
  fontSize?: number;
  pad?: number;
}

/** 引线路径（弧边起点 → 径向外延 → 文字前水平端） */
export function pieCalloutPath(lo: Pick<PieCalloutLayout, 'start' | 'radial' | 'leaderEnd'>): string {
  return (
    `M ${r2(lo.start.x)} ${r2(lo.start.y)} ` +
    `L ${r2(lo.radial.x)} ${r2(lo.radial.y)} ` +
    `L ${r2(lo.leaderEnd.x)} ${r2(lo.leaderEnd.y)}`
  );
}

/**
 * 计算饼图外置引导线标注位置。
 * 左右按 cos(midAngle) 分侧；两侧各自按 y 排序后做推挤避让并夹紧边界；
 * 数量超过侧边容量时按 weight 保留大扇区，其余不显示（仍可由 tooltip 查看）。
 */
export function layoutPieCallouts(opts: PieCalloutOptions): PieCalloutLayout[] {
  const { cx, cy, outerR, width, height, items } = opts;
  const fontSize = opts.fontSize ?? 11;
  const pad = opts.pad ?? 4;
  if (!items.length) return [];

  const radialOut = 10;
  const horizontal = 14;
  const textGap = 4;
  const blockH = fontSize * 2 + 6;
  const lineGap = blockH + 6;
  const minY = pad + blockH / 2;
  const maxY = Math.max(minY, height - pad - blockH / 2);

  interface SideItem {
    item: PieCalloutItem;
    side: 1 | -1;
    desiredY: number;
    y: number;
  }

  const sides: Record<'l' | 'r', SideItem[]> = { l: [], r: [] };
  for (const item of items) {
    const side: 1 | -1 = Math.cos(item.midAngle) >= 0 ? 1 : -1;
    const itemR = item.outerR ?? outerR;
    const radial = polarPoint(cx, cy, itemR + radialOut, item.midAngle);
    const entry: SideItem = { item, side, desiredY: radial.y, y: radial.y };
    (side > 0 ? sides.r : sides.l).push(entry);
  }

  const layoutSide = (list: SideItem[]): SideItem[] => {
    if (!list.length) return list;
    list.sort((a, b) => a.desiredY - b.desiredY || a.item.index - b.item.index);
    const maxCount = Math.max(1, Math.floor((maxY - minY) / lineGap) + 1);
    let kept = list;
    if (list.length > maxCount) {
      kept = [...list]
        .sort((a, b) => b.item.weight - a.item.weight || a.item.index - b.item.index)
        .slice(0, maxCount)
        .sort((a, b) => a.desiredY - b.desiredY || a.item.index - b.item.index);
    }
    const clampY = (v: number): number => Math.max(minY, Math.min(maxY, v));
    for (const it of kept) it.y = clampY(it.desiredY);
    for (let i = 1; i < kept.length; i++) {
      kept[i].y = Math.max(kept[i].y, kept[i - 1].y + lineGap);
    }
    if (kept[kept.length - 1].y > maxY) {
      kept[kept.length - 1].y = maxY;
      for (let i = kept.length - 2; i >= 0; i--) {
        kept[i].y = Math.min(kept[i].y, kept[i + 1].y - lineGap);
      }
      if (kept[0].y < minY) {
        const shift = minY - kept[0].y;
        for (const it of kept) it.y += shift;
      }
    }
    return kept;
  };

  const result: PieCalloutLayout[] = [];
  for (const list of [layoutSide(sides.l), layoutSide(sides.r)]) {
    for (const entry of list) {
      const { item, side, y } = entry;
      const itemR = item.outerR ?? outerR;
      const start = polarPoint(cx, cy, itemR + 1, item.midAngle);
      const radial = polarPoint(cx, cy, itemR + radialOut, item.midAngle);
      const textW = Math.max(
        estimateTextWidth(item.label || '未命名', fontSize),
        estimateTextWidth(item.valueText, fontSize),
      );
      let textX = radial.x + side * (horizontal + textGap);
      /* 文字块若与圆环在纵向重叠，则沿水平方向推出圆环外，避免压到扇区 */
      const blockTop = y - 2 - fontSize;
      const blockBottom = y + fontSize + 4;
      const nearestY = Math.max(blockTop, Math.min(blockBottom, cy));
      const dy = Math.abs(nearestY - cy);
      if (dy < itemR) {
        const halfChord = Math.sqrt(itemR * itemR - dy * dy);
        if (side > 0) textX = Math.max(textX, cx + halfChord + 6);
        else textX = Math.min(textX, cx - halfChord - 6);
      }
      if (side > 0) {
        if (textX + textW > width - pad) textX = Math.max(radial.x + 2, width - pad - textW);
      } else {
        if (textX - textW < pad) textX = Math.min(radial.x - 2, pad + textW);
      }
      const leaderEnd = { x: textX - side * textGap, y };
      result.push({
        index: item.index,
        side,
        color: item.color,
        start,
        radial,
        leaderEnd,
        textX,
        labelY: y - 2,
        valueY: y + fontSize + 1,
        anchor: side > 0 ? 'start' : 'end',
        label: item.label || '未命名',
        valueText: item.valueText,
      });
    }
  }
  return result;
}
