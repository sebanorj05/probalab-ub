import { useEffect, useState } from 'react';
import {
  ClipboardCheck,
  Crosshair,
  Flame,
  Layers,
  Mic,
  Radar,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Trophy,
} from 'lucide-react';
import { MANDATORY_TRAPS } from '../../data/arenaData';
import type { OralBlock } from '../../data/oralData';
import { useProgress } from '../../store/progressStore';
import { OralDefenseGame } from './OralDefenseGame';
import { ModelRadarGame } from './ModelRadarGame';
import { TrapHunterGame } from './TrapHunterGame';
import { SetupBuilderGame } from './SetupBuilderGame';
import { PrePaperSimulator } from './PrePaperSimulator';

export type ArenaMode = 'oral' | 'radar' | 'traps' | 'setup' | 'prepaper';

export interface ArenaViewProps {
  initialMode?: ArenaMode;
  initialOralBlock?: OralBlock | 'all';
  initialOralReviewOnly?: boolean;
}

const ARENA_MODES: {
  id: ArenaMode;
  title: string;
  subtitle: string;
  badge?: string;
  icon: typeof Radar;
}[] = [
  {
    id: 'oral',
    title: 'Defensa Oral',
    subtitle: '25 flashcards FI-UB cátedra Kleiner',
    badge: 'Ideal Oral',
    icon: Mic,
  },
  {
    id: 'radar',
    title: 'Radar de Modelos',
    subtitle: 'Speedrun x3.0 → x1.0 (24 casos)',
    icon: Radar,
  },
  {
    id: 'traps',
    title: 'Cazador de Trampas',
    subtitle: '7 trampas obligatorias de cátedra',
    icon: Crosshair,
  },
  {
    id: 'setup',
    title: 'Armá el Planteo',
    subtitle: 'Bayes y 2 etapas sin cuentas largas',
    icon: Layers,
  },
  {
    id: 'prepaper',
    title: 'Modo Pre-Papel',
    subtitle: 'Tandas de 5 ejes + Calculadora',
    icon: ClipboardCheck,
  },
];

export function ArenaView({
  initialMode,
  initialOralBlock,
  initialOralReviewOnly,
}: ArenaViewProps = {}) {
  const [activeMode, setActiveMode] = useState<ArenaMode>(initialMode ?? 'oral');
  const { streak, bestStreak, xp, masteredTraps, completedSimulations } =
    useProgress();

  useEffect(() => {
    if (initialMode !== undefined) {
      setActiveMode(initialMode);
    }
  }, [initialMode]);

  const masteredCount = MANDATORY_TRAPS.filter((t) =>
    masteredTraps.includes(t.id)
  ).length;

  return (
    <div className="space-y-6">
      {/* Encabezado y KPIs de progreso */}
      <section className="p-5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-[var(--accent-amber)]/15 border border-[var(--accent-amber)]/40 flex items-center justify-center text-[var(--accent-amber)] shrink-0">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl font-bold font-display">
                Arena Anti-Trampas
              </h2>
              <p className="text-sm text-[var(--text-secondary)]">
                Entrená el ojo clínico antes de agarrar la calculadora: detectá el modelo, cazá errores de cátedra y armá planteos limpios.
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="p-3 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] flex items-center gap-3">
            <Flame className="w-4 h-4 text-[var(--accent-amber)] shrink-0" />
            <div>
              <p className="text-[11px] text-[var(--text-secondary)]">Racha / Mejor</p>
              <p className="text-sm font-bold font-mono">
                <span className="text-[var(--accent-amber)]">{streak}</span>
                <span className="text-[var(--text-secondary)]"> / {bestStreak}</span>
              </p>
            </div>
          </div>

          <div className="p-3 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] flex items-center gap-3">
            <Sparkles className="w-4 h-4 text-[var(--accent-emerald)] shrink-0" />
            <div>
              <p className="text-[11px] text-[var(--text-secondary)]">XP Total</p>
              <p className="text-sm font-bold font-mono text-[var(--accent-emerald)]">
                {xp} XP
              </p>
            </div>
          </div>

          <div className="p-3 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] flex items-center gap-3">
            <ShieldCheck className="w-4 h-4 text-[var(--accent-sky)] shrink-0" />
            <div>
              <p className="text-[11px] text-[var(--text-secondary)]">Trampas dominadas</p>
              <p className="text-sm font-bold font-mono text-[var(--accent-sky)]">
                {masteredCount} / {MANDATORY_TRAPS.length}
              </p>
            </div>
          </div>

          <div className="p-3 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] flex items-center gap-3">
            <Trophy className="w-4 h-4 text-[var(--accent-amber)] shrink-0" />
            <div>
              <p className="text-[11px] text-[var(--text-secondary)]">Simulaciones</p>
              <p className="text-sm font-bold font-mono text-[var(--text-primary)]">
                {completedSimulations} tandas
              </p>
            </div>
          </div>
        </div>

        {/* Selector de los 5 modos */}
        <div
          role="tablist"
          aria-label="Minijuegos de Arena Anti-Trampas"
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5"
        >
          {ARENA_MODES.map((mode) => {
            const Icon = mode.icon;
            const active = activeMode === mode.id;
            return (
              <button
                key={mode.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveMode(mode.id)}
                className={`text-left p-3.5 rounded-xl border transition cursor-pointer flex items-start gap-3 ${
                  active
                    ? 'bg-[var(--accent-amber)]/15 border-[var(--accent-amber)] text-[var(--text-primary)]'
                    : 'bg-[var(--bg-elevated)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--accent-amber)]/40'
                }`}
              >
                <Icon
                  className={`w-5 h-5 shrink-0 mt-0.5 ${
                    active ? 'text-[var(--accent-amber)]' : 'text-[var(--text-secondary)]'
                  }`}
                />
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className={`text-sm font-bold font-display ${
                        active ? 'text-[var(--accent-amber)]' : 'text-[var(--text-primary)]'
                      }`}
                    >
                      {mode.title}
                    </span>
                    {mode.badge && (
                      <span className="px-1.5 py-0.5 rounded text-[10px] font-mono bg-[var(--accent-emerald)]/15 text-[var(--accent-emerald)] border border-[var(--accent-emerald)]/35">
                        {mode.badge}
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-[var(--text-secondary)] mt-0.5">
                    {mode.subtitle}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Panel del minijuego activo */}
      <section className="p-5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)]">
        {activeMode === 'oral' && (
          <OralDefenseGame
            initialBlockFilter={initialOralBlock}
            initialOnlyNeedsReview={initialOralReviewOnly}
          />
        )}
        {activeMode === 'radar' && <ModelRadarGame />}
        {activeMode === 'traps' && <TrapHunterGame />}
        {activeMode === 'setup' && <SetupBuilderGame />}
        {activeMode === 'prepaper' && <PrePaperSimulator />}
      </section>
    </div>
  );
}
