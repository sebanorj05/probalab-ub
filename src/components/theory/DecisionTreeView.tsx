import { useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  BookOpen,
  Bot,
  Calculator,
  CheckCircle2,
  ChevronRight,
  Compass,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import {
  DECISION_TREE_NODES,
  DECISION_TREE_ROOT_ID,
  type DecisionLeafNode,
  type DecisionQuestionNode,
} from '../../data/decisionTreeData';
import { THEORY_TOPICS } from '../../data/theoryData';
import { useCalculator } from '../../context/CalculatorContext';
import { useTutor } from '../../context/TutorContext';
import { MathFormula } from '../MathFormula';

export interface DecisionTreeViewProps {
  onNavigateToTheory?: (topicId: string) => void;
}

interface PathStep {
  nodeId: string;
  viaOptionLabel?: string;
}

const ACCENT_STYLES: Record<
  DecisionLeafNode['accent'],
  { badge: string; border: string; iconBg: string }
> = {
  amber: {
    badge: 'bg-[var(--accent-amber)]/15 text-[var(--accent-amber)] border-[var(--accent-amber)]/40',
    border: 'border-[var(--accent-amber)]/40',
    iconBg: 'bg-[var(--accent-amber)]/15 text-[var(--accent-amber)]',
  },
  emerald: {
    badge: 'bg-[var(--accent-emerald)]/15 text-[var(--accent-emerald)] border-[var(--accent-emerald)]/40',
    border: 'border-[var(--accent-emerald)]/40',
    iconBg: 'bg-[var(--accent-emerald)]/15 text-[var(--accent-emerald)]',
  },
  sky: {
    badge: 'bg-[var(--accent-sky)]/15 text-[var(--accent-sky)] border-[var(--accent-sky)]/40',
    border: 'border-[var(--accent-sky)]/40',
    iconBg: 'bg-[var(--accent-sky)]/15 text-[var(--accent-sky)]',
  },
  rose: {
    badge: 'bg-[var(--accent-rose)]/15 text-[var(--accent-rose)] border-[var(--accent-rose)]/40',
    border: 'border-[var(--accent-rose)]/40',
    iconBg: 'bg-[var(--accent-rose)]/15 text-[var(--accent-rose)]',
  },
};

export function DecisionTreeView({ onNavigateToTheory }: DecisionTreeViewProps) {
  const { openCalculatorWithPreset } = useCalculator();
  const [steps, setSteps] = useState<PathStep[]>([{ nodeId: DECISION_TREE_ROOT_ID }]);

  const currentStep = steps[steps.length - 1];
  const currentNode =
    DECISION_TREE_NODES[currentStep.nodeId] ?? DECISION_TREE_NODES[DECISION_TREE_ROOT_ID];

  const handleSelectOption = (nextNodeId: string, optionLabel: string) => {
    setSteps((prev) => [...prev, { nodeId: nextNodeId, viaOptionLabel: optionLabel }]);
  };

  const handleBack = () => {
    if (steps.length <= 1) return;
    setSteps((prev) => prev.slice(0, -1));
  };

  const handleReset = () => {
    setSteps([{ nodeId: DECISION_TREE_ROOT_ID }]);
  };

  const handleJumpToStep = (index: number) => {
    if (index < 0 || index >= steps.length - 1) return;
    setSteps((prev) => prev.slice(0, index + 1));
  };

  const clicksTaken = steps.length - 1;

  return (
    <div className="space-y-5">
      {/* Encabezado del Árbol */}
      <section className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-[var(--accent-amber)]">
              <Compass className="w-4 h-4" />
              <span>Selector de Modelo en 2 a 4 clics</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-bold font-display">
              ¿Qué modelo aplica a tu enunciado?
            </h2>
            <p className="text-sm text-[var(--text-secondary)] max-w-2xl">
              Respondé según las pistas del problema. Te llevamos directo al planteo exacto, la fórmula en hoja y la calculadora precargada.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleBack}
              disabled={steps.length <= 1}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-primary)] hover:border-[var(--accent-amber)]/60 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Volver</span>
            </button>
            <button
              type="button"
              onClick={handleReset}
              disabled={steps.length <= 1}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--accent-sky)]/60 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reiniciar</span>
            </button>
          </div>
        </div>

        {/* Breadcrumb del camino recorrido */}
        <nav
          aria-label="Camino del árbol de decisión"
          className="mt-4 pt-4 border-t border-[var(--border-subtle)] flex flex-wrap items-center gap-1.5 text-xs"
        >
          <span className="font-mono text-[var(--text-secondary)] mr-1">Camino:</span>
          {steps.map((step, idx) => {
            const isLast = idx === steps.length - 1;
            const label = idx === 0 ? 'Inicio' : step.viaOptionLabel ?? `Paso ${idx}`;
            return (
              <div key={`${step.nodeId}-${idx}`} className="flex items-center gap-1.5">
                {idx > 0 && <ChevronRight className="w-3.5 h-3.5 text-[var(--text-secondary)] shrink-0" />}
                {isLast ? (
                  <span className="px-2.5 py-1 rounded-md bg-[var(--accent-amber)]/15 border border-[var(--accent-amber)]/40 text-[var(--accent-amber)] font-medium max-w-xs truncate">
                    {label}
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleJumpToStep(idx)}
                    className="px-2.5 py-1 rounded-md bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--accent-sky)]/50 max-w-xs truncate cursor-pointer transition-colors"
                  >
                    {label}
                  </button>
                )}
              </div>
            );
          })}
          <span className="ml-auto font-mono text-[11px] text-[var(--text-secondary)]">
            {currentNode.kind === 'leaf'
              ? `Resuelto en ${clicksTaken} ${clicksTaken === 1 ? 'clic' : 'clics'}`
              : `Paso ${steps.length} · ${clicksTaken} ${clicksTaken === 1 ? 'clic' : 'clics'} dados`}
          </span>
        </nav>
      </section>

      {/* Nodo Actual: Pregunta o Hoja Resultado */}
      {currentNode.kind === 'question' ? (
        <QuestionCard node={currentNode} onSelect={handleSelectOption} />
      ) : (
        <LeafResultCard
          node={currentNode}
          onTestInCalculator={() => openCalculatorWithPreset(currentNode.calculatorPreset)}
          onNavigateToTheory={onNavigateToTheory}
          onReset={handleReset}
        />
      )}
    </div>
  );
}

function QuestionCard({
  node,
  onSelect,
}: {
  node: DecisionQuestionNode;
  onSelect: (nextNodeId: string, optionLabel: string) => void;
}) {
  return (
    <section className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-5 sm:p-6 space-y-4">
      <div className="space-y-1.5">
        <span className="inline-block px-2.5 py-0.5 rounded-md bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[11px] font-mono text-[var(--accent-sky)]">
          {node.stepTag}
        </span>
        <h3 className="text-lg sm:text-xl font-bold font-display text-[var(--text-primary)]">
          {node.prompt}
        </h3>
        <p className="text-sm text-[var(--text-secondary)]">{node.helperText}</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
        {node.options.map((opt) => (
          <button
            key={opt.id}
            type="button"
            onClick={() => onSelect(opt.nextNodeId, opt.label)}
            className="group text-left p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] hover:border-[var(--accent-amber)] hover:bg-[var(--bg-elevated)]/80 transition-all cursor-pointer flex flex-col justify-between gap-2"
          >
            <div className="flex items-start justify-between gap-3">
              <span className="font-semibold text-sm sm:text-base text-[var(--text-primary)] group-hover:text-[var(--accent-amber)] transition-colors">
                {opt.label}
              </span>
              <ChevronRight className="w-4 h-4 text-[var(--text-secondary)] group-hover:text-[var(--accent-amber)] group-hover:translate-x-0.5 transition-all shrink-0 mt-0.5" />
            </div>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">{opt.hint}</p>
          </button>
        ))}
      </div>
    </section>
  );
}

function LeafResultCard({
  node,
  onTestInCalculator,
  onNavigateToTheory,
  onReset,
}: {
  node: DecisionLeafNode;
  onTestInCalculator: () => void;
  onNavigateToTheory?: (topicId: string) => void;
  onReset: () => void;
}) {
  const { openTutor } = useTutor();
  const styles = ACCENT_STYLES[node.accent];
  const areaId = THEORY_TOPICS.find((t) => t.id === node.theoryTopicId)?.blockId;

  const handleExplainModel = () => {
    openTutor({
      title: node.title,
      areaId,
      prompt: node.examExample.statement,
      summary: `${node.subtitle}. Pistas: ${node.textClues.join(' ')} Ejemplo UB (${node.examExample.title}): ${node.examExample.mapping}`,
      formulaTex: node.formulaTex,
      oralSteps: node.textClues,
      pitfall: node.trapWarning,
      mode: 'explain',
    });
  };

  return (
    <section
      className={`rounded-xl bg-[var(--bg-surface)] border ${styles.border} p-5 sm:p-6 space-y-5`}
    >
      {/* Cabecera del resultado */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1.5">
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-xs font-mono ${styles.badge}`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Modelo identificado</span>
          </span>
          <h3 className="text-xl sm:text-2xl font-bold font-display">{node.title}</h3>
          <p className="text-sm text-[var(--text-secondary)]">{node.subtitle}</p>
        </div>

        {/* Botones de acción principales */}
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onTestInCalculator}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold bg-[var(--accent-amber)] text-[#0B0D0F] hover:brightness-110 transition-all cursor-pointer shadow-xs"
          >
            <Calculator className="w-4 h-4" />
            <span>{node.calculatorButtonLabel}</span>
          </button>

          <button
            type="button"
            onClick={handleExplainModel}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--accent-emerald)] hover:border-[var(--accent-emerald)] transition-colors cursor-pointer"
          >
            <Bot className="w-4 h-4" />
            <span>Explicame por qué este modelo</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigateToTheory?.(node.theoryTopicId)}
            disabled={!onNavigateToTheory}
            title={
              onNavigateToTheory
                ? 'Abrir este tema en la pestaña Teoría & Machete'
                : 'Navegación a Teoría disponible desde el shell principal'
            }
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-primary)] hover:border-[var(--accent-sky)] hover:text-[var(--accent-sky)] disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            <BookOpen className="w-4 h-4" />
            <span>Ver en Teoría</span>
          </button>
        </div>
      </div>

      {/* Fórmula KaTeX */}
      <div className="p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
        <p className="text-[11px] font-mono uppercase tracking-wider text-[var(--text-secondary)] mb-2">
          Fórmula de hoja de examen
        </p>
        <MathFormula block tex={node.formulaTex} />
      </div>

      {/* Pistas textuales + Ejemplo concreto de examen UB */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] space-y-2.5">
          <h4 className="text-sm font-semibold font-display flex items-center gap-2 text-[var(--accent-emerald)]">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>Pistas textuales clave del enunciado</span>
          </h4>
          <ul className="space-y-2 text-xs sm:text-sm text-[var(--text-secondary)]">
            {node.textClues.map((clue, i) => (
              <li key={i} className="flex items-start gap-2">
                <span className="font-mono text-[var(--accent-emerald)] mt-0.5">•</span>
                <span>{clue}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] space-y-2.5">
          <h4 className="text-sm font-semibold font-display text-[var(--accent-sky)]">
            {node.examExample.title}
          </h4>
          <p className="text-xs sm:text-sm text-[var(--text-primary)] leading-relaxed">
            {node.examExample.statement}
          </p>
          <div className="pt-2 border-t border-[var(--border-subtle)] text-xs font-mono text-[var(--text-secondary)] leading-relaxed">
            <span className="text-[var(--accent-amber)] font-semibold">Planteo: </span>
            {node.examExample.mapping}
          </div>
        </div>
      </div>

      {/* Alerta de trampa si existe */}
      {node.trapWarning && (
        <div className="flex items-start gap-3 p-3.5 rounded-xl bg-[var(--accent-rose)]/10 border border-[var(--accent-rose)]/35 text-xs sm:text-sm text-[var(--text-primary)]">
          <AlertTriangle className="w-4 h-4 text-[var(--accent-rose)] shrink-0 mt-0.5" />
          <div>
            <span className="font-semibold text-[var(--accent-rose)]">Ojo con la trampa: </span>
            <span className="text-[var(--text-secondary)]">{node.trapWarning}</span>
          </div>
        </div>
      )}

      {/* Pie con opción de probar otro camino */}
      <div className="pt-2 border-t border-[var(--border-subtle)] flex items-center justify-between flex-wrap gap-2 text-xs text-[var(--text-secondary)]">
        <span>¿Tu enunciado tiene otra vuelta? Podés volver un paso o reiniciar el árbol.</span>
        <button
          type="button"
          onClick={onReset}
          className="inline-flex items-center gap-1.5 text-[var(--accent-sky)] hover:underline cursor-pointer font-mono"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Clasificar otro enunciado</span>
        </button>
      </div>
    </section>
  );
}
