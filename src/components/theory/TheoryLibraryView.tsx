import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Bot,
  Calculator,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardList,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  Filter,
  GraduationCap,
  HelpCircle,
  Image as ImageIcon,
  Mic,
  Play,
  RotateCcw,
  Search,
  Sparkles,
  Video,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  THEORY_BLOCKS,
  THEORY_TOPICS,
  type TheoryBlockId,
  type TheoryBlockMeta,
  type TheoryTopic,
} from '../../data/theoryData';
import type { TheorySourcePage, TopicConfidence } from '../../types/proba';
import { useProgress } from '../../store/progressStore';
import { useCalculator } from '../../context/CalculatorContext';
import { useTutor } from '../../context/TutorContext';
import { FINAL_EXAM_EXERCISES } from '../../data/finalExamData';
import {
  FinalExamView,
  loadIsolatedFinalMasteredIds,
} from '../final/FinalExamView';
import { MathFormula } from '../MathFormula';

export interface TheoryLibraryViewProps {
  initialTopicId?: string | null;
  initialBlockFilter?: TheoryBlockId | 'all';
  initialOnlyWeak?: boolean;
}

type StudyMode = 'reading' | 'oral';
type TheorySubSection = 'program' | 'final-0107';

const CONFIDENCE_OPTIONS: {
  level: TopicConfidence;
  label: string;
  activeClass: string;
  badgeClass: string;
}[] = [
  {
    level: 'mastered',
    label: 'Lo sé bien',
    activeClass:
      'bg-[var(--accent-emerald)]/15 border-[var(--accent-emerald)]/50 text-[var(--accent-emerald)] font-semibold',
    badgeClass:
      'bg-[var(--accent-emerald)]/15 text-[var(--accent-emerald)] border-[var(--accent-emerald)]/35',
  },
  {
    level: 'shaky',
    label: 'Me cuesta',
    activeClass:
      'bg-[var(--accent-amber)]/15 border-[var(--accent-amber)]/50 text-[var(--accent-amber)] font-semibold',
    badgeClass:
      'bg-[var(--accent-amber)]/15 text-[var(--accent-amber)] border-[var(--accent-amber)]/35',
  },
  {
    level: 'unknown',
    label: 'No lo sé',
    activeClass:
      'bg-[var(--accent-rose)]/15 border-[var(--accent-rose)]/50 text-[var(--accent-rose)] font-semibold',
    badgeClass:
      'bg-[var(--accent-rose)]/15 text-[var(--accent-rose)] border-[var(--accent-rose)]/35',
  },
];

const BLOCK_ACCENT_BADGE: Record<TheoryBlockMeta['accent'], string> = {
  sky: 'bg-[var(--accent-sky)]/15 text-[var(--accent-sky)] border-[var(--accent-sky)]/35',
  amber: 'bg-[var(--accent-amber)]/15 text-[var(--accent-amber)] border-[var(--accent-amber)]/35',
  emerald: 'bg-[var(--accent-emerald)]/15 text-[var(--accent-emerald)] border-[var(--accent-emerald)]/35',
  rose: 'bg-[var(--accent-rose)]/15 text-[var(--accent-rose)] border-[var(--accent-rose)]/35',
};

const KLEINER_CHANNEL_URL = 'https://www.youtube.com/@robertokleiner6558';

function buildApuntePdfUrl(file: TheorySourcePage['file'], page: number): string {
  const fileName = file === 'teoria' ? 'teoria-companera.pdf' : 'tp-resueltos.pdf';
  return `/apuntes/${fileName}#page=${page}`;
}

export function TheoryLibraryView({
  initialTopicId = null,
  initialBlockFilter,
  initialOnlyWeak,
}: TheoryLibraryViewProps) {
  const {
    reviewedTopics,
    topicConfidence,
    setTopicConfidence,
    watchedVideos,
    reviewedTpExamples,
    toggleVideoWatched,
    toggleTpExampleReviewed,
  } = useProgress();
  const { openCalculatorWithPreset } = useCalculator();
  const { openTutor } = useTutor();

  const [subSection, setSubSection] = useState<TheorySubSection>('program');
  const [finalMasteredCount, setFinalMasteredCount] = useState<number>(
    () => loadIsolatedFinalMasteredIds().length
  );
  const [studyMode, setStudyMode] = useState<StudyMode>('reading');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedBlock, setSelectedBlock] = useState<'all' | TheoryBlockId>(
    initialBlockFilter ?? 'all'
  );
  const [onlyWeak, setOnlyWeak] = useState<boolean>(Boolean(initialOnlyWeak));
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    if (initialTopicId) {
      initial[initialTopicId] = true;
    } else if (THEORY_TOPICS[0]) {
      initial[THEORY_TOPICS[0].id] = true;
    }
    return initial;
  });
  const [revealedOralIds, setRevealedOralIds] = useState<Record<string, boolean>>({});
  const [activeModalSource, setActiveModalSource] = useState<TheorySourcePage | null>(null);

  useEffect(() => {
    if (initialBlockFilter !== undefined && initialBlockFilter !== 'all') {
      setSubSection('program');
    }
    if (initialBlockFilter !== undefined) {
      setSelectedBlock(initialBlockFilter);
    }
  }, [initialBlockFilter]);

  useEffect(() => {
    if (initialOnlyWeak) {
      setSubSection('program');
    }
    if (initialOnlyWeak !== undefined) {
      setOnlyWeak(initialOnlyWeak);
    }
  }, [initialOnlyWeak]);

  useEffect(() => {
    if (!initialTopicId) return;
    const exists = THEORY_TOPICS.some((t) => t.id === initialTopicId);
    if (!exists) return;

    setSubSection('program');
    setSelectedBlock('all');
    setSearchQuery('');
    setOnlyWeak(false);
    setExpandedIds((prev) => ({ ...prev, [initialTopicId]: true }));

    const timer = window.setTimeout(() => {
      const el = document.getElementById(`theory-topic-${initialTopicId}`);
      if (el) {
        const prefersReduced =
          typeof window.matchMedia === 'function' &&
          window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        el.scrollIntoView({
          behavior: prefersReduced ? 'auto' : 'smooth',
          block: 'start',
        });
      }
    }, 60);

    return () => window.clearTimeout(timer);
  }, [initialTopicId]);

  const getEffectiveConfidence = (topicId: string): TopicConfidence | undefined => {
    const explicit = topicConfidence[topicId];
    if (explicit) return explicit;
    return reviewedTopics.includes(topicId) ? 'mastered' : undefined;
  };

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredTopics = useMemo(() => {
    return THEORY_TOPICS.filter((topic) => {
      if (selectedBlock !== 'all' && topic.blockId !== selectedBlock) {
        return false;
      }
      if (onlyWeak) {
        const conf = topicConfidence[topic.id] ?? (reviewedTopics.includes(topic.id) ? 'mastered' : undefined);
        if (conf !== 'shaky' && conf !== 'unknown') {
          return false;
        }
      }
      if (!normalizedQuery) return true;
      const haystack = [
        topic.title,
        topic.badge,
        topic.intuition,
        topic.oralPitch ?? '',
        ...(topic.oralSteps ?? []),
        ...(topic.oralFollowUps ?? []).flatMap((f) => [f.question, f.answer]),
        ...topic.whenToUse,
        ...topic.examChecklist,
        ...topic.chairAlerts,
        ...topic.keywords,
        ...topic.formulas.map((f) => f.label),
        ...(topic.tpExamples ?? []).flatMap((ex) => [
          ex.code,
          ex.title,
          ex.summary,
          ex.alertNote ?? '',
        ]),
        ...(topic.videoResources ?? []).map((v) => v.title),
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(normalizedQuery);
    });
  }, [selectedBlock, onlyWeak, normalizedQuery, topicConfidence, reviewedTopics]);

  const reviewedCount = THEORY_TOPICS.filter(
    (t) => getEffectiveConfidence(t.id) === 'mastered'
  ).length;
  const weakCount = THEORY_TOPICS.filter((t) => {
    const conf = getEffectiveConfidence(t.id);
    return conf === 'shaky' || conf === 'unknown';
  }).length;
  const totalCount = THEORY_TOPICS.length;
  const progressPct = totalCount > 0 ? Math.round((reviewedCount / totalCount) * 100) : 0;

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const toggleRevealOral = (id: string) => {
    setRevealedOralIds((prev) => {
      const nextVal = !prev[id];
      if (nextVal) {
        setExpandedIds((exp) => ({ ...exp, [id]: true }));
      }
      return { ...prev, [id]: nextVal };
    });
  };

  const expandAllVisible = () => {
    if (studyMode === 'oral') {
      const next: Record<string, boolean> = { ...revealedOralIds };
      for (const t of filteredTopics) next[t.id] = true;
      setRevealedOralIds(next);
      return;
    }
    const next: Record<string, boolean> = { ...expandedIds };
    for (const t of filteredTopics) next[t.id] = true;
    setExpandedIds(next);
  };

  const collapseAllVisible = () => {
    if (studyMode === 'oral') {
      const next: Record<string, boolean> = { ...revealedOralIds };
      for (const t of filteredTopics) next[t.id] = false;
      setRevealedOralIds(next);
      return;
    }
    const next: Record<string, boolean> = { ...expandedIds };
    for (const t of filteredTopics) next[t.id] = false;
    setExpandedIds(next);
  };

  const blocksToRender = THEORY_BLOCKS.filter(
    (b) => selectedBlock === 'all' || b.id === selectedBlock
  );

  return (
    <div className="space-y-5">
      {/* Sub-navegación destacada arriba de todo: Programa vs Final Resuelto 01/07 */}
      <div
        role="tablist"
        aria-label="Secciones de Teoría y Examen Final"
        className="p-1.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] grid grid-cols-1 sm:grid-cols-2 gap-1.5"
      >
        <button
          type="button"
          role="tab"
          aria-selected={subSection === 'program'}
          onClick={() => setSubSection('program')}
          className={`flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-lg text-xs sm:text-sm font-semibold border transition-colors cursor-pointer ${
            subSection === 'program'
              ? 'bg-[var(--accent-sky)]/15 border-[var(--accent-sky)]/50 text-[var(--accent-sky)]'
              : 'bg-[var(--bg-elevated)]/50 border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
          }`}
        >
          <span className="inline-flex items-center gap-2 min-w-0">
            <BookOpen className="w-4 h-4 shrink-0" />
            <span className="truncate">Temas del Programa</span>
          </span>
          <span className="px-2 py-0.5 rounded-md text-[11px] font-mono tabular-nums bg-[var(--bg-canvas)] text-[var(--text-secondary)] border border-[var(--border-subtle)] shrink-0">
            {reviewedCount}/{totalCount}
          </span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={subSection === 'final-0107'}
          onClick={() => setSubSection('final-0107')}
          className={`flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-lg text-xs sm:text-sm font-semibold border transition-colors cursor-pointer ${
            subSection === 'final-0107'
              ? 'bg-[var(--accent-amber)] text-[#0B0D0F] border-[var(--accent-amber)] shadow-xs'
              : 'bg-[var(--accent-amber)]/10 border-[var(--accent-amber)]/35 text-[var(--accent-amber)] hover:bg-[var(--accent-amber)]/18'
          }`}
        >
          <span className="inline-flex items-center gap-2 min-w-0">
            <GraduationCap className="w-4 h-4 shrink-0" />
            <span className="truncate">Final Resuelto 01/07</span>
          </span>
          <span
            className={`px-2 py-0.5 rounded-md text-[11px] font-mono tabular-nums shrink-0 ${
              subSection === 'final-0107'
                ? 'bg-[#0B0D0F]/20 text-[#0B0D0F] font-bold'
                : 'bg-[var(--bg-canvas)] text-[var(--accent-amber)] border border-[var(--accent-amber)]/35'
            }`}
          >
            {finalMasteredCount}/{FINAL_EXAM_EXERCISES.length} ej.
          </span>
        </button>
      </div>

      {subSection === 'final-0107' ? (
        <FinalExamView onMasteredCountChange={setFinalMasteredCount} />
      ) : (
        <>
      {/* Cabecera + Barra de Progreso */}
      <section className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-[var(--accent-sky)]">
              <BookOpen className="w-4 h-4" />
              <span>Biblioteca Teórica & Machete UB</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-bold font-display">
              Los 6 ejes de Probabilidad y Estadística
            </h2>
            <p className="text-sm text-[var(--text-secondary)] max-w-2xl">
              Intuición directa, fórmulas listas para el pizarrón, guion para defender en voz alta y alertas sobre las trampas más frecuentes de cátedra.
            </p>

            {/* Toggle Modo Lectura vs Modo Autoevaluación Oral + Canal Kleiner */}
            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <div
                role="group"
                aria-label="Modo de estudio de teoría"
                className="inline-flex flex-wrap items-center gap-1.5 p-1 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)]"
              >
                <button
                  type="button"
                  onClick={() => setStudyMode('reading')}
                  aria-pressed={studyMode === 'reading'}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                    studyMode === 'reading'
                      ? 'bg-[var(--accent-sky)] text-[#0B0D0F] font-semibold'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>Modo Lectura</span>
                </button>
                <button
                  type="button"
                  onClick={() => setStudyMode('oral')}
                  aria-pressed={studyMode === 'oral'}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                    studyMode === 'oral'
                      ? 'bg-[var(--accent-amber)] text-[#0B0D0F] font-semibold'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Mic className="w-3.5 h-3.5" />
                  <span>Modo Autoevaluación Oral</span>
                </button>
              </div>

              <a
                href={KLEINER_CHANNEL_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--accent-rose)]/45 transition-colors"
              >
                <Video className="w-3.5 h-3.5 text-[var(--accent-rose)]" />
                <span>Canal completo de Kleiner (YouTube)</span>
                <ExternalLink className="w-3 h-3 opacity-75" />
              </a>
            </div>
          </div>

          <div className="min-w-[240px] p-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] space-y-2.5">
            <div className="flex items-center justify-between text-xs font-mono">
              <span className="text-[var(--text-secondary)]">Temas repasados</span>
              <span className="text-[var(--accent-emerald)] font-bold">
                {reviewedCount}/{totalCount} ({progressPct}%)
              </span>
            </div>
            <div
              role="progressbar"
              aria-valuenow={progressPct}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Progreso de temas teóricos repasados"
              className="h-2 rounded-full bg-[var(--bg-canvas)] overflow-hidden border border-[var(--border-subtle)]"
            >
              <div
                className="h-full bg-[var(--accent-emerald)] transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
            <div className="grid grid-cols-2 gap-2 pt-0.5 text-[11px] font-mono">
              <div className="flex items-center justify-between px-2 py-1 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-subtle)]">
                <span className="text-[var(--text-secondary)] flex items-center gap-1">
                  <Video className="w-3 h-3 text-[var(--accent-rose)] shrink-0" />
                  <span>Videos vistos</span>
                </span>
                <strong className="text-[var(--text-primary)]">{watchedVideos.length}</strong>
              </div>
              <div className="flex items-center justify-between px-2 py-1 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-subtle)]">
                <span className="text-[var(--text-secondary)] flex items-center gap-1">
                  <ClipboardList className="w-3 h-3 text-[var(--accent-sky)] shrink-0" />
                  <span>TP revisados</span>
                </span>
                <strong className="text-[var(--text-primary)]">{reviewedTpExamples.length}</strong>
              </div>
            </div>
            <p className="text-[11px] text-[var(--text-secondary)] flex items-center gap-1">
              <Sparkles className="w-3 h-3 text-[var(--accent-amber)] shrink-0" />
              <span>+10 XP por tema dominado · +5 XP por video o TP.</span>
            </p>
          </div>
        </div>

        {studyMode === 'oral' && (
          <div className="p-3 rounded-xl bg-[var(--accent-amber)]/10 border border-[var(--accent-amber)]/35 flex items-start gap-2.5 text-xs text-[var(--text-primary)]">
            <Mic className="w-4 h-4 text-[var(--accent-amber)] shrink-0 mt-0.5" />
            <span>
              <strong>Modo Autoevaluación Oral activo:</strong> leé el título y las repreguntas del docente, explicá el concepto y el planteo en voz alta, y recién después tocá{' '}
              <strong className="text-[var(--accent-amber)]">“Revelar respuesta y fórmulas”</strong>.
            </span>
          </div>
        )}

        {/* Buscador y Filtros por Eje Temático */}
        <div className="pt-3 border-t border-[var(--border-subtle)] space-y-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative flex-1 min-w-[240px]">
              <Search className="w-4 h-4 text-[var(--text-secondary)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscá tema, fórmula o trampa (ej: Sturges, P80, Bayes, λ, CV)..."
                aria-label="Buscar temas teóricos"
                className="w-full pl-9 pr-9 py-2 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/70 focus:border-[var(--accent-amber)] focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Limpiar búsqueda"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-1.5 text-xs">
              <button
                type="button"
                onClick={expandAllVisible}
                className="px-3 py-2 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                {studyMode === 'oral' ? 'Revelar todo' : 'Expandir todo'}
              </button>
              <button
                type="button"
                onClick={collapseAllVisible}
                className="px-3 py-2 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                {studyMode === 'oral' ? 'Ocultar todo' : 'Contraer todo'}
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1 text-[11px] font-mono text-[var(--text-secondary)] mr-1">
              <Filter className="w-3.5 h-3.5" />
              <span>Eje:</span>
            </span>
            <button
              type="button"
              onClick={() => setSelectedBlock('all')}
              className={`px-2.5 py-1 rounded-md text-xs font-medium border cursor-pointer transition-colors ${
                selectedBlock === 'all'
                  ? 'bg-[var(--accent-amber)] text-[#0B0D0F] border-[var(--accent-amber)] font-semibold'
                  : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:text-[var(--text-primary)]'
              }`}
            >
              Todos ({THEORY_TOPICS.length})
            </button>
            {THEORY_BLOCKS.map((block) => {
              const active = selectedBlock === block.id;
              return (
                <button
                  key={block.id}
                  type="button"
                  onClick={() => setSelectedBlock(block.id)}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium border cursor-pointer transition-colors ${
                    active
                      ? 'bg-[var(--accent-amber)] text-[#0B0D0F] border-[var(--accent-amber)] font-semibold'
                      : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {block.title}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => setOnlyWeak((prev) => !prev)}
              aria-pressed={onlyWeak}
              className={`px-2.5 py-1 rounded-md text-xs font-medium border cursor-pointer transition-colors ${
                onlyWeak
                  ? 'bg-[var(--accent-rose)]/15 text-[var(--accent-rose)] border-[var(--accent-rose)]/50 font-semibold'
                  : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:text-[var(--text-primary)]'
              }`}
            >
              Solo los que me cuestan / no sé ({weakCount})
            </button>
          </div>
        </div>
      </section>

      {/* Sin resultados */}
      {filteredTopics.length === 0 ? (
        <section className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-8 text-center space-y-3">
          <p className="text-sm text-[var(--text-secondary)]">
            {onlyWeak && !searchQuery
              ? 'No tenés temas marcados como “Me cuesta” o “No lo sé” en este filtro.'
              : (
                <>
                  No encontramos temas que coincidan con{' '}
                  <strong className="text-[var(--text-primary)]">"{searchQuery}"</strong>.
                </>
              )}
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setSelectedBlock('all');
              setOnlyWeak(false);
            }}
            className="px-3.5 py-2 rounded-lg text-xs font-medium bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--accent-sky)] hover:border-[var(--accent-sky)] cursor-pointer"
          >
            Mostrar todos los temas
          </button>
        </section>
      ) : (
        <div className="space-y-6">
          {blocksToRender.map((block) => {
            const blockTopics = filteredTopics.filter((t) => t.blockId === block.id);
            if (blockTopics.length === 0) return null;
            return (
              <section key={block.id} className="space-y-3">
                <div className="flex flex-wrap items-baseline justify-between gap-2 px-1">
                  <div>
                    <h3 className="text-base sm:text-lg font-bold font-display text-[var(--text-primary)]">
                      {block.title}
                    </h3>
                    <p className="text-xs text-[var(--text-secondary)]">{block.subtitle}</p>
                  </div>
                  <span className="text-xs font-mono text-[var(--text-secondary)]">
                    {blockTopics.filter((t) => getEffectiveConfidence(t.id) === 'mastered').length}/
                    {blockTopics.length} dominados
                  </span>
                </div>

                <div className="space-y-3">
                  {blockTopics.map((topic) => (
                    <TheoryTopicCard
                      key={topic.id}
                      topic={topic}
                      blockAccent={block.accent}
                      studyMode={studyMode}
                      isExpanded={Boolean(expandedIds[topic.id])}
                      isOralRevealed={Boolean(revealedOralIds[topic.id])}
                      confidence={getEffectiveConfidence(topic.id)}
                      isHighlighted={initialTopicId === topic.id}
                      onToggleExpand={() => toggleExpand(topic.id)}
                      onToggleRevealOral={() => toggleRevealOral(topic.id)}
                      onSetConfidence={(level) => setTopicConfidence(topic.id, level)}
                      onAskTutor={() =>
                        openTutor({
                          title: topic.title,
                          areaId: topic.blockId,
                          summary: topic.intuition,
                          formulaTex: topic.formulas[0]?.tex,
                          oralPitch: topic.oralPitch,
                          oralSteps: topic.oralSteps,
                          pitfall: topic.chairAlerts[0],
                          mode: 'explain',
                        })
                      }
                      onOpenCalculator={
                        topic.calculatorPreset
                          ? () => openCalculatorWithPreset(topic.calculatorPreset!)
                          : undefined
                      }
                      watchedVideos={watchedVideos}
                      reviewedTpExamples={reviewedTpExamples}
                      onToggleVideoWatched={toggleVideoWatched}
                      onToggleTpExampleReviewed={toggleTpExampleReviewed}
                      onOpenSourceModal={setActiveModalSource}
                    />
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      )}

      {activeModalSource && (
        <ApunteViewerModal
          source={activeModalSource}
          onClose={() => setActiveModalSource(null)}
        />
      )}
        </>
      )}
    </div>
  );
}

function TheoryTopicCard({
  topic,
  blockAccent,
  studyMode,
  isExpanded,
  isOralRevealed,
  confidence,
  isHighlighted,
  onToggleExpand,
  onToggleRevealOral,
  onSetConfidence,
  onAskTutor,
  onOpenCalculator,
  watchedVideos,
  reviewedTpExamples,
  onToggleVideoWatched,
  onToggleTpExampleReviewed,
  onOpenSourceModal,
}: {
  topic: TheoryTopic;
  blockAccent: TheoryBlockMeta['accent'];
  studyMode: StudyMode;
  isExpanded: boolean;
  isOralRevealed: boolean;
  confidence: TopicConfidence | undefined;
  isHighlighted: boolean;
  onToggleExpand: () => void;
  onToggleRevealOral: () => void;
  onSetConfidence: (level: TopicConfidence) => void;
  onAskTutor: () => void;
  onOpenCalculator?: () => void;
  watchedVideos: string[];
  reviewedTpExamples: string[];
  onToggleVideoWatched: (youtubeId: string) => void;
  onToggleTpExampleReviewed: (exampleId: string) => void;
  onOpenSourceModal: (source: TheorySourcePage) => void;
}) {
  const [openFollowUps, setOpenFollowUps] = useState<Record<number, boolean>>({});
  const [openMediaBlocks, setOpenMediaBlocks] = useState<{
    sources: boolean;
    tp: boolean;
    videos: boolean;
  }>({ sources: false, tp: false, videos: false });
  const [mountedVideos, setMountedVideos] = useState<Record<string, boolean>>({});

  const toggleMediaBlock = (key: 'sources' | 'tp' | 'videos') => {
    setOpenMediaBlocks((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const toggleMountVideo = (youtubeId: string) => {
    setMountedVideos((prev) => ({ ...prev, [youtubeId]: !prev[youtubeId] }));
  };

  const toggleFollowUp = (idx: number) => {
    setOpenFollowUps((prev) => ({ ...prev, [idx]: !prev[idx] }));
  };

  const showFullBody = studyMode === 'reading' ? isExpanded : isOralRevealed;
  const followUps = topic.oralFollowUps ?? [];
  const activeConfMeta = CONFIDENCE_OPTIONS.find((c) => c.level === confidence);

  return (
    <article
      id={`theory-topic-${topic.id}`}
      className={`rounded-xl bg-[var(--bg-surface)] border transition-colors ${
        isHighlighted
          ? 'border-[var(--accent-amber)]/70'
          : confidence === 'mastered'
          ? 'border-[var(--accent-emerald)]/35'
          : confidence === 'shaky'
          ? 'border-[var(--accent-amber)]/40'
          : confidence === 'unknown'
          ? 'border-[var(--accent-rose)]/40'
          : 'border-[var(--border-subtle)]'
      }`}
    >
      {/* Cabecera colapsable */}
      <div className="p-4 sm:px-5 flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={studyMode === 'reading' ? onToggleExpand : onToggleRevealOral}
          aria-expanded={showFullBody}
          className="flex-1 min-w-[220px] text-left flex items-center gap-3 cursor-pointer group"
        >
          <span className="w-7 h-7 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] flex items-center justify-center text-[var(--text-secondary)] group-hover:text-[var(--text-primary)] shrink-0">
            {showFullBody ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </span>
          <div className="space-y-0.5">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`px-2 py-0.5 rounded text-[11px] font-mono border ${BLOCK_ACCENT_BADGE[blockAccent]}`}
              >
                {topic.badge}
              </span>
              {activeConfMeta && (
                <span
                  className={`px-2 py-0.5 rounded text-[11px] font-mono border ${activeConfMeta.badgeClass}`}
                >
                  {activeConfMeta.label}
                </span>
              )}
            </div>
            <h4 className="text-sm sm:text-base font-semibold font-display text-[var(--text-primary)] group-hover:text-[var(--accent-amber)] transition-colors">
              {topic.title}
            </h4>
          </div>
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onAskTutor}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--accent-sky)] hover:border-[var(--accent-sky)] cursor-pointer transition-colors"
          >
            <Bot className="w-3.5 h-3.5" />
            <span>Explicámelo de otra forma</span>
          </button>

          {onOpenCalculator && (
            <button
              type="button"
              onClick={onOpenCalculator}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--accent-amber)] hover:border-[var(--accent-amber)] cursor-pointer transition-colors"
            >
              <Calculator className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Probar</span>
            </button>
          )}

          <div
            role="group"
            aria-label={`Nivel de dominio de ${topic.title}`}
            className="inline-flex items-center gap-1 p-0.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)]"
          >
            {CONFIDENCE_OPTIONS.map((opt) => {
              const isSelected = confidence === opt.level;
              return (
                <button
                  key={opt.level}
                  type="button"
                  onClick={() => onSetConfidence(opt.level)}
                  aria-pressed={isSelected}
                  className={`px-2 py-1 rounded-md text-[11px] border cursor-pointer transition-colors ${
                    isSelected
                      ? opt.activeClass
                      : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Prompt visible en Modo Autoevaluación Oral antes/después de revelar */}
      {studyMode === 'oral' && (
        <div className="px-4 sm:px-5 pb-4 pt-1 border-t border-[var(--border-subtle)]/60 space-y-3">
          {followUps.length > 0 && (
            <div className="p-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] space-y-2">
              <p className="text-[11px] font-mono uppercase tracking-wider text-[var(--accent-amber)] flex items-center gap-1.5">
                <HelpCircle className="w-3.5 h-3.5" />
                <span>Preguntas de oral para responder en voz alta</span>
              </p>
              <ul className="space-y-1.5 text-xs sm:text-sm text-[var(--text-primary)]">
                {followUps.map((fu, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="font-mono text-[var(--accent-amber)]">{idx + 1}.</span>
                    <span>{fu.question}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <button
            type="button"
            onClick={onToggleRevealOral}
            aria-expanded={isOralRevealed}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold border cursor-pointer transition-colors ${
              isOralRevealed
                ? 'bg-[var(--bg-elevated)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                : 'bg-[var(--accent-amber)] text-[#0B0D0F] border-[var(--accent-amber)] hover:brightness-110'
            }`}
          >
            {isOralRevealed ? (
              <>
                <EyeOff className="w-3.5 h-3.5" />
                <span>Ocultar respuesta y fórmulas</span>
              </>
            ) : (
              <>
                <Eye className="w-3.5 h-3.5" />
                <span>Revelar respuesta y fórmulas</span>
              </>
            )}
          </button>
        </div>
      )}

      {/* Cuerpo expandido / revelado */}
      {showFullBody && (
        <div className="px-4 sm:px-5 pb-5 pt-2 border-t border-[var(--border-subtle)] space-y-4">
          {/* Bloque destacado: Cómo explicarlo en el oral */}
          {(topic.oralPitch || (topic.oralSteps && topic.oralSteps.length > 0) || followUps.length > 0) && (
            <div className="p-4 rounded-xl bg-[var(--accent-amber)]/10 border border-[var(--accent-amber)]/35 space-y-3">
              <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-[var(--accent-amber)]">
                <Mic className="w-4 h-4" />
                <span>Cómo explicarlo en el oral</span>
              </div>

              {topic.oralPitch && (
                <div className="p-3 rounded-lg bg-[var(--bg-surface)]/80 border border-[var(--border-subtle)] space-y-1">
                  <p className="text-[11px] font-mono uppercase tracking-wider text-[var(--text-secondary)]">
                    Guion para decir en voz alta
                  </p>
                  <p className="text-xs sm:text-sm text-[var(--text-primary)] leading-relaxed">
                    {topic.oralPitch}
                  </p>
                </div>
              )}

              {topic.oralSteps && topic.oralSteps.length > 0 && (
                <div className="space-y-1.5">
                  <p className="text-[11px] font-mono uppercase tracking-wider text-[var(--text-secondary)]">
                    Paso a paso en el pizarrón
                  </p>
                  <ol className="space-y-1.5 text-xs sm:text-sm text-[var(--text-primary)]">
                    {topic.oralSteps.map((step, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="font-mono font-bold text-[var(--accent-amber)] shrink-0">
                          {idx + 1}.
                        </span>
                        <span>{step}</span>
                      </li>
                    ))}
                  </ol>
                </div>
              )}

              {followUps.length > 0 && (
                <div className="space-y-2 pt-1">
                  <p className="text-[11px] font-mono uppercase tracking-wider text-[var(--text-secondary)]">
                    Repreguntas típicas de cátedra
                  </p>
                  <div className="space-y-2">
                    {followUps.map((fu, idx) => {
                      const isOpen = Boolean(openFollowUps[idx]);
                      return (
                        <div
                          key={idx}
                          className="rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] overflow-hidden"
                        >
                          <button
                            type="button"
                            onClick={() => toggleFollowUp(idx)}
                            aria-expanded={isOpen}
                            className="w-full px-3.5 py-2.5 text-left flex items-center justify-between gap-2 text-xs sm:text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]/60 cursor-pointer"
                          >
                            <span className="flex items-start gap-2">
                              <HelpCircle className="w-4 h-4 text-[var(--accent-sky)] shrink-0 mt-0.5" />
                              <span>{fu.question}</span>
                            </span>
                            {isOpen ? (
                              <ChevronUp className="w-4 h-4 text-[var(--text-secondary)] shrink-0" />
                            ) : (
                              <ChevronDown className="w-4 h-4 text-[var(--text-secondary)] shrink-0" />
                            )}
                          </button>
                          {isOpen && (
                            <div className="px-3.5 pb-3 pt-2 border-t border-[var(--border-subtle)] space-y-2 text-xs sm:text-sm text-[var(--text-secondary)]">
                              <p className="text-[var(--text-primary)] leading-relaxed">
                                {fu.answer}
                              </p>
                              {fu.tex && <MathFormula block tex={fu.tex} />}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Intuición + Cuándo se usa */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            <div className="p-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] space-y-1.5">
              <p className="text-[11px] font-mono uppercase tracking-wider text-[var(--accent-amber)]">
                Intuición
              </p>
              <p className="text-xs sm:text-sm text-[var(--text-primary)] leading-relaxed">
                {topic.intuition}
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] space-y-1.5">
              <p className="text-[11px] font-mono uppercase tracking-wider text-[var(--accent-sky)]">
                Cuándo se usa
              </p>
              <ul className="space-y-1.5 text-xs sm:text-sm text-[var(--text-secondary)]">
                {topic.whenToUse.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="text-[var(--accent-sky)] font-mono">→</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Fórmulas KaTeX */}
          <div className="space-y-2">
            <p className="text-[11px] font-mono uppercase tracking-wider text-[var(--text-secondary)]">
              Fórmulas clave
            </p>
            <div className="space-y-2">
              {topic.formulas.map((f, idx) => (
                <div
                  key={idx}
                  className="p-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)]"
                >
                  <p className="text-[11px] font-mono text-[var(--text-secondary)] mb-1">
                    {f.label}
                  </p>
                  <MathFormula block tex={f.tex} />
                </div>
              ))}
            </div>
          </div>

          {/* Ilustración SVG Didáctica del Método Gráfico de Diagonales para la Moda */}
          {topic.visualAid === 'histogram-mode-diagonals' && <HistogramModeDiagonalsSvg />}

          {/* Checklist de Hoja de Examen + Alertas de Cátedra */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            <div className="p-3.5 rounded-xl bg-[var(--accent-emerald)]/10 border border-[var(--accent-emerald)]/30 space-y-2">
              <h5 className="text-xs font-mono uppercase tracking-wider text-[var(--accent-emerald)] flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Checklist de hoja de examen</span>
              </h5>
              <ul className="space-y-1.5 text-xs text-[var(--text-primary)]">
                {topic.examChecklist.map((step, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="font-mono text-[var(--accent-emerald)]">
                      {idx + 1}.
                    </span>
                    <span>{step}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="p-3.5 rounded-xl bg-[var(--accent-rose)]/10 border border-[var(--accent-rose)]/30 space-y-2">
              <h5 className="text-xs font-mono uppercase tracking-wider text-[var(--accent-rose)] flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5" />
                <span>Alertas de cátedra (trampas)</span>
              </h5>
              <ul className="space-y-1.5 text-xs text-[var(--text-primary)]">
                {topic.chairAlerts.map((alert, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="font-mono text-[var(--accent-rose)]">!</span>
                    <span>{alert}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Bloque colapsable: Apunte original (fotos / páginas) */}
          {topic.sourcePages && topic.sourcePages.length > 0 && (
            <CollapsibleMediaBlock
              title="Apunte original (fotos / páginas)"
              count={topic.sourcePages.length}
              isOpen={openMediaBlocks.sources}
              onToggle={() => toggleMediaBlock('sources')}
              icon={<FileText className="w-4 h-4 text-[var(--accent-sky)] shrink-0" />}
            >
              <div className="space-y-2">
                {topic.sourcePages.map((sp, idx) => {
                  const pdfUrl = buildApuntePdfUrl(sp.file, sp.page);
                  return (
                    <div
                      key={`${sp.file}-${sp.page}-${idx}`}
                      className="p-3 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-2.5"
                    >
                      <div className="flex items-center gap-2 min-w-[200px]">
                        {sp.imageSrc ? (
                          <ImageIcon className="w-4 h-4 text-[var(--accent-amber)] shrink-0" />
                        ) : (
                          <FileText className="w-4 h-4 text-[var(--accent-sky)] shrink-0" />
                        )}
                        <div>
                          <p className="text-xs sm:text-sm font-medium text-[var(--text-primary)]">
                            {sp.label}
                          </p>
                          <p className="text-[11px] font-mono text-[var(--text-secondary)]">
                            {sp.file === 'teoria' ? 'Teoría compañera' : 'TP Resueltos'} · pág.{' '}
                            {sp.page}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onOpenSourceModal(sp)}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-[var(--accent-sky)]/15 border border-[var(--accent-sky)]/40 text-[var(--accent-sky)] hover:bg-[var(--accent-sky)]/25 cursor-pointer transition-colors"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>{sp.imageSrc ? 'Ver foto en modal' : 'Ver en modal'}</span>
                        </button>
                        <a
                          href={pdfUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
                        >
                          <span>Abrir PDF pág. {sp.page}</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>
                    </div>
                  );
                })}
              </div>
            </CollapsibleMediaBlock>
          )}

          {/* Bloque colapsable: Ejercicios resueltos del TP */}
          {topic.tpExamples && topic.tpExamples.length > 0 && (
            <CollapsibleMediaBlock
              title="Ejercicios resueltos del TP"
              count={topic.tpExamples.length}
              isOpen={openMediaBlocks.tp}
              onToggle={() => toggleMediaBlock('tp')}
              icon={<ClipboardList className="w-4 h-4 text-[var(--accent-emerald)] shrink-0" />}
            >
              <div className="space-y-3">
                {topic.tpExamples.map((ex) => {
                  const isReviewed = reviewedTpExamples.includes(ex.id);
                  const tpPdfUrl = buildApuntePdfUrl('tp', ex.page);
                  return (
                    <div
                      key={ex.id}
                      className={`p-3.5 rounded-lg border space-y-2.5 ${
                        isReviewed
                          ? 'bg-[var(--accent-emerald)]/5 border-[var(--accent-emerald)]/35'
                          : 'bg-[var(--bg-surface)] border-[var(--border-subtle)]'
                      }`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="space-y-0.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="px-2 py-0.5 rounded text-[11px] font-mono bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--accent-amber)]">
                              {ex.code}
                            </span>
                            <h6 className="text-xs sm:text-sm font-semibold text-[var(--text-primary)]">
                              {ex.title}
                            </h6>
                          </div>
                          <p className="text-xs text-[var(--text-secondary)] leading-relaxed pt-1">
                            {ex.summary}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => onToggleTpExampleReviewed(ex.id)}
                          aria-pressed={isReviewed}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border cursor-pointer transition-colors shrink-0 ${
                            isReviewed
                              ? 'bg-[var(--accent-emerald)]/15 border-[var(--accent-emerald)]/45 text-[var(--accent-emerald)] font-semibold'
                              : 'bg-[var(--bg-elevated)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                          }`}
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Revisado</span>
                        </button>
                      </div>

                      {ex.formulaTex && <MathFormula block tex={ex.formulaTex} />}

                      {ex.alertNote && (
                        <div className="p-2.5 rounded-lg bg-[var(--accent-amber)]/10 border border-[var(--accent-amber)]/35 flex items-start gap-2 text-xs text-[var(--text-primary)]">
                          <AlertTriangle className="w-3.5 h-3.5 text-[var(--accent-amber)] shrink-0 mt-0.5" />
                          <span>{ex.alertNote}</span>
                        </div>
                      )}

                      <div className="flex flex-wrap items-center gap-2 pt-0.5">
                        <button
                          type="button"
                          onClick={() =>
                            onOpenSourceModal({
                              file: 'tp',
                              page: ex.page,
                              label: `${ex.code} — ${ex.title}`,
                            })
                          }
                          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-[var(--accent-sky)]/15 border border-[var(--accent-sky)]/40 text-[var(--accent-sky)] hover:bg-[var(--accent-sky)]/25 cursor-pointer transition-colors"
                        >
                          <FileText className="w-3.5 h-3.5" />
                          <span>Ver resolución en TP (pág. {ex.page})</span>
                        </button>
                        <a
                          href={tpPdfUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[11px] font-mono text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                        >
                          <span>Abrir en pestaña</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>
                    </div>
                  );
                })}
              </div>
            </CollapsibleMediaBlock>
          )}

          {/* Bloque colapsable: Video-clase de Kleiner (YouTube) */}
          {topic.videoResources && topic.videoResources.length > 0 && (
            <CollapsibleMediaBlock
              title="Video-clase de Kleiner (YouTube)"
              count={topic.videoResources.length}
              isOpen={openMediaBlocks.videos}
              onToggle={() => toggleMediaBlock('videos')}
              icon={<Video className="w-4 h-4 text-[var(--accent-rose)] shrink-0" />}
            >
              <div className="space-y-3">
                {topic.videoResources.map((video) => {
                  const isWatched = watchedVideos.includes(video.youtubeId);
                  const isMounted = Boolean(mountedVideos[video.youtubeId]);
                  return (
                    <div
                      key={video.youtubeId}
                      className={`p-3.5 rounded-lg border space-y-3 ${
                        isWatched
                          ? 'bg-[var(--accent-emerald)]/5 border-[var(--accent-emerald)]/35'
                          : 'bg-[var(--bg-surface)] border-[var(--border-subtle)]'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-xs sm:text-sm font-medium text-[var(--text-primary)]">
                          {video.title}
                        </p>

                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => toggleMountVideo(video.youtubeId)}
                            aria-expanded={isMounted}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-[var(--accent-rose)]/15 border border-[var(--accent-rose)]/40 text-[var(--accent-rose)] hover:bg-[var(--accent-rose)]/25 cursor-pointer transition-colors"
                          >
                            <Play className="w-3.5 h-3.5" />
                            <span>{isMounted ? 'Ocultar video' : 'Ver video acá'}</span>
                          </button>

                          <a
                            href={video.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
                          >
                            <span>Abrir en YouTube</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>

                          <button
                            type="button"
                            onClick={() => onToggleVideoWatched(video.youtubeId)}
                            aria-pressed={isWatched}
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border cursor-pointer transition-colors ${
                              isWatched
                                ? 'bg-[var(--accent-emerald)]/15 border-[var(--accent-emerald)]/45 text-[var(--accent-emerald)] font-semibold'
                                : 'bg-[var(--bg-elevated)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                            }`}
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Visto</span>
                          </button>
                        </div>
                      </div>

                      {isMounted && (
                        <iframe
                          src={`https://www.youtube.com/embed/${video.youtubeId}`}
                          title={video.title}
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                          allowFullScreen
                          className="w-full aspect-video rounded-lg border border-[var(--border-subtle)]"
                        />
                      )}
                    </div>
                  );
                })}
              </div>
            </CollapsibleMediaBlock>
          )}
        </div>
      )}
    </article>
  );
}

function HistogramModeDiagonalsSvg() {
  return (
    <div className="p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-mono uppercase tracking-wider text-[var(--accent-sky)]">
          Método gráfico de diagonales en el histograma (Moda)
        </p>
        <span className="text-[11px] font-mono text-[var(--text-secondary)]">
          Intersección de diagonales = Mo analítica
        </span>
      </div>

      <div className="overflow-x-auto">
        <svg
          viewBox="0 0 380 225"
          className="w-full max-w-md mx-auto block"
          role="img"
          aria-label="Ilustración del método gráfico de diagonales en un histograma para hallar la Moda"
        >
          <line x1="36" y1="24" x2="36" y2="190" stroke="rgba(255,255,255,0.28)" strokeWidth="1.2" />
          <line x1="36" y1="190" x2="352" y2="190" stroke="rgba(255,255,255,0.28)" strokeWidth="1.2" />
          <text x="18" y="32" fill="#9CA3AF" fontSize="10" fontFamily="JetBrains Mono, monospace">
            fᵢ
          </text>

          <rect
            x="60"
            y="115"
            width="80"
            height="75"
            fill="rgba(56, 189, 248, 0.14)"
            stroke="#38BDF8"
            strokeWidth="1.2"
          />
          <text x="88" y="156" fill="#9CA3AF" fontSize="10" fontFamily="JetBrains Mono, monospace">
            fᵢ₋₁
          </text>

          <rect
            x="140"
            y="55"
            width="100"
            height="135"
            fill="rgba(245, 158, 11, 0.16)"
            stroke="#F59E0B"
            strokeWidth="1.5"
          />

          <rect
            x="240"
            y="100"
            width="80"
            height="90"
            fill="rgba(56, 189, 248, 0.14)"
            stroke="#38BDF8"
            strokeWidth="1.2"
          />
          <text x="270" y="150" fill="#9CA3AF" fontSize="10" fontFamily="JetBrains Mono, monospace">
            fᵢ₊₁
          </text>

          <text x="115" y="88" fill="#10B981" fontSize="10" fontFamily="JetBrains Mono, monospace">
            Δ₁
          </text>
          <text x="246" y="80" fill="#10B981" fontSize="10" fontFamily="JetBrains Mono, monospace">
            Δ₂
          </text>

          <line x1="140" y1="55" x2="240" y2="100" stroke="#38BDF8" strokeWidth="1.8" />
          <line x1="140" y1="115" x2="240" y2="55" stroke="#10B981" strokeWidth="1.8" />

          <line
            x1="197.1"
            y1="80.7"
            x2="197.1"
            y2="190"
            stroke="#F43F5E"
            strokeWidth="1.5"
            strokeDasharray="4 3"
          />
          <circle cx="197.1" cy="80.7" r="4" fill="#F43F5E" />

          <text x="134" y="206" fill="#9CA3AF" fontSize="10" fontFamily="JetBrains Mono, monospace">
            Lᵢ
          </text>
          <text x="190" y="208" fill="#F43F5E" fontSize="11" fontWeight="bold" fontFamily="JetBrains Mono, monospace">
            Mo
          </text>
          <text x="234" y="206" fill="#9CA3AF" fontSize="10" fontFamily="JetBrains Mono, monospace">
            Lₛ
          </text>
        </svg>
      </div>

      <p className="text-xs text-[var(--text-secondary)]">
        Trazás una diagonal desde el vértice superior izquierdo de la barra modal hasta el vértice superior de la barra siguiente, y otra desde el vértice superior derecho hasta la barra anterior. Al bajar verticalmente desde el cruce obtenés <strong className="text-[var(--text-primary)]">Mo</strong>.
      </p>
    </div>
  );
}

function CollapsibleMediaBlock({
  title,
  count,
  isOpen,
  onToggle,
  icon,
  children,
}: {
  title: string;
  count: number;
  isOpen: boolean;
  onToggle: () => void;
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] overflow-hidden">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={isOpen}
        className="w-full px-4 py-3 text-left flex items-center justify-between gap-2 hover:bg-[var(--bg-surface)]/50 cursor-pointer transition-colors"
      >
        <span className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-[var(--text-primary)]">
          {icon}
          <span>{title}</span>
          <span className="px-1.5 py-0.5 rounded text-[11px] font-mono bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--text-secondary)]">
            {count}
          </span>
        </span>
        {isOpen ? (
          <ChevronUp className="w-4 h-4 text-[var(--text-secondary)] shrink-0" />
        ) : (
          <ChevronDown className="w-4 h-4 text-[var(--text-secondary)] shrink-0" />
        )}
      </button>
      {isOpen && (
        <div className="px-4 pb-4 pt-2 border-t border-[var(--border-subtle)]">{children}</div>
      )}
    </div>
  );
}

function ApunteViewerModal({
  source,
  onClose,
}: {
  source: TheorySourcePage;
  onClose: () => void;
}) {
  const [zoom, setZoom] = useState(100);

  useEffect(() => {
    setZoom(100);
  }, [source]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const pdfUrl = buildApuntePdfUrl(source.file, source.page);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={source.label}
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm p-3 sm:p-6 flex items-center justify-center"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-5xl rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] shadow-2xl overflow-hidden flex flex-col max-h-[92vh]"
      >
        <div className="px-4 py-3 border-b border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-2 bg-[var(--bg-elevated)]">
          <div className="min-w-0">
            <h3 className="text-sm sm:text-base font-semibold text-[var(--text-primary)] truncate">
              {source.label}
            </h3>
            <p className="text-[11px] font-mono text-[var(--text-secondary)]">
              {source.file === 'teoria' ? 'Apunte Teoría Compañera' : 'TP Resueltos'} · pág.{' '}
              {source.page}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {source.imageSrc && (
              <div className="inline-flex items-center gap-1 px-1.5 py-1 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs font-mono">
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.max(50, z - 25))}
                  aria-label="Alejar imagen"
                  className="p-1 rounded hover:bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  <ZoomOut className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setZoom(100)}
                  aria-label="Restablecer zoom al 100%"
                  className="px-1.5 py-0.5 rounded hover:bg-[var(--bg-elevated)] text-[var(--text-primary)] cursor-pointer inline-flex items-center gap-1"
                >
                  <RotateCcw className="w-3 h-3 text-[var(--text-secondary)]" />
                  <span>{zoom}%</span>
                </button>
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.min(250, z + 25))}
                  aria-label="Acercar imagen"
                  className="p-1 rounded hover:bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  <ZoomIn className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            <a
              href={pdfUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
            >
              <span>Abrir PDF pág. {source.page}</span>
              <ExternalLink className="w-3 h-3" />
            </a>

            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar visor"
              className="p-1.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-3 sm:p-4 overflow-auto flex-1 bg-[var(--bg-canvas)]">
          {source.imageSrc ? (
            <div className="min-h-full flex items-center justify-center overflow-auto">
              <img
                src={source.imageSrc}
                alt={source.label}
                style={zoom === 100 ? undefined : { width: `${zoom}%`, maxWidth: 'none' }}
                className={
                  zoom === 100
                    ? 'max-w-full max-h-[70vh] object-contain rounded-lg border border-[var(--border-subtle)]'
                    : 'rounded-lg border border-[var(--border-subtle)]'
                }
              />
            </div>
          ) : (
            <iframe
              src={pdfUrl}
              title={source.label}
              className="w-full h-[70vh] rounded-lg border border-[var(--border-subtle)] bg-white"
            />
          )}
        </div>
      </div>
    </div>
  );
}
