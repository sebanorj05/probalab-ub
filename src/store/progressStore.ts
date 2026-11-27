import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import type {
  AreaActivityStats,
  MasteryAreaId,
  OralCardStatus,
  ProgressState,
  TopicConfidence,
} from '../types/proba';
import {
  decodeBackupSnapshot,
  encodeBackupSnapshot,
  fetchCloudProgress,
  hasAnyMeaningfulProgress,
  loadLocalSyncMeta,
  mergeProgressEnvelopes,
  pushCloudProgress,
  readSyncCodeFromUrl,
  sanitizeSyncCode,
  saveLocalSyncMeta,
  type CloudSyncStatus,
  type LocalSyncMeta,
  type SyncedProgressEnvelope,
} from '../services/cloudSync';

const STORAGE_KEY = 'probalab_ub_v1';

const VALID_AREA_IDS: ReadonlySet<string> = new Set<MasteryAreaId>([
  'descriptiva',
  'fundamentos',
  'variables-aleatorias',
  'modelos-discretos',
  'modelos-continuos',
  'modelos-combinados',
]);

const DEFAULT_PROGRESS: ProgressState = {
  streak: 0,
  bestStreak: 0,
  xp: 0,
  reviewedTopics: [],
  masteredTraps: [],
  completedSimulations: 0,
  oralCardStatus: {},
  topicConfidence: {},
  areaStats: {},
  watchedVideos: [],
  reviewedTpExamples: [],
};

function sanitizeStringArray(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter((item): item is string => typeof item === 'string' && item.trim().length > 0);
}

function toggleTrackedItem(
  prev: ProgressState,
  field: 'watchedVideos' | 'reviewedTpExamples',
  id: string,
  xpReward = 5
): ProgressState {
  if (!id) return prev;
  const current = prev[field] ?? [];
  const exists = current.includes(id);
  const nextList = exists ? current.filter((item) => item !== id) : [...current, id];
  return {
    ...prev,
    [field]: nextList,
    xp: exists ? prev.xp : prev.xp + xpReward,
  };
}

function sanitizeOralStatus(raw: unknown): Record<string, OralCardStatus> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const result: Record<string, OralCardStatus> = {};
  for (const [key, val] of Object.entries(raw as Record<string, unknown>)) {
    if (val === 'known' || val === 'review' || val === 'blank') {
      result[key] = val;
    }
  }
  return result;
}

function sanitizeTopicConfidence(raw: unknown): Record<string, TopicConfidence> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const result: Record<string, TopicConfidence> = {};
  for (const [key, val] of Object.entries(raw as Record<string, unknown>)) {
    if (val === 'mastered' || val === 'shaky' || val === 'unknown') {
      result[key] = val;
    }
  }
  return result;
}

function sanitizeAreaStats(
  raw: unknown
): Partial<Record<MasteryAreaId, AreaActivityStats>> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const result: Partial<Record<MasteryAreaId, AreaActivityStats>> = {};
  for (const [key, val] of Object.entries(raw as Record<string, unknown>)) {
    if (!VALID_AREA_IDS.has(key) || !val || typeof val !== 'object' || Array.isArray(val)) {
      continue;
    }
    const candidate = val as Record<string, unknown>;
    const correct =
      typeof candidate.correct === 'number' && Number.isFinite(candidate.correct) && candidate.correct >= 0
        ? Math.floor(candidate.correct)
        : 0;
    const wrong =
      typeof candidate.wrong === 'number' && Number.isFinite(candidate.wrong) && candidate.wrong >= 0
        ? Math.floor(candidate.wrong)
        : 0;
    const stats: AreaActivityStats = { correct, wrong };
    if (
      typeof candidate.lastPracticedAt === 'number' &&
      Number.isFinite(candidate.lastPracticedAt)
    ) {
      stats.lastPracticedAt = candidate.lastPracticedAt;
    }
    result[key as MasteryAreaId] = stats;
  }
  return result;
}

export function sanitizeProgressState(parsed?: Partial<ProgressState> | null): ProgressState {
  if (!parsed || typeof parsed !== 'object') return DEFAULT_PROGRESS;
  return {
    streak: typeof parsed.streak === 'number' ? parsed.streak : 0,
    bestStreak: typeof parsed.bestStreak === 'number' ? parsed.bestStreak : 0,
    xp: typeof parsed.xp === 'number' ? parsed.xp : 0,
    reviewedTopics: sanitizeStringArray(parsed.reviewedTopics),
    masteredTraps: sanitizeStringArray(parsed.masteredTraps),
    completedSimulations:
      typeof parsed.completedSimulations === 'number' ? parsed.completedSimulations : 0,
    oralCardStatus: sanitizeOralStatus(parsed.oralCardStatus),
    topicConfidence: sanitizeTopicConfidence(parsed.topicConfidence),
    areaStats: sanitizeAreaStats(parsed.areaStats),
    watchedVideos: sanitizeStringArray(parsed.watchedVideos),
    reviewedTpExamples: sanitizeStringArray(parsed.reviewedTpExamples),
  };
}

function loadProgress(): ProgressState {
  if (typeof window === 'undefined') return DEFAULT_PROGRESS;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PROGRESS;
    const parsed = JSON.parse(raw) as Partial<ProgressState>;
    return sanitizeProgressState(parsed);
  } catch {
    return DEFAULT_PROGRESS;
  }
}

export interface ProgressContextValue extends ProgressState {
  oralCardStatus: Record<string, OralCardStatus>;
  topicConfidence: Record<string, TopicConfidence>;
  areaStats: Partial<Record<MasteryAreaId, AreaActivityStats>>;
  watchedVideos: string[];
  reviewedTpExamples: string[];
  syncCode: string;
  syncStatus: CloudSyncStatus;
  lastSyncedAt: number | null;
  recordAnswer: (correct: boolean, points?: number, areaId?: MasteryAreaId) => void;
  toggleTopicReviewed: (id: string) => void;
  setTopicConfidence: (topicId: string, level: TopicConfidence) => void;
  markTrapMastered: (id: string) => void;
  incrementSimulations: () => void;
  setOralCardStatus: (cardId: string, status: OralCardStatus) => void;
  toggleVideoWatched: (youtubeId: string) => void;
  toggleTpExampleReviewed: (exampleId: string) => void;
  setSyncCode: (nextCode: string) => Promise<void>;
  syncNow: () => Promise<void>;
  exportBackupCode: () => string;
  importBackupCode: (rawBackup: string) => boolean;
  resetProgress: () => void;
}

const ProgressContext = createContext<ProgressContextValue | null>(null);

export function ProgressProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<ProgressState>(loadProgress);
  const [syncMeta, setSyncMeta] = useState<LocalSyncMeta>(() => {
    const loaded = loadLocalSyncMeta();
    const urlCode = readSyncCodeFromUrl();
    if (urlCode && urlCode !== loaded.syncCode) {
      const updated = { ...loaded, syncCode: urlCode };
      saveLocalSyncMeta(updated);
      return updated;
    }
    return loaded;
  });
  const [syncStatus, setSyncStatus] = useState<CloudSyncStatus>('idle');

  const stateRef = useRef<ProgressState>(state);
  stateRef.current = state;

  const syncMetaRef = useRef<LocalSyncMeta>(syncMeta);
  syncMetaRef.current = syncMeta;

  const pushTimerRef = useRef<number | null>(null);
  const isSyncingRef = useRef(false);

  // Persistir progreso local en probalab_ub_v1 siempre
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignorar si localStorage no está disponible
    }
  }, [state]);

  useEffect(() => {
    saveLocalSyncMeta(syncMeta);
  }, [syncMeta]);

  const buildCurrentEnvelope = useCallback(
    (overrideCode?: string): SyncedProgressEnvelope => {
      const currentMeta = syncMetaRef.current;
      return {
        version: 1,
        syncCode: sanitizeSyncCode(overrideCode ?? currentMeta.syncCode),
        updatedAt: currentMeta.updatedAt,
        resetEpoch: currentMeta.resetEpoch,
        progress: stateRef.current,
        itemTimestamps: currentMeta.itemTimestamps,
      };
    },
    []
  );

  const performFullSync = useCallback(
    async (explicitCode?: string) => {
      if (isSyncingRef.current) return;
      if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        setSyncStatus('offline');
        return;
      }

      isSyncingRef.current = true;
      setSyncStatus('syncing');
      const targetCode = sanitizeSyncCode(explicitCode ?? syncMetaRef.current.syncCode);

      try {
        const remote = await fetchCloudProgress(targetCode);
        const localEnv = buildCurrentEnvelope(targetCode);

        if (!remote) {
          // Si hay avance local en este dispositivo, subirlo a la nube
          if (hasAnyMeaningfulProgress(localEnv.progress) || localEnv.resetEpoch > 0) {
            const pushed = await pushCloudProgress({
              ...localEnv,
              updatedAt: localEnv.updatedAt || Date.now(),
            });
            const sanitized = sanitizeProgressState(pushed.progress);
            const now = Date.now();
            stateRef.current = sanitized;
            setState(sanitized);
            setSyncMeta((prev) => ({
              ...prev,
              syncCode: targetCode,
              updatedAt: pushed.updatedAt,
              resetEpoch: pushed.resetEpoch,
              itemTimestamps: pushed.itemTimestamps,
              lastSyncedAt: now,
            }));
          } else {
            setSyncMeta((prev) => ({
              ...prev,
              syncCode: targetCode,
              lastSyncedAt: Date.now(),
            }));
          }
          setSyncStatus('synced');
          return;
        }

        // Combinar progreso local y remoto sin perder avances de ninguno
        const merged = mergeProgressEnvelopes(localEnv, remote);
        const sanitizedMerged = sanitizeProgressState(merged.progress);
        const remoteStr = JSON.stringify(sanitizeProgressState(remote.progress));
        const mergedStr = JSON.stringify(sanitizedMerged);

        let finalEnvelope = merged;
        if (mergedStr !== remoteStr || merged.resetEpoch !== remote.resetEpoch) {
          finalEnvelope = await pushCloudProgress({
            ...merged,
            updatedAt: Math.max(merged.updatedAt, Date.now()),
          });
        }

        const finalProgress = sanitizeProgressState(finalEnvelope.progress);
        const syncedNow = Date.now();
        stateRef.current = finalProgress;
        setState(finalProgress);
        setSyncMeta({
          syncCode: targetCode,
          updatedAt: finalEnvelope.updatedAt,
          lastSyncedAt: syncedNow,
          resetEpoch: finalEnvelope.resetEpoch,
          itemTimestamps: finalEnvelope.itemTimestamps ?? {},
        });
        setSyncStatus('synced');
      } catch (err) {
        const msg = err instanceof Error ? err.message : '';
        if (msg === 'SYNC_FUNCTION_UNAVAILABLE') {
          // Corriendo en vite local puro sin funciones de Netlify: mantener modo local silencioso
          setSyncStatus('offline');
        } else {
          setSyncStatus('error');
        }
      } finally {
        isSyncingRef.current = false;
      }
    },
    [buildCurrentEnvelope]
  );

  const scheduleCloudPush = useCallback(() => {
    if (pushTimerRef.current !== null) {
      window.clearTimeout(pushTimerRef.current);
    }
    pushTimerRef.current = window.setTimeout(() => {
      pushTimerRef.current = null;
      void performFullSync();
    }, 450);
  }, [performFullSync]);

  // Sincronización automática al abrir la app, al volver al foco en PC/celular y periódicamente
  useEffect(() => {
    void performFullSync();

    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible') {
        void performFullSync();
      }
    };
    const handleOnline = () => {
      void performFullSync();
    };

    document.addEventListener('visibilitychange', handleVisibilityOrFocus);
    window.addEventListener('focus', handleVisibilityOrFocus);
    window.addEventListener('online', handleOnline);

    const pollId = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void performFullSync();
      }
    }, 25_000);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
      window.removeEventListener('focus', handleVisibilityOrFocus);
      window.removeEventListener('online', handleOnline);
      window.clearInterval(pollId);
      if (pushTimerRef.current !== null) {
        window.clearTimeout(pushTimerRef.current);
      }
    };
  }, [performFullSync]);

  const touchSyncMeta = useCallback((itemKey?: string) => {
    const now = Date.now();
    setSyncMeta((prev) => {
      const nextTimestamps = itemKey
        ? { ...prev.itemTimestamps, [itemKey]: now }
        : prev.itemTimestamps;
      const nextMeta: LocalSyncMeta = {
        ...prev,
        updatedAt: now,
        itemTimestamps: nextTimestamps,
      };
      syncMetaRef.current = nextMeta;
      return nextMeta;
    });
    scheduleCloudPush();
  }, [scheduleCloudPush]);

  const recordAnswer = useCallback(
    (correct: boolean, points = 15, areaId?: MasteryAreaId) => {
      setState((prev) => {
        const nextStreak = correct ? prev.streak + 1 : 0;
        const nextBest = Math.max(prev.bestStreak, nextStreak);
        const nextXp = correct ? prev.xp + points : prev.xp;

        let nextAreaStats = prev.areaStats ?? {};
        if (areaId) {
          const current = nextAreaStats[areaId] ?? { correct: 0, wrong: 0 };
          nextAreaStats = {
            ...nextAreaStats,
            [areaId]: {
              correct: current.correct + (correct ? 1 : 0),
              wrong: current.wrong + (correct ? 0 : 1),
              lastPracticedAt: Date.now(),
            },
          };
        }

        const nextState: ProgressState = {
          ...prev,
          streak: nextStreak,
          bestStreak: nextBest,
          xp: nextXp,
          areaStats: nextAreaStats,
        };
        stateRef.current = nextState;
        return nextState;
      });
      touchSyncMeta(areaId ? `area:${areaId}` : undefined);
    },
    [touchSyncMeta]
  );

  const toggleTopicReviewed = useCallback(
    (id: string) => {
      setState((prev) => {
        const exists = prev.reviewedTopics.includes(id);
        const reviewedTopics = exists
          ? prev.reviewedTopics.filter((t) => t !== id)
          : [...prev.reviewedTopics, id];
        const nextLevel: TopicConfidence = exists ? 'unknown' : 'mastered';
        const nextState: ProgressState = {
          ...prev,
          reviewedTopics,
          topicConfidence: {
            ...(prev.topicConfidence ?? {}),
            [id]: nextLevel,
          },
          xp: exists ? prev.xp : prev.xp + 10,
        };
        stateRef.current = nextState;
        return nextState;
      });
      touchSyncMeta(`topic:${id}`);
    },
    [touchSyncMeta]
  );

  const setTopicConfidence = useCallback(
    (topicId: string, level: TopicConfidence) => {
      setState((prev) => {
        const currentConfidence = prev.topicConfidence ?? {};
        const wasReviewed = prev.reviewedTopics.includes(topicId);
        let nextReviewedTopics = prev.reviewedTopics;
        let earnedXp = 0;

        if (level === 'mastered') {
          if (!wasReviewed) {
            nextReviewedTopics = [...prev.reviewedTopics, topicId];
            earnedXp = 10;
          }
        } else if (wasReviewed) {
          nextReviewedTopics = prev.reviewedTopics.filter((t) => t !== topicId);
        }

        const nextState: ProgressState = {
          ...prev,
          reviewedTopics: nextReviewedTopics,
          topicConfidence: {
            ...currentConfidence,
            [topicId]: level,
          },
          xp: prev.xp + earnedXp,
        };
        stateRef.current = nextState;
        return nextState;
      });
      touchSyncMeta(`topic:${topicId}`);
    },
    [touchSyncMeta]
  );

  const markTrapMastered = useCallback(
    (id: string) => {
      setState((prev) => {
        if (prev.masteredTraps.includes(id)) return prev;
        const nextState: ProgressState = {
          ...prev,
          masteredTraps: [...prev.masteredTraps, id],
          xp: prev.xp + 25,
        };
        stateRef.current = nextState;
        return nextState;
      });
      touchSyncMeta(`trap:${id}`);
    },
    [touchSyncMeta]
  );

  const incrementSimulations = useCallback(() => {
    setState((prev) => {
      const nextState: ProgressState = {
        ...prev,
        completedSimulations: prev.completedSimulations + 1,
        xp: prev.xp + 5,
      };
      stateRef.current = nextState;
      return nextState;
    });
    touchSyncMeta();
  }, [touchSyncMeta]);

  const setOralCardStatus = useCallback(
    (cardId: string, status: OralCardStatus) => {
      setState((prev) => {
        const currentMap = prev.oralCardStatus ?? {};
        const previousStatus = currentMap[cardId];
        const earnedXp = status === 'known' && previousStatus !== 'known' ? 10 : 0;
        const nextState: ProgressState = {
          ...prev,
          oralCardStatus: {
            ...currentMap,
            [cardId]: status,
          },
          xp: prev.xp + earnedXp,
        };
        stateRef.current = nextState;
        return nextState;
      });
      touchSyncMeta(`oral:${cardId}`);
    },
    [touchSyncMeta]
  );

  const toggleVideoWatched = useCallback(
    (youtubeId: string) => {
      setState((prev) => {
        const nextState = toggleTrackedItem(prev, 'watchedVideos', youtubeId, 5);
        stateRef.current = nextState;
        return nextState;
      });
      touchSyncMeta(`video:${youtubeId}`);
    },
    [touchSyncMeta]
  );

  const toggleTpExampleReviewed = useCallback(
    (exampleId: string) => {
      setState((prev) => {
        const nextState = toggleTrackedItem(prev, 'reviewedTpExamples', exampleId, 5);
        stateRef.current = nextState;
        return nextState;
      });
      touchSyncMeta(`tp:${exampleId}`);
    },
    [touchSyncMeta]
  );

  const setSyncCode = useCallback(
    async (rawNextCode: string) => {
      const cleaned = sanitizeSyncCode(rawNextCode);
      if (cleaned === syncMetaRef.current.syncCode) {
        await performFullSync(cleaned);
        return;
      }
      // Al cambiar de código de sala, limpiar primero el estado en memoria solo si se desea unir,
      // o fusionar con la nueva sala para no perder el avance actual:
      const nextMeta: LocalSyncMeta = {
        ...syncMetaRef.current,
        syncCode: cleaned,
      };
      syncMetaRef.current = nextMeta;
      setSyncMeta(nextMeta);
      await performFullSync(cleaned);
    },
    [performFullSync]
  );

  const syncNow = useCallback(async () => {
    await performFullSync();
  }, [performFullSync]);

  const exportBackupCode = useCallback(() => {
    return encodeBackupSnapshot(buildCurrentEnvelope());
  }, [buildCurrentEnvelope]);

  const importBackupCode = useCallback(
    (rawBackup: string): boolean => {
      const decoded = decodeBackupSnapshot(rawBackup);
      if (!decoded) return false;
      const merged = mergeProgressEnvelopes(buildCurrentEnvelope(), {
        ...decoded,
        syncCode: syncMetaRef.current.syncCode,
        updatedAt: Date.now(),
      });
      const sanitized = sanitizeProgressState(merged.progress);
      stateRef.current = sanitized;
      setState(sanitized);
      const nextMeta: LocalSyncMeta = {
        ...syncMetaRef.current,
        updatedAt: Date.now(),
        itemTimestamps: merged.itemTimestamps,
      };
      syncMetaRef.current = nextMeta;
      setSyncMeta(nextMeta);
      scheduleCloudPush();
      return true;
    },
    [buildCurrentEnvelope, scheduleCloudPush]
  );

  const resetProgress = useCallback(() => {
    const now = Date.now();
    stateRef.current = DEFAULT_PROGRESS;
    setState(DEFAULT_PROGRESS);
    const nextMeta: LocalSyncMeta = {
      ...syncMetaRef.current,
      updatedAt: now,
      resetEpoch: now,
      itemTimestamps: {},
    };
    syncMetaRef.current = nextMeta;
    setSyncMeta(nextMeta);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignorar
    }
    scheduleCloudPush();
  }, [scheduleCloudPush]);

  const value: ProgressContextValue = {
    ...state,
    oralCardStatus: state.oralCardStatus ?? {},
    topicConfidence: state.topicConfidence ?? {},
    areaStats: state.areaStats ?? {},
    watchedVideos: state.watchedVideos ?? [],
    reviewedTpExamples: state.reviewedTpExamples ?? [],
    syncCode: syncMeta.syncCode,
    syncStatus,
    lastSyncedAt: syncMeta.lastSyncedAt,
    recordAnswer,
    toggleTopicReviewed,
    setTopicConfidence,
    markTrapMastered,
    incrementSimulations,
    setOralCardStatus,
    toggleVideoWatched,
    toggleTpExampleReviewed,
    setSyncCode,
    syncNow,
    exportBackupCode,
    importBackupCode,
    resetProgress,
  };

  return React.createElement(ProgressContext.Provider, { value }, children);
}

export function useProgress(): ProgressContextValue {
  const ctx = useContext(ProgressContext);
  if (!ctx) {
    throw new Error('useProgress debe usarse dentro de ProgressProvider');
  }
  return ctx;
}
