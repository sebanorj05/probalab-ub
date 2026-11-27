import type { ConditionalResult, DiscreteOpResult, DiscreteOperator } from '../types/proba';
import {
  evaluateDiscreteConditional,
  evaluateDiscreteOp,
  logFactorial,
  type DiscreteConditionSpec,
} from './utils';
import type { DiscretePoint } from './binomial';

/**
 * Escala el parámetro lambda según la duración base y la duración objetivo.
 */
export function scaleLambda(
  rate: number,
  baseDuration: number,
  targetDuration: number
): number {
  if (baseDuration <= 0 || targetDuration < 0 || rate < 0) {
    throw new RangeError('Parámetros inválidos para scaleLambda');
  }
  return (rate / baseDuration) * targetDuration;
}

export class PoissonDistribution {
  readonly lambda: number;

  constructor(lambda: number) {
    if (Number.isNaN(lambda) || lambda < 0) {
      throw new RangeError(`lambda debe ser >= 0, recibido: ${lambda}`);
    }
    this.lambda = lambda;
  }

  pmf = (k: number): number => {
    if (!Number.isInteger(k) || k < 0) return 0;
    if (this.lambda === 0) return k === 0 ? 1 : 0;
    const logP = -this.lambda + k * Math.log(this.lambda) - logFactorial(k);
    return Math.exp(logP);
  };

  cdf = (k: number): number => {
    const hi = Math.floor(k);
    if (hi < 0) return 0;
    if (this.lambda === 0) return 1;
    if (hi > this.lambda + 10 * Math.sqrt(this.lambda) + 40) {
      return Math.max(0, 1 - this.upperTail(hi + 1));
    }
    let sum = 0;
    for (let i = 0; i <= hi; i++) {
      sum += this.pmf(i);
    }
    return Math.min(1, sum);
  };

  /**
   * Calcula P(X >= k). Cuando k > lambda suma hacia arriba para máxima precisión numérica.
   */
  upperTail = (k: number): number => {
    const lo = Math.ceil(k);
    if (lo <= 0) return 1;
    if (this.lambda === 0) return 0;

    if (lo <= this.lambda) {
      return Math.max(0, Math.min(1, 1 - this.cdf(lo - 1)));
    }

    let sum = 0;
    let i = lo;
    let term = this.pmf(i);
    while (term > 1e-16 * Math.max(sum, 1e-300) || (term === 0 && i === lo)) {
      sum += term;
      i++;
      term = this.pmf(i);
      if (i - lo > 10000) break;
    }
    return Math.min(1, sum);
  };

  probOperator(op: DiscreteOperator, x: number, x2?: number): DiscreteOpResult {
    return evaluateDiscreteOp(this.pmf, this.upperTail, 0, Infinity, op, x, x2);
  }

  conditional(eventA: DiscreteConditionSpec, eventB: DiscreteConditionSpec): ConditionalResult {
    return evaluateDiscreteConditional(this.pmf, this.upperTail, 0, Infinity, eventA, eventB);
  }

  mean(): number {
    return this.lambda;
  }

  variance(): number {
    return this.lambda;
  }

  stdDev(): number {
    return Math.sqrt(this.lambda);
  }

  distributionSeries(maxK?: number): DiscretePoint[] {
    const sd = this.stdDev();
    const minPlot = Math.max(0, Math.floor(this.lambda - 4 * sd - 3));
    const maxPlot =
      maxK !== undefined
        ? Math.max(minPlot, Math.floor(maxK))
        : Math.max(12, Math.ceil(this.lambda + 4 * sd + 5));

    const series: DiscretePoint[] = [];
    for (let k = minPlot; k <= maxPlot; k++) {
      series.push({ k, p: this.pmf(k) });
    }
    return series;
  }

  static scaleLambda = scaleLambda;
}

export function Poisson(lambda: number): PoissonDistribution {
  return new PoissonDistribution(lambda);
}
