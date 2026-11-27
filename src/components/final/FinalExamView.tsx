import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Calculator,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Compass,
  Eye,
  EyeOff,
  GraduationCap,
  HelpCircle,
  Mic,
  Smartphone,
  Sparkles,
  Table2,
} from 'lucide-react';
import {
  FINAL_EXAM_EXERCISES,
  FINAL_EXAM_METADATA,
  type FinalExamExercise,
} from '../../data/finalExamData';
import { useCalculator } from '../../context/CalculatorContext';
import { useTutor } from '../../context/TutorContext';
import { MathFormula } from '../MathFormula';

export const FINAL_EXAM_STORAGE_KEY = 'probalab_ub_final_0107_v1';

type FinalStudyMode = 'study' | 'practice';

interface IsolatedFinalProgress {
  masteredIds: string[];
}

export function loadIsolatedFinalMasteredIds(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(FINAL_EXAM_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as Partial<IsolatedFinalProgress>;
    if (!parsed || !Array.isArray(parsed.masteredIds)) return [];
    const validIds = new Set(FINAL_EXAM_EXERCISES.map((ex) => ex.id));
    return parsed.masteredIds.filter(
      (id): id is string => typeof id === 'string' && validIds.has(id)
    );
  } catch {
    return [];
  }
}

function saveIsolatedFinalMasteredIds(ids: string[]): void {
  if (typeof window === 'undefined') return;
  try {
    const payload: IsolatedFinalProgress = { masteredIds: ids };
    window.localStorage.setItem(FINAL_EXAM_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignorar si localStorage no está disponible
  }
}

const DIFFICULTY_STYLES: Record<FinalExamExercise['difficulty'], string> = {
  Baja: 'bg-[var(--accent-emerald)]/15 text-[var(--accent-emerald)] border-[var(--accent-emerald)]/35',
  Media: 'bg-[var(--accent-amber)]/15 text-[var(--accent-amber)] border-[var(--accent-amber)]/35',
  Alta: 'bg-[var(--accent-rose)]/15 text-[var(--accent-rose)] border-[var(--accent-rose)]/35',
};

const ACCENT_BADGE_STYLES: Record<FinalExamExercise['accent'], string> = {
  sky: 'bg-[var(--accent-sky)]/15 text-[var(--accent-sky)] border-[var(--accent-sky)]/40',
  amber: 'bg-[var(--accent-amber)]/15 text-[var(--accent-amber)] border-[var(--accent-amber)]/40',
  emerald:
    'bg-[var(--accent-emerald)]/15 text-[var(--accent-emerald)] border-[var(--accent-emerald)]/40',
  rose: 'bg-[var(--accent-rose)]/15 text-[var(--accent-rose)] border-[var(--accent-rose)]/40',
};

export interface FinalExamViewProps {
  onMasteredCountChange?: (count: number) => void;
}

export function FinalExamView({ onMasteredCountChange }: FinalExamViewProps) {
  const { openCalculatorWithPreset } = useCalculator();
  const { openTutor } = useTutor();

  const [selectedIdx, setSelectedIdx] = useState<number>(0);
  const [mode, setMode] = useState<FinalStudyMode>('study');
  const [masteredIds, setMasteredIds] = useState<string[]>(loadIsolatedFinalMasteredIds);
  const [revealedPracticeIds, setRevealedPracticeIds] = useState<Record<string, boolean>>({});
  const [collapsedSteps, setCollapsedSteps] = useState<Record<string, boolean>>({});

  useEffect(() => {
    saveIsolatedFinalMasteredIds(masteredIds);
    onMasteredCountChange?.(masteredIds.length);
  }, [masteredIds, onMasteredCountChange]);

  const totalExercises = FINAL_EXAM_EXERCISES.length;
  const safeIdx = Math.min(Math.max(0, selectedIdx), totalExercises - 1);
  const exercise = FINAL_EXAM_EXERCISES[safeIdx];

  const isMastered = masteredIds.includes(exercise.id);
  const isRevealed = mode === 'study' || Boolean(revealedPracticeIds[exercise.id]);
  const masteredCount = masteredIds.length;
  const masteredPct = Math.round((masteredCount / totalExercises) * 100);

  const toggleMastered = (id: string) => {
    setMasteredIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleStepCollapse = (stepId: string) => {
    setCollapsedSteps((prev) => ({ ...prev, [stepId]: !prev[stepId] }));
  };

  const setAllStepsForCurrent = (collapse: boolean) => {
    setCollapsedSteps((prev) => {
      const next = { ...prev };
      for (const st of exercise.stepByStep) {
        next[st.id] = collapse;
      }
      return next;
    });
  };

  const handleSwitchMode = (nextMode: FinalStudyMode) => {
    setMode(nextMode);
    if (nextMode === 'practice') {
      setRevealedPracticeIds({});
    }
  };

  const handleSelectExercise = (idx: number) => {
    setSelectedIdx(idx);
  };

  const handlePracticeOralWithAi = (autoStartVoice: boolean) => {
    openTutor({
      title: `Final 01/07 · Ej. ${exercise.number}: ${exercise.topicBadge}`,
      prompt: `${exercise.statement}\n${exercise.subQuestions.join('\n')}`,
      summary: exercise.howToRecognize.clues.join(' '),
      formulaTex: exercise.stepByStep[0]?.formulaTex,
      oralPitch: exercise.oralPitch,
      oralSteps: exercise.stepByStep.map((s) => `${s.partLabel} ${s.title}: ${s.resultHighlight}`),
      pitfall: exercise.examTraps[0],
      mode: 'evaluate_oral',
      autoStartVoice,
    });
  };

  const allCurrentCollapsed = exercise.stepByStep.every((s) => Boolean(collapsedSteps[s.id]));

  return (
    <div className="space-y-5">
      {/* Cabecera general + Toggle Modo Estudio / Práctica + Chips scrolleables */}
      <section className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-4 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2 min-w-0">
            <div className="inline-flex flex-wrap items-center gap-2 text-xs font-mono uppercase tracking-wider text-[var(--accent-amber)]">
              <GraduationCap className="w-4 h-4 shrink-0" />
              <span>
                {FINAL_EXAM_METADATA.institution} · Fecha {FINAL_EXAM_METADATA.dateLabel}
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-bold font-display text-[var(--text-primary)]">
              {FINAL_EXAM_METADATA.title}
            </h2>
            <p className="text-xs sm:text-sm text-[var(--text-secondary)] max-w-2xl leading-relaxed">
              {FINAL_EXAM_METADATA.subtitle}
            </p>

            {/* Toggle Modo Estudio vs Modo Práctica / Oral */}
            <div className="pt-1 flex flex-wrap items-center gap-2">
              <div
                role="group"
                aria-label="Modo de visualización del examen final"
                className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)]"
              >
                <button
                  type="button"
                  onClick={() => handleSwitchMode('study')}
                  aria-pressed={mode === 'study'}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                    mode === 'study'
                      ? 'bg-[var(--accent-amber)] text-[#0B0D0F] font-semibold'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>Modo Estudio</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleSwitchMode('practice')}
                  aria-pressed={mode === 'practice'}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                    mode === 'practice'
                      ? 'bg-[var(--accent-emerald)] text-[#0B0D0F] font-semibold'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <EyeOff className="w-3.5 h-3.5" />
                  <span>Modo Práctica / Oral</span>
                </button>
              </div>
            </div>
          </div>

          {/* Tarjeta de avance aislado del Final (0/6) */}
          <div className="w-full sm:w-auto sm:min-w-[230px] p-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] space-y-2">
            <div className="flex items-center justify-between text-xs font-mono">
              <span className="text-[var(--text-secondary)]">Ejercicios dominados</span>
              <strong className="text-[var(--accent-emerald)] tabular-nums">
                {masteredCount}/{totalExercises} ({masteredPct}%)
              </strong>
            </div>
            <div
              role="progressbar"
              aria-valuenow={masteredPct}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Ejercicios del final dominados"
              className="h-2 rounded-full bg-[var(--bg-canvas)] overflow-hidden border border-[var(--border-subtle)]"
            >
              <div
                className="h-full bg-[var(--accent-emerald)] transition-all duration-300"
                style={{ width: `${masteredPct}%` }}
              />
            </div>
            <p className="text-[11px] text-[var(--text-secondary)] flex items-center gap-1.5">
              <Sparkles className="w-3 h-3 text-[var(--accent-amber)] shrink-0" />
              <span>Progreso guardado en este dispositivo.</span>
            </p>
          </div>
        </div>

        {mode === 'practice' && (
          <div className="p-3 rounded-xl bg-[var(--accent-emerald)]/10 border border-[var(--accent-emerald)]/35 flex items-start gap-2.5 text-xs text-[var(--text-primary)]">
            <Mic className="w-4 h-4 text-[var(--accent-emerald)] shrink-0 mt-0.5" />
            <span>
              <strong>Modo Práctica activo:</strong> ocultamos el nombre del modelo y la resolución para que entrenes como en el final real. Leé el enunciado, pensá qué distribución usarías y recién después tocá{' '}
              <strong className="text-[var(--accent-emerald)]">
                «Revelar modelo y paso a paso»
              </strong>
              .
            </span>
          </div>
        )}

        {/* Barra de chips scrolleables mobile-friendly para los 6 ejercicios */}
        <div className="pt-3 border-t border-[var(--border-subtle)]">
          <div
            role="tablist"
            aria-label="Selector rápido de ejercicios del final"
            className="flex items-center gap-2 overflow-x-auto pb-1 -mx-1 px-1"
          >
            {FINAL_EXAM_EXERCISES.map((item, idx) => {
              const active = idx === safeIdx;
              const itemMastered = masteredIds.includes(item.id);
              const showTopicInChip =
                mode === 'study' || Boolean(revealedPracticeIds[item.id]);
              const chipText = showTopicInChip
                ? item.shortChipLabel
                : `Ejercicio ${item.number}`;

              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => handleSelectExercise(idx)}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium border whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    active
                      ? 'bg-[var(--accent-amber)] text-[#0B0D0F] border-[var(--accent-amber)] font-semibold shadow-xs'
                      : itemMastered
                        ? 'bg-[var(--accent-emerald)]/10 text-[var(--accent-emerald)] border-[var(--accent-emerald)]/40 hover:bg-[var(--accent-emerald)]/20'
                        : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {itemMastered && (
                    <CheckCircle2
                      className={`w-3.5 h-3.5 shrink-0 ${
                        active ? 'text-[#0B0D0F]' : 'text-[var(--accent-emerald)]'
                      }`}
                    />
                  )}
                  <span>{chipText}</span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Tarjeta principal del ejercicio seleccionado */}
      <article className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-4 sm:p-6 space-y-5">
        {/* Barra superior de metadatos y navegación Anterior / Siguiente */}
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-2.5 py-1 rounded-md text-xs font-mono font-bold bg-[var(--bg-elevated)] text-[var(--text-primary)] border border-[var(--border-subtle)]">
              Ejercicio {exercise.number} de {totalExercises}
            </span>

            {isRevealed ? (
              <span
                className={`px-2.5 py-1 rounded-md text-xs font-mono border ${
                  ACCENT_BADGE_STYLES[exercise.accent]
                }`}
              >
                {exercise.topicBadge}
              </span>
            ) : (
              <span className="px-2.5 py-1 rounded-md text-xs font-mono border border-dashed border-[var(--border-subtle)] text-[var(--text-secondary)]">
                Modelo oculto (Modo Práctica)
              </span>
            )}

            <span
              className={`px-2.5 py-1 rounded-md text-xs font-mono border ${
                DIFFICULTY_STYLES[exercise.difficulty]
              }`}
            >
              Dificultad: {exercise.difficulty}
            </span>

            {isMastered && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-mono bg-[var(--accent-emerald)]/15 text-[var(--accent-emerald)] border border-[var(--accent-emerald)]/40">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Dominado</span>
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() =>
                handleSelectExercise(safeIdx > 0 ? safeIdx - 1 : totalExercises - 1)
              }
              aria-label="Ejercicio anterior"
              className="p-2 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() =>
                handleSelectExercise(safeIdx + 1 < totalExercises ? safeIdx + 1 : 0)
              }
              aria-label="Siguiente ejercicio"
              className="p-2 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* 1. Enunciado del Final */}
        <section className="p-4 sm:p-5 rounded-xl bg-[var(--bg-elevated)]/80 border border-[var(--border-subtle)] space-y-3">
          <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-[var(--accent-amber)]">
            <HelpCircle className="w-3.5 h-3.5 shrink-0" />
            <span>1. Enunciado oficial reconstruido</span>
          </div>

          {isRevealed && (
            <h3 className="text-base sm:text-lg font-bold font-display text-[var(--text-primary)]">
              {exercise.title}
            </h3>
          )}

          <p className="text-sm sm:text-base text-[var(--text-primary)] leading-relaxed">
            {exercise.statement}
          </p>

          <ul className="space-y-2 pt-1 border-t border-[var(--border-subtle)]">
            {exercise.subQuestions.map((q, i) => (
              <li
                key={i}
                className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed flex items-start gap-2"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent-amber)] shrink-0 mt-2" />
                <span className="text-[var(--text-primary)]/90">{q}</span>
              </li>
            ))}
          </ul>
        </section>

        {/* Compuerta en Modo Práctica antes de revelar */}
        {!isRevealed ? (
          <div className="p-5 sm:p-6 rounded-xl bg-[var(--bg-canvas)] border border-dashed border-[var(--accent-emerald)]/45 text-center space-y-4">
            <div className="space-y-1 max-w-xl mx-auto">
              <p className="text-sm font-semibold text-[var(--text-primary)]">
                ¿Qué distribución o herramienta aplicarías acá y cuál es el primer paso en la hoja?
              </p>
              <p className="text-xs text-[var(--text-secondary)]">
                Identificá la variable aleatoria, sus unidades y las palabras trampa antes de destapar la resolución completa.
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={() =>
                  setRevealedPracticeIds((prev) => ({ ...prev, [exercise.id]: true }))
                }
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[var(--accent-emerald)] text-[#0B0D0F] font-semibold text-xs sm:text-sm hover:brightness-110 transition cursor-pointer"
              >
                <Eye className="w-4 h-4" />
                <span>Revelar modelo y paso a paso</span>
              </button>

              <button
                type="button"
                onClick={() => handlePracticeOralWithAi(true)}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] hover:border-[var(--accent-amber)]/50 text-xs sm:text-sm font-medium text-[var(--accent-amber)] transition cursor-pointer"
              >
                <Mic className="w-4 h-4" />
                <span>Dictar mi planteo con micrófono (Tutor IA)</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-5">
            {mode === 'practice' && (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() =>
                    setRevealedPracticeIds((prev) => ({
                      ...prev,
                      [exercise.id]: false,
                    }))
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  <EyeOff className="w-3.5 h-3.5" />
                  <span>Volver a ocultar resolución</span>
                </button>
              </div>
            )}

            {/* 2. Cómo reconocer este tema en el final */}
            <section className="p-4 sm:p-5 rounded-xl bg-[var(--accent-sky)]/8 border border-[var(--accent-sky)]/30 space-y-3">
              <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-[var(--accent-sky)]">
                <Compass className="w-4 h-4 shrink-0" />
                <span>2. Cómo reconocer este tema en el final</span>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-mono text-[var(--text-secondary)] mr-1">
                  Palabras gatillo:
                </span>
                {exercise.howToRecognize.keywords.map((kw) => (
                  <span
                    key={kw}
                    className="px-2.5 py-0.5 rounded-md text-xs font-mono bg-[var(--bg-surface)] text-[var(--accent-sky)] border border-[var(--accent-sky)]/30"
                  >
                    “{kw}”
                  </span>
                ))}
              </div>

              <ul className="space-y-1.5 text-xs sm:text-sm text-[var(--text-primary)]">
                {exercise.howToRecognize.clues.map((clue, idx) => (
                  <li key={idx} className="flex items-start gap-2 leading-relaxed">
                    <span className="font-mono font-bold text-[var(--accent-sky)] shrink-0">
                      •
                    </span>
                    <span>{clue}</span>
                  </li>
                ))}
              </ul>

              <div className="p-3 rounded-lg bg-[var(--bg-canvas)]/80 border border-[var(--border-subtle)] text-xs text-[var(--text-secondary)] leading-relaxed">
                <strong className="text-[var(--text-primary)]">
                  Por qué se descartan los demás modelos:{' '}
                </strong>
                {exercise.howToRecognize.whyNotOthers}
              </div>
            </section>

            {/* Tabla de frecuencias responsiva exclusiva del Ejercicio 1 */}
            {exercise.frequencyTable && (
              <section className="p-4 sm:p-5 rounded-xl bg-[var(--bg-elevated)]/60 border border-[var(--border-subtle)] space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-[var(--accent-amber)]">
                    <Table2 className="w-4 h-4 shrink-0" />
                    <span>Tabla de Frecuencias de Sturges (7 intervalos)</span>
                  </div>
                  <span className="text-[11px] font-mono text-[var(--text-secondary)] sm:hidden">
                    Deslizá horizontalmente →
                  </span>
                </div>

                <p className="text-xs text-[var(--text-secondary)]">
                  {exercise.frequencyTable.caption}
                </p>

                <div className="overflow-x-auto rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]">
                  <table className="w-full min-w-[520px] text-xs font-mono tabular-nums border-collapse">
                    <thead>
                      <tr className="border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]">
                        <th className="py-2.5 px-3 text-left font-semibold">#</th>
                        <th className="py-2.5 px-3 text-left font-semibold">
                          Intervalo real
                        </th>
                        <th className="py-2.5 px-3 text-right font-semibold">xᵢ</th>
                        <th className="py-2.5 px-3 text-right font-semibold">fᵢ</th>
                        <th className="py-2.5 px-3 text-right font-semibold">Fᵢ</th>
                        <th className="py-2.5 px-3 text-right font-semibold">xᵢ · fᵢ</th>
                        <th className="py-2.5 px-3 text-right font-semibold">
                          xᵢ² · fᵢ
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border-subtle)]">
                      {exercise.frequencyTable.rows.map((row, idx) => {
                        const isModalAndMedianRow = idx === 3;
                        return (
                          <tr
                            key={row.interval}
                            className={
                              isModalAndMedianRow
                                ? 'bg-[var(--accent-amber)]/8 text-[var(--text-primary)]'
                                : 'text-[var(--text-primary)]/90'
                            }
                          >
                            <td className="py-2 px-3 text-[var(--text-secondary)]">
                              {idx + 1}°
                            </td>
                            <td className="py-2 px-3 whitespace-nowrap font-semibold">
                              {row.interval}
                            </td>
                            <td className="py-2 px-3 text-right">{row.xi}</td>
                            <td className="py-2 px-3 text-right font-semibold text-[var(--accent-amber)]">
                              {row.fi}
                            </td>
                            <td className="py-2 px-3 text-right text-[var(--accent-sky)]">
                              {row.Fi}
                            </td>
                            <td className="py-2 px-3 text-right">
                              {row.xiFi.toLocaleString('es-AR')}
                            </td>
                            <td className="py-2 px-3 text-right">
                              {row.xi2Fi.toLocaleString('es-AR')}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                    <tfoot>
                      <tr className="border-t-2 border-[var(--border-subtle)] bg-[var(--bg-elevated)] font-bold text-[var(--text-primary)]">
                        <td colSpan={3} className="py-2.5 px-3 text-left">
                          Totales de control
                        </td>
                        <td className="py-2.5 px-3 text-right text-[var(--accent-emerald)]">
                          n = {exercise.frequencyTable.totals.n}
                        </td>
                        <td className="py-2.5 px-3 text-right text-[var(--text-secondary)]">
                          —
                        </td>
                        <td className="py-2.5 px-3 text-right text-[var(--accent-emerald)]">
                          {exercise.frequencyTable.totals.sumXiFi.toLocaleString('es-AR')}
                        </td>
                        <td className="py-2.5 px-3 text-right text-[var(--accent-emerald)]">
                          {exercise.frequencyTable.totals.sumXi2Fi.toLocaleString('es-AR')}
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </section>
            )}

            {/* 3. Resolución paso a paso (Acordeón por inciso) */}
            <section className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-mono uppercase tracking-wider text-[var(--accent-emerald)]">
                  3. Resolución paso a paso en hoja de examen
                </div>
                <button
                  type="button"
                  onClick={() => setAllStepsForCurrent(!allCurrentCollapsed)}
                  className="text-xs font-mono text-[var(--text-secondary)] hover:text-[var(--text-primary)] underline cursor-pointer"
                >
                  {allCurrentCollapsed ? 'Expandir todos los incisos' : 'Contraer incisos'}
                </button>
              </div>

              <div className="space-y-2.5">
                {exercise.stepByStep.map((step) => {
                  const isCollapsed = Boolean(collapsedSteps[step.id]);
                  return (
                    <div
                      key={step.id}
                      className="rounded-xl bg-[var(--bg-elevated)]/65 border border-[var(--border-subtle)] overflow-hidden"
                    >
                      <button
                        type="button"
                        onClick={() => toggleStepCollapse(step.id)}
                        aria-expanded={!isCollapsed}
                        className="w-full px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-white/[0.02] transition-colors cursor-pointer"
                      >
                        <div className="flex flex-wrap items-center gap-2 min-w-0">
                          <span className="px-2 py-0.5 rounded text-[11px] font-mono font-bold bg-[var(--accent-amber)]/15 text-[var(--accent-amber)] border border-[var(--accent-amber)]/35 shrink-0">
                            {step.partLabel}
                          </span>
                          <span className="text-sm font-semibold font-display text-[var(--text-primary)]">
                            {step.title}
                          </span>
                        </div>
                        {isCollapsed ? (
                          <ChevronDown className="w-4 h-4 text-[var(--text-secondary)] shrink-0" />
                        ) : (
                          <ChevronUp className="w-4 h-4 text-[var(--text-secondary)] shrink-0" />
                        )}
                      </button>

                      {!isCollapsed && (
                        <div className="px-4 pb-4 pt-1 border-t border-[var(--border-subtle)] space-y-3">
                          <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
                            {step.explanation}
                          </p>

                          {step.bullets && step.bullets.length > 0 && (
                            <ul className="space-y-1.5 text-xs sm:text-sm text-[var(--text-primary)]">
                              {step.bullets.map((b, idx) => (
                                <li
                                  key={idx}
                                  className="flex items-start gap-2 leading-relaxed"
                                >
                                  <span className="font-mono text-[var(--accent-sky)] shrink-0">
                                    →
                                  </span>
                                  <span>{b}</span>
                                </li>
                              ))}
                            </ul>
                          )}

                          {step.formulaTex && (
                            <div className="p-3 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-subtle)] max-w-full overflow-x-auto">
                              <MathFormula block tex={step.formulaTex} />
                            </div>
                          )}

                          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[var(--accent-emerald)]/12 border border-[var(--accent-emerald)]/35 text-xs font-mono text-[var(--accent-emerald)]">
                            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                            <span>{step.resultHighlight}</span>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>

            {/* 4. Cómo cargarlo en la App + Botón Abrir en Calculadora Proba */}
            <section className="p-4 sm:p-5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] space-y-3.5">
              <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-[var(--accent-amber)]">
                <Smartphone className="w-4 h-4 shrink-0" />
                <span>4. Cómo cargarlo y verificarlo en ProbaLab UB</span>
              </div>

              <ol className="space-y-1.5 text-xs sm:text-sm text-[var(--text-primary)]">
                {exercise.appInstructions.map((inst, idx) => (
                  <li key={idx} className="flex items-start gap-2 leading-relaxed">
                    <span className="font-mono font-bold text-[var(--accent-amber)] shrink-0">
                      {idx + 1}.
                    </span>
                    <span>{inst}</span>
                  </li>
                ))}
              </ol>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                {exercise.calculatorPreset && (
                  <button
                    type="button"
                    onClick={() => openCalculatorWithPreset(exercise.calculatorPreset!)}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[var(--accent-amber)] text-[#0B0D0F] font-semibold text-xs sm:text-sm hover:brightness-110 transition cursor-pointer"
                  >
                    <Calculator className="w-4 h-4 shrink-0" />
                    <span>Abrir en Calculadora Proba</span>
                  </button>
                )}

                {exercise.extraCalculatorPresets?.map((named) => (
                  <button
                    key={named.label}
                    type="button"
                    onClick={() => openCalculatorWithPreset(named.preset)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:border-[var(--accent-amber)]/50 text-xs font-medium text-[var(--text-primary)] transition cursor-pointer"
                  >
                    <Calculator className="w-3.5 h-3.5 text-[var(--accent-amber)] shrink-0" />
                    <span>{named.label}</span>
                  </button>
                ))}
              </div>
            </section>

            {/* 5. Trampas del Final + Guion para el Examen Oral */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Trampas mortales de este ejercicio */}
              <section className="p-4 rounded-xl bg-[var(--accent-rose)]/8 border border-[var(--accent-rose)]/35 space-y-2.5">
                <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-[var(--accent-rose)]">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>5a. Trampas típicas en este punto del final</span>
                </div>
                <ul className="space-y-2 text-xs sm:text-sm text-[var(--text-primary)]">
                  {exercise.examTraps.map((trap, idx) => (
                    <li key={idx} className="flex items-start gap-2 leading-relaxed">
                      <span className="font-mono font-bold text-[var(--accent-rose)] shrink-0">
                        ✕
                      </span>
                      <span>{trap}</span>
                    </li>
                  ))}
                </ul>
              </section>

              {/* Guion para defender en el oral */}
              <section className="p-4 rounded-xl bg-[var(--accent-emerald)]/8 border border-[var(--accent-emerald)]/35 flex flex-col justify-between gap-3">
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-[var(--accent-emerald)]">
                    <Mic className="w-4 h-4 shrink-0" />
                    <span>5b. Guion breve para defenderlo en el oral</span>
                  </div>
                  <p className="text-xs sm:text-sm text-[var(--text-primary)] leading-relaxed italic">
                    “{exercise.oralPitch}”
                  </p>
                </div>

                <div>
                  <button
                    type="button"
                    onClick={() => handlePracticeOralWithAi(true)}
                    className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[var(--accent-emerald)]/15 border border-[var(--accent-emerald)]/45 text-xs font-semibold text-[var(--accent-emerald)] hover:bg-[var(--accent-emerald)]/25 transition cursor-pointer"
                  >
                    <Mic className="w-3.5 h-3.5 shrink-0" />
                    <span>Practicar defensa con micrófono (IA)</span>
                  </button>
                </div>
              </section>
            </div>
          </div>
        )}

        {/* Pie del ejercicio: Marcar como dominado + Anterior / Siguiente */}
        <div className="pt-4 border-t border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => toggleMastered(exercise.id)}
            aria-pressed={isMastered}
            className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold border transition-colors cursor-pointer ${
              isMastered
                ? 'bg-[var(--accent-emerald)] text-[#0B0D0F] border-[var(--accent-emerald)]'
                : 'bg-[var(--bg-elevated)] text-[var(--text-primary)] border-[var(--border-subtle)] hover:border-[var(--accent-emerald)]/60'
            }`}
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>
              {isMastered
                ? 'Ejercicio dominado ✓ (tocar para desmarcar)'
                : 'Marcar ejercicio como dominado'}
            </span>
          </button>

          <div className="flex items-center gap-2 ml-auto">
            <button
              type="button"
              disabled={safeIdx === 0}
              onClick={() => handleSelectExercise(Math.max(0, safeIdx - 1))}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-40 disabled:pointer-events-none cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Anterior</span>
            </button>
            <button
              type="button"
              disabled={safeIdx === totalExercises - 1}
              onClick={() =>
                handleSelectExercise(Math.min(totalExercises - 1, safeIdx + 1))
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] hover:border-[var(--accent-amber)]/50 text-xs font-semibold text-[var(--text-primary)] disabled:opacity-40 disabled:pointer-events-none cursor-pointer"
            >
              <span>Siguiente</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </article>
    </div>
  );
}
