import { useEffect, useId, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Coffee,
  Flame,
  Minus,
  Pause,
  Play,
  Plus,
  RotateCcw,
  SkipForward,
  SlidersHorizontal,
  Sparkles,
  Target,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import {
  DEFAULT_POMODORO_SETTINGS,
  POMODORO_MODE_LABELS,
  POMODORO_PRESETS,
  usePomodoro,
  type PomodoroMode,
  type PomodoroPresetId,
} from '../../context/PomodoroContext';

interface ModeVisualTheme {
  accentVar: string;
  accentHex: string;
  glowRgba: string;
  badgeClasses: string;
  tabActiveClasses: string;
  primaryBtnClasses: string;
  dotClasses: string;
  ringTrackHex: string;
  shortHint: string;
}

const MODE_THEMES: Record<PomodoroMode, ModeVisualTheme> = {
  focus: {
    accentVar: 'var(--accent-amber)',
    accentHex: '#F59E0B',
    glowRgba: 'rgba(245, 158, 11, 0.13)',
    badgeClasses:
      'bg-[var(--accent-amber)]/15 text-[var(--accent-amber)] border-[var(--accent-amber)]/35',
    tabActiveClasses:
      'bg-[var(--accent-amber)]/15 text-[var(--accent-amber)] border-[var(--accent-amber)]/45 shadow-[inset_0_1px_0_rgba(245,158,11,0.2)]',
    primaryBtnClasses:
      'bg-[var(--accent-amber)] text-[#0B0D0F] hover:brightness-110 shadow-[0_8px_24px_-6px_rgba(245,158,11,0.45)]',
    dotClasses: 'bg-[var(--accent-amber)]',
    ringTrackHex: 'rgba(245, 158, 11, 0.10)',
    shortHint: 'Foco profundo sin distracciones',
  },
  shortBreak: {
    accentVar: 'var(--accent-emerald)',
    accentHex: '#10B981',
    glowRgba: 'rgba(16, 185, 129, 0.13)',
    badgeClasses:
      'bg-[var(--accent-emerald)]/15 text-[var(--accent-emerald)] border-[var(--accent-emerald)]/35',
    tabActiveClasses:
      'bg-[var(--accent-emerald)]/15 text-[var(--accent-emerald)] border-[var(--accent-emerald)]/45 shadow-[inset_0_1px_0_rgba(16,185,129,0.2)]',
    primaryBtnClasses:
      'bg-[var(--accent-emerald)] text-[#0B0D0F] hover:brightness-110 shadow-[0_8px_24px_-6px_rgba(16,185,129,0.45)]',
    dotClasses: 'bg-[var(--accent-emerald)]',
    ringTrackHex: 'rgba(16, 185, 129, 0.10)',
    shortHint: 'Soltá la vista, hidratate y respirá',
  },
  longBreak: {
    accentVar: 'var(--accent-sky)',
    accentHex: '#38BDF8',
    glowRgba: 'rgba(56, 189, 248, 0.13)',
    badgeClasses:
      'bg-[var(--accent-sky)]/15 text-[var(--accent-sky)] border-[var(--accent-sky)]/35',
    tabActiveClasses:
      'bg-[var(--accent-sky)]/15 text-[var(--accent-sky)] border-[var(--accent-sky)]/45 shadow-[inset_0_1px_0_rgba(56,189,248,0.2)]',
    primaryBtnClasses:
      'bg-[var(--accent-sky)] text-[#0B0D0F] hover:brightness-110 shadow-[0_8px_24px_-6px_rgba(56,189,248,0.45)]',
    dotClasses: 'bg-[var(--accent-sky)]',
    ringTrackHex: 'rgba(56, 189, 248, 0.10)',
    shortHint: 'Recuperación completa tras cerrar ronda',
  },
};

const QUICK_GOAL_SUGGESTIONS = [
  'Bayes y Probabilidad Total',
  'Binomial vs Hipergeométrica',
  'Normal y estandarización Z',
  'Defensa oral (Kleiner)',
];

function formatFocusedTotal(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const hrs = Math.floor(minutes / 60);
  const rem = minutes % 60;
  return rem === 0 ? `${hrs} h` : `${hrs} h ${rem} m`;
}

interface NumberStepperFieldProps {
  label: string;
  hint: string;
  value: number;
  min: number;
  max: number;
  unit?: string;
  onChange: (next: number) => void;
}

function NumberStepperField({
  label,
  hint,
  value,
  min,
  max,
  unit = 'min',
  onChange,
}: NumberStepperFieldProps) {
  const inputId = useId();
  const [draft, setDraft] = useState<string>(String(value));
  const [isFocused, setIsFocused] = useState(false);

  useEffect(() => {
    if (!isFocused) {
      setDraft(String(value));
    }
  }, [value, isFocused]);

  const commitDraft = (raw: string) => {
    const parsed = Number.parseInt(raw, 10);
    if (!Number.isFinite(parsed)) {
      setDraft(String(value));
      return;
    }
    const clamped = Math.min(max, Math.max(min, parsed));
    setDraft(String(clamped));
    if (clamped !== value) {
      onChange(clamped);
    }
  };

  return (
    <div className="flex items-center justify-between gap-3 py-2.5 border-b border-[var(--border-subtle)] last:border-b-0">
      <div className="min-w-0">
        <label
          htmlFor={inputId}
          className="block text-sm font-medium text-[var(--text-primary)] truncate"
        >
          {label}
        </label>
        <span className="text-[11px] font-mono text-[var(--text-secondary)]">
          {hint}
        </span>
      </div>

      <div className="inline-flex items-center rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-subtle)] p-0.5 shrink-0">
        <button
          type="button"
          onClick={() => onChange(Math.max(min, value - 1))}
          disabled={value <= min}
          aria-label={`Disminuir ${label}`}
          className="w-7 h-7 rounded-md flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] disabled:opacity-35 disabled:pointer-events-none transition-colors cursor-pointer active:translate-y-[1px]"
        >
          <Minus className="w-3.5 h-3.5" />
        </button>

        <div className="flex items-baseline px-1.5">
          <input
            id={inputId}
            type="text"
            inputMode="numeric"
            value={draft}
            onFocus={() => setIsFocused(true)}
            onChange={(e) => {
              const cleaned = e.target.value.replace(/[^\d]/g, '').slice(0, 3);
              setDraft(cleaned);
              const parsed = Number.parseInt(cleaned, 10);
              if (Number.isFinite(parsed) && parsed >= min && parsed <= max) {
                onChange(parsed);
              }
            }}
            onBlur={() => {
              setIsFocused(false);
              commitDraft(draft);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.currentTarget.blur();
              } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                onChange(Math.min(max, value + 1));
              } else if (e.key === 'ArrowDown') {
                e.preventDefault();
                onChange(Math.max(min, value - 1));
              }
            }}
            className="w-10 bg-transparent text-center font-mono tabular-nums text-sm font-semibold text-[var(--text-primary)] focus:outline-none"
          />
          <span className="text-[10px] font-mono text-[var(--text-secondary)] pr-1 select-none">
            {unit}
          </span>
        </div>

        <button
          type="button"
          onClick={() => onChange(Math.min(max, value + 1))}
          disabled={value >= max}
          aria-label={`Aumentar ${label}`}
          className="w-7 h-7 rounded-md flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] disabled:opacity-35 disabled:pointer-events-none transition-colors cursor-pointer active:translate-y-[1px]"
        >
          <Plus className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}

interface ToggleRowProps {
  label: string;
  description: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}

function ToggleRow({ label, description, checked, onChange }: ToggleRowProps) {
  return (
    <div className="flex items-center justify-between gap-3 py-2.5 border-b border-[var(--border-subtle)] last:border-b-0">
      <div className="min-w-0">
        <div className="text-sm font-medium text-[var(--text-primary)]">{label}</div>
        <div className="text-xs text-[var(--text-secondary)] leading-snug">
          {description}
        </div>
      </div>

      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors cursor-pointer ${
          checked
            ? 'bg-[var(--accent-amber)]/25 border-[var(--accent-amber)]/60'
            : 'bg-[var(--bg-canvas)] border-[var(--border-subtle)]'
        }`}
      >
        <span
          className={`inline-block h-4 w-4 rounded-full transition-transform ${
            checked
              ? 'translate-x-5 bg-[var(--accent-amber)] shadow-[0_0_8px_rgba(245,158,11,0.6)]'
              : 'translate-x-1 bg-[var(--text-secondary)]'
          }`}
        />
      </button>
    </div>
  );
}

export function PomodoroView() {
  const {
    mode,
    modeLabel,
    isRunning,
    isPausedMidBlock,
    remainingSeconds,
    totalSeconds,
    progressFraction,
    formattedTime,
    cycleCompletedCount,
    settings,
    dailyStats,
    activePresetId,
    toggleTimer,
    resetTimer,
    skipBlock,
    selectMode,
    applyPreset,
    updateSettings,
    restoreDefaultSettings,
    playTestSound,
  } = usePomodoro();

  const [soundTesting, setSoundTesting] = useState(false);
  const goalInputId = useId();
  const rawGlowId = useId();
  const glowFilterId = `pomodoro-glow-${rawGlowId.replace(/[^a-zA-Z0-9_-]/g, '')}`;

  const theme = MODE_THEMES[mode];

  // Atajo global Espacio en la vista Pomodoro (ignorado al escribir en inputs/textareas)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code !== 'Space' && e.key !== ' ') return;
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;

      const target = e.target as HTMLElement | null;
      const tag = target?.tagName;
      if (
        tag === 'INPUT' ||
        tag === 'TEXTAREA' ||
        tag === 'SELECT' ||
        target?.isContentEditable
      ) {
        return;
      }

      e.preventDefault();
      toggleTimer();
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [toggleTimer]);

  // Geometría del anillo SVG protagonista
  const svgSize = 288;
  const center = svgSize / 2;
  const radius = 118;
  const circumference = 2 * Math.PI * radius;
  const remainingFraction = Math.min(1, Math.max(0, 1 - progressFraction));
  const strokeDashoffset = circumference * (1 - remainingFraction);

  // Punto luminoso en el extremo activo del arco
  const tipAngleRad = (remainingFraction * 360 - 90) * (Math.PI / 180);
  const tipX = center + radius * Math.cos(tipAngleRad);
  const tipY = center + radius * Math.sin(tipAngleRad);

  // Marcas sutiles de cronómetro científico (12 divisiones cada 30°)
  const dialTicks = useMemo(
    () =>
      Array.from({ length: 12 }, (_, idx) => {
        const angle = (idx * 30 - 90) * (Math.PI / 180);
        const isCardinal = idx % 3 === 0;
        const rInner = isCardinal ? 131 : 133;
        const rOuter = 138;
        return {
          idx,
          isCardinal,
          x1: center + rInner * Math.cos(angle),
          y1: center + rInner * Math.sin(angle),
          x2: center + rOuter * Math.cos(angle),
          y2: center + rOuter * Math.sin(angle),
        };
      }),
    [center]
  );

  // Hora estimada de fin mientras el reloj está corriendo
  const estimatedFinishLabel = useMemo(() => {
    if (!isRunning) return null;
    const finishDate = new Date(Date.now() + remainingSeconds * 1000);
    return finishDate.toLocaleTimeString('es-AR', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });
  }, [isRunning, remainingSeconds]);

  const todayFormattedLabel = useMemo(() => {
    try {
      return new Date().toLocaleDateString('es-AR', {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
      });
    } catch {
      return dailyStats.dateKey;
    }
  }, [dailyStats.dateKey]);

  const nextSkipModeLabel = useMemo(() => {
    if (mode === 'focus') {
      return cycleCompletedCount + 1 >= settings.cyclesBeforeLongBreak
        ? POMODORO_MODE_LABELS.longBreak
        : POMODORO_MODE_LABELS.shortBreak;
    }
    return POMODORO_MODE_LABELS.focus;
  }, [mode, cycleCompletedCount, settings.cyclesBeforeLongBreak]);

  const isDefaultConfig =
    settings.focusMinutes === DEFAULT_POMODORO_SETTINGS.focusMinutes &&
    settings.shortBreakMinutes === DEFAULT_POMODORO_SETTINGS.shortBreakMinutes &&
    settings.longBreakMinutes === DEFAULT_POMODORO_SETTINGS.longBreakMinutes &&
    settings.cyclesBeforeLongBreak ===
      DEFAULT_POMODORO_SETTINGS.cyclesBeforeLongBreak &&
    settings.autoStartBreak === DEFAULT_POMODORO_SETTINGS.autoStartBreak &&
    settings.autoStartFocus === DEFAULT_POMODORO_SETTINGS.autoStartFocus &&
    settings.soundEnabled === DEFAULT_POMODORO_SETTINGS.soundEnabled;

  const activeFocusOrdinal = Math.min(
    settings.cyclesBeforeLongBreak,
    cycleCompletedCount + 1
  );

  const handleTestSound = () => {
    playTestSound();
    setSoundTesting(true);
    window.setTimeout(() => {
      setSoundTesting(false);
    }, 850);
  };

  const modeTabs: {
    id: PomodoroMode;
    label: string;
    minutes: number;
    icon: typeof Flame;
  }[] = [
    {
      id: 'focus',
      label: 'Estudio',
      minutes: settings.focusMinutes,
      icon: Flame,
    },
    {
      id: 'shortBreak',
      label: 'Descanso corto',
      minutes: settings.shortBreakMinutes,
      icon: Coffee,
    },
    {
      id: 'longBreak',
      label: 'Descanso largo',
      minutes: settings.longBreakMinutes,
      icon: Sparkles,
    },
  ];

  const statusHeadline = isRunning
    ? 'En curso'
    : isPausedMidBlock
      ? 'En pausa'
      : 'Listo';

  return (
    <div className="space-y-6">
      {/* Encabezado contextual compacto */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-[var(--text-secondary)]">
            <Clock className="w-3.5 h-3.5 text-[var(--accent-amber)]" />
            <span>Cronómetro de Estudio · Segundo Plano Activo</span>
          </div>
          <h2 className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight font-display text-[var(--text-primary)]">
            Laboratorio de Foco Pomodoro
          </h2>
        </div>

        <div className="hidden sm:flex items-center gap-2 text-xs font-mono text-[var(--text-secondary)] bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-lg px-3 py-2">
          <span>Atajo rápido:</span>
          <kbd className="px-2 py-0.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-primary)] font-semibold">
            Espacio
          </kbd>
          <span>pausar / reanudar</span>
        </div>
      </div>

      {/* Grilla Bento asimétrica: Reloj protagonista (7 cols) + Métricas y Configuración (5 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Columna izquierda: Instrumento principal + Objetivo + Presets */}
        <section
          aria-label="Temporizador principal"
          className="lg:col-span-7 relative overflow-hidden rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-5 sm:p-7"
          style={{
            backgroundImage: `radial-gradient(circle at 50% 28%, ${theme.glowRgba}, transparent 64%)`,
          }}
        >
          {/* Selector segmentado de modo */}
          <div
            role="tablist"
            aria-label="Modo del temporizador"
            className="grid grid-cols-3 gap-1.5 p-1.5 rounded-xl bg-[var(--bg-canvas)]/90 border border-[var(--border-subtle)]"
          >
            {modeTabs.map((item) => {
              const Icon = item.icon;
              const selected = mode === item.id;
              const itemTheme = MODE_THEMES[item.id];
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => selectMode(item.id)}
                  className={`flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-2 px-2.5 py-2 rounded-lg text-xs sm:text-sm font-medium border transition-colors cursor-pointer active:translate-y-[1px] ${
                    selected
                      ? itemTheme.tabActiveClasses
                      : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]/60'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{item.label}</span>
                  <span className="font-mono tabular-nums text-[11px] opacity-80">
                    {item.minutes}m
                  </span>
                </button>
              );
            })}
          </div>

          {/* Anillo circular SVG protagonista */}
          <div className="mt-5 sm:mt-6 mb-5 flex flex-col items-center">
            <div className="relative w-[236px] h-[236px] sm:w-[288px] sm:h-[288px] flex items-center justify-center select-none">
              <svg
                viewBox={`0 0 ${svgSize} ${svgSize}`}
                className="w-full h-full overflow-visible"
                aria-hidden="true"
              >
                <defs>
                  <filter
                    id={glowFilterId}
                    x="-20%"
                    y="-20%"
                    width="140%"
                    height="140%"
                  >
                    <feGaussianBlur stdDeviation="3.5" result="blur" />
                    <feMerge>
                      <feMergeNode in="blur" />
                      <feMergeNode in="SourceGraphic" />
                    </feMerge>
                  </filter>
                </defs>

                {/* Marcas de precisión exteriores */}
                {dialTicks.map((tick) => (
                  <line
                    key={tick.idx}
                    x1={tick.x1}
                    y1={tick.y1}
                    x2={tick.x2}
                    y2={tick.y2}
                    stroke={
                      tick.isCardinal
                        ? 'rgba(255, 255, 255, 0.20)'
                        : 'rgba(255, 255, 255, 0.08)'
                    }
                    strokeWidth={tick.isCardinal ? 1.75 : 1}
                    strokeLinecap="round"
                  />
                ))}

                {/* Pista base */}
                <circle
                  cx={center}
                  cy={center}
                  r={radius}
                  fill="none"
                  stroke={theme.ringTrackHex}
                  strokeWidth={9}
                />
                <circle
                  cx={center}
                  cy={center}
                  r={radius}
                  fill="none"
                  stroke="rgba(255, 255, 255, 0.06)"
                  strokeWidth={9}
                />

                {/* Arco de progreso con trazo redondeado */}
                <circle
                  cx={center}
                  cy={center}
                  r={radius}
                  fill="none"
                  stroke={theme.accentHex}
                  strokeWidth={9}
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  transform={`rotate(-90 ${center} ${center})`}
                  filter={`url(#${glowFilterId})`}
                  style={{
                    transition:
                      'stroke-dashoffset 320ms cubic-bezier(0.22, 1, 0.36, 1), stroke 260ms ease',
                  }}
                />

                {/* Marcador luminoso en el borde activo del arco */}
                {remainingFraction > 0.01 && (
                  <circle
                    cx={tipX}
                    cy={tipY}
                    r={5}
                    fill="#F3F4F6"
                    stroke={theme.accentHex}
                    strokeWidth={2.5}
                    style={{
                      transition:
                        'cx 320ms cubic-bezier(0.22, 1, 0.36, 1), cy 320ms cubic-bezier(0.22, 1, 0.36, 1), stroke 260ms ease',
                    }}
                  />
                )}
              </svg>

              {/* Lectura central tabular */}
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-6">
                <div
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[11px] font-mono uppercase tracking-wider ${theme.badgeClasses}`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${theme.dotClasses} ${
                      isRunning ? 'animate-pulse' : 'opacity-75'
                    }`}
                  />
                  <span>
                    {statusHeadline} · {modeLabel}
                  </span>
                </div>

                <div
                  role="timer"
                  aria-live="off"
                  aria-label={`Tiempo restante ${formattedTime} en modo ${modeLabel}`}
                  className="mt-3 font-mono tabular-nums text-5xl sm:text-6xl font-bold tracking-tight text-[var(--text-primary)] leading-none"
                >
                  {formattedTime}
                </div>

                <div className="mt-3 text-xs font-mono tabular-nums text-[var(--text-secondary)]">
                  {mode === 'focus' ? (
                    <span>
                      Bloque {activeFocusOrdinal} de{' '}
                      {settings.cyclesBeforeLongBreak}
                    </span>
                  ) : (
                    <span>{theme.shortHint}</span>
                  )}
                  {estimatedFinishLabel && (
                    <span className="text-[var(--text-primary)]/85">
                      {' '}
                      · Fin {estimatedFinishLabel}
                    </span>
                  )}
                  {!isRunning && isPausedMidBlock && (
                    <span>
                      {' '}
                      · {Math.round(progressFraction * 100)}% completado
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Indicador visual de bloques del ciclo actual */}
            <div className="mt-3 w-full max-w-sm flex flex-col items-center gap-2">
              <div
                className="flex items-center justify-center gap-2 w-full"
                aria-label={`Progreso de ronda: ${cycleCompletedCount} de ${settings.cyclesBeforeLongBreak} bloques completados`}
              >
                {Array.from(
                  { length: settings.cyclesBeforeLongBreak },
                  (_, idx) => {
                    const isCompleted = idx < cycleCompletedCount;
                    const isCurrentFocus =
                      mode === 'focus' && idx === cycleCompletedCount;
                    return (
                      <div
                        key={idx}
                        title={
                          isCompleted
                            ? `Bloque ${idx + 1}: completado`
                            : isCurrentFocus
                              ? `Bloque ${idx + 1}: bloque actual`
                              : `Bloque ${idx + 1}: pendiente`
                        }
                        className={`h-2.5 flex-1 max-w-12 rounded-full transition-colors ${
                          isCompleted
                            ? 'bg-[var(--accent-amber)] shadow-[0_0_10px_rgba(245,158,11,0.35)]'
                            : isCurrentFocus
                              ? 'bg-[var(--accent-amber)]/30 border border-[var(--accent-amber)]/75'
                              : 'bg-[var(--bg-canvas)] border border-[var(--border-subtle)]'
                        }`}
                      />
                    );
                  }
                )}
              </div>
              <p className="text-xs font-mono text-[var(--text-secondary)] text-center">
                {mode === 'longBreak' ? (
                  <span className="text-[var(--accent-sky)]">
                    Ciclo de {settings.cyclesBeforeLongBreak} bloques completado ·
                    Descanso largo activo
                  </span>
                ) : (
                  <span>
                    Ronda actual:{' '}
                    <strong className="text-[var(--text-primary)] tabular-nums">
                      {cycleCompletedCount}/{settings.cyclesBeforeLongBreak}
                    </strong>{' '}
                    bloques antes del descanso largo
                  </span>
                )}
              </p>
            </div>

            {/* Controles principales táctiles */}
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3 w-full">
              <button
                type="button"
                onClick={toggleTimer}
                className={`inline-flex items-center justify-center gap-2.5 px-7 py-3 rounded-xl font-semibold text-sm transition-transform cursor-pointer active:translate-y-[1px] ${theme.primaryBtnClasses}`}
              >
                {isRunning ? (
                  <>
                    <Pause className="w-4 h-4 fill-current" />
                    <span>Pausar</span>
                  </>
                ) : (
                  <>
                    <Play className="w-4 h-4 fill-current" />
                    <span>{isPausedMidBlock ? 'Reanudar' : 'Iniciar'}</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={resetTimer}
                disabled={!isRunning && remainingSeconds === totalSeconds}
                title="Reiniciar el bloque actual desde cero"
                className="inline-flex items-center gap-2 px-4 py-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] hover:border-white/20 text-sm font-medium text-[var(--text-primary)] disabled:opacity-40 disabled:pointer-events-none transition-colors cursor-pointer active:translate-y-[1px]"
              >
                <RotateCcw className="w-4 h-4 text-[var(--text-secondary)]" />
                <span>Reiniciar</span>
              </button>

              <button
                type="button"
                onClick={skipBlock}
                title={`Saltar directamente a ${nextSkipModeLabel}`}
                className="inline-flex items-center gap-2 px-4 py-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] hover:border-white/20 text-sm font-medium text-[var(--text-primary)] transition-colors cursor-pointer active:translate-y-[1px]"
              >
                <SkipForward className="w-4 h-4 text-[var(--text-secondary)]" />
                <span>Saltar bloque</span>
              </button>
            </div>
          </div>

          {/* Objetivo editable de la sesión */}
          <div className="mt-6 pt-5 border-t border-[var(--border-subtle)] space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor={goalInputId}
                className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider text-[var(--text-secondary)]"
              >
                <Target className="w-3.5 h-3.5 text-[var(--accent-amber)]" />
                <span>Objetivo de este bloque</span>
              </label>
              {settings.sessionGoal.trim().length > 0 && (
                <span className="text-[11px] font-mono text-[var(--accent-emerald)]">
                  Guardado
                </span>
              )}
            </div>

            <div className="relative flex items-center">
              <input
                id={goalInputId}
                type="text"
                maxLength={160}
                value={settings.sessionGoal}
                onChange={(e) => updateSettings({ sessionGoal: e.target.value })}
                placeholder="Ej: Repasar Bayes, Hipergeométrica y tarjetas orales..."
                className="w-full rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] focus:border-[var(--accent-amber)]/60 px-3.5 py-2.5 pr-9 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/60 transition-colors focus:outline-none"
              />
              {settings.sessionGoal.length > 0 && (
                <button
                  type="button"
                  onClick={() => updateSettings({ sessionGoal: '' })}
                  aria-label="Limpiar objetivo de la sesión"
                  className="absolute right-2.5 p-1 rounded-md text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] transition-colors cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-mono text-[var(--text-secondary)] mr-1">
                Sugeridos:
              </span>
              {QUICK_GOAL_SUGGESTIONS.map((topic) => {
                const isSelected = settings.sessionGoal === topic;
                return (
                  <button
                    key={topic}
                    type="button"
                    onClick={() => updateSettings({ sessionGoal: topic })}
                    className={`px-2.5 py-1 rounded-md text-xs border transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[var(--accent-amber)]/15 border-[var(--accent-amber)]/45 text-[var(--accent-amber)]'
                        : 'bg-[var(--bg-elevated)]/70 border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {topic}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Presets de 1 clic */}
          <div className="mt-5 pt-5 border-t border-[var(--border-subtle)] space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-wider text-[var(--text-secondary)]">
                <Zap className="w-3.5 h-3.5 text-[var(--accent-amber)]" />
                <span>Presets rápidos (Estudio / Corto / Largo)</span>
              </div>
              {activePresetId === null && (
                <span className="px-2 py-0.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[11px] font-mono text-[var(--accent-sky)]">
                  Personalizado ({settings.focusMinutes}/{settings.shortBreakMinutes}/
                  {settings.longBreakMinutes})
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {(Object.keys(POMODORO_PRESETS) as PomodoroPresetId[]).map(
                (presetKey) => {
                  const preset = POMODORO_PRESETS[presetKey];
                  const isActive = activePresetId === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => applyPreset(preset.id)}
                      className={`text-left p-3 rounded-xl border transition-colors cursor-pointer active:translate-y-[1px] ${
                        isActive
                          ? 'bg-[var(--accent-amber)]/12 border-[var(--accent-amber)]/50'
                          : 'bg-[var(--bg-canvas)]/75 border-[var(--border-subtle)] hover:border-white/20 hover:bg-[var(--bg-elevated)]/60'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`text-sm font-semibold ${
                            isActive
                              ? 'text-[var(--accent-amber)]'
                              : 'text-[var(--text-primary)]'
                          }`}
                        >
                          {preset.label}
                        </span>
                        <span className="font-mono tabular-nums text-xs px-1.5 py-0.5 rounded bg-[var(--bg-elevated)] text-[var(--text-primary)] border border-[var(--border-subtle)]">
                          {preset.badge}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-[var(--text-secondary)] leading-snug">
                        {preset.description}
                      </p>
                    </button>
                  );
                }
              )}
            </div>
          </div>
        </section>

        {/* Columna derecha: Mini-panel de métricas diarias + Panel de personalización */}
        <aside className="lg:col-span-5 space-y-6">
          {/* Mini-panel con las métricas de hoy */}
          <section
            aria-label="Métricas de estudio de hoy"
            className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-5"
          >
            <div className="flex items-center justify-between gap-2 mb-4">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[var(--accent-emerald)]" />
                <h3 className="text-base font-bold font-display text-[var(--text-primary)]">
                  Métricas de hoy
                </h3>
              </div>
              <span className="text-xs font-mono text-[var(--text-secondary)] px-2 py-0.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
                {todayFormattedLabel}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <div className="rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] p-3">
                <div className="text-[11px] font-mono text-[var(--text-secondary)]">
                  Bloques hoy
                </div>
                <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-[var(--accent-amber)]">
                  {dailyStats.completedPomodoros}
                </div>
                <div className="mt-0.5 text-[11px] text-[var(--text-secondary)]">
                  pomodoros
                </div>
              </div>

              <div className="rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] p-3">
                <div className="text-[11px] font-mono text-[var(--text-secondary)]">
                  Foco total
                </div>
                <div className="mt-1 text-xl sm:text-2xl font-bold font-mono tabular-nums text-[var(--accent-emerald)]">
                  {formatFocusedTotal(dailyStats.focusedMinutes)}
                </div>
                <div className="mt-0.5 text-[11px] font-mono tabular-nums text-[var(--text-secondary)]">
                  {dailyStats.focusedMinutes} min acum.
                </div>
              </div>

              <div className="rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] p-3">
                <div className="text-[11px] font-mono text-[var(--text-secondary)]">
                  Ciclo actual
                </div>
                <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-[var(--accent-sky)]">
                  {cycleCompletedCount}/{settings.cyclesBeforeLongBreak}
                </div>
                <div className="mt-0.5 text-[11px] text-[var(--text-secondary)]">
                  hacia d. largo
                </div>
              </div>
            </div>

            {/* Barra compacta de avance del ciclo */}
            <div className="mt-3.5 pt-3 border-t border-[var(--border-subtle)]">
              <div className="flex items-center justify-between text-xs font-mono text-[var(--text-secondary)] mb-1.5">
                <span>Progreso para descanso largo</span>
                <span className="tabular-nums text-[var(--text-primary)]">
                  {Math.round(
                    (cycleCompletedCount / settings.cyclesBeforeLongBreak) * 100
                  )}
                  %
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-[var(--bg-canvas)] border border-[var(--border-subtle)] overflow-hidden">
                <div
                  className="h-full rounded-full bg-[var(--accent-sky)] transition-[width] duration-300"
                  style={{
                    width: `${Math.min(
                      100,
                      (cycleCompletedCount / settings.cyclesBeforeLongBreak) * 100
                    )}%`,
                  }}
                />
              </div>
            </div>
          </section>

          {/* Tarjeta de Personalización */}
          <section
            aria-label="Personalización del Pomodoro"
            className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-5"
          >
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4 text-[var(--accent-amber)]" />
                <h3 className="text-base font-bold font-display text-[var(--text-primary)]">
                  Personalización
                </h3>
              </div>

              <button
                type="button"
                onClick={restoreDefaultSettings}
                disabled={isDefaultConfig}
                title="Restaurar duraciones y opciones originales (25/5/15 · 4 bloques)"
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] hover:border-white/20 text-xs font-mono text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-40 disabled:pointer-events-none transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Restaurar defaults</span>
              </button>
            </div>

            {/* Ajustes numéricos con rango validado */}
            <div className="rounded-xl bg-[var(--bg-elevated)]/45 border border-[var(--border-subtle)] px-3.5 py-1">
              <NumberStepperField
                label="Minutos de estudio"
                hint="Rango 1–120 min (default 25)"
                value={settings.focusMinutes}
                min={1}
                max={120}
                onChange={(val) => updateSettings({ focusMinutes: val })}
              />
              <NumberStepperField
                label="Descanso corto"
                hint="Rango 1–60 min (default 5)"
                value={settings.shortBreakMinutes}
                min={1}
                max={60}
                onChange={(val) => updateSettings({ shortBreakMinutes: val })}
              />
              <NumberStepperField
                label="Descanso largo"
                hint="Rango 1–60 min (default 15)"
                value={settings.longBreakMinutes}
                min={1}
                max={60}
                onChange={(val) => updateSettings({ longBreakMinutes: val })}
              />
              <NumberStepperField
                label="Bloques por ciclo"
                hint="Rango 1–8 antes del descanso largo"
                value={settings.cyclesBeforeLongBreak}
                min={1}
                max={8}
                unit="bloq"
                onChange={(val) => updateSettings({ cyclesBeforeLongBreak: val })}
              />
            </div>

            {/* Toggles de automatización y audio */}
            <div className="mt-3 rounded-xl bg-[var(--bg-elevated)]/45 border border-[var(--border-subtle)] px-3.5 py-1">
              <ToggleRow
                label="Auto-iniciar descansos"
                description="Inicia el descanso automáticamente al cerrar un bloque de estudio."
                checked={settings.autoStartBreak}
                onChange={(val) => updateSettings({ autoStartBreak: val })}
              />
              <ToggleRow
                label="Auto-iniciar estudio"
                description="Arranca el próximo bloque de foco apenas termina un descanso."
                checked={settings.autoStartFocus}
                onChange={(val) => updateSettings({ autoStartFocus: val })}
              />
              <ToggleRow
                label="Campana suave al completar"
                description="Acorde armónico de dos notas generado con Web Audio API."
                checked={settings.soundEnabled}
                onChange={(val) => updateSettings({ soundEnabled: val })}
              />
            </div>

            {/* Pie de prueba de sonido */}
            <div className="mt-4 flex items-center justify-between gap-3 pt-3 border-t border-[var(--border-subtle)]">
              <div className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
                {settings.soundEnabled ? (
                  <Volume2 className="w-4 h-4 text-[var(--accent-emerald)] shrink-0" />
                ) : (
                  <VolumeX className="w-4 h-4 text-[var(--text-secondary)] shrink-0" />
                )}
                <span>
                  {settings.soundEnabled
                    ? 'Aviso sonoro activado'
                    : 'Modo silencioso (solo título de pestaña)'}
                </span>
              </div>

              <button
                type="button"
                onClick={handleTestSound}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] hover:border-[var(--accent-amber)]/50 text-xs font-mono text-[var(--text-primary)] transition-colors cursor-pointer active:translate-y-[1px] shrink-0"
              >
                <Volume2
                  className={`w-3.5 h-3.5 ${
                    soundTesting
                      ? 'text-[var(--accent-amber)] animate-pulse'
                      : 'text-[var(--accent-sky)]'
                  }`}
                />
                <span>{soundTesting ? 'Sonando...' : 'Probar sonido'}</span>
              </button>
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}
