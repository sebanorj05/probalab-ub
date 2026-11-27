import { useState } from 'react';
import type { DescriptiveResult } from '../../math';

export interface BoxPlotChartProps {
  result: DescriptiveResult;
  rawValues: number[];
}

export function BoxPlotChart({ result, rawValues }: BoxPlotChartProps) {
  const [hoveredOutlier, setHoveredOutlier] = useState<number | null>(null);

  const { q1, q2, q3, lowerFence, upperFence, outliers, groupedMean, min, max } = result;

  const nonOutliers = rawValues.filter((v) => v >= lowerFence && v <= upperFence);
  const whiskerLow = nonOutliers.length > 0 ? Math.min(...nonOutliers, q1) : Math.min(min, q1);
  const whiskerHigh = nonOutliers.length > 0 ? Math.max(...nonOutliers, q3) : Math.max(max, q3);

  const rawSpanMin = Math.min(min, lowerFence, whiskerLow);
  const rawSpanMax = Math.max(max, upperFence, whiskerHigh);
  const span = Math.max(1e-6, rawSpanMax - rawSpanMin);
  const domainMin = rawSpanMin - span * 0.08;
  const domainMax = rawSpanMax + span * 0.08;

  const width = 620;
  const height = 190;
  const padLeft = 32;
  const padRight = 32;
  const plotW = width - padLeft - padRight;
  const centerY = 86;
  const boxHeight = 46;

  const toX = (val: number) => padLeft + ((val - domainMin) / (domainMax - domainMin)) * plotW;

  const tickCount = 6;
  const ticks = Array.from({ length: tickCount }, (_, i) =>
    domainMin + (i / (tickCount - 1)) * (domainMax - domainMin)
  );

  const xLi = toX(lowerFence);
  const xLs = toX(upperFence);
  const xWLow = toX(whiskerLow);
  const xWHigh = toX(whiskerHigh);
  const xQ1 = toX(q1);
  const xQ2 = toX(q2);
  const xQ3 = toX(q3);
  const xMean = toX(groupedMean);

  return (
    <div className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-3">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5 px-1">
        <span className="text-xs font-mono text-[var(--text-secondary)]">
          Box-Plot & Vallas de Tukey (LI = {lowerFence.toFixed(2)}, LS = {upperFence.toFixed(2)})
        </span>
        {hoveredOutlier !== null ? (
          <span className="text-xs font-mono text-[var(--accent-rose)] font-semibold">
            Outlier detectado: {hoveredOutlier}
          </span>
        ) : (
          <span className="text-[11px] font-mono text-[var(--text-secondary)]">
            {outliers.length === 0
              ? 'Sin outliers fuera de vallas'
              : `${outliers.length} outlier(s) fuera de [LI, LS]`}
          </span>
        )}
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto select-none"
        role="img"
        aria-label="Diagrama de caja y bigotes con vallas y outliers"
      >
        {/* Vallas LI y LS */}
        <g>
          <line
            x1={xLi}
            y1={24}
            x2={xLi}
            y2={138}
            stroke="#F43F5E"
            strokeWidth={1.3}
            strokeDasharray="4 3"
          />
          <text
            x={xLi}
            y={17}
            textAnchor="middle"
            fill="#F43F5E"
            fontSize={10}
            fontFamily="JetBrains Mono, monospace"
          >
            LI ({lowerFence.toFixed(1)})
          </text>

          <line
            x1={xLs}
            y1={24}
            x2={xLs}
            y2={138}
            stroke="#F43F5E"
            strokeWidth={1.3}
            strokeDasharray="4 3"
          />
          <text
            x={xLs}
            y={17}
            textAnchor="middle"
            fill="#F43F5E"
            fontSize={10}
            fontFamily="JetBrains Mono, monospace"
          >
            LS ({upperFence.toFixed(1)})
          </text>
        </g>

        {/* Bigotes */}
        <line
          x1={xWLow}
          y1={centerY}
          x2={xQ1}
          y2={centerY}
          stroke="#9CA3AF"
          strokeWidth={1.8}
        />
        <line
          x1={xWLow}
          y1={centerY - 12}
          x2={xWLow}
          y2={centerY + 12}
          stroke="#9CA3AF"
          strokeWidth={1.8}
        />

        <line
          x1={xQ3}
          y1={centerY}
          x2={xWHigh}
          y2={centerY}
          stroke="#9CA3AF"
          strokeWidth={1.8}
        />
        <line
          x1={xWHigh}
          y1={centerY - 12}
          x2={xWHigh}
          y2={centerY + 12}
          stroke="#9CA3AF"
          strokeWidth={1.8}
        />

        {/* Caja Q1 - Q3 */}
        <rect
          x={xQ1}
          y={centerY - boxHeight / 2}
          width={Math.max(2, xQ3 - xQ1)}
          height={boxHeight}
          rx={4}
          fill="rgba(56, 189, 248, 0.22)"
          stroke="#38BDF8"
          strokeWidth={2}
        />

        {/* Mediana Me */}
        <line
          x1={xQ2}
          y1={centerY - boxHeight / 2}
          x2={xQ2}
          y2={centerY + boxHeight / 2}
          stroke="#F59E0B"
          strokeWidth={2.8}
        />

        {/* Etiquetas Q1, Me, Q3 */}
        <text
          x={xQ1}
          y={centerY - boxHeight / 2 - 7}
          textAnchor="middle"
          fill="#38BDF8"
          fontSize={10}
          fontFamily="JetBrains Mono, monospace"
        >
          Q1={q1.toFixed(1)}
        </text>
        <text
          x={xQ2}
          y={centerY + boxHeight / 2 + 14}
          textAnchor="middle"
          fill="#F59E0B"
          fontSize={10}
          fontWeight="600"
          fontFamily="JetBrains Mono, monospace"
        >
          Me={q2.toFixed(1)}
        </text>
        <text
          x={xQ3}
          y={centerY - boxHeight / 2 - 7}
          textAnchor="middle"
          fill="#38BDF8"
          fontSize={10}
          fontFamily="JetBrains Mono, monospace"
        >
          Q3={q3.toFixed(1)}
        </text>

        {/* Media agrupada (rombo esmeralda) */}
        <polygon
          points={`${xMean},${centerY - 6} ${xMean + 6},${centerY} ${xMean},${centerY + 6} ${xMean - 6},${centerY}`}
          fill="#10B981"
          stroke="#0B0D0F"
          strokeWidth={1}
        />

        {/* Outliers */}
        {outliers.map((val, idx) => {
          const ox = toX(val);
          return (
            <g
              key={`${val}-${idx}`}
              onMouseEnter={() => setHoveredOutlier(val)}
              onMouseLeave={() => setHoveredOutlier(null)}
              className="cursor-pointer"
            >
              <circle
                cx={ox}
                cy={centerY}
                r={5}
                fill="#F43F5E"
                stroke="#0B0D0F"
                strokeWidth={1.2}
              />
              <text
                x={ox}
                y={centerY - 11}
                textAnchor="middle"
                fill="#F43F5E"
                fontSize={9}
                fontWeight="700"
                fontFamily="JetBrains Mono, monospace"
              >
                {val}
              </text>
            </g>
          );
        })}

        {/* Eje inferior */}
        <line
          x1={padLeft}
          y1={144}
          x2={width - padRight}
          y2={144}
          stroke="rgba(255,255,255,0.22)"
          strokeWidth={1}
        />
        {ticks.map((t, i) => {
          const tx = toX(t);
          return (
            <g key={i}>
              <line x1={tx} y1={144} x2={tx} y2={149} stroke="rgba(255,255,255,0.3)" />
              <text
                x={tx}
                y={162}
                textAnchor="middle"
                fill="#9CA3AF"
                fontSize={10}
                fontFamily="JetBrains Mono, monospace"
              >
                {t.toFixed(1)}
              </text>
            </g>
          );
        })}
      </svg>

      <div className="flex flex-wrap items-center gap-4 mt-1 pt-2 border-t border-[var(--border-subtle)] text-[11px] font-mono text-[var(--text-secondary)]">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-xs bg-[#F59E0B] inline-block" />
          Mediana (Me)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rotate-45 bg-[#10B981] inline-block" />
          Media agrupada ({groupedMean.toFixed(2)})
        </span>
        <span className="inline-flex items-center gap-1.5 text-[var(--accent-rose)]">
          <span className="w-2.5 h-2.5 rounded-full bg-[#F43F5E] inline-block" />
          Outliers / Vallas LI-LS
        </span>
      </div>
    </div>
  );
}
