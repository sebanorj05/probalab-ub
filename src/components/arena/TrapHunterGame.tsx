import { useState } from 'react';
import {
  AlertTriangle,
  Bot,
  CheckCircle2,
  ChevronRight,
  ShieldAlert,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import {
  MANDATORY_TRAPS,
  TRAP_HUNTER_CHALLENGES,
} from '../../data/arenaData';
import { useProgress } from '../../store/progressStore';
import { useTutor } from '../../context/TutorContext';
import { mapTrapToArea } from '../../utils/masteryEngine';
import { MathFormula } from '../MathFormula';

export function TrapHunterGame() {
  const { masteredTraps, markTrapMastered, recordAnswer } = useProgress();
  const { openTutor } = useTutor();
  const [challengeIndex, setChallengeIndex] = useState<number>(0);
  const [selectedStepByChallenge, setSelectedStepByChallenge] = useState<
    Record<string, number>
  >({});

  const challenge = TRAP_HUNTER_CHALLENGES[challengeIndex];
  const selectedStep = selectedStepByChallenge[challenge.id];
  const isAnswered = selectedStep !== undefined;
  const isCorrect = selectedStep === challenge.buggyStepIndex;

  const handleSelectStep = (stepIndex: number) => {
    if (isAnswered) return;
    setSelectedStepByChallenge((prev) => ({
      ...prev,
      [challenge.id]: stepIndex,
    }));

    const areaId = mapTrapToArea(challenge.trapId);
    if (stepIndex === challenge.buggyStepIndex) {
      markTrapMastered(challenge.trapId);
      recordAnswer(true, 20, areaId);
    } else {
      recordAnswer(false, 0, areaId);
    }
  };

  const handleNext = () => {
    setChallengeIndex((prev) => (prev + 1) % TRAP_HUNTER_CHALLENGES.length);
  };

  const masteredCount = MANDATORY_TRAPS.filter((t) =>
    masteredTraps.includes(t.id)
  ).length;

  return (
    <div className="space-y-4">
      {/* Tracker de las 7 trampas obligatorias */}
      <div className="p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-[var(--accent-amber)]" />
            <h3 className="text-sm font-semibold font-display">
              Las 7 trampas obligatorias de cátedra
            </h3>
          </div>
          <span className="text-xs font-mono text-[var(--accent-emerald)]">
            {masteredCount}/7 dominadas
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
          {MANDATORY_TRAPS.map((trap, i) => {
            const mastered = masteredTraps.includes(trap.id);
            return (
              <div
                key={trap.id}
                title={trap.ruleSummary}
                className={`p-2.5 rounded-lg border text-xs flex items-start gap-2 ${
                  mastered
                    ? 'bg-[var(--accent-emerald)]/10 border-[var(--accent-emerald)]/40 text-[var(--accent-emerald)]'
                    : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--text-secondary)]'
                }`}
              >
                {mastered ? (
                  <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" />
                ) : (
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-[var(--text-secondary)]" />
                )}
                <span className="leading-snug">
                  {i + 1}. {trap.shortName}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Selector de desafíos (11) */}
      <div className="flex flex-wrap items-center gap-1.5">
        {TRAP_HUNTER_CHALLENGES.map((item, idx) => {
          const itemChosen = selectedStepByChallenge[item.id];
          const itemSolvedCorrect = itemChosen === item.buggyStepIndex;
          const itemFailed =
            itemChosen !== undefined && itemChosen !== item.buggyStepIndex;
          const isCurrent = idx === challengeIndex;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setChallengeIndex(idx)}
              className={`px-3 py-1.5 rounded-lg text-xs font-mono border transition cursor-pointer ${
                isCurrent
                  ? 'border-[var(--accent-amber)] bg-[var(--accent-amber)]/15 text-[var(--accent-amber)] font-bold'
                  : itemSolvedCorrect
                  ? 'border-[var(--accent-emerald)]/40 bg-[var(--accent-emerald)]/10 text-[var(--accent-emerald)]'
                  : itemFailed
                  ? 'border-[var(--accent-rose)]/40 bg-[var(--accent-rose)]/10 text-[var(--accent-rose)]'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              #{idx + 1}
            </button>
          );
        })}
      </div>

      {/* Desafío actual */}
      <div className="p-5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] space-y-4">
        <div className="space-y-1">
          <p className="text-xs font-mono uppercase tracking-wider text-[var(--accent-amber)]">
            Desafío #{challengeIndex + 1} — Encontrá el error en la resolución del alumno
          </p>
          <p className="text-base font-medium leading-relaxed">{challenge.prompt}</p>
        </div>

        <div className="space-y-2.5">
          <p className="text-xs text-[var(--text-secondary)]">
            Hacé clic en el paso donde el alumno cometió la trampa:
          </p>
          {challenge.steps.map((step, idx) => {
            const isThisChosen = selectedStep === idx;
            const isThisBuggy = idx === challenge.buggyStepIndex;

            let stepStyle =
              'bg-[var(--bg-surface)] border-[var(--border-subtle)] hover:border-[var(--accent-amber)]/60';
            if (isAnswered) {
              if (isThisBuggy) {
                stepStyle =
                  'bg-[var(--accent-emerald)]/15 border-[var(--accent-emerald)]';
              } else if (isThisChosen) {
                stepStyle =
                  'bg-[var(--accent-rose)]/15 border-[var(--accent-rose)]';
              } else {
                stepStyle =
                  'bg-[var(--bg-surface)]/50 border-[var(--border-subtle)] opacity-60';
              }
            }

            return (
              <button
                key={step.label}
                type="button"
                disabled={isAnswered}
                onClick={() => handleSelectStep(idx)}
                className={`w-full text-left p-3.5 rounded-xl border transition space-y-1.5 ${
                  isAnswered ? 'cursor-default' : 'cursor-pointer'
                } ${stepStyle}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-mono text-[var(--text-secondary)]">
                    {step.label}
                  </span>
                  {isAnswered && isThisBuggy && (
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent-emerald)]">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Acá estaba la trampa
                    </span>
                  )}
                  {isAnswered && isThisChosen && !isThisBuggy && (
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent-rose)]">
                      <XCircle className="w-3.5 h-3.5" />
                      Este paso estaba bien
                    </span>
                  )}
                </div>
                <MathFormula block tex={step.tex} />
              </button>
            );
          })}
        </div>
      </div>

      {/* Explicación y corrección */}
      {isAnswered && (
        <div
          className={`p-4 rounded-xl border space-y-3 ${
            isCorrect
              ? 'bg-[var(--accent-emerald)]/10 border-[var(--accent-emerald)]/40'
              : 'bg-[var(--accent-rose)]/10 border-[var(--accent-rose)]/40'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p
                className={`text-sm font-bold ${
                  isCorrect ? 'text-[var(--accent-emerald)]' : 'text-[var(--accent-rose)]'
                }`}
              >
                {isCorrect
                  ? '¡Bien cazada! Trampa registrada como dominada (+20 XP)'
                  : 'Se te escapó la trampa — mirá dónde falló el alumno'}
              </p>
              <p className="text-xs font-mono text-[var(--accent-amber)] mt-0.5">
                Categoría: {challenge.trapTitle}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  openTutor({
                    title: `Cazador de Trampas · ${challenge.trapTitle}`,
                    areaId: mapTrapToArea(challenge.trapId),
                    prompt: challenge.prompt,
                    summary: challenge.whyWrong,
                    formulaTex: challenge.fixTex,
                    pitfall: challenge.whyWrong,
                    mode: 'explain',
                  })
                }
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--accent-sky)] text-xs font-medium cursor-pointer hover:border-[var(--accent-sky)] transition"
              >
                <Bot className="w-3.5 h-3.5" />
                <span>Explicámelo de otra forma</span>
              </button>
              <button
                type="button"
                onClick={handleNext}
                className="inline-flex items-center gap-1 px-3.5 py-2 rounded-lg bg-[var(--accent-amber)] text-[#0B0D0F] text-xs font-semibold cursor-pointer hover:brightness-110 transition"
              >
                <span>Siguiente desafío</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <p className="text-sm leading-relaxed">{challenge.whyWrong}</p>

          <div className="p-3 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] space-y-1">
            <p className="text-xs font-mono text-[var(--accent-emerald)]">
              Planteo corregido para la hoja de examen:
            </p>
            <MathFormula block tex={challenge.fixTex} />
          </div>
        </div>
      )}
    </div>
  );
}
