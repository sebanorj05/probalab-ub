import type {
  AreaActivityStats,
  MasteryAreaId,
  OralCardStatus,
  ProgressState,
  TopicConfidence,
} from '../types/proba';

export const SYNC_META_STORAGE_KEY = 'probalab_ub_sync_meta_v1';
export const DEFAULT_SYNC_CODE = 'probalab-principal';
const SYNC_ENDPOINT = '/.netlify/functions/sync';

export type CloudSyncStatus = 'idle' | 'syncing' | 'synced' | 'offline' | 'error';

export interface LocalSyncMeta {
  syncCode: string;
  updatedAt: number;
  lastSyncedAt: number | null;
  resetEpoch: number;
  itemTimestamps: Record<string, number>;
}

export interface SyncedProgressEnvelope {
  version: 1;
  syncCode: string;
  updatedAt: number;
  resetEpoch: number;
  progress: ProgressState;
  itemTimestamps: Record<string, number>;
}

export function sanitizeSyncCode(raw: string | null | undefined): string {
  if (!raw) return DEFAULT_SYNC_CODE;
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '')
    .slice(0, 40);
  return cleaned.length >= 3 ? cleaned : DEFAULT_SYNC_CODE;
}

export function readSyncCodeFromUrl(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const url = new URL(window.location.href);
    const param = url.searchParams.get('sync');
    if (!param) return null;
    const cleaned = sanitizeSyncCode(param);
    // Limpiar el query param de la barra de direcciones sin recargar
    url.searchParams.delete('sync');
    window.history.replaceState({}, '', url.toString());
    return cleaned;
  } catch {
    return null;
  }
}

export function loadLocalSyncMeta(): LocalSyncMeta {
  const fallback: LocalSyncMeta = {
    syncCode: DEFAULT_SYNC_CODE,
    updatedAt: 0,
    lastSyncedAt: null,
    resetEpoch: 0,
    itemTimestamps: {},
  };
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(SYNC_META_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<LocalSyncMeta>;
    return {
      syncCode: sanitizeSyncCode(parsed.syncCode),
      updatedAt: typeof parsed.updatedAt === 'number' ? parsed.updatedAt : 0,
      lastSyncedAt: typeof parsed.lastSyncedAt === 'number' ? parsed.lastSyncedAt : null,
      resetEpoch: typeof parsed.resetEpoch === 'number' ? parsed.resetEpoch : 0,
      itemTimestamps:
        parsed.itemTimestamps && typeof parsed.itemTimestamps === 'object'
          ? parsed.itemTimestamps
          : {},
    };
  } catch {
    return fallback;
  }
}

export function saveLocalSyncMeta(meta: LocalSyncMeta): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SYNC_META_STORAGE_KEY, JSON.stringify(meta));
  } catch {
    // Ignorar errores de almacenamiento
  }
}

export function hasAnyMeaningfulProgress(p: ProgressState): boolean {
  return (
    p.xp > 0 ||
    p.streak > 0 ||
    p.bestStreak > 0 ||
    p.completedSimulations > 0 ||
    p.reviewedTopics.length > 0 ||
    p.masteredTraps.length > 0 ||
    Object.keys(p.oralCardStatus ?? {}).length > 0 ||
    Object.keys(p.topicConfidence ?? {}).length > 0 ||
    Object.keys(p.areaStats ?? {}).length > 0 ||
    (p.watchedVideos?.length ?? 0) > 0 ||
    (p.reviewedTpExamples?.length ?? 0) > 0
  );
}

function confidenceRank(c?: TopicConfidence): number {
  if (c === 'mastered') return 3;
  if (c === 'shaky') return 2;
  if (c === 'unknown') return 1;
  return 0;
}

function oralRank(s?: OralCardStatus): number {
  if (s === 'known') return 3;
  if (s === 'review') return 2;
  if (s === 'blank') return 1;
  return 0;
}

export function mergeProgressEnvelopes(
  local: SyncedProgressEnvelope,
  remote: SyncedProgressEnvelope
): SyncedProgressEnvelope {
  const localEpoch = local.resetEpoch ?? 0;
  const remoteEpoch = remote.resetEpoch ?? 0;

  if (remoteEpoch > localEpoch) return remote;
  if (localEpoch > remoteEpoch) return local;

  const tsL = local.itemTimestamps ?? {};
  const tsR = remote.itemTimestamps ?? {};
  const mergedTs: Record<string, number> = { ...tsL };
  for (const [k, v] of Object.entries(tsR)) {
    if (typeof v === 'number' && v > (mergedTs[k] ?? 0)) {
      mergedTs[k] = v;
    }
  }

  // 1) Confianza en temas y temas repasados
  const confL: Record<string, TopicConfidence> = { ...(local.progress.topicConfidence ?? {}) };
  for (const t of local.progress.reviewedTopics) {
    if (!confL[t]) confL[t] = 'mastered';
  }
  const confR: Record<string, TopicConfidence> = { ...(remote.progress.topicConfidence ?? {}) };
  for (const t of remote.progress.reviewedTopics) {
    if (!confR[t]) confR[t] = 'mastered';
  }

  const allTopics = new Set([...Object.keys(confL), ...Object.keys(confR)]);
  const mergedConfidence: Record<string, TopicConfidence> = {};
  for (const id of allTopics) {
    const tL = tsL[`topic:${id}`] ?? 0;
    const tR = tsR[`topic:${id}`] ?? 0;
    if (tR > tL && confR[id]) {
      mergedConfidence[id] = confR[id];
    } else if (tL > tR && confL[id]) {
      mergedConfidence[id] = confL[id];
    } else {
      mergedConfidence[id] =
        confidenceRank(confR[id]) >= confidenceRank(confL[id])
          ? confR[id] ?? confL[id]
          : confL[id];
    }
  }
  const mergedReviewedTopics = Object.entries(mergedConfidence)
    .filter(([, level]) => level === 'mastered')
    .map(([id]) => id);

  // 2) Tarjetas orales
  const oralL = local.progress.oralCardStatus ?? {};
  const oralR = remote.progress.oralCardStatus ?? {};
  const allOral = new Set([...Object.keys(oralL), ...Object.keys(oralR)]);
  const mergedOral: Record<string, OralCardStatus> = {};
  for (const id of allOral) {
    const tL = tsL[`oral:${id}`] ?? 0;
    const tR = tsR[`oral:${id}`] ?? 0;
    if (tR > tL && oralR[id]) {
      mergedOral[id] = oralR[id];
    } else if (tL > tR && oralL[id]) {
      mergedOral[id] = oralL[id];
    } else {
      mergedOral[id] =
        oralRank(oralR[id]) >= oralRank(oralL[id]) ? oralR[id] ?? oralL[id] : oralL[id];
    }
  }

  // 3) Videos y ejemplos de TP
  const mergeToggleList = (
    listL: string[] = [],
    listR: string[] = [],
    prefix: 'video' | 'tp'
  ): string[] => {
    const setL = new Set(listL);
    const setR = new Set(listR);
    const candidates = new Set<string>([...listL, ...listR]);
    for (const k of Object.keys(mergedTs)) {
      if (k.startsWith(`${prefix}:`)) {
        candidates.add(k.slice(prefix.length + 1));
      }
    }
    const out: string[] = [];
    for (const id of candidates) {
      const tL = tsL[`${prefix}:${id}`] ?? 0;
      const tR = tsR[`${prefix}:${id}`] ?? 0;
      if (tR > tL) {
        if (setR.has(id)) out.push(id);
      } else if (tL > tR) {
        if (setL.has(id)) out.push(id);
      } else if (setL.has(id) || setR.has(id)) {
        out.push(id);
      }
    }
    return out;
  };

  // 4) Estadísticas por eje
  const statsL = local.progress.areaStats ?? {};
  const statsR = remote.progress.areaStats ?? {};
  const allAreas = new Set([
    ...Object.keys(statsL),
    ...Object.keys(statsR),
  ]) as Set<MasteryAreaId>;
  const mergedAreaStats: Partial<Record<MasteryAreaId, AreaActivityStats>> = {};
  for (const areaId of allAreas) {
    const sL = statsL[areaId];
    const sR = statsR[areaId];
    if (sL && sR) {
      const lastL = sL.lastPracticedAt ?? 0;
      const lastR = sR.lastPracticedAt ?? 0;
      mergedAreaStats[areaId] = {
        correct: Math.max(sL.correct, sR.correct),
        wrong: Math.max(sL.wrong, sR.wrong),
        lastPracticedAt: Math.max(lastL, lastR) || undefined,
      };
    } else {
      mergedAreaStats[areaId] = sR ?? sL;
    }
  }

  const newer = (remote.updatedAt ?? 0) >= (local.updatedAt ?? 0) ? remote : local;

  return {
    version: 1,
    syncCode: local.syncCode,
    updatedAt: Math.max(local.updatedAt ?? 0, remote.updatedAt ?? 0),
    resetEpoch: localEpoch,
    itemTimestamps: mergedTs,
    progress: {
      streak: newer.progress.streak,
      bestStreak: Math.max(local.progress.bestStreak, remote.progress.bestStreak),
      xp: Math.max(local.progress.xp, remote.progress.xp),
      reviewedTopics: mergedReviewedTopics,
      masteredTraps: Array.from(
        new Set([...local.progress.masteredTraps, ...remote.progress.masteredTraps])
      ),
      completedSimulations: Math.max(
        local.progress.completedSimulations,
        remote.progress.completedSimulations
      ),
      oralCardStatus: mergedOral,
      topicConfidence: mergedConfidence,
      areaStats: mergedAreaStats,
      watchedVideos: mergeToggleList(
        local.progress.watchedVideos,
        remote.progress.watchedVideos,
        'video'
      ),
      reviewedTpExamples: mergeToggleList(
        local.progress.reviewedTpExamples,
        remote.progress.reviewedTpExamples,
        'tp'
      ),
    },
  };
}

export async function fetchCloudProgress(
  syncCode: string
): Promise<SyncedProgressEnvelope | null> {
  const code = sanitizeSyncCode(syncCode);
  const res = await fetch(`${SYNC_ENDPOINT}?code=${encodeURIComponent(code)}`, {
    method: 'GET',
    headers: { Accept: 'application/json' },
    cache: 'no-store',
  });

  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }

  const contentType = res.headers.get('content-type') ?? '';
  if (!contentType.includes('application/json')) {
    // En vite dev local sin netlify dev devuelve HTML fallback
    throw new Error('SYNC_FUNCTION_UNAVAILABLE');
  }

  const data = (await res.json()) as {
    ok?: boolean;
    envelope?: SyncedProgressEnvelope | null;
  };
  return data.envelope ?? null;
}

export async function pushCloudProgress(
  envelope: SyncedProgressEnvelope
): Promise<SyncedProgressEnvelope> {
  const res = await fetch(SYNC_ENDPOINT, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({
      code: envelope.syncCode,
      envelope,
    }),
  });

  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }

  const contentType = res.headers.get('content-type') ?? '';
  if (!contentType.includes('application/json')) {
    throw new Error('SYNC_FUNCTION_UNAVAILABLE');
  }

  const data = (await res.json()) as {
    ok?: boolean;
    envelope?: SyncedProgressEnvelope;
  };
  return data.envelope ?? envelope;
}

export function encodeBackupSnapshot(envelope: SyncedProgressEnvelope): string {
  const json = JSON.stringify(envelope);
  const bytes = new TextEncoder().encode(json);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return `PLUB1:${window.btoa(binary)}`;
}

export function decodeBackupSnapshot(raw: string): SyncedProgressEnvelope | null {
  try {
    const trimmed = raw.trim();
    const payload = trimmed.startsWith('PLUB1:') ? trimmed.slice(6) : trimmed;
    const binary = window.atob(payload);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    const json = new TextDecoder().decode(bytes);
    const parsed = JSON.parse(json) as Partial<SyncedProgressEnvelope>;
    if (!parsed || typeof parsed !== 'object' || !parsed.progress) {
      return null;
    }
    return {
      version: 1,
      syncCode: sanitizeSyncCode(parsed.syncCode),
      updatedAt: typeof parsed.updatedAt === 'number' ? parsed.updatedAt : Date.now(),
      resetEpoch: typeof parsed.resetEpoch === 'number' ? parsed.resetEpoch : 0,
      progress: parsed.progress,
      itemTimestamps:
        parsed.itemTimestamps && typeof parsed.itemTimestamps === 'object'
          ? parsed.itemTimestamps
          : {},
    };
  } catch {
    return null;
  }
}
