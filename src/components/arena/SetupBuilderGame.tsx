import { useState } from 'react';
import {
  Bot,
  CheckCircle2,
  Layers,
  RotateCcw,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { SETUP_BUILDER_EXERCISES } from '../../data/arenaData';
import { useProgress } from '../../store/progressStore';
import { useTutor } from '../../context/TutorContext';
import { mapSetupCategoryToArea } from '../../utils/masteryEngine';
import { MathFormula } from '../MathFormula';

export function SetupBuilderGame() {
  const { recordAnswer } = useProgress();
  const { openTutor } = useTutor();
  const [exerciseIdx, setExerciseIdx] = useState<number>(0);
  const [selections, setSelections] = useState<Record<string, string>>({});
  const [validated, setValidated] = useState<boolean>(false);

  const exercise = SETUP_BUILDER_EXERCISES[exerciseIdx];
  const filledCount = exercise.slots.filter(
    (slot) => selections[slot.id] !== undefined
  ).length;
  const allFilled = filledCount === exercise.slots.length;

  const correctSlotsCount = exercise.slots.filter(
    (slot) => selections[slot.id] === slot.correctOptionId
  ).length;
  const allCorrect = validated && correctSlotsCount === exercise.slots.length;

  const handleSelectExercise = (idx: number) => {
    setExerciseIdx(idx);
    setSelections({});
    setValidated(false);
  };

  const handlePickOption = (slotId: string, optionId: string) => {
    if (validated) return;
    setSelections((prev) => ({ ...prev, [slotId]: optionId }));
  };

  const handleValidate = () => {
    if (!allFilled || validated) return;
    setValidated(true);
    const perfect = exercise.slots.every(
      (slot) => selections[slot.id] === slot.correctOptionId
    );
    recordAnswer(perfect, perfect ? 25 : 0, mapSetupCategoryToArea(exercise));
  };

  const handleResetExercise = () => {
    setSelections({});
    setValidated(false);
  };

  return (
    <div className="space-y-4">
      {/* Selector de ejercicios */}
      <div className="flex flex-wrap gap-2">
        {SETUP_BUILDER_EXERCISES.map((item, idx) => {
          const active = idx === exerciseIdx;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelectExercise(idx)}
              className={`px-3 py-2 rounded-lg text-xs font-medium border transition cursor-pointer flex items-center gap-1.5 ${
                active
                  ? 'bg-[var(--accent-amber)]/15 border-[var(--accent-amber)] text-[var(--accent-amber)] font-semibold'
                  : 'bg-[var(--bg-elevated)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <span className="font-mono">#{idx + 1}</span>
              <span>{item.category}</span>
            </button>
          );
        })}
      </div>

      {/* Consigna */}
      <div className="p-5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-[var(--accent-sky)]" />
            <h3 className="text-base font-bold font-display">{exercise.title}</h3>
          </div>
          <span className="px-2.5 py-0.5 rounded-full text-xs font-mono bg-[var(--accent-sky)]/15 text-[var(--accent-sky)] border border-[var(--accent-sky)]/30">
            {exercise.category}
          </span>
        </div>
        <p className="text-sm leading-relaxed text-[var(--text-primary)]">
          {exercise.statement}
        </p>
      </div>

      {/* Piezas del planteo */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        {exercise.slots.map((slot) => {
          const picked = selections[slot.id];
          const slotOk = validated && picked === slot.correctOptionId;
          const slotBad = validated && picked !== slot.correctOptionId;

          return (
            <div
              key={slot.id}
              className={`p-4 rounded-xl border space-y-3 ${
                slotOk
                  ? 'bg-[var(--accent-emerald)]/10 border-[var(--accent-emerald)]/40'
                  : slotBad
                  ? 'bg-[var(--accent-rose)]/10 border-[var(--accent-rose)]/40'
                  : 'bg-[var(--bg-elevated)] border-[var(--border-subtle)]'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h4 className="text-sm font-semibold">{slot.stepTitle}</h4>
                  <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                    {slot.question}
                  </p>
                </div>
                {slotOk && (
                  <CheckCircle2 className="w-4 h-4 text-[var(--accent-emerald)] shrink-0" />
                )}
                {slotBad && (
                  <XCircle className="w-4 h-4 text-[var(--accent-rose)] shrink-0" />
                )}
              </div>

              <div className="space-y-2">
                {slot.options.map((opt) => {
                  const isSelected = picked === opt.id;
                  const isCorrectOpt = opt.id === slot.correctOptionId;

                  let optClass =
                    'bg-[var(--bg-surface)] border-[var(--border-subtle)] hover:border-[var(--accent-amber)]/60';
                  if (!validated && isSelected) {
                    optClass =
                      'bg-[var(--accent-amber)]/15 border-[var(--accent-amber)] text-[var(--accent-amber)]';
                  } else if (validated) {
                    if (isCorrectOpt) {
                      optClass =
                        'bg-[var(--accent-emerald)]/15 border-[var(--accent-emerald)]';
                    } else if (isSelected) {
                      optClass =
                        'bg-[var(--accent-rose)]/15 border-[var(--accent-rose)]';
                    } else {
                      optClass =
                        'bg-[var(--bg-surface)]/40 border-[var(--border-subtle)] opacity-60';
                    }
                  }

                  return (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={validated}
                      onClick={() => handlePickOption(slot.id, opt.id)}
                      className={`w-full text-left p-2.5 rounded-lg border text-xs transition space-y-1 ${
                        validated ? 'cursor-default' : 'cursor-pointer'
                      } ${optClass}`}
                    >
                      <div className="font-medium">{opt.label}</div>
                      {opt.tex && (
                        <div className="text-[var(--text-primary)] overflow-x-auto">
                          <MathFormula tex={opt.tex} />
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>

              {slotBad && (
                <p className="text-xs text-[var(--accent-rose)] font-medium">
                  Pista: {slot.hintIfWrong}
                </p>
              )}
            </div>
          );
        })}
      </div>

      {/* Acciones */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
        <span className="text-xs font-mono text-[var(--text-secondary)]">
          Piezas armadas: {filledCount}/{exercise.slots.length}
        </span>
        <div className="flex flex-wrap gap-2">
          {validated && (
            <button
              type="button"
              onClick={handleResetExercise}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs font-medium cursor-pointer hover:border-[var(--accent-sky)] transition"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reintentar planteo</span>
            </button>
          )}
          <button
            type="button"
            disabled={!allFilled || validated}
            onClick={handleValidate}
            className={`px-4 py-2 rounded-lg text-xs font-semibold transition ${
              allFilled && !validated
                ? 'bg-[var(--accent-amber)] text-[#0B0D0F] cursor-pointer hover:brightness-110'
                : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border border-[var(--border-subtle)] cursor-not-allowed opacity-60'
            }`}
          >
            Validar planteo completo
          </button>
        </div>
      </div>

      {/* Planteo maestro validado */}
      {validated && (
        <div
          className={`p-4 rounded-xl border space-y-3 ${
            allCorrect
              ? 'bg-[var(--accent-emerald)]/10 border-[var(--accent-emerald)]/40'
              : 'bg-[var(--accent-amber)]/10 border-[var(--accent-amber)]/40'
          }`}
        >
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center gap-2 text-sm font-bold">
              <Sparkles
                className={`w-4 h-4 ${
                  allCorrect
                    ? 'text-[var(--accent-emerald)]'
                    : 'text-[var(--accent-amber)]'
                }`}
              />
              <span>
                {allCorrect
                  ? '¡Planteo impecable! (+25 XP) Así queda listo para calcular:'
                  : `Acertaste ${correctSlotsCount}/${exercise.slots.length} piezas. Revisá el planteo completo:`}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  openTutor({
                    title: `Armá el Planteo · ${exercise.title}`,
                    areaId: mapSetupCategoryToArea(exercise),
                    prompt: exercise.statement,
                    summary: exercise.takeaway,
                    formulaTex: exercise.masterFormulaTex,
                    oralSteps: exercise.slots.map(
                      (s) => `${s.stepTitle}: ${s.hintIfWrong}`
                    ),
                    pitfall: exercise.takeaway,
                    mode: 'explain',
                  })
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--accent-sky)] text-xs font-medium cursor-pointer hover:border-[var(--accent-sky)] transition"
              >
                <Bot className="w-3.5 h-3.5" />
                <span>Explicámelo de otra forma</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  handleSelectExercise(
                    (exerciseIdx + 1) % SETUP_BUILDER_EXERCISES.length
                  )
                }
                className="px-3.5 py-1.5 rounded-lg bg-[var(--accent-amber)] text-[#0B0D0F] text-xs font-semibold cursor-pointer hover:brightness-110 transition"
              >
                Siguiente ejercicio →
              </button>
            </div>
          </div>

          <div className="p-3 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)]">
            <MathFormula block tex={exercise.masterFormulaTex} />
          </div>
          <p className="text-xs text-[var(--text-secondary)]">{exercise.takeaway}</p>
        </div>
      )}
    </div>
  );
}
