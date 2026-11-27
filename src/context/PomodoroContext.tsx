import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';

export type PomodoroMode = 'focus' | 'shortBreak' | 'longBreak';
export type PomodoroPresetId = 'classic' | 'deep' | 'oral';

export interface PomodoroSettings {
  focusMinutes: number;
  shortBreakMinutes: number;
  longBreakMinutes: number;
  cyclesBeforeLongBreak: number;
  autoStartBreak: boolean;
  autoStartFocus: boolean;
  soundEnabled: boolean;
  sessionGoal: string;
}

export interface PomodoroDailyStats {
  dateKey: string;
  completedPomodoros: number;
  focusedMinutes: number;
}

export interface PomodoroPresetDefinition {
  id: PomodoroPresetId;
  label: string;
  badge: string;
  description: string;
  focusMinutes: number;
  shortBreakMinutes: number;
  longBreakMinutes: number;
}

export const POMODORO_STORAGE_KEY = 'probalab_ub_pomodoro_v1';

export const DEFAULT_POMODORO_SETTINGS: PomodoroSettings = {
  focusMinutes: 25,
  shortBreakMinutes: 5,
  longBreakMinutes: 15,
  cyclesBeforeLongBreak: 4,
  autoStartBreak: false,
  autoStartFocus: false,
  soundEnabled: true,
  sessionGoal: '',
};

export const POMODORO_MODE_LABELS: Record<PomodoroMode, string> = {
  focus: 'Estudio',
  shortBreak: 'Descanso corto',
  longBreak: 'Descanso largo',
};

export const POMODORO_PRESETS: Record<PomodoroPresetId, PomodoroPresetDefinition> = {
  classic: {
    id: 'classic',
    label: 'Clásico',
    badge: '25 / 5 / 15',
    description: 'Ritmo equilibrado para teoría y práctica de guía',
    focusMinutes: 25,
    shortBreakMinutes: 5,
    longBreakMinutes: 15,
  },
  deep: {
    id: 'deep',
    label: 'Bloque profundo',
    badge: '50 / 10 / 20',
    description: 'Simulacros escritos, integrales y ejercicios encadenados',
    focusMinutes: 50,
    shortBreakMinutes: 10,
    longBreakMinutes: 20,
  },
  oral: {
    id: 'oral',
    label: 'Sprint oral',
    badge: '15 / 3 / 10',
    description: 'Rondas ágiles de defensa oral y repaso activo',
    focusMinutes: 15,
    shortBreakMinutes: 3,
    longBreakMinutes: 10,
  },
};

interface PomodoroPersistedState {
  settings: PomodoroSettings;
  dailyStats: PomodoroDailyStats;
  mode: PomodoroMode;
  isRunning: boolean;
  targetEndTime: number | null;
  remainingMs: number;
  blockTotalMs: number;
  cycleCompletedCount: number;
}

export interface PomodoroContextValue {
  mode: PomodoroMode;
  modeLabel: string;
  isRunning: boolean;
  isPausedMidBlock: boolean;
  remainingSeconds: number;
  totalSeconds: number;
  progressFraction: number;
  formattedTime: string;
  cycleCompletedCount: number;
  settings: PomodoroSettings;
  dailyStats: PomodoroDailyStats;
  activePresetId: PomodoroPresetId | null;
  startTimer: () => void;
  pauseTimer: () => void;
  toggleTimer: () => void;
  resetTimer: () => void;
  skipBlock: () => void;
  selectMode: (nextMode: PomodoroMode) => void;
  applyPreset: (presetId: PomodoroPresetId) => void;
  updateSettings: (patch: Partial<PomodoroSettings>) => void;
  restoreDefaultSettings: () => void;
  playTestSound: () => void;
}

function clampInt(value: unknown, min: number, max: number, fallback: number): number {
  const num = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, Math.round(num)));
}

export function sanitizePomodoroSettings(
  raw?: Partial<PomodoroSettings> | null
): PomodoroSettings {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_POMODORO_SETTINGS };
  }
  return {
    focusMinutes: clampInt(
      raw.focusMinutes,
      1,
      120,
      DEFAULT_POMODORO_SETTINGS.focusMinutes
    ),
    shortBreakMinutes: clampInt(
      raw.shortBreakMinutes,
      1,
      60,
      DEFAULT_POMODORO_SETTINGS.shortBreakMinutes
    ),
    longBreakMinutes: clampInt(
      raw.longBreakMinutes,
      1,
      60,
      DEFAULT_POMODORO_SETTINGS.longBreakMinutes
    ),
    cyclesBeforeLongBreak: clampInt(
      raw.cyclesBeforeLongBreak,
      1,
      8,
      DEFAULT_POMODORO_SETTINGS.cyclesBeforeLongBreak
    ),
    autoStartBreak:
      typeof raw.autoStartBreak === 'boolean'
        ? raw.autoStartBreak
        : DEFAULT_POMODORO_SETTINGS.autoStartBreak,
    autoStartFocus:
      typeof raw.autoStartFocus === 'boolean'
        ? raw.autoStartFocus
        : DEFAULT_POMODORO_SETTINGS.autoStartFocus,
    soundEnabled:
      typeof raw.soundEnabled === 'boolean'
        ? raw.soundEnabled
        : DEFAULT_POMODORO_SETTINGS.soundEnabled,
    sessionGoal:
      typeof raw.sessionGoal === 'string'
        ? raw.sessionGoal.slice(0, 160)
        : DEFAULT_POMODORO_SETTINGS.sessionGoal,
  };
}

function getTodayDateKey(timestamp = Date.now()): string {
  const d = new Date(timestamp);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function getModeDurationMs(mode: PomodoroMode, settings: PomodoroSettings): number {
  switch (mode) {
    case 'focus':
      return settings.focusMinutes * 60_000;
    case 'shortBreak':
      return settings.shortBreakMinutes * 60_000;
    case 'longBreak':
      return settings.longBreakMinutes * 60_000;
  }
}

export function formatPomodoroTime(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function computeNextTransition(
  currentMode: PomodoroMode,
  currentCycleCount: number,
  cyclesBeforeLongBreak: number
): { nextMode: PomodoroMode; nextCycleCount: number } {
  if (currentMode === 'focus') {
    const updatedCount = currentCycleCount + 1;
    if (updatedCount >= cyclesBeforeLongBreak) {
      return { nextMode: 'longBreak', nextCycleCount: cyclesBeforeLongBreak };
    }
    return { nextMode: 'shortBreak', nextCycleCount: updatedCount };
  }
  if (currentMode === 'longBreak') {
    return { nextMode: 'focus', nextCycleCount: 0 };
  }
  return {
    nextMode: 'focus',
    nextCycleCount:
      currentCycleCount >= cyclesBeforeLongBreak ? 0 : currentCycleCount,
  };
}

let sharedAudioContext: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedAudioContext || sharedAudioContext.state === 'closed') {
    sharedAudioContext = new AudioCtx();
  }
  return sharedAudioContext;
}

/**
 * Genera una campana armónica suave de dos notas con envolvente ADSR
 * usando Web Audio API pura (sin archivos externos ni clics de fase).
 */
export function playGentleBellChime(completedMode: PomodoroMode = 'focus'): void {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }

    const baseNow = ctx.currentTime + 0.01;
    // Estudio completado: quinta justa ascendente cálida (Do5 -> Sol5)
    // Descanso completado: cuarta luminosa para retomar foco (Mi5 -> La5)
    const notes =
      completedMode === 'focus'
        ? [
            { freq: 523.25, delay: 0, duration: 1.35, peak: 0.14 },
            { freq: 783.99, delay: 0.21, duration: 1.55, peak: 0.12 },
          ]
        : [
            { freq: 659.25, delay: 0, duration: 1.15, peak: 0.12 },
            { freq: 880.0, delay: 0.19, duration: 1.35, peak: 0.11 },
          ];

    for (const note of notes) {
      const start = baseNow + note.delay;
      const end = start + note.duration;

      const masterGain = ctx.createGain();
      masterGain.gain.setValueAtTime(0.0001, start);
      masterGain.gain.linearRampToValueAtTime(note.peak, start + 0.025);
      masterGain.gain.exponentialRampToValueAtTime(0.0001, end);
      masterGain.connect(ctx.destination);

      const fundamental = ctx.createOscillator();
      fundamental.type = 'sine';
      fundamental.frequency.setValueAtTime(note.freq, start);
      fundamental.connect(masterGain);

      // Armónico suave una octava arriba para timbre de campana cristalina
      const harmonicGain = ctx.createGain();
      harmonicGain.gain.setValueAtTime(0.0001, start);
      harmonicGain.gain.linearRampToValueAtTime(note.peak * 0.22, start + 0.02);
      harmonicGain.gain.exponentialRampToValueAtTime(0.0001, start + note.duration * 0.65);
      harmonicGain.connect(ctx.destination);

      const overtone = ctx.createOscillator();
      overtone.type = 'triangle';
      overtone.frequency.setValueAtTime(note.freq * 2, start);
      overtone.connect(harmonicGain);

      fundamental.start(start);
      overtone.start(start);
      fundamental.stop(end + 0.03);
      overtone.stop(end + 0.03);
    }
  } catch {
    // Silenciar si el navegador bloquea Web Audio antes de interacción del usuario
  }
}

function loadInitialState(): PomodoroPersistedState {
  const now = Date.now();
  const todayKey = getTodayDateKey(now);
  const defaultFocusMs = getModeDurationMs('focus', DEFAULT_POMODORO_SETTINGS);

  const fallback: PomodoroPersistedState = {
    settings: { ...DEFAULT_POMODORO_SETTINGS },
    dailyStats: {
      dateKey: todayKey,
      completedPomodoros: 0,
      focusedMinutes: 0,
    },
    mode: 'focus',
    isRunning: false,
    targetEndTime: null,
    remainingMs: defaultFocusMs,
    blockTotalMs: defaultFocusMs,
    cycleCompletedCount: 0,
  };

  if (typeof window === 'undefined') return fallback;

  try {
    const rawStr = window.localStorage.getItem(POMODORO_STORAGE_KEY);
    if (!rawStr) return fallback;
    const parsed = JSON.parse(rawStr) as Partial<PomodoroPersistedState>;
    const settings = sanitizePomodoroSettings(parsed.settings);

    const mode: PomodoroMode =
      parsed.mode === 'focus' ||
      parsed.mode === 'shortBreak' ||
      parsed.mode === 'longBreak'
        ? parsed.mode
        : 'focus';

    const savedStats = parsed.dailyStats;
    let dailyStats: PomodoroDailyStats =
      savedStats &&
      typeof savedStats === 'object' &&
      savedStats.dateKey === todayKey
        ? {
            dateKey: todayKey,
            completedPomodoros: clampInt(savedStats.completedPomodoros, 0, 500, 0),
            focusedMinutes: clampInt(savedStats.focusedMinutes, 0, 10_000, 0),
          }
        : {
            dateKey: todayKey,
            completedPomodoros: 0,
            focusedMinutes: 0,
          };

    const configuredDurationMs = getModeDurationMs(mode, settings);
    const savedBlockTotalMs =
      typeof parsed.blockTotalMs === 'number' && parsed.blockTotalMs >= 60_000
        ? parsed.blockTotalMs
        : configuredDurationMs;

    let cycleCompletedCount = clampInt(
      parsed.cycleCompletedCount,
      0,
      settings.cyclesBeforeLongBreak,
      0
    );

    if (
      parsed.isRunning === true &&
      typeof parsed.targetEndTime === 'number' &&
      Number.isFinite(parsed.targetEndTime)
    ) {
      if (parsed.targetEndTime > now) {
        return {
          settings,
          dailyStats,
          mode,
          isRunning: true,
          targetEndTime: parsed.targetEndTime,
          remainingMs: Math.max(1000, parsed.targetEndTime - now),
          blockTotalMs: savedBlockTotalMs,
          cycleCompletedCount,
        };
      }

      // El bloque terminó mientras la pestaña estaba cerrada
      if (mode === 'focus' && savedStats?.dateKey === todayKey) {
        const completedMinutes = Math.max(1, Math.round(savedBlockTotalMs / 60_000));
        dailyStats = {
          dateKey: todayKey,
          completedPomodoros: dailyStats.completedPomodoros + 1,
          focusedMinutes: dailyStats.focusedMinutes + completedMinutes,
        };
      }
      const { nextMode, nextCycleCount } = computeNextTransition(
        mode,
        cycleCompletedCount,
        settings.cyclesBeforeLongBreak
      );
      const nextDurationMs = getModeDurationMs(nextMode, settings);
      return {
        settings,
        dailyStats,
        mode: nextMode,
        isRunning: false,
        targetEndTime: null,
        remainingMs: nextDurationMs,
        blockTotalMs: nextDurationMs,
        cycleCompletedCount: nextCycleCount,
      };
    }

    const savedRemainingMs =
      typeof parsed.remainingMs === 'number' &&
      Number.isFinite(parsed.remainingMs) &&
      parsed.remainingMs > 0
        ? Math.min(savedBlockTotalMs, parsed.remainingMs)
        : configuredDurationMs;

    if (mode !== 'longBreak' && cycleCompletedCount >= settings.cyclesBeforeLongBreak) {
      cycleCompletedCount = 0;
    }

    return {
      settings,
      dailyStats,
      mode,
      isRunning: false,
      targetEndTime: null,
      remainingMs: savedRemainingMs,
      blockTotalMs: savedBlockTotalMs,
      cycleCompletedCount,
    };
  } catch {
    return fallback;
  }
}

const PomodoroContext = createContext<PomodoroContextValue | null>(null);

export function PomodoroProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<PomodoroPersistedState>(loadInitialState);
  const [now, setNow] = useState<number>(() => Date.now());

  const originalTitleRef = useRef<string>(
    typeof document !== 'undefined' && document.title
      ? document.title
      : 'ProbaLab UB — Probabilidad y Estadística'
  );
  const lastCompletedTargetRef = useRef<number | null>(null);

  // Persistencia aislada en probalab_ub_pomodoro_v1
  useEffect(() => {
    try {
      window.localStorage.setItem(POMODORO_STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignorar errores de almacenamiento (modo privado o cuota)
    }
  }, [state]);

  // Reloj basado en timestamps reales (Date.now()) inmune al throttling de pestañas en segundo plano
  useEffect(() => {
    if (!state.isRunning) return;

    const syncClock = () => {
      setNow(Date.now());
    };

    syncClock();
    const intervalId = window.setInterval(syncClock, 250);
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        syncClock();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [state.isRunning]);

  // Renovación automática de fecha si cruza la medianoche estando en reposo o al volver a la pestaña
  useEffect(() => {
    const checkDateRollover = () => {
      const todayKey = getTodayDateKey();
      setState((prev) => {
        if (prev.dailyStats.dateKey === todayKey) return prev;
        return {
          ...prev,
          dailyStats: {
            dateKey: todayKey,
            completedPomodoros: 0,
            focusedMinutes: 0,
          },
        };
      });
    };

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        checkDateRollover();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, []);

  // Detección exacta de fin de bloque
  useEffect(() => {
    if (
      !state.isRunning ||
      state.targetEndTime === null ||
      now < state.targetEndTime
    ) {
      return;
    }
    if (lastCompletedTargetRef.current === state.targetEndTime) {
      return;
    }
    lastCompletedTargetRef.current = state.targetEndTime;

    if (state.settings.soundEnabled) {
      playGentleBellChime(state.mode);
    }

    const completionTime = Date.now();
    const todayKey = getTodayDateKey(completionTime);

    setState((prev) => {
      const baseStats =
        prev.dailyStats.dateKey === todayKey
          ? prev.dailyStats
          : { dateKey: todayKey, completedPomodoros: 0, focusedMinutes: 0 };

      const completedMinutes = Math.max(1, Math.round(prev.blockTotalMs / 60_000));
      const nextStats: PomodoroDailyStats =
        prev.mode === 'focus'
          ? {
              dateKey: todayKey,
              completedPomodoros: baseStats.completedPomodoros + 1,
              focusedMinutes: baseStats.focusedMinutes + completedMinutes,
            }
          : baseStats;

      const { nextMode, nextCycleCount } = computeNextTransition(
        prev.mode,
        prev.cycleCompletedCount,
        prev.settings.cyclesBeforeLongBreak
      );
      const nextDurationMs = getModeDurationMs(nextMode, prev.settings);
      const shouldAutoStart =
        nextMode === 'focus'
          ? prev.settings.autoStartFocus
          : prev.settings.autoStartBreak;

      return {
        ...prev,
        dailyStats: nextStats,
        mode: nextMode,
        cycleCompletedCount: nextCycleCount,
        blockTotalMs: nextDurationMs,
        remainingMs: nextDurationMs,
        isRunning: shouldAutoStart,
        targetEndTime: shouldAutoStart ? completionTime + nextDurationMs : null,
      };
    });
    setNow(completionTime);
  }, [
    now,
    state.isRunning,
    state.targetEndTime,
    state.mode,
    state.settings.soundEnabled,
  ]);

  const effectiveRemainingMs =
    state.isRunning && state.targetEndTime !== null
      ? Math.max(0, state.targetEndTime - now)
      : state.remainingMs;

  const totalSeconds = Math.max(1, Math.round(state.blockTotalMs / 1000));
  const remainingSeconds = Math.min(
    totalSeconds,
    Math.max(0, Math.ceil(effectiveRemainingMs / 1000))
  );
  const formattedTime = formatPomodoroTime(remainingSeconds);
  const modeLabel = POMODORO_MODE_LABELS[state.mode];

  // Sincronización con document.title mientras corre y restauración al pausar/reiniciar
  useEffect(() => {
    if (typeof document === 'undefined') return;
    if (state.isRunning) {
      document.title = `${formattedTime} · ${modeLabel} | ProbaLab UB`;
    } else {
      document.title = originalTitleRef.current;
    }
  }, [state.isRunning, formattedTime, modeLabel]);

  useEffect(() => {
    const savedOriginal = originalTitleRef.current;
    return () => {
      if (typeof document !== 'undefined') {
        document.title = savedOriginal;
      }
    };
  }, []);

  const startTimer = useCallback(() => {
    // Desbloquear contexto de audio en el gesto del usuario si corresponde
    try {
      const ctx = getAudioContext();
      if (ctx && ctx.state === 'suspended') {
        void ctx.resume();
      }
    } catch {
      // Ignorar
    }

    const startNow = Date.now();
    lastCompletedTargetRef.current = null;
    setNow(startNow);
    setState((prev) => {
      if (prev.isRunning) return prev;
      const durationToRun =
        prev.remainingMs > 0
          ? prev.remainingMs
          : getModeDurationMs(prev.mode, prev.settings);
      return {
        ...prev,
        isRunning: true,
        remainingMs: durationToRun,
        targetEndTime: startNow + durationToRun,
      };
    });
  }, []);

  const pauseTimer = useCallback(() => {
    const pauseNow = Date.now();
    setNow(pauseNow);
    setState((prev) => {
      if (!prev.isRunning) return prev;
      const leftMs =
        prev.targetEndTime !== null
          ? Math.max(1000, prev.targetEndTime - pauseNow)
          : prev.remainingMs;
      return {
        ...prev,
        isRunning: false,
        targetEndTime: null,
        remainingMs: leftMs,
      };
    });
  }, []);

  const toggleTimer = useCallback(() => {
    const clickNow = Date.now();
    try {
      const ctx = getAudioContext();
      if (ctx && ctx.state === 'suspended') {
        void ctx.resume();
      }
    } catch {
      // Ignorar
    }

    lastCompletedTargetRef.current = null;
    setNow(clickNow);
    setState((prev) => {
      if (prev.isRunning) {
        const leftMs =
          prev.targetEndTime !== null
            ? Math.max(1000, prev.targetEndTime - clickNow)
            : prev.remainingMs;
        return {
          ...prev,
          isRunning: false,
          targetEndTime: null,
          remainingMs: leftMs,
        };
      }
      const durationToRun =
        prev.remainingMs > 0
          ? prev.remainingMs
          : getModeDurationMs(prev.mode, prev.settings);
      return {
        ...prev,
        isRunning: true,
        remainingMs: durationToRun,
        targetEndTime: clickNow + durationToRun,
      };
    });
  }, []);

  const resetTimer = useCallback(() => {
    lastCompletedTargetRef.current = null;
    setNow(Date.now());
    setState((prev) => {
      const fullMs = getModeDurationMs(prev.mode, prev.settings);
      return {
        ...prev,
        isRunning: false,
        targetEndTime: null,
        remainingMs: fullMs,
        blockTotalMs: fullMs,
      };
    });
  }, []);

  const skipBlock = useCallback(() => {
    lastCompletedTargetRef.current = null;
    setNow(Date.now());
    setState((prev) => {
      const { nextMode, nextCycleCount } = computeNextTransition(
        prev.mode,
        prev.cycleCompletedCount,
        prev.settings.cyclesBeforeLongBreak
      );
      const nextDurationMs = getModeDurationMs(nextMode, prev.settings);
      return {
        ...prev,
        mode: nextMode,
        cycleCompletedCount: nextCycleCount,
        isRunning: false,
        targetEndTime: null,
        remainingMs: nextDurationMs,
        blockTotalMs: nextDurationMs,
      };
    });
  }, []);

  const selectMode = useCallback((nextMode: PomodoroMode) => {
    lastCompletedTargetRef.current = null;
    setNow(Date.now());
    setState((prev) => {
      const nextDurationMs = getModeDurationMs(nextMode, prev.settings);
      const nextCycleCount =
        nextMode !== 'longBreak' &&
        prev.cycleCompletedCount >= prev.settings.cyclesBeforeLongBreak
          ? 0
          : prev.cycleCompletedCount;
      return {
        ...prev,
        mode: nextMode,
        cycleCompletedCount: nextCycleCount,
        isRunning: false,
        targetEndTime: null,
        remainingMs: nextDurationMs,
        blockTotalMs: nextDurationMs,
      };
    });
  }, []);

  const applyPreset = useCallback((presetId: PomodoroPresetId) => {
    const preset = POMODORO_PRESETS[presetId];
    if (!preset) return;
    lastCompletedTargetRef.current = null;
    setNow(Date.now());
    setState((prev) => {
      const nextSettings: PomodoroSettings = {
        ...prev.settings,
        focusMinutes: preset.focusMinutes,
        shortBreakMinutes: preset.shortBreakMinutes,
        longBreakMinutes: preset.longBreakMinutes,
      };
      const nextDurationMs = getModeDurationMs(prev.mode, nextSettings);
      return {
        ...prev,
        settings: nextSettings,
        isRunning: false,
        targetEndTime: null,
        remainingMs: nextDurationMs,
        blockTotalMs: nextDurationMs,
      };
    });
  }, []);

  const updateSettings = useCallback((patch: Partial<PomodoroSettings>) => {
    setState((prev) => {
      const nextSettings = sanitizePomodoroSettings({
        ...prev.settings,
        ...patch,
      });
      const nextModeDurationMs = getModeDurationMs(prev.mode, nextSettings);
      const wasIdleFullBlock =
        !prev.isRunning && prev.remainingMs === prev.blockTotalMs;

      const adjustedCycleCount =
        prev.mode === 'longBreak'
          ? Math.min(prev.cycleCompletedCount, nextSettings.cyclesBeforeLongBreak)
          : Math.min(
              prev.cycleCompletedCount,
              Math.max(0, nextSettings.cyclesBeforeLongBreak - 1)
            );

      return {
        ...prev,
        settings: nextSettings,
        cycleCompletedCount: adjustedCycleCount,
        blockTotalMs: wasIdleFullBlock ? nextModeDurationMs : prev.blockTotalMs,
        remainingMs: wasIdleFullBlock ? nextModeDurationMs : prev.remainingMs,
      };
    });
  }, []);

  const restoreDefaultSettings = useCallback(() => {
    lastCompletedTargetRef.current = null;
    setNow(Date.now());
    setState((prev) => {
      const nextSettings: PomodoroSettings = {
        ...DEFAULT_POMODORO_SETTINGS,
        // Preservar objetivo escrito para no borrar notas del estudiante accidentalmente
        sessionGoal: prev.settings.sessionGoal,
      };
      const nextDurationMs = getModeDurationMs(prev.mode, nextSettings);
      const wasIdleFullBlock =
        !prev.isRunning && prev.remainingMs === prev.blockTotalMs;

      const adjustedCycleCount =
        prev.mode === 'longBreak'
          ? Math.min(prev.cycleCompletedCount, nextSettings.cyclesBeforeLongBreak)
          : Math.min(
              prev.cycleCompletedCount,
              Math.max(0, nextSettings.cyclesBeforeLongBreak - 1)
            );

      return {
        ...prev,
        settings: nextSettings,
        cycleCompletedCount: adjustedCycleCount,
        blockTotalMs: wasIdleFullBlock ? nextDurationMs : prev.blockTotalMs,
        remainingMs: wasIdleFullBlock ? nextDurationMs : prev.remainingMs,
      };
    });
  }, []);

  const playTestSound = useCallback(() => {
    playGentleBellChime(state.mode);
  }, [state.mode]);

  const activePresetId = useMemo<PomodoroPresetId | null>(() => {
    const { focusMinutes, shortBreakMinutes, longBreakMinutes } = state.settings;
    for (const preset of Object.values(POMODORO_PRESETS)) {
      if (
        preset.focusMinutes === focusMinutes &&
        preset.shortBreakMinutes === shortBreakMinutes &&
        preset.longBreakMinutes === longBreakMinutes
      ) {
        return preset.id;
      }
    }
    return null;
  }, [
    state.settings.focusMinutes,
    state.settings.shortBreakMinutes,
    state.settings.longBreakMinutes,
  ]);

  const isPausedMidBlock =
    !state.isRunning && remainingSeconds > 0 && remainingSeconds < totalSeconds;

  const progressFraction =
    state.blockTotalMs > 0
      ? Math.min(1, Math.max(0, 1 - effectiveRemainingMs / state.blockTotalMs))
      : 0;

  const contextValue = useMemo<PomodoroContextValue>(
    () => ({
      mode: state.mode,
      modeLabel,
      isRunning: state.isRunning,
      isPausedMidBlock,
      remainingSeconds,
      totalSeconds,
      progressFraction,
      formattedTime,
      cycleCompletedCount: state.cycleCompletedCount,
      settings: state.settings,
      dailyStats: state.dailyStats,
      activePresetId,
      startTimer,
      pauseTimer,
      toggleTimer,
      resetTimer,
      skipBlock,
      selectMode,
      applyPreset,
      updateSettings,
      restoreDefaultSettings,
      playTestSound,
    }),
    [
      state.mode,
      modeLabel,
      state.isRunning,
      isPausedMidBlock,
      remainingSeconds,
      totalSeconds,
      progressFraction,
      formattedTime,
      state.cycleCompletedCount,
      state.settings,
      state.dailyStats,
      activePresetId,
      startTimer,
      pauseTimer,
      toggleTimer,
      resetTimer,
      skipBlock,
      selectMode,
      applyPreset,
      updateSettings,
      restoreDefaultSettings,
      playTestSound,
    ]
  );

  return (
    <PomodoroContext.Provider value={contextValue}>
      {children}
    </PomodoroContext.Provider>
  );
}

export function usePomodoro(): PomodoroContextValue {
  const ctx = useContext(PomodoroContext);
  if (!ctx) {
    throw new Error('usePomodoro debe usarse dentro de PomodoroProvider');
  }
  return ctx;
}
