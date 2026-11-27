import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { TutorContextPayload } from '../../types/proba';
import type { GlobalMasteryReport } from '../../utils/masteryEngine';

const mockCreate = vi.fn();

vi.mock('@google/genai', () => {
  return {
    GoogleGenAI: class {
      interactions = {
        create: mockCreate,
      };
    },
  };
});

import {
  askGeminiEvaluateOral,
  askGeminiExplain,
  askGeminiStudyPlan,
  buildOfflineExplanation,
  buildOfflineStudyPlan,
  getLastGeminiMeta,
  normalizeProbabilitySpeechTerms,
  resetLastGeminiMeta,
  runGeminiInteraction,
  saveGeminiApiKey,
  saveGeminiModel,
  testGeminiConnectionDetailed,
  transcribeAudioWithGemini,
} from '../geminiTutor';

function createLocalStorageMock() {
  const store = new Map<string, string>();
  return {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => {
      store.set(key, value);
    },
    removeItem: (key: string) => {
      store.delete(key);
    },
    clear: () => {
      store.clear();
    },
  };
}

const SAMPLE_CTX: TutorContextPayload = {
  title: 'Distribución Binomial',
  areaId: 'modelos-discretos',
  prompt: 'Se inspeccionan 10 piezas con probabilidad de falla p = 0.2.',
  summary: 'Conteo de éxitos en n ensayos independientes con probabilidad p constante.',
  formulaTex: 'P(X = k) = \\binom{n}{k} p^k (1-p)^{n-k}',
  oralPitch: 'Definí X = cantidad de piezas falladas en 10 ensayos independientes.',
  oralSteps: [
    'Definir X y sus unidades.',
    'Verificar independencia y p constante.',
    'Plantear la fórmula antes de calcular.',
  ],
  pitfall: 'En Binomial condicional nunca achicar n.',
  mode: 'explain',
};

const SAMPLE_AREA = {
  areaId: 'modelos-discretos' as const,
  order: 4,
  title: '4. Modelos Discretos',
  subtitle: 'Binomial, Poisson e Hipergeométrica',
  accent: 'sky' as const,
  score: 45,
  level: 'Flojo' as const,
  hasData: true,
  theoryScore: 50,
  oralScore: 40,
  arenaScore: 40,
  theoryMastered: 1,
  theoryShaky: 2,
  theoryUnknown: 1,
  theoryRated: 4,
  theoryTotal: 4,
  oralKnown: 1,
  oralReview: 2,
  oralBlank: 1,
  oralRated: 4,
  oralTotal: 4,
  arenaCorrect: 2,
  arenaWrong: 3,
  arenaTotal: 5,
  weakTopicIds: ['binomial'],
  weakOralCardIds: ['oral-disc-1'],
  recommendedAction: 'Repasar bordes estrictos en Binomial y Poisson.',
};

const SAMPLE_REPORT: GlobalMasteryReport = {
  overallScore: 62,
  overallLevel: 'En proceso',
  totalReviewedTopics: 8,
  totalTopics: 18,
  totalOralKnown: 10,
  totalOralCards: 25,
  totalArenaCorrect: 14,
  totalArenaAttempts: 20,
  nextBestAction: 'Reforzar Modelos Discretos en la Arena.',
  strongestArea: null,
  areas: [SAMPLE_AREA],
  weakestAreas: [SAMPLE_AREA],
};

describe('geminiTutor resilience & offline fallbacks', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    resetLastGeminiMeta();
    const storage = createLocalStorageMock();
    vi.stubGlobal('window', { localStorage: storage });
    saveGeminiApiKey('AIza-test-key-123');
    saveGeminiModel('gemini-4-hydrogen');
  });

  it('reintenta exitosamente en el mismo modelo tras un error 503 transitorio', async () => {
    mockCreate
      .mockRejectedValueOnce(new Error('503 gemini-4-hydrogen is currently experiencing high demand'))
      .mockResolvedValueOnce({ output_text: 'Explicación exitosa tras reintento.' });

    const text = await runGeminiInteraction('AIza-test-key-123', 'gemini-4-hydrogen', 'Hola', {
      retryDelayMs: 0,
    });

    expect(text).toBe('Explicación exitosa tras reintento.');
    expect(mockCreate).toHaveBeenCalledTimes(2);
    expect(mockCreate.mock.calls[0][0].model).toBe('gemini-4-hydrogen');
    expect(mockCreate.mock.calls[1][0].model).toBe('gemini-4-hydrogen');
    expect(getLastGeminiMeta()).toEqual({
      requestedModel: 'gemini-4-hydrogen',
      usedModel: 'gemini-4-hydrogen',
      usedFallback: false,
    });
  });

  it('hace fallback automático de gemini-4-hydrogen a gemini-3.5-flash-lite en askGeminiExplain, askGeminiEvaluateOral y askGeminiStudyPlan', async () => {
    // 1) askGeminiExplain: 2 fallos 503 en hydrogen -> éxito en 3.5-flash-lite
    mockCreate
      .mockRejectedValueOnce(new Error('503 high demand'))
      .mockRejectedValueOnce(new Error('503 high demand'))
      .mockResolvedValueOnce({ output_text: 'Explicación por fallback.' });

    const explainRes = await askGeminiExplain(SAMPLE_CTX, 'analogia');
    expect(explainRes).toBe('Explicación por fallback.');
    expect(mockCreate.mock.calls.map((c) => c[0].model)).toEqual([
      'gemini-4-hydrogen',
      'gemini-4-hydrogen',
      'gemini-3.5-flash-lite',
    ]);
    expect(getLastGeminiMeta()).toEqual({
      requestedModel: 'gemini-4-hydrogen',
      usedModel: 'gemini-3.5-flash-lite',
      usedFallback: true,
    });

    // 2) askGeminiEvaluateOral
    mockCreate.mockReset();
    mockCreate
      .mockRejectedValueOnce(new Error('503 high demand'))
      .mockRejectedValueOnce(new Error('503 high demand'))
      .mockResolvedValueOnce({ output_text: 'Evaluación oral por fallback.' });

    const oralRes = await askGeminiEvaluateOral(SAMPLE_CTX, 'Defino X como cantidad de fallas.');
    expect(oralRes).toBe('Evaluación oral por fallback.');
    expect(getLastGeminiMeta()).toEqual({
      requestedModel: 'gemini-4-hydrogen',
      usedModel: 'gemini-3.5-flash-lite',
      usedFallback: true,
    });

    // 3) askGeminiStudyPlan
    mockCreate.mockReset();
    mockCreate
      .mockRejectedValueOnce(new Error('503 high demand'))
      .mockRejectedValueOnce(new Error('503 high demand'))
      .mockResolvedValueOnce({ output_text: 'Plan de estudio por fallback.' });

    const planRes = await askGeminiStudyPlan(SAMPLE_REPORT);
    expect(planRes).toBe('Plan de estudio por fallback.');
    expect(getLastGeminiMeta()).toEqual({
      requestedModel: 'gemini-4-hydrogen',
      usedModel: 'gemini-3.5-flash-lite',
      usedFallback: true,
    });
  });

  it('falla rápido sin reintentos ni fallback ante error 401 / API key inválida', async () => {
    mockCreate.mockRejectedValueOnce(new Error('401 API_KEY_INVALID: invalid api key'));

    await expect(
      runGeminiInteraction('bad-key', 'gemini-4-hydrogen', 'Hola', { retryDelayMs: 0 })
    ).rejects.toThrow(/inválida|401\/403/i);

    expect(mockCreate).toHaveBeenCalledTimes(1);
    expect(getLastGeminiMeta()).toBeNull();
  });

  it('testGeminiConnectionDetailed informa éxito con fallback y error ante key inválida', async () => {
    mockCreate
      .mockRejectedValueOnce(new Error('503 high demand'))
      .mockRejectedValueOnce(new Error('503 high demand'))
      .mockResolvedValueOnce({ output_text: 'OK' });

    const okResult = await testGeminiConnectionDetailed('AIza-test', 'gemini-4-hydrogen', {
      retryDelayMs: 0,
    });
    expect(okResult).toEqual({
      ok: true,
      usedModel: 'gemini-3.5-flash-lite',
      usedFallback: true,
    });

    mockCreate.mockReset();
    mockCreate.mockRejectedValueOnce(new Error('401 API_KEY_INVALID'));

    const badResult = await testGeminiConnectionDetailed('bad-key', 'gemini-4-hydrogen', {
      retryDelayMs: 0,
    });
    expect(badResult.ok).toBe(false);
    expect(badResult.error).toMatch(/inválida|401\/403/i);
    expect(mockCreate).toHaveBeenCalledTimes(1);
  });

  it('generadores offline funcionan para los 4 estilos y para el plan de estudio', () => {
    const styles = ['analogia', 'desde-cero', 'ejemplo-ub', 'trampa'] as const;
    for (const style of styles) {
      const md = buildOfflineExplanation(SAMPLE_CTX, style);
      expect(md).toContain(SAMPLE_CTX.title);
      expect(md.length).toBeGreaterThan(40);
    }

    const plan = buildOfflineStudyPlan(SAMPLE_REPORT);
    expect(plan).toContain('Plan de estudio offline');
    expect(plan).toContain('62%');
    expect(plan).toContain('4. Modelos Discretos');
  });

  it('normaliza transcripciones fonéticas comunes de Probabilidad al dictar por micrófono', () => {
    const raw =
      'Por el teorema de valles y la distribución de pasón con la regla de esturges y vallas de tuki en la cátedra clainer';
    const normalized = normalizeProbabilitySpeechTerms(raw);
    expect(normalized).toContain('teorema de Bayes');
    expect(normalized).toContain('distribución de Poisson');
    expect(normalized).toContain('regla de Sturges');
    expect(normalized).toContain('vallas de Tukey');
    expect(normalized).toContain('cátedra Kleiner');
  });

  it('transcribeAudioWithGemini limpia el mimeType y hace fallback si gemini-3.5-transcribe no está disponible', async () => {
    mockCreate
      .mockRejectedValueOnce(new Error('404 model gemini-3.5-transcribe not found'))
      .mockResolvedValueOnce({
        output_text: 'Defino X como cantidad de fallas por el teorema de valles.',
      });

    const text = await transcribeAudioWithGemini(
      'data:audio/webm;codecs=opus;base64,AAAA',
      'audio/webm;codecs=opus',
      'Teorema de Bayes',
      { retryDelayMs: 0 }
    );

    expect(text).toBe('Defino X como cantidad de fallas por el teorema de Bayes.');
    expect(mockCreate).toHaveBeenCalledTimes(2);
    expect(mockCreate.mock.calls[0][0].model).toBe('gemini-3.5-transcribe');
    expect(mockCreate.mock.calls[1][0].model).toBe('gemini-4-hydrogen');
    expect(mockCreate.mock.calls[0][0].input[0]).toEqual({
      type: 'audio',
      data: 'AAAA',
      mime_type: 'audio/webm',
    });
  });
});
