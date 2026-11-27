import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Bot,
  CheckCircle2,
  ExternalLink,
  Eye,
  EyeOff,
  KeyRound,
  Lightbulb,
  Loader2,
  Mic,
  MicOff,
  Send,
  ShieldCheck,
  Sparkles,
  Square,
  Trash2,
  WifiOff,
  X,
} from 'lucide-react';
import { useTutor } from '../../context/TutorContext';
import { useSpeechToText } from '../../hooks/useSpeechToText';
import {
  askGeminiEvaluateOral,
  askGeminiExplain,
  buildOfflineExplanation,
  clearGeminiApiKey,
  getGeminiApiKey,
  getGeminiModel,
  getLastGeminiMeta,
  isAuthGeminiError,
  isTransientGeminiError,
  saveGeminiApiKey,
  saveGeminiModel,
  testGeminiConnectionDetailed,
  type GeminiExecutionMeta,
  type GeminiModelId,
} from '../../services/geminiTutor';
import type { TutorContextPayload, TutorExplainStyle } from '../../types/proba';
import { MathFormula } from '../MathFormula';
import { TutorMarkdown } from './TutorMarkdown';

type TutorTab = 'explain' | 'oral' | 'settings';

const DEFAULT_TUTOR_CONTEXT: TutorContextPayload = {
  title: 'Probabilidad y Estadística · Panorama General UB',
  summary:
    'Antes de hacer cuentas, identificá la estructura del problema: resumen de muestra (Descriptiva), sucesos y causas (Bayes / Contingencia), conteos discretos (Binomial, Poisson, Hipergeométrica), mediciones continuas (Normal) o modelos combinados en 2 etapas.',
  formulaTex: String.raw`P(C_i \mid E) = \frac{P(C_i)\,P(E \mid C_i)}{\sum_j P(C_j)\,P(E \mid C_j)}`,
  oralPitch:
    'En el examen oral de Cátedra Kleiner siempre arrancás definiendo la variable aleatoria o los sucesos, justificás las hipótesis del modelo elegido y verificás unidades y bordes antes de calcular.',
  oralSteps: [
    'Definí claramente la variable aleatoria X (con sus unidades) o los sucesos Cᵢ y E en mayúscula.',
    'Justificá el modelo verificando hipótesis (independencia, reposición, tasa constante λ, normalidad).',
    'Chequeá bordes estrictos (< vs ≤), varianza σ² vs desvío σ y regla de tres en Poisson.',
    'Planteá la expresión simbólica en el pizarrón antes de reemplazar valores numéricos.',
  ],
  pitfall:
    'Trampas clásicas UB: usar σ² en vez de √σ² al estandarizar Z, achicar n en Binomial condicional, y no escalar λ en Poisson.',
  mode: 'explain',
};

const EXPLAIN_STYLES: {
  id: TutorExplainStyle;
  label: string;
  hint: string;
}[] = [
  { id: 'analogia', label: 'Analogía cotidiana', hint: 'Intuición + rigor' },
  { id: 'desde-cero', label: 'Desde cero', hint: 'Paso a paso' },
  { id: 'ejemplo-ub', label: 'Otro ejemplo UB', hint: 'Caso de examen' },
  { id: 'trampa', label: 'Trampa de oral', hint: 'Qué evitar' },
];

const AREA_LABELS: Record<string, string> = {
  descriptiva: '1. Estadística Descriptiva',
  fundamentos: '2. Fundamentos y Bayes',
  'variables-aleatorias': '3. Variables Aleatorias',
  'modelos-discretos': '4. Modelos Discretos',
  'modelos-continuos': '5. Modelos Continuos',
  'modelos-combinados': '6. Modelos Combinados',
};

export function TutorDrawer() {
  const { isOpen, contextPayload, closeTutor, hasApiKey, refreshApiKeyState } = useTutor();

  const activeContext = contextPayload ?? DEFAULT_TUTOR_CONTEXT;

  const [activeTab, setActiveTab] = useState<TutorTab>('explain');

  // Estado Vista 1: Explicámelo de otra forma
  const [selectedStyle, setSelectedStyle] = useState<TutorExplainStyle>('desde-cero');
  const [customQuestion, setCustomQuestion] = useState('');
  const customQuestionRef = useRef('');
  const [explainOutput, setExplainOutput] = useState<string>('');
  const [explainSource, setExplainSource] = useState<'gemini' | 'offline' | null>(null);
  const [explainMeta, setExplainMeta] = useState<GeminiExecutionMeta | null>(null);
  const [explainNotice, setExplainNotice] = useState<string | null>(null);
  const [explainLoading, setExplainLoading] = useState(false);

  // Estado Vista 2: Practicá tu respuesta oral
  const [oralAttempt, setOralAttempt] = useState('');
  const oralAttemptRef = useRef('');
  const [oralFeedback, setOralFeedback] = useState<string>('');
  const [oralFeedbackMode, setOralFeedbackMode] = useState<'gemini' | 'offline-guide' | null>(null);
  const [oralMeta, setOralMeta] = useState<GeminiExecutionMeta | null>(null);
  const [oralErrorNotice, setOralErrorNotice] = useState<string | null>(null);
  const [oralLoading, setOralLoading] = useState(false);
  const [checkedSteps, setCheckedSteps] = useState<Record<number, boolean>>({});

  const updateCustomQuestion = useCallback(
    (nextOrUpdater: string | ((prev: string) => string)) => {
      setCustomQuestion((prev) => {
        const next =
          typeof nextOrUpdater === 'function' ? nextOrUpdater(prev) : nextOrUpdater;
        customQuestionRef.current = next;
        return next;
      });
    },
    []
  );

  const updateOralAttempt = useCallback(
    (nextOrUpdater: string | ((prev: string) => string)) => {
      setOralAttempt((prev) => {
        const next =
          typeof nextOrUpdater === 'function' ? nextOrUpdater(prev) : nextOrUpdater;
        oralAttemptRef.current = next;
        return next;
      });
    },
    []
  );

  const oralVoice = useSpeechToText({
    hasApiKey,
    topicHint: `${activeContext.title}${activeContext.prompt ? ` — ${activeContext.prompt}` : ''}`,
    onTranscriptChunk: updateOralAttempt,
  });

  const explainVoice = useSpeechToText({
    hasApiKey,
    topicHint: activeContext.title,
    onTranscriptChunk: updateCustomQuestion,
  });

  // Estado Vista 3: Configurar Gemini API (BYOK)
  const [apiKeyInput, setApiKeyInput] = useState<string>(() => getGeminiApiKey());
  const [showApiKey, setShowApiKey] = useState(false);
  const [selectedModel, setSelectedModel] = useState<GeminiModelId>(() => getGeminiModel());
  const [testingKey, setTestingKey] = useState(false);
  const [keyStatus, setKeyStatus] = useState<{
    type: 'success' | 'error' | 'info';
    message: string;
  } | null>(null);

  // Sincronizar pestaña inicial y limpiar resultados previos cuando cambia el contexto o se abre el drawer
  useEffect(() => {
    if (!isOpen) {
      void oralVoice.stopListening();
      void explainVoice.stopListening();
      return;
    }
    if (contextPayload?.mode === 'evaluate_oral') {
      setActiveTab('oral');
      if (contextPayload.autoStartVoice) {
        void oralVoice.startListening();
      }
    } else {
      setActiveTab('explain');
    }
    setApiKeyInput(getGeminiApiKey());
    setSelectedModel(getGeminiModel());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, contextPayload]);

  useEffect(() => {
    setExplainOutput('');
    setExplainSource(null);
    setExplainMeta(null);
    setExplainNotice(null);
    updateCustomQuestion('');
    updateOralAttempt('');
    setOralFeedback('');
    setOralFeedbackMode(null);
    setOralMeta(null);
    setOralErrorNotice(null);
    setCheckedSteps({});
    oralVoice.clearError();
    explainVoice.clearError();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [contextPayload]);

  const handleSwitchTab = (nextTab: TutorTab) => {
    if (nextTab !== activeTab) {
      void oralVoice.stopListening();
      void explainVoice.stopListening();
      setActiveTab(nextTab);
    }
  };

  // Cerrar con Escape
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeTutor();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, closeTutor]);

  if (!isOpen) return null;

  const runExplain = async (style: TutorExplainStyle, question?: string) => {
    setSelectedStyle(style);
    setExplainNotice(null);
    setExplainMeta(null);

    if (!hasApiKey) {
      const offlineText = buildOfflineExplanation(activeContext, style);
      setExplainOutput(offlineText);
      setExplainSource('offline');
      setExplainNotice(
        question?.trim()
          ? 'No tenés una API Key de Gemini configurada, así que te mostramos la explicación estructurada offline (las preguntas puntuales abiertas requieren tu clave de Gemini).'
          : 'Modo offline activo: estás viendo la explicación estructurada local. Podés activar respuestas a medida cargando tu API Key en "Configurar Gemini".'
      );
      return;
    }

    setExplainLoading(true);
    try {
      const response = await askGeminiExplain(activeContext, style, question);
      setExplainOutput(response);
      setExplainSource('gemini');
      setExplainMeta(getLastGeminiMeta());
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Error de conexión con Gemini';
      setExplainOutput(buildOfflineExplanation(activeContext, style));
      setExplainSource('offline');
      if (isAuthGeminiError(err)) {
        setExplainNotice(
          `Tu API Key de Gemini es inválida o no tiene permisos (${msg}). Revisala en "Configurar Gemini API". Te mostramos la explicación offline de respaldo.`
        );
      } else if (isTransientGeminiError(err) || /saturaci[oó]n|demanda alta/i.test(msg)) {
        setExplainNotice(
          'Los modelos de Gemini están con alta demanda temporal en este momento. Te mostramos la explicación offline de respaldo; probá de nuevo en unos segundos.'
        );
      } else {
        setExplainNotice(
          `No pudimos consultar a Gemini (${msg}). Te mostramos la explicación offline de respaldo.`
        );
      }
    } finally {
      setExplainLoading(false);
    }
  };

  const handleExplainSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (explainVoice.isListening) {
      await explainVoice.stopListening();
    }
    void runExplain(selectedStyle, customQuestionRef.current);
  };

  const handleEvaluateOral = async (explicitAttempt?: string) => {
    const trimmed = (explicitAttempt ?? oralAttemptRef.current).trim();
    if (!trimmed) return;
    setOralErrorNotice(null);
    setOralMeta(null);

    if (!hasApiKey) {
      setOralFeedbackMode('offline-guide');
      setOralFeedback('');
      return;
    }

    setOralLoading(true);
    try {
      const feedback = await askGeminiEvaluateOral(activeContext, trimmed);
      setOralFeedback(feedback);
      setOralFeedbackMode('gemini');
      setOralMeta(getLastGeminiMeta());
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Error al conectar con Gemini';
      if (isAuthGeminiError(err)) {
        setOralErrorNotice(
          `Tu API Key de Gemini es inválida o no tiene permisos (${msg}). Revisala en "Configurar Gemini API". Mientras tanto podés usar la guía de autoevaluación local.`
        );
      } else if (isTransientGeminiError(err) || /saturaci[oó]n|demanda alta/i.test(msg)) {
        setOralErrorNotice(
          'Los modelos de Gemini están con alta demanda temporal en este momento. Probá de nuevo en unos segundos o usá la guía de autoevaluación local de abajo.'
        );
      } else {
        setOralErrorNotice(
          `Falló la evaluación con Gemini (${msg}). Podés usar la guía de autoevaluación local de abajo.`
        );
      }
      setOralFeedbackMode('offline-guide');
    } finally {
      setOralLoading(false);
    }
  };

  const handleStopAndEvaluateOral = async () => {
    if (oralVoice.isListening) {
      await oralVoice.stopListening();
    }
    const finalAttempt = oralAttemptRef.current.trim();
    if (finalAttempt) {
      await handleEvaluateOral(finalAttempt);
    }
  };

  const handleTestAndSaveKey = async (e: FormEvent) => {
    e.preventDefault();
    const cleaned = apiKeyInput.trim();
    if (!cleaned) {
      setKeyStatus({
        type: 'error',
        message: 'Pegá tu API Key de Google AI Studio antes de probar.',
      });
      return;
    }

    setTestingKey(true);
    setKeyStatus(null);
    saveGeminiModel(selectedModel);

    const result = await testGeminiConnectionDetailed(cleaned, selectedModel);
    setTestingKey(false);

    if (result.ok) {
      saveGeminiApiKey(cleaned);
      refreshApiKeyState();
      const used = result.usedModel ?? selectedModel;
      setKeyStatus({
        type: 'success',
        message: result.usedFallback
          ? `Conexión verificada con ${used} (por alta demanda en ${selectedModel}). Clave guardada en tu navegador.`
          : `Conexión verificada con ${used}. Clave guardada en tu navegador.`,
      });
    } else {
      setKeyStatus({
        type: 'error',
        message:
          result.error ??
          'No pudimos validar la clave o el modelo seleccionado. Revisá que la clave sea correcta y no tenga restricciones.',
      });
    }
  };

  const handleClearKey = () => {
    clearGeminiApiKey();
    refreshApiKeyState();
    setApiKeyInput('');
    setKeyStatus({
      type: 'info',
      message: 'Clave borrada del navegador. El Tutor sigue funcionando en modo offline.',
    });
  };

  const toggleCheckedStep = (index: number) => {
    setCheckedSteps((prev) => ({ ...prev, [index]: !prev[index] }));
  };

  const guidedSteps =
    activeContext.oralSteps && activeContext.oralSteps.length > 0
      ? activeContext.oralSteps
      : [
          'Definí explícitamente la variable aleatoria o los sucesos.',
          'Justificá las hipótesis del modelo elegido.',
          'Planteá la fórmula simbólica antes de calcular.',
          'Verificá unidades, desviación vs varianza y bordes.',
        ];

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/65 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Tutor Probabilidad UB"
      onClick={(e) => {
        if (e.target === e.currentTarget) closeTutor();
      }}
    >
      <div className="w-full max-w-2xl bg-[var(--bg-surface)] border-l border-[var(--border-subtle)] h-dvh flex flex-col shadow-2xl">
        {/* Header del Drawer */}
        <div className="px-5 py-4 border-b border-[var(--border-subtle)] flex items-center justify-between gap-3 shrink-0 bg-[var(--bg-elevated)]/60">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[var(--accent-sky)]/15 border border-[var(--accent-sky)]/40 flex items-center justify-center text-[var(--accent-sky)] shrink-0">
              <Bot className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-base font-bold font-display leading-tight">
                  Tutor Cátedra Kleiner
                </h3>
                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono border ${
                    hasApiKey
                      ? 'bg-[var(--accent-emerald)]/15 text-[var(--accent-emerald)] border-[var(--accent-emerald)]/35'
                      : 'bg-[var(--bg-canvas)] text-[var(--text-secondary)] border-[var(--border-subtle)]'
                  }`}
                >
                  {hasApiKey ? (
                    <>
                      <Sparkles className="w-3 h-3" />
                      Gemini activo
                    </>
                  ) : (
                    <>
                      <WifiOff className="w-3 h-3" />
                      Modo offline
                    </>
                  )}
                </span>
              </div>
              <p className="text-[11px] text-[var(--text-secondary)] truncate">
                {activeContext.areaId
                  ? AREA_LABELS[activeContext.areaId] ?? activeContext.areaId
                  : 'Asistente híbrido offline / BYOK'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={closeTutor}
            className="p-1.5 rounded-lg hover:bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer shrink-0"
            aria-label="Cerrar tutor"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 3 Tabs internas */}
        <div className="px-5 pt-3 pb-0 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)] flex items-center gap-1.5 overflow-x-auto shrink-0">
          <button
            type="button"
            onClick={() => handleSwitchTab('explain')}
            className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-t-lg border-b-2 transition whitespace-nowrap cursor-pointer ${
              activeTab === 'explain'
                ? 'border-[var(--accent-sky)] text-[var(--accent-sky)] bg-[var(--accent-sky)]/10'
                : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Lightbulb className="w-3.5 h-3.5" />
            1) Explicámelo de otra forma
          </button>
          <button
            type="button"
            onClick={() => handleSwitchTab('oral')}
            className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-t-lg border-b-2 transition whitespace-nowrap cursor-pointer ${
              activeTab === 'oral'
                ? 'border-[var(--accent-amber)] text-[var(--accent-amber)] bg-[var(--accent-amber)]/10'
                : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Mic className="w-3.5 h-3.5" />
            2) Practicá tu respuesta oral
          </button>
          <button
            type="button"
            onClick={() => handleSwitchTab('settings')}
            className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-t-lg border-b-2 transition whitespace-nowrap cursor-pointer ${
              activeTab === 'settings'
                ? 'border-[var(--accent-emerald)] text-[var(--accent-emerald)] bg-[var(--accent-emerald)]/10'
                : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <KeyRound className="w-3.5 h-3.5" />
            3) Configurar Gemini API
          </button>
        </div>

        {/* Contenido scrolleable */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-5">
          {/* Tarjeta de contexto actual (visible en pestañas 1 y 2) */}
          {activeTab !== 'settings' && (
            <section className="p-4 rounded-xl bg-[var(--bg-elevated)]/80 border border-[var(--border-subtle)] space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-[var(--accent-sky)] shrink-0" />
                  <h4 className="text-sm font-bold font-display text-[var(--text-primary)]">
                    {activeContext.title}
                  </h4>
                </div>
                {!contextPayload && (
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[var(--bg-canvas)] text-[var(--text-secondary)] border border-[var(--border-subtle)] shrink-0">
                    Tema general
                  </span>
                )}
              </div>

              {activeContext.prompt && (
                <p className="text-xs text-[var(--text-primary)] bg-[var(--bg-canvas)]/70 p-2.5 rounded-lg border border-[var(--border-subtle)] leading-relaxed">
                  {activeContext.prompt}
                </p>
              )}

              <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                {activeContext.summary}
              </p>

              {activeContext.formulaTex && (
                <div className="p-2.5 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-subtle)]">
                  <MathFormula tex={activeContext.formulaTex} block />
                </div>
              )}
            </section>
          )}

          {/* ==================== VISTA 1: EXPLICÁMELO DE OTRA FORMA ==================== */}
          {activeTab === 'explain' && (
            <div className="space-y-4">
              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                  Elegí el enfoque de explicación
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {EXPLAIN_STYLES.map((style) => {
                    const isSelected = selectedStyle === style.id;
                    return (
                      <button
                        key={style.id}
                        type="button"
                        disabled={explainLoading}
                        onClick={() => void runExplain(style.id, customQuestion)}
                        className={`p-2.5 rounded-xl border text-left transition cursor-pointer disabled:opacity-60 ${
                          isSelected
                            ? 'bg-[var(--accent-sky)]/15 border-[var(--accent-sky)]/50 text-[var(--text-primary)]'
                            : 'bg-[var(--bg-elevated)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-white/20'
                        }`}
                      >
                        <div className="text-xs font-semibold">{style.label}</div>
                        <div className="text-[11px] text-[var(--text-secondary)]">
                          {style.hint}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Input libre para pregunta puntual (con botón de micrófono a texto) */}
              <form onSubmit={(e) => void handleExplainSubmit(e)} className="space-y-2">
                <label
                  htmlFor="tutor-custom-question"
                  className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]"
                >
                  ¿Tenés una duda puntual sobre esto? (podés dictarla)
                </label>
                <div className="flex gap-2">
                  <input
                    id="tutor-custom-question"
                    type="text"
                    value={customQuestion}
                    onChange={(e) => updateCustomQuestion(e.target.value)}
                    placeholder="Tocá el micrófono para hablar o escribí tu duda..."
                    className="flex-1 min-w-0 px-3 py-2 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/60"
                  />
                  {explainVoice.isSupported && (
                    <button
                      type="button"
                      disabled={explainLoading || explainVoice.isTranscribingAudio}
                      onClick={() => void explainVoice.toggleListening()}
                      title={
                        explainVoice.isListening
                          ? 'Detener dictado por micrófono'
                          : 'Dictar pregunta con el micrófono'
                      }
                      aria-label={
                        explainVoice.isListening
                          ? 'Detener dictado por micrófono'
                          : 'Dictar pregunta con el micrófono'
                      }
                      className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border font-semibold text-xs transition cursor-pointer shrink-0 ${
                        explainVoice.isListening
                          ? 'bg-[var(--accent-rose)]/20 border-[var(--accent-rose)] text-[var(--accent-rose)] animate-pulse'
                          : 'bg-[var(--bg-elevated)] border-[var(--border-subtle)] text-[var(--accent-emerald)] hover:border-[var(--accent-emerald)]/60'
                      }`}
                    >
                      {explainVoice.isTranscribingAudio ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : explainVoice.isListening ? (
                        <Square className="w-3.5 h-3.5 fill-current" />
                      ) : (
                        <Mic className="w-4 h-4" />
                      )}
                      <span className="hidden sm:inline">
                        {explainVoice.isTranscribingAudio
                          ? 'Transcribiendo...'
                          : explainVoice.isListening
                            ? 'Detener'
                            : 'Dictar'}
                      </span>
                    </button>
                  )}
                  <button
                    type="submit"
                    disabled={explainLoading || explainVoice.isTranscribingAudio}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--accent-sky)] text-[#0B0D0F] font-semibold text-xs hover:brightness-110 transition cursor-pointer disabled:opacity-60 shrink-0"
                  >
                    {explainLoading ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Send className="w-3.5 h-3.5" />
                    )}
                    <span>Enviar</span>
                  </button>
                </div>

                {(explainVoice.isListening || explainVoice.interimText) && (
                  <div className="px-3 py-2 rounded-lg bg-[var(--accent-emerald)]/10 border border-[var(--accent-emerald)]/30 text-xs text-[var(--accent-emerald)] flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-[var(--accent-rose)] animate-ping shrink-0" />
                    <span className="truncate">
                      {explainVoice.interimText
                        ? `Escuchando: "${explainVoice.interimText}..."`
                        : 'Escuchando micrófono... hablá con normalidad'}
                    </span>
                  </div>
                )}

                {explainVoice.errorMessage && (
                  <div className="px-3 py-2 rounded-lg bg-[var(--accent-rose)]/10 border border-[var(--accent-rose)]/35 text-xs text-[var(--accent-rose)] flex items-start gap-2">
                    <MicOff className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{explainVoice.errorMessage}</span>
                  </div>
                )}
              </form>

              {/* Aviso de modo offline o fallback */}
              {explainNotice && (
                <div className="p-3 rounded-xl bg-[var(--accent-amber)]/10 border border-[var(--accent-amber)]/35 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-start gap-2 text-xs text-[var(--accent-amber)] flex-1 min-w-[200px]">
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{explainNotice}</span>
                  </div>
                  {!hasApiKey && (
                    <button
                      type="button"
                      onClick={() => setActiveTab('settings')}
                      className="px-2.5 py-1 rounded-lg bg-[var(--accent-amber)] text-[#0B0D0F] text-[11px] font-semibold hover:brightness-110 cursor-pointer shrink-0"
                    >
                      Configurar Gemini
                    </button>
                  )}
                </div>
              )}

              {/* Respuesta */}
              {explainLoading ? (
                <div className="p-6 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] flex items-center justify-center gap-2.5 text-sm text-[var(--text-secondary)]">
                  <Loader2 className="w-4 h-4 animate-spin text-[var(--accent-sky)]" />
                  <span>Armando explicación estilo Cátedra Kleiner...</span>
                </div>
              ) : explainOutput ? (
                <div className="p-4 rounded-xl bg-[var(--bg-elevated)]/60 border border-[var(--border-subtle)] space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[var(--border-subtle)]">
                    <span className="text-[11px] font-mono uppercase tracking-wider text-[var(--text-secondary)]">
                      {explainSource === 'gemini'
                        ? 'Respuesta personalizada · Gemini'
                        : 'Guía estructurada · Offline'}
                    </span>
                    {explainSource === 'gemini' && explainMeta?.usedFallback && (
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-mono bg-[var(--accent-sky)]/10 text-[var(--accent-sky)] border border-[var(--accent-sky)]/30">
                        Respondido con {explainMeta.usedModel} por alta demanda en{' '}
                        {explainMeta.requestedModel}
                      </span>
                    )}
                  </div>
                  <TutorMarkdown content={explainOutput} />
                </div>
              ) : (
                <div className="p-4 rounded-xl bg-[var(--bg-canvas)]/60 border border-dashed border-[var(--border-subtle)] text-xs text-[var(--text-secondary)] text-center">
                  Tocá cualquiera de los 4 estilos de arriba o escribí tu duda puntual y apretá{' '}
                  <strong className="text-[var(--text-primary)]">Enviar</strong>.
                </div>
              )}
            </div>
          )}

          {/* ==================== VISTA 2: PRACTICÁ TU RESPUESTA ORAL ==================== */}
          {activeTab === 'oral' && (
            <div className="space-y-4">
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label
                    htmlFor="tutor-oral-attempt"
                    className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]"
                  >
                    Tu defensa oral (dictado por voz o texto)
                  </label>

                  {/* Selector opcional de motor cuando Gemini Audio también está disponible */}
                  {oralVoice.hasBrowserSpeech && oralVoice.hasGeminiAudioFallback && !oralVoice.isListening && (
                    <div className="inline-flex items-center gap-1 p-0.5 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-[11px] font-mono">
                      <button
                        type="button"
                        onClick={() => oralVoice.setPreferredEngine('browser')}
                        className={`px-2 py-0.5 rounded-md transition cursor-pointer ${
                          oralVoice.preferredEngine === 'browser'
                            ? 'bg-[var(--accent-emerald)]/20 text-[var(--accent-emerald)]'
                            : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                        }`}
                        title="Dictado instantáneo palabra por palabra en vivo"
                      >
                        Voz en vivo
                      </button>
                      <button
                        type="button"
                        onClick={() => oralVoice.setPreferredEngine('gemini-audio')}
                        className={`px-2 py-0.5 rounded-md transition cursor-pointer ${
                          oralVoice.preferredEngine === 'gemini-audio'
                            ? 'bg-[var(--accent-sky)]/20 text-[var(--accent-sky)]'
                            : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                        }`}
                        title="Graba tu audio y lo transcribe con Gemini reconociendo términos matemáticos"
                      >
                        Audio IA preciso
                      </button>
                    </div>
                  )}
                </div>

                {/* Barra principal de Micrófono a Texto pensada para usar con una sola mano */}
                <div
                  className={`p-3 rounded-xl border transition-colors ${
                    oralVoice.isListening
                      ? 'bg-[var(--accent-rose)]/10 border-[var(--accent-rose)]/45'
                      : 'bg-[var(--bg-elevated)]/80 border-[var(--border-subtle)]'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={oralLoading || oralVoice.isTranscribingAudio || !oralVoice.isSupported}
                        onClick={() => void oralVoice.toggleListening()}
                        className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl font-semibold text-xs sm:text-sm transition cursor-pointer disabled:opacity-50 ${
                          oralVoice.isListening
                            ? 'bg-[var(--accent-rose)] text-white hover:brightness-110'
                            : 'bg-[var(--accent-emerald)] text-[#0B0D0F] hover:brightness-110'
                        }`}
                      >
                        {oralVoice.isTranscribingAudio ? (
                          <>
                            <Loader2 className="w-4 h-4 animate-spin" />
                            <span>Transcribiendo voz...</span>
                          </>
                        ) : oralVoice.isListening ? (
                          <>
                            <Square className="w-3.5 h-3.5 fill-current" />
                            <span>
                              Detener micrófono ({String(Math.floor(oralVoice.recordingSeconds / 60)).padStart(2, '0')}:
                              {String(oralVoice.recordingSeconds % 60).padStart(2, '0')})
                            </span>
                          </>
                        ) : (
                          <>
                            <Mic className="w-4 h-4" />
                            <span>
                              {oralAttempt.trim()
                                ? 'Seguir dictando por micrófono'
                                : 'Hablar por micrófono'}
                            </span>
                          </>
                        )}
                      </button>

                      {oralVoice.isListening && (
                        <button
                          type="button"
                          disabled={oralLoading || oralVoice.isTranscribingAudio}
                          onClick={() => void handleStopAndEvaluateOral()}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-[var(--accent-amber)] text-[#0B0D0F] font-semibold text-xs sm:text-sm hover:brightness-110 transition cursor-pointer"
                          title="Detiene el micrófono y envía automáticamente tu respuesta a la IA en un solo clic"
                        >
                          <Sparkles className="w-4 h-4" />
                          <span>Detener y evaluar ya</span>
                        </button>
                      )}
                    </div>

                    {oralAttempt.length > 0 && !oralVoice.isListening && (
                      <button
                        type="button"
                        onClick={() => updateOralAttempt('')}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-xs text-[var(--text-secondary)] hover:text-[var(--accent-rose)] hover:border-[var(--accent-rose)]/40 transition cursor-pointer"
                        title="Limpiar todo el texto con un clic"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Limpiar texto</span>
                      </button>
                    )}
                  </div>

                  {/* Vista previa en tiempo real mientras hablás */}
                  {oralVoice.isListening && (
                    <div className="mt-2.5 pt-2 border-t border-[var(--border-subtle)] flex items-start gap-2 text-xs text-[var(--text-primary)]">
                      <span className="w-2 h-2 rounded-full bg-[var(--accent-rose)] animate-ping shrink-0 mt-1" />
                      <div>
                        <span className="font-mono text-[11px] text-[var(--accent-rose)] uppercase tracking-wider block">
                          {oralVoice.preferredEngine === 'gemini-audio'
                            ? 'Grabando audio para transcripción IA — hablá tranquilo y hacé pausas si necesitás'
                            : 'Escuchando en español — hablá tranquilo, las palabras se escriben solas'}
                        </span>
                        {oralVoice.interimText && (
                          <p className="mt-1 italic text-[var(--text-secondary)]">
                            “{oralVoice.interimText}...”
                          </p>
                        )}
                      </div>
                    </div>
                  )}

                  {!oralVoice.isListening && !oralVoice.isTranscribingAudio && !oralVoice.errorMessage && (
                    <p className="mt-2 text-[11px] text-[var(--text-secondary)] leading-snug">
                      Podés decir las fórmulas habladas con total naturalidad (ej.{' '}
                      <em>“equis menor o igual a cuatro”</em>, <em>“landa igual a v por d”</em>,{' '}
                      <em>“probabilidad de A dado B”</em>): Gemini interpreta tu explicación oral.
                    </p>
                  )}

                  {oralVoice.errorMessage && (
                    <div className="mt-2.5 p-2.5 rounded-lg bg-[var(--accent-rose)]/10 border border-[var(--accent-rose)]/35 flex items-start gap-2 text-xs text-[var(--accent-rose)]">
                      <MicOff className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>{oralVoice.errorMessage}</span>
                    </div>
                  )}
                </div>

                <textarea
                  id="tutor-oral-attempt"
                  rows={5}
                  value={oralAttempt}
                  onChange={(e) => updateOralAttempt(e.target.value)}
                  placeholder="Tocá «Hablar por micrófono» arriba para dictar tu respuesta sin usar el teclado, o escribí acá..."
                  className="w-full p-3 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/60 resize-y"
                />
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    disabled={
                      oralLoading ||
                      oralVoice.isTranscribingAudio ||
                      (!oralAttempt.trim() && !oralVoice.isListening)
                    }
                    onClick={() => void handleStopAndEvaluateOral()}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[var(--accent-amber)] text-[#0B0D0F] font-semibold text-xs sm:text-sm hover:brightness-110 transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {oralLoading || oralVoice.isTranscribingAudio ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Sparkles className="w-4 h-4" />
                    )}
                    <span>
                      {hasApiKey
                        ? 'Evaluar mi respuesta con Gemini'
                        : 'Comparar con guía de cátedra'}
                    </span>
                  </button>

                  {!hasApiKey && (
                    <button
                      type="button"
                      onClick={() => handleSwitchTab('settings')}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-xs text-[var(--accent-emerald)] hover:border-[var(--accent-emerald)]/50 transition cursor-pointer"
                    >
                      <KeyRound className="w-3.5 h-3.5" />
                      <span>Configurar Gemini para feedback IA</span>
                    </button>
                  )}
                </div>
              </div>

              {oralErrorNotice && (
                <div className="p-3 rounded-xl bg-[var(--accent-rose)]/10 border border-[var(--accent-rose)]/35 flex items-start gap-2 text-xs text-[var(--accent-rose)]">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{oralErrorNotice}</span>
                </div>
              )}

              {oralLoading && (
                <div className="p-6 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] flex items-center justify-center gap-2.5 text-sm text-[var(--text-secondary)]">
                  <Loader2 className="w-4 h-4 animate-spin text-[var(--accent-amber)]" />
                  <span>Evaluando rigor matemático y posibles repreguntas...</span>
                </div>
              )}

              {/* Resultado Gemini */}
              {!oralLoading && oralFeedbackMode === 'gemini' && oralFeedback && (
                <div className="p-4 rounded-xl bg-[var(--bg-elevated)]/70 border border-[var(--accent-amber)]/35 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[var(--border-subtle)]">
                    <div className="flex items-center gap-2 text-xs font-semibold text-[var(--accent-amber)]">
                      <Sparkles className="w-4 h-4" />
                      <span>Devolución del Tutor (rigor, faltantes y versión afilada)</span>
                    </div>
                    {oralMeta?.usedFallback && (
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-mono bg-[var(--accent-amber)]/10 text-[var(--accent-amber)] border border-[var(--accent-amber)]/30">
                        Respondido con {oralMeta.usedModel} por alta demanda en{' '}
                        {oralMeta.requestedModel}
                      </span>
                    )}
                  </div>
                  <TutorMarkdown content={oralFeedback} />
                </div>
              )}

              {/* Autoevaluación guiada offline (cuando no hay key o tras fallback) */}
              {!oralLoading && (!hasApiKey || oralFeedbackMode === 'offline-guide') && (
                <div className="p-4 rounded-xl bg-[var(--bg-elevated)]/60 border border-[var(--border-subtle)] space-y-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[var(--border-subtle)]">
                    <span className="text-xs font-semibold text-[var(--text-primary)]">
                      Autoevaluación guiada (modo offline)
                    </span>
                    <button
                      type="button"
                      onClick={() => setActiveTab('settings')}
                      className="text-[11px] font-medium text-[var(--accent-emerald)] hover:underline cursor-pointer"
                    >
                      Activar corrección IA con Gemini →
                    </button>
                  </div>

                  {activeContext.oralPitch && (
                    <div className="p-3 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-subtle)] space-y-1">
                      <p className="text-[11px] font-mono uppercase tracking-wider text-[var(--accent-amber)]">
                        Pitch esperado en el oral
                      </p>
                      <p className="text-xs text-[var(--text-primary)] leading-relaxed">
                        {activeContext.oralPitch}
                      </p>
                    </div>
                  )}

                  <div className="space-y-2">
                    <p className="text-[11px] font-mono uppercase tracking-wider text-[var(--text-secondary)]">
                      Checklist de pizarrón (tildá lo que incluiste):
                    </p>
                    <div className="space-y-1.5">
                      {guidedSteps.map((step, idx) => {
                        const checked = Boolean(checkedSteps[idx]);
                        return (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => toggleCheckedStep(idx)}
                            className={`w-full text-left p-2.5 rounded-lg border text-xs flex items-start gap-2.5 transition cursor-pointer ${
                              checked
                                ? 'bg-[var(--accent-emerald)]/10 border-[var(--accent-emerald)]/40 text-[var(--text-primary)]'
                                : 'bg-[var(--bg-canvas)]/70 border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                            }`}
                          >
                            <CheckCircle2
                              className={`w-4 h-4 shrink-0 mt-0.5 ${
                                checked
                                  ? 'text-[var(--accent-emerald)]'
                                  : 'text-[var(--text-secondary)]/50'
                              }`}
                            />
                            <span className="leading-relaxed">
                              {idx + 1}. {step}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {activeContext.pitfall && (
                    <div className="p-2.5 rounded-lg bg-[var(--accent-rose)]/10 border border-[var(--accent-rose)]/30 text-xs text-[var(--accent-rose)] flex items-start gap-2">
                      <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>
                        <strong>Cuidado en el oral:</strong> {activeContext.pitfall}
                      </span>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* ==================== VISTA 3: CONFIGURAR GEMINI API (BYOK) ==================== */}
          {activeTab === 'settings' && (
            <div className="space-y-4">
              <section className="p-4 rounded-xl bg-[var(--bg-elevated)]/70 border border-[var(--border-subtle)] space-y-3">
                <div className="flex items-start gap-2.5">
                  <ShieldCheck className="w-5 h-5 text-[var(--accent-emerald)] shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <h4 className="text-sm font-bold font-display">
                      Tu clave privada de Gemini (BYOK)
                    </h4>
                    <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                      <strong>Privacidad:</strong> la clave se guarda únicamente en{' '}
                      <code className="px-1 py-0.5 rounded bg-[var(--bg-canvas)] font-mono text-[11px]">
                        localStorage
                      </code>{' '}
                      de tu navegador y nunca sale a otro servidor que no sea la API oficial de Google. Si preferís no cargar clave, toda la app sigue andando en modo offline.
                    </p>
                  </div>
                </div>

                <a
                  href="https://aistudio.google.com/apikey"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--accent-sky)] hover:underline"
                >
                  <span>Obtener o administrar tu API Key gratis en Google AI Studio</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </section>

              <form onSubmit={handleTestAndSaveKey} className="space-y-4">
                <div className="space-y-1.5">
                  <label
                    htmlFor="gemini-api-key-input"
                    className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]"
                  >
                    Gemini API Key
                  </label>
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <input
                        id="gemini-api-key-input"
                        type={showApiKey ? 'text' : 'password'}
                        value={apiKeyInput}
                        onChange={(e) => setApiKeyInput(e.target.value)}
                        placeholder="AIza..."
                        autoComplete="off"
                        className="w-full pl-3 pr-10 py-2.5 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-sm font-mono text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/50"
                      />
                      <button
                        type="button"
                        onClick={() => setShowApiKey((v) => !v)}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                        aria-label={showApiKey ? 'Ocultar clave' : 'Ver clave'}
                      >
                        {showApiKey ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="gemini-model-select"
                    className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]"
                  >
                    Modelo Gemini
                  </label>
                  <select
                    id="gemini-model-select"
                    value={selectedModel}
                    onChange={(e) => {
                      const next = e.target.value as GeminiModelId;
                      setSelectedModel(next);
                      saveGeminiModel(next);
                    }}
                    className="w-full px-3 py-2.5 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-sm text-[var(--text-primary)]"
                  >
                    <option value="gemini-4-hydrogen">
                      gemini-4-hydrogen (Predeterminado · Mayor rigor)
                    </option>
                    <option value="gemini-3.5-flash-lite">
                      gemini-3.5-flash-lite (Recomendado si hay picos de demanda)
                    </option>
                    <option value="gemini-3.1-flash-lite">
                      gemini-3.1-flash-lite (Alternativo rápido)
                    </option>
                    <option value="gemini-4-argon">
                      gemini-4-argon (Respaldo de alta capacidad)
                    </option>
                  </select>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 pt-1">
                  <button
                    type="submit"
                    disabled={testingKey}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[var(--accent-emerald)] text-[#0B0D0F] font-semibold text-xs hover:brightness-110 transition cursor-pointer disabled:opacity-60"
                  >
                    {testingKey ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <CheckCircle2 className="w-4 h-4" />
                    )}
                    <span>{testingKey ? 'Probando...' : 'Probar y guardar clave'}</span>
                  </button>

                  <button
                    type="button"
                    disabled={testingKey}
                    onClick={handleClearKey}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-xs font-medium text-[var(--accent-rose)] hover:border-[var(--accent-rose)]/50 transition cursor-pointer disabled:opacity-60"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Borrar clave</span>
                  </button>
                </div>
              </form>

              {keyStatus && (
                <div
                  className={`p-3 rounded-xl border text-xs flex items-start gap-2 ${
                    keyStatus.type === 'success'
                      ? 'bg-[var(--accent-emerald)]/10 border-[var(--accent-emerald)]/40 text-[var(--accent-emerald)]'
                      : keyStatus.type === 'error'
                        ? 'bg-[var(--accent-rose)]/10 border-[var(--accent-rose)]/40 text-[var(--accent-rose)]'
                        : 'bg-[var(--bg-elevated)] border-[var(--border-subtle)] text-[var(--text-secondary)]'
                  }`}
                >
                  {keyStatus.type === 'success' ? (
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                  ) : keyStatus.type === 'error' ? (
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  ) : (
                    <KeyRound className="w-4 h-4 shrink-0 mt-0.5" />
                  )}
                  <span>{keyStatus.message}</span>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
