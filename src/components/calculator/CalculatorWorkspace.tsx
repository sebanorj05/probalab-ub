import { useState } from 'react';
import {
  Activity,
  BarChart3,
  Boxes,
  GitBranch,
  Percent,
  Sparkles,
  Table2,
} from 'lucide-react';
import { useCalculator } from '../../context/CalculatorContext';
import type { DistributionType } from '../../types/proba';
import { NormalPanel } from './NormalPanel';
import { DiscretePanel } from './DiscretePanel';
import { BayesPanel } from './BayesPanel';
import { DescriptiveVerifier } from './DescriptiveVerifier';

interface SubTool {
  id: DistributionType;
  label: string;
  icon: typeof Activity;
  match?: (tab: DistributionType) => boolean;
}

const SUB_TOOLS: SubTool[] = [
  { id: 'normal', label: 'Normal', icon: Activity },
  { id: 'binomial', label: 'Binomial', icon: BarChart3 },
  { id: 'poisson', label: 'Poisson', icon: Percent },
  {
    id: 'hypergeometric',
    label: 'Hipergeométrica',
    icon: Boxes,
    match: (tab) => tab === 'hypergeometric' || tab === 'hypergeometric_multi',
  },
  { id: 'bayes', label: 'Bayes / Contingencia', icon: GitBranch },
  { id: 'descriptive', label: 'Descriptiva & Box-Plot', icon: Table2 },
];

export interface CalculatorWorkspaceProps {
  compact?: boolean;
}

export function CalculatorWorkspace({ compact = false }: CalculatorWorkspaceProps) {
  const { activeCalcTab, setActiveCalcTab, preset, applyPreset } = useCalculator();
  const [chainNotice, setChainNotice] = useState<string | null>(null);

  const handleChainToBinomial = (prob: number, sourceLabel?: string) => {
    const clampedP = Math.min(1, Math.max(0, Number(prob.toFixed(6))));
    applyPreset({
      distribution: 'binomial',
      p: clampedP,
      n: 10,
      operator: '>=',
      x: 1,
      label: sourceLabel ? `Etapa 2 (desde ${sourceLabel})` : 'Etapa 2',
    });
    setChainNotice(
      `Etapa 2 lista: cargamos Binomial con p = ${clampedP.toFixed(4)} (${(clampedP * 100).toFixed(2)}%). Ajustá n y el evento que te pide el enunciado.`
    );
  };

  return (
    <div className="space-y-4">
      {/* Selector limpio de sub-herramientas */}
      <div
        role="tablist"
        aria-label="Sub-herramientas de Calculadora Proba"
        className={`flex flex-wrap gap-1.5 ${compact ? 'pb-1' : 'p-1.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)]'}`}
      >
        {SUB_TOOLS.map((tool) => {
          const Icon = tool.icon;
          const isActive = tool.match
            ? tool.match(activeCalcTab)
            : activeCalcTab === tool.id;
          return (
            <button
              key={tool.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => {
                setChainNotice(null);
                setActiveCalcTab(tool.id);
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                isActive
                  ? 'bg-[var(--accent-amber)] text-[#0B0D0F] font-semibold shadow-xs'
                  : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-[var(--border-subtle)]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tool.label}</span>
            </button>
          );
        })}
      </div>

      {/* Aviso de encadenamiento o preset activo */}
      {chainNotice && (
        <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-[var(--accent-amber)]/15 border border-[var(--accent-amber)]/40 text-xs text-[var(--accent-amber)]">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 shrink-0" />
            <span>{chainNotice}</span>
          </div>
          <button
            type="button"
            onClick={() => setChainNotice(null)}
            className="text-[11px] font-mono underline shrink-0 cursor-pointer"
          >
            Ocultar
          </button>
        </div>
      )}

      {!chainNotice && preset?.label && preset.distribution === activeCalcTab && (
        <div className="px-3 py-1.5 rounded-lg bg-[var(--accent-sky)]/10 border border-[var(--accent-sky)]/30 text-xs font-mono text-[var(--accent-sky)]">
          Preset cargado: {preset.label}
        </div>
      )}

      {/* Panel activo */}
      {activeCalcTab === 'normal' && (
        <NormalPanel preset={preset} onChainToBinomial={handleChainToBinomial} />
      )}

      {(activeCalcTab === 'binomial' ||
        activeCalcTab === 'poisson' ||
        activeCalcTab === 'hypergeometric' ||
        activeCalcTab === 'hypergeometric_multi') && (
        <DiscretePanel
          distribution={activeCalcTab}
          preset={preset}
          onSwitchDistribution={(nextDist) => setActiveCalcTab(nextDist)}
          onChainToBinomial={handleChainToBinomial}
        />
      )}

      {activeCalcTab === 'bayes' && (
        <BayesPanel preset={preset} onChainToBinomial={handleChainToBinomial} />
      )}

      {activeCalcTab === 'descriptive' && <DescriptiveVerifier preset={preset} />}
    </div>
  );
}
