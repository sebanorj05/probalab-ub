import { useEffect, useMemo, useState } from 'react';
import {
  Bot,
  CheckCircle2,
  Play,
  RotateCcw,
  Timer,
  Trophy,
  XCircle,
  Zap,
} from 'lucide-react';
import {
  MODEL_RADAR_QUESTIONS,
  type ModelRadarOption,
  type ModelRadarQuestion,
} from '../../data/arenaData';
import { useProgress } from '../../store/progressStore';
import { useTutor } from '../../context/TutorContext';
import { mapRadarQuestionToArea } from '../../utils/masteryEngine';
import { MathFormula } from '../MathFormula';

type RoundMode = 'quick10' | 'marathon24';

interface PreparedQuestion {
  question: ModelRadarQuestion;
  shuffledOptions: ModelRadarOption[];
}

function shuffleArray<T>(items: readonly T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function buildRound(mode: RoundMode): PreparedQuestion[] {
  const pool = shuffleArray(MODEL_RADAR_QUESTIONS);
  const selected = mode === 'quick10' ? pool.slice(0, 10) : pool;
  return selected.map((question) => ({
    question,
    shuffledOptions: shuffleArray(question.options),
  }));
}

const DECAY_SECONDS = 15;
const BASE_POINTS = 10;

export function ModelRadarGame() {
  const { recordAnswer } = useProgress();
  const { openTutor } = useTutor();
  const [mode, setMode] = useState<RoundMode>('quick10');
  const [roundItems, setRoundItems] = useState<PreparedQuestion[]>(() =>
    buildRound('quick10')
  );
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);
  const [multiplier, setMultiplier] = useState<number>(3.0);
  const [questionStartMs, setQuestionStartMs] = useState<number>(() => Date.now());
  const [roundScore, setRoundScore] = useState<number>(0);
  const [correctCount, setCorrectCount] = useState<number>(0);
  const [bestMultiplier, setBestMultiplier] = useState<number>(1.0);
  const [finished, setFinished] = useState<boolean>(false);

  const currentItem = roundItems[currentIndex];
  const isAnswered = selectedOptionId !== null;

  useEffect(() => {
    if (finished || isAnswered) return;

    const interval = window.setInterval(() => {
      const elapsedSec = (Date.now() - questionStartMs) / 1000;
      const nextMult = Math.max(
        1.0,
        Number((3.0 - (elapsedSec / DECAY_SECONDS) * 2.0).toFixed(2))
      );
      setMultiplier(nextMult);
    }, 100);

    return () => window.clearInterval(interval);
  }, [finished, isAnswered, questionStartMs]);

  const startNewRound = (nextMode: RoundMode = mode) => {
    setMode(nextMode);
    setRoundItems(buildRound(nextMode));
    setCurrentIndex(0);
    setSelectedOptionId(null);
    setMultiplier(3.0);
    setQuestionStartMs(Date.now());
    setRoundScore(0);
    setCorrectCount(0);
    setBestMultiplier(1.0);
    setFinished(false);
  };

  const handleSelectOption = (optionId: string) => {
    if (isAnswered || !currentItem) return;

    const elapsedSec = (Date.now() - questionStartMs) / 1000;
    const lockedMultiplier = Math.max(
      1.0,
      Number((3.0 - (elapsedSec / DECAY_SECONDS) * 2.0).toFixed(2))
    );
    setMultiplier(lockedMultiplier);
    setSelectedOptionId(optionId);

    const isCorrect = optionId === currentItem.question.correctId;
    const areaId = mapRadarQuestionToArea(currentItem.question);
    if (isCorrect) {
      const earned = Math.round(BASE_POINTS * lockedMultiplier);
      setRoundScore((prev) => prev + earned);
      setCorrectCount((prev) => prev + 1);
      setBestMultiplier((prev) => Math.max(prev, lockedMultiplier));
      recordAnswer(true, earned, areaId);
    } else {
      recordAnswer(false, 0, areaId);
    }
  };

  const handleNext = () => {
    if (currentIndex + 1 >= roundItems.length) {
      setFinished(true);
      return;
    }
    setCurrentIndex((prev) => prev + 1);
    setSelectedOptionId(null);
    setMultiplier(3.0);
    setQuestionStartMs(Date.now());
  };

  const multiplierPct = useMemo(
    () => Math.max(0, Math.min(100, ((multiplier - 1.0) / 2.0) * 100)),
    [multiplier]
  );

  if (finished) {
    const accuracy = Math.round((correctCount / roundItems.length) * 100);
    return (
      <div className="p-6 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] space-y-5">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-[var(--accent-amber)]/15 border border-[var(--accent-amber)]/40 flex items-center justify-center text-[var(--accent-amber)]">
            <Trophy className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-lg font-bold font-display">
              ¡Radar completado!
            </h3>
            <p className="text-sm text-[var(--text-secondary)]">
              Terminaste los {roundItems.length} micro-enunciados estilo final UB.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="p-3.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)]">
            <p className="text-xs text-[var(--text-secondary)]">Aciertos</p>
            <p className="text-xl font-bold font-mono text-[var(--accent-emerald)]">
              {correctCount}/{roundItems.length} ({accuracy}%)
            </p>
          </div>
          <div className="p-3.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)]">
            <p className="text-xs text-[var(--text-secondary)]">XP ganado en la tanda</p>
            <p className="text-xl font-bold font-mono text-[var(--accent-amber)]">
              +{roundScore} XP
            </p>
          </div>
          <div className="p-3.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)]">
            <p className="text-xs text-[var(--text-secondary)]">Mejor multiplicador</p>
            <p className="text-xl font-bold font-mono text-[var(--accent-sky)]">
              x{bestMultiplier.toFixed(2)}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => startNewRound('quick10')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[var(--accent-amber)] text-[#0B0D0F] font-semibold text-sm cursor-pointer hover:brightness-110 transition"
          >
            <Play className="w-4 h-4" />
            <span>Nueva tanda rápida (10)</span>
          </button>
          <button
            type="button"
            onClick={() => startNewRound('marathon24')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-sm font-medium cursor-pointer hover:border-[var(--accent-sky)] transition"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Maratón completa ({MODEL_RADAR_QUESTIONS.length})</span>
          </button>
        </div>
      </div>
    );
  }

  const q = currentItem.question;
  const isCorrect = selectedOptionId === q.correctId;

  return (
    <div className="space-y-4">
      {/* Barra superior del speedrun */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
        <div className="flex flex-wrap items-center gap-2">
          <span className="px-2.5 py-1 rounded-md bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs font-mono">
            Caso {currentIndex + 1}/{roundItems.length}
          </span>
          <span className="px-2.5 py-1 rounded-md bg-[var(--accent-sky)]/15 border border-[var(--accent-sky)]/30 text-xs font-medium text-[var(--accent-sky)]">
            {q.topicTag}
          </span>
          <span className="px-2.5 py-1 rounded-md bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs font-mono text-[var(--accent-emerald)]">
            +{roundScore} XP
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => startNewRound('quick10')}
            className={`px-2.5 py-1 rounded-md text-xs font-medium border cursor-pointer ${
              mode === 'quick10'
                ? 'bg-[var(--accent-amber)]/15 border-[var(--accent-amber)] text-[var(--accent-amber)]'
                : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--text-secondary)]'
            }`}
          >
            Rápida (10)
          </button>
          <button
            type="button"
            onClick={() => startNewRound('marathon24')}
            className={`px-2.5 py-1 rounded-md text-xs font-medium border cursor-pointer ${
              mode === 'marathon24'
                ? 'bg-[var(--accent-amber)]/15 border-[var(--accent-amber)] text-[var(--accent-amber)]'
                : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--text-secondary)]'
            }`}
          >
            Maratón ({MODEL_RADAR_QUESTIONS.length})
          </button>
        </div>
      </div>

      {/* Barra decreciente de multiplicador */}
      <div className="p-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] space-y-2">
        <div className="flex items-center justify-between text-xs font-mono">
          <span className="inline-flex items-center gap-1.5 text-[var(--text-secondary)]">
            <Timer className="w-3.5 h-3.5 text-[var(--accent-amber)]" />
            <span>Multiplicador por velocidad (x3.0 → x1.0)</span>
          </span>
          <span
            className={`font-bold ${
              multiplier >= 2.2
                ? 'text-[var(--accent-emerald)]'
                : multiplier >= 1.5
                ? 'text-[var(--accent-amber)]'
                : 'text-[var(--text-secondary)]'
            }`}
          >
            x{multiplier.toFixed(2)} ({Math.round(BASE_POINTS * multiplier)} XP)
          </span>
        </div>
        <div className="h-2 rounded-full bg-[var(--bg-canvas)] overflow-hidden">
          <div
            className={`h-full transition-[width] duration-100 ${
              multiplier >= 2.2
                ? 'bg-[var(--accent-emerald)]'
                : multiplier >= 1.5
                ? 'bg-[var(--accent-amber)]'
                : 'bg-[var(--accent-rose)]'
            }`}
            style={{ width: `${multiplierPct}%` }}
          />
        </div>
      </div>

      {/* Enunciado y opciones */}
      <div className="p-5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] space-y-4">
        <p className="text-base leading-relaxed font-medium text-[var(--text-primary)]">
          {q.prompt}
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
          {currentItem.shuffledOptions.map((opt) => {
            const isChosen = selectedOptionId === opt.id;
            const isTarget = opt.id === q.correctId;

            let cardStyle =
              'bg-[var(--bg-surface)] border-[var(--border-subtle)] hover:border-[var(--accent-amber)]/60 text-[var(--text-primary)]';
            if (isAnswered) {
              if (isTarget) {
                cardStyle =
                  'bg-[var(--accent-emerald)]/15 border-[var(--accent-emerald)] text-[var(--accent-emerald)]';
              } else if (isChosen) {
                cardStyle =
                  'bg-[var(--accent-rose)]/15 border-[var(--accent-rose)] text-[var(--accent-rose)]';
              } else {
                cardStyle =
                  'bg-[var(--bg-surface)]/50 border-[var(--border-subtle)] text-[var(--text-secondary)] opacity-60';
              }
            }

            return (
              <button
                key={opt.id}
                type="button"
                disabled={isAnswered}
                onClick={() => handleSelectOption(opt.id)}
                className={`text-left p-3.5 rounded-lg border text-sm font-medium transition-colors flex items-center justify-between gap-2 ${
                  isAnswered ? 'cursor-default' : 'cursor-pointer'
                } ${cardStyle}`}
              >
                <span>{opt.label}</span>
                {isAnswered && isTarget && <CheckCircle2 className="w-4 h-4 shrink-0" />}
                {isAnswered && isChosen && !isTarget && <XCircle className="w-4 h-4 shrink-0" />}
              </button>
            );
          })}
        </div>
      </div>

      {/* Feedback inmediato en KaTeX */}
      {isAnswered && (
        <div
          className={`p-4 rounded-xl border space-y-3 ${
            isCorrect
              ? 'bg-[var(--accent-emerald)]/10 border-[var(--accent-emerald)]/40'
              : 'bg-[var(--accent-rose)]/10 border-[var(--accent-rose)]/40'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-semibold text-sm">
              {isCorrect ? (
                <>
                  <Zap className="w-4 h-4 text-[var(--accent-emerald)]" />
                  <span className="text-[var(--accent-emerald)]">
                    ¡Correcto! Sumaste +{Math.round(BASE_POINTS * multiplier)} XP (x
                    {multiplier.toFixed(2)})
                  </span>
                </>
              ) : (
                <>
                  <XCircle className="w-4 h-4 text-[var(--accent-rose)]" />
                  <span className="text-[var(--accent-rose)]">
                    No era ese modelo — chequeá la pista clave
                  </span>
                </>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  openTutor({
                    title: `Radar de Modelos · ${q.topicTag}`,
                    areaId: mapRadarQuestionToArea(q),
                    prompt: q.prompt,
                    summary: `${q.keyClue} ${q.explanation}`,
                    formulaTex: q.formulaTex,
                    pitfall: q.keyClue,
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
                onClick={handleNext}
                className="px-4 py-1.5 rounded-lg bg-[var(--accent-amber)] text-[#0B0D0F] font-semibold text-xs cursor-pointer hover:brightness-110 transition"
              >
                {currentIndex + 1 >= roundItems.length
                  ? 'Ver resumen'
                  : 'Siguiente enunciado →'}
              </button>
            </div>
          </div>

          <p className="text-xs font-mono text-[var(--accent-amber)]">
            Pista clave: {q.keyClue}
          </p>
          <p className="text-sm text-[var(--text-primary)]">{q.explanation}</p>
          <div className="p-3 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)]">
            <MathFormula block tex={q.formulaTex} />
          </div>
        </div>
      )}
    </div>
  );
}
