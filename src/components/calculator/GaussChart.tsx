import { useState } from 'react';
import { Normal } from '../../math';

export interface GaussChartProps {
  mu: number;
  sigma: number;
  shadeRange?: {
    from: number; // -Infinity para cola izquierda
    to: number;   // +Infinity para cola derecha
  };
  markers?: {
    x: number;
    label: string;
    z?: number;
    color?: string;
  }[];
  height?: number;
}

export function GaussChart({
  mu,
  sigma,
  shadeRange,
  markers = [],
  height = 230,
}: GaussChartProps) {
  const [hoverX, setHoverX] = useState<number | null>(null);

  if (!Number.isFinite(mu) || !Number.isFinite(sigma) || sigma <= 0) {
    return null;
  }

  const dist = Normal(mu, sigma);
  const width = 560;
  const padLeft = 36;
  const padRight = 24;
  const padTop = 26;
  const padBottom = 42;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const minX = mu - 4 * sigma;
  const maxX = mu + 4 * sigma;
  const peakY = dist.pdf(mu);

  const toSvgX = (val: number) => {
    const clamped = Math.max(minX, Math.min(maxX, val));
    return padLeft + ((clamped - minX) / (maxX - minX)) * plotW;
  };

  const toSvgY = (density: number) => {
    return padTop + plotH - (density / peakY) * (plotH * 0.92);
  };

  const steps = 160;
  const curvePoints: string[] = [];
  for (let i = 0; i <= steps; i++) {
    const x = minX + (i / steps) * (maxX - minX);
    const y = dist.pdf(x);
    curvePoints.push(`${i === 0 ? 'M' : 'L'} ${toSvgX(x).toFixed(2)} ${toSvgY(y).toFixed(2)}`);
  }
  const curvePath = curvePoints.join(' ');

  let areaPath = '';
  if (shadeRange) {
    const fromClamped = Math.max(minX, shadeRange.from === -Infinity ? minX : shadeRange.from);
    const toClamped = Math.min(maxX, shadeRange.to === Infinity ? maxX : shadeRange.to);

    if (toClamped > fromClamped) {
      const areaSteps = 100;
      const pts: string[] = [
        `M ${toSvgX(fromClamped).toFixed(2)} ${(padTop + plotH).toFixed(2)}`,
      ];
      for (let i = 0; i <= areaSteps; i++) {
        const x = fromClamped + (i / areaSteps) * (toClamped - fromClamped);
        pts.push(`L ${toSvgX(x).toFixed(2)} ${toSvgY(dist.pdf(x)).toFixed(2)}`);
      }
      pts.push(`L ${toSvgX(toClamped).toFixed(2)} ${(padTop + plotH).toFixed(2)} Z`);
      areaPath = pts.join(' ');
    }
  }

  const zTicks = [-3, -2, -1, 0, 1, 2, 3];

  const handleMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = ((e.clientX - rect.left) / rect.width) * width;
    if (relX >= padLeft && relX <= width - padRight) {
      const val = minX + ((relX - padLeft) / plotW) * (maxX - minX);
      setHoverX(val);
    } else {
      setHoverX(null);
    }
  };

  return (
    <div className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-3">
      <div className="flex items-center justify-between mb-1.5 px-1">
        <span className="text-xs font-mono text-[var(--text-secondary)]">
          Campana de Gauss: μ = {mu.toFixed(2)}, σ = {sigma.toFixed(4)}
        </span>
        {hoverX !== null && (
          <span className="text-xs font-mono text-[var(--accent-sky)]">
            x = {hoverX.toFixed(2)} · Z = {((hoverX - mu) / sigma).toFixed(2)} · f(x) ={' '}
            {dist.pdf(hoverX).toFixed(4)}
          </span>
        )}
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto select-none"
        role="img"
        aria-label="Gráfico interactivo de distribución Normal"
        onMouseMove={handleMouseMove}
        onMouseLeave={() => setHoverX(null)}
      >
        {/* Eje base */}
        <line
          x1={padLeft}
          y1={padTop + plotH}
          x2={width - padRight}
          y2={padTop + plotH}
          stroke="rgba(255,255,255,0.2)"
          strokeWidth={1.2}
        />

        {/* Área sombreada */}
        {areaPath && (
          <path d={areaPath} fill="rgba(16, 185, 129, 0.28)" stroke="none" />
        )}

        {/* Línea central de la media */}
        <line
          x1={toSvgX(mu)}
          y1={padTop}
          x2={toSvgX(mu)}
          y2={padTop + plotH}
          stroke="rgba(255,255,255,0.18)"
          strokeDasharray="4 4"
          strokeWidth={1}
        />

        {/* Curva Normal */}
        <path
          d={curvePath}
          fill="none"
          stroke="#38BDF8"
          strokeWidth={2.2}
          strokeLinejoin="round"
        />

        {/* Ticks de X y Z */}
        {zTicks.map((z) => {
          const xVal = mu + z * sigma;
          const sx = toSvgX(xVal);
          return (
            <g key={z}>
              <line
                x1={sx}
                y1={padTop + plotH}
                x2={sx}
                y2={padTop + plotH + 4}
                stroke="rgba(255,255,255,0.3)"
              />
              <text
                x={sx}
                y={padTop + plotH + 16}
                textAnchor="middle"
                fill="#9CA3AF"
                fontSize={10}
                fontFamily="JetBrains Mono, monospace"
              >
                {Number.isInteger(xVal) ? xVal : xVal.toFixed(1)}
              </text>
              <text
                x={sx}
                y={padTop + plotH + 29}
                textAnchor="middle"
                fill="rgba(156,163,175,0.65)"
                fontSize={9}
                fontFamily="JetBrains Mono, monospace"
              >
                Z={z}
              </text>
            </g>
          );
        })}

        {/* Marcadores de puntos críticos / X */}
        {markers.map((m, idx) => {
          if (!Number.isFinite(m.x)) return null;
          const sx = toSvgX(m.x);
          const sy = toSvgY(dist.pdf(m.x));
          const color = m.color ?? '#F59E0B';
          return (
            <g key={`${m.label}-${idx}`}>
              <line
                x1={sx}
                y1={padTop + 6}
                x2={sx}
                y2={padTop + plotH}
                stroke={color}
                strokeWidth={1.6}
                strokeDasharray="3 3"
              />
              <circle cx={sx} cy={sy} r={3.5} fill={color} />
              <rect
                x={Math.min(width - padRight - 72, Math.max(padLeft, sx - 36))}
                y={4}
                width={72}
                height={18}
                rx={4}
                fill="#1B2129"
                stroke={color}
                strokeWidth={0.8}
              />
              <text
                x={Math.min(width - padRight - 36, Math.max(padLeft + 36, sx))}
                y={16}
                textAnchor="middle"
                fill={color}
                fontSize={10}
                fontFamily="JetBrains Mono, monospace"
                fontWeight="600"
              >
                {m.z !== undefined ? `Z=${m.z.toFixed(2)}` : m.label}
              </text>
            </g>
          );
        })}

        {/* Cursor interactivo */}
        {hoverX !== null && (
          <g pointerEvents="none">
            <line
              x1={toSvgX(hoverX)}
              y1={padTop}
              x2={toSvgX(hoverX)}
              y2={padTop + plotH}
              stroke="rgba(56, 189, 248, 0.45)"
              strokeWidth={1}
            />
            <circle
              cx={toSvgX(hoverX)}
              cy={toSvgY(dist.pdf(hoverX))}
              r={3.5}
              fill="#38BDF8"
            />
          </g>
        )}
      </svg>
    </div>
  );
}
