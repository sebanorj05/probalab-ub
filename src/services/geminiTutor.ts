import { GoogleGenAI } from '@google/genai';
import type { TutorContextPayload, TutorExplainStyle } from '../types/proba';
import type { GlobalMasteryReport } from '../utils/masteryEngine';

export type GeminiModelId =
  | 'gemini-4-hydrogen'
  | 'gemini-3.5-flash-lite'
  | 'gemini-3.1-flash-lite'
  | 'gemini-4-argon';

export const GEMINI_FALLBACK_ORDER: readonly GeminiModelId[] = [
  'gemini-4-hydrogen',
  'gemini-3.5-flash-lite',
  'gemini-3.1-flash-lite',
  'gemini-4-argon',
];

export interface GeminiExecutionMeta {
  requestedModel: GeminiModelId;
  usedModel: GeminiModelId;
  usedFallback: boolean;
}

export interface GeminiConnectionTestResult {
  ok: boolean;
  usedModel?: GeminiModelId;
  usedFallback?: boolean;
  error?: string;
}

export interface RunGeminiOptions {
  retryDelayMs?: number;
  systemInstruction?: string;
}

const KEY_STORAGE = 'probalab_ub_gemini_key';
const MODEL_STORAGE = 'probalab_ub_gemini_model';
const DEFAULT_MODEL: GeminiModelId = 'gemini-4-hydrogen';

let lastGeminiMeta: GeminiExecutionMeta | null = null;

export function getLastGeminiMeta(): GeminiExecutionMeta | null {
  return lastGeminiMeta ? { ...lastGeminiMeta } : null;
}

export function resetLastGeminiMeta(): void {
  lastGeminiMeta = null;
}

const UB_SYSTEM_INSTRUCTION = `Sos un docente ayudante de Probabilidad y Estadística de la Universidad de Belgrano (Cátedra Kleiner).
Hablás siempre en español rioplatense ("vos", "planteá", "definí", "fijate"), de forma clara, rigurosa y alentadora.
Reglas obligatorias de la cátedra UB que debés respetar siempre:
- En Descriptiva: Sturges redondea k = 1 + 3.322·log10(n) al entero MÁS PRÓXIMO (nunca truncar hacia abajo); homogeneidad con CV < 20%; outliers con vallas de Tukey Q1 - 1.5·IQR y Q3 + 1.5·IQR; el "20% superior" es P80 (no P20).
- En Bayes y Probabilidad: definir siempre los sucesos/causas C_i y el efecto E con letras mayúsculas y dibujar el árbol antes de hacer cuentas; no confundir P(A|B) con P(B|A) ni excluyentes con independientes.
- En Discretas: cuidar bordes estrictos en enteros ("menos de 5" es ≤ 4, "más de 70" es ≥ 71 = 1 - P(X ≤ 70)); en Poisson siempre escalar λ = v·d con regla de tres; en Binomial condicional NUNCA achicar n, usar P(A ∩ B)/P(B).
- En Normal: revisar si dieron varianza σ² o desvío σ y unificar unidades antes de estandarizar Z = (X - μ)/σ; Regla Empírica UB: 68.26% / 95.44% / 99.74%.
- En Combinados (2 etapas): definir dos variables distintas (X para Etapa 1, Y para Etapa 2) y explicar por qué cambia la unidad contada.
Respondé en Markdown conciso y estructurado, usando LaTeX claro cuando haga falta.`;

function hasStorage(): boolean {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}

export function getGeminiApiKey(): string {
  if (!hasStorage()) return '';
  try {
    return (window.localStorage.getItem(KEY_STORAGE) ?? '').trim();
  } catch {
    return '';
  }
}

export function saveGeminiApiKey(key: string): void {
  if (!hasStorage()) return;
  try {
    const trimmed = key.trim();
    if (!trimmed) {
      window.localStorage.removeItem(KEY_STORAGE);
    } else {
      window.localStorage.setItem(KEY_STORAGE, trimmed);
    }
  } catch {
    // Ignorar errores de almacenamiento
  }
}

export function clearGeminiApiKey(): void {
  if (!hasStorage()) return;
  try {
    window.localStorage.removeItem(KEY_STORAGE);
  } catch {
    // Ignorar errores de almacenamiento
  }
}

export function getGeminiModel(): GeminiModelId {
  if (!hasStorage()) return DEFAULT_MODEL;
  try {
    const raw = window.localStorage.getItem(MODEL_STORAGE);
    if (raw && (GEMINI_FALLBACK_ORDER as readonly string[]).includes(raw)) {
      return raw as GeminiModelId;
    }
    return DEFAULT_MODEL;
  } catch {
    return DEFAULT_MODEL;
  }
}

export function saveGeminiModel(model: GeminiModelId): void {
  if (!hasStorage()) return;
  try {
    window.localStorage.setItem(MODEL_STORAGE, model);
  } catch {
    // Ignorar errores de almacenamiento
  }
}

function extractErrorText(err: unknown): string {
  if (typeof err === 'string') return err;
  if (err instanceof Error) {
    const extra: string[] = [err.message];
    const anyErr = err as Error & { status?: unknown; code?: unknown };
    if (anyErr.status !== undefined) extra.push(String(anyErr.status));
    if (anyErr.code !== undefined) extra.push(String(anyErr.code));
    return extra.filter(Boolean).join(' ');
  }
  if (err && typeof err === 'object') {
    const obj = err as Record<string, unknown>;
    const parts: string[] = [];
    if (obj.status !== undefined) parts.push(String(obj.status));
    if (obj.code !== undefined) parts.push(String(obj.code));
    if (typeof obj.message === 'string') parts.push(obj.message);
    if (obj.error && typeof obj.error === 'object') {
      const nested = obj.error as Record<string, unknown>;
      if (nested.code !== undefined) parts.push(String(nested.code));
      if (typeof nested.status === 'string') parts.push(nested.status);
      if (typeof nested.message === 'string') parts.push(nested.message);
    }
    if (parts.length > 0) return parts.join(' ');
    try {
      return JSON.stringify(err);
    } catch {
      return String(err);
    }
  }
  return String(err ?? '');
}

export function isAuthGeminiError(err: unknown): boolean {
  const text = extractErrorText(err);
  return /\b(401|403)\b|API_KEY_INVALID|invalid api key/i.test(text);
}

export function isTransientGeminiError(err: unknown): boolean {
  const text = extractErrorText(err);
  return /\b(503|429)\b|high demand|unavailable|resource_exhausted|overloaded|timeout|network/i.test(
    text
  );
}

function delay(ms: number): Promise<void> {
  if (ms <= 0) return Promise.resolve();
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function buildModelChain(preferred: GeminiModelId): GeminiModelId[] {
  return [preferred, ...GEMINI_FALLBACK_ORDER.filter((m) => m !== preferred)];
}

export async function runGeminiInteraction(
  apiKey: string,
  model: GeminiModelId,
  input: string,
  options: RunGeminiOptions = {}
): Promise<string> {
  const cleanKey = apiKey.trim();
  if (!cleanKey) {
    throw new Error('No hay una API Key de Gemini configurada.');
  }

  const retryDelayMs = options.retryDelayMs ?? 450;
  const systemInstruction = options.systemInstruction ?? UB_SYSTEM_INSTRUCTION;
  const ai = new GoogleGenAI({ apiKey: cleanKey });
  const chain = buildModelChain(model);
  let lastError: unknown = null;

  for (let i = 0; i < chain.length; i++) {
    const candidate = chain[i];
    const maxAttempts = i === 0 ? 2 : 1;

    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      try {
        const interaction = await ai.interactions.create({
          model: candidate,
          system_instruction: systemInstruction,
          input,
          store: false,
        });

        const text = interaction.output_text?.trim();
        if (!text) {
          throw new Error('Gemini devolvió una respuesta vacía.');
        }

        lastGeminiMeta = {
          requestedModel: model,
          usedModel: candidate,
          usedFallback: candidate !== model,
        };
        return text;
      } catch (err) {
        lastError = err;

        if (isAuthGeminiError(err)) {
          throw new Error(
            'Tu API Key de Gemini es inválida o no tiene permisos (401/403). Revisala en "Configurar Gemini API".'
          );
        }

        if (!isTransientGeminiError(err)) {
          throw err instanceof Error
            ? err
            : new Error(extractErrorText(err) || 'Error inesperado al consultar Gemini.');
        }

        if (attempt === 0 && maxAttempts > 1) {
          await delay(retryDelayMs);
        }
      }
    }
  }

  const detail = extractErrorText(lastError);
  throw new Error(
    `Todos los modelos de Gemini están con saturación o demanda alta temporal (${detail || '503/429'}). Probá de nuevo en unos segundos o usá el modo offline.`
  );
}

function formatContextBlock(ctx: TutorContextPayload): string {
  const lines: string[] = [`Tema / Consigna: ${ctx.title}`];
  if (ctx.areaId) lines.push(`Eje del programa: ${ctx.areaId}`);
  if (ctx.prompt) lines.push(`Enunciado o pregunta: ${ctx.prompt}`);
  lines.push(`Resumen base: ${ctx.summary}`);
  if (ctx.formulaTex) lines.push(`Fórmula LaTeX: ${ctx.formulaTex}`);
  if (ctx.oralPitch) lines.push(`Pitch oral esperado: ${ctx.oralPitch}`);
  if (ctx.oralSteps && ctx.oralSteps.length > 0) {
    lines.push(
      `Pasos esperados en pizarrón:\n${ctx.oralSteps.map((s, i) => `${i + 1}. ${s}`).join('\n')}`
    );
  }
  if (ctx.pitfall) lines.push(`Trampa típica de cátedra: ${ctx.pitfall}`);
  return lines.join('\n\n');
}

export async function askGeminiExplain(
  ctx: TutorContextPayload,
  style: TutorExplainStyle,
  customQuestion?: string
): Promise<string> {
  const stylePrompt: Record<TutorExplainStyle, string> = {
    analogia:
      'Explicame este tema con una analogía cotidiana bien intuitiva en argentino, y después conectalo con las hipótesis matemáticas exactas que exige la cátedra.',
    'desde-cero':
      'Explicamelo desde cero paso a paso como si recién arrancara a estudiar la materia: qué problema resuelve, qué datos mirás en el enunciado y cómo lo planteás en la hoja.',
    'ejemplo-ub':
      'Armame un ejemplo numérico corto estilo parcial/final de la UB (Cátedra Kleiner) con datos realistas, planteo paso a paso y resultado comentado.',
    trampa:
      'Mostrame cuál es la trampa típica donde cae la mayoría en este tema, por qué está mal ese razonamiento y cómo evitarla con una regla rápida.',
  };

  const extra = customQuestion?.trim()
    ? `\n\nDuda puntual del alumno: "${customQuestion.trim()}"`
    : '';

  const input = `${formatContextBlock(ctx)}\n\nPedido del alumno (${style}): ${stylePrompt[style]}${extra}`;

  return runGeminiInteraction(getGeminiApiKey(), getGeminiModel(), input);
}

export async function askGeminiEvaluateOral(
  ctx: TutorContextPayload,
  userAttempt: string
): Promise<string> {
  const input = `Evaluá la siguiente respuesta oral de un alumno que se está preparando para el examen final oral de Probabilidad y Estadística (FI-UB Cátedra Kleiner).

Nota importante: la respuesta del alumno puede provenir de un traductor de micrófono a texto (dictado por voz). Interpretá con naturalidad expresiones matemáticas habladas (por ejemplo "equis menor o igual a cuatro", "sigma cuadrado", "landa igual a v por d", "probabilidad de A dado B", o transcripciones fonéticas como "valles" por Bayes o "pasón" por Poisson) sin penalizar puntuación ni falta de símbolos tipeados; evaluá el rigor conceptual y matemático de lo que dijo.

Contexto de la pregunta:
${formatContextBlock(ctx)}

Respuesta del alumno:
"${userAttempt.trim()}"

Devolvé una devolución directa en español rioplatense con:
1. **Qué defendiste bien** (aciertos conceptuales o de notación).
2. **Qué te faltó o conviene ajustar** (hipótesis, fórmulas, definición de variables o bordes).
3. **Posible repregunta del profesor** en el pizarrón para probarte.
4. **Puntaje orientativo (1 a 10)** y un tip final de cierre en una oración.`;

  return runGeminiInteraction(getGeminiApiKey(), getGeminiModel(), input);
}

/**
 * Normaliza transcripciones fonéticas frecuentes del dictado por voz en español
 * para términos propios de Probabilidad y Estadística (Cátedra Kleiner).
 */
export function normalizeProbabilitySpeechTerms(raw: string): string {
  if (!raw) return '';
  return raw
    .replace(/\b(teorema|regla|f[oó]rmula)\s+de\s+valles\b/gi, '$1 de Bayes')
    .replace(/\bbayes\b/gi, 'Bayes')
    .replace(
      /\b(distribuci[oó]n|modelo|proceso|ley)\s+de\s+(pas[oó]n|poas[oó]n|puas[oó]n)\b/gi,
      '$1 de Poisson'
    )
    .replace(/\b(pas[oó]n|poas[oó]n|puas[oó]n)\b/gi, 'Poisson')
    .replace(/\bpoisson\b/gi, 'Poisson')
    .replace(/\b(regla|f[oó]rmula|criterio)\s+de\s+(esturges|esturyes|sturges)\b/gi, '$1 de Sturges')
    .replace(/\b(vallas|cercos)\s+de\s+(tuquey|tuki|tukey)\b/gi, '$1 de Tukey')
    .replace(/\b(c[aá]tedra\s+)?(clainer|kleiner)\b/gi, (_, prefix: string | undefined) =>
      prefix ? `${prefix}Kleiner` : 'Kleiner'
    )
    .replace(/\bhiper\s+geom[eé]trica\b/gi, 'Hipergeométrica');
}

export async function transcribeAudioWithGemini(
  audioBase64: string,
  mimeType: string,
  topicHint?: string,
  options: { retryDelayMs?: number } = {}
): Promise<string> {
  const cleanKey = getGeminiApiKey();
  if (!cleanKey) {
    throw new Error(
      'Para transcribir audio con Gemini necesitás configurar tu API Key en la pestaña 3 del Tutor.'
    );
  }

  const cleanBase64 = audioBase64.includes(',')
    ? audioBase64.split(',')[1].trim()
    : audioBase64.trim();

  if (!cleanBase64) {
    return '';
  }

  const normalizedMime = (mimeType.split(';')[0] || 'audio/webm').trim();
  const retryDelayMs = options.retryDelayMs ?? 450;
  const ai = new GoogleGenAI({ apiKey: cleanKey });

  const preferred = getGeminiModel();
  const candidates: string[] = [
    'gemini-3.5-transcribe',
    preferred,
    ...GEMINI_FALLBACK_ORDER.filter((m) => m !== preferred),
  ];
  const uniqueCandidates = Array.from(new Set(candidates));

  const contextNote = topicHint?.trim()
    ? ` El alumno está hablando sobre: "${topicHint.trim()}".`
    : '';

  const prompt = `Transcribí fielmente al español rioplatense lo que dice el alumno en este audio de práctica de examen oral de Probabilidad y Estadística.${contextNote}
Escribí correctamente términos matemáticos si aparecen (como Bayes, Poisson, Binomial, Hipergeométrica, Normal, Sturges, Tukey, Kleiner, μ, σ, σ², λ, P(A|B), X ≤ k).
Devolvé ÚNICAMENTE el texto transcripto limpio, sin comillas ni comentarios adicionales. Si el audio está en silencio o no hay voz inteligible, devolvé exactamente la palabra SILENCIO.`;

  let lastError: unknown = null;

  for (let i = 0; i < uniqueCandidates.length; i++) {
    const candidate = uniqueCandidates[i];
    const maxAttempts = i === 0 ? 2 : 1;

    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      try {
        const interaction = await ai.interactions.create({
          model: candidate,
          system_instruction:
            'Sos un transcriptor preciso de respuestas orales de Probabilidad y Estadística en español.',
          input: [
            {
              type: 'audio',
              data: cleanBase64,
              mime_type: normalizedMime,
            },
            {
              type: 'text',
              text: prompt,
            },
          ],
          store: false,
        });

        const rawOut = (interaction.output_text ?? '').trim();
        if (!rawOut || /^silencio\.?$/i.test(rawOut)) {
          return '';
        }
        return normalizeProbabilitySpeechTerms(rawOut);
      } catch (err) {
        lastError = err;

        if (isAuthGeminiError(err)) {
          throw new Error(
            'Tu API Key de Gemini es inválida o no tiene permisos (401/403). Revisala en "Configurar Gemini API".'
          );
        }

        // Si gemini-3.5-transcribe no está habilitado para la cuenta o hay saturación, probar el siguiente modelo multimodal
        const errText = extractErrorText(err);
        const isModelUnsupported = /\b(400|404)\b|not found|not supported/i.test(errText);

        if (!isTransientGeminiError(err) && !(candidate === 'gemini-3.5-transcribe' && isModelUnsupported)) {
          throw err instanceof Error
            ? err
            : new Error(errText || 'No se pudo transcribir el audio con Gemini.');
        }

        if (attempt === 0 && maxAttempts > 1 && isTransientGeminiError(err)) {
          await delay(retryDelayMs);
        } else {
          break;
        }
      }
    }
  }

  const detail = extractErrorText(lastError);
  throw new Error(
    `No pudimos transcribir el audio en este momento (${detail || 'alta demanda'}). Probá de nuevo en unos segundos.`
  );
}

export async function askGeminiStudyPlan(
  report: GlobalMasteryReport
): Promise<string> {
  const areaLines = report.areas
    .map(
      (a) =>
        `- ${a.title}: ${a.hasData ? `${a.score}% (${a.level})` : 'Sin datos'} | Teoría: ${a.theoryMastered}/${a.theoryTotal} dominados (${a.theoryShaky} flojos, ${a.theoryUnknown} sin saber) | Oral: ${a.oralKnown}/${a.oralTotal} sabidas (${a.oralReview + a.oralBlank} pendientes) | Arena: ${a.arenaCorrect}/${a.arenaTotal} aciertos`
    )
    .join('\n');

  const input = `Armá un plan de estudio concreto y accionable para este alumno de Probabilidad y Estadística (UB Cátedra Kleiner) según su diagnóstico actual en ProbaLab UB:

Puntaje global: ${report.overallScore}% (${report.overallLevel})
Temas repasados: ${report.totalReviewedTopics}/${report.totalTopics}
Tarjetas orales dominadas: ${report.totalOralKnown}/${report.totalOralCards}
Precisión en Arena: ${report.totalArenaCorrect}/${report.totalArenaAttempts}
Recomendación automática principal: ${report.nextBestAction}

Detalle por eje:
${areaLines}

Organizá la respuesta en:
1. **Diagnóstico breve** (en qué estás sólido y dónde está el mayor riesgo de bochazo o descuento de puntaje).
2. **Plan en 3 bloques de estudio** (qué hacer hoy primero, qué reforzar después y cómo cerrarlo con Radar / Pre-Papel / Modo Oral dentro de la app).
3. **Recordatorio anti-trampas** adaptado a tus ejes más flojos.`;

  return runGeminiInteraction(getGeminiApiKey(), getGeminiModel(), input);
}

export async function testGeminiConnectionDetailed(
  apiKey: string,
  model: GeminiModelId,
  options: { retryDelayMs?: number } = {}
): Promise<GeminiConnectionTestResult> {
  const cleanKey = apiKey.trim();
  if (!cleanKey) {
    return { ok: false, error: 'No hay una API Key de Gemini configurada.' };
  }
  try {
    const text = await runGeminiInteraction(
      cleanKey,
      model,
      'Respondé únicamente con la palabra OK.',
      {
        retryDelayMs: options.retryDelayMs,
        systemInstruction: 'Respondé breve en español.',
      }
    );
    if (!text) {
      return { ok: false, error: 'Gemini devolvió una respuesta vacía.' };
    }
    const meta = getLastGeminiMeta();
    return {
      ok: true,
      usedModel: meta?.usedModel ?? model,
      usedFallback: meta?.usedFallback ?? false,
    };
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message
        : extractErrorText(err) || 'No pudimos validar la clave o el modelo seleccionado.';
    return { ok: false, error: message };
  }
}

export async function testGeminiConnection(
  apiKey: string,
  model: GeminiModelId
): Promise<boolean> {
  const result = await testGeminiConnectionDetailed(apiKey, model);
  return result.ok;
}

export function buildOfflineExplanation(
  ctx: TutorContextPayload,
  style: TutorExplainStyle
): string {
  const stepsText =
    ctx.oralSteps && ctx.oralSteps.length > 0
      ? ctx.oralSteps.map((s, i) => `${i + 1}. ${s}`).join('\n')
      : '1. Definí claramente la variable aleatoria o los sucesos.\n2. Verificá las hipótesis del modelo.\n3. Traducí las desigualdades y parámetros a la misma unidad.\n4. Planteá la fórmula antes de reemplazar números.';

  const formulaLine = ctx.formulaTex
    ? `\n**Expresión clave:**\n\`${ctx.formulaTex}\`\n`
    : '';

  const pitfallLine = ctx.pitfall
    ? ctx.pitfall
    : 'Revisá siempre las unidades, la diferencia entre varianza σ² y desvío σ, y los bordes estrictos (< vs ≤) en discretas.';

  switch (style) {
    case 'analogia':
      return [
        `### Analogía rápida · ${ctx.title}`,
        '',
        ctx.oralPitch
          ? `Pensalo así: ${ctx.oralPitch}`
          : `La idea central de **${ctx.title}** es: ${ctx.summary}`,
        '',
        ctx.prompt ? `**En concreto para esta consigna:** ${ctx.prompt}` : '',
        formulaLine,
        `**Ojo en el examen:** ${pitfallLine}`,
      ]
        .filter(Boolean)
        .join('\n');

    case 'desde-cero':
      return [
        `### Desde cero · ${ctx.title}`,
        '',
        `**Qué tenés que entender primero:** ${ctx.summary}`,
        '',
        '**Paso a paso para la hoja:**',
        stepsText,
        formulaLine,
        `**Checklist antes de entregar:** ${pitfallLine}`,
      ]
        .filter(Boolean)
        .join('\n');

    case 'ejemplo-ub':
      return [
        `### Planteo modelo UB · ${ctx.title}`,
        '',
        ctx.prompt
          ? `**Caso de referencia:** ${ctx.prompt}`
          : `**Situación típica:** ${ctx.summary}`,
        '',
        '**Estructura que espera Cátedra Kleiner:**',
        stepsText,
        formulaLine,
        `**Tip de corrección:** Escribí siempre el modelo y los parámetros explícitos antes de calcular. ${pitfallLine}`,
      ]
        .filter(Boolean)
        .join('\n');

    case 'trampa':
      return [
        `### Trampa de cátedra · ${ctx.title}`,
        '',
        `**Dónde cae la mayoría:** ${pitfallLine}`,
        '',
        `**Cómo evitarla:** ${ctx.summary}`,
        formulaLine,
        '**Regla de seguridad:**\n' + stepsText,
      ]
        .filter(Boolean)
        .join('\n');
  }
}

export function buildOfflineStudyPlan(report: GlobalMasteryReport): string {
  const activeCount = report.areas.filter((a) => a.hasData).length;
  const topWeak = report.weakestAreas.slice(0, 3);

  const lines: string[] = [
    `### Plan de estudio offline · Nivel global: ${report.overallScore}% (${report.overallLevel})`,
    '',
    `**Estado actual:** ${activeCount}/6 ejes con actividad · ${report.totalReviewedTopics}/${report.totalTopics} temas dominados · ${report.totalOralKnown}/${report.totalOralCards} tarjetas orales sabidas · ${report.totalArenaCorrect}/${report.totalArenaAttempts} aciertos en Arena.`,
    '',
    `**Próximo paso recomendado:** ${report.nextBestAction}`,
    '',
    '### Prioridades sugeridas',
  ];

  if (topWeak.length === 0) {
    lines.push(
      '- Ya tenés todos los ejes en nivel Dominado. Mantené el ritmo haciendo una tanda de **Simulacro Pre-Papel** y defendiendo tarjetas de dificultad Alta en el **Modo Oral**.'
    );
  } else {
    topWeak.forEach((area, idx) => {
      const statusBadge = area.hasData
        ? `${area.score}% (${area.level})`
        : 'Sin datos';
      lines.push(
        `${idx + 1}. **${area.title}** — ${statusBadge}: ${area.recommendedAction}`
      );
    });
  }

  lines.push(
    '',
    '### Rutina sugerida de 25 minutos',
    '- **10 min:** Entrá a **Teoría & Machete** y marcá tu confianza real (`Lo sé` / `Dudo` / `No sé`) en el eje prioritario.',
    '- **10 min:** Jugá una ronda de **Radar de Modelos** o **Cazador de Trampas** en la Arena.',
    '- **5 min:** Defendé 3 tarjetas del **Modo Oral** en voz alta mirando los pasos de pizarrón.'
  );

  return lines.join('\n');
}
