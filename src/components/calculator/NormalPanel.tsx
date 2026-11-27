import { useEffect, useState } from 'react';
import { AlertTriangle, ArrowRight, Calculator, Sparkles } from 'lucide-react';
import { Normal, solveParameters } from '../../math';
import type {
  CalculatorPreset,
  NormalCalcMode,
  NormalDirectMode,
  NormalInverseMode,
} from '../../types/proba';
import { GaussChart } from './GaussChart';
import { ExamNotationBlock } from './ExamNotationBlock';

export interface NormalPanelProps {
  preset: CalculatorPreset | null;
  onChainToBinomial: (p: number, sourceLabel?: string) => void;
}

export function NormalPanel({ preset, onChainToBinomial }: NormalPanelProps) {
  const [calcMode, setCalcMode] = useState<NormalCalcMode>('direct');
  const [mu, setMu] = useState<number>(100);
  const [spreadInput, setSpreadInput] = useState<number>(15);
  const [isVariance, setIsVariance] = useState<boolean>(false);

  // Modo Directo
  const [directMode, setDirectMode] = useState<NormalDirectMode>('<=');
  const [x1, setX1] = useState<number>(115);
  const [x2, setX2] = useState<number>(130);

  // Modo Inverso
  const [inverseMode, setInverseMode] = useState<NormalInverseMode>('left');
  const [targetProb, setTargetProb] = useState<number>(0.95);

  // Modo Despeje mu, sigma
  const [solveX1, setSolveX1] = useState<number>(80);
  const [solveP1, setSolveP1] = useState<number>(0.1587);
  const [solveType1, setSolveType1] = useState<'left' | 'right'>('left');
  const [solveX2, setSolveX2] = useState<number>(130);
  const [solveP2, setSolveP2] = useState<number>(0.0228);
  const [solveType2, setSolveType2] = useState<'left' | 'right'>('right');

  useEffect(() => {
    if (!preset || preset.distribution !== 'normal') return;
    if (preset.normalMode) setCalcMode(preset.normalMode);
    if (preset.mu !== undefined) setMu(preset.mu);
    if (preset.sigma !== undefined) {
      setIsVariance(false);
      setSpreadInput(preset.sigma);
    }
    if (preset.normalDirectMode) setDirectMode(preset.normalDirectMode);
    if (preset.x !== undefined) setX1(preset.x);
    if (preset.x2 !== undefined) setX2(preset.x2);
    if (preset.normalInverseMode) setInverseMode(preset.normalInverseMode);
    if (preset.targetProb !== undefined) setTargetProb(preset.targetProb);
    if (preset.solveX1 !== undefined) setSolveX1(preset.solveX1);
    if (preset.solveP1 !== undefined) setSolveP1(preset.solveP1);
    if (preset.solveType1) setSolveType1(preset.solveType1);
    if (preset.solveX2 !== undefined) setSolveX2(preset.solveX2);
    if (preset.solveP2 !== undefined) setSolveP2(preset.solveP2);
    if (preset.solveType2) setSolveType2(preset.solveType2);
  }, [preset]);

  const effectiveSigma =
    isVariance && spreadInput > 0 ? Math.sqrt(spreadInput) : spreadInput;
  const validParams = Number.isFinite(mu) && Number.isFinite(effectiveSigma) && effectiveSigma > 0;

  let directRes: ReturnType<ReturnType<typeof Normal>['direct']> | null = null;
  let inverseRes: ReturnType<ReturnType<typeof Normal>['inverse']> | null = null;
  let solvedRes: ReturnType<typeof solveParameters> | null = null;
  let calcError: string | null = null;

  try {
    if (calcMode === 'direct') {
      if (!validParams) {
        calcError = 'El desvío estándar σ (o varianza σ²) debe ser mayor a 0.';
      } else {
        directRes = Normal(mu, effectiveSigma).direct(directMode, x1, x2);
      }
    } else if (calcMode === 'inverse') {
      if (!validParams) {
        calcError = 'El desvío estándar σ (o varianza σ²) debe ser mayor a 0.';
      } else if (!(targetProb > 0 && targetProb < 1)) {
        calcError = 'La probabilidad objetivo debe estar estrictamente entre 0 y 1.';
      } else {
        inverseRes = Normal(mu, effectiveSigma).inverse(inverseMode, targetProb);
      }
    } else {
      solvedRes = solveParameters(solveX1, solveP1, solveType1, solveX2, solveP2, solveType2);
    }
  } catch (err) {
    calcError = err instanceof Error ? err.message : 'Revisá los datos ingresados.';
  }

  // Datos para GaussChart y ExamNotationBlock
  const chartMu = calcMode === 'solve' && solvedRes ? solvedRes.mu : mu;
  const chartSigma =
    calcMode === 'solve' && solvedRes ? solvedRes.sigma : validParams ? effectiveSigma : 1;

  let shadeRange: { from: number; to: number } | undefined;
  let markers: { x: number; label: string; z?: number; color?: string }[] = [];

  if (calcMode === 'direct' && directRes) {
    if (directMode === '<=') {
      shadeRange = { from: -Infinity, to: x1 };
      markers = [{ x: x1, label: `x=${x1}`, z: directRes.z1, color: '#F59E0B' }];
    } else if (directMode === '>=') {
      shadeRange = { from: x1, to: Infinity };
      markers = [{ x: x1, label: `x=${x1}`, z: directRes.z1, color: '#F59E0B' }];
    } else {
      const lo = Math.min(x1, x2);
      const hi = Math.max(x1, x2);
      shadeRange = { from: lo, to: hi };
      markers = [
        { x: lo, label: `x1=${lo}`, z: directRes.z1, color: '#F59E0B' },
        { x: hi, label: `x2=${hi}`, z: directRes.z2, color: '#F59E0B' },
      ];
    }
  } else if (calcMode === 'inverse' && inverseRes) {
    if (inverseMode === 'left') {
      shadeRange = { from: -Infinity, to: inverseRes.x1 };
      markers = [{ x: inverseRes.x1, label: `x0=${inverseRes.x1.toFixed(2)}`, z: inverseRes.z1, color: '#F59E0B' }];
    } else if (inverseMode === 'right') {
      shadeRange = { from: inverseRes.x1, to: Infinity };
      markers = [{ x: inverseRes.x1, label: `x0=${inverseRes.x1.toFixed(2)}`, z: inverseRes.z1, color: '#F59E0B' }];
    } else if (inverseRes.x2 !== undefined) {
      shadeRange = { from: inverseRes.x1, to: inverseRes.x2 };
      markers = [
        { x: inverseRes.x1, label: `x1=${inverseRes.x1.toFixed(2)}`, z: inverseRes.z1, color: '#F59E0B' },
        { x: inverseRes.x2, label: `x2=${inverseRes.x2.toFixed(2)}`, z: inverseRes.z2, color: '#F59E0B' },
      ];
    }
  } else if (calcMode === 'solve' && solvedRes) {
    markers = [
      { x: solveX1, label: `x1=${solveX1}`, z: solvedRes.z1, color: '#F59E0B' },
      { x: solveX2, label: `x2=${solveX2}`, z: solvedRes.z2, color: '#38BDF8' },
    ];
  }

  // Construcción de notación para la hoja del examen
  let modelTex = String.raw`X \sim N(\mu = ${chartMu.toFixed(4)},\; \sigma = ${chartSigma.toFixed(4)})`;
  let setupTex = '';
  let resultTex = '';

  if (calcMode === 'direct' && directRes) {
    if (directMode === '<=') {
      setupTex = String.raw`P(X \le ${x1}) = P\left(Z \le \frac{${x1} - ${mu}}{${effectiveSigma.toFixed(4)}}\right) = P(Z \le ${directRes.z1.toFixed(4)})`;
      resultTex = String.raw`P(X \le ${x1}) = ${directRes.probability.toFixed(4)} \quad (${(directRes.probability * 100).toFixed(2)}\%)`;
    } else if (directMode === '>=') {
      setupTex = String.raw`P(X \ge ${x1}) = 1 - P\left(Z \le \frac{${x1} - ${mu}}{${effectiveSigma.toFixed(4)}}\right) = P(Z \ge ${directRes.z1.toFixed(4)})`;
      resultTex = String.raw`P(X \ge ${x1}) = ${directRes.probability.toFixed(4)} \quad (${(directRes.probability * 100).toFixed(2)}\%)`;
    } else {
      const lo = Math.min(x1, x2);
      const hi = Math.max(x1, x2);
      setupTex = String.raw`P(${lo} \le X \le ${hi}) = \Phi(${(directRes.z2 ?? 0).toFixed(4)}) - \Phi(${directRes.z1.toFixed(4)})`;
      resultTex = String.raw`P(${lo} \le X \le ${hi}) = ${directRes.probability.toFixed(4)} \quad (${(directRes.probability * 100).toFixed(2)}\%)`;
    }
  } else if (calcMode === 'inverse' && inverseRes) {
    if (inverseMode === 'left') {
      setupTex = String.raw`P(X \le x_0) = ${targetProb.toFixed(4)} \implies Z_0 = ${inverseRes.z1.toFixed(4)} \implies x_0 = \mu + Z_0 \cdot \sigma`;
      resultTex = String.raw`x_0 = ${mu} + (${inverseRes.z1.toFixed(4)})(${effectiveSigma.toFixed(4)}) = ${inverseRes.x1.toFixed(4)}`;
    } else if (inverseMode === 'right') {
      setupTex = String.raw`P(X \ge x_0) = ${targetProb.toFixed(4)} \implies \Phi(Z_0) = ${(1 - targetProb).toFixed(4)} \implies Z_0 = ${inverseRes.z1.toFixed(4)}`;
      resultTex = String.raw`x_0 = ${mu} + (${inverseRes.z1.toFixed(4)})(${effectiveSigma.toFixed(4)}) = ${inverseRes.x1.toFixed(4)}`;
    } else {
      setupTex = String.raw`P(x_1 \le X \le x_2) = ${targetProb.toFixed(4)} \implies Z = \pm ${Math.abs(inverseRes.z1).toFixed(4)}`;
      resultTex = String.raw`x_1 = ${inverseRes.x1.toFixed(4)}, \quad x_2 = ${(inverseRes.x2 ?? 0).toFixed(4)}`;
    }
  } else if (calcMode === 'solve' && solvedRes) {
    modelTex = String.raw`X \sim N(\mu,\; \sigma) \quad \text{con incógnitas } \mu \text{ y } \sigma`;
    setupTex = String.raw`\begin{cases} ${solveX1} = \mu + (${solvedRes.z1.toFixed(4)})\sigma \\ ${solveX2} = \mu + (${solvedRes.z2.toFixed(4)})\sigma \end{cases} \implies \sigma = \frac{${solveX2} - ${solveX1}}{${solvedRes.z2.toFixed(4)} - (${solvedRes.z1.toFixed(4)})}`;
    resultTex = String.raw`\mu = ${solvedRes.mu.toFixed(4)}, \quad \sigma = ${solvedRes.sigma.toFixed(4)} \quad (\sigma^2 = ${(solvedRes.sigma ** 2).toFixed(4)})`;
  }

  return (
    <div className="space-y-4">
      {/* Selector de modo Normal */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            { id: 'direct', label: 'Directo (x → P y Z)' },
            { id: 'inverse', label: 'Inverso (P → x₀)' },
            { id: 'solve', label: 'Despeje μ, σ (2x2)' },
          ] as { id: NormalCalcMode; label: string }[]
        ).map((m) => (
          <button
            key={m.id}
            type="button"
            onClick={() => setCalcMode(m.id)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
              calcMode === m.id
                ? 'bg-[var(--accent-sky)]/15 border-[var(--accent-sky)] text-[var(--accent-sky)]'
                : 'bg-[var(--bg-elevated)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            {m.label}
          </button>
        ))}
      </div>

      {/* Parámetros mu y sigma/varianza (para Directo e Inverso) */}
      {calcMode !== 'solve' && (
        <div className="p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-mono uppercase tracking-wider text-[var(--text-secondary)]">
              Parámetros de la Normal
            </span>

            {/* Switch de seguridad Desvío / Varianza */}
            <div className="flex items-center gap-1.5 bg-[var(--bg-surface)] p-1 rounded-lg border border-[var(--border-subtle)]">
              <span className="text-[11px] text-[var(--text-secondary)] px-1.5">
                El dato del enunciado es:
              </span>
              <button
                type="button"
                onClick={() => {
                  if (isVariance && spreadInput > 0) {
                    setSpreadInput(Number(Math.sqrt(spreadInput).toFixed(4)));
                  }
                  setIsVariance(false);
                }}
                className={`px-2.5 py-1 rounded-md text-xs font-mono transition-colors cursor-pointer ${
                  !isVariance
                    ? 'bg-[var(--accent-sky)] text-[#0B0D0F] font-semibold'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                Desvío (σ)
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!isVariance && spreadInput > 0) {
                    setSpreadInput(Number((spreadInput * spreadInput).toFixed(4)));
                  }
                  setIsVariance(true);
                }}
                className={`px-2.5 py-1 rounded-md text-xs font-mono transition-colors cursor-pointer ${
                  isVariance
                    ? 'bg-[var(--accent-amber)] text-[#0B0D0F] font-semibold'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                Varianza (σ²)
              </button>
            </div>
          </div>

          {isVariance && (
            <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-[var(--accent-amber)]/15 border border-[var(--accent-amber)]/40 text-xs text-[var(--accent-amber)]">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>
                <strong>Ojo: siempre chequeá unidades, ej. m vs cm².</strong> Usando σ = √(σ²) ={' '}
                <strong className="font-mono">{effectiveSigma > 0 ? effectiveSigma.toFixed(4) : '—'}</strong>
              </span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block">
              <span className="block text-xs text-[var(--text-secondary)] mb-1 font-mono">
                Media (μ)
              </span>
              <input
                type="number"
                step="any"
                value={mu}
                onChange={(e) => setMu(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-sm font-mono text-[var(--text-primary)]"
              />
            </label>

            <label className="block">
              <span className="block text-xs text-[var(--text-secondary)] mb-1 font-mono">
                {isVariance ? 'Varianza (σ²)' : 'Desvío estándar (σ)'}
              </span>
              <input
                type="number"
                step="any"
                min="0.0001"
                value={spreadInput}
                onChange={(e) => setSpreadInput(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-sm font-mono text-[var(--text-primary)]"
              />
            </label>
          </div>
        </div>
      )}

      {/* Controles específicos por modo */}
      {calcMode === 'direct' && (
        <div className="p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] space-y-3">
          <div className="flex flex-wrap gap-2">
            {(
              [
                { id: '<=', label: 'P(X ≤ x)' },
                { id: '>=', label: 'P(X ≥ x)' },
                { id: 'between', label: 'P(x₁ ≤ X ≤ x₂)' },
              ] as { id: NormalDirectMode; label: string }[]
            ).map((op) => (
              <button
                key={op.id}
                type="button"
                onClick={() => setDirectMode(op.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-mono border cursor-pointer ${
                  directMode === op.id
                    ? 'bg-[var(--accent-emerald)]/15 border-[var(--accent-emerald)] text-[var(--accent-emerald)]'
                    : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--text-secondary)]'
                }`}
              >
                {op.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block">
              <span className="block text-xs text-[var(--text-secondary)] mb-1 font-mono">
                {directMode === 'between' ? 'Valor x₁' : 'Valor x'}
              </span>
              <input
                type="number"
                step="any"
                value={x1}
                onChange={(e) => setX1(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-sm font-mono"
              />
            </label>

            {directMode === 'between' && (
              <label className="block">
                <span className="block text-xs text-[var(--text-secondary)] mb-1 font-mono">
                  Valor x₂
                </span>
                <input
                  type="number"
                  step="any"
                  value={x2}
                  onChange={(e) => setX2(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-sm font-mono"
                />
              </label>
            )}
          </div>
        </div>
      )}

      {calcMode === 'inverse' && (
        <div className="p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] space-y-3">
          <div className="flex flex-wrap gap-2">
            {(
              [
                { id: 'left', label: 'Cola izquierda P(X ≤ x₀) = p' },
                { id: 'right', label: 'Cola derecha P(X ≥ x₀) = p' },
                { id: 'center', label: 'Central P(x₁ ≤ X ≤ x₂) = p' },
              ] as { id: NormalInverseMode; label: string }[]
            ).map((op) => (
              <button
                key={op.id}
                type="button"
                onClick={() => setInverseMode(op.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-mono border cursor-pointer ${
                  inverseMode === op.id
                    ? 'bg-[var(--accent-emerald)]/15 border-[var(--accent-emerald)] text-[var(--accent-emerald)]'
                    : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--text-secondary)]'
                }`}
              >
                {op.label}
              </button>
            ))}
          </div>

          <label className="block max-w-xs">
            <span className="block text-xs text-[var(--text-secondary)] mb-1 font-mono">
              Probabilidad p ∈ (0, 1)
            </span>
            <input
              type="number"
              step="0.01"
              min="0.0001"
              max="0.9999"
              value={targetProb}
              onChange={(e) => setTargetProb(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-sm font-mono"
            />
          </label>
        </div>
      )}

      {calcMode === 'solve' && (
        <div className="p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] space-y-3">
          <p className="text-xs text-[var(--text-secondary)]">
            Ingresá dos datos de probabilidad conocidos para armar el sistema 2×2 y despejar{' '}
            <strong className="text-[var(--text-primary)]">μ</strong> y{' '}
            <strong className="text-[var(--text-primary)]">σ</strong>:
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="p-3 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] space-y-2">
              <span className="text-xs font-mono text-[var(--accent-amber)]">Dato 1</span>
              <div className="flex gap-2">
                <select
                  value={solveType1}
                  onChange={(e) => setSolveType1(e.target.value as 'left' | 'right')}
                  className="px-2 py-1.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-xs font-mono"
                >
                  <option value="left">P(X ≤ x₁)</option>
                  <option value="right">P(X ≥ x₁)</option>
                </select>
                <input
                  type="number"
                  step="any"
                  value={solveX1}
                  onChange={(e) => setSolveX1(Number(e.target.value))}
                  aria-label="x1 para despeje"
                  className="w-full px-2.5 py-1.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-xs font-mono"
                />
              </div>
              <label className="block">
                <span className="text-[11px] font-mono text-[var(--text-secondary)]">
                  Probabilidad P₁
                </span>
                <input
                  type="number"
                  step="0.001"
                  value={solveP1}
                  onChange={(e) => setSolveP1(Number(e.target.value))}
                  className="w-full mt-1 px-2.5 py-1.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-xs font-mono"
                />
              </label>
            </div>

            <div className="p-3 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] space-y-2">
              <span className="text-xs font-mono text-[var(--accent-sky)]">Dato 2</span>
              <div className="flex gap-2">
                <select
                  value={solveType2}
                  onChange={(e) => setSolveType2(e.target.value as 'left' | 'right')}
                  className="px-2 py-1.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-xs font-mono"
                >
                  <option value="left">P(X ≤ x₂)</option>
                  <option value="right">P(X ≥ x₂)</option>
                </select>
                <input
                  type="number"
                  step="any"
                  value={solveX2}
                  onChange={(e) => setSolveX2(Number(e.target.value))}
                  aria-label="x2 para despeje"
                  className="w-full px-2.5 py-1.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-xs font-mono"
                />
              </div>
              <label className="block">
                <span className="text-[11px] font-mono text-[var(--text-secondary)]">
                  Probabilidad P₂
                </span>
                <input
                  type="number"
                  step="0.001"
                  value={solveP2}
                  onChange={(e) => setSolveP2(Number(e.target.value))}
                  className="w-full mt-1 px-2.5 py-1.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-xs font-mono"
                />
              </label>
            </div>
          </div>
        </div>
      )}

      {/* Error si hay */}
      {calcError && (
        <div className="p-3 rounded-xl bg-[var(--accent-rose)]/15 border border-[var(--accent-rose)]/40 text-sm text-[var(--accent-rose)]">
          {calcError}
        </div>
      )}

      {/* Resultados */}
      {!calcError && calcMode === 'direct' && directRes && (
        <div className="p-4 rounded-xl bg-[var(--accent-emerald)]/10 border border-[var(--accent-emerald)]/35 flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="text-xs font-mono uppercase tracking-wider text-[var(--accent-emerald)]">
              Resultado Normal (Directo)
            </span>
            <div className="flex items-baseline gap-3 mt-1">
              <span className="text-2xl font-bold font-mono text-[var(--text-primary)]">
                {directRes.probability.toFixed(4)}
              </span>
              <span className="text-sm font-mono text-[var(--accent-emerald)]">
                ({(directRes.probability * 100).toFixed(2)}%)
              </span>
            </div>
            <p className="text-xs font-mono text-[var(--text-secondary)] mt-1">
              Z₁ = {directRes.z1.toFixed(4)}
              {directRes.z2 !== undefined ? ` · Z₂ = ${directRes.z2.toFixed(4)}` : ''}
            </p>
          </div>

          <button
            type="button"
            onClick={() => onChainToBinomial(directRes!.probability, 'Normal')}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[var(--accent-amber)] text-[#0B0D0F] text-xs font-semibold hover:brightness-110 transition cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Encadenar a Etapa 2</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {!calcError && calcMode === 'inverse' && inverseRes && (
        <div className="p-4 rounded-xl bg-[var(--accent-emerald)]/10 border border-[var(--accent-emerald)]/35">
          <span className="text-xs font-mono uppercase tracking-wider text-[var(--accent-emerald)]">
            Resultado Normal (Inverso)
          </span>
          <div className="flex flex-wrap items-baseline gap-4 mt-1">
            {inverseMode === 'center' ? (
              <span className="text-xl font-bold font-mono text-[var(--text-primary)]">
                x₁ = {inverseRes.x1.toFixed(4)} · x₂ = {(inverseRes.x2 ?? 0).toFixed(4)}
              </span>
            ) : (
              <span className="text-2xl font-bold font-mono text-[var(--text-primary)]">
                x₀ = {inverseRes.x1.toFixed(4)}
              </span>
            )}
            <span className="text-xs font-mono text-[var(--accent-amber)]">
              Z crítico = {inverseRes.z1.toFixed(4)}
              {inverseRes.z2 !== undefined ? ` / ${inverseRes.z2.toFixed(4)}` : ''}
            </span>
          </div>
        </div>
      )}

      {!calcError && calcMode === 'solve' && solvedRes && (
        <div className="p-4 rounded-xl bg-[var(--accent-emerald)]/10 border border-[var(--accent-emerald)]/35 flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="text-xs font-mono uppercase tracking-wider text-[var(--accent-emerald)]">
              Parámetros despejados (Sistema 2×2)
            </span>
            <div className="flex flex-wrap items-baseline gap-4 mt-1">
              <span className="text-xl font-bold font-mono text-[var(--text-primary)]">
                μ = {solvedRes.mu.toFixed(4)}
              </span>
              <span className="text-xl font-bold font-mono text-[var(--accent-sky)]">
                σ = {solvedRes.sigma.toFixed(4)}
              </span>
              <span className="text-xs font-mono text-[var(--text-secondary)]">
                (σ² = {(solvedRes.sigma ** 2).toFixed(4)})
              </span>
            </div>
            <p className="text-xs font-mono text-[var(--text-secondary)] mt-1">
              Z₁ = {solvedRes.z1.toFixed(4)} · Z₂ = {solvedRes.z2.toFixed(4)}
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              if (!solvedRes) return;
              setMu(Number(solvedRes.mu.toFixed(4)));
              setIsVariance(false);
              setSpreadInput(Number(solvedRes.sigma.toFixed(4)));
              setCalcMode('direct');
            }}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[var(--accent-sky)] text-[#0B0D0F] text-xs font-semibold hover:brightness-110 transition cursor-pointer"
          >
            <Calculator className="w-3.5 h-3.5" />
            <span>Usar μ y σ en Directo</span>
          </button>
        </div>
      )}

      {/* Gráfico SVG interactivo */}
      {!calcError && Number.isFinite(chartMu) && chartSigma > 0 && (
        <GaussChart mu={chartMu} sigma={chartSigma} shadeRange={shadeRange} markers={markers} />
      )}

      {/* Notación para hoja de examen */}
      {!calcError && setupTex && (
        <ExamNotationBlock
          variableDef="X: variable aleatoria continua de interés (expresada en las unidades del enunciado)."
          modelTex={modelTex}
          setupTex={setupTex}
          resultTex={resultTex}
        />
      )}
    </div>
  );
}
