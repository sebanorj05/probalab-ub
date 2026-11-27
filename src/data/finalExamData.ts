import { Binomial, Poisson, roundTo } from '../math';
import type { CalculatorPreset } from '../types/proba';

export interface FinalExamFrequencyRow {
  interval: string;
  xi: number;
  fi: number;
  Fi: number;
  xiFi: number;
  xi2Fi: number;
}

export interface FinalExamRecognitionGuide {
  keywords: string[];
  clues: string[];
  whyNotOthers: string;
}

export interface FinalExamStepItem {
  id: string;
  partLabel: string;
  title: string;
  explanation: string;
  bullets?: string[];
  formulaTex?: string;
  resultHighlight: string;
}

export interface FinalExamNamedPreset {
  label: string;
  preset: CalculatorPreset;
}

export interface FinalExamExercise {
  id: string;
  number: 1 | 2 | 3 | 4 | 5 | 6;
  shortChipLabel: string;
  title: string;
  topicBadge: string;
  difficulty: 'Baja' | 'Media' | 'Alta';
  accent: 'sky' | 'amber' | 'emerald' | 'rose';
  statement: string;
  subQuestions: string[];
  howToRecognize: FinalExamRecognitionGuide;
  frequencyTable?: {
    caption: string;
    rows: FinalExamFrequencyRow[];
    totals: {
      n: number;
      sumXiFi: number;
      sumXi2Fi: number;
    };
  };
  stepByStep: FinalExamStepItem[];
  appInstructions: string[];
  calculatorPreset?: CalculatorPreset;
  extraCalculatorPresets?: FinalExamNamedPreset[];
  examTraps: string[];
  oralPitch: string;
}

// Muestra representativa de n = 50 enteros en [34, 319] con precisión u = 1
// que respeta exactamente las frecuencias por intervalo [6, 5, 8, 15, 8, 5, 3] del Final 01/07/2026:
const EJ1_REPRESENTATIVE_RAW_DATA: number[] = [
  // [33.5 - 74.5): f1 = 6 (incluye Xmin = 34)
  34, 42, 50, 58, 65, 72,
  // [74.5 - 115.5): f2 = 5
  80, 88, 95, 103, 112,
  // [115.5 - 156.5): f3 = 8
  118, 124, 130, 135, 138, 144, 150, 155,
  // [156.5 - 197.5): f4 = 15
  158, 161, 164, 167, 170, 173, 175, 177, 179, 182, 185, 188, 191, 194, 196,
  // [197.5 - 238.5): f5 = 8
  200, 206, 212, 218, 222, 228, 233, 237,
  // [238.5 - 279.5): f6 = 5
  243, 251, 259, 268, 276,
  // [279.5 - 320.5]: f7 = 3 (incluye Xmax = 319)
  285, 301, 319,
];

// Cálculos exactos para el Ejercicio 6 obtenidos con el motor matemático real (src/math/)
const pois5Min = Poisson(50);
const pOverflowExact = pois5Min.probOperator('>', 70).probability; // P(X >= 71) con lambda = 50
const pOverflowSheet = 0.003; // redondeo a 4 decimales típico de hoja

const bin10Exact = Binomial(10, pOverflowExact);
const probAtLeast1OverflowExact = bin10Exact.probOperator('>=', 1).probability;
const probZeroOverflowExact = bin10Exact.pmf(0);
const probExactly1OverflowExact = bin10Exact.pmf(1);

const bin10Sheet = Binomial(10, pOverflowSheet);
const probAtLeast1OverflowSheet = bin10Sheet.probOperator('>=', 1).probability;

const pois1Min = Poisson(10);
const cond6c = pois1Min.conditional({ operator: '<', x: 13 }, { operator: '>', x: 7 });

export const FINAL_EXAM_METADATA = {
  id: 'final-01-07-2026',
  dateLabel: '01/07/2026',
  institution: 'FI-UB · Cátedra Kleiner',
  title: 'Examen Final Resuelto (01/07/2026)',
  subtitle:
    'Los 6 ejercicios reales del final explicados paso a paso: cómo reconocer cada modelo en el enunciado, planteo riguroso en hoja, verificación en la Calculadora y defensa oral.',
};

export const FINAL_EXAM_EXERCISES: FinalExamExercise[] = [
  // =========================================================================
  // EJERCICIO 1 — ESTADÍSTICA DESCRIPTIVA
  // =========================================================================
  {
    id: 'final-0107-ej1',
    number: 1,
    shortChipLabel: 'Ej. 1 Descriptiva',
    title: 'Colección de figuritas en 50 chicos (Sturges, P80, Box-Plot y Sesgo)',
    topicBadge: 'Estadística Descriptiva',
    difficulty: 'Media',
    accent: 'sky',
    statement:
      'Se relevó la cantidad de figuritas coleccionadas por una muestra de n = 50 chicos, registrándose datos enteros (precisión u = 1) entre un mínimo X_mín = 34 y un máximo X_máx = 319 figuritas.',
    subQuestions: [
      'a) Construir la tabla de distribución de frecuencias agrupada en intervalos mediante la Regla de Sturges.',
      'b) Calcular e interpretar media aritmética, mediana, moda y desvío estándar.',
      'c) Hallar el menor valor de figuritas que supera el 20% de los chicos que más figuritas tienen.',
      'd) Analizar la existencia de valores atípicos (criterio de Box-Plot / vallas de Tukey) y determinar el sesgo de la distribución.',
    ],
    howToRecognize: {
      keywords: [
        'muestra de n = 50 datos crudos',
        'agrupar por Sturges',
        'media, mediana, moda y desvío',
        'menor valor del 20% más alto',
        'valores atípicos / Box-Plot / sesgo',
      ],
      clues: [
        'No habla de probabilidades ni de azar futuro: entrega mediciones ya observadas de una muestra de tamaño n = 50.',
        'Como los conteos son números enteros (figuritas), la unidad mínima de medida (precisión) es u = 1, por lo que los límites reales llevan medio punto (±0,5).',
        'La frase “el menor valor del 20% más alto” pide el corte que deja al 20% arriba y al 80% debajo: es el percentil P80.',
      ],
      whyNotOthers:
        'Se descarta cualquier modelo probabilístico (Binomial, Poisson o Normal) porque no se modelan ensayos aleatorios ni probabilidades teóricas, sino el resumen estadístico empírico de un lote de datos observados.',
    },
    frequencyTable: {
      caption: 'Tabla agrupada por Sturges (k = 7 intervalos, amplitud Ci = 41, límites reales ±0,5)',
      rows: [
        { interval: '[33,5 - 74,5)', xi: 54, fi: 6, Fi: 6, xiFi: 324, xi2Fi: 17496 },
        { interval: '[74,5 - 115,5)', xi: 95, fi: 5, Fi: 11, xiFi: 475, xi2Fi: 45125 },
        { interval: '[115,5 - 156,5)', xi: 136, fi: 8, Fi: 19, xiFi: 1088, xi2Fi: 147968 },
        { interval: '[156,5 - 197,5)', xi: 177, fi: 15, Fi: 34, xiFi: 2655, xi2Fi: 469935 },
        { interval: '[197,5 - 238,5)', xi: 218, fi: 8, Fi: 42, xiFi: 1744, xi2Fi: 380192 },
        { interval: '[238,5 - 279,5)', xi: 259, fi: 5, Fi: 47, xiFi: 1295, xi2Fi: 335405 },
        { interval: '[279,5 - 320,5]', xi: 300, fi: 3, Fi: 50, xiFi: 900, xi2Fi: 270000 },
      ],
      totals: {
        n: 50,
        sumXiFi: 8481,
        sumXi2Fi: 1666121,
      },
    },
    stepByStep: [
      {
        id: 'ej1-a',
        partLabel: 'Inciso a)',
        title: 'Armado de intervalos con Sturges y límites reales',
        explanation:
          'Con datos enteros (u = 1), sumamos u al recorrido para cubrir ambos extremos reales. Redondeamos k al entero más próximo (regla estricta de cátedra) y llevamos la amplitud Ci hacia arriba al múltiplo de u = 1.',
        bullets: [
          'Rango ampliado: R = X_máx − X_mín + u = 319 − 34 + 1 = 286.',
          'Cantidad de clases (Sturges): k = 1 + 3,322 · log10(50) ≈ 6,644 → k = 7 intervalos.',
          'Amplitud de clase: Ci = 286 / 7 ≈ 40,86 → redondeamos hacia arriba a Ci = 41.',
          'Nuevo rango cubierto: 7 · 41 = 287 (sobra 1 unidad respecto a 286), arrancando en Li_real = 34 − 0,5 = 33,5 hasta 320,5.',
        ],
        formulaTex: String.raw`R = 319 - 34 + 1 = 286, \quad k = 1 + 3{,}322\log_{10}(50) \approx 6{,}64 \Rightarrow 7, \quad C_i = \frac{286}{7} \approx 40{,}86 \Rightarrow 41`,
        resultHighlight:
          '7 intervalos de ancho Ci = 41 entre 33,5 y 320,5; Σ(xi·fi) = 8.481 y Σ(xi²·fi) = 1.666.121.',
      },
      {
        id: 'ej1-b',
        partLabel: 'Inciso b)',
        title: 'Media, Mediana, Moda y Desvío Estándar',
        explanation:
          'Trabajamos con las fórmulas de datos agrupados. Tanto la posición n/2 = 25 (Mediana) como la frecuencia máxima fi = 15 (Moda) caen en el 4° intervalo [156,5 - 197,5). Al calcular el desvío, nunca olvidar aplicar la raíz cuadrada a la varianza.',
        bullets: [
          'Media agrupada: x̄ = 8.481 / 50 = 169,62 figuritas.',
          'Mediana: posición n/2 = 25 → primera acumulada que la alcanza es F4 = 34 (4° int., F_ant = 19, f4 = 15).',
          'Moda: mayor frecuencia f4 = 15 en [156,5 - 197,5); diferencias d1 = 15 − 8 = 7 y d2 = 15 − 8 = 7.',
          'Varianza muestral (dividiendo por n − 1 = 49): S² = [1.666.121 − (8.481² / 50)] / 49 = 227.573,78 / 49 ≈ 4.644,36 → S = √4.644,36 ≈ 68,15 figuritas. (Nota: si se toma poblacional dividiendo por n = 50, σ = √4.551,48 ≈ 67,46).',
        ],
        formulaTex: String.raw`\bar{x} = \frac{8481}{50} = 169{,}62 \;\Big|\; Me = 156{,}5 + 41\cdot\frac{25 - 19}{15} = 172{,}9 \;\Big|\; Mo = 156{,}5 + 41\cdot\frac{7}{7 + 7} = 177 \;\Big|\; S = \sqrt{4644{,}36} = 68{,}15`,
        resultHighlight:
          'x̄ = 169,62 · Me = 172,9 · Mo = 177 · S = 68,15 (poblacional σ = 67,46). CV = 40,18% > 20% (heterogénea).',
      },
      {
        id: 'ej1-c',
        partLabel: 'Inciso c)',
        title: 'Percentil con redacción tramposa (“menor valor del 20% más alto”)',
        explanation:
          'Dibujá la barra del 0% al 100%: el 20% superior ocupa del 80% al 100%. Su frontera inferior (el menor valor dentro de ese grupo top) deja al 80% restante por debajo, es decir, equivale exactamente a P80.',
        bullets: [
          'Posición buscada: (80 / 100) · 50 = 40.',
          'Buscamos en Fi: F4 = 34 no llega; F5 = 42 sí contiene la posición 40 → 5° intervalo [197,5 - 238,5), con F_ant = 34 y f5 = 8.',
        ],
        formulaTex: String.raw`P_{80} = 197{,}5 + 41\cdot\frac{40 - 34}{8} = 197{,}5 + 30{,}75 = 228{,}25\text{ figuritas}`,
        resultHighlight: 'P80 = 228,25 figuritas.',
      },
      {
        id: 'ej1-d',
        partLabel: 'Inciso d)',
        title: 'Detección de atípicos (Box-Plot) y análisis de sesgo',
        explanation:
          'Calculamos Q1 (pos. 12,5 → 3° intervalo) y Q3 (pos. 37,5 → 5° intervalo), hallamos el rango intercuartílico RIC = Q3 − Q1 y armamos las vallas de Tukey. Luego comparamos el orden entre media, mediana y moda.',
        bullets: [
          'Q1 (pos. 12,5 en 3° int.): Q1 = 115,5 + 41 · (12,5 − 11) / 8 = 123,19.',
          'Q3 (pos. 37,5 en 5° int.): Q3 = 197,5 + 41 · (37,5 − 34) / 8 = 215,44.',
          'RIC = 215,44 − 123,19 = 92,25.',
          'Vallas: LI = 123,19 − 1,5 · 92,25 = −15,19 y LS = 215,44 + 1,5 · 92,25 = 353,82.',
          'Como X_mín = 34 ≥ −15,19 y X_máx = 319 ≤ 353,82, ningún dato sale de las vallas → NO hay datos atípicos.',
          'Relación central: x̄ (169,62) < Me (172,9) < Mo (177) → la media es arrastrada levemente hacia los valores bajos.',
        ],
        formulaTex: String.raw`[LI;\; LS] = [-15{,}19;\; 353{,}82] \;\Rightarrow\; \text{Sin atípicos} \quad \Big| \quad \bar{x}\,(169{,}62) < Me\,(172{,}9) < Mo\,(177)`,
        resultHighlight:
          'No hay valores atípicos; presenta ligero sesgo negativo (asimetría a izquierda).',
      },
    ],
    appInstructions: [
      'Abrí Calculadora Proba → pestaña «Descriptiva & Box-Plot».',
      'Configurá precisión u = 1 y Percentil k = 80 (nunca pongas 20 para el “20% más alto”).',
      'Tocá «Abrir en Calculadora Proba» abajo para cargar los 50 datos representativos y verificar instantáneamente la tabla de 7 intervalos, medidas, vallas [-15,19 ; 353,82] y el Box-Plot.',
    ],
    calculatorPreset: {
      distribution: 'descriptive',
      label: 'Final 01/07 Ej. 1 — Figuritas (n = 50, u = 1, P80)',
      rawData: EJ1_REPRESENTATIVE_RAW_DATA,
      precisionU: 1,
      percentileK: 80,
    },
    examTraps: [
      'Calcular P20 en vez de P80 cuando piden “el menor valor del 20% más alto”: dibujá siempre el segmento del 0% al 100% antes de interpolar.',
      'Truncar k = 6,64 a 6 intervalos: en Cátedra Kleiner Sturges SIEMPRE se redondea al entero más próximo (7).',
      'Olvidarse de sacar la raíz cuadrada a la varianza y entregar S² = 4644,36 en lugar de S = 68,15 figuritas.',
    ],
    oralPitch:
      'Como tengo 50 conteos enteros sin agrupar con precisión u = 1, aplico Sturges redondeando k = 6,64 a 7 intervalos de amplitud 41 con bordes reales en medios puntos. El menor valor del 20% superior corresponde a P80 = 228,25 porque acumula 80% a izquierda, las vallas de Tukey dan [-15,19; 353,82] descartando outliers, y al cumplirse media < mediana < moda concluyo asimetría leve a izquierda.',
  },

  // =========================================================================
  // EJERCICIO 2 — BINOMIAL SIMPLE Y DOBLE (2 ETAPAS)
  // =========================================================================
  {
    id: 'final-0107-ej2',
    number: 2,
    shortChipLabel: 'Ej. 2 Binomial 2 Etapas',
    title: 'Sobres de 5 figuritas y lote de 10 sobres (Binomial simple y encadenada)',
    topicBadge: 'Binomial Simple y Doble',
    difficulty: 'Media',
    accent: 'emerald',
    statement:
      'Las figuritas provienen de una producción masiva donde el 50% son europeas, el 30% latinoamericanas y el 20% del resto del mundo. Se venden en sobres cerrados de 5 figuritas elegidas al azar.',
    subQuestions: [
      'a) Al abrir un sobre al azar, ¿cuál es la probabilidad de que contenga exactamente 2 figuritas europeas?',
      'b) Si se compran 10 sobres independientes, ¿cuál es la probabilidad de que exactamente 6 de esos sobres traigan al menos 3 figuritas europeas?',
    ],
    howToRecognize: {
      keywords: [
        'sobres de 5 figuritas',
        'porcentajes constantes (50%, 30%, 20%)',
        'exactamente 2 europeas',
        'de 10 sobres, exactamente 6 tengan al menos 3...',
      ],
      clues: [
        'Los porcentajes poblacionales son fijos (producción grande ⇒ independencia y p = 0,50 constante por figurita) y el tamaño del sobre n = 5 está fijo.',
        'Los porcentajes 30% y 20% funcionan como distractores: como solo preguntan por “europea vs no europea”, la partición se colapsa en éxito (p = 0,50) y fracaso (q = 0,50).',
        'En el inciso b) cambia el objeto contado: primero contás figuritas dentro de 1 sobre (X) y luego contás sobres dentro de 10 sobres (Y) ⇒ modelo combinado de dos Binomiales encadenadas.',
      ],
      whyNotOthers:
        'No es Hipergeométrica porque no hay un mazo chico sin reposición (se toma de toda la tirada con porcentajes constantes), y no es Multinomial porque todos los eventos preguntan únicamente por europeas sí/no.',
    },
    stepByStep: [
      {
        id: 'ej2-a',
        partLabel: 'Inciso a)',
        title: 'Binomial simple dentro de 1 sobre (X)',
        explanation:
          'Definimos X = “cantidad de figuritas europeas en 1 sobre de 5”. Agrupamos el 30% y 20% restantes en “no europea” (1 − p = 0,50) y evaluamos P(X = 2).',
        bullets: [
          'Modelo: X ~ Bin(n = 5; p = 0,50).',
          'Número combinatorio: C(5, 2) = 10.',
        ],
        formulaTex: String.raw`X \sim \text{Bin}(5;\; 0{,}50) \;\Rightarrow\; P(X = 2) = \binom{5}{2}(0{,}50)^2(0{,}50)^3 = 10 \cdot 0{,}03125 = 0{,}3125`,
        resultHighlight: 'P(X = 2) = 0,3125 (31,25%).',
      },
      {
        id: 'ej2-b1',
        partLabel: 'Inciso b · Etapa 1)',
        title: 'Probabilidad de que 1 sobre cumpla la condición (X ≥ 3)',
        explanation:
          'Antes de mirar los 10 sobres, necesitamos saber cuál es la probabilidad de éxito de UN sobre individual: que traiga “al menos 3 europeas” (X ≥ 3, incluye 3, 4 y 5).',
        bullets: [
          'En X ~ Bin(5; 0,50): P(X = 3) = 0,3125, P(X = 4) = 0,15625 y P(X = 5) = 0,03125.',
          'Por simetría de Bin(5; 0,5), P(X ≥ 3) = 0,3125 + 0,15625 + 0,03125 = 0,50 exacto.',
        ],
        formulaTex: String.raw`p_{\text{sobre}} = P(X \ge 3) = \sum_{k=3}^{5} \binom{5}{k}(0{,}5)^5 = 0{,}50`,
        resultHighlight: 'Nuevo parámetro para Etapa 2: p* = 0,50.',
      },
      {
        id: 'ej2-b2',
        partLabel: 'Inciso b · Etapa 2)',
        title: 'Segunda Binomial sobre el lote de 10 sobres (Y)',
        explanation:
          'Definimos una NUEVA letra Y = “cantidad de sobres (de los 10 comprados) que traen al menos 3 figuritas europeas”. Usamos el resultado de la Etapa 1 como probabilidad p de cada sobre.',
        bullets: [
          'Modelo de Etapa 2: Y ~ Bin(n = 10; p = 0,50).',
          'Evaluamos exactamente 6 sobres exitosos: C(10, 6) = 210.',
        ],
        formulaTex: String.raw`Y \sim \text{Bin}(10;\; 0{,}50) \;\Rightarrow\; P(Y = 6) = \binom{10}{6}(0{,}50)^6(0{,}50)^4 = \frac{210}{1024} \approx 0{,}2051`,
        resultHighlight: 'P(Y = 6) = 0,2051 (20,51%).',
      },
    ],
    appInstructions: [
      'Para a): en Calculadora Proba → «Binomial», cargá n = 5, p = 0.5, operador «X = x» con x = 2 → da 0,3125.',
      'Para b): primero poné n = 5, p = 0.5 y operador «X ≥ x» con x = 3 (da 0,50). Tocá el botón «Usar P como p en Binomial (Etapa 2)» de la app, cambiá n = 10 y pedí «X = 6» → da 0,2051.',
    ],
    calculatorPreset: {
      distribution: 'binomial',
      label: 'Final 01/07 Ej. 2a — 1 sobre: Bin(5, 0.5) con X = 2',
      n: 5,
      p: 0.5,
      operator: '=',
      x: 2,
    },
    extraCalculatorPresets: [
      {
        label: 'Ej. 2b Etapa 1: Bin(5, 0.5) con X ≥ 3',
        preset: {
          distribution: 'binomial',
          label: 'Final 01/07 Ej. 2b (Etapa 1) — P(X ≥ 3) en 1 sobre',
          n: 5,
          p: 0.5,
          operator: '>=',
          x: 3,
        },
      },
      {
        label: 'Ej. 2b Etapa 2: Bin(10, 0.5) con Y = 6',
        preset: {
          distribution: 'binomial',
          label: 'Final 01/07 Ej. 2b (Etapa 2) — P(Y = 6) en 10 sobres',
          n: 10,
          p: 0.5,
          operator: '=',
          x: 6,
        },
      },
    ],
    examTraps: [
      'Marearse con el 30% y el 20% e intentar meter una fórmula de 3 grupos: como solo preguntan por europeas, todo el resto se agrupa en q = 1 − 0,50 = 0,50.',
      'Usar la misma letra X para contar figuritas y sobres: en el examen escrito hay que definir explícitamente X (en 1 sobre) e Y (en 10 sobres).',
      'En “al menos 3” poner X > 3 (que empezaría en 4) en lugar de X ≥ 3 (que incluye al 3).',
    ],
    oralPitch:
      'En un sobre individual tengo 5 ensayos independientes con probabilidad constante p = 0,50 de figurita europea, ignorando el desglose del resto porque es dicotómico. Cuando paso a los 10 sobres cambia la unidad experimental: defino primero X en un sobre para hallar P(X ≥ 3) = 0,50, y encadeno ese resultado como probabilidad de éxito p en una segunda variable Y ~ Bin(10; 0,50) evaluada en Y = 6.',
  },

  // =========================================================================
  // EJERCICIO 3 — HIPERGEOMÉTRICA (MULTIVARIADA + REDUCCIÓN DE ESPACIO)
  // =========================================================================
  {
    id: 'final-0107-ej3',
    number: 3,
    shortChipLabel: 'Ej. 3 Hipergeom.',
    title: 'Pilón de 40 figuritas sin reposición (3 orígenes y condicional con universo reducido)',
    topicBadge: 'Hipergeométrica & Reducción',
    difficulty: 'Alta',
    accent: 'amber',
    statement:
      'Sobre una mesa hay un pilón finito de N = 40 figuritas distintas: 15 Europeas (E), 16 Latinoamericanas (L) y 9 de otros orígenes (O). Se extraen n = 6 figuritas al azar y sin reposición.',
    subQuestions: [
      'Planteo general multivariado: ¿Cómo se calcula la probabilidad conjunta exacta de obtener r₁ europeas, r₂ latinoamericanas y r₃ de otros orígenes?',
      'Consigna condicional del final: Si se sabe que entre las 6 extraídas salieron exactamente 2 europeas (E = 2), ¿cuál es la probabilidad de que hayan salido menos de 3 latinoamericanas, es decir P(L < 3 | E = 2)?',
    ],
    howToRecognize: {
      keywords: [
        'pilón de N = 40 figuritas',
        '15 Europeas, 16 Latinoamericanas y 9 de otros',
        'se extraen n = 6 sin reposición',
        'sabiendo que salieron exactamente 2 europeas...',
      ],
      clues: [
        'El lote total es finito y chico (N = 40) y se sacan figuritas SIN reposición: cada extracción altera la composición disponible, rompiendo la independencia.',
        'Hay 3 subpoblaciones disjuntas que suman 15 + 16 + 9 = 40.',
        'Cuando el dato condicionante fija cuántas salieron de una categoría entera (E = 2 de las 15 europeas), esa categoría desaparece del sorteo restante y reduce el universo.',
      ],
      whyNotOthers:
        'Se descarta Binomial porque no hay reposición y N = 40 es pequeño (la fracción n/N = 6/40 = 15% > 5%, por lo que tampoco vale aproximar por Binomial).',
    },
    stepByStep: [
      {
        id: 'ej3-multi',
        partLabel: 'Planteo 3 grupos)',
        title: 'Fórmula de Hipergeométrica Multivariada (3 categorías)',
        explanation:
          'Cuando piden cantidades puntuales simultáneas de cada grupo (por ejemplo r₁ + r₂ + r₃ = 6 con N₁ = 15, N₂ = 16, N₃ = 9), contamos las formas favorables con regla del producto de combinatorios sobre el total C(40, 6).',
        bullets: [
          'Restricciones obligatorias: N₁ + N₂ + N₃ = N (15 + 16 + 9 = 40) y r₁ + r₂ + r₃ = n = 6.',
          'Úsala siempre que el suceso fije simultáneamente cuántas unidades salen de los 3 grupos sin condicionar.',
        ],
        formulaTex: String.raw`P(E = r_1 \cap L = r_2 \cap O = r_3) = \frac{\binom{N_1}{r_1}\binom{N_2}{r_2}\binom{N_3}{r_3}}{\binom{N}{n}} = \frac{\binom{15}{r_1}\binom{16}{r_2}\binom{9}{r_3}}{\binom{40}{6}}`,
        resultHighlight: 'Estructura base de conteo sin reposición en 3 grupos.',
      },
      {
        id: 'ej3-red',
        partLabel: 'Condicional · Paso 1)',
        title: 'Reducción del espacio muestral al fijar E = 2',
        explanation:
          'Sabemos que exactamente 2 de las 6 figuritas son europeas (y por lo tanto las otras 4 NO son europeas). Retiramos las 15 europeas del universo disponible y descontamos los 2 lugares ya ocupados de la muestra.',
        bullets: [
          'Nuevo universo reducido (no europeas): N′ = 40 − 15 = 25 figuritas (16 L + 9 O).',
          'Éxitos disponibles de interés (latinoamericanas): M = 16 (y N′ − M = 9 de otros orígenes).',
          'Extracciones restantes por definir: n′ = 6 − 2 = 4 figuritas.',
          'Nota: hacer P(L ≤ 2 ∩ E = 2) / P(E = 2) con combinatorios cancela C(15, 2) y C(40, 6), llegando exactamente a esta misma Hipergeométrica reducida H(N′ = 25, M = 16, n′ = 4).',
        ],
        formulaTex: String.raw`L \mid (E = 2) \;\sim\; \text{HG}(N' = 25,\; M = 16,\; n' = 4)`,
        resultHighlight: 'Universo reducido a N′ = 25, M = 16, n′ = 4.',
      },
      {
        id: 'ej3-calc',
        partLabel: 'Condicional · Paso 2)',
        title: 'Traducción del borde estricto (L < 3) y suma de casos',
        explanation:
          'Al ser variable discreta entera, “menos de 3” (L < 3) NO incluye al 3: equivale a L ≤ 2, sumando los casos k = 0, k = 1 y k = 2 latinoamericanas dentro de las 4 restantes.',
        bullets: [
          'Para k = 0: C(16, 0) · C(9, 4) = 1 · 126 = 126.',
          'Para k = 1: C(16, 1) · C(9, 3) = 16 · 84 = 1.344.',
          'Para k = 2: C(16, 2) · C(9, 2) = 120 · 36 = 4.320.',
          'Denominador reducido: C(25, 4) = 12.650.',
        ],
        formulaTex: String.raw`P(L \le 2 \mid E = 2) = \frac{\binom{16}{0}\binom{9}{4} + \binom{16}{1}\binom{9}{3} + \binom{16}{2}\binom{9}{2}}{\binom{25}{4}} = \frac{126 + 1344 + 4320}{12650} = \frac{5790}{12650} \approx 0{,}4577`,
        resultHighlight: 'P(L < 3 | E = 2) = 5790 / 12650 ≈ 0,4577 (45,77%).',
      },
    ],
    appInstructions: [
      'Abrí Calculadora Proba → «Hipergeométrica» (modo Clásica).',
      'Cargá directamente el universo reducido: N = 25, M = 16, n = 4.',
      'Elegí el operador estricto «X < x» con x = 3 (la app traduce automáticamente a X ≤ 2 y devuelve 0,4577). También podés cambiar al switch «Multivariada (3 grupos)» para probar casos puntuales con (15, 16, 9).',
    ],
    calculatorPreset: {
      distribution: 'hypergeometric',
      label: 'Final 01/07 Ej. 3 — Condicional reducida HG(N′=25, M=16, n′=4) con L < 3',
      N: 25,
      M: 16,
      n: 4,
      operator: '<',
      x: 3,
    },
    extraCalculatorPresets: [
      {
        label: 'Ver modo Multivariado (15, 16, 9)',
        preset: {
          distribution: 'hypergeometric_multi',
          label: 'Final 01/07 Ej. 3 — Hipergeométrica 3 categorías (15 E, 16 L, 9 O)',
          groupsN: [15, 16, 9],
          drawsR: [2, 2, 2],
        },
      },
    ],
    examTraps: [
      'Restar solo las 2 europeas que salieron (poniendo N′ = 40 − 2 = 38) en vez de restar TODAS las 15 europeas (N′ = 40 − 15 = 25): como ya sabemos que salieron exactamente 2 europeas, ninguna de las otras 13 europeas puede salir en los 4 lugares restantes.',
      'Incluir L = 3 al leer “menos de 3”: en discretas L < 3 termina en L = 2.',
      'Querer reducir el universo en una Binomial condicional: la reducción de universo de este estilo vale acá porque fijamos otra categoría disjunta en un lote finito sin reposición.',
    ],
    oralPitch:
      'Como extraigo 6 figuritas sin reposición de un lote chico de 40 dividido en tres orígenes, el modelo base es Hipergeométrico. Al condicionar a que salieron exactamente 2 europeas, las 13 europeas restantes tampoco pueden aparecer en las 4 extracciones que faltan, así que reduzco el universo a las 25 no europeas (16 latinoamericanas y 9 de otros) con muestra n′ = 4 y evalúo L ≤ 2.',
  },

  // =========================================================================
  // EJERCICIO 4 — DISTRIBUCIÓN NORMAL (DESPEJE DE SIGMA, DIRECTA, CONDICIONAL, INVERSA)
  // =========================================================================
  {
    id: 'final-0107-ej4',
    number: 4,
    shortChipLabel: 'Ej. 4 Normal + σ',
    title: 'Tiempo en abrir y ordenar 20 paquetes (Despeje de σ, condicional e inversa)',
    topicBadge: 'Distribución Normal',
    difficulty: 'Alta',
    accent: 'sky',
    statement:
      'El tiempo X (en minutos) que demora un coleccionista en abrir y ordenar 20 paquetes sigue una distribución Normal con media μ = 38 minutos. Además, se sabe que en el 5% de las ocasiones tarda más de 50 minutos, es decir P(X > 50) = 0,05.',
    subQuestions: [
      'Paso previo indispensable: Hallar el desvío estándar σ de la distribución.',
      'a) Calcular la probabilidad de que demore más de 30 minutos: P(X > 30).',
      'b) Si ya lleva más de 30 minutos ordenando, ¿cuál es la probabilidad de que termine en menos de 45 minutos: P(X < 45 | X > 30)?',
      'c) Hallar el tiempo mínimo que demora el 15% más lento de las veces.',
    ],
    howToRecognize: {
      keywords: [
        'tiempo en minutos (variable continua)',
        'sigue una distribución Normal con μ = 38',
        'P(X > 50) = 0,05 (falta σ)',
        'sabiendo que tarda más de 30... / 15% que más demora',
      ],
      clues: [
        'El enunciado declara explícitamente el modelo Normal sobre una magnitud continua (tiempo), pero oculta σ detrás de un porcentaje de cola derecha (5% supera 50 min).',
        'Siempre que falte μ o σ, el Paso 0 obligatorio antes de cualquier inciso es pasar por la Normal Estándar Z ~ N(0; 1) para despejar el parámetro.',
        'En variables continuas los signos estrictos (<, >) y amplios (≤, ≥) tienen idéntica probabilidad porque un punto aislado tiene área cero.',
      ],
      whyNotOthers:
        'Aunque menciona “20 paquetes”, la variable medida NO cuenta paquetes sino el tiempo continuo total en minutos empleado en ordenarlos, con ley Normal explícita.',
    },
    stepByStep: [
      {
        id: 'ej4-step0',
        partLabel: 'Paso 0 (Obligatorio)',
        title: 'Despeje del desvío estándar σ usando Z ~ N(0; 1)',
        explanation:
          'Como P(X > 50) = 0,05 deja un área de 0,05 a derecha (0,95 a izquierda), buscamos el cuantil estándar z₀,₉₅ = 1,6449 y despejamos σ de la fórmula de estandarización.',
        bullets: [
          'Cola derecha 0,05 ⇒ acumulada izquierda Φ(z) = 0,95 ⇒ z = 1,6449.',
          'Ecuación: 1,6449 = (50 − 38) / σ ⇒ σ = 12 / 1,6449 ≈ 7,2953 ≈ 7,30 minutos.',
          'Verificamos coherencia: σ > 0 y está expresado en minutos igual que μ.',
        ],
        formulaTex: String.raw`P(Z \ge z) = 0{,}05 \Rightarrow z = 1{,}6449 = \frac{50 - 38}{\sigma} \;\Longrightarrow\; \sigma = \frac{12}{1{,}6449} \approx 7{,}30\text{ min}`,
        resultHighlight: 'σ ≈ 7,30 minutos (queda X ~ N(38 ; 7,30)).',
      },
      {
        id: 'ej4-a',
        partLabel: 'Inciso a)',
        title: 'Probabilidad directa de cola derecha P(X > 30)',
        explanation:
          'Con μ = 38 y σ = 7,30 ya conocidos, estandarizamos x = 30. Como 30 está a la izquierda de la media 38, el área hacia la derecha debe dar mayor a 0,50 (chequeo visual en la campana).',
        bullets: [
          'Puntaje estándar: z = (30 − 38) / 7,30 ≈ −1,0959.',
          'P(X > 30) = P(Z > −1,0959) = 1 − Φ(−1,0959) = 0,8634 (y su complemento P(X < 30) = 0,1366 nos servirá en el inciso b).',
        ],
        formulaTex: String.raw`P(X > 30) = P\!\left(Z > \frac{30 - 38}{7{,}30}\right) = P(Z > -1{,}0959) \approx 0{,}8634`,
        resultHighlight: 'P(X > 30) = 0,8634 (86,34%).',
      },
      {
        id: 'ej4-b',
        partLabel: 'Inciso b)',
        title: 'Probabilidad condicional continua P(X < 45 | X > 30)',
        explanation:
          'Aplicamos definición P(A ∩ B) / P(B). La intersección de “menor a 45” y “mayor a 30” es la franja central 30 < X < 45, cuya área se obtiene restando acumuladas F(45) − F(30).',
        bullets: [
          'Acumulada en 45: z = (45 − 38) / 7,30 ≈ 0,9589 ⇒ P(X < 45) = 0,8312.',
          'Acumulada en 30: P(X < 30) = 1 − 0,8634 = 0,1366.',
          'Numerador (intersección): P(30 < X < 45) = 0,8312 − 0,1366 = 0,6946.',
          'Dividimos por el denominador P(X > 30) = 0,8634.',
        ],
        formulaTex: String.raw`P(X < 45 \mid X > 30) = \frac{P(30 < X < 45)}{P(X > 30)} = \frac{0{,}8312 - 0{,}1366}{0{,}8634} = \frac{0{,}6946}{0{,}8634} \approx 0{,}8045`,
        resultHighlight: 'P(X < 45 | X > 30) = 0,8045 (80,45%).',
      },
      {
        id: 'ej4-c',
        partLabel: 'Inciso c)',
        title: 'Normal inversa (“mínimo tiempo del 15% que más demora”)',
        explanation:
          'Los que “más demoran” están en la cola derecha de tiempos altos: buscamos el corte x₀ tal que P(X > x₀) = 0,15 (equivalente a dejar 0,85 de área a izquierda).',
        bullets: [
          'Cuantil estándar con cola derecha 0,15 (área izq. 0,85): z₀,₈₅ ≈ 1,0364 (positivo porque supera la media).',
          'Desestandarizamos: x₀ = μ + z · σ = 38 + 1,0364 · 7,30 ≈ 45,56 minutos.',
        ],
        formulaTex: String.raw`P(X > x_0) = 0{,}15 \iff \Phi(z) = 0{,}85 \Rightarrow z = 1{,}0364 \;\Longrightarrow\; x_0 = 38 + 1{,}0364 \cdot 7{,}30 \approx 45{,}56\text{ min}`,
        resultHighlight: 'x₀ = 45,56 minutos.',
      },
    ],
    appInstructions: [
      'Para hallar z = 1,6449 (Paso 0): en Calculadora Proba → «Normal» → modo «Inverso», poné μ = 0, σ = 1, Cola derecha y probabilidad 0.05 → te devuelve z = 1,6449. Hacé 12 / 1,6449 = 7,30.',
      'Para a) y b): pasá a modo «Directo» con μ = 38 y σ = 7.30 (asegurate de que el switch diga Desvío σ y NO Varianza σ²). Pedí X ≥ 30 (0,8634) y Entre 30 y 45 (0,6946).',
      'Para c): en modo «Inverso» con μ = 38, σ = 7.30, elegí «Cola derecha P(X ≥ x)» con área 0.15 → da 45,56 min.',
    ],
    calculatorPreset: {
      distribution: 'normal',
      label: 'Final 01/07 Ej. 4a — Normal(38, 7.30) Directa P(X ≥ 30)',
      normalMode: 'direct',
      mu: 38,
      sigma: 7.3,
      normalDirectMode: '>=',
      x: 30,
    },
    extraCalculatorPresets: [
      {
        label: 'Paso 0: Hallar z en N(0, 1)',
        preset: {
          distribution: 'normal',
          label: 'Final 01/07 Ej. 4 (Paso 0) — Cuantil Z cola derecha 0.05',
          normalMode: 'inverse',
          mu: 0,
          sigma: 1,
          normalInverseMode: 'right',
          targetProb: 0.05,
        },
      },
      {
        label: 'Ej. 4b: Numerador P(30 < X < 45)',
        preset: {
          distribution: 'normal',
          label: 'Final 01/07 Ej. 4b — Intersección P(30 ≤ X ≤ 45)',
          normalMode: 'direct',
          mu: 38,
          sigma: 7.3,
          normalDirectMode: 'between',
          x: 30,
          x2: 45,
        },
      },
      {
        label: 'Ej. 4c: Inversa cola derecha 15%',
        preset: {
          distribution: 'normal',
          label: 'Final 01/07 Ej. 4c — Mínimo del 15% que más demora',
          normalMode: 'inverse',
          mu: 38,
          sigma: 7.3,
          normalInverseMode: 'right',
          targetProb: 0.15,
        },
      },
    ],
    examTraps: [
      'Poner z = −1,6449 al despejar P(X > 50) = 0,05 y obtener un σ negativo: como 50 > μ (38), el valor está en la mitad derecha y su z es positivo (+1,6449).',
      'En la condicional P(X < 45 | X > 30) poner arriba P(X < 45) = 0,8312 sin restarle la cola izquierda P(X < 30) = 0,1366: la intersección exige cumplir AMBAS condiciones (30 < X < 45).',
      'En el inciso c) buscar cola izquierda 0,15 (que daría ~30,43 min, los más rápidos) en vez de cola derecha 0,15 (los que más tardan, 45,56 min).',
    ],
    oralPitch:
      'Como conozco μ = 38 y un área de cola derecha P(X > 50) = 0,05, primero paso por la Normal Estándar donde el cuantil que deja 5% arriba es z = 1,6449, despejando σ = 12 / 1,6449 = 7,30 minutos. Con el modelo completo resuelvo la directa estandarizando, planteo la condicional como el cociente entre la franja intersección (30 a 45) y P(X > 30), y hallo el corte del 15% más lento invirtiendo la cola derecha.',
  },

  // =========================================================================
  // EJERCICIO 5 — TEOREMA DE BAYES
  // =========================================================================
  {
    id: 'final-0107-ej5',
    number: 5,
    shortChipLabel: 'Ej. 5 Bayes',
    title: 'Opinión sobre el precio de las figuritas y completar el álbum',
    topicBadge: 'Probabilidad Total & Bayes',
    difficulty: 'Baja',
    accent: 'rose',
    statement:
      'Entre los chicos que coleccionan el álbum, el 50% opina que el precio de las figuritas es justo (J), el 30% piensa que es caro (C) y el resto considera que es barato (B). La probabilidad de lograr completar el álbum (A) es 0,40 entre quienes lo creen justo, 0,20 entre quienes lo creen caro y 0,60 entre quienes lo consideran barato. Si se elige un chico al azar y se sabe que completó el álbum, ¿cuál es la probabilidad de que piense que el precio es caro?',
    subQuestions: [
      '1) Definir formalmente los sucesos y verificar que las causas formen una partición completa.',
      '2) Calcular la probabilidad total de completar el álbum P(A).',
      '3) Hallar la probabilidad a posteriori P(C | A) mediante el Teorema de Bayes.',
    ],
    howToRecognize: {
      keywords: [
        '50% justo, 30% caro y el resto barato (suman 100%)',
        'probabilidad de completar dado cada opinión',
        'se sabe que completó el álbum, ¿probabilidad de que piense que es caro?',
      ],
      clues: [
        'Tenés 3 grupos mutuamente excluyentes y exhaustivos (opiniones J, C, B) cuyas probabilidades a priori suman 1 (el 20% de B sale por complemento).',
        'Para cada grupo te dan la verosimilitud hacia un mismo resultado final A (completar el álbum): P(A|J), P(A|C), P(A|B).',
        'La pregunta invierte el sentido cronológico/causal: sabiendo el efecto observado (A), pide la probabilidad de una causa puntual P(C | A).',
      ],
      whyNotOthers:
        'No hay conteo repetido de ensayos n (no es Binomial ni Hipergeométrica): se elige a 1 solo chico y se actualiza la creencia sobre a qué subgrupo pertenece tras observar el efecto A.',
    },
    stepByStep: [
      {
        id: 'ej5-1',
        partLabel: 'Paso 1)',
        title: 'Definición rigurosa de sucesos y cálculo de P(B)',
        explanation:
          'En Cátedra Kleiner es obligatorio bautizar con letras mayúsculas cada causa y el efecto antes de reemplazar números, completando la probabilidad faltante para que la partición sume 1.',
        bullets: [
          'Causas: J = “opina que es justo” (0,50); C = “opina que es caro” (0,30); B = “opina que es barato” (1 − 0,50 − 0,30 = 0,20).',
          'Efecto: A = “logra completar el álbum”.',
          'Condicionales dato: P(A | J) = 0,40 · P(A | C) = 0,20 · P(A | B) = 0,60 (notar que las condicionales NO tienen por qué sumar 1).',
        ],
        formulaTex: String.raw`P(B) = 1 - P(J) - P(C) = 1 - 0{,}50 - 0{,}30 = 0{,}20`,
        resultHighlight: 'Partición verificada: 0,50 + 0,30 + 0,20 = 1,00.',
      },
      {
        id: 'ej5-2',
        partLabel: 'Paso 2)',
        title: 'Teorema de la Probabilidad Total para P(A)',
        explanation:
          'Recorremos las tres ramas del árbol que desembocan en completar el álbum, multiplicando a priori por condicional en cada rama y sumando.',
        bullets: [
          'aporte rama Justo: 0,50 · 0,40 = 0,20.',
          'aporte rama Caro: 0,30 · 0,20 = 0,06.',
          'aporte rama Barato: 0,20 · 0,60 = 0,12.',
        ],
        formulaTex: String.raw`P(A) = P(J)P(A\mid J) + P(C)P(A\mid C) + P(B)P(A\mid B) = 0{,}20 + 0{,}06 + 0{,}12 = 0{,}38`,
        resultHighlight: 'P(A) = 0,38 (el 38% del total logra completar el álbum).',
      },
      {
        id: 'ej5-3',
        partLabel: 'Paso 3)',
        title: 'Teorema de Bayes para P(C | A)',
        explanation:
          'Colocamos en el numerador únicamente el aporte de la rama pedida (“Caro y completó”, 0,06) dividido por la probabilidad total P(A) = 0,38.',
        bullets: [
          'Observá cómo baja respecto a la creencia inicial: antes de saber que completó el álbum era P(C) = 30%, pero como los que lo ven caro rara vez lo completan (0,20), al saber que sí lo completó cae a 15,79%.',
        ],
        formulaTex: String.raw`P(C \mid A) = \frac{P(C)\cdot P(A \mid C)}{P(A)} = \frac{0{,}30 \cdot 0{,}20}{0{,}38} = \frac{0{,}06}{0{,}38} = \frac{3}{19} \approx 0{,}1579`,
        resultHighlight: 'P(C | A) = 0,1579 (15,79%).',
      },
    ],
    appInstructions: [
      'Abrí Calculadora Proba → «Bayes / Contingencia» (submodo Árbol de Bayes).',
      'Cargá las 3 causas: Justo (P(Cᵢ) = 0.50, P(E|Cᵢ) = 0.40), Caro (0.30 y 0.20), Barato (0.20 y 0.60).',
      'La tabla de ramas muestra inmediatamente P(E) = 0,38 y en la fila «Caro» la probabilidad a posteriori P(Cᵢ | E) = 0,1579 (15,79%).',
    ],
    calculatorPreset: {
      distribution: 'bayes',
      label: 'Final 01/07 Ej. 5 — Bayes Precio Figuritas (Justo, Caro, Barato)',
      causes: [
        { name: 'Justo (J)', prior: 0.5, likelihood: 0.4 },
        { name: 'Caro (C)', prior: 0.3, likelihood: 0.2 },
        { name: 'Barato (B)', prior: 0.2, likelihood: 0.6 },
      ],
    },
    examTraps: [
      'Confundir P(C | A) con el dato directo P(A | C) = 0,20 o con la intersección P(C ∩ A) = 0,06 sin dividir por P(A).',
      'Olvidarse de agregar la tercera rama “el resto (Barato = 0,20)” en el denominador de Probabilidad Total, dejando un árbol incompleto que suma solo 0,80.',
      'Asustarse porque 0,40 + 0,20 + 0,60 = 1,20 ≠ 1: las probabilidades condicionales dadas causas distintas NUNCA tienen que sumar 1; las que suman 1 son P(J) + P(C) + P(B).',
    ],
    oralPitch:
      'Las tres opiniones (Justo 50%, Caro 30% y Barato 20% por complemento) forman una partición exhaustiva y disjunta del espacio muestral. Como conozco la probabilidad directa de completar el álbum dentro de cada grupo pero me preguntan la condicional inversa dado que ya lo completó, primero sumo las tres ramas por Probabilidad Total obteniendo P(A) = 0,38 y luego aplico Bayes dividiendo la rama de Caro (0,06) sobre 0,38.',
  },

  // =========================================================================
  // EJERCICIO 6 — PROCESOS DE POISSON (ESCALADO + 2 ETAPAS + CONDICIONAL)
  // =========================================================================
  {
    id: 'final-0107-ej6',
    number: 6,
    shortChipLabel: 'Ej. 6 Poisson',
    title: 'Call-center de consultas (Escalado de λ, combinación con Binomial y condicional)',
    topicBadge: 'Poisson + Combinados',
    difficulty: 'Alta',
    accent: 'emerald',
    statement:
      'Un call-center recibe consultas telefónicas siguiendo un proceso de Poisson a razón promedio constante de 600 llamadas por hora (equivalente a 10 llamadas por minuto). La central se desborda en un bloque de 5 minutos si ingresan más de 70 llamadas.',
    subQuestions: [
      'a) ¿Cuál es la probabilidad de que la central se desborde en un intervalo de 5 minutos: P(X > 70)?',
      'b) Si se observan 10 intervalos disjuntos de 5 minutos, explicar y plantear cómo se calcula la probabilidad de desborde en k de esos intervalos (ej. que se desborde al menos una vez).',
      'c) En un intervalo de 1 minuto, sabiendo que ingresaron más de 7 llamadas, ¿cuál es la probabilidad de que hayan ingresado menos de 13 llamadas: P(W < 13 | W > 7)?',
    ],
    howToRecognize: {
      keywords: [
        '600 llamadas por hora (tasa promedio en el tiempo)',
        'en un bloque de 5 minutos / en 1 minuto',
        '10 intervalos de 5 minutos (2 etapas)',
        'sabiendo que ingresaron más de 7, menos de 13',
      ],
      clues: [
        'Cuenta eventos discretos puntuales (llamadas) que ocurren aleatoriamente sobre un continuo (tiempo) sin cota superior teórica y con tasa media proporcional a la ventana temporal (λ = v · d).',
        'Cada vez que el inciso cambia la ventana temporal (de 1 hora a 5 minutos, y luego a 1 minuto), hay que reescalar λ por regla de tres y definir una nueva variable.',
        'En el inciso b) se fija una cantidad n = 10 de bloques de 5 min e interesa contar cuántos bloques sufren desborde ⇒ Poisson en Etapa 1 + Binomial en Etapa 2.',
      ],
      whyNotOthers:
        'En un intervalo continuo de tiempo no existe una cantidad fija “n de ensayos” para las llamadas individuales (se descarta Binomial para contar llamadas), mientras que para contar cuántos de los 10 bloques fijos se desbordan sí rige Binomial.',
    },
    stepByStep: [
      {
        id: 'ej6-a',
        partLabel: 'Inciso a)',
        title: 'Escalado a 5 minutos y borde estricto P(X > 70)',
        explanation:
          'Llevamos la tasa de 600 llamadas / 60 min a una ventana de 5 minutos. Como X cuenta llamadas enteras, “más de 70” (X > 70) excluye al 70 y arranca en 71.',
        bullets: [
          'Regla de tres: si en 60 min entran 600 llamadas ⇒ en 5 min es λ₅ = (600 · 5) / 60 = 50 llamadas.',
          'Modelo: X ~ Poisson(λ = 50).',
          'Traducción discreta obligatoria: P(X > 70) = P(X ≥ 71) = 1 − P(X ≤ 70).',
          `Cálculo exacto del motor: ${roundTo(pOverflowExact, 6)} ≈ 0,0030 (0,30%).`,
        ],
        formulaTex: String.raw`\lambda_{5\text{ min}} = \frac{600 \cdot 5}{60} = 50 \;\Longrightarrow\; P(X > 70) = P(X \ge 71) = 1 - \sum_{k=0}^{70} \frac{e^{-50}\,50^k}{k!} \approx 0{,}0030`,
        resultHighlight: `P(X > 70) = P(X ≥ 71) ≈ 0,0030 (${roundTo(pOverflowExact * 100, 2)}%).`,
      },
      {
        id: 'ej6-b',
        partLabel: 'Inciso b)',
        title: 'Modelo combinado en 2 etapas: 10 intervalos de 5 min (Poisson → Binomial)',
        explanation:
          'Por incrementos independientes del proceso de Poisson, los 10 bloques disjuntos de 5 min son ensayos independientes, cada uno con probabilidad constante p ≈ 0,0030 de desbordarse (calculada en el inciso a). Definimos Y = “cantidad de intervalos de 5 min (de 10) con desborde”.',
        bullets: [
          'Etapa 1 (Poisson λ = 50): define la probabilidad de éxito de 1 bloque p = P(X ≥ 71) ≈ 0,0030.',
          'Etapa 2 (Binomial): Y ~ Bin(n = 10; p = 0,0030), con P(Y = k) = C(10, k) · pᵏ · (1 − p)¹⁰⁻ᵏ.',
          `Ejemplos clave con el motor exacto: ningún desborde P(Y = 0) = ${roundTo(probZeroOverflowExact, 4)}; exactamente 1 desborde P(Y = 1) = ${roundTo(probExactly1OverflowExact, 4)}; al menos 1 desborde P(Y ≥ 1) = 1 − P(Y = 0) = ${roundTo(probAtLeast1OverflowExact, 4)} (${roundTo(probAtLeast1OverflowExact * 100, 2)}%; usando p = 0,0030 redondeado da ${roundTo(probAtLeast1OverflowSheet, 4)}).`,
        ],
        formulaTex: String.raw`Y \sim \text{Bin}(n = 10;\; p = 0{,}0030) \;\Longrightarrow\; P(Y \ge 1) = 1 - (1 - p)^{10} \approx ${roundTo(probAtLeast1OverflowExact, 4).toString().replace('.', '{,}')}`,
        resultHighlight: `Etapa 2: Y ~ Bin(10; 0,0030) · Ej. P(Y ≥ 1) = ${roundTo(probAtLeast1OverflowExact, 4)} (${roundTo(probAtLeast1OverflowExact * 100, 2)}%).`,
      },
      {
        id: 'ej6-c',
        partLabel: 'Inciso c)',
        title: 'Condicional en 1 minuto P(W < 13 | W > 7) cuidando bordes enteros',
        explanation:
          'Reescalamos a 1 minuto: λ₁ = 600 / 60 = 10 llamadas/min y definimos W ~ Poisson(λ = 10). Traducimos AMBAS desigualdades estrictas a enteros antes de intersectar.',
        bullets: [
          'Evento A: W < 13 ⇔ W ≤ 12 (el 13 queda afuera).',
          'Condición B: W > 7 ⇔ W ≥ 8 (el 7 queda afuera).',
          'Intersección A ∩ B: valores enteros desde 8 hasta 12 inclusive (8 ≤ W ≤ 12).',
          `Numerador exacto: P(8 ≤ W ≤ 12) = P(W ≤ 12) − P(W ≤ 7) = ${roundTo(cond6c.numerator, 4)}.`,
          `Denominador exacto: P(W ≥ 8) = 1 − P(W ≤ 7) = ${roundTo(cond6c.denominator, 4)}.`,
        ],
        formulaTex: String.raw`P(W < 13 \mid W > 7) = \frac{P(8 \le W \le 12)}{P(W \ge 8)} = \frac{${roundTo(cond6c.numerator, 4).toString().replace('.', '{,}')}}{${roundTo(cond6c.denominator, 4).toString().replace('.', '{,}')}} \approx ${roundTo(cond6c.value, 4).toString().replace('.', '{,}')}`,
        resultHighlight: `P(W < 13 | W > 7) = ${roundTo(cond6c.numerator, 4)} / ${roundTo(cond6c.denominator, 4)} = ${roundTo(cond6c.value, 4)} (${roundTo(cond6c.value * 100, 2)}%).`,
      },
    ],
    appInstructions: [
      'Para a): en Calculadora Proba → «Poisson», usá la calculadora integrada de regla de tres (600 en 60 → para 5 da λ = 50) y operador estricto «X > x» con x = 70 → 0,0030.',
      'Para b): desde ese resultado en Poisson tocá «Encadenar a Binomial (Etapa 2)», poné n = 10 y elegí el evento pedido (ej. X ≥ 1).',
      'Para c): en «Poisson» poné λ = 10, activá el switch «Probabilidad Condicional P(A | B)», cargá Evento A: «X < 13» y Condición B: «X > 7» → te muestra numerador, denominador y resultado exacto.',
    ],
    calculatorPreset: {
      distribution: 'poisson',
      label: 'Final 01/07 Ej. 6c — Condicional Poisson(λ=10): P(W < 13 | W > 7)',
      lambda: 10,
      operator: '<',
      x: 13,
      conditionOperator: '>',
      conditionX: 7,
    },
    extraCalculatorPresets: [
      {
        label: 'Ej. 6a: Desborde en 5 min (λ = 50, X > 70)',
        preset: {
          distribution: 'poisson',
          label: 'Final 01/07 Ej. 6a — Poisson(λ = 50) con X > 70',
          lambda: 50,
          operator: '>',
          x: 70,
        },
      },
      {
        label: 'Ej. 6b: Etapa 2 Binomial (n = 10, p = 0.003)',
        preset: {
          distribution: 'binomial',
          label: 'Final 01/07 Ej. 6b — Etapa 2: Bin(10, 0.003) con Y ≥ 1',
          n: 10,
          p: roundTo(pOverflowExact, 4),
          operator: '>=',
          x: 1,
        },
      },
    ],
    examTraps: [
      'Olvidar escalar λ y usar λ = 600 (de 1 hora) o λ = 10 (de 1 min) dentro del inciso de 5 minutos (donde corresponde λ = 50).',
      'En el inciso b) sumar un único Poisson de 50 minutos (λ = 500) en lugar de pasar a Binomial con n = 10: un Poisson de 50 min mediría el total global en 50 min, NO en cuántos bloques individuales de 5 min hubo desborde.',
      'Pifiar los bordes estrictos en P(W < 13 | W > 7) incluyendo al 7 o al 13: los únicos enteros válidos del numerador son {8, 9, 10, 11, 12}.',
    ],
    oralPitch:
      'Como cuento llamadas aleatorias en ventanas continuas de tiempo con tasa media constante, cada ventana sigue Poisson escalando λ proporcionalmente al tiempo: λ = 50 en 5 minutos y λ = 10 en 1 minuto. Cuando me piden contar cuántos de 10 bloques disjuntos de 5 minutos sufren desborde, encadeno dos etapas: la cola P(X ≥ 71) ≈ 0,0030 de Poisson pasa a ser la probabilidad p de éxito en una Binomial con n = 10.',
  },
];
