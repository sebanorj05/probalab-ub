import { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  GitBranch,
  Scale,
  Sparkles,
} from 'lucide-react';
import {
  Binomial,
  Hypergeometric,
  Poisson,
  multivariatePmf,
  reduceSampleSpace,
  resolveDiscreteInterval,
  scaleLambda,
  type DiscretePoint,
} from '../../math';
import type {
  CalculatorPreset,
  ConditionalResult,
  DiscreteOpResult,
  DiscreteOperator,
} from '../../types/proba';
import { MathFormula } from '../MathFormula';
import { DiscreteBarChart } from './DiscreteBarChart';
import { ExamNotationBlock } from './ExamNotationBlock';

type DiscreteDistKind = 'binomial' | 'poisson' | 'hypergeometric' | 'hypergeometric_multi';

export interface DiscretePanelProps {
  distribution: DiscreteDistKind;
  preset: CalculatorPreset | null;
  onSwitchDistribution: (dist: DiscreteDistKind) => void;
  onChainToBinomial: (p: number, sourceLabel?: string) => void;
}

const OPERATORS: { id: DiscreteOperator; label: string }[] = [
  { id: '=', label: 'X = x' },
  { id: '<=', label: 'X ≤ x' },
  { id: '>=', label: 'X ≥ x' },
  { id: '<', label: 'X < x' },
  { id: '>', label: 'X > x' },
  { id: 'between_incl', label: 'a ≤ X ≤ b' },
  { id: 'between_excl', label: 'a < X < b' },
];

function isBetweenOp(op: DiscreteOperator): boolean {
  return op === 'between_incl' || op === 'between_excl';
}

function getBorderTranslationNotice(
  op: DiscreteOperator,
  x: number,
  x2: number | undefined,
  minSupport: number,
  maxSupport: number,
  varName = 'X'
): { message: string; excludedEdges: number[] } | null {
  if (op !== '<' && op !== '>' && op !== 'between_excl') return null;
  const interval = resolveDiscreteInterval(op, x, x2, minSupport, maxSupport);
  const excludedEdges: number[] = [];

  if (op === '>') {
    if (Number.isInteger(x)) excludedEdges.push(x);
    return {
      message: `En discretas P(${varName} > ${x}) equivale a P(${varName} ≥ ${interval.lo}) porque no hay decimales.`,
      excludedEdges,
    };
  }
  if (op === '<') {
    if (Number.isInteger(x)) excludedEdges.push(x);
    return {
      message: `En discretas P(${varName} < ${x}) equivale a P(${varName} ≤ ${interval.hi}) porque no hay decimales.`,
      excludedEdges,
    };
  }
  const a = Math.min(x, x2 ?? x);
  const b = Math.max(x, x2 ?? x);
  if (Number.isInteger(a)) excludedEdges.push(a);
  if (Number.isInteger(b)) excludedEdges.push(b);
  return {
    message: `En discretas P(${a} < ${varName} < ${b}) equivale a P(${interval.lo} ≤ ${varName} ≤ ${interval.hi}) porque los bordes estrictos quedan afuera.`,
    excludedEdges,
  };
}

function formatOpTex(op: DiscreteOperator, x: number, x2?: number, symbol = 'X'): string {
  switch (op) {
    case '=':
      return `${symbol} = ${x}`;
    case '<=':
      return `${symbol} \\le ${x}`;
    case '>=':
      return `${symbol} \\ge ${x}`;
    case '<':
      return `${symbol} < ${x}`;
    case '>':
      return `${symbol} > ${x}`;
    case 'between_incl':
      return `${Math.min(x, x2 ?? x)} \\le ${symbol} \\le ${Math.max(x, x2 ?? x)}`;
    case 'between_excl':
      return `${Math.min(x, x2 ?? x)} < ${symbol} < ${Math.max(x, x2 ?? x)}`;
  }
}

export function DiscretePanel({
  distribution,
  preset,
  onSwitchDistribution,
  onChainToBinomial,
}: DiscretePanelProps) {
  // Binomial
  const [n, setN] = useState<number>(10);
  const [p, setP] = useState<number>(0.25);

  // Poisson + regla de tres
  const [lambda, setLambda] = useState<number>(3.5);
  const [showPoissonScale, setShowPoissonScale] = useState<boolean>(false);
  const [rateVal, setRateVal] = useState<number>(6);
  const [baseDuration, setBaseDuration] = useState<number>(60);
  const [targetDuration, setTargetDuration] = useState<number>(20);

  // Hipergeométrica clásica + asistente de reducción
  const [N, setNPop] = useState<number>(20);
  const [M, setM] = useState<number>(5);
  const [hgN, setHgN] = useState<number>(4);
  const [showHgReduce, setShowHgReduce] = useState<boolean>(false);
  const [priorDraws, setPriorDraws] = useState<number>(1);
  const [priorSuccesses, setPriorSuccesses] = useState<number>(1);

  // Hipergeométrica multivariada 3 categorías
  const [gN1, setGN1] = useState<number>(5);
  const [gN2, setGN2] = useState<number>(4);
  const [gN3, setGN3] = useState<number>(6);
  const [dR1, setDR1] = useState<number>(2);
  const [dR2, setDR2] = useState<number>(1);
  const [dR3, setDR3] = useState<number>(1);

  // Operador y evento A
  const [operator, setOperator] = useState<DiscreteOperator>('>=');
  const [x, setX] = useState<number>(2);
  const [x2, setX2] = useState<number>(5);

  // Modo condicional integrado P(A | B)
  const [isConditional, setIsConditional] = useState<boolean>(false);
  const [condOperator, setCondOperator] = useState<DiscreteOperator>('>');
  const [condX, setCondX] = useState<number>(0);
  const [condX2, setCondX2] = useState<number>(4);

  useEffect(() => {
    if (!preset) return;
    if (
      preset.distribution !== 'binomial' &&
      preset.distribution !== 'poisson' &&
      preset.distribution !== 'hypergeometric' &&
      preset.distribution !== 'hypergeometric_multi'
    ) {
      return;
    }

    if (preset.n !== undefined) {
      if (preset.distribution === 'hypergeometric') {
        setHgN(preset.n);
      } else {
        setN(preset.n);
      }
    }
    if (preset.p !== undefined) setP(preset.p);
    if (preset.lambda !== undefined) setLambda(preset.lambda);
    if (preset.N !== undefined) setNPop(preset.N);
    if (preset.M !== undefined) setM(preset.M);
    if (preset.groupsN) {
      setGN1(preset.groupsN[0]);
      setGN2(preset.groupsN[1]);
      setGN3(preset.groupsN[2]);
    }
    if (preset.drawsR) {
      setDR1(preset.drawsR[0]);
      setDR2(preset.drawsR[1]);
      setDR3(preset.drawsR[2]);
    }
    if (preset.operator) setOperator(preset.operator);
    if (preset.x !== undefined) setX(preset.x);
    if (preset.x2 !== undefined) setX2(preset.x2);

    if (preset.conditionOperator) {
      setIsConditional(true);
      setCondOperator(preset.conditionOperator);
      if (preset.conditionX !== undefined) setCondX(preset.conditionX);
      if (preset.conditionX2 !== undefined) setCondX2(preset.conditionX2);
    } else {
      setIsConditional(false);
    }
  }, [preset]);

  const isHgGroup =
    distribution === 'hypergeometric' || distribution === 'hypergeometric_multi';

  // Evaluación para Hipergeométrica Multivariada 3 categorías
  if (distribution === 'hypergeometric_multi') {
    const totalN = gN1 + gN2 + gN3;
    const totalR = dR1 + dR2 + dR3;
    let multiError: string | null = null;
    if (
      ![gN1, gN2, gN3, dR1, dR2, dR3].every((v) => Number.isInteger(v) && v >= 0)
    ) {
      multiError = 'Todos los tamaños Nᵢ y extracciones rᵢ deben ser enteros ≥ 0.';
    } else if (dR1 > gN1 || dR2 > gN2 || dR3 > gN3) {
      multiError = 'Ninguna extracción rᵢ puede superar a su categoría Nᵢ.';
    } else if (totalN <= 0) {
      multiError = 'La población total N = N₁ + N₂ + N₃ debe ser > 0.';
    }

    const multiProb = multiError ? 0 : multivariatePmf([gN1, gN2, gN3], [dR1, dR2, dR3]);

    return (
      <div className="space-y-4">
        {/* Toggle Clásica vs Multivariada */}
        <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
          <span className="text-xs font-mono text-[var(--text-secondary)]">
            Variante Hipergeométrica:
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => onSwitchDistribution('hypergeometric')}
              className="px-3 py-1.5 rounded-lg text-xs font-medium bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              Clásica (N; M; n)
            </button>
            <button
              type="button"
              onClick={() => onSwitchDistribution('hypergeometric_multi')}
              className="px-3 py-1.5 rounded-lg text-xs font-medium bg-[var(--accent-sky)]/15 border border-[var(--accent-sky)] text-[var(--accent-sky)] cursor-pointer"
            >
              Multivariada 3 categorías
            </button>
          </div>
        </div>

        <div className="p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] space-y-3">
          <div className="flex items-center justify-between text-xs font-mono text-[var(--text-secondary)]">
            <span>Población por categoría (N₁, N₂, N₃) y extracciones (r₁, r₂, r₃)</span>
            <span>
              N = {totalN} · n = {totalR}
            </span>
          </div>

          <div className="grid grid-cols-3 gap-3">
            {[
              { label: 'Cat. 1 (N₁ / r₁)', nv: gN1, rv: dR1, setN: setGN1, setR: setDR1 },
              { label: 'Cat. 2 (N₂ / r₂)', nv: gN2, rv: dR2, setN: setGN2, setR: setDR2 },
              { label: 'Cat. 3 (N₃ / r₃)', nv: gN3, rv: dR3, setN: setGN3, setR: setDR3 },
            ].map((cat, idx) => (
              <div
                key={idx}
                className="p-3 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] space-y-2"
              >
                <span className="text-[11px] font-mono text-[var(--accent-amber)] block">
                  {cat.label}
                </span>
                <label className="block">
                  <span className="text-[11px] text-[var(--text-secondary)] font-mono">
                    N{idx + 1}
                  </span>
                  <input
                    type="number"
                    min={0}
                    step={1}
                    value={cat.nv}
                    onChange={(e) => cat.setN(Number(e.target.value))}
                    className="w-full mt-0.5 px-2.5 py-1.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-xs font-mono"
                  />
                </label>
                <label className="block">
                  <span className="text-[11px] text-[var(--text-secondary)] font-mono">
                    r{idx + 1}
                  </span>
                  <input
                    type="number"
                    min={0}
                    step={1}
                    value={cat.rv}
                    onChange={(e) => cat.setR(Number(e.target.value))}
                    className="w-full mt-0.5 px-2.5 py-1.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-xs font-mono"
                  />
                </label>
              </div>
            ))}
          </div>
        </div>

        {multiError ? (
          <div className="p-3 rounded-xl bg-[var(--accent-rose)]/15 border border-[var(--accent-rose)]/40 text-sm text-[var(--accent-rose)]">
            {multiError}
          </div>
        ) : (
          <>
            <div className="p-4 rounded-xl bg-[var(--accent-emerald)]/10 border border-[var(--accent-emerald)]/35 flex flex-wrap items-center justify-between gap-4">
              <div>
                <span className="text-xs font-mono uppercase tracking-wider text-[var(--accent-emerald)]">
                  Hipergeométrica Multivariada
                </span>
                <div className="flex items-baseline gap-3 mt-1">
                  <span className="text-2xl font-bold font-mono">
                    {multiProb.toFixed(4)}
                  </span>
                  <span className="text-sm font-mono text-[var(--accent-emerald)]">
                    ({(multiProb * 100).toFixed(2)}%)
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onChainToBinomial(multiProb, 'HG Multivariada')}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[var(--accent-amber)] text-[#0B0D0F] text-xs font-semibold hover:brightness-110 transition cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Encadenar a Etapa 2</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <ExamNotationBlock
              variableDef={`Vector (X₁, X₂, X₃): cantidad de elementos extraídos de cada categoría en n = ${totalR} extracciones sin reposición.`}
              modelTex={String.raw`(X_1, X_2, X_3) \sim \text{HGM}(N_1=${gN1},\, N_2=${gN2},\, N_3=${gN3};\; n=${totalR})`}
              setupTex={String.raw`P(X_1=${dR1},\, X_2=${dR2},\, X_3=${dR3}) = \frac{\binom{${gN1}}{${dR1}} \binom{${gN2}}{${dR2}} \binom{${gN3}}{${dR3}}}{\binom{${totalN}}{${totalR}}}`}
              resultTex={String.raw`P = ${multiProb.toFixed(4)} \quad (${(multiProb * 100).toFixed(2)}\%)`}
            />
          </>
        )}
      </div>
    );
  }

  // Evaluación para Binomial, Poisson e Hipergeométrica Clásica
  let distError: string | null = null;
  let opResult: DiscreteOpResult | null = null;
  let condResult: ConditionalResult | null = null;
  let meanVal = 0;
  let varVal = 0;
  let sdVal = 0;
  let series: DiscretePoint[] = [];
  let minSupport = 0;
  let maxSupport = Infinity;

  try {
    if (distribution === 'binomial') {
      const dist = Binomial(n, p);
      minSupport = 0;
      maxSupport = n;
      meanVal = dist.mean();
      varVal = dist.variance();
      sdVal = dist.stdDev();
      opResult = dist.probOperator(operator, x, x2);
      if (isConditional) {
        condResult = dist.conditional(
          { operator, x, x2 },
          { operator: condOperator, x: condX, x2: condX2 }
        );
      }
      if (n <= 80) {
        series = dist.distributionSeries();
      } else {
        const lo = Math.max(0, Math.floor(meanVal - 4 * sdVal - 3));
        const hi = Math.min(n, Math.ceil(meanVal + 4 * sdVal + 3));
        for (let k = lo; k <= hi; k++) {
          series.push({ k, p: dist.pmf(k) });
        }
      }
    } else if (distribution === 'poisson') {
      const dist = Poisson(lambda);
      minSupport = 0;
      maxSupport = Infinity;
      meanVal = dist.mean();
      varVal = dist.variance();
      sdVal = dist.stdDev();
      opResult = dist.probOperator(operator, x, x2);
      if (isConditional) {
        condResult = dist.conditional(
          { operator, x, x2 },
          { operator: condOperator, x: condX, x2: condX2 }
        );
      }
      const maxRequested = Math.max(
        x,
        x2 ?? 0,
        isConditional ? condX : 0,
        isConditional ? (condX2 ?? 0) : 0
      );
      const defaultMax = Math.max(12, Math.ceil(lambda + 4 * sdVal + 5));
      const cappedMax = Math.min(Math.max(defaultMax, Math.ceil(maxRequested) + 3), 120);
      series = dist.distributionSeries(cappedMax);
    } else {
      const dist = Hypergeometric(N, M, hgN);
      minSupport = dist.minK;
      maxSupport = dist.maxK;
      meanVal = dist.mean();
      varVal = dist.variance();
      sdVal = dist.stdDev();
      opResult = dist.probOperator(operator, x, x2);
      if (isConditional) {
        condResult = dist.conditional(
          { operator, x, x2 },
          { operator: condOperator, x: condX, x2: condX2 }
        );
      }
      series = dist.distributionSeries();
    }
  } catch (err) {
    distError = err instanceof Error ? err.message : 'Parámetros inválidos.';
  }

  // Regla de tres Poisson
  let scaledLambdaPreview: number | null = null;
  if (distribution === 'poisson' && baseDuration > 0 && targetDuration >= 0 && rateVal >= 0) {
    scaledLambdaPreview = scaleLambda(rateVal, baseDuration, targetDuration);
  }

  // Reducción HG
  let reducedPreview: ReturnType<typeof reduceSampleSpace> | null = null;
  let reduceError: string | null = null;
  if (distribution === 'hypergeometric' && showHgReduce) {
    try {
      reducedPreview = reduceSampleSpace(N, M, hgN, priorDraws, priorSuccesses);
    } catch (err) {
      reduceError = err instanceof Error ? err.message : 'Parámetros de reducción inválidos.';
    }
  }

  // Traductor de bordes discretos
  const noticeA = getBorderTranslationNotice(operator, x, x2, minSupport, maxSupport, 'X');
  const noticeB = isConditional
    ? getBorderTranslationNotice(condOperator, condX, condX2, minSupport, maxSupport, 'X')
    : null;

  const excludedEdgeSet = new Set<number>([
    ...(noticeA?.excludedEdges ?? []),
    ...(noticeB?.excludedEdges ?? []),
  ]);

  const includedSet = new Set<number>(
    isConditional && condResult
      ? condResult.includedValues
      : opResult?.includedValues ?? []
  );

  const conditionOnlySet = new Set<number>(
    isConditional && condResult
      ? condResult.conditionValues.filter((v) => !includedSet.has(v))
      : []
  );

  const finalProb = isConditional && condResult ? condResult.value : opResult?.probability ?? 0;

  // Notación para hoja de examen
  let modelTex = '';
  if (distribution === 'binomial') {
    modelTex = String.raw`X \sim \text{Bi}(n = ${n},\; p = ${p})`;
  } else if (distribution === 'poisson') {
    modelTex = String.raw`X \sim \text{Po}(\lambda = ${lambda})`;
  } else {
    modelTex = String.raw`X \sim \text{HG}(N = ${N},\; M = ${M},\; n = ${hgN})`;
  }

  const eventATex = formatOpTex(operator, x, x2);
  const intA = resolveDiscreteInterval(operator, x, x2, minSupport, maxSupport);
  const closedATex = intA.isEmpty
    ? '\\emptyset'
    : intA.lo === intA.hi
    ? `X = ${intA.lo}`
    : intA.hi === Infinity
    ? `X \\ge ${intA.lo}`
    : `${intA.lo} \\le X \\le ${intA.hi}`;

  let setupTex = '';
  let resultTex = '';
  if (isConditional && condResult) {
    const eventBTex = formatOpTex(condOperator, condX, condX2);
    setupTex = String.raw`P(${eventATex} \mid ${eventBTex}) = \frac{P(${eventATex} \cap ${eventBTex})}{P(${eventBTex})} = \frac{${condResult.numerator.toFixed(4)}}{${condResult.denominator.toFixed(4)}}`;
    resultTex = String.raw`P(A \mid B) = ${condResult.value.toFixed(4)} \quad (${(condResult.value * 100).toFixed(2)}\%)`;
  } else if (opResult) {
    setupTex =
      operator === '<' || operator === '>' || operator === 'between_excl'
        ? String.raw`P(${eventATex}) = P(${closedATex}) = \sum_{k} P(X = k)`
        : String.raw`P(${eventATex}) = \sum_{k \in A} P(X = k)`;
    resultTex = String.raw`P(${eventATex}) = ${opResult.probability.toFixed(4)} \quad (${(opResult.probability * 100).toFixed(2)}\%)`;
  }

  return (
    <div className="space-y-4">
      {/* Toggle Clásica / Multivariada si está en Hipergeométrica */}
      {isHgGroup && (
        <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
          <span className="text-xs font-mono text-[var(--text-secondary)]">
            Variante Hipergeométrica:
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => onSwitchDistribution('hypergeometric')}
              className="px-3 py-1.5 rounded-lg text-xs font-medium bg-[var(--accent-sky)]/15 border border-[var(--accent-sky)] text-[var(--accent-sky)] cursor-pointer"
            >
              Clásica (N; M; n)
            </button>
            <button
              type="button"
              onClick={() => onSwitchDistribution('hypergeometric_multi')}
              className="px-3 py-1.5 rounded-lg text-xs font-medium bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              Multivariada 3 categorías
            </button>
          </div>
        </div>
      )}

      {/* Parámetros según distribución */}
      <div className="p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] space-y-3">
        {distribution === 'binomial' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block">
              <span className="block text-xs font-mono text-[var(--text-secondary)] mb-1">
                Ensayos (n, entero ≥ 0)
              </span>
              <input
                type="number"
                min={0}
                step={1}
                value={n}
                onChange={(e) => setN(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-sm font-mono"
              />
            </label>
            <label className="block">
              <span className="block text-xs font-mono text-[var(--text-secondary)] mb-1">
                Probabilidad de éxito (p ∈ [0, 1])
              </span>
              <input
                type="number"
                min={0}
                max={1}
                step={0.01}
                value={p}
                onChange={(e) => setP(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-sm font-mono"
              />
            </label>
          </div>
        )}

        {distribution === 'poisson' && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <label className="block flex-1 min-w-[180px]">
                <span className="block text-xs font-mono text-[var(--text-secondary)] mb-1">
                  Promedio en el intervalo pedido (λ ≥ 0)
                </span>
                <input
                  type="number"
                  min={0}
                  step={0.1}
                  value={lambda}
                  onChange={(e) => setLambda(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-sm font-mono"
                />
              </label>

              <button
                type="button"
                onClick={() => setShowPoissonScale((prev) => !prev)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs font-mono text-[var(--accent-amber)] hover:bg-[var(--bg-canvas)] cursor-pointer"
              >
                <Scale className="w-3.5 h-3.5" />
                <span>Regla de tres (λ = v · d)</span>
                {showPoissonScale ? (
                  <ChevronUp className="w-3.5 h-3.5" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5" />
                )}
              </button>
            </div>

            {showPoissonScale && (
              <div className="p-3 rounded-lg bg-[var(--bg-surface)] border border-[var(--accent-amber)]/35 space-y-2.5">
                <p className="text-xs text-[var(--text-secondary)]">
                  Ajustá <strong className="text-[var(--text-primary)]">λ</strong> al nuevo
                  intervalo de tiempo/espacio antes de calcular:
                </p>
                <div className="grid grid-cols-3 gap-2">
                  <label className="block">
                    <span className="text-[11px] font-mono text-[var(--text-secondary)]">
                      Eventos base
                    </span>
                    <input
                      type="number"
                      min={0}
                      step="any"
                      value={rateVal}
                      onChange={(e) => setRateVal(Number(e.target.value))}
                      className="w-full mt-1 px-2 py-1.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-xs font-mono"
                    />
                  </label>
                  <label className="block">
                    <span className="text-[11px] font-mono text-[var(--text-secondary)]">
                      En intervalo base
                    </span>
                    <input
                      type="number"
                      min={0.0001}
                      step="any"
                      value={baseDuration}
                      onChange={(e) => setBaseDuration(Number(e.target.value))}
                      className="w-full mt-1 px-2 py-1.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-xs font-mono"
                    />
                  </label>
                  <label className="block">
                    <span className="text-[11px] font-mono text-[var(--text-secondary)]">
                      Intervalo pedido (d)
                    </span>
                    <input
                      type="number"
                      min={0}
                      step="any"
                      value={targetDuration}
                      onChange={(e) => setTargetDuration(Number(e.target.value))}
                      className="w-full mt-1 px-2 py-1.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-xs font-mono"
                    />
                  </label>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <span className="text-xs font-mono text-[var(--text-secondary)]">
                    λ nuevo = ({rateVal} / {baseDuration}) × {targetDuration} ={' '}
                    <strong className="text-[var(--accent-amber)]">
                      {scaledLambdaPreview !== null ? scaledLambdaPreview.toFixed(4) : '—'}
                    </strong>
                  </span>
                  <button
                    type="button"
                    disabled={scaledLambdaPreview === null}
                    onClick={() => {
                      if (scaledLambdaPreview !== null) {
                        setLambda(Number(scaledLambdaPreview.toFixed(4)));
                      }
                    }}
                    className="px-3 py-1 rounded-md bg-[var(--accent-amber)] text-[#0B0D0F] text-xs font-semibold disabled:opacity-40 cursor-pointer"
                  >
                    Aplicar este λ
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {distribution === 'hypergeometric' && (
          <div className="space-y-3">
            <div className="grid grid-cols-3 gap-3">
              <label className="block">
                <span className="block text-xs font-mono text-[var(--text-secondary)] mb-1">
                  Población (N)
                </span>
                <input
                  type="number"
                  min={0}
                  step={1}
                  value={N}
                  onChange={(e) => setNPop(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-sm font-mono"
                />
              </label>
              <label className="block">
                <span className="block text-xs font-mono text-[var(--text-secondary)] mb-1">
                  Éxitos en pob. (M)
                </span>
                <input
                  type="number"
                  min={0}
                  step={1}
                  value={M}
                  onChange={(e) => setM(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-sm font-mono"
                />
              </label>
              <label className="block">
                <span className="block text-xs font-mono text-[var(--text-secondary)] mb-1">
                  Muestra (n)
                </span>
                <input
                  type="number"
                  min={0}
                  step={1}
                  value={hgN}
                  onChange={(e) => setHgN(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-sm font-mono"
                />
              </label>
            </div>

            <div>
              <button
                type="button"
                onClick={() => setShowHgReduce((prev) => !prev)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs font-mono text-[var(--accent-sky)] cursor-pointer"
              >
                <GitBranch className="w-3.5 h-3.5" />
                <span>Asistente de reducción de espacio muestral</span>
                {showHgReduce ? (
                  <ChevronUp className="w-3.5 h-3.5" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5" />
                )}
              </button>

              {showHgReduce && (
                <div className="mt-2 p-3 rounded-lg bg-[var(--bg-surface)] border border-[var(--accent-sky)]/35 space-y-2.5">
                  <p className="text-xs text-[var(--text-secondary)]">
                    ¿Ya sabés el resultado de las primeras extracciones sin reposición? Reducí el
                    espacio muestral al instante:
                  </p>
                  <div className="grid grid-cols-2 gap-3">
                    <label className="block">
                      <span className="text-[11px] font-mono text-[var(--text-secondary)]">
                        Extracciones previas observadas
                      </span>
                      <input
                        type="number"
                        min={0}
                        step={1}
                        value={priorDraws}
                        onChange={(e) => setPriorDraws(Number(e.target.value))}
                        className="w-full mt-1 px-2.5 py-1.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-xs font-mono"
                      />
                    </label>
                    <label className="block">
                      <span className="text-[11px] font-mono text-[var(--text-secondary)]">
                        Éxitos observados en ellas
                      </span>
                      <input
                        type="number"
                        min={0}
                        step={1}
                        value={priorSuccesses}
                        onChange={(e) => setPriorSuccesses(Number(e.target.value))}
                        className="w-full mt-1 px-2.5 py-1.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-xs font-mono"
                      />
                    </label>
                  </div>
                  {reduceError ? (
                    <p className="text-xs text-[var(--accent-rose)]">{reduceError}</p>
                  ) : reducedPreview ? (
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-mono text-[var(--accent-sky)]">
                        Nuevo espacio: HG(N&apos;={reducedPreview.N}, M&apos;={reducedPreview.M},
                        n&apos;={reducedPreview.n})
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          if (!reducedPreview) return;
                          setNPop(reducedPreview.N);
                          setM(reducedPreview.M);
                          setHgN(reducedPreview.n);
                        }}
                        className="px-3 py-1 rounded-md bg-[var(--accent-sky)] text-[#0B0D0F] text-xs font-semibold cursor-pointer"
                      >
                        Aplicar espacio reducido
                      </button>
                    </div>
                  ) : null}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Selector de operador + Modo Condicional */}
      <div className="p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-mono uppercase tracking-wider text-[var(--text-secondary)]">
            Evento A a calcular
          </span>

          <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer select-none">
            <input
              type="checkbox"
              checked={isConditional}
              onChange={(e) => setIsConditional(e.target.checked)}
              className="accent-[var(--accent-sky)] w-4 h-4 rounded cursor-pointer"
            />
            <span className={isConditional ? 'text-[var(--accent-sky)]' : 'text-[var(--text-secondary)]'}>
              Modo Condicional P(A | B)
            </span>
          </label>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {OPERATORS.map((op) => (
            <button
              key={op.id}
              type="button"
              onClick={() => setOperator(op.id)}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-mono border cursor-pointer ${
                operator === op.id
                  ? 'bg-[var(--accent-emerald)]/15 border-[var(--accent-emerald)] text-[var(--accent-emerald)] font-semibold'
                  : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {op.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label className="block">
            <span className="block text-xs font-mono text-[var(--text-secondary)] mb-1">
              {isBetweenOp(operator) ? 'Cota inferior (a)' : 'Valor x'}
            </span>
            <input
              type="number"
              step={1}
              value={x}
              onChange={(e) => setX(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-sm font-mono"
            />
          </label>

          {isBetweenOp(operator) && (
            <label className="block">
              <span className="block text-xs font-mono text-[var(--text-secondary)] mb-1">
                Cota superior (b)
              </span>
              <input
                type="number"
                step={1}
                value={x2}
                onChange={(e) => setX2(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-sm font-mono"
              />
            </label>
          )}
        </div>

        {/* Evento B si Modo Condicional está activo */}
        {isConditional && (
          <div className="pt-3 border-t border-[var(--border-subtle)] space-y-2.5">
            <span className="block text-xs font-mono uppercase tracking-wider text-[var(--accent-sky)]">
              Condición conocida (Evento B)
            </span>
            <div className="flex flex-wrap gap-1.5">
              {OPERATORS.map((op) => (
                <button
                  key={op.id}
                  type="button"
                  onClick={() => setCondOperator(op.id)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-mono border cursor-pointer ${
                    condOperator === op.id
                      ? 'bg-[var(--accent-sky)]/15 border-[var(--accent-sky)] text-[var(--accent-sky)] font-semibold'
                      : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--text-secondary)]'
                  }`}
                >
                  {op.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="block">
                <span className="block text-xs font-mono text-[var(--text-secondary)] mb-1">
                  {isBetweenOp(condOperator) ? 'Cota inferior B (a)' : 'Valor B'}
                </span>
                <input
                  type="number"
                  step={1}
                  value={condX}
                  onChange={(e) => setCondX(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-sm font-mono"
                />
              </label>

              {isBetweenOp(condOperator) && (
                <label className="block">
                  <span className="block text-xs font-mono text-[var(--text-secondary)] mb-1">
                    Cota superior B (b)
                  </span>
                  <input
                    type="number"
                    step={1}
                    value={condX2}
                    onChange={(e) => setCondX2(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-sm font-mono"
                  />
                </label>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Traductor de Bordes Discretos */}
      {!distError && (noticeA || noticeB) && (
        <div className="p-3 rounded-xl bg-[var(--accent-rose)]/12 border border-[var(--accent-rose)]/40 text-xs space-y-1">
          <div className="flex items-center gap-2 font-semibold text-[var(--accent-rose)]">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>Traductor de Bordes Discretos</span>
          </div>
          {noticeA && (
            <p className="text-[var(--text-primary)] pl-6">
              {noticeA.message}
            </p>
          )}
          {noticeB && (
            <p className="text-[var(--text-primary)] pl-6">
              <strong>Condición B:</strong> {noticeB.message}
            </p>
          )}
        </div>
      )}

      {/* Error o Resultados */}
      {distError ? (
        <div className="p-3 rounded-xl bg-[var(--accent-rose)]/15 border border-[var(--accent-rose)]/40 text-sm text-[var(--accent-rose)]">
          {distError}
        </div>
      ) : (
        <>
          <div className="p-4 rounded-xl bg-[var(--accent-emerald)]/10 border border-[var(--accent-emerald)]/35 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <span className="text-xs font-mono uppercase tracking-wider text-[var(--accent-emerald)]">
                  {isConditional ? 'Probabilidad Condicional P(A | B)' : 'Probabilidad Calculada'}
                </span>
                <div className="flex items-baseline gap-3 mt-1">
                  <span className="text-2xl font-bold font-mono">
                    {finalProb.toFixed(4)}
                  </span>
                  <span className="text-sm font-mono text-[var(--accent-emerald)]">
                    ({(finalProb * 100).toFixed(2)}%)
                  </span>
                </div>
                <p className="text-xs font-mono text-[var(--text-secondary)] mt-1">
                  E(X) = {meanVal.toFixed(4)} · Var(X) = {varVal.toFixed(4)} · σ = {sdVal.toFixed(4)}
                </p>
              </div>

              <button
                type="button"
                onClick={() => onChainToBinomial(finalProb, distribution)}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[var(--accent-amber)] text-[#0B0D0F] text-xs font-semibold hover:brightness-110 transition cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Encadenar a Etapa 2</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Desglose de fracción P(A∩B) / P(B) en modo condicional */}
            {isConditional && condResult && (
              <div className="p-3 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] space-y-2">
                {condResult.denominator === 0 ? (
                  <p className="text-xs text-[var(--accent-rose)]">
                    Atención: P(B) = 0, la condición B es imposible para estos parámetros.
                  </p>
                ) : (
                  <>
                    <MathFormula
                      block
                      tex={String.raw`P(A \mid B) = \frac{P(A \cap B)}{P(B)} = \frac{${condResult.numerator.toFixed(4)}}{${condResult.denominator.toFixed(4)}} = ${condResult.value.toFixed(4)}`}
                    />
                    <div className="grid grid-cols-2 gap-2 text-xs font-mono">
                      <div className="px-2.5 py-1.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
                        <span className="text-[var(--text-secondary)] block">Numerador P(A ∩ B)</span>
                        <strong className="text-[var(--accent-emerald)]">
                          {condResult.numerator.toFixed(4)}
                        </strong>
                      </div>
                      <div className="px-2.5 py-1.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
                        <span className="text-[var(--text-secondary)] block">Denominador P(B)</span>
                        <strong className="text-[var(--accent-sky)]">
                          {condResult.denominator.toFixed(4)}
                        </strong>
                      </div>
                    </div>
                  </>
                )}
              </div>
            )}
          </div>

          {/* Gráfico de barras SVG */}
          <DiscreteBarChart
            series={series}
            includedSet={includedSet}
            excludedEdgeSet={excludedEdgeSet}
            conditionOnlySet={conditionOnlySet}
          />

          {/* Notación para examen */}
          <ExamNotationBlock
            variableDef="X: cantidad de éxitos / ocurrencias observadas según el experimento del enunciado."
            modelTex={modelTex}
            setupTex={setupTex}
            resultTex={resultTex}
          />
        </>
      )}
    </div>
  );
}
