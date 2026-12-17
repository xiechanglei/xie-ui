/**
 * 图表路径几何：折线（直线 / 单调三次平滑）、面积、扇形弧。
 * 纯函数，输出 SVG path `d` 字符串。
 */

export interface Pt {
  x: number;
  y: number;
}

const r2 = (v: number): number => Math.round(v * 100) / 100;

/** 阶梯折线 path：水平-垂直步进（先水平到下一 x，再垂直切换 y） */
export function stepPath(points: Pt[]): string {
  const n = points.length;
  if (!n) return '';
  if (n === 1) return `M ${r2(points[0].x)} ${r2(points[0].y)}`;
  let d = `M ${r2(points[0].x)} ${r2(points[0].y)}`;
  for (let i = 1; i < n; i++) {
    d += ` H ${r2(points[i].x)} V ${r2(points[i].y)}`;
  }
  return d;
}

/** 折线 path：smooth=true 用单调三次 Hermite（不过冲），step=true 用阶梯线（优先于 smooth），否则直线 */
export function linePath(points: Pt[], smooth = false, step = false): string {
  const n = points.length;
  if (!n) return '';
  if (n === 1) return `M ${r2(points[0].x)} ${r2(points[0].y)}`;
  if (step) return stepPath(points);
  if (!smooth || n === 2) {
    return points.map((p, i) => `${i ? 'L' : 'M'} ${r2(p.x)} ${r2(p.y)}`).join(' ');
  }
  const dx: number[] = [];
  const slopes: number[] = [];
  for (let i = 1; i < n; i++) {
    const h = points[i].x - points[i - 1].x || 1e-6;
    dx[i] = h;
    slopes[i] = (points[i].y - points[i - 1].y) / h;
  }
  // 单调三次样条切线（Fritsch–Carlson）：先取相邻斜率调和均值，再限制不过冲
  const t = new Array<number>(n);
  t[0] = slopes[1];
  t[n - 1] = slopes[n - 1];
  for (let i = 1; i < n - 1; i++) {
    if (slopes[i] * slopes[i + 1] <= 0) {
      t[i] = 0;
    } else {
      const w1 = 2 * dx[i + 1] + dx[i];
      const w2 = dx[i + 1] + 2 * dx[i];
      t[i] = (w1 + w2) / (w1 / slopes[i] + w2 / slopes[i + 1]);
    }
  }
  for (let i = 1; i < n; i++) {
    const m = slopes[i];
    if (m === 0) {
      t[i - 1] = 0;
      t[i] = 0;
      continue;
    }
    const a = t[i - 1] / m;
    const b = t[i] / m;
    const h = Math.hypot(a, b);
    if (h > 3) {
      const k = 3 / h;
      t[i - 1] = k * a * m;
      t[i] = k * b * m;
    }
  }
  let d = `M ${r2(points[0].x)} ${r2(points[0].y)}`;
  for (let i = 1; i < n; i++) {
    const prev = points[i - 1];
    const cur = points[i];
    const h = dx[i];
    const c1x = prev.x + h / 3;
    const c1y = prev.y + (t[i - 1] * h) / 3;
    const c2x = cur.x - h / 3;
    const c2y = cur.y - (t[i] * h) / 3;
    d += ` C ${r2(c1x)} ${r2(c1y)}, ${r2(c2x)} ${r2(c2y)}, ${r2(cur.x)} ${r2(cur.y)}`;
  }
  return d;
}

/** 面积 path：折线闭合到基线 baselineY */
export function areaPath(points: Pt[], baselineY: number, smooth = false, step = false): string {
  if (points.length < 2) return '';
  const line = linePath(points, smooth, step);
  const first = points[0];
  const last = points[points.length - 1];
  return `${line} L ${r2(last.x)} ${r2(baselineY)} L ${r2(first.x)} ${r2(baselineY)} Z`;
}

/** 带状面积 path：上方折线 + 反向下方基线闭合（堆叠面积用；两数组等长且 x 对齐） */
export function bandAreaPath(top: Pt[], bottom: Pt[], smooth = false, step = false): string {
  if (top.length < 2 || bottom.length !== top.length) return '';
  const upper = linePath(top, smooth, step);
  const rev = bottom.slice().reverse();
  let lower = `L ${r2(rev[0].x)} ${r2(rev[0].y)}`;
  if (step) {
    for (let i = 1; i < rev.length; i++) lower += ` H ${r2(rev[i].x)} V ${r2(rev[i].y)}`;
  } else {
    for (let i = 1; i < rev.length; i++) lower += ` L ${r2(rev[i].x)} ${r2(rev[i].y)}`;
  }
  return `${upper} ${lower} Z`;
}

/** 多边形 path：按顺序连接各点，默认闭合（雷达网格环与数据多边形共用） */
export function polygonPath(points: Pt[], closed = true): string {
  const n = points.length;
  if (!n) return '';
  let d = `M ${r2(points[0].x)} ${r2(points[0].y)}`;
  for (let i = 1; i < n; i++) d += ` L ${r2(points[i].x)} ${r2(points[i].y)}`;
  return closed ? `${d} Z` : d;
}

/** 极坐标 → 直角坐标（角度以 -π/2 为 12 点方向基准，调用方自行加偏移） */
export function polarPoint(cx: number, cy: number, r: number, angle: number): Pt {
  return { x: cx + r * Math.cos(angle), y: cy + r * Math.sin(angle) };
}

/** 圆弧 path：从 start 到 end 沿 SVG 正方向（顺/逆由 end-start 符号决定）绘制；用于仪表盘轨道与进度弧 */
export function arcPath(cx: number, cy: number, r: number, start: number, end: number): string {
  const delta = end - start;
  const sweep = Math.min(Math.abs(delta), Math.PI * 2 - 1e-4);
  if (sweep <= 1e-6 || r <= 0) return '';
  const dir = delta >= 0 ? 1 : -1;
  const p1 = polarPoint(cx, cy, r, start);
  const p2 = polarPoint(cx, cy, r, start + dir * sweep);
  const large = sweep > Math.PI ? 1 : 0;
  const sweepFlag = dir > 0 ? 1 : 0;
  return `M ${r2(p1.x)} ${r2(p1.y)} A ${r2(r)} ${r2(r)} 0 ${large} ${sweepFlag} ${r2(p2.x)} ${r2(p2.y)}`;
}

/** 饼 / 环扇区 path（start/end 为弧度；innerR=0 即实心扇形） */
export function slicePath(
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  start: number,
  end: number,
): string {
  const eps = 1e-4;
  const sweep = Math.min(end - start, Math.PI * 2 - eps);
  const s = start;
  const e = start + sweep;
  const large = sweep > Math.PI ? 1 : 0;
  const p1 = polarPoint(cx, cy, outerR, s);
  const p2 = polarPoint(cx, cy, outerR, e);
  if (innerR <= 0.01) {
    return `M ${r2(cx)} ${r2(cy)} L ${r2(p1.x)} ${r2(p1.y)} A ${r2(outerR)} ${r2(outerR)} 0 ${large} 1 ${r2(p2.x)} ${r2(p2.y)} Z`;
  }
  const p3 = polarPoint(cx, cy, innerR, e);
  const p4 = polarPoint(cx, cy, innerR, s);
  return (
    `M ${r2(p1.x)} ${r2(p1.y)} ` +
    `A ${r2(outerR)} ${r2(outerR)} 0 ${large} 1 ${r2(p2.x)} ${r2(p2.y)} ` +
    `L ${r2(p3.x)} ${r2(p3.y)} ` +
    `A ${r2(innerR)} ${r2(innerR)} 0 ${large} 0 ${r2(p4.x)} ${r2(p4.y)} Z`
  );
}

/** 柱形圆角矩形路径：round 指明圆角落在哪一侧（正值柱圆顶 / 负值柱圆底） */
export function barPath(
  x: number,
  yTop: number,
  w: number,
  h: number,
  r: number,
  round: 'top' | 'bottom' | 'none' = 'none',
): string {
  const rr = Math.max(0, Math.min(r, w / 2, h / 2));
  const x0 = r2(x);
  const x1 = r2(x + w);
  const y0 = r2(yTop);
  const y1 = r2(yTop + h);
  if (rr === 0 || round === 'none') {
    return `M ${x0} ${y0} H ${x1} V ${y1} H ${x0} Z`;
  }
  if (round === 'top') {
    return (
      `M ${x0} ${y1} V ${r2(yTop + rr)} Q ${x0} ${y0} ${r2(x + rr)} ${y0} ` +
      `H ${r2(x + w - rr)} Q ${x1} ${y0} ${x1} ${r2(yTop + rr)} V ${y1} Z`
    );
  }
  return (
    `M ${x0} ${y0} V ${r2(yTop + h - rr)} Q ${x0} ${y1} ${r2(x + rr)} ${y1} ` +
    `H ${r2(x + w - rr)} Q ${x1} ${y1} ${x1} ${r2(yTop + h - rr)} V ${y0} Z`
  );
}

/** 横向柱形圆角矩形路径：round 指明圆角落在哪一侧（正值柱圆右端 / 负值柱圆左端） */
export function barPathH(
  x: number,
  yTop: number,
  w: number,
  h: number,
  r: number,
  round: 'right' | 'left' | 'none' = 'none',
): string {
  const rr = Math.max(0, Math.min(r, w / 2, h / 2));
  const x0 = r2(x);
  const x1 = r2(x + w);
  const y0 = r2(yTop);
  const y1 = r2(yTop + h);
  if (rr === 0 || round === 'none') {
    return `M ${x0} ${y0} H ${x1} V ${y1} H ${x0} Z`;
  }
  if (round === 'right') {
    return (
      `M ${x0} ${y0} H ${r2(x + w - rr)} Q ${x1} ${y0} ${x1} ${r2(yTop + rr)} ` +
      `V ${r2(yTop + h - rr)} Q ${x1} ${y1} ${r2(x + w - rr)} ${y1} H ${x0} Z`
    );
  }
  return (
    `M ${x1} ${y0} H ${r2(x + rr)} Q ${x0} ${y0} ${x0} ${r2(yTop + rr)} ` +
    `V ${r2(yTop + h - rr)} Q ${x0} ${y1} ${r2(x + rr)} ${y1} H ${x1} Z`
  );
}
