import { roundTo } from './utils';

export interface DescriptiveRow {
  intLabel: string;
  li: number;
  ls: number;
  liReal: number;
  lsReal: number;
  fa: number;
  fr: number;
  Fa: number;
  Fr: number;
  xi: number;
  xiFa: number;
  xi2Fa: number;
}

export type SkewnessType = 'simetrica' | 'asimetrica_derecha' | 'asimetrica_izquierda';

export interface DescriptiveResult {
  n: number;
  min: number;
  max: number;
  range: number;
  k: number;
  Ci: number;
  table: DescriptiveRow[];
  groupedMean: number;
  rawMean: number;
  geometricMean: number | null;
  harmonicMean: number | null;
  median: number;
  mode: number;
  sampleVariance: number;
  sampleStdDev: number;
  popVariance: number;
  popStdDev: number;
  cv: number;
  isHomogeneous: boolean;
  q1: number;
  q2: number;
  q3: number;
  percentileK: number;
  percentileValue: number;
  iqr: number;
  lowerFence: number;
  upperFence: number;
  outliers: number[];
  skewness: SkewnessType;
}

function decimalsFromUnit(u: number): number {
  const s = u.toString();
  if (s.includes('e-')) {
    return parseInt(s.split('e-')[1], 10);
  }
  const dot = s.indexOf('.');
  return dot === -1 ? 0 : s.length - dot - 1;
}

function groupedQuantile(table: DescriptiveRow[], n: number, ci: number, fraction: number): number {
  const target = fraction * n;
  for (let i = 0; i < table.length; i++) {
    if (table[i].Fa >= target - 1e-12) {
      const faPrev = i > 0 ? table[i - 1].Fa : 0;
      const faCurr = table[i].fa;
      if (faCurr === 0) return table[i].liReal;
      return table[i].liReal + ci * ((target - faPrev) / faCurr);
    }
  }
  const last = table[table.length - 1];
  return last ? last.lsReal : 0;
}

/**
 * Análisis descriptivo completo con agrupación por Sturges, límites reales y medidas agrupadas.
 */
export function analyzeDescriptive(
  data: number[],
  u: number,
  percentileK = 90
): DescriptiveResult {
  if (data.length === 0) {
    throw new RangeError('Se necesita al menos un dato para el análisis descriptivo');
  }
  if (u <= 0) {
    throw new RangeError('La precisión u debe ser > 0');
  }

  const n = data.length;
  const sorted = [...data].sort((a, b) => a - b);
  const min = sorted[0];
  const max = sorted[n - 1];
  const dec = Math.max(decimalsFromUnit(u), 0);
  const realDec = dec + 1;

  const range = roundTo(max - min + u, dec + 4);
  const k = Math.max(1, Math.round(1 + 3.322 * Math.log10(n)));
  const rawSteps = range / k / u;
  const Ci = roundTo(Math.max(1, Math.ceil(rawSteps - 1e-9)) * u, dec + 4);

  const table: DescriptiveRow[] = [];
  let cumulativeFa = 0;

  for (let i = 0; i < k; i++) {
    const li = roundTo(min + i * Ci, dec + 4);
    const ls = roundTo(li + Ci - u, dec + 4);
    const liReal = roundTo(li - u / 2, realDec + 4);
    const lsReal = roundTo(ls + u / 2, realDec + 4);

    let fa = 0;
    for (const val of sorted) {
      if (i === k - 1) {
        if (val >= liReal - 1e-12 && val <= lsReal + 1e-12) fa++;
      } else {
        if (val >= liReal - 1e-12 && val < lsReal - 1e-12) fa++;
      }
    }

    cumulativeFa += fa;
    const fr = fa / n;
    const Fr = cumulativeFa / n;
    const xi = roundTo((li + ls) / 2, realDec + 4);
    const xiFa = xi * fa;
    const xi2Fa = xi * xi * fa;

    table.push({
      intLabel: `[${li.toFixed(dec)} ; ${ls.toFixed(dec)}]`,
      li,
      ls,
      liReal,
      lsReal,
      fa,
      fr,
      Fa: cumulativeFa,
      Fr,
      xi,
      xiFa,
      xi2Fa,
    });
  }

  const totalXiFa = table.reduce((acc, r) => acc + r.xiFa, 0);
  const groupedMean = totalXiFa / n;

  const rawMean = data.reduce((acc, v) => acc + v, 0) / n;
  const geometricMean = data.every((v) => v > 0)
    ? Math.exp(data.reduce((acc, v) => acc + Math.log(v), 0) / n)
    : null;
  const harmonicMean = data.every((v) => v !== 0)
    ? n / data.reduce((acc, v) => acc + 1 / v, 0)
    : null;

  const median = groupedQuantile(table, n, Ci, 0.5);

  let modalIdx = 0;
  for (let i = 1; i < table.length; i++) {
    if (table[i].fa > table[modalIdx].fa) {
      modalIdx = i;
    }
  }
  const modalRow = table[modalIdx];
  const d1 = modalRow.fa - (modalIdx > 0 ? table[modalIdx - 1].fa : 0);
  const d2 = modalRow.fa - (modalIdx < table.length - 1 ? table[modalIdx + 1].fa : 0);
  const mode =
    d1 + d2 > 0 ? modalRow.liReal + Ci * (d1 / (d1 + d2)) : modalRow.xi;

  const sumSqDiff = table.reduce((acc, r) => acc + r.fa * (r.xi - groupedMean) ** 2, 0);
  const popVariance = sumSqDiff / n;
  const popStdDev = Math.sqrt(Math.max(0, popVariance));
  const sampleVariance = n > 1 ? sumSqDiff / (n - 1) : 0;
  const sampleStdDev = Math.sqrt(Math.max(0, sampleVariance));

  const cv = groupedMean !== 0 ? (popStdDev / Math.abs(groupedMean)) * 100 : 0;
  const isHomogeneous = cv < 20;

  const q1 = groupedQuantile(table, n, Ci, 0.25);
  const q2 = median;
  const q3 = groupedQuantile(table, n, Ci, 0.75);
  const percentileValue = groupedQuantile(table, n, Ci, percentileK / 100);

  const iqr = q3 - q1;
  const lowerFence = q1 - 1.5 * iqr;
  const upperFence = q3 + 1.5 * iqr;
  const outliers = sorted.filter((v) => v < lowerFence || v > upperFence);

  let skewness: SkewnessType = 'simetrica';
  const diff = groupedMean - median;
  const threshold = Math.max(1e-9, 0.05 * popStdDev);
  if (diff > threshold) {
    skewness = 'asimetrica_derecha';
  } else if (diff < -threshold) {
    skewness = 'asimetrica_izquierda';
  }

  return {
    n,
    min,
    max,
    range,
    k,
    Ci,
    table,
    groupedMean,
    rawMean,
    geometricMean,
    harmonicMean,
    median,
    mode,
    sampleVariance,
    sampleStdDev,
    popVariance,
    popStdDev,
    cv,
    isHomogeneous,
    q1,
    q2,
    q3,
    percentileK,
    percentileValue,
    iqr,
    lowerFence,
    upperFence,
    outliers,
    skewness,
  };
}
