import { useEffect, useState } from 'react';
import { ArrowRight, CheckCircle2, Plus, Sparkles, Trash2, AlertTriangle } from 'lucide-react';
import { solveBayes, solveContingency2x2 } from '../../math';
import type { BayesCauseInput, CalculatorPreset } from '../../types/proba';
import { MathFormula } from '../MathFormula';
import { ExamNotationBlock } from './ExamNotationBlock';

export interface BayesPanelProps {
  preset: CalculatorPreset | null;
  onChainToBinomial: (p: number, sourceLabel?: string) => void;
}

type BayesSubMode = 'bayes' | 'contingency';

const DEFAULT_CAUSES: BayesCauseInput[] = [
  { name: 'Máquina A', prior: 0.5, likelihood: 0.02 },
  { name: 'Máquina B', prior: 0.3, likelihood: 0.04 },
  { name: 'Máquina C', prior: 0.2, likelihood: 0.05 },
];

export function BayesPanel({ preset, onChainToBinomial }: BayesPanelProps) {
  const [subMode, setSubMode] = useState<BayesSubMode>('bayes');

  // Bayes 2-4 causas
  const [causes, setCauses] = useState<BayesCauseInput[]>(DEFAULT_CAUSES);
  const [selectedChainIdx, setSelectedChainIdx] = useState<number>(0);

  // Contingencia 2x2
  const [labelA, setLabelA] = useState<string>('A (Defecto)');
  const [labelNotA, setLabelNotA] = useState<string>('Ā (Sin defecto)');
  const [labelB, setLabelB] = useState<string>('B (Turno Noche)');
  const [labelNotB, setLabelNotB] = useState<string>('B̄ (Turno Día)');
  const [cellA, setCellA] = useState<number>(18);
  const [cellB, setCellB] = useState<number>(12);
  const [cellC, setCellC] = useState<number>(42);
  const [cellD, setCellD] = useState<number>(128);

  useEffect(() => {
    if (!preset || preset.distribution !== 'bayes') return;
    if (preset.causes && preset.causes.length >= 2) {
      setSubMode('bayes');
      setCauses(preset.causes.slice(0, 4));
      setSelectedChainIdx(0);
    }
  }, [preset]);

  const priorSum = causes.reduce((acc, c) => acc + c.prior, 0);
  const priorOff = Math.abs(priorSum - 1) > 1e-3;
  const bayesResult = solveBayes(causes);

  const normalizePriors = () => {
    if (priorSum <= 0) return;
    setCauses((prev) =>
      prev.map((c) => ({
        ...c,
        prior: Number((c.prior / priorSum).toFixed(4)),
      }))
    );
  };

  let contingencyResult: ReturnType<typeof solveContingency2x2> | null = null;
  let contingencyError: string | null = null;
  try {
    if ([cellA, cellB, cellC, cellD].some((v) => Number.isNaN(v) || v < 0)) {
      contingencyError = 'Todas las celdas deben ser valores ≥ 0.';
    } else {
      contingencyResult = solveContingency2x2(cellA, cellB, cellC, cellD);
    }
  } catch (err) {
    contingencyError = err instanceof Error ? err.message : 'Error en tabla 2×2.';
  }

  // KaTeX para Bayes
  const bayesSetupTex = causes
    .map(
      (_, i) =>
        String.raw`P(C_${i + 1})P(E \mid C_${i + 1}) = ${causes[i].prior.toFixed(4)} \cdot ${causes[i].likelihood.toFixed(4)} = ${bayesResult.branches[i].joint.toFixed(4)}`
    )
    .join(String.raw`,\quad `);

  const bayesPosteriorTex = bayesResult.branches
    .map(
      (b, i) =>
        String.raw`P(C_${i + 1} \mid E) = \frac{${b.joint.toFixed(4)}}{${bayesResult.totalProbability.toFixed(4)}} = ${b.posterior.toFixed(4)}`
    )
    .join(String.raw`,\quad `);

  return (
    <div className="space-y-4">
      {/* Selector Bayes vs Contingencia 2x2 */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setSubMode('bayes')}
          className={`px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer ${
            subMode === 'bayes'
              ? 'bg-[var(--accent-sky)]/15 border-[var(--accent-sky)] text-[var(--accent-sky)]'
              : 'bg-[var(--bg-elevated)] border-[var(--border-subtle)] text-[var(--text-secondary)]'
          }`}
        >
          Teorema de Bayes (2 a 4 causas)
        </button>
        <button
          type="button"
          onClick={() => setSubMode('contingency')}
          className={`px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer ${
            subMode === 'contingency'
              ? 'bg-[var(--accent-sky)]/15 border-[var(--accent-sky)] text-[var(--accent-sky)]'
              : 'bg-[var(--bg-elevated)] border-[var(--border-subtle)] text-[var(--text-secondary)]'
          }`}
        >
          Tabla de Contingencia 2×2
        </button>
      </div>

      {subMode === 'bayes' && (
        <>
          <div className="p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-mono uppercase tracking-wider text-[var(--text-secondary)]">
                Causas partición (∑ P(Cᵢ) = {priorSum.toFixed(4)})
              </span>
              <div className="flex items-center gap-2">
                {priorOff && (
                  <button
                    type="button"
                    onClick={normalizePriors}
                    className="px-2.5 py-1 rounded-md bg-[var(--accent-amber)]/15 border border-[var(--accent-amber)]/40 text-xs font-mono text-[var(--accent-amber)] cursor-pointer"
                  >
                    Normalizar priors
                  </button>
                )}
                {causes.length < 4 && (
                  <button
                    type="button"
                    onClick={() =>
                      setCauses((prev) => [
                        ...prev,
                        { name: `Causa ${prev.length + 1}`, prior: 0.1, likelihood: 0.05 },
                      ])
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs font-mono hover:text-[var(--accent-emerald)] cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Agregar causa
                  </button>
                )}
              </div>
            </div>

            {priorOff && (
              <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-[var(--accent-amber)]/15 border border-[var(--accent-amber)]/40 text-xs text-[var(--accent-amber)]">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>
                  Ojo: la suma de probabilidades a priori P(Cᵢ) da {priorSum.toFixed(4)} (debería
                  ser 1.0000 para formar una partición completa).
                </span>
              </div>
            )}

            <div className="space-y-2">
              {causes.map((c, idx) => (
                <div
                  key={idx}
                  className="grid grid-cols-1 sm:grid-cols-[1.4fr_1fr_1fr_auto] gap-2 items-end p-2.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)]"
                >
                  <label className="block">
                    <span className="text-[11px] font-mono text-[var(--text-secondary)]">
                      Causa C{idx + 1}
                    </span>
                    <input
                      type="text"
                      value={c.name}
                      onChange={(e) => {
                        const val = e.target.value;
                        setCauses((prev) =>
                          prev.map((item, i) => (i === idx ? { ...item, name: val } : item))
                        );
                      }}
                      className="w-full mt-1 px-2.5 py-1.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-xs"
                    />
                  </label>
                  <label className="block">
                    <span className="text-[11px] font-mono text-[var(--text-secondary)]">
                      P(C{idx + 1})
                    </span>
                    <input
                      type="number"
                      min={0}
                      max={1}
                      step={0.01}
                      value={c.prior}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        setCauses((prev) =>
                          prev.map((item, i) => (i === idx ? { ...item, prior: val } : item))
                        );
                      }}
                      className="w-full mt-1 px-2.5 py-1.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-xs font-mono"
                    />
                  </label>
                  <label className="block">
                    <span className="text-[11px] font-mono text-[var(--text-secondary)]">
                      P(E | C{idx + 1})
                    </span>
                    <input
                      type="number"
                      min={0}
                      max={1}
                      step={0.01}
                      value={c.likelihood}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        setCauses((prev) =>
                          prev.map((item, i) => (i === idx ? { ...item, likelihood: val } : item))
                        );
                      }}
                      className="w-full mt-1 px-2.5 py-1.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-xs font-mono"
                    />
                  </label>
                  <button
                    type="button"
                    disabled={causes.length <= 2}
                    onClick={() => {
                      setCauses((prev) => prev.filter((_, i) => i !== idx));
                      setSelectedChainIdx(0);
                    }}
                    aria-label={`Eliminar causa ${idx + 1}`}
                    className="p-2 rounded bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--accent-rose)] disabled:opacity-30 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Tabla de ramas */}
          <div className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] overflow-x-auto">
            <table className="w-full text-left text-xs font-mono border-collapse">
              <thead>
                <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]">
                  <th className="px-3 py-2.5">Causa (Cᵢ)</th>
                  <th className="px-3 py-2.5">P(Cᵢ)</th>
                  <th className="px-3 py-2.5">P(E | Cᵢ)</th>
                  <th className="px-3 py-2.5">P(Cᵢ ∩ E)</th>
                  <th className="px-3 py-2.5 text-[var(--accent-emerald)]">Posterior P(Cᵢ | E)</th>
                </tr>
              </thead>
              <tbody>
                {bayesResult.branches.map((b, idx) => (
                  <tr
                    key={idx}
                    className="border-b border-[var(--border-subtle)]/60 hover:bg-[var(--bg-elevated)]/40"
                  >
                    <td className="px-3 py-2 font-sans font-medium">{b.name}</td>
                    <td className="px-3 py-2">{b.prior.toFixed(4)}</td>
                    <td className="px-3 py-2">{b.likelihood.toFixed(4)}</td>
                    <td className="px-3 py-2 text-[var(--accent-sky)]">{b.joint.toFixed(4)}</td>
                    <td className="px-3 py-2">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-[var(--accent-emerald)]">
                          {b.posterior.toFixed(4)}
                        </span>
                        <span className="text-[11px] text-[var(--text-secondary)]">
                          ({(b.posterior * 100).toFixed(2)}%)
                        </span>
                      </div>
                      <div className="w-full h-1.5 rounded-full bg-[var(--bg-elevated)] mt-1 overflow-hidden">
                        <div
                          className="h-full bg-[var(--accent-emerald)]"
                          style={{ width: `${Math.min(100, b.posterior * 100)}%` }}
                        />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Probabilidad Total + Posteriores en KaTeX + Encadenar */}
          <div className="p-4 rounded-xl bg-[var(--accent-emerald)]/10 border border-[var(--accent-emerald)]/35 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <span className="text-xs font-mono uppercase tracking-wider text-[var(--accent-emerald)]">
                  Probabilidad Total P(E)
                </span>
                <div className="flex items-baseline gap-3 mt-1">
                  <span className="text-2xl font-bold font-mono">
                    {bayesResult.totalProbability.toFixed(4)}
                  </span>
                  <span className="text-sm font-mono text-[var(--accent-emerald)]">
                    ({(bayesResult.totalProbability * 100).toFixed(2)}%)
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={selectedChainIdx}
                  onChange={(e) => setSelectedChainIdx(Number(e.target.value))}
                  aria-label="Probabilidad a encadenar"
                  className="px-2.5 py-2 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs font-mono"
                >
                  <option value={-1}>P(E) total</option>
                  {bayesResult.branches.map((b, i) => (
                    <option key={i} value={i}>
                      P({b.name} | E)
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => {
                    const prob =
                      selectedChainIdx === -1
                        ? bayesResult.totalProbability
                        : bayesResult.posteriors[selectedChainIdx] ?? bayesResult.totalProbability;
                    onChainToBinomial(prob, 'Bayes');
                  }}
                  className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-[var(--accent-amber)] text-[#0B0D0F] text-xs font-semibold hover:brightness-110 cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Encadenar a Etapa 2</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="p-3 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)]">
              <MathFormula
                block
                tex={String.raw`P(E) = \sum_{i=1}^{${causes.length}} P(C_i)P(E \mid C_i) = ${bayesResult.totalProbability.toFixed(4)}`}
              />
              <MathFormula block tex={bayesPosteriorTex} />
            </div>
          </div>

          <ExamNotationBlock
            variableDef="Partición de causas Cᵢ mutuamente excluyentes y evento observado E."
            modelTex={String.raw`P(E) = \sum_{i=1}^{${causes.length}} P(C_i) P(E \mid C_i), \qquad P(C_k \mid E) = \frac{P(C_k) P(E \mid C_k)}{P(E)}`}
            setupTex={bayesSetupTex}
            resultTex={String.raw`P(E) = ${bayesResult.totalProbability.toFixed(4)} \quad (${(bayesResult.totalProbability * 100).toFixed(2)}\%); \quad ${bayesPosteriorTex}`}
          />
        </>
      )}

      {subMode === 'contingency' && (
        <>
          <div className="p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] space-y-3">
            <span className="text-xs font-mono uppercase tracking-wider text-[var(--text-secondary)]">
              Cargá las frecuencias absolutas (o probabilidades conjuntas) 2×2
            </span>

            <div className="overflow-x-auto">
              <table className="w-full text-xs font-mono border-collapse">
                <thead>
                  <tr className="text-[var(--text-secondary)]">
                    <th className="p-2 text-left">Evento</th>
                    <th className="p-2">
                      <input
                        type="text"
                        value={labelB}
                        onChange={(e) => setLabelB(e.target.value)}
                        className="w-full px-2 py-1 rounded bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-center text-[var(--text-primary)]"
                      />
                    </th>
                    <th className="p-2">
                      <input
                        type="text"
                        value={labelNotB}
                        onChange={(e) => setLabelNotB(e.target.value)}
                        className="w-full px-2 py-1 rounded bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-center text-[var(--text-primary)]"
                      />
                    </th>
                    <th className="p-2 text-right">Total fila</th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="border-t border-[var(--border-subtle)]">
                    <td className="p-2">
                      <input
                        type="text"
                        value={labelA}
                        onChange={(e) => setLabelA(e.target.value)}
                        className="w-full px-2 py-1 rounded bg-[var(--bg-surface)] border border-[var(--border-subtle)]"
                      />
                    </td>
                    <td className="p-2">
                      <input
                        type="number"
                        min={0}
                        step="any"
                        value={cellA}
                        onChange={(e) => setCellA(Number(e.target.value))}
                        aria-label="Celda A y B"
                        className="w-full px-2 py-1.5 rounded bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-center"
                      />
                    </td>
                    <td className="p-2">
                      <input
                        type="number"
                        min={0}
                        step="any"
                        value={cellB}
                        onChange={(e) => setCellB(Number(e.target.value))}
                        aria-label="Celda A y no B"
                        className="w-full px-2 py-1.5 rounded bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-center"
                      />
                    </td>
                    <td className="p-2 text-right font-bold text-[var(--accent-amber)]">
                      {contingencyResult ? contingencyResult.rowTotals[0] : '—'}
                    </td>
                  </tr>
                  <tr className="border-t border-[var(--border-subtle)]">
                    <td className="p-2">
                      <input
                        type="text"
                        value={labelNotA}
                        onChange={(e) => setLabelNotA(e.target.value)}
                        className="w-full px-2 py-1 rounded bg-[var(--bg-surface)] border border-[var(--border-subtle)]"
                      />
                    </td>
                    <td className="p-2">
                      <input
                        type="number"
                        min={0}
                        step="any"
                        value={cellC}
                        onChange={(e) => setCellC(Number(e.target.value))}
                        aria-label="Celda no A y B"
                        className="w-full px-2 py-1.5 rounded bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-center"
                      />
                    </td>
                    <td className="p-2">
                      <input
                        type="number"
                        min={0}
                        step="any"
                        value={cellD}
                        onChange={(e) => setCellD(Number(e.target.value))}
                        aria-label="Celda no A y no B"
                        className="w-full px-2 py-1.5 rounded bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-center"
                      />
                    </td>
                    <td className="p-2 text-right font-bold text-[var(--accent-amber)]">
                      {contingencyResult ? contingencyResult.rowTotals[1] : '—'}
                    </td>
                  </tr>
                  <tr className="border-t border-[var(--border-subtle)] text-[var(--accent-sky)]">
                    <td className="p-2 font-semibold">Total columna</td>
                    <td className="p-2 text-center font-bold">
                      {contingencyResult ? contingencyResult.colTotals[0] : '—'}
                    </td>
                    <td className="p-2 text-center font-bold">
                      {contingencyResult ? contingencyResult.colTotals[1] : '—'}
                    </td>
                    <td className="p-2 text-right font-bold text-[var(--accent-emerald)]">
                      N = {contingencyResult ? contingencyResult.total : '—'}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {contingencyError ? (
            <div className="p-3 rounded-xl bg-[var(--accent-rose)]/15 border border-[var(--accent-rose)]/40 text-sm text-[var(--accent-rose)]">
              {contingencyError}
            </div>
          ) : (
            contingencyResult && (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="p-3 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)]">
                    <span className="text-[11px] font-mono text-[var(--text-secondary)]">
                      Marginales y Conjunta
                    </span>
                    <div className="text-xs font-mono mt-1.5 space-y-1">
                      <div>P(A) = {contingencyResult.pA.toFixed(4)}</div>
                      <div>P(B) = {contingencyResult.pB.toFixed(4)}</div>
                      <div className="text-[var(--accent-sky)]">
                        P(A ∩ B) = {contingencyResult.pAandB.toFixed(4)}
                      </div>
                    </div>
                  </div>

                  <div className="p-3 rounded-xl bg-[var(--accent-emerald)]/10 border border-[var(--accent-emerald)]/35">
                    <span className="text-[11px] font-mono text-[var(--accent-emerald)]">
                      P(A | B) — Dado B
                    </span>
                    <div className="text-xl font-bold font-mono mt-1">
                      {contingencyResult.pAgivenB.toFixed(4)}
                    </div>
                    <span className="text-[11px] font-mono text-[var(--text-secondary)]">
                      ({(contingencyResult.pAgivenB * 100).toFixed(2)}%) · {cellA}/
                      {contingencyResult.colTotals[0]}
                    </span>
                  </div>

                  <div className="p-3 rounded-xl bg-[var(--accent-amber)]/10 border border-[var(--accent-amber)]/35">
                    <span className="text-[11px] font-mono text-[var(--accent-amber)]">
                      P(B | A) — Dado A
                    </span>
                    <div className="text-xl font-bold font-mono mt-1">
                      {contingencyResult.pBgivenA.toFixed(4)}
                    </div>
                    <span className="text-[11px] font-mono text-[var(--text-secondary)]">
                      ({(contingencyResult.pBgivenA * 100).toFixed(2)}%) · {cellA}/
                      {contingencyResult.rowTotals[0]}
                    </span>
                  </div>
                </div>

                {/* Chequeo de independencia */}
                <div
                  className={`p-3 rounded-xl border text-xs flex items-center gap-2.5 ${
                    contingencyResult.areIndependent
                      ? 'bg-[var(--accent-emerald)]/10 border-[var(--accent-emerald)]/35 text-[var(--accent-emerald)]'
                      : 'bg-[var(--accent-rose)]/10 border-[var(--accent-rose)]/35 text-[var(--accent-rose)]'
                  }`}
                >
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>
                    <strong>
                      {contingencyResult.areIndependent
                        ? 'A y B son independientes'
                        : 'A y B NO son independientes'}
                    </strong>
                    : P(A ∩ B) = {contingencyResult.pAandB.toFixed(4)} vs P(A)·P(B) ={' '}
                    {(contingencyResult.pA * contingencyResult.pB).toFixed(4)}.
                  </span>
                </div>

                <ExamNotationBlock
                  variableDef={`Eventos A (${labelA}) y B (${labelB}) sobre N = ${contingencyResult.total} casos.`}
                  modelTex={String.raw`P(A \mid B) = \frac{P(A \cap B)}{P(B)}, \qquad P(B \mid A) = \frac{P(A \cap B)}{P(A)}`}
                  setupTex={String.raw`P(A \mid B) = \frac{${cellA}}{${contingencyResult.colTotals[0]}}, \quad P(B \mid A) = \frac{${cellA}}{${contingencyResult.rowTotals[0]}}, \quad P(A)P(B) = ${(contingencyResult.pA * contingencyResult.pB).toFixed(4)}`}
                  resultTex={String.raw`P(A \mid B) = ${contingencyResult.pAgivenB.toFixed(4)}\; (${(contingencyResult.pAgivenB * 100).toFixed(2)}\%), \quad P(B \mid A) = ${contingencyResult.pBgivenA.toFixed(4)}\; (${(contingencyResult.pBgivenA * 100).toFixed(2)}\%)`}
                />
              </>
            )
          )}
        </>
      )}
    </div>
  );
}
