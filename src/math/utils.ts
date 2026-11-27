import type { ConditionalResult, DiscreteOpResult, DiscreteOperator } from '../types/proba';

// Coeficientes de Lanczos (g = 7, n = 9) para logGamma con precisión ~1e-15
const LANCZOS_G = 7;
const LANCZOS_COEFFS = [
  0.99999999999980993,
  676.5203681218851,
  -1259.1392167224028,
  771.32342877765313,
  -176.61502916214059,
  12.507343278686905,
  -0.13857109526572012,
  9.9843695780195716e-6,
  1.5056327351493116e-7,
];

const LOG_FACTORIAL_CACHE_SIZE = 512;
const LOG_FACTORIAL_CACHE = new Float64Array(LOG_FACTORIAL_CACHE_SIZE);
for (let i = 1; i < LOG_FACTORIAL_CACHE_SIZE; i++) {
  LOG_FACTORIAL_CACHE[i] = LOG_FACTORIAL_CACHE[i - 1] + Math.log(i);
}

/**
 * Calcula ln(Gamma(z)) usando la aproximación de Lanczos.
 */
export function logGamma(z: number): number {
  if (z < 0.5) {
    return Math.log(Math.PI / Math.sin(Math.PI * z)) - logGamma(1 - z);
  }
  const zm1 = z - 1;
  let x = LANCZOS_COEFFS[0];
  for (let i = 1; i < LANCZOS_COEFFS.length; i++) {
    x += LANCZOS_COEFFS[i] / (zm1 + i);
  }
  const t = zm1 + LANCZOS_G + 0.5;
  return 0.5 * Math.log(2 * Math.PI) + (zm1 + 0.5) * Math.log(t) - t + Math.log(x);
}

/**
 * Calcula ln(n!) sin overflow para enteros no negativos.
 */
export function logFactorial(n: number): number {
  if (n < 0 || !Number.isInteger(n)) {
    throw new RangeError(`logFactorial requiere un entero >= 0, recibido: ${n}`);
  }
  if (n < LOG_FACTORIAL_CACHE_SIZE) {
    return LOG_FACTORIAL_CACHE[n];
  }
  return logGamma(n + 1);
}

/**
 * Calcula ln(C(n, k)) sin overflow. Devuelve -Infinity si k < 0 o k > n.
 */
export function logComb(n: number, k: number): number {
  if (!Number.isInteger(n) || !Number.isInteger(k) || n < 0) {
    return -Infinity;
  }
  if (k < 0 || k > n) return -Infinity;
  if (k === 0 || k === n) return 0;
  return logFactorial(n) - logFactorial(k) - logFactorial(n - k);
}

/**
 * Función error complementaria erfc(x) para x >= 0 usando fracción continua de Lentz.
 */
function erfcPositive(x: number): number {
  if (x === 0) return 1;
  if (x < 2.2) {
    return 1 - erfSeries(x);
  }
  // Fracción continua para erfc(x) = (exp(-x^2)/sqrt(pi)) * [1 / (x + (1/2)/(x + 1/(x + (3/2)/(x + ...))))]
  const tiny = 1e-300;
  let b = x;
  let c = 1 / tiny;
  let d = Math.abs(b) < tiny ? tiny : 1 / b;
  let h = d;
  for (let i = 1; i <= 200; i++) {
    const a = i * 0.5;
    b = x;
    d = a * d + b;
    if (Math.abs(d) < tiny) d = tiny;
    c = b + a / c;
    if (Math.abs(c) < tiny) c = tiny;
    d = 1 / d;
    const delta = c * d;
    h *= delta;
    if (Math.abs(delta - 1) < 1e-15) break;
  }
  return (Math.exp(-x * x) / Math.sqrt(Math.PI)) * h;
}

/**
 * Serie de potencias con términos positivos para erf(x) en x >= 0.
 */
function erfSeries(x: number): number {
  const twoX2 = 2 * x * x;
  let term = 1;
  let sum = 1;
  for (let n = 1; n <= 120; n++) {
    term *= twoX2 / (2 * n + 1);
    sum += term;
    if (term < 1e-16 * sum) break;
  }
  return (2 / Math.sqrt(Math.PI)) * x * Math.exp(-x * x) * sum;
}

/**
 * Función error erf(x) con precisión >= 1e-14.
 */
export function erf(x: number): number {
  if (Number.isNaN(x)) return NaN;
  if (x === 0) return 0;
  const sign = x < 0 ? -1 : 1;
  const ax = Math.abs(x);
  if (ax > 6.5) return sign;
  const val = ax < 2.2 ? erfSeries(ax) : 1 - erfcPositive(ax);
  return sign * val;
}

/**
 * CDF de la Normal estándar N(0, 1): P(Z <= z).
 */
export function normalCdfStd(z: number): number {
  if (Number.isNaN(z)) return NaN;
  if (z === -Infinity) return 0;
  if (z === Infinity) return 1;
  if (z < 0) {
    return 0.5 * erfcPositive(-z / Math.SQRT2);
  }
  return 1 - 0.5 * erfcPositive(z / Math.SQRT2);
}

/**
 * Inversa de la CDF Normal estándar (aproximación racional de Peter Acklam, precisión ~1.15e-9).
 */
export function normalInvCdfStd(p: number): number {
  if (Number.isNaN(p) || p < 0 || p > 1) {
    throw new RangeError(`La probabilidad p debe estar en [0, 1], recibido: ${p}`);
  }
  if (p === 0) return -Infinity;
  if (p === 1) return Infinity;

  const a = [
    -3.969683028665376e1,
    2.209460984245205e2,
    -2.759285104469687e2,
    1.38357751867269e2,
    -3.066479806614716e1,
    2.506628277459239,
  ];
  const b = [
    -5.447609879822406e1,
    1.615858368580409e2,
    -1.556989798598866e2,
    6.680131188771972e1,
    -1.328068155288572e1,
  ];
  const c = [
    -7.784894002430293e-3,
    -3.223964580411365e-1,
    -2.400758277161838,
    -2.549732539343734,
    4.374664141464968,
    2.938163982698783,
  ];
  const d = [
    7.784695709041462e-3,
    3.224671290700398e-1,
    2.445134137142996,
    3.754408661907416,
  ];

  const pLow = 0.02425;
  const pHigh = 1 - pLow;

  if (p < pLow) {
    const q = Math.sqrt(-2 * Math.log(p));
    return (
      (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) /
      ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1)
    );
  }
  if (p <= pHigh) {
    const q = p - 0.5;
    const r = q * q;
    return (
      ((((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q) /
      (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1)
    );
  }
  const q = Math.sqrt(-2 * Math.log(1 - p));
  return -(
    (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) /
    ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1)
  );
}

/**
 * Redondea un número a `decimals` decimales evitando -0.
 */
export function roundTo(val: number, decimals = 4): number {
  if (!Number.isFinite(val)) return val;
  const factor = Math.pow(10, decimals);
  const rounded = Math.round((val + Number.EPSILON * Math.sign(val)) * factor) / factor;
  return rounded === 0 ? 0 : rounded;
}

export interface DiscreteConditionSpec {
  operator: DiscreteOperator;
  x: number;
  x2?: number;
}

export interface DiscreteInterval {
  lo: number;
  hi: number;
  isEmpty: boolean;
}

/**
 * Convierte un operador discreto en un intervalo entero cerrado [lo, hi] dentro del soporte.
 */
export function resolveDiscreteInterval(
  op: DiscreteOperator,
  x: number,
  x2: number | undefined,
  minSupport: number,
  maxSupport: number
): DiscreteInterval {
  let lo: number;
  let hi: number;

  switch (op) {
    case '=':
      if (!Number.isInteger(x)) {
        return { lo: 1, hi: 0, isEmpty: true };
      }
      lo = x;
      hi = x;
      break;
    case '<=':
      lo = minSupport;
      hi = Math.floor(x);
      break;
    case '>=':
      lo = Math.ceil(x);
      hi = maxSupport;
      break;
    case '<':
      lo = minSupport;
      hi = Number.isInteger(x) ? x - 1 : Math.floor(x);
      break;
    case '>':
      lo = Number.isInteger(x) ? x + 1 : Math.ceil(x);
      hi = maxSupport;
      break;
    case 'between_incl': {
      const a = Math.min(x, x2 ?? x);
      const b = Math.max(x, x2 ?? x);
      lo = Math.ceil(a);
      hi = Math.floor(b);
      break;
    }
    case 'between_excl': {
      const a = Math.min(x, x2 ?? x);
      const b = Math.max(x, x2 ?? x);
      lo = Number.isInteger(a) ? a + 1 : Math.ceil(a);
      hi = Number.isInteger(b) ? b - 1 : Math.floor(b);
      break;
    }
  }

  lo = Math.max(lo, minSupport);
  hi = Math.min(hi, maxSupport);
  return { lo, hi, isEmpty: lo > hi };
}

function listValues(interval: DiscreteInterval, displayCap = 120): number[] {
  if (interval.isEmpty) return [];
  const end =
    interval.hi === Infinity ? interval.lo + displayCap - 1 : Math.min(interval.hi, interval.lo + displayCap - 1);
  const vals: number[] = [];
  for (let k = interval.lo; k <= end; k++) {
    vals.push(k);
  }
  return vals;
}

/**
 * Evaluador compartido para operadores y probabilidad condicional P(A | B) en distribuciones discretas.
 */
export function evaluateDiscreteOp(
  pmf: (k: number) => number,
  upperTail: (k: number) => number,
  minSupport: number,
  maxSupport: number,
  operator: DiscreteOperator,
  x: number,
  x2?: number
): DiscreteOpResult {
  const interval = resolveDiscreteInterval(operator, x, x2, minSupport, maxSupport);
  const probability = intervalProbability(pmf, upperTail, interval);
  return {
    probability,
    operator,
    x,
    x2,
    includedValues: listValues(interval),
  };
}

export function intervalProbability(
  pmf: (k: number) => number,
  upperTail: (k: number) => number,
  interval: DiscreteInterval
): number {
  if (interval.isEmpty) return 0;
  if (interval.hi === Infinity) {
    return upperTail(interval.lo);
  }
  let sum = 0;
  for (let k = interval.lo; k <= interval.hi; k++) {
    sum += pmf(k);
  }
  return Math.min(1, Math.max(0, sum));
}

export function evaluateDiscreteConditional(
  pmf: (k: number) => number,
  upperTail: (k: number) => number,
  minSupport: number,
  maxSupport: number,
  eventA: DiscreteConditionSpec,
  eventB: DiscreteConditionSpec
): ConditionalResult {
  const intA = resolveDiscreteInterval(eventA.operator, eventA.x, eventA.x2, minSupport, maxSupport);
  const intB = resolveDiscreteInterval(eventB.operator, eventB.x, eventB.x2, minSupport, maxSupport);

  const interLo = Math.max(intA.lo, intB.lo);
  const interHi = Math.min(intA.hi, intB.hi);
  const intAB: DiscreteInterval =
    intA.isEmpty || intB.isEmpty || interLo > interHi
      ? { lo: 1, hi: 0, isEmpty: true }
      : { lo: interLo, hi: interHi, isEmpty: false };

  const denominator = intervalProbability(pmf, upperTail, intB);
  const numerator = intervalProbability(pmf, upperTail, intAB);
  const value = denominator > 0 ? Math.min(1, numerator / denominator) : 0;

  return {
    value,
    numerator,
    denominator,
    includedValues: listValues(intAB),
    conditionValues: listValues(intB),
  };
}
