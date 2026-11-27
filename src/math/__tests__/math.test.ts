import { describe, it, expect } from 'vitest';
import {
  Binomial,
  Poisson,
  scaleLambda,
  Hypergeometric,
  reduceSampleSpace,
  multivariatePmf,
  Normal,
  solveParameters,
  solveBayes,
  solveContingency2x2,
  analyzeDescriptive,
  erf,
  normalCdfStd,
  normalInvCdfStd,
  logComb,
} from '../index';

describe('Utilidades numéricas de alta precisión', () => {
  it('calcula erf, normalCdfStd y normalInvCdfStd con precisión alta', () => {
    expect(erf(0)).toBe(0);
    expect(erf(1)).toBeCloseTo(0.8427007929497149, 7);
    expect(normalCdfStd(0)).toBeCloseTo(0.5, 10);
    expect(normalCdfStd(-2)).toBeCloseTo(0.0227501319481792, 9);
    expect(normalInvCdfStd(0.05)).toBeCloseTo(-1.6448536269514722, 8);
    expect(normalCdfStd(normalInvCdfStd(0.975))).toBeCloseTo(0.975, 9);
  });

  it('calcula logComb sin overflow en números grandes', () => {
    expect(Math.exp(logComb(10, 3))).toBeCloseTo(120, 8);
    expect(logComb(500, 250)).toBeLessThan(350);
    expect(Number.isFinite(logComb(500, 250))).toBe(true);
  });
});

describe('9 tests obligatorios del motor matemático (tolerancia 1e-4)', () => {
  it('1) Bin(12; 0.18) => P(X >= 3) = 0.3702', () => {
    const res = Binomial(12, 0.18).probOperator('>=', 3);
    expect(res.probability).toBeCloseTo(0.3702, 4);
  });

  it('2) Bin(5; 0.5) => P(X = 2) = 0.3125 y Bin(10; 0.5) => P(Y = 6) = 0.2051', () => {
    expect(Binomial(5, 0.5).pmf(2)).toBeCloseTo(0.3125, 4);
    expect(Binomial(10, 0.5).pmf(6)).toBeCloseTo(0.2051, 4);
  });

  it('3) Bin(10; 0.18) => P(X < 5 | X > 2) ≈ 0.9189', () => {
    const cond = Binomial(10, 0.18).conditional(
      { operator: '<', x: 5 },
      { operator: '>', x: 2 }
    );
    expect(cond.value).toBeCloseTo(0.9189, 4);
    expect(cond.includedValues).toEqual([3, 4]);
  });

  it('4) Poisson(45) => P(X <= 39) = 0.2084', () => {
    const res = Poisson(45).probOperator('<=', 39);
    expect(res.probability).toBeCloseTo(0.2084, 4);
  });

  it('5) Poisson(50) => P(X >= 71) = 0.0030', () => {
    const res = Poisson(50).probOperator('>=', 71);
    expect(res.probability).toBeCloseTo(0.0030, 4);
  });

  it('6) HG(N=40; M=24; n=6) => P(X = 4) = 0.3322', () => {
    const res = Hypergeometric(40, 24, 6).pmf(4);
    expect(res).toBeCloseTo(0.3322, 4);
  });

  it('7) HG(N=20; M=5; n=5) => P(Y >= 2) = 0.3661', () => {
    const res = Hypergeometric(20, 5, 5).probOperator('>=', 2);
    expect(res.probability).toBeCloseTo(0.3661, 4);
  });

  it('8) N(mu=1.20; sigma=0.05) => P(X < 1.10) = 0.02275 (Z = -2)', () => {
    const res = Normal(1.2, 0.05).direct('<=', 1.1);
    expect(res.z1).toBeCloseTo(-2, 6);
    expect(res.probability).toBeCloseTo(0.02275, 4);
  });

  it('9) N(mu=80; sigma=10) inversa P(X < x0) = 0.05 => x0 ≈ 63.55 (Z ≈ -1.6449)', () => {
    const res = Normal(80, 10).inverse('left', 0.05);
    expect(res.z1).toBeCloseTo(-1.6449, 4);
    expect(res.x1).toBeCloseTo(63.5515, 2);
  });
});

describe('Tests extendidos: HG multivariada, reducción, Poisson scaleLambda, Normal despeje, Bayes y Descriptiva', () => {
  it('HG multivariada 3 grupos y reducción del espacio muestral', () => {
    // 10 rojas, 6 azules, 4 verdes (N=20), saco n=5: 2 rojas, 2 azules, 1 verde
    // C(10,2)*C(6,2)*C(4,1) / C(20,5) = 45 * 15 * 4 / 15504 = 2700 / 15504 ≈ 0.1741486
    const p = multivariatePmf([10, 6, 4], [2, 2, 1]);
    expect(p).toBeCloseTo(2700 / 15504, 6);

    const reduced = reduceSampleSpace(40, 24, 6, 2, 1);
    expect(reduced.N).toBe(38);
    expect(reduced.M).toBe(23);
    expect(reduced.n).toBe(4);
    expect(reduced.distribution.pmf(2)).toBeCloseTo(
      Hypergeometric(38, 23, 4).pmf(2),
      8
    );
  });

  it('Poisson scaleLambda', () => {
    expect(scaleLambda(3, 10, 30)).toBeCloseTo(9, 8);
  });

  it('Normal despeje mu y sigma desde sistema 2x2', () => {
    // P(X <= 60) = 0.158655 (Z ≈ -1) y P(X >= 90) = 0.022750 (Z ≈ +2) => mu = 70, sigma = 10
    const p1 = normalCdfStd(-1);
    const p2 = normalCdfStd(-2); // cola derecha >= 90
    const solved = solveParameters(60, p1, 'left', 90, p2, 'right');
    expect(solved.mu).toBeCloseTo(70, 5);
    expect(solved.sigma).toBeCloseTo(10, 5);
  });

  it('Bayes y tabla de contingencia 2x2', () => {
    const bayes = solveBayes([
      { name: 'Máquina A', prior: 0.6, likelihood: 0.02 },
      { name: 'Máquina B', prior: 0.4, likelihood: 0.05 },
    ]);
    // P(D) = 0.012 + 0.020 = 0.032; P(A|D) = 0.012 / 0.032 = 0.375
    expect(bayes.totalProbability).toBeCloseTo(0.032, 6);
    expect(bayes.posteriors[0]).toBeCloseTo(0.375, 6);
    expect(bayes.posteriors[1]).toBeCloseTo(0.625, 6);

    // Tabla independiente: a=20, b=30, c=40, d=60 (total=150)
    const indep = solveContingency2x2(20, 30, 40, 60);
    expect(indep.total).toBe(150);
    expect(indep.pA).toBeCloseTo(50 / 150, 6);
    expect(indep.pB).toBeCloseTo(60 / 150, 6);
    expect(indep.pAgivenB).toBeCloseTo(20 / 60, 6);
    expect(indep.areIndependent).toBe(true);
  });

  it('Estadística descriptiva con Sturges, límites reales y medidas agrupadas', () => {
    const sample = [
      12, 15, 16, 18, 19, 20, 21, 22, 22, 23,
      24, 25, 25, 26, 28, 30, 31, 33, 35, 48,
    ];
    const res = analyzeDescriptive(sample, 1, 90);
    expect(res.n).toBe(20);
    expect(res.min).toBe(12);
    expect(res.max).toBe(48);
    expect(res.range).toBe(37); // 48 - 12 + 1
    expect(res.k).toBe(Math.round(1 + 3.322 * Math.log10(20))); // 5
    expect(res.table.length).toBe(res.k);
    expect(res.table.reduce((s, r) => s + r.fa, 0)).toBe(20);
    expect(res.table[res.k - 1].Fa).toBe(20);
    expect(res.groupedMean).toBeGreaterThan(20);
    expect(res.median).toBeGreaterThan(15);
    expect(res.q1).toBeLessThan(res.q2);
    expect(res.q2).toBeLessThan(res.q3);
    expect(res.outliers).toContain(48);
    expect(res.skewness).toBe('asimetrica_derecha');
  });
});
