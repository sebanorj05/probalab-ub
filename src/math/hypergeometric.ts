import type { ConditionalResult, DiscreteOpResult, DiscreteOperator } from '../types/proba';
import {
  evaluateDiscreteConditional,
  evaluateDiscreteOp,
  logComb,
  type DiscreteConditionSpec,
} from './utils';
import type { DiscretePoint } from './binomial';

/**
 * Reduce el espacio muestral tras observar `priorDraws` extracciones con `priorSuccesses` éxitos.
 */
export function reduceSampleSpace(
  N: number,
  M: number,
  n: number,
  priorDraws: number,
  priorSuccesses: number
): { N: number; M: number; n: number; distribution: HypergeometricDistribution } {
  if (
    !Number.isInteger(priorDraws) ||
    !Number.isInteger(priorSuccesses) ||
    priorDraws < 0 ||
    priorSuccesses < 0 ||
    priorSuccesses > priorDraws ||
    priorDraws > n ||
    priorSuccesses > M ||
    priorDraws - priorSuccesses > N - M
  ) {
    throw new RangeError('Parámetros inválidos al reducir espacio muestral hipergeométrico');
  }
  const nextN = N - priorDraws;
  const nextM = M - priorSuccesses;
  const nextn = n - priorDraws;
  return {
    N: nextN,
    M: nextM,
    n: nextn,
    distribution: new HypergeometricDistribution(nextN, nextM, nextn),
  };
}

/**
 * Probabilidad hipergeométrica multivariada para 3 grupos:
 * P(X1 = r1, X2 = r2, X3 = r3) = C(N1, r1)*C(N2, r2)*C(N3, r3) / C(N, n).
 */
export function multivariatePmf(
  groupsN: [number, number, number],
  drawsR: [number, number, number]
): number {
  const N = groupsN[0] + groupsN[1] + groupsN[2];
  const n = drawsR[0] + drawsR[1] + drawsR[2];
  for (let i = 0; i < 3; i++) {
    if (
      !Number.isInteger(groupsN[i]) ||
      !Number.isInteger(drawsR[i]) ||
      groupsN[i] < 0 ||
      drawsR[i] < 0 ||
      drawsR[i] > groupsN[i]
    ) {
      return 0;
    }
  }
  if (n > N) return 0;
  const logP =
    logComb(groupsN[0], drawsR[0]) +
    logComb(groupsN[1], drawsR[1]) +
    logComb(groupsN[2], drawsR[2]) -
    logComb(N, n);
  return Math.exp(logP);
}

export class HypergeometricDistribution {
  readonly N: number;
  readonly M: number;
  readonly n: number;
  readonly minK: number;
  readonly maxK: number;

  constructor(N: number, M: number, n: number) {
    if (
      !Number.isInteger(N) ||
      !Number.isInteger(M) ||
      !Number.isInteger(n) ||
      N < 0 ||
      M < 0 ||
      M > N ||
      n < 0 ||
      n > N
    ) {
      throw new RangeError(`Parámetros inválidos HG(N=${N}, M=${M}, n=${n})`);
    }
    this.N = N;
    this.M = M;
    this.n = n;
    this.minK = Math.max(0, n - (N - M));
    this.maxK = Math.min(n, M);
  }

  pmf = (k: number): number => {
    if (!Number.isInteger(k) || k < this.minK || k > this.maxK) return 0;
    const logP =
      logComb(this.M, k) +
      logComb(this.N - this.M, this.n - k) -
      logComb(this.N, this.n);
    return Math.exp(logP);
  };

  cdf = (k: number): number => {
    const hi = Math.floor(k);
    if (hi < this.minK) return 0;
    if (hi >= this.maxK) return 1;
    let sum = 0;
    for (let i = this.minK; i <= hi; i++) {
      sum += this.pmf(i);
    }
    return Math.min(1, sum);
  };

  upperTail = (k: number): number => {
    const lo = Math.ceil(k);
    if (lo <= this.minK) return 1;
    if (lo > this.maxK) return 0;
    let sum = 0;
    for (let i = lo; i <= this.maxK; i++) {
      sum += this.pmf(i);
    }
    return Math.min(1, sum);
  };

  probOperator(op: DiscreteOperator, x: number, x2?: number): DiscreteOpResult {
    return evaluateDiscreteOp(this.pmf, this.upperTail, this.minK, this.maxK, op, x, x2);
  }

  conditional(eventA: DiscreteConditionSpec, eventB: DiscreteConditionSpec): ConditionalResult {
    return evaluateDiscreteConditional(
      this.pmf,
      this.upperTail,
      this.minK,
      this.maxK,
      eventA,
      eventB
    );
  }

  mean(): number {
    return this.N === 0 ? 0 : (this.n * this.M) / this.N;
  }

  variance(): number {
    if (this.N <= 1) return 0;
    const p = this.M / this.N;
    return this.n * p * (1 - p) * ((this.N - this.n) / (this.N - 1));
  }

  stdDev(): number {
    return Math.sqrt(this.variance());
  }

  distributionSeries(): DiscretePoint[] {
    const series: DiscretePoint[] = [];
    for (let k = this.minK; k <= this.maxK; k++) {
      series.push({ k, p: this.pmf(k) });
    }
    return series;
  }

  static reduceSampleSpace = reduceSampleSpace;
  static multivariatePmf = multivariatePmf;
}

export function Hypergeometric(N: number, M: number, n: number): HypergeometricDistribution {
  return new HypergeometricDistribution(N, M, n);
}
