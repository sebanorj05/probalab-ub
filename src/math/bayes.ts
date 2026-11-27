import type { BayesCauseInput } from '../types/proba';

export interface BayesBranch extends BayesCauseInput {
  joint: number;
  posterior: number;
}

export interface BayesResult {
  totalProbability: number;
  posteriors: number[];
  branches: BayesBranch[];
}

/**
 * Resuelve probabilidad total y teorema de Bayes para un conjunto de causas disjuntas.
 */
export function solveBayes(causes: BayesCauseInput[]): BayesResult {
  const joints = causes.map((c) => c.prior * c.likelihood);
  const totalProbability = joints.reduce((acc, v) => acc + v, 0);
  const branches: BayesBranch[] = causes.map((c, idx) => {
    const joint = joints[idx];
    const posterior = totalProbability > 0 ? joint / totalProbability : 0;
    return {
      ...c,
      joint,
      posterior,
    };
  });
  return {
    totalProbability,
    posteriors: branches.map((b) => b.posterior),
    branches,
  };
}

export interface Contingency2x2Result {
  total: number;
  rowTotals: [number, number];
  colTotals: [number, number];
  pA: number;
  pB: number;
  pAandB: number;
  pAgivenB: number;
  pBgivenA: number;
  areIndependent: boolean;
}

/**
 * Tabla de contingencia 2x2:
 *        B    ~B
 *   A    a     b
 *  ~A    c     d
 */
export function solveContingency2x2(
  a: number,
  b: number,
  c: number,
  d: number
): Contingency2x2Result {
  const rowTotals: [number, number] = [a + b, c + d];
  const colTotals: [number, number] = [a + c, b + d];
  const total = a + b + c + d;

  if (total <= 0) {
    throw new RangeError('El total de la tabla de contingencia debe ser > 0');
  }

  const pA = rowTotals[0] / total;
  const pB = colTotals[0] / total;
  const pAandB = a / total;
  const pAgivenB = colTotals[0] > 0 ? a / colTotals[0] : 0;
  const pBgivenA = rowTotals[0] > 0 ? a / rowTotals[0] : 0;
  const areIndependent = Math.abs(pAandB - pA * pB) < 1e-6;

  return {
    total,
    rowTotals,
    colTotals,
    pA,
    pB,
    pAandB,
    pAgivenB,
    pBgivenA,
    areIndependent,
  };
}
