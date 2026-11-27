import { useState } from 'react';
import type { DiscretePoint } from '../../math';

export interface DiscreteBarChartProps {
  series: DiscretePoint[];
  includedSet: Set<number>;
  excludedEdgeSet?: Set<number>;
  conditionOnlySet?: Set<number>;
  subtitle?: string;
}

export function DiscreteBarChart({
  series,
  includedSet,
  excludedEdgeSet = new Set(),
  conditionOnlySet = new Set(),
  subtitle,
}: DiscreteBarChartProps) {
  const [hovered, setHovered] = useState<DiscretePoint | null>(null);

  if (series.length === 0) {
    return null;
  }

  const width = 560;
  const height = 220;
  const padLeft = 42;
  const padRight = 16;
  const padTop = 20;
  const padBottom = 34;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const maxP = Math.max(...series.map((d) => d.p), 0.01);
  const barSlot = plotW / series.length;
  const barW = Math.max(3, Math.min(34, barSlot * 0.72));

  const labelStep = series.length > 24 ? Math.ceil(series.length / 12) : series.length > 14 ? 2 : 1;

  return (
    <div className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-3">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2 px-1">
        <span className="text-xs font-mono text-[var(--text-secondary)]">
          {subtitle ?? 'Distribución de probabilidad P(X = k)'}
        </span>
        {hovered ? (
          <span className="text-xs font-mono text-[var(--accent-amber)]">
            k = {hovered.k} · P(X = {hovered.k}) = {hovered.p.toFixed(4)} ({(hovered.p * 100).toFixed(2)}%)
          </span>
        ) : (
          <span className="text-[11px] font-mono text-[var(--text-secondary)]">
            Pasá el mouse por una barra para ver el valor
          </span>
        )}
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto select-none"
        role="img"
        aria-label="Gráfico de barras de distribución discreta"
      >
        {/* Grilla horizontal */}
        {[0, 0.5, 1].map((frac) => {
          const y = padTop + plotH - frac * plotH;
          const pVal = maxP * frac;
          return (
            <g key={frac}>
              <line
                x1={padLeft}
                y1={y}
                x2={width - padRight}
                y2={y}
                stroke="rgba(255,255,255,0.08)"
                strokeDasharray={frac === 0 ? undefined : '3 3'}
              />
              <text
                x={padLeft - 6}
                y={y + 3}
                textAnchor="end"
                fill="#9CA3AF"
                fontSize={9}
                fontFamily="JetBrains Mono, monospace"
              >
                {pVal.toFixed(2)}
              </text>
            </g>
          );
        })}

        {/* Barras */}
        {series.map((pt, idx) => {
          const cx = padLeft + idx * barSlot + barSlot / 2;
          const h = Math.max(pt.p > 0 ? 2 : 0, (pt.p / maxP) * plotH);
          const x = cx - barW / 2;
          const y = padTop + plotH - h;

          const isIncluded = includedSet.has(pt.k);
          const isExcludedEdge = excludedEdgeSet.has(pt.k);
          const isConditionOnly = !isIncluded && conditionOnlySet.has(pt.k);

          let fill = 'rgba(156, 163, 175, 0.25)';
          let stroke = 'rgba(156, 163, 175, 0.45)';
          let strokeDasharray: string | undefined;

          if (isIncluded) {
            fill = 'rgba(16, 185, 129, 0.85)';
            stroke = '#10B981';
          } else if (isExcludedEdge) {
            fill = 'rgba(244, 63, 94, 0.28)';
            stroke = '#F43F5E';
            strokeDasharray = '3 2';
          } else if (isConditionOnly) {
            fill = 'rgba(56, 189, 248, 0.35)';
            stroke = '#38BDF8';
          }

          return (
            <g
              key={pt.k}
              onMouseEnter={() => setHovered(pt)}
              onMouseLeave={() => setHovered(null)}
              className="cursor-pointer"
            >
              <rect
                x={x}
                y={y}
                width={barW}
                height={h}
                rx={2}
                fill={fill}
                stroke={stroke}
                strokeWidth={hovered?.k === pt.k ? 2 : 1.1}
                strokeDasharray={strokeDasharray}
              />
              {isExcludedEdge && (
                <text
                  x={cx}
                  y={Math.max(12, y - 4)}
                  textAnchor="middle"
                  fill="#F43F5E"
                  fontSize={9}
                  fontWeight="700"
                  fontFamily="JetBrains Mono, monospace"
                >
                  ✕
                </text>
              )}
              {idx % labelStep === 0 && (
                <text
                  x={cx}
                  y={padTop + plotH + 15}
                  textAnchor="middle"
                  fill={isIncluded ? '#10B981' : isExcludedEdge ? '#F43F5E' : '#9CA3AF'}
                  fontSize={10}
                  fontWeight={isIncluded || isExcludedEdge ? '600' : '400'}
                  fontFamily="JetBrains Mono, monospace"
                >
                  {pt.k}
                </text>
              )}
            </g>
          );
        })}
      </svg>

      {/* Leyenda */}
      <div className="flex flex-wrap items-center gap-4 mt-2 pt-2 border-t border-[var(--border-subtle)] text-[11px] font-mono text-[var(--text-secondary)]">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-xs bg-[#10B981] inline-block" />
          Se suma en P
        </span>
        {excludedEdgeSet.size > 0 && (
          <span className="inline-flex items-center gap-1.5 text-[var(--accent-rose)]">
            <span className="w-2.5 h-2.5 rounded-xs border border-dashed border-[#F43F5E] bg-[#F43F5E]/30 inline-block" />
            Borde excluido (desigualdad estricta)
          </span>
        )}
        {conditionOnlySet.size > 0 && (
          <span className="inline-flex items-center gap-1.5 text-[var(--accent-sky)]">
            <span className="w-2.5 h-2.5 rounded-xs bg-[#38BDF8]/40 border border-[#38BDF8] inline-block" />
            Solo en condición B
          </span>
        )}
      </div>
    </div>
  );
}
