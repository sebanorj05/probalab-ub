import type { CalculatorPreset } from '../types/proba';

export interface DecisionOption {
  id: string;
  label: string;
  hint: string;
  nextNodeId: string;
}

export interface DecisionQuestionNode {
  kind: 'question';
  id: string;
  stepTag: string;
  prompt: string;
  helperText: string;
  options: DecisionOption[];
}

export interface DecisionExamExample {
  title: string;
  statement: string;
  mapping: string;
}

export interface DecisionLeafNode {
  kind: 'leaf';
  id: string;
  title: string;
  subtitle: string;
  accent: 'amber' | 'emerald' | 'sky' | 'rose';
  formulaTex: string;
  textClues: string[];
  examExample: DecisionExamExample;
  trapWarning?: string;
  calculatorPreset: CalculatorPreset;
  calculatorButtonLabel: string;
  theoryTopicId: string;
}

export type DecisionTreeNode = DecisionQuestionNode | DecisionLeafNode;

export const DECISION_TREE_ROOT_ID = 'root';

export const DECISION_TREE_NODES: Record<string, DecisionTreeNode> = {
  root: {
    kind: 'question',
    id: 'root',
    stepTag: 'Paso 1 · Naturaleza del enunciado',
    prompt: '¿Qué te da o qué te pide analizar el enunciado?',
    helperText:
      'Leé las primeras dos líneas del ejercicio y detectá si trabajás con datos crudos, una medición continua, un conteo discreto o causas/efectos.',
    options: [
      {
        id: 'opt-raw',
        label: 'Muestra de datos crudos o tabla de frecuencias',
        hint: 'Te dan n valores numéricos sueltos o intervalos [Li; Ls) para resumir, armar Sturges, calcular media, percentiles o Box-Plot.',
        nextNodeId: 'q-descriptive-goal',
      },
      {
        id: 'opt-continuous',
        label: 'Magnitud continua (se mide en unidades reales)',
        hint: 'Pesos en kg/g, tiempos en min/hs, diámetros, voltajes, longitudes, temperaturas con media μ y desvío σ (o varianza σ²).',
        nextNodeId: 'q-continuous-stage',
      },
      {
        id: 'opt-discrete',
        label: 'Conteo discreto (0, 1, 2, ... unidades o eventos)',
        hint: 'Cantidad de piezas defectuosas, llamadas por hora, clientes que entran, bolillas extraídas, sobres aprobados.',
        nextNodeId: 'q-discrete-stage',
      },
      {
        id: 'opt-bayes',
        label: 'Causas, efectos o tabla de doble entrada',
        hint: 'Te dan máquinas/proveedores/turnos con sus porcentajes, pruebas médicas, o una tabla 2×2 y piden probabilidad inversa o condicional.',
        nextNodeId: 'q-bayes-type',
      },
    ],
  },

  // --- RAMA 1: DESCRIPTIVA ---
  'q-descriptive-goal': {
    kind: 'question',
    id: 'q-descriptive-goal',
    stepTag: 'Paso 2 · Enfoque descriptivo',
    prompt: '¿Qué te pide calcular o verificar sobre esa muestra?',
    helperText:
      'Elegí el foco principal de la consigna para abrir la guía exacta y un dataset de ejemplo en la calculadora.',
    options: [
      {
        id: 'opt-desc-table',
        label: 'Tabla de intervalos (Sturges), Media, Mediana, Moda o Percentiles',
        hint: 'Te piden agrupar en k clases, calcular x̄, Mg, Mh, Me, Mo (analítica o gráfico de diagonales) o cortes como "el 20% superior".',
        nextNodeId: 'leaf-desc-table',
      },
      {
        id: 'opt-desc-box',
        label: 'Homogeneidad (CV), Cuartiles, Vallas (LI/LS), Outliers o Box-Plot',
        hint: 'Te piden decidir si la media es representativa (CV < 20%), detectar valores atípicos o analizar el sesgo.',
        nextNodeId: 'leaf-desc-boxplot',
      },
    ],
  },

  'leaf-desc-table': {
    kind: 'leaf',
    id: 'leaf-desc-table',
    title: 'Estadística Descriptiva: Tabla, Posición y Percentiles',
    subtitle: 'Agrupamiento por Sturges, tabla de 9 columnas y medidas de tendencia central',
    accent: 'sky',
    formulaTex: String.raw`k = \text{round}\big(1 + 3.322 \log_{10}(n)\big), \quad Mo = L_i + \frac{\Delta_1}{\Delta_1 + \Delta_2}\cdot c, \quad P_r = L_i + \frac{\frac{r \cdot n}{100} - F_{i-1}}{f_i}\cdot c`,
    textClues: [
      'Te entregan una lista de n datos observados o una tabla con intervalos y frecuencias fᵢ.',
      'Preguntan por el "valor más frecuente" (Moda), el "50% que divide la muestra" (Mediana) o cortes porcentuales.',
      'Si hablan de velocidades/precios por unidad usan Media Armónica; si hablan de tasas de crecimiento, Media Geométrica.',
    ],
    examExample: {
      title: 'Parcial UB · Tiempos de espera en sucursal',
      statement:
        'Se registraron los tiempos de atención (en min) de 20 clientes. Armá la tabla con Sturges y hallá el tiempo mínimo del 10% más lento.',
      mapping:
        'k = round(1 + 3.322·log10(20)) = round(5.32) = 5 intervalos. "Mínimo del 10% más lento (más alto)" = P₉₀.',
    },
    trapWarning:
      'Sturges se redondea al entero MÁS PRÓXIMO (no siempre para abajo). Y "el menor valor del 20% más alto" es P₈₀, nunca P₂₀.',
    calculatorPreset: {
      distribution: 'descriptive',
      label: 'Tiempos de atención (Sturges + P90)',
      rawData: [18, 20, 21, 19, 22, 20, 21, 23, 19, 20, 22, 21, 18, 24, 20, 21, 22, 19, 20, 21],
      precisionU: 1,
      percentileK: 90,
    },
    calculatorButtonLabel: 'Probar en Calculadora',
    theoryTopicId: 'desc-sturges-tabla',
  },

  'leaf-desc-boxplot': {
    kind: 'leaf',
    id: 'leaf-desc-boxplot',
    title: 'Estadística Descriptiva: Dispersión, Box-Plot y Vallas',
    subtitle: 'Evaluación de homogeneidad (CV), cuartiles, outliers y asimetría',
    accent: 'sky',
    formulaTex: String.raw`CV = \frac{s}{|\bar{x}|} \cdot 100\% < 20\%, \quad LI = Q_1 - 1.5 \cdot IQR, \quad LS = Q_3 + 1.5 \cdot IQR`,
    textClues: [
      '"Evaluar si la muestra es homogénea" o "decidir si la media es representativa" → chequeá CV < 20%.',
      '"Detectar valores atípicos / anómalos" o "construir el diagrama de caja" → Vallas LI / LS de Tukey.',
      '"Analizar el sesgo / asimetría" → compará x̄, Me y Mo.',
    ],
    examExample: {
      title: 'Parcial UB · Demoras con valores extremos',
      statement:
        'Dada la muestra de demoras (seg), verificá si existen outliers y si conviene informar la media o la mediana.',
      mapping:
        'Si hay valores > LS (ej. 58, 65) → son outliers, el CV supera el 20% y la media se dispara hacia la derecha (x̄ > Me). Conviene usar Me e IQR.',
    },
    trapWarning:
      'Los bigotes del Box-Plot NO llegan hasta las vallas LI y LS: llegan hasta el dato real más extremo DENTRO del intervalo [LI; LS].',
    calculatorPreset: {
      distribution: 'descriptive',
      label: 'Demoras con outliers (Box-Plot + CV)',
      rawData: [10, 12, 14, 15, 16, 16, 17, 18, 18, 19, 20, 21, 22, 24, 25, 28, 30, 58, 65],
      precisionU: 1,
      percentileK: 75,
    },
    calculatorButtonLabel: 'Probar en Calculadora',
    theoryTopicId: 'desc-dispersion-boxplot',
  },

  // --- RAMA 2: CONTINUA (NORMAL / COMBINADOS CON NORMAL) ---
  'q-continuous-stage': {
    kind: 'question',
    id: 'q-continuous-stage',
    stepTag: 'Paso 2 · ¿Simple o con 2da etapa?',
    prompt: '¿El enunciado cambia la unidad de análisis a mitad del problema?',
    helperText:
      'Ojo con esto en los finales: muchas veces arrancan midiendo una pieza con Normal, y en el inciso b) toman una muestra de n piezas o preguntan de qué máquina vino.',
    options: [
      {
        id: 'opt-cont-single',
        label: 'No, todo el cálculo es sobre la misma variable continua X',
        hint: 'Te piden probabilidades, percentiles, valores límite o parámetros μ y σ de esa única variable Normal.',
        nextNodeId: 'q-normal-mode',
      },
      {
        id: 'opt-cont-two-stage',
        label: 'Sí, después paso a contar n unidades o a rastrear la máquina de origen',
        hint: 'Ej: "el peso sigue Normal; si tomo 12 bolsas, ¿cuál es la prob. de que al menos 2 fallen?" o "si la pieza falló, ¿vino de la máquina A?".',
        nextNodeId: 'q-continuous-combined',
      },
    ],
  },

  'q-normal-mode': {
    kind: 'question',
    id: 'q-normal-mode',
    stepTag: 'Paso 3 · Tipo de incógnita Normal',
    prompt: '¿Qué datos tenés y qué te pide despejar?',
    helperText:
      'Chequeá primero si el enunciado te da μ y σ (cuidado: a veces dan σ² en vez de σ) o si tenés que averiguarlos.',
    options: [
      {
        id: 'opt-norm-direct',
        label: 'Conozco μ y σ, y me piden una probabilidad P(...)',
        hint: 'Piden P(X ≤ x), P(X ≥ x) o P(a ≤ X ≤ b) para un valor dado x.',
        nextNodeId: 'leaf-normal-direct',
      },
      {
        id: 'opt-norm-inverse',
        label: 'Conozco μ y σ, me dan un porcentaje/probabilidad y piden el valor x₀',
        hint: 'Ej: "hallar el peso mínimo del 10% más pesado", "el valor que deja por debajo al 95%".',
        nextNodeId: 'leaf-normal-inverse',
      },
      {
        id: 'opt-norm-solve',
        label: 'No conozco μ y/o σ: me dan dos valores x₁, x₂ con sus probabilidades',
        hint: 'Ej: "el 15.87% pesa menos de 80 g y el 2.28% supera los 130 g. Hallar μ y σ".',
        nextNodeId: 'leaf-normal-solve',
      },
    ],
  },

  'leaf-normal-direct': {
    kind: 'leaf',
    id: 'leaf-normal-direct',
    title: 'Distribución Normal — Cálculo Directo',
    subtitle: 'Estandarización a Z ~ N(0, 1) para obtener probabilidades',
    accent: 'amber',
    formulaTex: String.raw`X \sim N(\mu, \sigma) \implies Z = \frac{X - \mu}{\sigma} \sim N(0, 1), \quad P(X \le x) = \Phi\!\left(\frac{x - \mu}{\sigma}\right)`,
    textClues: [
      '"Se distribuye normalmente con media μ y desvío estándar σ (o varianza σ²)".',
      '"¿Qué porcentaje / probabilidad de piezas pesa más de 120 g / entre 90 y 115 g?".',
      'En continuas P(X < x) = P(X ≤ x) porque P(X = x) = 0.',
    ],
    examExample: {
      title: 'Final UB · Contenido de paquetes de café',
      statement:
        'El peso de los paquetes sigue N(μ = 500 g, σ = 12 g). Calculá la probabilidad de que un paquete elegido al azar pese más de 518 g.',
      mapping: 'Z = (518 − 500) / 12 = 1.50 → P(X ≥ 518) = 1 − Φ(1.50) = 0.0668 (6.68%).',
    },
    trapWarning:
      'Revisá si el enunciado dice "desvío estándar σ = 16" o "varianza σ² = 16" (en ese caso σ = √16 = 4). ¡Jamás metas la varianza directo en Z!',
    calculatorPreset: {
      distribution: 'normal',
      label: 'Normal Directa (café μ=500, σ=12, X ≥ 518)',
      normalMode: 'direct',
      mu: 500,
      sigma: 12,
      normalDirectMode: '>=',
      x: 518,
    },
    calculatorButtonLabel: 'Probar en Calculadora',
    theoryTopicId: 'cont-estandarizacion-inversa',
  },

  'leaf-normal-inverse': {
    kind: 'leaf',
    id: 'leaf-normal-inverse',
    title: 'Distribución Normal — Cálculo Inverso',
    subtitle: 'Dado el porcentaje o área, despejar el valor límite x₀',
    accent: 'amber',
    formulaTex: String.raw`P(X \le x_0) = q \implies z_0 = \Phi^{-1}(q) \implies x_0 = \mu + z_0 \cdot \sigma`,
    textClues: [
      '"Determinar el valor mínimo del 10% superior / más alto / más pesado" → área a la derecha 0.10 (acumulada 0.90).',
      '"El 95% de las piezas tiene una duración menor a..." → cola izquierda 0.95.',
      '"Rango simétrico central que abarca al 95% de la producción" → ±z con área 0.975 a la izquierda.',
    ],
    examExample: {
      title: 'Final UB · Garantía de baterías',
      statement:
        'La vida útil sigue N(μ = 500 hs, σ = 20 hs). ¿Qué duración máxima deben garantizar si quieren cubrir al 10% que menos dura?',
      mapping: 'Cola izquierda q = 0.10 → z₀ = −1.2816 → x₀ = 500 + (−1.2816)·20 = 474.37 hs.',
    },
    trapWarning:
      'La tabla de Z acumula desde −∞ hacia la izquierda. Si te piden "10% superior", entrás a tabla con 0.90 (no con 0.10).',
    calculatorPreset: {
      distribution: 'normal',
      label: 'Normal Inversa (10% superior, μ=500, σ=20)',
      normalMode: 'inverse',
      mu: 500,
      sigma: 20,
      normalInverseMode: 'right',
      targetProb: 0.1,
    },
    calculatorButtonLabel: 'Probar en Calculadora',
    theoryTopicId: 'cont-estandarizacion-inversa',
  },

  'leaf-normal-solve': {
    kind: 'leaf',
    id: 'leaf-normal-solve',
    title: 'Normal — Despeje de μ y σ (Sistema 2×2)',
    subtitle: 'Estandarizar dos puntos conocidos y resolver el sistema lineal',
    accent: 'amber',
    formulaTex: String.raw`\begin{cases} x_1 = \mu + z_1 \sigma \\ x_2 = \mu + z_2 \sigma \end{cases} \implies \sigma = \frac{x_2 - x_1}{z_2 - z_1}, \quad \mu = x_1 - z_1 \sigma`,
    textClues: [
      'No te dan μ ni σ (o te falta uno de los dos).',
      'Te dan dos percentiles o áreas conocidas: ej. "el 15.87% mide menos de 80 cm y el 2.28% supera los 130 cm".',
      'Si el dato está por debajo de la media (área izquierda < 0.5), z₁ es NEGATIVO.',
    ],
    examExample: {
      title: 'Final UB · Hallar μ y σ de varillas',
      statement:
        'El 15.87% de las varillas mide menos de 80 cm y el 2.28% mide más de 130 cm. Hallá μ y σ.',
      mapping:
        'P(X ≤ 80) = 0.1587 → z₁ = −1.00; P(X ≥ 130) = 0.0228 → P(X ≤ 130) = 0.9772 → z₂ = +2.00. Resolviendo: σ = 50/3 ≈ 16.67, μ ≈ 96.67.',
    },
    trapWarning:
      'Si una condición dice "más de x₂" con probabilidad p₂, pasala primero a acumulada izquierda: 1 − p₂ antes de buscar z₂.',
    calculatorPreset: {
      distribution: 'normal',
      label: 'Despeje μ y σ (x1=80 con 15.87% izq, x2=130 con 2.28% der)',
      normalMode: 'solve',
      solveX1: 80,
      solveP1: 0.1587,
      solveType1: 'left',
      solveX2: 130,
      solveP2: 0.0228,
      solveType2: 'right',
    },
    calculatorButtonLabel: 'Probar en Calculadora',
    theoryTopicId: 'cont-estandarizacion-inversa',
  },

  'q-continuous-combined': {
    kind: 'question',
    id: 'q-continuous-combined',
    stepTag: 'Paso 3 · Modelo Combinado desde Normal',
    prompt: '¿Qué ocurre en la segunda etapa después de calcular la probabilidad Normal?',
    helperText:
      'En Etapa 1 siempre calculás la probabilidad con Normal. Elegí cómo se encadena con Etapa 2.',
    options: [
      {
        id: 'opt-norm-bin',
        label: 'Tomo n unidades independientes y cuento cuántas cumplen',
        hint: 'Ej: "Si se eligen 10 bolsas al azar, ¿cuál es la prob. de que al menos 2 tengan peso insuficiente?".',
        nextNodeId: 'leaf-comb-normal-binomial',
      },
      {
        id: 'opt-norm-bayes',
        label: 'Hay varias máquinas/orígenes y pregunto de cuál vino una pieza dada',
        hint: 'Ej: "La máquina A y la B tienen distintas medias Normal; si una pieza fue rechazada, ¿cuál es la prob. de que la haya hecho A?".',
        nextNodeId: 'leaf-comb-normal-bayes',
      },
    ],
  },

  'leaf-comb-normal-binomial': {
    kind: 'leaf',
    id: 'leaf-comb-normal-binomial',
    title: 'Modelo Combinado: Normal → Binomial',
    subtitle: 'Etapa 1 calcula p en 1 unidad continua; Etapa 2 cuenta éxitos en n independientes',
    accent: 'emerald',
    formulaTex: String.raw`\text{Etapa 1: } p = P(X_{\text{Normal}} \in A) \quad\longrightarrow\quad \text{Etapa 2: } Y \sim B(n, p),\ P(Y = k) = \binom{n}{k}p^k(1-p)^{n-k}`,
    textClues: [
      'Cambia la variable: X = "peso/tiempo de 1 unidad" (continua) → Y = "cantidad de unidades de un lote de n que cumplen" (discreta).',
      'No te dan el p de la Binomial explícito: tenés que fabricarlo primero con la Normal.',
      'Palabras clave en Etapa 2: "si se seleccionan n unidades al azar", "al menos k cumplan", "ninguna falle".',
    ],
    examExample: {
      title: 'Final UB · Bolsas de café en cajas de 10',
      statement:
        'Cada bolsa pesa N(500, 12) g y se rechaza si pesa menos de 485 g. En un paquete de 10 bolsas independientes, ¿probabilidad de que al menos 2 sean rechazadas?',
      mapping:
        'Etapa 1: p = P(X ≤ 485) = 0.1056. Etapa 2: Y ~ B(n = 10, p = 0.1056), calcular P(Y ≥ 2).',
    },
    trapWarning:
      'Conservá al menos 4 decimales de p al pasar de Normal a Binomial (en la Calculadora Proba usá el botón "Encadenar a Binomial").',
    calculatorPreset: {
      distribution: 'normal',
      label: 'Etapa 1 Normal → Encadenar a Binomial',
      normalMode: 'direct',
      mu: 500,
      sigma: 12,
      normalDirectMode: '<=',
      x: 485,
    },
    calculatorButtonLabel: 'Probar en Calculadora',
    theoryTopicId: 'comb-normal-binomial',
  },

  'leaf-comb-normal-bayes': {
    kind: 'leaf',
    id: 'leaf-comb-normal-bayes',
    title: 'Modelo Combinado: Normal → Bayes',
    subtitle: 'Cada causa tiene su Normal para hallar P(E | Cᵢ); luego aplicás Bayes',
    accent: 'emerald',
    formulaTex: String.raw`p_i = P(E \mid C_i) = P(X_i \in \text{rechazo}), \qquad P(C_j \mid E) = \frac{P(C_j)\,p_j}{\sum_i P(C_i)\,p_i}`,
    textClues: [
      'Tenés 2 o más máquinas/proveedores Cᵢ con su porcentaje de producción P(Cᵢ).',
      'Cada máquina produce con una Normal propia N(μᵢ, σᵢ) y hay una tolerancia fija (ej. X > 106 o fuera de rango).',
      'Te preguntan al revés: "Sabiendo que la pieza resultó defectuosa/apta, ¿prob. de que provenga de C₁?".',
    ],
    examExample: {
      title: 'Final UB · Tornillos de 2 tornos',
      statement:
        'El torno A hace 60% (diámetro N(100, 4)) y el B 40% (N(102, 4)). Se descartan los > 106. Si un tornillo se descarta, ¿prob. de que sea del B?',
      mapping:
        'Etapa 1: P(E|A) = P(X_A > 106) y P(E|B) = P(X_B > 106). Etapa 2: Bayes con P(A)=0.60, P(B)=0.40.',
    },
    trapWarning:
      'No mezcles las dos Normales en una sola: calculá P(E | Cᵢ) por separado para cada máquina antes de armar el árbol de Bayes.',
    calculatorPreset: {
      distribution: 'normal',
      label: 'Etapa 1 Normal (Torno A: μ=100, σ=4, X ≥ 106)',
      normalMode: 'direct',
      mu: 100,
      sigma: 4,
      normalDirectMode: '>=',
      x: 106,
    },
    calculatorButtonLabel: 'Probar en Calculadora',
    theoryTopicId: 'comb-normal-bayes',
  },

  // --- RAMA 3: DISCRETA (BINOMIAL, POISSON, HG, COMBINADOS DISCRETOS) ---
  'q-discrete-stage': {
    kind: 'question',
    id: 'q-discrete-stage',
    stepTag: 'Paso 2 · ¿Simple o cambio de unidad?',
    prompt: '¿El enunciado cambia la unidad de conteo a mitad del problema?',
    helperText:
      'Ejemplo clásico: primero hablan de "clientes por minuto" y luego preguntan "en 5 minutos distintos, en cuántos entraron..." (o primero piezas por sobre y luego sobres en una caja).',
    options: [
      {
        id: 'opt-disc-single',
        label: 'No, todo se cuenta en una única etapa / experimento',
        hint: 'Contás éxitos, eventos en un intervalo, extracciones de una urna/lote o una condicional sobre ese mismo conteo.',
        nextNodeId: 'q-discrete-mechanism',
      },
      {
        id: 'opt-disc-two-stage',
        label: 'Sí, paso de un conteo interno a contar n repeticiones independientes',
        hint: 'Poisson → Binomial (intervalos) o Binomial → Binomial (lotes/cajas/sobres).',
        nextNodeId: 'q-discrete-combined',
      },
    ],
  },

  'q-discrete-mechanism': {
    kind: 'question',
    id: 'q-discrete-mechanism',
    stepTag: 'Paso 3 · Mecanismo del conteo',
    prompt: '¿Cómo se generan los conteos en el enunciado?',
    helperText:
      'Fijate si hay tasa por tiempo/espacio, población finita sin reposición, ensayos independientes con p fijo, o una condición previa "sabiendo que...".',
    options: [
      {
        id: 'opt-poisson',
        label: 'Tasa promedio por tiempo, espacio o volumen (sin tope n)',
        hint: 'Ej: "llegan 6 llamadas por hora", "3 fallas cada 10 metros de tela", "2 bacterias por ml".',
        nextNodeId: 'leaf-poisson',
      },
      {
        id: 'opt-hg',
        label: 'Población finita N conocida, extraigo n SIN reposición',
        hint: 'Ej: "de un lote de 20 piezas donde 5 fallan, saco 4 sin devolver" o urna con bolillas de colores.',
        nextNodeId: 'q-hg-groups',
      },
      {
        id: 'opt-binom',
        label: 'n ensayos independientes con probabilidad p constante',
        hint: 'Ej: "el 20% falla; si reviso 10 independientes (o con reposición), ¿cuántos fallan?".',
        nextNodeId: 'leaf-binomial',
      },
      {
        id: 'opt-cond-disc',
        label: 'Conteo discreto pero con condición previa "sabiendo que..." P(A | B)',
        hint: 'Ej: "en 8 ensayos Binomial, sabiendo que falló al menos 1, ¿prob. de que fallen al menos 3?".',
        nextNodeId: 'leaf-comb-cond-discrete',
      },
    ],
  },

  'q-hg-groups': {
    kind: 'question',
    id: 'q-hg-groups',
    stepTag: 'Paso 4 · Cantidad de categorías',
    prompt: '¿Cuántos tipos o categorías distintas distingue la pregunta?',
    helperText:
      'Si solo separás "éxito vs no éxito" es la clásica; si pedís cantidades exactas de 3 tipos distintos, va la generalizada.',
    options: [
      {
        id: 'opt-hg-2',
        label: '2 grupos: éxitos (M) y resto (N − M)',
        hint: 'Ej: "sacar 2 defectuosas y el resto buenas", "al menos 1 as de un mazo".',
        nextNodeId: 'leaf-hg-classic',
      },
      {
        id: 'opt-hg-3',
        label: '3 grupos distintos con extracciones exactas (r₁, r₂, r₃)',
        hint: 'Ej: "de 5 rojas, 4 azules y 6 verdes, saco 4 y quiero 2 rojas, 1 azul y 1 verde".',
        nextNodeId: 'leaf-hg-multi',
      },
    ],
  },

  'leaf-poisson': {
    kind: 'leaf',
    id: 'leaf-poisson',
    title: 'Distribución de Poisson',
    subtitle: 'Conteo de eventos en un continuo con ajuste obligatorio λ = v · d',
    accent: 'amber',
    formulaTex: String.raw`X \sim \text{Poisson}(\lambda), \quad \lambda = v \cdot d, \quad P(X = k) = \frac{e^{-\lambda}\,\lambda^k}{k!}`,
    textClues: [
      'Te dan un promedio por unidad de tiempo, superficie, longitud o volumen (tasa v).',
      'El soporte es infinito numerable: k = 0, 1, 2, 3, ... (no hay un máximo n).',
      'Si cambia la ventana de observación (ej. de "por hora" a "en 20 minutos"), ajustás λ por regla de tres.',
    ],
    examExample: {
      title: 'Final UB · Call center en ventana de 20 min',
      statement:
        'Llegan en promedio 6 llamadas por hora. ¿Cuál es la probabilidad de recibir al menos 1 llamada en 20 minutos?',
      mapping:
        'v = 6 llamadas / 60 min → en d = 20 min, λ = 6·(20/60) = 2. P(X ≥ 1) = 1 − P(X = 0) = 1 − e⁻² = 0.8647.',
    },
    trapWarning:
      'Error clásico #1: usar λ = 6 cuando la pregunta cambió a 20 minutos o 2 horas. ¡Chequeá la unidad siempre!',
    calculatorPreset: {
      distribution: 'poisson',
      label: 'Poisson (λ=2 para 20 min, P(X ≥ 1))',
      lambda: 2,
      operator: '>=',
      x: 1,
    },
    calculatorButtonLabel: 'Probar en Calculadora',
    theoryTopicId: 'disc-poisson',
  },

  'leaf-hg-classic': {
    kind: 'leaf',
    id: 'leaf-hg-classic',
    title: 'Hipergeométrica Clásica (2 categorías)',
    subtitle: 'Muestreo sin reposición desde población finita N con M éxitos',
    accent: 'sky',
    formulaTex: String.raw`X \sim HG(N, M, n), \quad P(X = k) = \frac{\binom{M}{k}\binom{N-M}{n-k}}{\binom{N}{n}}`,
    textClues: [
      'Población chica N conocida y extracciones n SIN reposición (cambia la probabilidad en cada extracción).',
      'Solo importa cuántos éxitos k salen de los M disponibles.',
      'Si ya sacaste elementos antes y conocés su resultado, reducí N, M y n antes de calcular.',
    ],
    examExample: {
      title: 'Final UB · Bandeja de piezas sin reposición',
      statement:
        'Una caja trae 20 piezas de las cuales 5 tienen fallas. Se eligen 4 al azar sin reposición. Probabilidad de hallar exactamente 2 falladas.',
      mapping: 'N = 20, M = 5, n = 4 → P(X = 2) = C(5,2)·C(15,2) / C(20,4) = 0.2167.',
    },
    trapWarning:
      'Si te dicen "sabiendo que la primera que salió estaba fallada, prob. en las siguientes...", achicá el espacio muestral: N′ = N−1, M′ = M−1.',
    calculatorPreset: {
      distribution: 'hypergeometric',
      label: 'Hipergeométrica Clásica (N=20, M=5, n=4, X=2)',
      N: 20,
      M: 5,
      n: 4,
      operator: '=',
      x: 2,
    },
    calculatorButtonLabel: 'Probar en Calculadora',
    theoryTopicId: 'disc-hipergeometrica',
  },

  'leaf-hg-multi': {
    kind: 'leaf',
    id: 'leaf-hg-multi',
    title: 'Hipergeométrica Generalizada (3 grupos)',
    subtitle: 'Extracción sin reposición repartida en 3 categorías N₁, N₂, N₃',
    accent: 'sky',
    formulaTex: String.raw`P(X_1=r_1, X_2=r_2, X_3=r_3) = \frac{\binom{N_1}{r_1}\binom{N_2}{r_2}\binom{N_3}{r_3}}{\binom{N}{n}}, \quad N = \sum N_i,\ n = \sum r_i`,
    textClues: [
      'Población finita dividida en 3 tipos (ej. sabores de empanadas, colores, turnos o grados de calidad).',
      'Extracción simultánea o sin reposición de n ítems en total.',
      'Piden una composición exacta (r₁, r₂, r₃) tal que r₁ + r₂ + r₃ = n.',
    ],
    examExample: {
      title: 'Final UB · Sobres de examen / sabores',
      statement:
        'En una bandeja hay 5 de carne, 4 de pollo y 6 de verdura (N=15). Si agarrás 4 al azar sin reposición, ¿probabilidad de sacar 2 de carne, 1 de pollo y 1 de verdura?',
      mapping: 'P = C(5,2)·C(4,1)·C(6,1) / C(15,4) = (10·4·6) / 1365 = 0.1758.',
    },
    trapWarning:
      'Verificá que N₁ + N₂ + N₃ = N y que r₁ + r₂ + r₃ = n; además nunca podés pedir rᵢ > Nᵢ.',
    calculatorPreset: {
      distribution: 'hypergeometric_multi',
      label: 'Hipergeométrica 3 grupos ([5,4,6], extrae [2,1,1])',
      groupsN: [5, 4, 6],
      drawsR: [2, 1, 1],
    },
    calculatorButtonLabel: 'Probar en Calculadora',
    theoryTopicId: 'disc-hipergeometrica',
  },

  'leaf-binomial': {
    kind: 'leaf',
    id: 'leaf-binomial',
    title: 'Distribución Binomial B(n, p)',
    subtitle: 'Conteo de éxitos en n ensayos independientes con probabilidad p constante',
    accent: 'emerald',
    formulaTex: String.raw`X \sim B(n, p), \quad P(X = k) = \binom{n}{k} p^k (1-p)^{n-k}, \quad E(X)=np,\ V(X)=np(1-p)`,
    textClues: [
      'n está fijo y conocido de antemano.',
      'Cada ensayo tiene dos resultados posibles (éxito / fracaso) y son independientes entre sí.',
      'p se mantiene constante (población infinita/muy grande o muestreo con reposición).',
    ],
    examExample: {
      title: 'Final UB · Lote de limoneros / tornillos',
      statement:
        'El 20% de los limoneros requiere poda especial. Si se revisan 10 limoneros independientes, hallá la probabilidad de que al menos 2 la requieran.',
      mapping: 'X ~ B(n = 10, p = 0.20), P(X ≥ 2) = 1 − [P(0) + P(1)] = 0.6242.',
    },
    trapWarning:
      'Ojo con los bordes estrictos: P(X < 5) es P(X ≤ 4), y P(X > 2) es P(X ≥ 3) = 1 − P(X ≤ 2).',
    calculatorPreset: {
      distribution: 'binomial',
      label: 'Binomial (n=10, p=0.20, P(X ≥ 2))',
      n: 10,
      p: 0.2,
      operator: '>=',
      x: 2,
    },
    calculatorButtonLabel: 'Probar en Calculadora',
    theoryTopicId: 'disc-binomial',
  },

  'leaf-comb-cond-discrete': {
    kind: 'leaf',
    id: 'leaf-comb-cond-discrete',
    title: 'Condicional sobre Discretas P(A | B)',
    subtitle: 'Aplicar definición de condicional usando los valores enteros de la intersección',
    accent: 'rose',
    formulaTex: String.raw`P(A \mid B) = \frac{P(A \cap B)}{P(B)} \quad \text{(sin achicar } n \text{ ni cambiar de modelo)}`,
    textClues: [
      '"Sabiendo que hubo al menos 1 defecto, ¿cuál es la prob. de que haya más de 2?"',
      'Aparece "dado que", "si se sabe que", "entre los que cumplieron B..." sobre una Binomial, Poisson o Hipergeométrica.',
      'Se resuelve intersectando los conjuntos enteros de A y B sobre la MISMA distribución.',
    ],
    examExample: {
      title: 'Final UB · Sobres con errores (Binomial condicional)',
      statement:
        'En 8 sobres independientes con p = 0.25 de error, sabiendo que al menos 1 tiene error, ¿prob. de que al menos 3 tengan error?',
      mapping:
        'A = {X ≥ 3}, B = {X ≥ 1}. Como A ⊂ B, A ∩ B = {X ≥ 3}. P(A|B) = P(X ≥ 3) / P(X ≥ 1).',
    },
    trapWarning:
      'Trampa mortal UB: en Binomial, ¡NO achiques n a n−1 cuando te dicen "sabiendo que al menos 1 falló"! No sabés cuál ensayo falló, planteá P(A∩B)/P(B).',
    calculatorPreset: {
      distribution: 'binomial',
      label: 'Condicional Binomial P(X ≥ 3 | X ≥ 1)',
      n: 8,
      p: 0.25,
      operator: '>=',
      x: 3,
      conditionOperator: '>=',
      conditionX: 1,
    },
    calculatorButtonLabel: 'Probar en Calculadora',
    theoryTopicId: 'comb-condicional-discretas',
  },

  'q-discrete-combined': {
    kind: 'question',
    id: 'q-discrete-combined',
    stepTag: 'Paso 3 · Modelo Combinado de 2 etapas',
    prompt: '¿Qué modelo describe la Etapa 1 (la unidad interna)?',
    helperText:
      'Identificá cómo se calcula la probabilidad p de un solo bloque/intervalo/caja, que luego se repite n veces independientes en Etapa 2.',
    options: [
      {
        id: 'opt-pois-bin',
        label: 'Etapa 1 es Poisson (tasa por intervalo/unidad) → Etapa 2 es Binomial',
        hint: 'Ej: "En 1 hora llegan λ=1.5 reclamos (Poisson). En 7 días independientes, ¿en cuántos hubo al menos 2 reclamos?".',
        nextNodeId: 'leaf-comb-poisson-binomial',
      },
      {
        id: 'opt-bin-bin',
        label: 'Etapa 1 es Binomial (ítems dentro de una caja) → Etapa 2 es Binomial (cajas)',
        hint: 'Ej: "Un paquete trae 6 figuritas (Binomial) y se aprueba si salen ≥2 repetidas. Si compro 5 paquetes, ¿en cuántos pasa?".',
        nextNodeId: 'leaf-comb-binomial-binomial',
      },
    ],
  },

  'leaf-comb-poisson-binomial': {
    kind: 'leaf',
    id: 'leaf-comb-poisson-binomial',
    title: 'Modelo Combinado: Poisson → Binomial',
    subtitle: 'Etapa 1 calcula p en 1 ventana Poisson; Etapa 2 cuenta cuántas de n ventanas cumplen',
    accent: 'emerald',
    formulaTex: String.raw`\text{Etapa 1: } p = P(X_{\text{Pois}(\lambda)} \in A) \quad\longrightarrow\quad \text{Etapa 2: } Y \sim B(n, p)`,
    textClues: [
      'Etapa 1 tiene una tasa promedio λ por día, minuto, metro o servidor.',
      'Etapa 2 fija una cantidad finita n de días/minutos/servidores independientes y cuenta en cuántos ocurrió la condición.',
      '¡Atención al cambio de unidad! En Etapa 1 contás "eventos", en Etapa 2 contás "días/servidores que cumplieron".',
    ],
    examExample: {
      title: 'Final UB · Servidores con caídas diarias',
      statement:
        'Un servidor sufre en promedio 1.5 microcortes por día (Poisson). Un día es "crítico" si tiene 2 o más microcortes. En una semana de 7 días independientes, ¿prob. de tener exactamente 3 días críticos?',
      mapping:
        'Etapa 1: X ~ Pois(1.5), p = P(X ≥ 2) = 0.4422. Etapa 2: Y ~ B(n = 7, p = 0.4422), P(Y = 3).',
    },
    trapWarning:
      'No sumes λ para los 7 días si la pregunta cuenta "cuántos DÍAS fueron críticos" (eso es Binomial). Solo escalás λ si preguntaran "total de microcortes en 7 días".',
    calculatorPreset: {
      distribution: 'poisson',
      label: 'Etapa 1 Poisson (λ=1.5, P(X ≥ 2)) → Encadenar a Binomial',
      lambda: 1.5,
      operator: '>=',
      x: 2,
    },
    calculatorButtonLabel: 'Probar en Calculadora',
    theoryTopicId: 'comb-poisson-binomial',
  },

  'leaf-comb-binomial-binomial': {
    kind: 'leaf',
    id: 'leaf-comb-binomial-binomial',
    title: 'Modelo Combinado: Binomial → Binomial',
    subtitle: 'Etapa 1 evalúa 1 paquete/lote de n₁ ítems; Etapa 2 evalúa m paquetes independientes',
    accent: 'emerald',
    formulaTex: String.raw`\text{Etapa 1: } p' = P(X_{B(n_1, p)} \in A) \quad\longrightarrow\quad \text{Etapa 2: } Y \sim B(m, p')`,
    textClues: [
      'Hay dos niveles de agrupamiento: ítems dentro de un paquete/caja/bandeja, y luego varios paquetes/cajas.',
      'Etapa 1: X = ítems defectuosos en 1 caja de n₁ unidades → calculás p′ = P(la caja sea rechazada/aceptada).',
      'Etapa 2: Y = cantidad de cajas rechazadas/aceptadas entre m cajas independientes.',
    ],
    examExample: {
      title: 'Final UB · Cajas de pan dulce / figuritas',
      statement:
        'El 15% de los pan dulces sale con fruta insuficiente. En una caja de 6, la caja se devuelve si tiene 2 o más fallados. Si un comercio recibe 8 cajas, ¿prob. de devolver al menos 1?',
      mapping:
        'Etapa 1: X ~ B(6, 0.15), p′ = P(X ≥ 2) = 0.2235. Etapa 2: Y ~ B(8, 0.2235), P(Y ≥ 1).',
    },
    trapWarning:
      'No multipliques 6 × 8 = 48 para armar una sola Binomial: la condición de rechazo ("≥ 2 por caja") depende de cómo se agrupan dentro de cada caja.',
    calculatorPreset: {
      distribution: 'binomial',
      label: 'Etapa 1 Binomial (n=6, p=0.15, X ≥ 2) → Encadenar a Binomial',
      n: 6,
      p: 0.15,
      operator: '>=',
      x: 2,
    },
    calculatorButtonLabel: 'Probar en Calculadora',
    theoryTopicId: 'comb-binomial-binomial',
  },

  // --- RAMA 4: BAYES / CONTINGENCIA ---
  'q-bayes-type': {
    kind: 'question',
    id: 'q-bayes-type',
    stepTag: 'Paso 2 · Estructura de la información',
    prompt: '¿Cómo te presentan los datos de causas y efectos?',
    helperText:
      'Distinguí entre árbol de causas excluyentes (Bayes) y tabla de frecuencias cruzadas (Contingencia 2×2).',
    options: [
      {
        id: 'opt-bayes-tree',
        label: 'Tengo causas Cᵢ con priores P(Cᵢ) y condicionales P(E | Cᵢ)',
        hint: 'Te piden la probabilidad total del efecto P(E) o la probabilidad inversa P(Cᵢ | E) dado que ocurrió el efecto.',
        nextNodeId: 'leaf-bayes',
      },
      {
        id: 'opt-contingency',
        label: 'Tengo una tabla de contingencia 2×2 o chequeo independencia A y B',
        hint: 'Te dan frecuencias cruzadas (ej. Turno vs Defecto, Vacunados vs Infectados) y piden P(A|B), P(B|A) o si son independientes.',
        nextNodeId: 'leaf-contingency',
      },
    ],
  },

  'leaf-bayes': {
    kind: 'leaf',
    id: 'leaf-bayes',
    title: 'Probabilidad Total y Teorema de Bayes',
    subtitle: 'Invertir la condicionalidad: ir desde el efecto observado hacia su causa',
    accent: 'rose',
    formulaTex: String.raw`P(E) = \sum_{i=1}^k P(C_i) P(E \mid C_i), \qquad P(C_j \mid E) = \frac{P(C_j)\,P(E \mid C_j)}{P(E)}`,
    textClues: [
      'Existen causas excluyentes y exhaustivas C₁, C₂, ... cuya suma de probabilidades da 1.',
      'Te dan el sentido directo P(efecto | causa) (ej. "el 4% de lo que fabrica B tiene falla").',
      'La pregunta invierte la flecha: "Se toma una pieza y resulta fallada, ¿cuál es la prob. de que sea de B?".',
    ],
    examExample: {
      title: 'Final UB · Proveedores y piezas falladas',
      statement:
        'Las máquinas A (50%), B (30%) y C (20%) producen con tasas de falla 2%, 4% y 5%. Se elige una pieza al azar y está fallada. ¿Probabilidad de que sea de B?',
      mapping:
        'P(E) = 0.50·0.02 + 0.30·0.04 + 0.20·0.05 = 0.032. P(B | E) = 0.012 / 0.032 = 0.375.',
    },
    trapWarning:
      'Regla de oro UB: definí con letras cada causa Cᵢ y el efecto E, y dibujá el árbol completo ANTES de poner un número.',
    calculatorPreset: {
      distribution: 'bayes',
      label: 'Bayes 3 máquinas (A 50%, B 30%, C 20%)',
      causes: [
        { name: 'Máquina A', prior: 0.5, likelihood: 0.02 },
        { name: 'Máquina B', prior: 0.3, likelihood: 0.04 },
        { name: 'Máquina C', prior: 0.2, likelihood: 0.05 },
      ],
    },
    calculatorButtonLabel: 'Probar en Calculadora',
    theoryTopicId: 'fund-contingencia-bayes',
  },

  'leaf-contingency': {
    kind: 'leaf',
    id: 'leaf-contingency',
    title: 'Tablas de Contingencia, Condicional e Independencia',
    subtitle: 'Lectura de marginales/conjuntas y alerta contra P(A|B) vs P(B|A)',
    accent: 'rose',
    formulaTex: String.raw`P(A \mid B) = \frac{P(A \cap B)}{P(B)}, \qquad \text{Independencia} \iff P(A \cap B) = P(A) \cdot P(B)`,
    textClues: [
      'Te dan un cuadro de doble entrada con totales marginales o probabilidades conjuntas.',
      'Te piden comparar P(A | B) vs P(B | A) (ej. "el 70% de los internados estaba vacunado" ≠ "el 70% de los vacunados se internó").',
      'Te piden demostrar analíticamente si dos sucesos A y B son independientes o no.',
    ],
    examExample: {
      title: 'Final UB · Turno vs Defectos en tabla 2×2',
      statement:
        'Sobre 200 piezas (60 con defecto, 30 del turno noche, 18 defectuosas de noche), calculá P(Defecto | Noche) vs P(Noche | Defecto) y verificá independencia.',
      mapping:
        'P(D|N) = 18/30 = 0.60, mientras P(N|D) = 18/60 = 0.30. Como P(D|N) = 0.60 ≠ P(D) = 0.30, son dependientes.',
    },
    trapWarning:
      'Nunca confundas "mutuamente excluyentes" (P(A∩B) = 0) con "independientes" (P(A∩B) = P(A)·P(B)). ¡Si son excluyentes y tienen P > 0, son fuertemente dependientes!',
    calculatorPreset: {
      distribution: 'bayes',
      label: 'Contingencia 2×2 (revisar pestaña Contingencia)',
    },
    calculatorButtonLabel: 'Probar en Calculadora',
    theoryTopicId: 'fund-contingencia-bayes',
  },
};
