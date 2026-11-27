import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Bot,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eye,
  EyeOff,
  Filter,
  HelpCircle,
  Lightbulb,
  Mic,
  Pause,
  Play,
  RotateCcw,
  Shuffle,
} from 'lucide-react';
import {
  ORAL_BLOCKS,
  ORAL_CARDS,
  ORAL_CARD_TYPES,
  type OralBlock,
  type OralCard,
  type OralCardType,
  type OralDifficulty,
} from '../../data/oralData';
import type { OralCardStatus } from '../../types/proba';
import { useProgress } from '../../store/progressStore';
import { useTutor } from '../../context/TutorContext';
import { mapOralBlockToArea } from '../../utils/masteryEngine';
import { MathFormula } from '../MathFormula';

export interface OralDefenseGameProps {
  initialBlockFilter?: OralBlock | 'all';
  initialOnlyNeedsReview?: boolean;
}

const DIFFICULTY_BADGE: Record<OralDifficulty, string> = {
  Baja: 'bg-[var(--accent-emerald)]/15 text-[var(--accent-emerald)] border-[var(--accent-emerald)]/35',
  Media: 'bg-[var(--accent-amber)]/15 text-[var(--accent-amber)] border-[var(--accent-amber)]/35',
  Alta: 'bg-[var(--accent-rose)]/15 text-[var(--accent-rose)] border-[var(--accent-rose)]/35',
};

const STATUS_META: Record<
  OralCardStatus,
  { label: string; badgeClass: string }
> = {
  known: {
    label: 'Lo tengo claro',
    badgeClass:
      'bg-[var(--accent-emerald)]/15 text-[var(--accent-emerald)] border-[var(--accent-emerald)]/40',
  },
  review: {
    label: 'Dudo / Repasar',
    badgeClass:
      'bg-[var(--accent-amber)]/15 text-[var(--accent-amber)] border-[var(--accent-amber)]/40',
  },
  blank: {
    label: 'En blanco',
    badgeClass:
      'bg-[var(--accent-rose)]/15 text-[var(--accent-rose)] border-[var(--accent-rose)]/40',
  },
};

export function OralDefenseGame({
  initialBlockFilter,
  initialOnlyNeedsReview,
}: OralDefenseGameProps = {}) {
  const { oralCardStatus, setOralCardStatus } = useProgress();
  const { openTutor } = useTutor();

  const [blockFilter, setBlockFilter] = useState<'all' | OralBlock>(
    initialBlockFilter ?? 'all'
  );
  const [typeFilter, setTypeFilter] = useState<'all' | OralCardType>('all');
  const [onlyNeedsReview, setOnlyNeedsReview] = useState<boolean>(
    Boolean(initialOnlyNeedsReview)
  );
  const [orderSeed, setOrderSeed] = useState<string[] | null>(null);
  const [currentIdx, setCurrentIdx] = useState(0);

  const [showHint, setShowHint] = useState(false);
  const [showAnswer, setShowAnswer] = useState(false);

  // Cronómetro simple opcional (30s / 45s / 60s)
  const [timerDuration, setTimerDuration] = useState<30 | 45 | 60>(45);
  const [secondsLeft, setSecondsLeft] = useState<number>(45);
  const [timerRunning, setTimerRunning] = useState(false);
  const timerDurationRef = useRef<30 | 45 | 60>(timerDuration);
  timerDurationRef.current = timerDuration;

  useEffect(() => {
    if (initialBlockFilter !== undefined) {
      setBlockFilter(initialBlockFilter);
      setCurrentIdx(0);
      setShowHint(false);
      setShowAnswer(false);
      setTimerRunning(false);
      setSecondsLeft(timerDurationRef.current);
    }
  }, [initialBlockFilter]);

  useEffect(() => {
    if (initialOnlyNeedsReview !== undefined) {
      setOnlyNeedsReview(initialOnlyNeedsReview);
      setCurrentIdx(0);
      setShowHint(false);
      setShowAnswer(false);
      setTimerRunning(false);
      setSecondsLeft(timerDurationRef.current);
    }
  }, [initialOnlyNeedsReview]);

  useEffect(() => {
    if (!timerRunning) return;
    if (secondsLeft <= 0) {
      setTimerRunning(false);
      return;
    }
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning, secondsLeft]);

  const counts = useMemo(() => {
    let known = 0;
    let review = 0;
    let blank = 0;
    for (const c of ORAL_CARDS) {
      const st = oralCardStatus[c.id];
      if (st === 'known') known += 1;
      else if (st === 'review') review += 1;
      else if (st === 'blank') blank += 1;
    }
    const pending = ORAL_CARDS.length - known - review - blank;
    return { known, review, blank, pending, total: ORAL_CARDS.length };
  }, [oralCardStatus]);

  const orderedCards = useMemo(() => {
    const byId = new Map<string, OralCard>(ORAL_CARDS.map((c) => [c.id, c]));
    const base = orderSeed
      ? orderSeed.map((id) => byId.get(id)).filter((c): c is OralCard => Boolean(c))
      : ORAL_CARDS;

    return base.filter((card) => {
      if (blockFilter !== 'all' && card.block !== blockFilter) return false;
      if (typeFilter !== 'all' && card.type !== typeFilter) return false;
      if (onlyNeedsReview) {
        const st = oralCardStatus[card.id];
        if (st !== 'review' && st !== 'blank') return false;
      }
      return true;
    });
  }, [orderSeed, blockFilter, typeFilter, onlyNeedsReview, oralCardStatus]);

  const safeIdx = orderedCards.length > 0 ? Math.min(currentIdx, orderedCards.length - 1) : 0;
  const currentCard = orderedCards[safeIdx];

  const resetCardUi = useCallback(
    (nextDuration = timerDuration) => {
      setShowHint(false);
      setShowAnswer(false);
      setTimerRunning(false);
      setSecondsLeft(nextDuration);
    },
    [timerDuration]
  );

  // Atajo Barra Espaciadora para mostrar/ocultar respuesta modelo
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code !== 'Space' || !currentCard) return;
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (
        tag === 'input' ||
        tag === 'textarea' ||
        tag === 'select' ||
        tag === 'button' ||
        tag === 'a' ||
        target?.isContentEditable
      ) {
        return;
      }
      e.preventDefault();
      setShowAnswer((prev) => !prev);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [currentCard]);

  const handleSelectBlock = (next: 'all' | OralBlock) => {
    setBlockFilter(next);
    setCurrentIdx(0);
    resetCardUi();
  };

  const handleSelectType = (next: 'all' | OralCardType) => {
    setTypeFilter(next);
    setCurrentIdx(0);
    resetCardUi();
  };

  const handleToggleReviewOnly = () => {
    setOnlyNeedsReview((prev) => !prev);
    setCurrentIdx(0);
    resetCardUi();
  };

  const handleShuffle = () => {
    const ids = ORAL_CARDS.map((c) => c.id);
    for (let i = ids.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = ids[i];
      ids[i] = ids[j];
      ids[j] = tmp;
    }
    setOrderSeed(ids);
    setCurrentIdx(0);
    resetCardUi();
  };

  const goPrev = () => {
    if (orderedCards.length === 0) return;
    setCurrentIdx((prev) => (prev > 0 ? prev - 1 : orderedCards.length - 1));
    resetCardUi();
  };

  const goNext = () => {
    if (orderedCards.length === 0) return;
    setCurrentIdx((prev) => (prev + 1 < orderedCards.length ? prev + 1 : 0));
    resetCardUi();
  };

  const handleSelfEval = (status: OralCardStatus) => {
    if (!currentCard) return;
    setOralCardStatus(currentCard.id, status);
    if (orderedCards.length > 1) {
      setCurrentIdx((prev) => (prev + 1 < orderedCards.length ? prev + 1 : 0));
    }
    resetCardUi();
  };

  const handleChangeTimerDuration = (sec: 30 | 45 | 60) => {
    setTimerDuration(sec);
    setTimerRunning(false);
    setSecondsLeft(sec);
  };

  const currentStatus = currentCard ? oralCardStatus[currentCard.id] : undefined;

  const openCardTutor = (
    mode: 'explain' | 'evaluate_oral',
    autoStartVoice = false
  ) => {
    if (!currentCard) return;
    openTutor({
      title: `${currentCard.block} · ${currentCard.type}`,
      areaId: mapOralBlockToArea(currentCard.block, currentCard.id),
      prompt: currentCard.professorQuestion,
      summary: currentCard.modelAnswer,
      formulaTex: currentCard.formulaTex,
      oralPitch: currentCard.modelAnswer,
      oralSteps: currentCard.stepByStep,
      pitfall: currentCard.pitfall,
      mode,
      autoStartVoice,
    });
  };

  return (
    <div className="space-y-5">
      {/* Encabezado y contadores de progreso oral */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-[var(--accent-amber)]">
            <Mic className="w-4 h-4" />
            <span>Defensa Oral · Flashcards Cátedra Kleiner</span>
          </div>
          <h3 className="text-lg sm:text-xl font-bold font-display">
            Simulá preguntas de tribunal oral (25 tarjetas clave)
          </h3>
          <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
            Dictá tu respuesta con el micrófono para que la IA la transcriba y evalúe sin escribir, o usá Espacio para ver la respuesta modelo.
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs font-mono">
          <div className="px-3 py-2 rounded-lg bg-[var(--accent-emerald)]/10 border border-[var(--accent-emerald)]/30">
            <span className="text-[var(--text-secondary)] block text-[10px]">Claras</span>
            <strong className="text-[var(--accent-emerald)]">
              {counts.known}/{counts.total}
            </strong>
          </div>
          <div className="px-3 py-2 rounded-lg bg-[var(--accent-amber)]/10 border border-[var(--accent-amber)]/30">
            <span className="text-[var(--text-secondary)] block text-[10px]">Repasar</span>
            <strong className="text-[var(--accent-amber)]">{counts.review}</strong>
          </div>
          <div className="px-3 py-2 rounded-lg bg-[var(--accent-rose)]/10 border border-[var(--accent-rose)]/30">
            <span className="text-[var(--text-secondary)] block text-[10px]">En blanco</span>
            <strong className="text-[var(--accent-rose)]">{counts.blank}</strong>
          </div>
          <div className="px-3 py-2 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
            <span className="text-[var(--text-secondary)] block text-[10px]">Sin ver</span>
            <strong className="text-[var(--text-primary)]">{counts.pending}</strong>
          </div>
        </div>
      </div>

      {/* Filtros y cronómetro */}
      <div className="p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 text-[11px] font-mono text-[var(--text-secondary)]">
              <Filter className="w-3.5 h-3.5" />
              <span>Bloque:</span>
            </span>
            <select
              aria-label="Filtrar por bloque"
              value={blockFilter}
              onChange={(e) => handleSelectBlock(e.target.value as 'all' | OralBlock)}
              className="px-2.5 py-1.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs text-[var(--text-primary)] focus:border-[var(--accent-amber)] focus:outline-none"
            >
              <option value="all">Todos los bloques (25)</option>
              {ORAL_BLOCKS.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>

            <select
              aria-label="Filtrar por tipo de pregunta"
              value={typeFilter}
              onChange={(e) => handleSelectType(e.target.value as 'all' | OralCardType)}
              className="px-2.5 py-1.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs text-[var(--text-primary)] focus:border-[var(--accent-amber)] focus:outline-none"
            >
              <option value="all">Todos los tipos</option>
              {ORAL_CARD_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={handleToggleReviewOnly}
              aria-pressed={onlyNeedsReview}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border cursor-pointer transition-colors ${
                onlyNeedsReview
                  ? 'bg-[var(--accent-rose)]/15 border-[var(--accent-rose)] text-[var(--accent-rose)]'
                  : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              Solo repasar / en blanco ({counts.review + counts.blank})
            </button>

            <button
              type="button"
              onClick={handleShuffle}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <Shuffle className="w-3.5 h-3.5" />
              <span>Mezclar</span>
            </button>
          </div>

          {/* Cronómetro opcional */}
          <div className="flex flex-wrap items-center gap-1.5 text-xs font-mono">
            <Clock
              className={`w-3.5 h-3.5 ${
                secondsLeft === 0
                  ? 'text-[var(--accent-rose)]'
                  : timerRunning
                  ? 'text-[var(--accent-emerald)]'
                  : 'text-[var(--text-secondary)]'
              }`}
            />
            {([30, 45, 60] as const).map((sec) => (
              <button
                key={sec}
                type="button"
                onClick={() => handleChangeTimerDuration(sec)}
                className={`px-2 py-1 rounded border cursor-pointer ${
                  timerDuration === sec
                    ? 'bg-[var(--accent-sky)]/15 border-[var(--accent-sky)] text-[var(--accent-sky)]'
                    : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--text-secondary)]'
                }`}
              >
                {sec}s
              </button>
            ))}
            <span
              className={`px-2.5 py-1 rounded bg-[var(--bg-canvas)] border font-bold ${
                secondsLeft === 0
                  ? 'border-[var(--accent-rose)] text-[var(--accent-rose)]'
                  : 'border-[var(--border-subtle)] text-[var(--text-primary)]'
              }`}
            >
              {secondsLeft}s
            </span>
            <button
              type="button"
              onClick={() => setTimerRunning((r) => !r)}
              aria-label={timerRunning ? 'Pausar cronómetro' : 'Iniciar cronómetro'}
              className="p-1.5 rounded bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--text-primary)] hover:border-[var(--accent-amber)] cursor-pointer"
            >
              {timerRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            </button>
            <button
              type="button"
              onClick={() => {
                setTimerRunning(false);
                setSecondsLeft(timerDuration);
              }}
              aria-label="Reiniciar cronómetro"
              className="p-1.5 rounded bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {secondsLeft === 0 && (
          <p className="text-xs font-mono text-[var(--accent-rose)]">
            ¡Tiempo cumplido! Terminá tu idea en una oración y revelá la respuesta modelo.
          </p>
        )}
      </div>

      {/* Tarjeta activa o estado vacío */}
      {!currentCard ? (
        <div className="p-8 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-center space-y-3">
          <p className="text-sm text-[var(--text-secondary)]">
            No hay tarjetas que coincidan con estos filtros
            {onlyNeedsReview ? ' (todavía no marcaste tarjetas como "Dudo / Repasar" o "En blanco")' : ''}.
          </p>
          <button
            type="button"
            onClick={() => {
              setBlockFilter('all');
              setTypeFilter('all');
              setOnlyNeedsReview(false);
              setCurrentIdx(0);
            }}
            className="px-3.5 py-2 rounded-lg text-xs font-semibold bg-[var(--accent-amber)] text-[#0B0D0F] cursor-pointer"
          >
            Mostrar todas las tarjetas
          </button>
        </div>
      ) : (
        <article className="p-5 sm:p-6 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] space-y-5">
          {/* Metadatos y navegación */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-1 rounded-md text-xs font-mono bg-[var(--accent-sky)]/15 text-[var(--accent-sky)] border border-[var(--accent-sky)]/35">
                {currentCard.block}
              </span>
              <span className="px-2.5 py-1 rounded-md text-xs font-mono bg-[var(--bg-surface)] text-[var(--text-secondary)] border border-[var(--border-subtle)]">
                {currentCard.type}
              </span>
              <span
                className={`px-2.5 py-1 rounded-md text-xs font-mono border ${DIFFICULTY_BADGE[currentCard.difficulty]}`}
              >
                Dificultad: {currentCard.difficulty}
              </span>
              {currentStatus && (
                <span
                  className={`px-2.5 py-1 rounded-md text-xs font-mono border ${STATUS_META[currentStatus].badgeClass}`}
                >
                  {STATUS_META[currentStatus].label}
                </span>
              )}
            </div>

            <div className="flex items-center gap-2 text-xs font-mono">
              <button
                type="button"
                onClick={goPrev}
                aria-label="Tarjeta anterior"
                className="p-1.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="text-[var(--text-secondary)]">
                Tarjeta <strong className="text-[var(--text-primary)]">{safeIdx + 1}</strong> de{' '}
                {orderedCards.length}
              </span>
              <button
                type="button"
                onClick={goNext}
                aria-label="Siguiente tarjeta"
                className="p-1.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Pregunta del profesor */}
          <div className="p-4 sm:p-5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] space-y-2">
            <p className="text-[11px] font-mono uppercase tracking-wider text-[var(--accent-amber)] flex items-center gap-1.5">
              <HelpCircle className="w-3.5 h-3.5" />
              <span>Pregunta del profesor</span>
            </p>
            <p className="text-base sm:text-lg font-semibold font-display leading-snug text-[var(--text-primary)]">
              {currentCard.professorQuestion}
            </p>
          </div>

          {/* Botones Pista, Mostrar Respuesta y Tutor */}
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setShowHint((h) => !h)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--accent-sky)] hover:border-[var(--accent-sky)] cursor-pointer"
            >
              <Lightbulb className="w-4 h-4" />
              <span>{showHint ? 'Ocultar pista' : 'Ver pista'}</span>
            </button>

            <button
              type="button"
              onClick={() => setShowAnswer((a) => !a)}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold border cursor-pointer transition-colors ${
                showAnswer
                  ? 'bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  : 'bg-[var(--accent-amber)] text-[#0B0D0F] border-[var(--accent-amber)] hover:brightness-110'
              }`}
            >
              {showAnswer ? (
                <>
                  <EyeOff className="w-4 h-4" />
                  <span>Ocultar respuesta modelo</span>
                </>
              ) : (
                <>
                  <Eye className="w-4 h-4" />
                  <span>Mostrar respuesta modelo (Espacio)</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => openCardTutor('evaluate_oral', true)}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-semibold bg-[var(--accent-emerald)]/15 border border-[var(--accent-emerald)]/45 text-[var(--accent-emerald)] hover:bg-[var(--accent-emerald)]/25 cursor-pointer transition-colors"
              title="Abre el Tutor y activa el micrófono para dictar tu respuesta sin usar el teclado"
            >
              <Mic className="w-4 h-4" />
              <span>Dictar respuesta oral con micrófono (IA)</span>
            </button>

            <button
              type="button"
              onClick={() => openCardTutor('explain')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--accent-sky)] hover:border-[var(--accent-sky)] cursor-pointer transition-colors"
            >
              <Bot className="w-4 h-4" />
              <span>Explicámelo de otra forma</span>
            </button>
          </div>

          {/* Pista opcional */}
          {showHint && (
            <div className="p-3.5 rounded-xl bg-[var(--accent-sky)]/10 border border-[var(--accent-sky)]/30 text-xs sm:text-sm text-[var(--text-primary)] flex items-start gap-2">
              <Lightbulb className="w-4 h-4 text-[var(--accent-sky)] shrink-0 mt-0.5" />
              <span>
                <strong className="text-[var(--accent-sky)]">Pista:</strong> {currentCard.hint}
              </span>
            </div>
          )}

          {/* Respuesta modelo revelada */}
          {showAnswer && (
            <div className="space-y-4 pt-2 border-t border-[var(--border-subtle)]">
              <div className="p-4 rounded-xl bg-[var(--accent-emerald)]/10 border border-[var(--accent-emerald)]/30 space-y-2">
                <p className="text-[11px] font-mono uppercase tracking-wider text-[var(--accent-emerald)]">
                  Respuesta modelo (para decir en voz alta)
                </p>
                <p className="text-sm text-[var(--text-primary)] leading-relaxed">
                  {currentCard.modelAnswer}
                </p>
              </div>

              {currentCard.stepByStep && currentCard.stepByStep.length > 0 && (
                <div className="p-4 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] space-y-2">
                  <p className="text-[11px] font-mono uppercase tracking-wider text-[var(--accent-sky)]">
                    Paso a paso en el pizarrón
                  </p>
                  <ol className="space-y-1.5 text-xs sm:text-sm text-[var(--text-primary)]">
                    {currentCard.stepByStep.map((step, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="font-mono font-bold text-[var(--accent-sky)] shrink-0">
                          {i + 1}.
                        </span>
                        <span>{step}</span>
                      </li>
                    ))}
                  </ol>
                </div>
              )}

              {currentCard.formulaTex && (
                <div className="p-3.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)]">
                  <p className="text-[11px] font-mono text-[var(--text-secondary)] mb-1">
                    Expresión clave para escribir en el pizarrón
                  </p>
                  <MathFormula block tex={currentCard.formulaTex} />
                </div>
              )}

              <div className="p-3.5 rounded-xl bg-[var(--accent-rose)]/10 border border-[var(--accent-rose)]/35 flex items-start gap-2.5 text-xs sm:text-sm">
                <AlertTriangle className="w-4 h-4 text-[var(--accent-rose)] shrink-0 mt-0.5" />
                <div>
                  <span className="font-mono uppercase text-[11px] text-[var(--accent-rose)] block">
                    Trampa que te pueden preguntar
                  </span>
                  <span className="text-[var(--text-primary)]">{currentCard.pitfall}</span>
                </div>
              </div>

              {/* Autoevaluación de 3 estados */}
              <div className="pt-2 space-y-2">
                <p className="text-xs font-mono text-[var(--text-secondary)]">
                  ¿Cómo te sentiste respondiendo esta tarjeta?
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <button
                    type="button"
                    onClick={() => handleSelfEval('known')}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold bg-[var(--accent-emerald)]/15 border border-[var(--accent-emerald)]/45 text-[var(--accent-emerald)] hover:bg-[var(--accent-emerald)]/25 cursor-pointer transition-colors"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Lo tengo claro</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSelfEval('review')}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold bg-[var(--accent-amber)]/15 border border-[var(--accent-amber)]/45 text-[var(--accent-amber)] hover:bg-[var(--accent-amber)]/25 cursor-pointer transition-colors"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>Dudo / Repasar</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSelfEval('blank')}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold bg-[var(--accent-rose)]/15 border border-[var(--accent-rose)]/45 text-[var(--accent-rose)] hover:bg-[var(--accent-rose)]/25 cursor-pointer transition-colors"
                  >
                    <AlertTriangle className="w-4 h-4" />
                    <span>En blanco</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </article>
      )}
    </div>
  );
}
