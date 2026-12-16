/**
 * 图表数值轴工具：nice 刻度、数值格式化。
 * 纯函数、零 DOM 依赖，供各图表绘制层共用。
 */

export interface NiceScale {
  min: number;
  max: number;
  ticks: number[];
}

/** 取「好看」刻度（1 / 2 / 2.5 / 5 × 10^n），count 为目标刻度段数 */
export function niceScale(minInput: number, maxInput: number, count = 4): NiceScale {
  let min = Math.min(minInput, maxInput);
  let max = Math.max(minInput, maxInput);
  if (!Number.isFinite(min) || !Number.isFinite(max)) return { min: 0, max: 1, ticks: [0, 1] };
  if (min === max) {
    if (min === 0) max = 1;
    else if (min > 0) min = 0;
    else max = 0;
  }
  const span = max - min || 1;
  const rawStep = span / Math.max(1, count);
  const mag = 10 ** Math.floor(Math.log10(rawStep));
  const norm = rawStep / mag;
  let step: number;
  if (norm <= 1) step = 1;
  else if (norm <= 2) step = 2;
  else if (norm <= 2.5) step = 2.5;
  else if (norm <= 5) step = 5;
  else step = 10;
  step *= mag;
  const niceMin = Math.floor(min / step + 1e-9) * step;
  const niceMax = Math.ceil(max / step - 1e-9) * step;
  const decimals = Math.max(0, Math.min(6, Math.ceil(-Math.log10(step) - 1e-9)));
  const n = Math.max(1, Math.round((niceMax - niceMin) / step));
  const ticks: number[] = [];
  for (let i = 0; i <= n; i++) {
    const v = Number((niceMin + i * step).toFixed(decimals));
    ticks.push(Object.is(v, -0) ? 0 : v);
  }
  return { min: niceMin, max: niceMax, ticks };
}

/** 去掉多余小数尾零 */
export function trimNum(v: number, maxFrac = 2): string {
  if (!Number.isFinite(v)) return '';
  const s = v.toFixed(maxFrac);
  return s.includes('.') ? s.replace(/\.?0+$/, '') : s;
}

/** 坐标轴刻度文字：大数用万/亿压缩，避免轴标签过长 */
export function formatTick(v: number): string {
  if (!Number.isFinite(v)) return '';
  const abs = Math.abs(v);
  if (abs >= 1e8) return `${trimNum(v / 1e8, 1)}亿`;
  if (abs >= 1e4) return `${trimNum(v / 1e4, 1)}万`;
  return trimNum(v, 2);
}

/** tooltip / 图例数值：完整数值带千分位（最多两位小数） */
export function formatValue(v: number | null | undefined): string {
  if (v === null || v === undefined || !Number.isFinite(v)) return '—';
  const abs = Math.abs(v);
  const maxFrac = abs >= 1000 ? 0 : abs >= 10 ? 1 : 2;
  return new Intl.NumberFormat('zh-CN', { maximumFractionDigits: maxFrac }).format(v);
}
