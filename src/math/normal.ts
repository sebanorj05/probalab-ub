import type { NormalDirectMode, NormalInverseMode } from '../types/proba';
import { normalCdfStd, normalInvCdfStd } from './utils';

export interface NormalDirectResult {
  probability: number;
  z1: number;
  z2?: number;
}

export interface NormalInverseResult {
  x1: number;
  x2?: number;
  z1: number;
  z2?: number;
}

export interface NormalSolvedParams {
  mu: number;
  sigma: number;
  z1: number;
  z2: number;
}

/**
 * Despeja mu y sigma a partir de dos cuantiles conocidos en un sistema 2x2.
 */
export function solveParameters(
  x1: number,
  p1: number,
  type1: 'left' | 'right',
  x2: number,
  p2: number,
  type2: 'left' | 'right'
): NormalSolvedParams {
  if (p1 <= 0 || p1 >= 1 || p2 <= 0 || p2 >= 1) {
    throw new RangeError('Las probabilidades p1 y p2 deben estar en (0, 1)');
  }
  const z1 = type1 === 'left' ? normalInvCdfStd(p1) : normalInvCdfStd(1 - p1);
  const z2 = type2 === 'left' ? normalInvCdfStd(p2) : normalInvCdfStd(1 - p2);

  if (Math.abs(z2 - z1) < 1e-12) {
    throw new RangeError('Los dos puntos tienen el mismo Z y no determinan una recta única');
  }
  const sigma = (x2 - x1) / (z2 - z1);
  if (sigma <= 0) {
    throw new RangeError(
      'Los datos ingresados implican un desvío estándar sigma <= 0; chequeá orden de x y probabilidades'
    );
  }
  const mu = x1 - z1 * sigma;
  return { mu, sigma, z1, z2 };
}

export class NormalDistribution {
  readonly mu: number;
  readonly sigma: number;

  constructor(mu: number, sigma: number) {
    if (Number.isNaN(mu) || Number.isNaN(sigma) || sigma <= 0) {
      throw new RangeError(`sigma debe ser > 0, recibido: ${sigma}`);
    }
    this.mu = mu;
    this.sigma = sigma;
  }

  pdf = (x: number): number => {
    const z = (x - this.mu) / this.sigma;
    return Math.exp(-0.5 * z * z) / (this.sigma * Math.sqrt(2 * Math.PI));
  };

  direct(mode: NormalDirectMode, x1: number, x2?: number): NormalDirectResult {
    if (mode === '<=') {
      const z1 = (x1 - this.mu) / this.sigma;
      return { probability: normalCdfStd(z1), z1 };
    }
    if (mode === '>=') {
      const z1 = (x1 - this.mu) / this.sigma;
      return { probability: normalCdfStd(-z1), z1 };
    }
    const lo = Math.min(x1, x2 ?? x1);
    const hi = Math.max(x1, x2 ?? x1);
    const z1 = (lo - this.mu) / this.sigma;
    const z2 = (hi - this.mu) / this.sigma;
    return {
      probability: Math.max(0, normalCdfStd(z2) - normalCdfStd(z1)),
      z1,
      z2,
    };
  }

  inverse(mode: NormalInverseMode, p: number): NormalInverseResult {
    if (p <= 0 || p >= 1) {
      throw new RangeError(`La probabilidad p debe estar en (0, 1), recibido: ${p}`);
    }
    if (mode === 'left') {
      const z1 = normalInvCdfStd(p);
      return { x1: this.mu + z1 * this.sigma, z1 };
    }
    if (mode === 'right') {
      const z1 = normalInvCdfStd(1 - p);
      return { x1: this.mu + z1 * this.sigma, z1 };
    }
    const z2 = normalInvCdfStd((1 + p) / 2);
    const z1 = -z2;
    return {
      x1: this.mu + z1 * this.sigma,
      x2: this.mu + z2 * this.sigma,
      z1,
      z2,
    };
  }

  static solveParameters = solveParameters;
}

export function Normal(mu: number, sigma: number): NormalDistribution {
  return new NormalDistribution(mu, sigma);
}
