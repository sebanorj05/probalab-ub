import { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Bot,
  BrainCircuit,
  Calculator,
  Cloud,
  CloudOff,
  Compass,
  Flame,
  Loader2,
  Pause,
  Play,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Timer,
} from 'lucide-react';
import type { MainTab, MasteryAreaId } from './types/proba';
import type { OralBlock } from './data/oralData';
import { useProgress } from './store/progressStore';
import { useTutor } from './context/TutorContext';
import {
  PomodoroProvider,
  usePomodoro,
  type PomodoroMode,
} from './context/PomodoroContext';
import { computeGlobalMastery } from './utils/masteryEngine';
import { THEORY_TOPICS, type TheoryBlockId } from './data/theoryData';
import { MANDATORY_TRAPS } from './data/arenaData';
import { MasteryDashboardView } from './components/mastery/MasteryDashboardView';
import { DecisionTreeView } from './components/theory/DecisionTreeView';
import { TheoryLibraryView } from './components/theory/TheoryLibraryView';
import { CalculatorView } from './components/calculator/CalculatorView';
import { CalculatorDrawer } from './components/calculator/CalculatorDrawer';
import { TutorDrawer } from './components/tutor/TutorDrawer';
import { ArenaView, type ArenaMode } from './components/arena/ArenaView';
import { PomodoroView } from './components/pomodoro/PomodoroView';
import { CloudSyncModal } from './components/sync/CloudSyncModal';

const ACTIVE_TAB_STORAGE_KEY = 'probalab_ub_active_tab';

const VALID_MAIN_TABS: ReadonlySet<string> = new Set<MainTab>([
  'mastery',
  'map',
  'theory',
  'calculator',
  'arena',
  'pomodoro',
]);

function loadInitialTab(): MainTab {
  if (typeof window === 'undefined') return 'map';
  try {
    const saved = window.localStorage.getItem(ACTIVE_TAB_STORAGE_KEY);
    if (saved && VALID_MAIN_TABS.has(saved)) {
      return saved as MainTab;
    }
  } catch {
    // Ignorar si localStorage no está disponible
  }
  return 'map';
}

const TABS: {
  id: MainTab;
  label: string;
  mobileLabel: string;
  icon: typeof Compass;
}[] = [
  { id: 'mastery', label: '0) Mi Nivel', mobileLabel: 'Nivel', icon: BrainCircuit },
  { id: 'map', label: '1) Mapa & Selector', mobileLabel: 'Mapa', icon: Compass },
  { id: 'theory', label: '2) Teoría & Machete', mobileLabel: 'Teoría', icon: BookOpen },
  {
    id: 'calculator',
    label: '3) Calculadora Proba',
    mobileLabel: 'Calcula',
    icon: Calculator,
  },
  { id: 'arena', label: '4) Arena Anti-Trampas', mobileLabel: 'Arena', icon: ShieldAlert },
  { id: 'pomodoro', label: 'Pomodoro', mobileLabel: 'Foco', icon: Timer },
];

const HEADER_POMODORO_STYLES: Record<
  PomodoroMode,
  { dot: string; container: string; text: string }
> = {
  focus: {
    dot: 'bg-[var(--accent-amber)]',
    container: 'border-[var(--accent-amber)]/40 bg-[var(--accent-amber)]/10',
    text: 'text-[var(--accent-amber)]',
  },
  shortBreak: {
    dot: 'bg-[var(--accent-emerald)]',
    container: 'border-[var(--accent-emerald)]/40 bg-[var(--accent-emerald)]/10',
    text: 'text-[var(--accent-emerald)]',
  },
  longBreak: {
    dot: 'bg-[var(--accent-sky)]',
    container: 'border-[var(--accent-sky)]/40 bg-[var(--accent-sky)]/10',
    text: 'text-[var(--accent-sky)]',
  },
};

function HeaderPomodoroPill({
  activeTab,
  onOpenPomodoro,
}: {
  activeTab: MainTab;
  onOpenPomodoro: () => void;
}) {
  const {
    mode,
    modeLabel,
    isRunning,
    isPausedMidBlock,
    formattedTime,
    toggleTimer,
  } = usePomodoro();

  if (activeTab === 'pomodoro' || (!isRunning && !isPausedMidBlock)) {
    return null;
  }

  const style = HEADER_POMODORO_STYLES[mode];

  return (
    <div
      className={`inline-flex items-center rounded-lg border text-xs font-mono overflow-hidden transition-colors ${style.container}`}
    >
      <button
        type="button"
        onClick={onOpenPomodoro}
        title={`Volver a Pomodoro (${modeLabel} · ${isRunning ? 'en curso' : 'en pausa'})`}
        className="inline-flex items-center gap-1.5 pl-2.5 pr-2 py-1.5 hover:bg-white/5 transition-colors cursor-pointer"
      >
        <span
          className={`w-2 h-2 rounded-full shrink-0 ${style.dot} ${
            isRunning ? 'animate-pulse' : 'opacity-70'
          }`}
          aria-hidden="true"
        />
        <span className={`tabular-nums font-bold ${style.text}`}>
          {formattedTime}
        </span>
      </button>
      <button
        type="button"
        onClick={toggleTimer}
        aria-label={isRunning ? 'Pausar Pomodoro' : 'Reanudar Pomodoro'}
        title={isRunning ? 'Pausar temporizador' : 'Reanudar temporizador'}
        className={`px-2 py-1.5 border-l border-[var(--border-subtle)] hover:bg-white/10 transition-colors cursor-pointer ${style.text}`}
      >
        {isRunning ? (
          <Pause className="w-3.5 h-3.5 fill-current" />
        ) : (
          <Play className="w-3.5 h-3.5 fill-current" />
        )}
      </button>
    </div>
  );
}

function MobileBottomNav({
  activeTab,
  onSelectTab,
}: {
  activeTab: MainTab;
  onSelectTab: (tab: MainTab) => void;
}) {
  const { isRunning, isPausedMidBlock, mode } = usePomodoro();
  const pomoActive = isRunning || isPausedMidBlock;
  const pomoDotClass = HEADER_POMODORO_STYLES[mode].dot;

  return (
    <nav
      aria-label="Navegación móvil inferior"
      className="md:hidden fixed bottom-0 inset-x-0 z-40 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 backdrop-blur-md pb-[env(safe-area-inset-bottom)]"
    >
      <div className="grid grid-cols-6">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          const showPomoDot = tab.id === 'pomodoro' && pomoActive && !isActive;

          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onSelectTab(tab.id)}
              className={`relative flex flex-col items-center justify-center gap-1 py-2.5 px-1 text-[11px] font-medium transition-colors cursor-pointer ${
                isActive
                  ? 'text-[var(--accent-amber)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {isActive && (
                <span
                  className="absolute top-0 inset-x-3 h-0.5 rounded-b-full bg-[var(--accent-amber)]"
                  aria-hidden="true"
                />
              )}
              <span className="relative">
                <Icon className="w-4 h-4" />
                {showPomoDot && (
                  <span
                    className={`absolute -top-0.5 -right-1 w-2 h-2 rounded-full ${pomoDotClass} ${
                      isRunning ? 'animate-pulse' : ''
                    }`}
                  />
                )}
              </span>
              <span className="truncate max-w-full leading-none">
                {tab.mobileLabel}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}

export function App() {
  const [activeTab, setActiveTab] = useState<MainTab>(loadInitialTab);
  const [isSyncModalOpen, setIsSyncModalOpen] = useState(false);

  useEffect(() => {
    try {
      window.localStorage.setItem(ACTIVE_TAB_STORAGE_KEY, activeTab);
    } catch {
      // Ignorar si localStorage no está disponible
    }
  }, [activeTab]);

  const [selectedTopicId, setSelectedTopicId] = useState<string | null>(null);
  const [theoryBlockFilter, setTheoryBlockFilter] = useState<TheoryBlockId | 'all'>('all');
  const [theoryOnlyWeak, setTheoryOnlyWeak] = useState(false);

  const [arenaInitialMode, setArenaInitialMode] = useState<ArenaMode | undefined>(undefined);
  const [arenaOralBlock, setArenaOralBlock] = useState<OralBlock | 'all' | undefined>(
    undefined
  );
  const [arenaOralReviewOnly, setArenaOralReviewOnly] = useState(false);

  const progress = useProgress();
  const { streak, xp, reviewedTopics, masteredTraps, syncStatus } = progress;
  const { openTutor, hasApiKey } = useTutor();

  const masteryReport = useMemo(() => computeGlobalMastery(progress), [progress]);

  const reviewedCount = THEORY_TOPICS.filter((t) =>
    reviewedTopics.includes(t.id)
  ).length;
  const masteredCount = MANDATORY_TRAPS.filter((t) =>
    masteredTraps.includes(t.id)
  ).length;

  const handleNavigateToTheory = (topicId: string) => {
    setTheoryBlockFilter('all');
    setTheoryOnlyWeak(false);
    setSelectedTopicId(topicId);
    setActiveTab('theory');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectTab = (tabId: MainTab) => {
    if (tabId !== 'theory') {
      setSelectedTopicId(null);
      setTheoryBlockFilter('all');
      setTheoryOnlyWeak(false);
    }
    if (tabId !== 'arena') {
      setArenaInitialMode(undefined);
      setArenaOralBlock(undefined);
      setArenaOralReviewOnly(false);
    }
    setActiveTab(tabId);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleJumpToTheory = (opts: {
    blockId?: MasteryAreaId;
    topicId?: string;
    onlyWeak?: boolean;
  }) => {
    setTheoryBlockFilter(opts.blockId ?? 'all');
    setTheoryOnlyWeak(Boolean(opts.onlyWeak));
    setSelectedTopicId(opts.topicId ?? null);
    setActiveTab('theory');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleJumpToOral = (opts: { block?: OralBlock; onlyReview?: boolean }) => {
    setArenaInitialMode('oral');
    setArenaOralBlock(opts.block ?? 'all');
    setArenaOralReviewOnly(Boolean(opts.onlyReview));
    setActiveTab('arena');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleJumpToArenaMode = (mode: ArenaMode) => {
    setArenaInitialMode(mode);
    setArenaOralBlock('all');
    setArenaOralReviewOnly(false);
    setActiveTab('arena');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <PomodoroProvider>
      <div className="min-h-dvh flex flex-col text-[var(--text-primary)]">
        {/* Header adaptable: compacto de 1 fila en celular, completo en escritorio */}
        <header className="sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/92 backdrop-blur-md">
          <div className="max-w-7xl mx-auto px-3 sm:px-6 py-2.5 sm:py-3 flex items-center justify-between gap-2 sm:gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] flex items-center justify-center text-[var(--accent-amber)] font-mono font-bold text-xs sm:text-sm shrink-0">
                P(X)
              </div>
              <div className="min-w-0">
                <h1 className="text-base sm:text-lg font-bold tracking-tight font-display truncate">
                  ProbaLab <span className="text-[var(--accent-amber)]">UB</span>
                </h1>
                <p className="hidden md:block text-xs text-[var(--text-secondary)]">
                  Laboratorio interactivo de Probabilidad y Estadística
                </p>
              </div>
            </div>

            <div className="flex items-center flex-wrap justify-end gap-1.5 sm:gap-2">
              <HeaderPomodoroPill
                activeTab={activeTab}
                onOpenPomodoro={() => handleSelectTab('pomodoro')}
              />

              <button
                type="button"
                onClick={() => handleSelectTab('mastery')}
                className="flex items-center gap-1 sm:gap-1.5 px-2 sm:px-2.5 py-1.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] hover:border-[var(--accent-sky)]/50 text-xs font-mono transition cursor-pointer"
                title="Abrir tablero Mi Nivel"
              >
                <BrainCircuit className="w-3.5 h-3.5 text-[var(--accent-sky)] shrink-0" />
                <span className="hidden sm:inline text-[var(--text-secondary)]">
                  Nivel:
                </span>
                <strong className="text-[var(--accent-sky)] tabular-nums">
                  {masteryReport.overallLevel === 'Sin datos'
                    ? '—'
                    : `${masteryReport.overallScore}%`}
                </strong>
              </button>

              {/* KPIs extendidos (visibles en escritorio lg+) */}
              <div className="hidden lg:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-xs font-mono">
                <Flame className="w-3.5 h-3.5 text-[var(--accent-amber)]" />
                <span className="text-[var(--text-secondary)]">Racha:</span>
                <strong className="text-[var(--accent-amber)] tabular-nums">{streak}</strong>
              </div>
              <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-xs font-mono">
                <Sparkles className="w-3.5 h-3.5 text-[var(--accent-emerald)]" />
                <span className="text-[var(--text-secondary)]">XP:</span>
                <strong className="text-[var(--accent-emerald)] tabular-nums">{xp}</strong>
              </div>
              <div className="hidden xl:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-xs font-mono">
                <BookOpen className="w-3.5 h-3.5 text-[var(--accent-sky)]" />
                <span className="text-[var(--text-secondary)]">Temas:</span>
                <strong className="text-[var(--accent-sky)] tabular-nums">
                  {reviewedCount}/{THEORY_TOPICS.length}
                </strong>
              </div>
              <div className="hidden xl:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-xs font-mono">
                <ShieldCheck className="w-3.5 h-3.5 text-[var(--accent-rose)]" />
                <span className="text-[var(--text-secondary)]">Trampas:</span>
                <strong className="text-[var(--accent-rose)] tabular-nums">
                  {masteredCount}/{MANDATORY_TRAPS.length}
                </strong>
              </div>

              {/* Botón de Sincronización PC <-> Celular + Código QR */}
              <button
                type="button"
                onClick={() => setIsSyncModalOpen(true)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-mono transition cursor-pointer ${
                  syncStatus === 'synced'
                    ? 'bg-[var(--accent-emerald)]/10 border-[var(--accent-emerald)]/35 text-[var(--accent-emerald)] hover:bg-[var(--accent-emerald)]/20'
                    : syncStatus === 'syncing'
                      ? 'bg-[var(--accent-sky)]/10 border-[var(--accent-sky)]/35 text-[var(--accent-sky)]'
                      : 'bg-[var(--bg-elevated)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
                title="Sincronizar progreso entre computadora y celular (Código QR)"
              >
                {syncStatus === 'syncing' ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                ) : syncStatus === 'synced' ? (
                  <Cloud className="w-3.5 h-3.5 shrink-0" />
                ) : (
                  <CloudOff className="w-3.5 h-3.5 shrink-0" />
                )}
                <span className="hidden md:inline">
                  {syncStatus === 'synced' ? 'PC · Celu OK' : 'Vincular celu'}
                </span>
                <Smartphone className="w-3 h-3 md:hidden shrink-0" />
              </button>

              <button
                type="button"
                onClick={() => openTutor()}
                className="inline-flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-1.5 rounded-lg bg-[var(--accent-sky)]/15 border border-[var(--accent-sky)]/40 hover:bg-[var(--accent-sky)]/25 text-xs font-semibold text-[var(--text-primary)] transition cursor-pointer"
                title={
                  hasApiKey
                    ? 'Tutor IA con Gemini activo'
                    : 'Tutor en modo local/offline (podés cargar tu API Key)'
                }
              >
                <span
                  className={`w-2 h-2 rounded-full shrink-0 ${
                    hasApiKey
                      ? 'bg-[var(--accent-emerald)]'
                      : 'bg-[var(--text-secondary)]/60'
                  }`}
                  aria-hidden="true"
                />
                <Bot className="w-3.5 h-3.5 text-[var(--accent-sky)] shrink-0" />
                <span className="hidden sm:inline">Tutor IA</span>
                <span className="sm:hidden">Tutor</span>
              </button>
            </div>
          </div>

          {/* Navegación principal de escritorio (oculta en celular donde rige la barra inferior) */}
          <nav
            aria-label="Secciones principales"
            className="hidden md:flex max-w-7xl mx-auto px-4 sm:px-6 gap-1 overflow-x-auto"
          >
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => handleSelectTab(tab.id)}
                  className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 whitespace-nowrap transition-colors cursor-pointer ${
                    isActive
                      ? 'border-[var(--accent-amber)] text-[var(--accent-amber)] bg-[var(--bg-elevated)]/50'
                      : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>
        </header>

        {/* Contenido principal con espacio inferior seguro para la barra móvil */}
        <main className="flex-1 max-w-7xl w-full mx-auto px-3.5 sm:px-6 py-4 sm:py-6 pb-28 md:pb-24">
          {activeTab === 'mastery' && (
            <MasteryDashboardView
              onJumpToTheory={handleJumpToTheory}
              onJumpToOral={handleJumpToOral}
              onJumpToArenaMode={handleJumpToArenaMode}
            />
          )}
          {activeTab === 'map' && (
            <DecisionTreeView onNavigateToTheory={handleNavigateToTheory} />
          )}
          {activeTab === 'theory' && (
            <TheoryLibraryView
              initialTopicId={selectedTopicId}
              initialBlockFilter={theoryBlockFilter}
              initialOnlyWeak={theoryOnlyWeak}
            />
          )}
          {activeTab === 'calculator' && <CalculatorView />}
          {activeTab === 'arena' && (
            <ArenaView
              initialMode={arenaInitialMode}
              initialOralBlock={arenaOralBlock}
              initialOralReviewOnly={arenaOralReviewOnly}
            />
          )}
          {activeTab === 'pomodoro' && <PomodoroView />}
        </main>

        {/* Barra de navegación inferior táctil para celulares */}
        <MobileBottomNav activeTab={activeTab} onSelectTab={handleSelectTab} />

        <CalculatorDrawer
          onExpandToTab={() => handleSelectTab('calculator')}
          hideFloatingButton={activeTab === 'calculator' || activeTab === 'pomodoro'}
        />
        <TutorDrawer />
        <CloudSyncModal
          isOpen={isSyncModalOpen}
          onClose={() => setIsSyncModalOpen(false)}
        />
      </div>
    </PomodoroProvider>
  );
}

export default App;
