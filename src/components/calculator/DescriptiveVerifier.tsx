import { useEffect, useState } from 'react';
import { CheckCircle2, AlertTriangle, Database } from 'lucide-react';
import { analyzeDescriptive } from '../../math';
import type { CalculatorPreset } from '../../types/proba';
import { BoxPlotChart } from './BoxPlotChart';
import { ExamNotationBlock } from './ExamNotationBlock';

export interface DescriptiveVerifierProps {
  preset: CalculatorPreset | null;
}

const SAMPLE_DATASETS: {
  id: string;
  label: string;
  u: number;
  percentileK: number;
  values: number[];
}[] = [
  {
    id: 'homogeneo',
    label: 'Ejemplo UB 1: Tiempos de atención (min, homogéneo)',
    u: 1,
    percentileK: 90,
    values: [
      18, 20, 21, 19, 22, 20, 21, 23, 19, 20, 22, 21, 18, 24, 20, 21, 22, 19, 20, 21,
    ],
  },
  {
    id: 'outliers',
    label: 'Ejemplo UB 2: Demoras con outliers (seg, heterogéneo)',
    u: 1,
    percentileK: 75,
    values: [
      10, 12, 14, 15, 16, 16, 17, 18, 18, 19, 20, 21, 22, 24, 25, 28, 30, 58, 65,
    ],
  },
  {
    id: 'decimales',
    label: 'Ejemplo UB 3: Pesos con u = 0.1 kg',
    u: 0.1,
    percentileK: 90,
    values: [
      4.8, 5.0, 5.1, 4.9, 5.2, 5.3, 5.0, 5.1, 4.7, 5.4, 5.1, 5.2, 5.0, 4.9, 5.3, 5.5,
    ],
  },
];

function parseNumberList(text: string): number[] {
  return text
    .split(/[\s,;|\n]+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0)
    .map((s) => Number(s))
    .filter((n) => Number.isFinite(n));
}

export function DescriptiveVerifier({ preset }: DescriptiveVerifierProps) {
  const [rawText, setRawText] = useState<string>(SAMPLE_DATASETS[1].values.join(', '));
  const [precisionU, setPrecisionU] = useState<number>(1);
  const [percentileK, setPercentileK] = useState<number>(75);

  useEffect(() => {
    if (!preset || preset.distribution !== 'descriptive') return;
    if (preset.rawData && preset.rawData.length > 0) {
      setRawText(preset.rawData.join(', '));
    }
    if (preset.precisionU !== undefined) setPrecisionU(preset.precisionU);
    if (preset.percentileK !== undefined) setPercentileK(preset.percentileK);
  }, [preset]);

  const parsedData = parseNumberList(rawText);

  let result: ReturnType<typeof analyzeDescriptive> | null = null;
  let errorMsg: string | null = null;

  try {
    if (parsedData.length === 0) {
      errorMsg = 'Pegá al menos un número válido separado por comas, espacios o saltos de línea.';
    } else if (!(precisionU > 0)) {
      errorMsg = 'La precisión u debe ser mayor a 0 (ej. 1, 0.5, 0.1).';
    } else if (!(percentileK > 0 && percentileK < 100)) {
      errorMsg = 'El percentil k debe estar entre 1 y 99.';
    } else {
      result = analyzeDescriptive(parsedData, precisionU, percentileK);
    }
  } catch (err) {
    errorMsg = err instanceof Error ? err.message : 'Error al procesar los datos.';
  }

  const skewnessLabel =
    result?.skewness === 'simetrica'
      ? 'Simétrica (x̄ ≈ Me)'
      : result?.skewness === 'asimetrica_derecha'
      ? 'Asimétrica a derecha / positiva (x̄ > Me)'
      : 'Asimétrica a izquierda / negativa (x̄ < Me)';

  return (
    <div className="space-y-4">
      {/* Datasets de ejemplo UB */}
      <div className="p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-mono uppercase tracking-wider text-[var(--text-secondary)]">
            Datos crudos ({parsedData.length} valores válidos detectados)
          </span>
          <div className="flex flex-wrap gap-1.5">
            {SAMPLE_DATASETS.map((ds) => (
              <button
                key={ds.id}
                type="button"
                onClick={() => {
                  setRawText(ds.values.join(', '));
                  setPrecisionU(ds.u);
                  setPercentileK(ds.percentileK);
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[11px] font-mono text-[var(--accent-sky)] hover:border-[var(--accent-sky)] cursor-pointer"
              >
                <Database className="w-3 h-3" />
                <span>{ds.label}</span>
              </button>
            ))}
          </div>
        </div>

        <textarea
          rows={3}
          value={rawText}
          onChange={(e) => setRawText(e.target.value)}
          placeholder="Pegá números separados por coma, espacio o salto de línea..."
          aria-label="Lista de datos numéricos"
          className="w-full p-3 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs font-mono text-[var(--text-primary)]"
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label className="block">
            <span className="block text-xs font-mono text-[var(--text-secondary)] mb-1">
              Precisión de medida (u)
            </span>
            <div className="flex gap-2">
              <input
                type="number"
                step="any"
                min="0.0001"
                value={precisionU}
                onChange={(e) => setPrecisionU(Number(e.target.value))}
                className="w-full px-3 py-1.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-sm font-mono"
              />
              {[1, 0.5, 0.1].map((uPreset) => (
                <button
                  key={uPreset}
                  type="button"
                  onClick={() => setPrecisionU(uPreset)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-mono border cursor-pointer ${
                    precisionU === uPreset
                      ? 'bg-[var(--accent-amber)]/15 border-[var(--accent-amber)] text-[var(--accent-amber)]'
                      : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--text-secondary)]'
                  }`}
                >
                  {uPreset}
                </button>
              ))}
            </div>
          </label>

          <label className="block">
            <span className="block text-xs font-mono text-[var(--text-secondary)] mb-1">
              Percentil a calcular (Pₖ, 1–99)
            </span>
            <input
              type="number"
              min={1}
              max={99}
              step={1}
              value={percentileK}
              onChange={(e) => setPercentileK(Number(e.target.value))}
              className="w-full px-3 py-1.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-sm font-mono"
            />
          </label>
        </div>
      </div>

      {errorMsg && (
        <div className="p-3 rounded-xl bg-[var(--accent-rose)]/15 border border-[var(--accent-rose)]/40 text-sm text-[var(--accent-rose)]">
          {errorMsg}
        </div>
      )}

      {!errorMsg && result && (
        <>
          {/* Veredicto CV < 20% y Sesgo */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div
              className={`p-3.5 rounded-xl border flex items-start gap-2.5 text-xs ${
                result.isHomogeneous
                  ? 'bg-[var(--accent-emerald)]/10 border-[var(--accent-emerald)]/35 text-[var(--accent-emerald)]'
                  : 'bg-[var(--accent-amber)]/12 border-[var(--accent-amber)]/40 text-[var(--accent-amber)]'
              }`}
            >
              {result.isHomogeneous ? (
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              ) : (
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              )}
              <div>
                <strong className="block text-sm">
                  CV = {result.cv.toFixed(2)}% ({result.isHomogeneous ? 'CV < 20%' : 'CV ≥ 20%'})
                </strong>
                <span className="text-[var(--text-primary)]">
                  {result.isHomogeneous
                    ? 'Muestra homogénea: la media agrupada representa bien al conjunto.'
                    : 'Muestra heterogénea: alta dispersión relativa; chequeá la mediana y posibles outliers.'}
                </span>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs space-y-1">
              <span className="font-mono uppercase tracking-wider text-[var(--text-secondary)] block">
                Asimetría & Sturges
              </span>
              <strong className="text-sm text-[var(--accent-sky)] block">
                {skewnessLabel}
              </strong>
              <span className="font-mono text-[var(--text-secondary)] block">
                R = {result.range} · k = {result.k} intervalos · Cᵢ = {result.Ci}
              </span>
            </div>
          </div>

          {/* Tarjetas de medidas */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs font-mono">
            {[
              { label: 'Media agrupada (x̄)', value: result.groupedMean.toFixed(4), accent: 'text-[var(--accent-emerald)]' },
              { label: 'Mediana (Me)', value: result.median.toFixed(4), accent: 'text-[var(--accent-amber)]' },
              { label: 'Moda (Mo)', value: result.mode.toFixed(4), accent: 'text-[var(--accent-sky)]' },
              { label: 'Desvío pobl. (σ)', value: result.popStdDev.toFixed(4), accent: 'text-[var(--text-primary)]' },
              { label: 'Desvío muestral (s)', value: result.sampleStdDev.toFixed(4), accent: 'text-[var(--text-primary)]' },
              { label: 'Media sin agrupar', value: result.rawMean.toFixed(4), accent: 'text-[var(--text-secondary)]' },
              {
                label: 'Media geométrica',
                value: result.geometricMean !== null ? result.geometricMean.toFixed(4) : 'N/A',
                accent: 'text-[var(--text-secondary)]',
              },
              {
                label: 'Media armónica',
                value: result.harmonicMean !== null ? result.harmonicMean.toFixed(4) : 'N/A',
                accent: 'text-[var(--text-secondary)]',
              },
              { label: 'Q₁', value: result.q1.toFixed(4), accent: 'text-[var(--accent-sky)]' },
              { label: 'Q₃', value: result.q3.toFixed(4), accent: 'text-[var(--accent-sky)]' },
              { label: 'RIQ (Q₃ - Q₁)', value: result.iqr.toFixed(4), accent: 'text-[var(--text-primary)]' },
              {
                label: `Percentil P${result.percentileK}`,
                value: result.percentileValue.toFixed(4),
                accent: 'text-[var(--accent-amber)]',
              },
            ].map((card, i) => (
              <div
                key={i}
                className="p-2.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)]"
              >
                <span className="block text-[11px] text-[var(--text-secondary)] truncate">
                  {card.label}
                </span>
                <strong className={`text-sm ${card.accent}`}>{card.value}</strong>
              </div>
            ))}
          </div>

          {/* Gráfico Box-Plot */}
          <BoxPlotChart result={result} rawValues={parsedData} />

          {/* Tabla de 9 columnas */}
          <div className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] overflow-x-auto">
            <table className="w-full text-xs font-mono border-collapse whitespace-nowrap">
              <thead>
                <tr className="bg-[var(--bg-elevated)] border-b border-[var(--border-subtle)] text-[var(--text-secondary)] text-right">
                  <th className="px-3 py-2.5 text-left">Int</th>
                  <th className="px-3 py-2.5 text-left">Int Real</th>
                  <th className="px-3 py-2.5">fₐ</th>
                  <th className="px-3 py-2.5">fᵣ</th>
                  <th className="px-3 py-2.5">Fₐ</th>
                  <th className="px-3 py-2.5">Fᵣ</th>
                  <th className="px-3 py-2.5">ẋ</th>
                  <th className="px-3 py-2.5">ẋ·fₐ</th>
                  <th className="px-3 py-2.5">ẋ²·fₐ</th>
                </tr>
              </thead>
              <tbody>
                {result.table.map((row, idx) => (
                  <tr
                    key={idx}
                    className="border-b border-[var(--border-subtle)]/60 hover:bg-[var(--bg-elevated)]/40 text-right"
                  >
                    <td className="px-3 py-2 text-left">{row.intLabel}</td>
                    <td className="px-3 py-2 text-left text-[var(--text-secondary)]">
                      [{row.liReal} ; {row.lsReal})
                    </td>
                    <td className="px-3 py-2 font-semibold">{row.fa}</td>
                    <td className="px-3 py-2">{row.fr.toFixed(4)}</td>
                    <td className="px-3 py-2 text-[var(--accent-sky)]">{row.Fa}</td>
                    <td className="px-3 py-2">{row.Fr.toFixed(4)}</td>
                    <td className="px-3 py-2 text-[var(--accent-amber)]">{row.xi}</td>
                    <td className="px-3 py-2">{row.xiFa.toFixed(2)}</td>
                    <td className="px-3 py-2">{row.xi2Fa.toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="bg-[var(--bg-elevated)]/80 font-semibold text-right border-t border-[var(--border-subtle)]">
                  <td className="px-3 py-2 text-left" colSpan={2}>
                    Totales (n = {result.n})
                  </td>
                  <td className="px-3 py-2 text-[var(--accent-emerald)]">{result.n}</td>
                  <td className="px-3 py-2">1.0000</td>
                  <td className="px-3 py-2">—</td>
                  <td className="px-3 py-2">—</td>
                  <td className="px-3 py-2">—</td>
                  <td className="px-3 py-2">
                    {result.table.reduce((a, r) => a + r.xiFa, 0).toFixed(2)}
                  </td>
                  <td className="px-3 py-2">
                    {result.table.reduce((a, r) => a + r.xi2Fa, 0).toFixed(2)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>

          <ExamNotationBlock
            variableDef={`X: variable cuantitativa continua observada en n = ${result.n} datos (precisión u = ${precisionU}).`}
            modelTex={String.raw`k \approx 1 + 3.322 \log_{10}(${result.n}) \implies k = ${result.k},\; C_i = ${result.Ci}`}
            setupTex={String.raw`\bar{x} = \frac{\sum \dot{x}_i f_{a,i}}{n} = ${result.groupedMean.toFixed(4)}, \quad \sigma = ${result.popStdDev.toFixed(4)}, \quad CV = \frac{\sigma}{\bar{x}} \cdot 100\%`}
            resultTex={String.raw`CV = ${result.cv.toFixed(2)}\%\; (\text{${result.isHomogeneous ? 'Homogénea' : 'Heterogénea'}}),\quad Me = ${result.median.toFixed(4)},\quad RIQ = ${result.iqr.toFixed(4)}`}
          />
        </>
      )}
    </div>
  );
}
