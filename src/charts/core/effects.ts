/**
 * 内置氛围效果：flow（数据流动）与 pulse（焦点脉冲）。
 *
 * 与第三方扩展共用 registerChartEffect 注册机制；所有图元通过稳定的 SVG 类名
 * （.chart-line / .chart-bar / .chart-slice / .chart-funnel / .chart-point）识别，
 * 不依赖各图表私有实现。
 */

import { registerChartEffect, type ChartEffectContext } from './motion.js';

const SVG_NS = 'http://www.w3.org/2000/svg';

function el<K extends keyof SVGElementTagNameMap>(
  tag: K,
  attrs?: Record<string, string | number | undefined>,
): SVGElementTagNameMap[K] {
  const node = document.createElementNS(SVG_NS, tag);
  if (attrs) {
    for (const [k, v] of Object.entries(attrs)) {
      if (v !== undefined) node.setAttribute(k, String(v));
    }
  }
  return node;
}

let uid = 0;
const nextId = (prefix: string): string => `${prefix}-${++uid}`;

function parseTime(v: string, fallbackMs: number): number {
  const text = v.trim();
  if (!text) return fallbackMs;
  const n = parseFloat(text);
  if (!Number.isFinite(n)) return fallbackMs;
  if (text.endsWith('ms')) return n;
  if (text.endsWith('s')) return n * 1000;
  return n;
}

function flowDurationMs(ctx: ChartEffectContext): number {
  let raw = '';
  try {
    raw = getComputedStyle(ctx.chart).getPropertyValue('--xie-chart-flow-duration');
  } catch {
    raw = '';
  }
  return Math.max(400, parseTime(raw, 2400));
}

function hoverAnchor(svg: SVGSVGElement): Element | null {
  const hover = svg.querySelector('.hover-layer');
  return hover && hover.parentNode === svg ? hover : null;
}

function insertBeforeHover(svg: SVGSVGElement, node: Element): void {
  const anchor = hoverAnchor(svg);
  if (anchor) svg.insertBefore(node, anchor);
  else svg.appendChild(node);
}

/* ---------------------------------- flow --------------------------------- */

registerChartEffect('flow', (ctx) => {
  const { svg } = ctx;
  const animations: Animation[] = [];
  const created: Element[] = [];
  const defsAdded: Element[] = [];
  let createdDefs: SVGDefsElement | null = null;
  const ensureDefs = (): SVGDefsElement => {
    if (createdDefs) return createdDefs;
    const existing = svg.querySelector('defs');
    if (existing) return existing as SVGDefsElement;
    createdDefs = el('defs');
    svg.insertBefore(createdDefs, svg.firstChild);
    return createdDefs;
  };

  /* 折线 / 迷你图：沿路径行进的高光短划（叠加一层白色描边，WAAPI 驱动 dashoffset） */
  const lines = Array.from(svg.querySelectorAll<SVGPathElement>('path.chart-line'));
  lines.forEach((path, idx) => {
    const clone = path.cloneNode(true) as SVGPathElement;
    clone.removeAttribute('pathLength');
    clone.removeAttribute('class');
    clone.removeAttribute('style');
    clone.removeAttribute('part');
    clone.setAttribute('aria-hidden', 'true');
    clone.setAttribute('class', 'flow-trail');
    path.parentNode?.insertBefore(clone, path.nextSibling);
    created.push(clone);
    let len = 0;
    try {
      len = path.getTotalLength();
    } catch {
      len = 0;
    }
    if (len > 1) {
      const dash = Math.min(22, Math.max(6, len * 0.16));
      const gap = len;
      clone.style.strokeDasharray = `${dash} ${gap}`;
      const duration = flowDurationMs(ctx) * (1 + (idx % 3) * 0.12);
      animations.push(
        clone.animate(
          [{ strokeDashoffset: 0 }, { strokeDashoffset: -(dash + gap) }],
          { duration, iterations: Infinity, easing: 'linear' },
        ),
      );
    }
  });

  /* 柱状图 / 条形图：柱体内扫光（clipPath 裁出柱形 + 渐变亮带沿主轴循环） */
  const bars = Array.from(svg.querySelectorAll<SVGPathElement>('path.chart-bar'));
  if (bars.length) {
    const gradIds: Record<'v' | 'h', string> = { v: '', h: '' };
    const ensureGrad = (horizontal: boolean): string => {
      const key = horizontal ? 'h' : 'v';
      if (gradIds[key]) return gradIds[key];
      const defs = ensureDefs();
      const id = nextId('chart-flow-grad');
      const grad = horizontal
        ? el('linearGradient', { id, x1: 0, y1: 0, x2: 1, y2: 0 })
        : el('linearGradient', { id, x1: 0, y1: 0, x2: 0, y2: 1 });
      grad.append(
        el('stop', { offset: '0%', 'stop-color': '#fff', 'stop-opacity': 0 }),
        el('stop', { offset: '50%', 'stop-color': '#fff', 'stop-opacity': 0.42 }),
        el('stop', { offset: '100%', 'stop-color': '#fff', 'stop-opacity': 0 }),
      );
      defs.appendChild(grad);
      defsAdded.push(grad);
      gradIds[key] = id;
      return id;
    };
    bars.forEach((bar, idx) => {
      let bbox: DOMRect;
      try {
        bbox = bar.getBBox();
      } catch {
        return;
      }
      if (!bbox.width || !bbox.height) return;
      const horizontal = bar.classList.contains('chart-bar-h');
      const gradId = ensureGrad(horizontal);
      const clipId = nextId('chart-flow-clip');
      const clip = el('clipPath', { id: clipId });
      const shape = bar.cloneNode(false) as SVGPathElement;
      shape.removeAttribute('class');
      shape.removeAttribute('style');
      shape.removeAttribute('part');
      shape.setAttribute('fill', '#000');
      clip.appendChild(shape);
      ensureDefs().appendChild(clip);
      defsAdded.push(clip);

      const band = Math.max(10, (horizontal ? bbox.width : bbox.height) * 0.56);
      const rect = horizontal
        ? el('rect', {
            x: bbox.x - band,
            y: bbox.y,
            width: band,
            height: bbox.height,
            fill: `url(#${gradId})`,
          })
        : el('rect', {
            x: bbox.x,
            y: bbox.y - band,
            width: bbox.width,
            height: band,
            fill: `url(#${gradId})`,
          });
      const g = el('g', { 'clip-path': `url(#${clipId})`, class: 'flow-sheen', 'aria-hidden': 'true' });
      g.appendChild(rect);
      insertBeforeHover(svg, g);
      created.push(g);
      const distance = Math.ceil((horizontal ? bbox.width : bbox.height) + band + 8);
      const duration = Math.max(700, flowDurationMs(ctx) * 0.85);
      const frames = horizontal
        ? [{ transform: 'translateX(0px)' }, { transform: `translateX(${distance}px)` }]
        : [{ transform: 'translateY(0px)' }, { transform: `translateY(${distance}px)` }];
      animations.push(
        rect.animate(frames, {
          duration: duration + (idx % 5) * 90,
          iterations: Infinity,
          easing: 'cubic-bezier(0.4, 0, 0.2, 1)',
          delay: (idx % 8) * 90,
        }),
      );
    });
  }

  /* 饼图 / 圆环 / 漏斗：白色高光扇区副本按序错峰亮起，形成绕圈/顺层的流动波 */
  const slices = Array.from(svg.querySelectorAll<SVGPathElement>('path.chart-slice, path.chart-funnel'));
  slices.forEach((slice, idx) => {
    const clone = slice.cloneNode(true) as SVGPathElement;
    clone.removeAttribute('style');
    clone.removeAttribute('class');
    clone.removeAttribute('part');
    clone.removeAttribute('data-slice');
    clone.removeAttribute('data-stage');
    clone.setAttribute('aria-hidden', 'true');
    clone.setAttribute('class', 'flow-slice');
    const delay = idx * Math.round(flowDurationMs(ctx) / Math.max(6, slices.length + 2));
    clone.style.animationDelay = `${delay}ms`;
    slice.parentNode?.insertBefore(clone, slice.nextSibling);
    created.push(clone);
  });

  /* 雷达：面积多边形（或轮廓多边形）白色副本按系列错峰亮起 */
  let radars = Array.from(svg.querySelectorAll<SVGPathElement>('path.chart-radar'));
  if (!radars.length) radars = Array.from(svg.querySelectorAll<SVGPathElement>('path.chart-radar-line'));
  radars.forEach((path, idx) => {
    const clone = path.cloneNode(true) as SVGPathElement;
    clone.removeAttribute('style');
    clone.removeAttribute('class');
    clone.removeAttribute('part');
    clone.setAttribute('aria-hidden', 'true');
    clone.setAttribute('class', 'flow-radar');
    const delay = idx * Math.round(flowDurationMs(ctx) / Math.max(6, radars.length + 2));
    clone.style.animationDelay = `${delay}ms`;
    path.parentNode?.insertBefore(clone, path.nextSibling);
    created.push(clone);
  });

  /* 仪表盘：进度弧白色高光副本按序错峰亮起 */
  const gauges = Array.from(svg.querySelectorAll<SVGPathElement>('path.chart-gauge'));
  gauges.forEach((path, idx) => {
    const clone = path.cloneNode(true) as SVGPathElement;
    clone.removeAttribute('style');
    clone.removeAttribute('class');
    clone.removeAttribute('part');
    clone.removeAttribute('pathLength');
    clone.setAttribute('aria-hidden', 'true');
    clone.setAttribute('class', 'flow-gauge');
    const delay = idx * Math.round(flowDurationMs(ctx) / Math.max(6, gauges.length + 2));
    clone.style.animationDelay = `${delay}ms`;
    path.parentNode?.insertBefore(clone, path.nextSibling);
    created.push(clone);
  });

  /* 矩形树图：叶子矩形白色高光按序错峰亮起 */
  const leaves = Array.from(svg.querySelectorAll<SVGRectElement>('rect.treemap-leaf'));
  leaves.forEach((leaf, idx) => {
    const clone = leaf.cloneNode(true) as SVGRectElement;
    clone.removeAttribute('style');
    clone.removeAttribute('class');
    clone.removeAttribute('part');
    clone.removeAttribute('data-leaf');
    clone.setAttribute('aria-hidden', 'true');
    clone.setAttribute('class', 'flow-leaf');
    const delay = idx * Math.round(flowDurationMs(ctx) / Math.max(6, leaves.length + 2));
    clone.style.animationDelay = `${delay}ms`;
    leaf.parentNode?.insertBefore(clone, leaf.nextSibling);
    created.push(clone);
  });

  /* 热力图：单元格白色高光按行序错峰扫描 */
  const cells = Array.from(svg.querySelectorAll<SVGRectElement>('rect.chart-cell'));
  cells.forEach((cell, idx) => {
    if (cell.classList.contains('heat-empty')) return;
    const clone = cell.cloneNode(true) as SVGRectElement;
    clone.removeAttribute('style');
    clone.removeAttribute('class');
    clone.removeAttribute('part');
    clone.removeAttribute('data-row');
    clone.removeAttribute('data-col');
    clone.setAttribute('aria-hidden', 'true');
    clone.setAttribute('class', 'flow-cell');
    const delay = idx * Math.round(flowDurationMs(ctx) / Math.max(6, cells.length + 2));
    clone.style.animationDelay = `${delay}ms`;
    cell.parentNode?.insertBefore(clone, cell.nextSibling);
    created.push(clone);
  });

  /* 散点 / 气泡：各点按序错峰亮起白色光晕，形成扫描流动感 */
  const points = Array.from(svg.querySelectorAll<SVGCircleElement>('circle.chart-point'));
  points.forEach((point, idx) => {
    const clone = point.cloneNode(true) as SVGCircleElement;
    clone.removeAttribute('style');
    clone.removeAttribute('class');
    clone.removeAttribute('part');
    clone.setAttribute('aria-hidden', 'true');
    clone.setAttribute('class', 'flow-dot');
    const delay = idx * Math.round(flowDurationMs(ctx) / Math.max(6, points.length + 2));
    clone.style.animationDelay = `${delay}ms`;
    point.parentNode?.insertBefore(clone, point.nextSibling);
    created.push(clone);
  });

  return () => {
    for (const a of animations) {
      try {
        a.cancel();
      } catch {
        /* 已分离节点的动画取消失败时忽略 */
      }
    }
    for (const node of created) node.remove();
    for (const node of defsAdded) node.remove();
    if (createdDefs?.isConnected && !createdDefs.childElementCount) createdDefs.remove();
  };
});

/* ---------------------------------- pulse -------------------------------- */

interface PulsePoint {
  x: number;
  y: number;
  color?: string;
  /** 矩形锚点（如热力单元格）宽高，缺省按圆点半径 3.5 渲染 */
  w?: number;
  h?: number;
  rx?: number;
}

registerChartEffect('pulse', (ctx) => {
  const { svg } = ctx;
  const points = Array.isArray(ctx.meta.pulsePoints) ? (ctx.meta.pulsePoints as PulsePoint[]) : [];
  const created: SVGElement[] = [];
  points.forEach((p, idx) => {
    if (typeof p.x !== 'number' || typeof p.y !== 'number') return;
    const isRect = typeof p.w === 'number' && typeof p.h === 'number' && p.w > 0 && p.h > 0;
    for (let ring = 0; ring < 2; ring++) {
      const node = isRect
        ? el('rect', {
            class: 'pulse-ring pulse-square',
            'aria-hidden': 'true',
            x: p.x - (p.w as number) / 2,
            y: p.y - (p.h as number) / 2,
            width: p.w,
            height: p.h,
            rx: p.rx ?? 3,
          })
        : el('circle', { class: 'pulse-ring', 'aria-hidden': 'true' });
      if (!isRect) {
        node.setAttribute('cx', String(p.x));
        node.setAttribute('cy', String(p.y));
        node.setAttribute('r', '3.5');
      }
      node.style.stroke = p.color || 'var(--xie-color-primary)';
      node.style.animationDelay = `${idx * 400 + ring * 900}ms`;
      insertBeforeHover(svg, node);
      created.push(node);
    }
  });
  return () => {
    for (const c of created) c.remove();
  };
});
