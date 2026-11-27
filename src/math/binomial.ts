import type { ConditionalResult, DiscreteOpResult, DiscreteOperator } from '../types/proba';
import {
  evaluateDiscreteConditional,
  evaluateDiscreteOp,
  logComb,
  type DiscreteConditionSpec,
} from './utils';

export interface DiscretePoint {
  k: number;
  p: number;
}

export class BinomialDistribution {
  readonly n: number;
  readonly p: number;

  constructor(n: number, p: number) {
    if (!Number.isInteger(n) || n < 0) {
      throw new RangeError(`n debe ser un entero >= 0, recibido: ${n}`);
    }
    if (Number.isNaN(p) || p < 0 || p > 1) {
      throw new RangeError(`p debe estar en [0, 1], recibido: ${p}`);
    }
    this.n = n;
    this.p = p;
  }

  pmf = (k: number): number => {
    if (!Number.isInteger(k) || k < 0 || k > this.n) return 0;
    if (this.p === 0) return k === 0 ? 1 : 0;
    if (this.p === 1) return k === this.n ? 1 : 0;
    const logP =
      logComb(this.n, k) + k * Math.log(this.p) + (this.n - k) * Math.log(1 - this.p);
    return Math.exp(logP);
  };

  cdf = (k: number): number => {
    const hi = Math.floor(k);
    if (hi < 0) return 0;
    if (hi >= this.n) return 1;
    let sum = 0;
    for (let i = 0; i <= hi; i++) {
      sum += this.pmf(i);
    }
    return Math.min(1, sum);
  };

  upperTail = (k: number): number => {
    const lo = Math.ceil(k);
    if (lo <= 0) return 1;
    if (lo > this.n) return 0;
    let sum = 0;
    for (let i = lo; i <= this.n; i++) {
      sum += this.pmf(i);
    }
    return Math.min(1, sum);
  };

  probOperator(op: DiscreteOperator, x: number, x2?: number): DiscreteOpResult {
    return evaluateDiscreteOp(this.pmf, this.upperTail, 0, this.n, op, x, x2);
  }

  conditional(eventA: DiscreteConditionSpec, eventB: DiscreteConditionSpec): ConditionalResult {
    return evaluateDiscreteConditional(this.pmf, this.upperTail, 0, this.n, eventA, eventB);
  }

  mean(): number {
    return this.n * this.p;
  }

  variance(): number {
    return this.n * this.p * (1 - this.p);
  }

  stdDev(): number {
    return Math.sqrt(this.variance());
  }

  distributionSeries(): DiscretePoint[] {
    const series: DiscretePoint[] = [];
    for (let k = 0; k <= this.n; k++) {
      series.push({ k, p: this.pmf(k) });
    }
    return series;
  }
}

export function Binomial(n: number, p: number): BinomialDistribution {
  return new BinomialDistribution(n, p);
}
