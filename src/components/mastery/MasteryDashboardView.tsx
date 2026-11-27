import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  Bot,
  CheckCircle2,
  ClipboardCheck,
  Compass,
  Crosshair,
  GraduationCap,
  Layers,
  Loader2,
  Mic,
  Radar,
  ShieldAlert,
  Sparkles,
  Target,
  WifiOff,
} from 'lucide-react';
import { useProgress } from '../../store/progressStore';
import { useTutor } from '../../context/TutorContext';
import {
  computeGlobalMastery,
  mapTrapToArea,
  type AreaMasterySummary,
  type MasteryLevel,
} from '../../utils/masteryEngine';
import { THEORY_TOPICS } from '../../data/theoryData';
import { ORAL_CARDS, type OralBlock } from '../../data/oralData';
import { MANDATORY_TRAPS } from '../../data/arenaData';
import { askGeminiStudyPlan, buildOfflineStudyPlan } from '../../services/geminiTutor';
import type { MasteryAreaId } from '../../types/proba';
import { TutorMarkdown } from '../tutor/TutorMarkdown';

export interface MasteryDashboardViewProps {
  onJumpToTheory: (opts: {
    blockId?: MasteryAreaId;
    topicId?: string;
    onlyWeak?: boolean;
  }) => void;
  onJumpToOral: (opts: { block?: OralBlock; onlyReview?: boolean }) => void;
  onJumpToArenaMode: (
    mode: 'oral' | 'radar' | 'traps' | 'setup' | 'prepaper'
  ) => void;
}

const LEVEL_STYLES: Record<
  MasteryLevel,
  { badge: string; bar: string; text: string }
> = {
  'Sin datos': {
    badge:
      'bg-[var(--bg-canvas)] text-[var(--text-secondary)] border-[var(--border-subtle)]',
    bar: 'bg-[var(--text-secondary)]/30',
    text: 'text-[var(--text-secondary)]',
  },
  Flojo: {
    badge:
      'bg-[var(--accent-rose)]/15 text-[var(--accent-rose)] border-[var(--accent-rose)]/40',
    bar: 'bg-[var(--accent-rose)]',
    text: 'text-[var(--accent-rose)]',
  },
  'En proceso': {
    badge:
      'bg-[var(--accent-amber)]/15 text-[var(--accent-amber)] border-[var(--accent-amber)]/40',
    bar: 'bg-[var(--accent-amber)]',
    text: 'text-[var(--accent-amber)]',
  },
  Sólido: {
    badge:
      'bg-[var(--accent-sky)]/15 text-[var(--accent-sky)] border-[var(--accent-sky)]/40',
    bar: 'bg-[var(--accent-sky)]',
    text: 'text-[var(--accent-sky)]',
  },
  Dominado: {
    badge:
      'bg-[var(--accent-emerald)]/15 text-[var(--accent-emerald)] border-[var(--accent-emerald)]/40',
    bar: 'bg-[var(--accent-emerald)]',
    text: 'text-[var(--accent-emerald)]',
  },
};

const AREA_ACCENT_STYLES: Record<
  AreaMasterySummary['accent'],
  { border: string; pill: string }
> = {
  sky: {
    border: 'border-t-[var(--accent-sky)]',
    pill: 'text-[var(--accent-sky)]',
  },
  amber: {
    border: 'border-t-[var(--accent-amber)]',
    pill: 'text-[var(--accent-amber)]',
  },
  emerald: {
    border: 'border-t-[var(--accent-emerald)]',
    pill: 'text-[var(--accent-emerald)]',
  },
  rose: {
    border: 'border-t-[var(--accent-rose)]',
    pill: 'text-[var(--accent-rose)]',
  },
};

function resolveOralBlockForArea(area: AreaMasterySummary): OralBlock {
  switch (area.areaId) {
    case 'descriptiva':
      return 'Descriptiva';
    case 'fundamentos': {
      // Si tiene tarjetas flojas específicamente en Bayes, ir directo a Bayes
      if (area.weakOralCardIds.length > 0) {
        const hasBayesWeak = area.weakOralCardIds.some(
          (id) => ORAL_CARDS.find((c) => c.id === id)?.block === 'Bayes'
        );
        const hasFundWeak = area.weakOralCardIds.some(
          (id) => ORAL_CARDS.find((c) => c.id === id)?.block === 'Fundamentos'
        );
        if (hasBayesWeak && !hasFundWeak) return 'Bayes';
      }
      return 'Fundamentos';
    }
    case 'variables-aleatorias':
      return 'Variables Aleatorias';
    case 'modelos-discretos':
      return 'Discretas';
    case 'modelos-continuos':
    case 'modelos-combinados':
      return 'Normal y Combinados';
  }
}

interface TodayStep {
  title: string;
  description: string;
  ctaLabel: string;
  onAction: () => void;
}

export function MasteryDashboardView({
  onJumpToTheory,
  onJumpToOral,
  onJumpToArenaMode,
}: MasteryDashboardViewProps) {
  const progress = useProgress();
  const { openTutor, hasApiKey } = useTutor();

  const report = useMemo(() => computeGlobalMastery(progress), [progress]);

  const [studyPlanText, setStudyPlanText] = useState<string | null>(null);
  const [studyPlanSource, setStudyPlanSource] = useState<'gemini' | 'offline' | null>(
    null
  );
  const [studyPlanNotice, setStudyPlanNotice] = useState<string | null>(null);
  const [studyPlanLoading, setStudyPlanLoading] = useState(false);

  const topicMap = useMemo(() => {
    const map = new Map<string, (typeof THEORY_TOPICS)[number]>();
    for (const topic of THEORY_TOPICS) {
      map.set(topic.id, topic);
    }
    return map;
  }, []);

  const weakTopicsTotal = useMemo(
    () =>
      report.areas.reduce(
        (acc, a) => acc + a.theoryShaky + a.theoryUnknown,
        0
      ),
    [report]
  );

  const oralReviewTotal = useMemo(
    () =>
      report.areas.reduce((acc, a) => acc + a.oralReview + a.oralBlank, 0),
    [report]
  );

  const arenaAccuracyPct =
    report.totalArenaAttempts > 0
      ? Math.round((report.totalArenaCorrect / report.totalArenaAttempts) * 100)
      : null;

  const jumpToWeakestPoint = () => {
    const target = report.weakestAreas[0] ?? report.areas[0];
    if (!target) return;

    const preferOral =
      target.weakOralCardIds.length > 0 &&
      (target.weakTopicIds.length === 0 ||
        (target.oralScore ?? 100) < (target.theoryScore ?? 100));

    if (preferOral) {
      onJumpToOral({
        block: resolveOralBlockForArea(target),
        onlyReview: true,
      });
      return;
    }

    onJumpToTheory({
      blockId: target.areaId,
      topicId: target.weakTopicIds[0],
      onlyWeak: target.weakTopicIds.length > 0,
    });
  };

  const todayThreeSteps: TodayStep[] = useMemo(() => {
    const steps: TodayStep[] = [];
    const primary = report.weakestAreas[0] ?? report.areas[0];
    const secondary = report.weakestAreas[1] ?? report.areas[1] ?? primary;

    if (primary) {
      if (primary.weakTopicIds.length > 0 || !primary.hasData) {
        steps.push({
          title: `Reforzar ${primary.title}`,
          description: primary.recommendedAction,
          ctaLabel: 'Ir a Teoría',
          onAction: () =>
            onJumpToTheory({
              blockId: primary.areaId,
              topicId: primary.weakTopicIds[0],
              onlyWeak: primary.weakTopicIds.length > 0,
            }),
        });
      } else {
        steps.push({
          title: `Defender oral de ${primary.title}`,
          description: primary.recommendedAction,
          ctaLabel: 'Practicar Oral',
          onAction: () =>
            onJumpToOral({
              block: resolveOralBlockForArea(primary),
              onlyReview: primary.weakOralCardIds.length > 0,
            }),
        });
      }
    }

    const unmasteredCount = MANDATORY_TRAPS.filter(
      (t) => !progress.masteredTraps.includes(t.id)
    ).length;

    if (unmasteredCount > 0) {
      steps.push({
        title: `Cazar ${unmasteredCount} trampa(s) de cátedra pendientes`,
        description:
          'Entrená detección de errores típicos (σ² vs σ, condicional inversa, bordes y Sturges) en la Arena.',
        ctaLabel: 'Cazador de Trampas',
        onAction: () => onJumpToArenaMode('traps'),
      });
    } else {
      steps.push({
        title: `Entrenar ojo clínico en ${secondary.title}`,
        description:
          'Hacé una tanda de Radar de Modelos para identificar distribuciones al vuelo sin confundirlas.',
        ctaLabel: 'Radar de Modelos',
        onAction: () => onJumpToArenaMode('radar'),
      });
    }

    if (oralReviewTotal > 0 || (secondary && secondary.weakOralCardIds.length > 0)) {
      const oralTarget =
        report.weakestAreas.find((a) => a.weakOralCardIds.length > 0) ?? secondary;
      steps.push({
        title: `Cerrar ${oralReviewTotal} tarjeta(s) orales pendientes`,
        description: `Defendé en voz alta el eje ${oralTarget.title} mirando los pasos de pizarrón.`,
        ctaLabel: 'Abrir Modo Oral',
        onAction: () =>
          onJumpToOral({
            block: resolveOralBlockForArea(oralTarget),
            onlyReview: true,
          }),
      });
    } else {
      steps.push({
        title: 'Simulacro Pre-Papel de 5 ejes',
        description:
          'Validá el planteo completo antes de agarrar la calculadora en los 5 ejes del examen final.',
        ctaLabel: 'Ir a Pre-Papel',
        onAction: () => onJumpToArenaMode('prepaper'),
      });
    }

    return steps.slice(0, 3);
  }, [
    report,
    progress.masteredTraps,
    oralReviewTotal,
    onJumpToTheory,
    onJumpToOral,
    onJumpToArenaMode,
  ]);

  const handleGenerateStudyPlan = async () => {
    setStudyPlanNotice(null);

    if (!hasApiKey) {
      setStudyPlanText(buildOfflineStudyPlan(report));
      setStudyPlanSource('offline');
      setStudyPlanNotice(
        'Plan armado en modo offline con tu historial local. Si configurás tu API Key de Gemini, el Tutor genera un diagnóstico redactado a medida.'
      );
      return;
    }

    setStudyPlanLoading(true);
    try {
      const aiPlan = await askGeminiStudyPlan(report);
      setStudyPlanText(aiPlan);
      setStudyPlanSource('gemini');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Error de red con Gemini';
      setStudyPlanText(buildOfflineStudyPlan(report));
      setStudyPlanSource('offline');
      setStudyPlanNotice(
        `No pudimos conectar con Gemini (${msg}). Mostramos el plan offline de respaldo.`
      );
    } finally {
      setStudyPlanLoading(false);
    }
  };

  const handleOpenAreaTutor = (area: AreaMasterySummary) => {
    const firstWeakTopic = area.weakTopicIds
      .map((id) => topicMap.get(id))
      .find(Boolean);
    const areaTopics = THEORY_TOPICS.filter((t) => t.blockId === area.areaId);
    const referenceTopic = firstWeakTopic ?? areaTopics[0];

    openTutor({
      title: area.title,
      areaId: area.areaId,
      summary: referenceTopic ? referenceTopic.intuition : area.subtitle,
      prompt: `Nivel actual en este eje: ${area.hasData ? `${area.score}% (${area.level})` : 'Sin datos'}. ${area.recommendedAction}`,
      formulaTex: referenceTopic?.formulas[0]?.tex,
      oralPitch: referenceTopic?.oralPitch,
      oralSteps: referenceTopic?.oralSteps,
      pitfall: referenceTopic?.chairAlerts[0],
      mode: 'explain',
    });
  };

  const heroStyle = LEVEL_STYLES[report.overallLevel];

  return (
    <div className="space-y-6">
      {/* 1. TARJETA HERO "TU NIVEL ACTUAL" */}
      <section className="p-5 sm:p-6 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="flex items-start gap-4">
            <div className="w-14 h-14 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] flex flex-col items-center justify-center shrink-0">
              <span className={`text-xl font-bold font-mono ${heroStyle.text}`}>
                {report.overallLevel === 'Sin datos' ? '—' : `${report.overallScore}%`}
              </span>
            </div>
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2.5">
                <h2 className="text-xl sm:text-2xl font-bold font-display">
                  Tu Nivel Actual
                </h2>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${heroStyle.badge}`}
                >
                  {report.overallLevel}
                </span>
              </div>
              <p className="text-sm text-[var(--text-secondary)] max-w-2xl leading-relaxed">
                {report.nextBestAction}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={jumpToWeakestPoint}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[var(--accent-amber)] text-[#0B0D0F] font-semibold text-sm hover:brightness-110 transition cursor-pointer shadow-sm"
            >
              <Target className="w-4 h-4" />
              <span>Estudiar mi punto más flojo</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Barra global */}
        <div className="space-y-1.5">
          <div className="h-2.5 w-full rounded-full bg-[var(--bg-canvas)] border border-[var(--border-subtle)] overflow-hidden">
            <div
              className={`h-full transition-all duration-500 ${heroStyle.bar}`}
              style={{
                width: `${report.overallLevel === 'Sin datos' ? 0 : report.overallScore}%`,
              }}
            />
          </div>
        </div>

        {/* KPIs resumidos */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="p-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <BookOpen className="w-4 h-4 text-[var(--accent-sky)] shrink-0" />
              <div>
                <p className="text-[11px] text-[var(--text-secondary)]">
                  Temas de Teoría
                </p>
                <p className="text-sm font-bold font-mono">
                  <span className="text-[var(--accent-emerald)]">
                    {report.totalReviewedTopics}
                  </span>
                  <span className="text-[var(--text-secondary)]">
                    /{report.totalTopics} dominados
                  </span>
                </p>
              </div>
            </div>
            <span className="text-xs font-mono text-[var(--accent-amber)]">
              {weakTopicsTotal} flojos
            </span>
          </div>

          <div className="p-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Mic className="w-4 h-4 text-[var(--accent-amber)] shrink-0" />
              <div>
                <p className="text-[11px] text-[var(--text-secondary)]">
                  Tarjetas Orales
                </p>
                <p className="text-sm font-bold font-mono">
                  <span className="text-[var(--accent-emerald)]">
                    {report.totalOralKnown}
                  </span>
                  <span className="text-[var(--text-secondary)]">
                    /{report.totalOralCards} claras
                  </span>
                </p>
              </div>
            </div>
            <span className="text-xs font-mono text-[var(--accent-rose)]">
              {oralReviewTotal} a repasar
            </span>
          </div>

          <div className="p-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <ShieldAlert className="w-4 h-4 text-[var(--accent-emerald)] shrink-0" />
              <div>
                <p className="text-[11px] text-[var(--text-secondary)]">
                  Precisión en Arena
                </p>
                <p className="text-sm font-bold font-mono">
                  {arenaAccuracyPct !== null ? (
                    <>
                      <span className="text-[var(--accent-emerald)]">
                        {arenaAccuracyPct}%
                      </span>
                      <span className="text-[var(--text-secondary)]">
                        {' '}
                        ({report.totalArenaCorrect}/{report.totalArenaAttempts})
                      </span>
                    </>
                  ) : (
                    <span className="text-[var(--text-secondary)]">Sin intentos</span>
                  )}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onJumpToArenaMode('radar')}
              className="text-xs font-medium text-[var(--accent-sky)] hover:underline cursor-pointer"
            >
              Entrenar →
            </button>
          </div>
        </div>

        {/* Accesos rápidos a Arena */}
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <span className="text-[11px] font-mono uppercase tracking-wider text-[var(--text-secondary)] mr-1">
            Accesos Arena:
          </span>
          <button
            type="button"
            onClick={() => onJumpToArenaMode('oral')}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            <Mic className="w-3 h-3 text-[var(--accent-amber)]" />
            Defensa Oral
          </button>
          <button
            type="button"
            onClick={() => onJumpToArenaMode('radar')}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            <Radar className="w-3 h-3 text-[var(--accent-sky)]" />
            Radar de Modelos
          </button>
          <button
            type="button"
            onClick={() => onJumpToArenaMode('traps')}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            <Crosshair className="w-3 h-3 text-[var(--accent-rose)]" />
            Cazador de Trampas
          </button>
          <button
            type="button"
            onClick={() => onJumpToArenaMode('setup')}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            <Layers className="w-3 h-3 text-[var(--accent-emerald)]" />
            Armá el Planteo
          </button>
          <button
            type="button"
            onClick={() => onJumpToArenaMode('prepaper')}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            <ClipboardCheck className="w-3 h-3 text-[var(--accent-amber)]" />
            Pre-Papel
          </button>
        </div>
      </section>

      {/* 2. GRILLA DE LOS 6 EJES DEL FINAL */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <GraduationCap className="w-5 h-5 text-[var(--accent-amber)]" />
            <h3 className="text-lg font-bold font-display">
              Dominio por Eje del Final (6 Bloques UB)
            </h3>
          </div>
          <span className="text-xs text-[var(--text-secondary)]">
            Ponderado dinámico: 35% Teoría · 30% Oral · 35% Arena
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {report.areas.map((area) => {
            const lvl = LEVEL_STYLES[area.level];
            const accent = AREA_ACCENT_STYLES[area.accent];
            const weakTraps = MANDATORY_TRAPS.filter(
              (trap) =>
                mapTrapToArea(trap.id) === area.areaId &&
                !progress.masteredTraps.includes(trap.id)
            );
            const oralBlock = resolveOralBlockForArea(area);

            return (
              <article
                key={area.areaId}
                className={`p-4 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] border-t-2 ${accent.border} flex flex-col justify-between gap-4`}
              >
                <div className="space-y-3">
                  {/* Encabezado */}
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h4 className="text-sm font-bold font-display text-[var(--text-primary)]">
                        {area.title}
                      </h4>
                      <p className="text-[11px] text-[var(--text-secondary)] mt-0.5 line-clamp-2">
                        {area.subtitle}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <span
                        className={`inline-block px-2 py-0.5 rounded-full text-[11px] font-semibold border ${lvl.badge}`}
                      >
                        {area.level}
                      </span>
                      <div className={`text-sm font-bold font-mono mt-1 ${lvl.text}`}>
                        {area.hasData ? `${area.score}%` : '—'}
                      </div>
                    </div>
                  </div>

                  {/* Barra de progreso */}
                  <div className="h-2 w-full rounded-full bg-[var(--bg-canvas)] border border-[var(--border-subtle)] overflow-hidden">
                    <div
                      className={`h-full transition-all duration-500 ${lvl.bar}`}
                      style={{ width: `${area.hasData ? area.score : 0}%` }}
                    />
                  </div>

                  {/* Desglose Teoría / Oral / Arena */}
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="p-2 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
                      <div className="text-[10px] text-[var(--text-secondary)]">
                        Teoría
                      </div>
                      <div className="text-xs font-bold font-mono text-[var(--text-primary)]">
                        {area.theoryScore !== null ? `${area.theoryScore}%` : '—'}
                      </div>
                      <div className="text-[10px] font-mono text-[var(--text-secondary)]">
                        {area.theoryMastered}/{area.theoryTotal}
                      </div>
                    </div>

                    <div className="p-2 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
                      <div className="text-[10px] text-[var(--text-secondary)]">
                        Oral
                      </div>
                      <div className="text-xs font-bold font-mono text-[var(--text-primary)]">
                        {area.oralScore !== null ? `${area.oralScore}%` : '—'}
                      </div>
                      <div className="text-[10px] font-mono text-[var(--text-secondary)]">
                        {area.oralKnown}/{area.oralTotal}
                      </div>
                    </div>

                    <div className="p-2 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
                      <div className="text-[10px] text-[var(--text-secondary)]">
                        Arena
                      </div>
                      <div className="text-xs font-bold font-mono text-[var(--text-primary)]">
                        {area.arenaScore !== null ? `${area.arenaScore}%` : '—'}
                      </div>
                      <div className="text-[10px] font-mono text-[var(--text-secondary)]">
                        {area.arenaCorrect}/{area.arenaTotal}
                      </div>
                    </div>
                  </div>

                  {/* Chips de temas/trampas flojas detectadas */}
                  {(area.weakTopicIds.length > 0 ||
                    weakTraps.length > 0 ||
                    area.weakOralCardIds.length > 0) && (
                    <div className="flex flex-wrap gap-1.5">
                      {area.weakTopicIds.map((topicId) => {
                        const topic = topicMap.get(topicId);
                        return (
                          <button
                            key={topicId}
                            type="button"
                            onClick={() =>
                              onJumpToTheory({
                                blockId: area.areaId,
                                topicId,
                                onlyWeak: true,
                              })
                            }
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[var(--accent-amber)]/10 border border-[var(--accent-amber)]/35 text-[11px] text-[var(--accent-amber)] hover:brightness-110 cursor-pointer text-left"
                            title="Abrir este tema en Teoría"
                          >
                            <AlertTriangle className="w-3 h-3 shrink-0" />
                            <span className="truncate max-w-[190px]">
                              {topic ? topic.title : topicId}
                            </span>
                          </button>
                        );
                      })}

                      {weakTraps.map((trap) => (
                        <button
                          key={trap.id}
                          type="button"
                          onClick={() => onJumpToArenaMode('traps')}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[var(--accent-rose)]/10 border border-[var(--accent-rose)]/35 text-[11px] text-[var(--accent-rose)] hover:brightness-110 cursor-pointer text-left"
                          title="Ir a Cazador de Trampas"
                        >
                          <Crosshair className="w-3 h-3 shrink-0" />
                          <span className="truncate max-w-[190px]">
                            Trampa: {trap.shortName}
                          </span>
                        </button>
                      ))}

                      {area.weakOralCardIds.length > 0 && (
                        <button
                          type="button"
                          onClick={() =>
                            onJumpToOral({ block: oralBlock, onlyReview: true })
                          }
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[var(--accent-sky)]/10 border border-[var(--accent-sky)]/35 text-[11px] text-[var(--accent-sky)] hover:brightness-110 cursor-pointer"
                        >
                          <Mic className="w-3 h-3 shrink-0" />
                          <span>{area.weakOralCardIds.length} oral(es) a repasar</span>
                        </button>
                      )}
                    </div>
                  )}

                  <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                    {area.recommendedAction}
                  </p>
                </div>

                {/* Botones de acción por eje */}
                <div className="pt-2 border-t border-[var(--border-subtle)] flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      onJumpToTheory({
                        blockId: area.areaId,
                        topicId: area.weakTopicIds[0],
                        onlyWeak: area.weakTopicIds.length > 0,
                      })
                    }
                    className="flex-1 min-w-[110px] inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-xs font-medium text-[var(--text-primary)] hover:border-white/25 transition cursor-pointer"
                  >
                    <BookOpen className="w-3.5 h-3.5 text-[var(--accent-sky)]" />
                    <span>Repasar Teoría</span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      onJumpToOral({
                        block: oralBlock,
                        onlyReview: area.weakOralCardIds.length > 0,
                      })
                    }
                    className="flex-1 min-w-[110px] inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-xs font-medium text-[var(--text-primary)] hover:border-white/25 transition cursor-pointer"
                  >
                    <Mic className="w-3.5 h-3.5 text-[var(--accent-amber)]" />
                    <span>Practicar Oral</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleOpenAreaTutor(area)}
                    className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[var(--accent-sky)]/12 border border-[var(--accent-sky)]/35 text-xs font-semibold text-[var(--accent-sky)] hover:bg-[var(--accent-sky)]/20 transition cursor-pointer"
                  >
                    <Bot className="w-3.5 h-3.5" />
                    <span>Explicame con Tutor</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* 3. DIAGNÓSTICO INTELIGENTE */}
      <section className="p-5 sm:p-6 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-[var(--accent-emerald)]/15 border border-[var(--accent-emerald)]/35 flex items-center justify-center text-[var(--accent-emerald)] shrink-0">
              <Compass className="w-5 h-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-lg font-bold font-display">
                  Diagnóstico Inteligente
                </h3>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-secondary)]">
                  {hasApiKey ? (
                    <>
                      <Sparkles className="w-3 h-3 text-[var(--accent-emerald)]" />
                      Gemini BYOK listo
                    </>
                  ) : (
                    <>
                      <WifiOff className="w-3 h-3 text-[var(--text-secondary)]" />
                      Modo offline activo
                    </>
                  )}
                </span>
              </div>
              <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                Cruzamos tu confianza en Teoría, tus tarjetas del Modo Oral y tu precisión en la Arena para priorizar lo que más suma hoy.
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={studyPlanLoading}
            onClick={() => void handleGenerateStudyPlan()}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[var(--accent-emerald)] text-[#0B0D0F] font-semibold text-xs sm:text-sm hover:brightness-110 transition cursor-pointer disabled:opacity-60 shrink-0"
          >
            {studyPlanLoading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Sparkles className="w-4 h-4" />
            )}
            <span>
              {studyPlanLoading
                ? 'Armando plan...'
                : 'Armar plan de repaso personalizado'}
            </span>
          </button>
        </div>

        {/* Los 3 pasos concretos recomendados hoy */}
        <div className="space-y-2.5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
            3 pasos concretos recomendados hoy
          </p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {todayThreeSteps.map((step, index) => (
              <div
                key={index}
                className="p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] flex flex-col justify-between gap-3"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2">
                    <span className="w-5 h-5 rounded-full bg-[var(--accent-amber)]/15 border border-[var(--accent-amber)]/40 text-[var(--accent-amber)] text-[11px] font-mono font-bold flex items-center justify-center shrink-0">
                      {index + 1}
                    </span>
                    <h4 className="text-xs font-bold font-display text-[var(--text-primary)]">
                      {step.title}
                    </h4>
                  </div>
                  <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                    {step.description}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={step.onAction}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent-sky)] hover:underline cursor-pointer self-start"
                >
                  <span>{step.ctaLabel}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Aviso si se usó offline o hubo fallback */}
        {studyPlanNotice && (
          <div className="p-3 rounded-xl bg-[var(--accent-amber)]/10 border border-[var(--accent-amber)]/35 flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--accent-amber)]">
            <div className="flex items-start gap-2 flex-1 min-w-[200px]">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{studyPlanNotice}</span>
            </div>
            {!hasApiKey && (
              <button
                type="button"
                onClick={() => openTutor()}
                className="px-2.5 py-1 rounded-lg bg-[var(--accent-amber)] text-[#0B0D0F] font-semibold text-[11px] hover:brightness-110 cursor-pointer"
              >
                Configurar Gemini
              </button>
            )}
          </div>
        )}

        {/* Plan generado (Gemini u offline) */}
        {studyPlanText && (
          <div className="p-4 sm:p-5 rounded-xl bg-[var(--bg-elevated)]/60 border border-[var(--border-subtle)] space-y-3">
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-[var(--border-subtle)]">
              <div className="flex items-center gap-2 text-xs font-semibold text-[var(--text-primary)]">
                <CheckCircle2 className="w-4 h-4 text-[var(--accent-emerald)]" />
                <span>
                  {studyPlanSource === 'gemini'
                    ? 'Plan de repaso generado por Gemini (Cátedra Kleiner)'
                    : 'Plan de repaso generado offline'}
                </span>
              </div>
            </div>
            <TutorMarkdown content={studyPlanText} />
          </div>
        )}
      </section>
    </div>
  );
}
