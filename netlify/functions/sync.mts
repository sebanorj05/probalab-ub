import { getStore } from '@netlify/blobs';
import type { Context } from '@netlify/functions';

interface AreaActivityStats {
  correct: number;
  wrong: number;
  lastPracticedAt?: number;
}

type OralCardStatus = 'known' | 'review' | 'blank';
type TopicConfidence = 'mastered' | 'shaky' | 'unknown';

interface ProgressState {
  streak: number;
  bestStreak: number;
  xp: number;
  reviewedTopics: string[];
  masteredTraps: string[];
  completedSimulations: number;
  oralCardStatus?: Record<string, OralCardStatus>;
  topicConfidence?: Record<string, TopicConfidence>;
  areaStats?: Record<string, AreaActivityStats>;
  watchedVideos?: string[];
  reviewedTpExamples?: string[];
}

interface SyncedProgressEnvelope {
  version: 1;
  syncCode: string;
  updatedAt: number;
  resetEpoch: number;
  progress: ProgressState;
  itemTimestamps: Record<string, number>;
}

const STORE_NAME = 'probalab-progress';
const DEFAULT_SYNC_CODE = 'probalab-principal';

function sanitizeSyncCode(raw: unknown): string {
  if (typeof raw !== 'string') return DEFAULT_SYNC_CODE;
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '')
    .slice(0, 40);
  return cleaned.length >= 3 ? cleaned : DEFAULT_SYNC_CODE;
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

function mergeServerEnvelopes(
  existing: SyncedProgressEnvelope | null,
  incoming: SyncedProgressEnvelope
): SyncedProgressEnvelope {
  if (!existing || typeof existing !== 'object' || !existing.progress) {
    return incoming;
  }

  const existingEpoch = existing.resetEpoch ?? 0;
  const incomingEpoch = incoming.resetEpoch ?? 0;
  if (incomingEpoch > existingEpoch) return incoming;
  if (existingEpoch > incomingEpoch) return existing;

  const a = existing;
  const b = incoming;
  const tsA = a.itemTimestamps ?? {};
  const tsB = b.itemTimestamps ?? {};
  const mergedTs: Record<string, number> = { ...tsA };
  for (const [k, v] of Object.entries(tsB)) {
    if (typeof v === 'number' && v > (mergedTs[k] ?? 0)) {
      mergedTs[k] = v;
    }
  }

  // 1) Topic confidence & reviewedTopics
  const confA: Record<string, TopicConfidence> = { ...(a.progress.topicConfidence ?? {}) };
  for (const t of a.progress.reviewedTopics ?? []) {
    if (!confA[t]) confA[t] = 'mastered';
  }
  const confB: Record<string, TopicConfidence> = { ...(b.progress.topicConfidence ?? {}) };
  for (const t of b.progress.reviewedTopics ?? []) {
    if (!confB[t]) confB[t] = 'mastered';
  }

  const allTopicIds = new Set([...Object.keys(confA), ...Object.keys(confB)]);
  const mergedConfidence: Record<string, TopicConfidence> = {};
  for (const id of allTopicIds) {
    const tA = tsA[`topic:${id}`] ?? 0;
    const tB = tsB[`topic:${id}`] ?? 0;
    if (tB > tA && confB[id]) {
      mergedConfidence[id] = confB[id];
    } else if (tA > tB && confA[id]) {
      mergedConfidence[id] = confA[id];
    } else {
      mergedConfidence[id] =
        confidenceRank(confB[id]) >= confidenceRank(confA[id])
          ? confB[id] ?? confA[id]
          : confA[id];
    }
  }
  const mergedReviewedTopics = Object.entries(mergedConfidence)
    .filter(([, level]) => level === 'mastered')
    .map(([id]) => id);

  // 2) Oral cards
  const oralA = a.progress.oralCardStatus ?? {};
  const oralB = b.progress.oralCardStatus ?? {};
  const allOralIds = new Set([...Object.keys(oralA), ...Object.keys(oralB)]);
  const mergedOral: Record<string, OralCardStatus> = {};
  for (const id of allOralIds) {
    const tA = tsA[`oral:${id}`] ?? 0;
    const tB = tsB[`oral:${id}`] ?? 0;
    if (tB > tA && oralB[id]) {
      mergedOral[id] = oralB[id];
    } else if (tA > tB && oralA[id]) {
      mergedOral[id] = oralA[id];
    } else {
      mergedOral[id] =
        oralRank(oralB[id]) >= oralRank(oralA[id]) ? oralB[id] ?? oralA[id] : oralA[id];
    }
  }

  // 3) Videos & TP examples
  const mergeToggleList = (
    listA: string[] = [],
    listB: string[] = [],
    prefix: 'video' | 'tp'
  ): string[] => {
    const setA = new Set(listA);
    const setB = new Set(listB);
    const candidates = new Set<string>([...listA, ...listB]);
    for (const k of Object.keys(mergedTs)) {
      if (k.startsWith(`${prefix}:`)) {
        candidates.add(k.slice(prefix.length + 1));
      }
    }
    const out: string[] = [];
    for (const id of candidates) {
      const tA = tsA[`${prefix}:${id}`] ?? 0;
      const tB = tsB[`${prefix}:${id}`] ?? 0;
      if (tB > tA) {
        if (setB.has(id)) out.push(id);
      } else if (tA > tB) {
        if (setA.has(id)) out.push(id);
      } else if (setA.has(id) || setB.has(id)) {
        out.push(id);
      }
    }
    return out;
  };

  // 4) Area stats
  const statsA = a.progress.areaStats ?? {};
  const statsB = b.progress.areaStats ?? {};
  const allAreaIds = new Set([...Object.keys(statsA), ...Object.keys(statsB)]);
  const mergedAreaStats: Record<string, AreaActivityStats> = {};
  for (const areaId of allAreaIds) {
    const sA = statsA[areaId];
    const sB = statsB[areaId];
    if (sA && sB) {
      const lastA = sA.lastPracticedAt ?? 0;
      const lastB = sB.lastPracticedAt ?? 0;
      mergedAreaStats[areaId] = {
        correct: Math.max(sA.correct ?? 0, sB.correct ?? 0),
        wrong: Math.max(sA.wrong ?? 0, sB.wrong ?? 0),
        lastPracticedAt: Math.max(lastA, lastB) || undefined,
      };
    } else if (sB) {
      mergedAreaStats[areaId] = sB;
    } else if (sA) {
      mergedAreaStats[areaId] = sA;
    }
  }

  const newer = (b.updatedAt ?? 0) >= (a.updatedAt ?? 0) ? b : a;

  return {
    version: 1,
    syncCode: incoming.syncCode,
    updatedAt: Math.max(a.updatedAt ?? 0, b.updatedAt ?? 0, Date.now()),
    resetEpoch: incomingEpoch,
    itemTimestamps: mergedTs,
    progress: {
      streak: newer.progress.streak ?? 0,
      bestStreak: Math.max(a.progress.bestStreak ?? 0, b.progress.bestStreak ?? 0),
      xp: Math.max(a.progress.xp ?? 0, b.progress.xp ?? 0),
      reviewedTopics: mergedReviewedTopics,
      masteredTraps: Array.from(
        new Set([...(a.progress.masteredTraps ?? []), ...(b.progress.masteredTraps ?? [])])
      ),
      completedSimulations: Math.max(
        a.progress.completedSimulations ?? 0,
        b.progress.completedSimulations ?? 0
      ),
      oralCardStatus: mergedOral,
      topicConfidence: mergedConfidence,
      areaStats: mergedAreaStats,
      watchedVideos: mergeToggleList(a.progress.watchedVideos, b.progress.watchedVideos, 'video'),
      reviewedTpExamples: mergeToggleList(
        a.progress.reviewedTpExamples,
        b.progress.reviewedTpExamples,
        'tp'
      ),
    },
  };
}

const JSON_HEADERS = {
  'content-type': 'application/json; charset=utf-8',
  'cache-control': 'no-store, max-age=0',
};

export default async (req: Request, _context: Context) => {
  try {
    const url = new URL(req.url);
    const store = getStore({ name: STORE_NAME, consistency: 'strong' });

    if (req.method === 'GET') {
      const code = sanitizeSyncCode(url.searchParams.get('code'));
      const blobKey = `profile-${code}`;
      const existing = (await store.get(blobKey, {
        type: 'json',
      })) as SyncedProgressEnvelope | null;

      return new Response(
        JSON.stringify({
          ok: true,
          code,
          envelope: existing ?? null,
        }),
        { status: 200, headers: JSON_HEADERS }
      );
    }

    if (req.method === 'POST') {
      const rawText = await req.text();
      if (rawText.length > 131_072) {
        return new Response(
          JSON.stringify({ ok: false, error: 'Payload demasiado grande.' }),
          { status: 413, headers: JSON_HEADERS }
        );
      }

      const body = JSON.parse(rawText) as {
        code?: string;
        envelope?: SyncedProgressEnvelope;
      };

      const code = sanitizeSyncCode(body?.code ?? body?.envelope?.syncCode);
      if (!body?.envelope || typeof body.envelope !== 'object' || !body.envelope.progress) {
        return new Response(
          JSON.stringify({ ok: false, error: 'Formato de progreso inválido.' }),
          { status: 400, headers: JSON_HEADERS }
        );
      }

      const blobKey = `profile-${code}`;
      const existing = (await store.get(blobKey, {
        type: 'json',
      })) as SyncedProgressEnvelope | null;

      const incoming: SyncedProgressEnvelope = {
        version: 1,
        syncCode: code,
        updatedAt:
          typeof body.envelope.updatedAt === 'number' ? body.envelope.updatedAt : Date.now(),
        resetEpoch:
          typeof body.envelope.resetEpoch === 'number' ? body.envelope.resetEpoch : 0,
        progress: body.envelope.progress,
        itemTimestamps:
          body.envelope.itemTimestamps && typeof body.envelope.itemTimestamps === 'object'
            ? body.envelope.itemTimestamps
            : {},
      };

      const merged = mergeServerEnvelopes(existing, incoming);
      await store.setJSON(blobKey, merged);

      return new Response(
        JSON.stringify({
          ok: true,
          code,
          envelope: merged,
        }),
        { status: 200, headers: JSON_HEADERS }
      );
    }

    return new Response(
      JSON.stringify({ ok: false, error: 'Método no permitido.' }),
      { status: 405, headers: JSON_HEADERS }
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Error interno de sincronización';
    return new Response(
      JSON.stringify({ ok: false, error: message }),
      { status: 500, headers: JSON_HEADERS }
    );
  }
};
