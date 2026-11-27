export type DistributionType =
  | 'normal'
  | 'binomial'
  | 'poisson'
  | 'hypergeometric'
  | 'hypergeometric_multi'
  | 'bayes'
  | 'descriptive';

export type DiscreteOperator =
  | '='
  | '<='
  | '>='
  | '<'
  | '>'
  | 'between_incl'
  | 'between_excl';

export type NormalDirectMode = '<=' | '>=' | 'between';
export type NormalInverseMode = 'left' | 'right' | 'center';
export type NormalCalcMode = 'direct' | 'inverse' | 'solve';

export type MainTab =
  | 'mastery'
  | 'map'
  | 'theory'
  | 'calculator'
  | 'arena'
  | 'pomodoro';

export type MasteryAreaId =
  | 'descriptiva'
  | 'fundamentos'
  | 'variables-aleatorias'
  | 'modelos-discretos'
  | 'modelos-continuos'
  | 'modelos-combinados';

export type TopicConfidence = 'mastered' | 'shaky' | 'unknown';

export interface AreaActivityStats {
  correct: number;
  wrong: number;
  lastPracticedAt?: number;
}

export type TutorExplainStyle = 'analogia' | 'desde-cero' | 'ejemplo-ub' | 'trampa';

export interface TutorContextPayload {
  title: string;
  areaId?: MasteryAreaId;
  prompt?: string;
  summary: string;
  formulaTex?: string;
  oralPitch?: string;
  oralSteps?: string[];
  pitfall?: string;
  mode?: 'explain' | 'evaluate_oral' | 'study_plan';
  autoStartVoice?: boolean;
}

export interface BayesCauseInput {
  name: string;
  prior: number;
  likelihood: number;
}

export interface CalculatorPreset {
  distribution: DistributionType;
  label?: string;
  // Parámetros discretos
  n?: number;
  p?: number;
  lambda?: number;
  N?: number;
  M?: number;
  // Hipergeométrica multivariada (3 grupos)
  groupsN?: [number, number, number];
  drawsR?: [number, number, number];
  // Operadores y valores
  operator?: DiscreteOperator;
  x?: number;
  x2?: number;
  // Condicional discreta
  conditionOperator?: DiscreteOperator;
  conditionX?: number;
  conditionX2?: number;
  // Normal
  normalMode?: NormalCalcMode;
  mu?: number;
  sigma?: number;
  normalDirectMode?: NormalDirectMode;
  normalInverseMode?: NormalInverseMode;
  targetProb?: number;
  // Normal despeje mu/sigma
  solveX1?: number;
  solveP1?: number;
  solveType1?: 'left' | 'right';
  solveX2?: number;
  solveP2?: number;
  solveType2?: 'left' | 'right';
  // Bayes
  causes?: BayesCauseInput[];
  // Descriptiva
  rawData?: number[];
  precisionU?: number;
  percentileK?: number;
}

export interface DiscreteOpResult {
  probability: number;
  operator: DiscreteOperator;
  x: number;
  x2?: number;
  includedValues: number[];
}

export interface ConditionalResult {
  value: number;
  numerator: number;
  denominator: number;
  includedValues: number[];
  conditionValues: number[];
}

export type OralCardStatus = 'known' | 'review' | 'blank';

export interface TheorySourcePage {
  file: 'teoria' | 'tp';
  page: number;
  label: string;
  imageSrc?: string;
}

export interface TheoryTpExample {
  id: string;
  code: string;
  title: string;
  summary: string;
  formulaTex?: string;
  alertNote?: string;
  page: number;
}

export interface TheoryVideoResource {
  title: string;
  url: string;
  youtubeId: string;
}

export interface ProgressState {
  streak: number;
  bestStreak: number;
  xp: number;
  reviewedTopics: string[];
  masteredTraps: string[];
  completedSimulations: number;
  oralCardStatus?: Record<string, OralCardStatus>;
  topicConfidence?: Record<string, TopicConfidence>;
  areaStats?: Partial<Record<MasteryAreaId, AreaActivityStats>>;
  watchedVideos?: string[];
  reviewedTpExamples?: string[];
}
