/**
 * 图表布局几何：squarified treemap 矩形切分。
 * 纯函数、零 DOM 依赖，供矩形树图复用。
 */

export interface TreemapRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/**
 * Squarified treemap 布局：按数值权重把矩形 (x, y, w, h) 切分为面积成比例的若干子矩形。
 * 返回数组与输入 values 下标一一对应；非有限或 ≤ 0 的权重得到零尺寸矩形。
 */
export function squarify(values: number[], x: number, y: number, w: number, h: number): TreemapRect[] {
  const n = values.length;
  const out: TreemapRect[] = new Array(n);
  for (let i = 0; i < n; i++) out[i] = { x, y, w: 0, h: 0 };
  if (!n || w <= 0 || h <= 0) return out;

  const safe = values.map((v) => (Number.isFinite(v) && v > 0 ? v : 0));
  let total = 0;
  for (const v of safe) total += v;
  if (!(total > 0)) return out;

  const areaScale = (w * h) / total;
  const items = safe
    .map((v, i) => ({ i, a: v * areaScale }))
    .filter((it) => it.a > 0)
    .sort((a, b) => b.a - a.a || a.i - b.i);

  const worstRatio = (row: Array<{ a: number }>, area: number, side: number): number => {
    let max = 0;
    let min = Infinity;
    for (const it of row) {
      if (it.a > max) max = it.a;
      if (it.a < min) min = it.a;
    }
    const s2 = side * side;
    const a2 = area * area;
    return Math.max((s2 * max) / a2, a2 / (s2 * min));
  };

  let rx = x;
  let ry = y;
  let rw = w;
  let rh = h;
  let pos = 0;
  while (pos < items.length && rw > 1e-6 && rh > 1e-6) {
    const side = Math.min(rw, rh);
    const row: Array<{ i: number; a: number }> = [items[pos]];
    let rowArea = items[pos].a;
    let worst = worstRatio(row, rowArea, side);
    let end = pos + 1;
    while (end < items.length) {
      const next = items[end];
      const nextArea = rowArea + next.a;
      const nextWorst = worstRatio([...row, next], nextArea, side);
      if (nextWorst > worst) break;
      row.push(next);
      rowArea = nextArea;
      worst = nextWorst;
      end++;
    }

    const thickness = rowArea / side;
    if (rw >= rh) {
      let oy = ry;
      for (const it of row) {
        const hh = it.a / thickness;
        out[it.i] = { x: rx, y: oy, w: thickness, h: hh };
        oy += hh;
      }
      rx += thickness;
      rw -= thickness;
    } else {
      let ox = rx;
      for (const it of row) {
        const ww = it.a / thickness;
        out[it.i] = { x: ox, y: ry, w: ww, h: thickness };
        ox += ww;
      }
      ry += thickness;
      rh -= thickness;
    }
    pos = end;
  }
  return out;
}
