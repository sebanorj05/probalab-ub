import { describe, expect, it } from 'vitest';
import {
  decodeBackupSnapshot,
  encodeBackupSnapshot,
  mergeProgressEnvelopes,
  sanitizeSyncCode,
  type SyncedProgressEnvelope,
} from '../cloudSync';

const EMPTY_ENVELOPE: SyncedProgressEnvelope = {
  version: 1,
  syncCode: 'probalab-principal',
  updatedAt: 0,
  resetEpoch: 0,
  itemTimestamps: {},
  progress: {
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
  },
};

describe('cloudSync — sincronización PC <-> Celular', () => {
  it('hidrata un celular nuevo vacío con todo el progreso de la computadora', () => {
    const pcEnvelope: SyncedProgressEnvelope = {
      version: 1,
      syncCode: 'probalab-principal',
      updatedAt: 1_700_000_000_000,
      resetEpoch: 0,
      itemTimestamps: {
        'topic:binomial': 1_700_000_000_000,
        'oral:oral-1': 1_700_000_000_000,
      },
      progress: {
        streak: 4,
        bestStreak: 9,
        xp: 320,
        reviewedTopics: ['binomial'],
        masteredTraps: ['trap-poisson-scale'],
        completedSimulations: 2,
        oralCardStatus: { 'oral-1': 'known' },
        topicConfidence: { binomial: 'mastered', poisson: 'shaky' },
        areaStats: {
          'modelos-discretos': { correct: 8, wrong: 2, lastPracticedAt: 1_700_000_000_000 },
        },
        watchedVideos: ['yt-kleiner-1'],
        reviewedTpExamples: ['tp-3'],
      },
    };

    const mergedOnPhone = mergeProgressEnvelopes(EMPTY_ENVELOPE, pcEnvelope);
    expect(mergedOnPhone.progress.xp).toBe(320);
    expect(mergedOnPhone.progress.bestStreak).toBe(9);
    expect(mergedOnPhone.progress.reviewedTopics).toEqual(['binomial']);
    expect(mergedOnPhone.progress.oralCardStatus?.['oral-1']).toBe('known');
    expect(mergedOnPhone.progress.masteredTraps).toEqual(['trap-poisson-scale']);
    expect(mergedOnPhone.progress.watchedVideos).toEqual(['yt-kleiner-1']);
  });

  it('combina avances simultáneos en PC y celular respetando timestamps por ítem', () => {
    const pcEnv: SyncedProgressEnvelope = {
      ...EMPTY_ENVELOPE,
      updatedAt: 1000,
      itemTimestamps: {
        'topic:binomial': 1000,
        'topic:normal': 1000,
      },
      progress: {
        ...EMPTY_ENVELOPE.progress,
        xp: 120,
        reviewedTopics: ['binomial', 'normal'],
        topicConfidence: { binomial: 'mastered', normal: 'mastered' },
      },
    };

    const phoneEnv: SyncedProgressEnvelope = {
      ...EMPTY_ENVELOPE,
      updatedAt: 2000,
      itemTimestamps: {
        'topic:normal': 2000, // En el celu marcó "Dudo" más tarde
        'oral:oral-bayes': 2000,
      },
      progress: {
        ...EMPTY_ENVELOPE.progress,
        xp: 150,
        reviewedTopics: [],
        topicConfidence: { normal: 'shaky' },
        oralCardStatus: { 'oral-bayes': 'known' },
      },
    };

    const merged = mergeProgressEnvelopes(pcEnv, phoneEnv);
    expect(merged.progress.xp).toBe(150);
    expect(merged.progress.topicConfidence?.binomial).toBe('mastered');
    expect(merged.progress.topicConfidence?.normal).toBe('shaky');
    expect(merged.progress.reviewedTopics).toEqual(['binomial']);
    expect(merged.progress.oralCardStatus?.['oral-bayes']).toBe('known');
  });

  it('codifica y decodifica respaldos manuales preservando acentos y metadatos', () => {
    // Proveer btoa/atob en entorno Node de Vitest si hiciera falta
    if (typeof globalThis.window === 'undefined') {
      Object.assign(globalThis, {
        window: {
          btoa: (s: string) => Buffer.from(s, 'binary').toString('base64'),
          atob: (s: string) => Buffer.from(s, 'base64').toString('binary'),
        },
      });
    } else if (!globalThis.window.btoa) {
      globalThis.window.btoa = (s: string) => Buffer.from(s, 'binary').toString('base64');
      globalThis.window.atob = (s: string) => Buffer.from(s, 'base64').toString('binary');
    }

    const sample: SyncedProgressEnvelope = {
      ...EMPTY_ENVELOPE,
      syncCode: sanitizeSyncCode('Seba UB 2026!'),
      updatedAt: 5000,
      progress: {
        ...EMPTY_ENVELOPE.progress,
        xp: 210,
        reviewedTopics: ['hipergeométrica'],
        topicConfidence: { hipergeométrica: 'mastered' },
      },
    };

    const encoded = encodeBackupSnapshot(sample);
    expect(encoded.startsWith('PLUB1:')).toBe(true);

    const decoded = decodeBackupSnapshot(encoded);
    expect(decoded).not.toBeNull();
    expect(decoded?.syncCode).toBe('sebaub2026');
    expect(decoded?.progress.xp).toBe(210);
    expect(decoded?.progress.reviewedTopics).toEqual(['hipergeométrica']);
  });
});
