export const LB_PER_KG = 2.2046226218;
export const KG_PER_LB = 0.45359237;

/** Round to a fixed number of decimals without binary float artefacts (e.g. 0.1+0.2). */
export function round(n: number, dp = 2): number {
  const f = 10 ** dp;
  return Math.round((n + Number.EPSILON) * f) / f;
}

export const kgToLb = (kg: number) => round(kg * LB_PER_KG, 3);
export const lbToKg = (lb: number) => round(lb * KG_PER_LB, 4);

export function toDisplay(kg: number | undefined, unit: 'kg' | 'lb'): number | undefined {
  if (kg == null || Number.isNaN(kg)) return undefined;
  return unit === 'kg' ? round(kg, 2) : round(kg * LB_PER_KG, 1);
}

export function fromDisplay(v: number | undefined, unit: 'kg' | 'lb'): number | undefined {
  if (v == null || Number.isNaN(v)) return undefined;
  return unit === 'kg' ? round(v, 3) : lbToKg(v);
}

export function fmtWeight(kg: number | undefined, unit: 'kg' | 'lb'): string {
  const v = toDisplay(kg, unit);
  if (v == null) return '–';
  return `${fmtNum(v)} ${unit}`;
}

export function fmtNum(n: number, dp = 2): string {
  return new Intl.NumberFormat(undefined, { maximumFractionDigits: dp }).format(round(n, dp));
}

/** Parse user numeric input accepting comma decimal separators. */
export function parseNum(s: string): number | undefined {
  const t = s.trim().replace(',', '.');
  if (t === '' || t === '.') return undefined;
  const n = Number(t);
  return Number.isFinite(n) && n >= 0 ? n : undefined;
}

export function fmtDuration(sec: number): string {
  sec = Math.max(0, Math.round(sec));
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  if (h) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function fmtDurationLong(sec: number): string {
  const h = Math.floor(sec / 3600);
  const m = Math.round((sec % 3600) / 60);
  return h ? `${h}h ${m}m` : `${m}m`;
}

export function fmtDistance(m: number | undefined, unit: 'km' | 'mi'): string {
  if (m == null) return '–';
  return unit === 'km' ? `${fmtNum(m / 1000, 2)} km` : `${fmtNum(m / 1609.344, 2)} mi`;
}

const compactFmt = new Intl.NumberFormat(undefined, { notation: 'compact', maximumFractionDigits: 1 });
export const fmtCompact = (n: number) => compactFmt.format(n);
