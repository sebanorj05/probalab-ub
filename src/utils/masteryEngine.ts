import { THEORY_BLOCKS, THEORY_TOPICS } from '../data/theoryData';
import { ORAL_CARDS, type OralBlock } from '../data/oralData';
import type {
  ExamAxis,
  ModelRadarQuestion,
  SetupBuilderExercise,
} from '../data/arenaData';
import type { MasteryAreaId, ProgressState, TopicConfidence } from '../types/proba';

export type MasteryLevel =
  | 'Sin datos'
  | 'Flojo'
  | 'En proceso'
  | 'Sólido'
  | 'Dominado';

export interface AreaMasterySummary {
  areaId: MasteryAreaId;
  order: number;
  title: string;
  subtitle: string;
  accent: 'sky' | 'amber' | 'emerald' | 'rose';
  score: number;
  level: MasteryLevel;
  hasData: boolean;
  theoryScore: number | null;
  oralScore: number | null;
  arenaScore: number | null;
  theoryTotal: number;
  theoryMastered: number;
  theoryShaky: number;
  theoryUnknown: number;
  theoryRated: number;
  oralTotal: number;
  oralKnown: number;
  oralReview: number;
  oralBlank: number;
  oralRated: number;
  arenaCorrect: number;
  arenaWrong: number;
  arenaTotal: number;
  lastPracticedAt?: number;
  weakTopicIds: string[];
  weakOralCardIds: string[];
  recommendedAction: string;
}

export interface GlobalMasteryReport {
  overallScore: number;
  overallLevel: MasteryLevel;
  areas: AreaMasterySummary[];
  weakestAreas: AreaMasterySummary[];
  strongestArea: AreaMasterySummary | null;
  nextBestAction: string;
  totalReviewedTopics: number;
  totalTopics: number;
  totalOralKnown: number;
  totalOralCards: number;
  totalArenaCorrect: number;
  totalArenaAttempts: number;
}

const CONFIDENCE_SCORE: Record<TopicConfidence, number> = {
  mastered: 100,
  shaky: 45,
  unknown: 10,
};

const ORAL_SCORE = {
  known: 100,
  review: 45,
  blank: 10,
} as const;

export function mapOralBlockToArea(block: OralBlock, cardId?: string): MasteryAreaId {
  switch (block) {
    case 'Descriptiva':
      return 'descriptiva';
    case 'Fundamentos':
    case 'Bayes':
      return 'fundamentos';
    case 'Variables Aleatorias':
      return 'variables-aleatorias';
    case 'Discretas':
      return 'modelos-discretos';
    case 'Normal y Combinados':
      return cardId === 'oral-norm-05' ? 'modelos-combinados' : 'modelos-continuos';
  }
}

export function mapRadarQuestionToArea(q: ModelRadarQuestion): MasteryAreaId {
  switch (q.correctId) {
    case 'desc':
      return 'descriptiva';
    case 'bayes':
    case 'cont2x2':
      return 'fundamentos';
    case 'hg':
    case 'bin':
    case 'poi':
    case 'hg_multi':
    case 'hg_red':
      return 'modelos-discretos';
    case 'hg_cond':
    case 'poi_cond':
    case 'bin_cond':
    case 'norm_bin':
    case 'bin_bin':
    case 'poi_bin':
    case 'norm_bayes':
      return 'modelos-combinados';
    case 'norm_inv':
    case 'norm_solve':
    case 'norm_dir':
      return 'modelos-continuos';
    default: {
      const tag = q.topicTag.toLowerCase();
      if (tag.includes('descriptiva')) return 'descriptiva';
      if (tag.includes('combinado') || tag.includes('2 etapas') || tag.includes('bayes')) {
        return tag.includes('normal → bayes') ? 'modelos-combinados' : 'fundamentos';
      }
      return 'modelos-discretos';
    }
  }
}

export function mapTrapToArea(trapId: string): MasteryAreaId {
  switch (trapId) {
    case 'trampa-varianza-desvio':
      return 'modelos-continuos';
    case 'trampa-condicional-inversa':
      return 'fundamentos';
    case 'trampa-achicar-n-binomial':
      return 'modelos-combinados';
    case 'trampa-bordes-discretos':
    case 'trampa-poisson-lambda':
      return 'modelos-discretos';
    case 'trampa-percentil-inverso':
    case 'trampa-sturges-redondeo':
      return 'descriptiva';
    default:
      return 'fundamentos';
  }
}

export function mapSetupCategoryToArea(ex: SetupBuilderExercise): MasteryAreaId {
  switch (ex.category) {
    case 'Bayes':
      return 'fundamentos';
    case '2 Etapas':
    case 'Condicional':
      return 'modelos-combinados';
  }
}

export function mapExamAxisToArea(axis: ExamAxis): MasteryAreaId {
  switch (axis) {
    case 'Descriptiva':
      return 'descriptiva';
    case 'Bayes / Condicional':
      return 'fundamentos';
    case 'Discretas':
      return 'modelos-discretos';
    case 'Normal':
      return 'modelos-continuos';
    case 'Combinados':
      return 'modelos-combinados';
  }
}

function classifyScore(score: number, hasData: boolean): MasteryLevel {
  if (!hasData) return 'Sin datos';
  if (score < 45) return 'Flojo';
  if (score < 70) return 'En proceso';
  if (score < 85) return 'Sólido';
  return 'Dominado';
}

function buildAreaRecommendation(summary: {
  title: string;
  hasData: boolean;
  score: number;
  weakTopicIds: string[];
  weakOralCardIds: string[];
  arenaScore: number | null;
  oralScore: number | null;
}): string {
  if (!summary.hasData) {
    return `Arrancá leyendo los temas de ${summary.title} y resolvé 2 consignas en la Arena para diagnosticar este eje.`;
  }
  if (summary.weakTopicIds.length > 0) {
    return `Repasá los ${summary.weakTopicIds.length} tema(s) pendientes o flojos en Teoría y pedile un ejemplo UB al Tutor.`;
  }
  if (summary.weakOralCardIds.length > 0) {
    return `Practicá en voz alta las ${summary.weakOralCardIds.length} tarjeta(s) orales pendientes en el Modo Oral.`;
  }
  if (summary.arenaScore !== null && summary.arenaScore < 70) {
    return `Subí tu precisión en la Arena (${summary.arenaScore}%) entrenando Radar de Modelos y Pre-Papel sobre ${summary.title}.`;
  }
  if (summary.oralScore === null) {
    return `Probá defender 1 o 2 tarjetas de ${summary.title} en el Modo Oral para validar que lo podés explicar sin trabas.`;
  }
  if (summary.score < 85) {
    return `Buen nivel (${summary.score}%). Sumá un repaso oral rápido o un ejercicio de Arena para llevarlo a Dominado.`;
  }
  return `Eje dominado (${summary.score}%). Mantenelo fresco con un chequeo rápido antes del examen.`;
}

export function computeGlobalMastery(progress: ProgressState): GlobalMasteryReport {
  const topicConfidence = progress.topicConfidence ?? {};
  const oralCardStatus = progress.oralCardStatus ?? {};
  const areaStats = progress.areaStats ?? {};
  const reviewedSet = new Set(progress.reviewedTopics ?? []);

  let totalReviewedTopics = 0;
  let totalOralKnown = 0;
  let totalArenaCorrect = 0;
  let totalArenaAttempts = 0;

  const areas: AreaMasterySummary[] = THEORY_BLOCKS.map((block) => {
    const areaId: MasteryAreaId = block.id;

    // 1. Señal Teoría
    const topics = THEORY_TOPICS.filter((t) => t.blockId === areaId);
    let theorySum = 0;
    let theoryRated = 0;
    let theoryMastered = 0;
    let theoryShaky = 0;
    let theoryUnknown = 0;
    const weakTopicIds: string[] = [];

    for (const topic of topics) {
      const explicit = topicConfidence[topic.id];
      const effective: TopicConfidence | undefined =
        explicit ?? (reviewedSet.has(topic.id) ? 'mastered' : undefined);

      if (effective) {
        theoryRated += 1;
        theorySum += CONFIDENCE_SCORE[effective];
        if (effective === 'mastered') {
          theoryMastered += 1;
        } else if (effective === 'shaky') {
          theoryShaky += 1;
          weakTopicIds.push(topic.id);
        } else {
          theoryUnknown += 1;
          weakTopicIds.push(topic.id);
        }
      }
    }
    totalReviewedTopics += theoryMastered;

    const theoryScore =
      theoryRated > 0 ? Math.round(theorySum / theoryRated) : null;

    // 2. Señal Oral
    const oralCards = ORAL_CARDS.filter(
      (c) => mapOralBlockToArea(c.block, c.id) === areaId
    );
    let oralSum = 0;
    let oralRated = 0;
    let oralKnown = 0;
    let oralReview = 0;
    let oralBlank = 0;
    const weakOralCardIds: string[] = [];

    for (const card of oralCards) {
      const status = oralCardStatus[card.id];
      if (status) {
        oralRated += 1;
        oralSum += ORAL_SCORE[status];
        if (status === 'known') {
          oralKnown += 1;
        } else if (status === 'review') {
          oralReview += 1;
          weakOralCardIds.push(card.id);
        } else {
          oralBlank += 1;
          weakOralCardIds.push(card.id);
        }
      }
    }
    totalOralKnown += oralKnown;

    const oralScore = oralRated > 0 ? Math.round(oralSum / oralRated) : null;

    // 3. Señal Arena
    const stats = areaStats[areaId];
    const arenaCorrect = stats?.correct ?? 0;
    const arenaWrong = stats?.wrong ?? 0;
    const arenaTotal = arenaCorrect + arenaWrong;
    const arenaScore =
      arenaTotal > 0 ? Math.round((arenaCorrect / arenaTotal) * 100) : null;

    totalArenaCorrect += arenaCorrect;
    totalArenaAttempts += arenaTotal;

    // 4. Promedio ponderado dinámico solo sobre dimensiones con datos (35% / 30% / 35%)
    let weightedSum = 0;
    let weightTotal = 0;
    if (theoryScore !== null) {
      weightedSum += theoryScore * 0.35;
      weightTotal += 0.35;
    }
    if (oralScore !== null) {
      weightedSum += oralScore * 0.3;
      weightTotal += 0.3;
    }
    if (arenaScore !== null) {
      weightedSum += arenaScore * 0.35;
      weightTotal += 0.35;
    }

    const hasData = weightTotal > 0;
    const score = hasData ? Math.round(weightedSum / weightTotal) : 0;
    const level = classifyScore(score, hasData);

    const recommendedAction = buildAreaRecommendation({
      title: block.title,
      hasData,
      score,
      weakTopicIds,
      weakOralCardIds,
      arenaScore,
      oralScore,
    });

    return {
      areaId,
      order: block.order,
      title: block.title,
      subtitle: block.subtitle,
      accent: block.accent,
      score,
      level,
      hasData,
      theoryScore,
      oralScore,
      arenaScore,
      theoryTotal: topics.length,
      theoryMastered,
      theoryShaky,
      theoryUnknown,
      theoryRated,
      oralTotal: oralCards.length,
      oralKnown,
      oralReview,
      oralBlank,
      oralRated,
      arenaCorrect,
      arenaWrong,
      arenaTotal,
      lastPracticedAt: stats?.lastPracticedAt,
      weakTopicIds,
      weakOralCardIds,
      recommendedAction,
    };
  });

  const activeAreas = areas.filter((a) => a.hasData);
  const overallScore =
    activeAreas.length > 0
      ? Math.round(
          activeAreas.reduce((acc, a) => acc + a.score, 0) / activeAreas.length
        )
      : 0;
  const overallLevel = classifyScore(overallScore, activeAreas.length > 0);

  const strongestArea =
    activeAreas.length > 0
      ? [...activeAreas].sort((a, b) => b.score - a.score || a.order - b.order)[0]
      : null;

  // Priorizar ejes con actividad floja o temas unknown/shaky y tarjetas blank/review, ordenados por menor score;
  // luego ejes sin datos y por último ejes en proceso/sólidos (< 85).
  const activeWithWeakness = activeAreas
    .filter(
      (a) =>
        a.score < 70 ||
        a.weakTopicIds.length > 0 ||
        a.weakOralCardIds.length > 0
    )
    .sort((a, b) => {
      if (a.score !== b.score) return a.score - b.score;
      const weakDiff =
        b.weakTopicIds.length +
        b.weakOralCardIds.length -
        (a.weakTopicIds.length + a.weakOralCardIds.length);
      return weakDiff !== 0 ? weakDiff : a.order - b.order;
    });

  const unstartedAreas = areas
    .filter((a) => !a.hasData)
    .sort((a, b) => a.order - b.order);

  const remainingToPolish = activeAreas
    .filter(
      (a) =>
        a.score >= 70 &&
        a.score < 85 &&
        a.weakTopicIds.length === 0 &&
        a.weakOralCardIds.length === 0
    )
    .sort((a, b) => a.score - b.score || a.order - b.order);

  const weakestAreas = [
    ...activeWithWeakness,
    ...unstartedAreas,
    ...remainingToPolish,
  ];

  let nextBestAction: string;
  if (activeAreas.length === 0) {
    nextBestAction =
      'Todavía no tenés actividad registrada. Empezá por el eje 1 (Estadística Descriptiva) o hacé una tanda rápida en Radar de Modelos para diagnosticar tu punto de partida.';
  } else if (weakestAreas.length > 0) {
    const top = weakestAreas[0];
    nextBestAction = top.hasData
      ? `Priorizá ${top.title} (${top.score}% · ${top.level}): ${top.recommendedAction}`
      : `Todavía te falta explorar ${top.title}. ${top.recommendedAction}`;
  } else {
    nextBestAction = `¡Excelente! Tenés todos los ejes dominados (${overallScore}%). Hacé una tanda completa de Simulacro Pre-Papel o defendé tarjetas difíciles en el Modo Oral.`;
  }

  return {
    overallScore,
    overallLevel,
    areas,
    weakestAreas,
    strongestArea,
    nextBestAction,
    totalReviewedTopics,
    totalTopics: THEORY_TOPICS.length,
    totalOralKnown,
    totalOralCards: ORAL_CARDS.length,
    totalArenaCorrect,
    totalArenaAttempts,
  };
}
