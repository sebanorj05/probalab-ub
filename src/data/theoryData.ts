import type {
  CalculatorPreset,
  TheorySourcePage,
  TheoryTpExample,
  TheoryVideoResource,
} from '../types/proba';

export type TheoryBlockId =
  | 'descriptiva'
  | 'fundamentos'
  | 'variables-aleatorias'
  | 'modelos-discretos'
  | 'modelos-continuos'
  | 'modelos-combinados';

export interface TheoryBlockMeta {
  id: TheoryBlockId;
  order: number;
  title: string;
  subtitle: string;
  accent: 'sky' | 'amber' | 'emerald' | 'rose';
}

export interface TheoryFormulaItem {
  label: string;
  tex: string;
}

export interface TheoryOralFollowUp {
  question: string;
  answer: string;
  tex?: string;
}

export interface TheoryTopic {
  id: string;
  blockId: TheoryBlockId;
  title: string;
  badge: string;
  intuition: string;
  whenToUse: string[];
  formulas: TheoryFormulaItem[];
  examChecklist: string[];
  chairAlerts: string[];
  visualAid?: 'histogram-mode-diagonals';
  calculatorPreset?: CalculatorPreset;
  keywords: string[];
  oralPitch?: string;
  oralSteps?: string[];
  oralFollowUps?: TheoryOralFollowUp[];
  sourcePages?: TheorySourcePage[];
  tpExamples?: TheoryTpExample[];
  videoResources?: TheoryVideoResource[];
}

export const THEORY_BLOCKS: TheoryBlockMeta[] = [
  {
    id: 'descriptiva',
    order: 1,
    title: '1. Estadística Descriptiva',
    subtitle: 'Sturges, gráficos, medias, CV (0–5–10–20%), momentos, asimetría y Box-Plot',
    accent: 'sky',
  },
  {
    id: 'fundamentos',
    order: 2,
    title: '2. Fundamentos de Probabilidad',
    subtitle: 'Laplace, Von Mises, 3 axiomas + 5 consecuencias, condicional y Teorema de Bayes',
    accent: 'rose',
  },
  {
    id: 'variables-aleatorias',
    order: 3,
    title: '3. Variables Aleatorias',
    subtitle: 'Discretas (moneda) vs continuas (ax²), Esperanza, Varianza, Desvío y Combinatoria',
    accent: 'amber',
  },
  {
    id: 'modelos-discretos',
    order: 4,
    title: '4. Modelos Discretos',
    subtitle: 'Uniforme, Bernoulli, Binomial, Hipergeométrica/Multivariada y Poisson (+ aprox.)',
    accent: 'emerald',
  },
  {
    id: 'modelos-continuos',
    order: 5,
    title: '5. Modelos Continuos',
    subtitle: 'Normal, puntos de inflexión μ±σ, regla empírica, cambio de escala Z e inversa',
    accent: 'amber',
  },
  {
    id: 'modelos-combinados',
    order: 6,
    title: '6. Guía de Modelos Combinados (Estrella del Final)',
    subtitle: 'Normal→Binomial, Poisson→Binomial, Binomial→Binomial, Normal→Bayes y Condicional Discreta',
    accent: 'emerald',
  },
];

export const THEORY_TOPICS: TheoryTopic[] = [
  // ================= BLOQUE 1: ESTADÍSTICA DESCRIPTIVA =================
  {
    id: 'desc-sturges-tabla',
    blockId: 'descriptiva',
    title: 'Tabla de Frecuencias, Sturges, Intervalos Reales y Gráficos',
    badge: 'Agrupamiento & Gráficos',
    intuition:
      'La estadística busca orden dentro de la variación (Descriptiva resume lo observado; Inferencial saca conclusiones poblacionales). Según si la variable es discreta (valores en saltos) o continua, organizás la tabla y armás Bastones/Escalonado o Histograma (barras pegadas, usando Densidad si los anchos son distintos) y Ojiva.',
    whenToUse: [
      'El enunciado te da n observaciones y pide armar tabla por intervalos con precisión p (p = 1 enteros; p = 0,1 un decimal).',
      'Necesitás construir o interpretar Histograma, Ojiva (acumuladas), Gráfico de bastones o Gráfico escalonado.',
    ],
    formulas: [
      {
        label: 'Sturges, Rango con precisión p, Ancho e Intervalos Reales (±0,05 si p=0,1)',
        tex: String.raw`k = \text{round}\big(1 + 3{,}322 \log_{10}(n)\big), \qquad R = x_{\max} - x_{\min} + p, \qquad c = \text{exceso}_p\!\left(\frac{R}{k}\right)`,
      },
      {
        label: 'Marca de clase y Densidad cuando los intervalos tienen distinto ancho',
        tex: String.raw`x'_i = \frac{L_{i,\text{real}} + L_{s,\text{real}}}{2}, \qquad \text{Densidad}_i = K \cdot \frac{f_i}{\text{ancho}_i}`,
      },
      {
        label: 'Las 9 columnas de la tabla UB',
        tex: String.raw`[L_i;\, L_s) \;\mid\; x'_i \;\mid\; f_i \;\mid\; F_i \;\mid\; h_i = \frac{f_i}{n} \;\mid\; H_i \;\mid\; x'_i f_i \;\mid\; (x'_i - m(x))^2 f_i \;\mid\; h_i \cdot 100\%`,
      },
    ],
    examChecklist: [
      'Identificá la precisión p (1 para enteros, 0,1 para 1 decimal) y armá intervalos ficticios y reales (±0,5p en cada extremo, ej. ±0,05 si p = 0,1).',
      'Histograma (continuas): eje X con límites reales de intervalo, eje Y con frecuencias (o Densidad = K·fᵢ/ancho si hay distinto ancho), rectángulos PEGADOS.',
      'Ojiva (acumuladas continuas): eje X con límites superiores, eje Y con Fᵢ (o Hᵢ), marcás los puntos (Lₛ; Fᵢ) y unís con segmentos (sirve para leer Me, Qₖ y Pᵣ).',
      'Discretas: Gráfico de bastones (Eje X valores, Eje Y fᵢ/hᵢ, bastón vertical en cada x) y Gráfico escalonado (Eje X valores, Eje Y Fᵢ, niveles horizontales unidos con escalones).',
    ],
    chairAlerts: [
      'NOTA DEL APUNTE VS CÁTEDRA: En el cuaderno dice "k = 1+3,322 log(n) redondear para abajo → chequear!!!!!". La regla oficial confirmada de cátedra UB es redondear al entero MÁS PRÓXIMO (ej. 5,65 → 6; 5,32 → 5) y el ancho c redondear siempre hacia arriba.',
      'Si el histograma tiene intervalos de distinto ancho, el área del rectángulo representa fᵢ (no la altura): usá Densidad = K·(fᵢ / ancho), eligiendo K cómodo (ej. el ancho más frecuente) para simplificar.',
    ],
    calculatorPreset: {
      distribution: 'descriptive',
      label: 'Tabla 9 columnas · Tiempos de atención',
      rawData: [18, 20, 21, 19, 22, 20, 21, 23, 19, 20, 22, 21, 18, 24, 20, 21, 22, 19, 20, 21],
      precisionU: 1,
      percentileK: 80,
    },
    keywords: ['sturges', 'tabla', 'precision', 'ficticios', 'reales', 'densidad', 'histograma', 'ojiva', 'bastones', 'escalonado'],
    oralPitch:
      'Para ordenar muestras grandes primero identifico si la variable es discreta (en saltos, graficable con bastones y escalonado) o continua (intervalos de clase, graficable con histograma de barras pegadas y ojiva de acumuladas). Sturges fija el número de intervalos k al entero más próximo y el ancho se redondea por exceso usando el rango ampliado R = x_max − x_min + p.',
    oralSteps: [
      'Determino la precisión p de los datos (1 si son enteros, 0,1 si tienen un decimal) y calculo R = x_max − x_min + p.',
      'Calculo k = 1 + 3,322·log10(n) redondeando al entero más cercano, y c = R/k redondeando por exceso según p.',
      'Construyo intervalos ficticios y reales (±0,5p en cada extremo) y completo las 9 columnas verificando ∑fᵢ = n.',
      'Elijo el gráfico: Histograma (barras pegadas; Densidad = K·fᵢ/ancho si cambia el ancho) + Ojiva para continuas; Bastones + Escalonado para discretas.',
    ],
    oralFollowUps: [
      {
        question: '¿Por qué cuando los intervalos del histograma tienen distinto ancho NO podés graficar directamente fᵢ como altura?',
        answer:
          'Porque en un histograma la frecuencia debe ser proporcional al ÁREA del rectángulo (base × altura), no solo a su altura. Si duplicás el ancho de un intervalo y dejás fᵢ como altura, el área se duplica engañosamente; por eso graficás Densidad = K · (fᵢ / ancho).',
        tex: String.raw`\text{Área}_i = \text{ancho}_i \times \text{Densidad}_i = K \cdot f_i`,
      },
      {
        question: '¿Cómo armás paso a paso una Ojiva y para qué sirve en el examen?',
        answer:
          'En el eje X ponés los límites superiores de cada intervalo y en el eje Y las frecuencias acumuladas Fᵢ (o relativas Hᵢ); marcás cada par (Lₛ; Fᵢ) y los unís con segmentos. Te indica cuántos datos son menores o iguales a un valor y permite estimar gráficamente Mediana, Cuartiles y Percentiles.',
      },
    ],
    sourcePages: [
      { file: 'teoria', page: 2, label: 'Pág. 2 · Precisión, intervalos reales, Histograma, Densidad y Ojiva' },
      { file: 'teoria', page: 3, label: 'Pág. 3 · Pasos de Ojiva, Bastones y Gráfico Escalonado' },
      { file: 'teoria', page: 4, label: 'Pág. 4 · Gráfico escalonado y Medias' },
    ],
    videoResources: [
      {
        title: '3 1 Analisis de variables discretas tabla de frecuencias',
        url: 'https://www.youtube.com/watch?v=aJi0YV9z-1k',
        youtubeId: 'aJi0YV9z-1k',
      },
    ],
  },
  {
    id: 'desc-tendencia-central',
    blockId: 'descriptiva',
    title: 'Medias (Aritmética, Geométrica, Armónica), Mediana, Moda y Fractiles',
    badge: 'Posición Central',
    intuition:
      'Las medidas tipo promedio compensan valores entre sí, pero la Media Aritmética es muy sensible a "datos salvajes" (en {1, 2, 3, 4, 100} la media da 22 mientras la mediana es 3). Si las variaciones se encadenan multiplicándose va la Geométrica, y si hay unidad compuesta con ponderación en el numerador (ej. km/h) va la Armónica.',
    whenToUse: [
      'Media aritmética (m(x) o x̄): datos aditivos que se suman o compensan (notas, tiempos, pesos).',
      'Media geométrica (Mg): factores multiplicativos, tasas de crecimiento, inflación o rendimientos sucesivos.',
      'Media armónica (Mh): razones con unidad compuesta y ponderación en el numerador (km/h, precio/unidad, productividad).',
      'Mediana (Me), Moda (Mo) y Fractiles (Cuartiles, Deciles, Percentiles): valores extremos, talle más vendido o posiciones porcentuales.',
    ],
    formulas: [
      {
        label: 'Medias Aritmética, Geométrica y Armónica',
        tex: String.raw`\bar{x} = \frac{\sum x'_i f_i}{n}, \qquad M_g = \left(\prod_{i=1}^k x_i^{f_i}\right)^{1/n}, \qquad M_h = \frac{n}{\sum_{i=1}^k \frac{f_i}{x_i}}`,
      },
      {
        label: 'Mediana y Fractiles en datos agrupados',
        tex: String.raw`Me = L_i + \frac{\frac{n}{2} - F_{i-1}}{f_i} \cdot c, \qquad F_p = L_i + \frac{p \cdot n - F_{i-1}}{f_i} \cdot c \quad (0 < p < 1)`,
      },
      {
        label: 'Moda analítica (intervalo de mayor fᵢ o mayor densidad)',
        tex: String.raw`Mo = L_i + \frac{\Delta_1}{\Delta_1 + \Delta_2} \cdot c, \qquad \Delta_1 = f_i - f_{i-1},\quad \Delta_2 = f_i - f_{i+1}`,
      },
    ],
    examChecklist: [
      'Diferenciá Cuartiles (4 partes: 25%, 50%, 75%), Deciles (cada 10%), Percentiles (cada 1%) y Fractiles (proporción p general).',
      'Para Me en agrupados, ubicá n/2 en la columna Fᵢ y aplicá interpolación lineal con límites reales.',
      'Verificá siempre la desigualdad en datos positivos: M_h ≤ M_g ≤ x̄.',
      'Si piden el método gráfico de la Moda, trazá las dos diagonales cruzadas dentro de la barra modal del histograma.',
    ],
    chairAlerts: [
      'Datos salvajes: en {1, 2, 3, 4, 100}, x̄ = 22 queda totalmente arrastrada por el 100; Me = 3 refleja mucho mejor el centro típico.',
      'En Media Geométrica de tasas porcentuales (ej. +10% y −5%), convertí primero a factores (1,10 y 0,95), calculá Mg y después restá 1.',
    ],
    visualAid: 'histogram-mode-diagonals',
    keywords: ['media', 'aritmetica', 'geometrica', 'armonica', 'mediana', 'moda', 'cuartiles', 'deciles', 'percentiles', 'fractiles', 'datos salvajes'],
    oralPitch:
      'Las medidas de posición indican dónde se concentra o parte la muestra. La Media Aritmética compensa valores aditivos pero sufre con datos salvajes; la Geométrica promedia factores multiplicativos (inflación, tasas); la Armónica promedia razones como km/h; la Mediana ordena y divide al 50% resistiendo extremos; y los Fractiles generalizan cuartiles, deciles y percentiles.',
    oralSteps: [
      'Identifico si la variable es aditiva (x̄), multiplicativa (Mg) o una razón con numerador fijo (Mh).',
      'Si hay valores extremos atípicos ("datos salvajes"), priorizo la Mediana sobre la Media.',
      'En tabla agrupada ubico p·n (o n/2) en Fᵢ para interpolar Fractiles/Mediana, y la mayor fᵢ (o densidad) para la Moda.',
      'Controlo Mh ≤ Mg ≤ x̄ para valores positivos.',
    ],
    oralFollowUps: [
      {
        question: '¿Por qué la fórmula analítica de la Moda coincide con el método gráfico de diagonales en el histograma?',
        answer:
          'Al unir los vértices superiores de la barra modal con los de las barras adyacentes se forman dos triángulos semejantes de alturas Δ₁ y Δ₂; por proporcionalidad de bases, el punto de cruce cae a distancia Δ₁/(Δ₁ + Δ₂)·c desde Lᵢ.',
      },
      {
        question: '¿Cómo se relacionan Cuartiles, Deciles, Percentiles y Fractiles?',
        answer:
          'Todos son casos particulares de fractiles (proporción p de datos acumulados): los cuartiles dividen en 4 partes (25%, 50%, 75%), los deciles en 10 (cada 10%) y los percentiles en 100 (cada 1%). Así, Q₁ = P₂₅, Q₂ = Me = D₅ = P₅₀ y Q₃ = P₇₅.',
      },
    ],
    sourcePages: [
      { file: 'teoria', page: 4, label: 'Pág. 4 · Tabla comparativa Medias Aritmética, Geométrica y Armónica' },
      { file: 'teoria', page: 5, label: 'Pág. 5 · Moda, Mediana, Cuartiles, Deciles, Percentiles, Fractiles y Datos Salvajes' },
    ],
    videoResources: [
      {
        title: '06 04 Media aritmética - propiedades',
        url: 'https://www.youtube.com/watch?v=yL3R064Ofrw',
        youtubeId: 'yL3R064Ofrw',
      },
      {
        title: '06 06 Media aritmética - ventajas y desventajas',
        url: 'https://www.youtube.com/watch?v=bUh2a0R-t9Q',
        youtubeId: 'bUh2a0R-t9Q',
      },
      {
        title: '06.11 Medidas de posición mediana y fractiles',
        url: 'https://www.youtube.com/watch?v=WNOJ5XfCkJw',
        youtubeId: 'WNOJ5XfCkJw',
      },
    ],
  },
  {
    id: 'desc-dispersion-boxplot',
    blockId: 'descriptiva',
    title: 'Variabilidad, CV (Escala 0–5–10–20%) y Box-Plot (6 Pasos)',
    badge: 'Dispersión & Box-Plot',
    intuition:
      'Dos grupos con media 7 (notas 6–8 vs 4–10) no son iguales. Como la suma de desvíos siempre da 0 (ej. 8–10–12 → −2+0+2=0), elevamos al cuadrado (Varianza) y sacamos raíz (Desvío). Como σ mide variabilidad absoluta (ej. Empresa A sueldos 900–1100 vs Empresa B 9000–11000 parecen distintos por σ=100 vs 1000, pero ambos tienen CV=10%), usamos CV para comparar y evaluar representatividad.',
    whenToUse: [
      'Evaluar qué tan representativa es la media usando la escala exacta del CV (0–5%, 5–10%, 10–20%, >20%).',
      'Comparar variabilidad entre poblaciones con escalas o unidades distintas (Empresa A vs Empresa B).',
      'Construir e interpretar el Box-Plot en los 6 pasos del cuaderno (cuartiles, mediana, vallas, bigotes y outliers con *).',
    ],
    formulas: [
      {
        label: 'Desvío Medio, Varianza, Desvío Estándar, SDIC y CV',
        tex: String.raw`DM = \frac{\sum |x_i - m(x)|f_i}{n}, \quad \sigma^2(x) = \sum (x_i - m(x))^2 f_{ir}, \quad SDIC = \frac{Q_3 - Q_1}{2}, \quad CV(x) = \frac{\sigma(x)}{|m(x)|}\cdot 100\%`,
      },
      {
        label: 'Escala UB de Representatividad de la Media según CV',
        tex: String.raw`0\text{–}5\%:\text{ altamente repr.} \;\mid\; 5\text{–}10\%:\text{ muy repr.} \;\mid\; 10\text{–}20\%:\text{ repr.} \;\mid\; >20\%:\text{ poco repr.}`,
      },
      {
        label: 'Vallas del Box-Plot (Ejemplo apunte: Q₁=16,4; Q₂=17,1; Q₃=18,6)',
        tex: String.raw`LI = Q_1 - 1{,}5(Q_3 - Q_1) = 16{,}4 - 3{,}3 = 13{,}1, \qquad LS = Q_3 + 1{,}5(Q_3 - Q_1) = 18{,}6 + 3{,}3 = 21{,}9`,
      },
    ],
    examChecklist: [
      'Propiedades de Varianza/Desvío: σ²(k)=0; σ²(x+k)=σ²(x); σ²(kx)=k²σ²(x); σ(kx)=|k|σ(x); σ²(x+y)=σ²(x)+σ²(y) solo si indep.',
      'Anotá la escala exacta del CV: 0%–5% altamente representativa, 5%–10% muy representativa, 10%–20% representativa, >20% poco representativa.',
      'Los 6 pasos del Box-Plot: (1) Q₁, Q₂, Q₃ y caja [Q₁; Q₃], (2) segmento en Me, (3) 1,5·(Q₃−Q₁), (4) Vallas LI y LS, (5) Bigotes hasta dato más chico y más grande DENTRO de las vallas, (6) Outliers fuera de las vallas marcados con *.',
      'Verificá el ejemplo del cuaderno: Q₁=16,4; Q₂=17,1; Q₃=18,6 → 1,5·2,2=3,3 → LI=13,1 y LS=21,9 → bigotes en 15,9 y 20,8 → dato 22,8 queda afuera como outlier *.',
    ],
    chairAlerts: [
      'ENGAÑO DE σ ABSOLUTO: Empresa A (900-1000-1100, σ=100) y Empresa B (9000-10000-11000, σ=1000) tienen distinta σ pero IDÉNTICO CV = 10% (ambas "muy representativas").',
      'TRAMPA DE PERCENTIL: "El menor valor del 20% más alto" deja 80% debajo → es P₈₀, nunca P₂₀.',
      'Los bigotes del Box-Plot frenan en el último dato real dentro de [LI; LS], NUNCA se dibujan hasta las vallas.',
    ],
    calculatorPreset: {
      distribution: 'descriptive',
      label: 'Box-Plot, CV y Vallas con Outliers',
      rawData: [10, 12, 14, 15, 16, 16, 17, 18, 18, 19, 20, 21, 22, 24, 25, 28, 30, 58, 65],
      precisionU: 1,
      percentileK: 80,
    },
    keywords: ['variabilidad', 'varianza', 'desvio', 'sdic', 'cv', 'representatividad', 'empresa a', 'empresa b', 'boxplot', 'vallas', 'outliers'],
    oralPitch:
      'La Varianza y el Desvío miden dispersión absoluta en unidades al cuadrado o lineales, lo que puede engañar al comparar poblaciones de distinta escala (como sueldos de Empresa A y Empresa B); por eso el Coeficiente de Variabilidad CV = σ/m(x) cancela unidades y clasifica la representatividad de la media (0–5% altamente, 5–10% muy, 10–20% representativa, >20% poco representativa). Visualmente, el Box-Plot resume ubicación, dispersión, asimetría y outliers en 6 pasos.',
    oralSteps: [
      'Calculo σ²(x) y σ(x) = +√σ²(x), recordando que sumar constantes no cambia la varianza y multiplicar por k multiplica σ² por k².',
      'Calculo CV = (σ / |m(x)|)·100% y clasifico según la tabla 0–5% / 5–10% / 10–20% / >20%.',
      'Para Box-Plot: (1) ubico Q₁, Q₂, Q₃; (2) marco mediana en la caja; (3) calculo 1,5·(Q₃−Q₁); (4) trazo vallas LI y LS.',
      '(5) Extiendo bigotes hasta el dato real más chico y más grande dentro de [LI; LS]; (6) marco outliers fuera de las vallas con *.',
    ],
    oralFollowUps: [
      {
        question: '¿Por qué la Empresa A (sueldos 900-1000-1100, σ=100) y la Empresa B (9000-10000-11000, σ=1000) tienen exactamente la misma variabilidad relativa?',
        answer:
          'Porque σ mide dispersión absoluta en pesos y depende de la escala; al dividir por la media respectiva (100/1000 y 1000/10000) ambos dan CV = 10%. El CV elimina el efecto tamaño y permite comparar poblaciones de distinta escala.',
      },
      {
        question: 'En el ejemplo del cuaderno (Q₁=16,4; Q₂=17,1; Q₃=18,6), ¿por qué 22,8 es outlier pero 15,9 y 20,8 son los extremos de los bigotes?',
        answer:
          'Porque 1,5·(18,6 − 16,4) = 3,3 da vallas LI = 13,1 y LS = 21,9. Tanto 15,9 como 20,8 caen dentro de [13,1; 21,9] y definen los bigotes, mientras 22,8 supera a LS = 21,9 y se marca con * como outlier.',
      },
    ],
    sourcePages: [
      { file: 'teoria', page: 5, label: 'Pág. 5 · Variabilidad, desvíos que suman 0 y Desvío Medio' },
      { file: 'teoria', page: 6, label: 'Pág. 6 · Varianza, Desvío, SDIC, Escala CV y Empresa A vs B' },
      { file: 'teoria', page: 7, label: 'Pág. 7 · Tabla Varianza vs CV y Momentos' },
      { file: 'teoria', page: 8, label: 'Pág. 8 · Asimetría y Box-Plot (pasos 1–3)' },
      { file: 'teoria', page: 9, label: 'Pág. 9 · Box-Plot (pasos 4–7, ejemplo 16,4–17,1–18,6 e interpretación)' },
    ],
    videoResources: [
      {
        title: '07.02 Coeficiente de Variabilidad',
        url: 'https://www.youtube.com/watch?v=Lj9XMsZMxko',
        youtubeId: 'Lj9XMsZMxko',
      },
      {
        title: '10.01 Box plot',
        url: 'https://www.youtube.com/watch?v=ZTiE5Vi6mk4',
        youtubeId: 'ZTiE5Vi6mk4',
      },
    ],
  },
  {
    id: 'desc-momentos-asimetria',
    blockId: 'descriptiva',
    title: 'Momentos (Absolutos y Centrados), Vinculación y Asimetría',
    badge: 'Momentos & Sesgo',
    intuition:
      'Los momentos son sumas de productos que generalizan toda la estadística descriptiva: la media y la varianza son casos particulares. Además, la vinculación σ²(x) = m₂ − m₁(x)² te salva de arrastrar errores de redondeo cuando la media da con muchos decimales, y el momento centrado de orden 3 (impar) mide hacia qué lado se estira la cola larga.',
    whenToUse: [
      'Calcular la varianza de forma exacta sin redondear desvíos parciales usando m₂ − m₁(x)².',
      'Distinguir dos distribuciones que tienen igual media y varianza pero distinta forma/inclinación usando As(x).',
    ],
    formulas: [
      {
        label: 'Momentos Absolutos mₛ(x) y Centrados μₛ(x)',
        tex: String.raw`m_s(x) = \sum_{i=1}^n x_i^s f_{ir} \;\;(m_0=1,\; m_1=m(x)), \qquad \mu_s(x) = \sum_{i=1}^n (x_i - m(x))^s f_{ir} \;\;(\mu_0=1,\; \mu_1=0,\; \mu_2=\sigma^2(x))`,
      },
      {
        label: 'Vinculación de Momentos (fórmula práctica de la Varianza)',
        tex: String.raw`\mu_2(x) = \sigma^2(x) = m_2(x) - m_1(x)^2 = \sum x_i^2 f_{ir} - \left(\sum x_i f_{ir}\right)^2`,
      },
      {
        label: 'Coeficiente de Asimetría (número puro, potencias impares)',
        tex: String.raw`As(x) = \frac{\mu_3(x)}{\sigma^3(x)} = \frac{\sum (x_i - m(x))^3 f_{ir}}{\sigma^3(x)} \quad \Rightarrow \quad As > 0 \text{ (cola derecha)},\; As < 0 \text{ (cola izquierda)}`,
      },
    ],
    examChecklist: [
      'Recordá la cadena evolutiva del apunte: Media sola no alcanza → Desvío Medio → Varianza → Desvío Estándar → CV → Momentos → Momento 3 (Asimetría) → Momento 4 (Kurtosis) → Box-Plot.',
      'Usá σ²(x) = m₂ − m₁(x)² cuando m(x) tenga muchos decimales para evitar errores por redondeos repetidos en cada (xᵢ − m(x))².',
      'Para leer el signo de As(x) en un gráfico, mirá hacia qué lado está estirada la "cola larga": cola larga a la derecha → As(x) > 0; cola larga a la izquierda → As(x) < 0.',
    ],
    chairAlerts: [
      'En As(x) = μ₃(x)/σ³(x), tanto numerador como denominador están al cubo: las unidades se cancelan y queda un número puro que permite comparar poblaciones distintas.',
      'No confundas el lado de la "montaña" (pico) con el lado del sesgo: el sesgo lo marca la COLA LARGA.',
    ],
    keywords: ['momentos', 'absolutos', 'centrados', 'vinculacion', 'm2', 'm1', 'asimetria', 'kurtosis', 'cola larga'],
    oralPitch:
      'Los momentos unifican las medidas descriptivas: los absolutos mₛ suman potencias alrededor del origen (m₁ es la media) y los centrados μₛ alrededor de la media (μ₁ = 0 y μ₂ = σ²). Al desarrollar μ₂ obtenemos σ² = m₂ − m₁², que da exacto cuando la media tiene muchos decimales. Para asimetría necesitamos potencias impares (μ₃), y al dividir por σ³ obtenemos un coeficiente adimensional cuyo signo indica hacia qué lado cae la cola larga.',
    oralSteps: [
      'Defino momentos absolutos mₛ(x) = ∑ xᵢˢ fᵢᵣ (m₀=1, m₁=media) y centrados μₛ(x) = ∑ (xᵢ − m(x))ˢ fᵢᵣ (μ₀=1, μ₁=0, μ₂=σ²).',
      'Demuestro o aplico la vinculación σ²(x) = m₂ − m₁(x)² desarrollando el cuadrado de μ₂.',
      'Calculo As(x) = μ₃(x) / σ³(x) destacando que se cancelan las unidades (número puro).',
      'Interpreto el signo mirando la cola larga del gráfico (y menciono que μ₄ da la Kurtosis y el Box-Plot resume todo).',
    ],
    oralFollowUps: [
      {
        question: '¿Por qué en el apunte conviene usar σ²(x) = m₂ − m₁(x)² en vez de ∑(xᵢ − m(x))²fᵢ?',
        answer:
          'Porque cuando la media m(x) tiene muchos decimales, restarla en cada término obliga a redondear muchas veces acumulando error; con m₂ − m₁(x)² solo elevás los datos al cuadrado una vez y restás m₁² al final, dando exacto.',
      },
      {
        question: '¿Por qué la asimetría usa el momento centrado de orden 3 y divide por σ³(x)?',
        answer:
          'Usa orden 3 (impar) para conservar el signo de los desvíos hacia la izquierda (−) o derecha (+) en lugar de anularlo como las potencias pares; y divide por σ³(x) para cancelar las unidades cúbicas y obtener un número puro comparable entre distintas variables.',
      },
    ],
    sourcePages: [
      { file: 'teoria', page: 7, label: 'Pág. 7 · Momentos absolutos mₛ(x) y centrados μₛ(x)' },
      { file: 'teoria', page: 8, label: 'Pág. 8 · Vinculación σ² = m₂ − m₁² y Coeficiente de Asimetría As(x)' },
      { file: 'teoria', page: 9, label: 'Pág. 9 · Cadena completa hasta Kurtosis y Box-Plot' },
    ],
    videoResources: [
      {
        title: '08.01 Momentos',
        url: 'https://www.youtube.com/watch?v=T5p_9fzMrpo',
        youtubeId: 'T5p_9fzMrpo',
      },
    ],
  },

  // ================= BLOQUE 2: FUNDAMENTOS DE PROBABILIDAD =================
  {
    id: 'fund-axiomas-condicional',
    blockId: 'fundamentos',
    title: 'Enfoques (Laplace/Von Mises), 3 Axiomas + 5 Consecuencias y Condicional',
    badge: 'Base Axiomática',
    intuition:
      'La probabilidad modela incertidumbre antes de observar datos: Laplace exige equiprobabilidad, Von Mises el límite experimental y Kolmogorov la define axiomáticamente sobre sucesos (subconjuntos de E). Regla práctica del apunte: "Multiplican cuando pasan juntas (Y); sumás cuando son alternativas (O)".',
    whenToUse: [
      'Sucesos combinados (unión, intersección, complemento) o tablas de doble entrada (TP3 Ej. 10 y 33).',
      'Evaluar independencia comparando P(A | B) vs P(A) o P(A ∩ B) vs P(A)·P(B).',
    ],
    formulas: [
      {
        label: '3 Axiomas de Kolmogorov sobre S (espacio de sucesos de E)',
        tex: String.raw`1)\; P(A)\ge 0 \;\forall A\in S \qquad 2)\; A\cap B=\emptyset \implies P(A\cup B)=P(A)+P(B) \qquad 3)\; P(E)=1`,
      },
      {
        label: 'Las 5 Consecuencias (a–e) de los Axiomas',
        tex: String.raw`a)\;P(\emptyset)=0 \quad b)\;P(\bar{A})=1-P(A) \quad c)\;P(A\cup B)=P(A)+P(B)-P(A\cap B) \quad d)\;A\subset B\implies P(A)\le P(B) \quad e)\;P(A)\le 1`,
      },
      {
        label: 'Condicional e Independencia (Ej. dado E={1..6}, A={1,2,3,4}, B={1,3,5}, C={1,6})',
        tex: String.raw`P(A\mid B)=\frac{P(A\cap B)}{P(B)}, \qquad P(B\mid A)=\frac{2/6}{4/6}=\frac{1}{2}=P(B)\;(\text{indep.}), \qquad P(C\mid A)=\frac{1/6}{4/6}=\frac{1}{4}\ne P(C)\;(\text{dep.})`,
      },
    ],
    examChecklist: [
      'Aclarar en Laplace que solo vale con equiprobabilidad (un dado cargado rompe Laplace).',
      'En Axiomática, distinguir espacio muestral E (sucesos elementales) de S (conjunto de todos los posibles sucesos/subconjuntos, incluido ∅ y E).',
      'Recordá las 5 consecuencias (a–e) incluyendo inclusión-exclusión para 3 sucesos: ∑P − ∑dobles + P(A∩B∩C).',
      'Para independencia, verificá si el evento condicionante cambia o no la probabilidad del otro (como A y B vs A y C en el dado).',
    ],
    chairAlerts: [
      'FALACIA DE CONDICIONAL INVERSA: P(A | B) ≠ P(B | A). Que el 70% de los internados esté vacunado NO significa que el 70% de los vacunados se interne.',
      'TRAMPA CLÁSICA: "Mutuamente excluyentes" (A ∩ B = ∅) NO es lo mismo que "independientes". Con probabilidades positivas, dos eventos excluyentes son siempre dependientes.',
    ],
    keywords: ['axiomas', 'consecuencias', 'laplace', 'von mises', 'condicional', 'independencia', 'excluyentes', 'tp3'],
    oralPitch:
      'Definimos la probabilidad mediante los tres axiomas de Kolmogorov sobre el álgebra de sucesos S (subconjuntos de E): no negatividad, aditividad disjunta y certeza total P(E)=1, de donde salen 5 consecuencias clave (vacío=0, complemento, regla general de la suma, monotonía por inclusión y cota ≤1). La condicional P(A|B) restringe el universo a B y permite testear independencia.',
    oralSteps: [
      'Defino el espacio muestral E y nombro los sucesos (subconjuntos de E) con letras mayúsculas.',
      'Verifico si aplica Laplace (equiprobabilidad) o las leyes axiomáticas (5 consecuencias a–e).',
      'Para condicional P(A|B), achico el denominador a P(B) y calculo P(A∩B)/P(B).',
      'Compruebo independencia verificando si P(B|A)=P(B) o P(A∩B)=P(A)·P(B).',
    ],
    oralFollowUps: [
      {
        question: 'En el ejemplo del dado del apunte (A={1,2,3,4}, B={1,3,5}, C={1,6}), ¿por qué B es independiente de A pero C es dependiente?',
        answer:
          'Porque P(B) = 3/6 = 1/2 y al saber A resulta P(B|A) = (2/6)/(4/6) = 1/2 (no cambia). En cambio P(C) = 2/6 = 1/3, pero dado A pasa a P(C|A) = (1/6)/(4/6) = 1/4 (sí cambia).',
      },
      {
        question: '¿Por qué dos sucesos mutuamente excluyentes con probabilidad positiva nunca pueden ser independientes?',
        answer:
          'Porque si son mutuamente excluyentes vale P(A ∩ B) = 0, pero para ser independientes debería valer P(A ∩ B) = P(A)·P(B) > 0.',
        tex: String.raw`A \cap B = \emptyset \implies P(A\cap B) = 0 \ne P(A)P(B) > 0`,
      },
    ],
    sourcePages: [
      { file: 'teoria', page: 9, label: 'Pág. 9 · Regla Y (multiplicar) vs O (sumar)' },
      { file: 'teoria', page: 10, label: 'Pág. 10 · Laplace, Von Mises, Axiomática y consecuencias a–c' },
      { file: 'teoria', page: 11, label: 'Pág. 11 · Consecuencias d–e y Condicional (ejemplo del dado A, B, C)' },
    ],
    tpExamples: [
      {
        id: 'tp3-ej10',
        code: 'TP3 · Ej. 10',
        title: 'Fábrica visitada por 200 personas (Tabla y Condicional)',
        summary:
          '200 visitantes: 70% varones (140), 25% mujeres <30 (50), total 90 de ≥30 años. Se calcula a) P(V <30) = 60/200 = 0,30; b) P(≥30) = 90/200 = 0,45; c) P(≥30 | V) = 80/140 = 0,5714.',
        formulaTex: String.raw`P(30^+ \mid V) = \frac{P(30^+ \cap V)}{P(V)} = \frac{80/200}{140/200} = 0{,}5714`,
        page: 2,
      },
      {
        id: 'tp3-ej33',
        code: 'TP3 · Ej. 33',
        title: 'Alumnos por actividad laboral y materias aprobadas',
        summary:
          'Tabla 2×2 sobre 200 alumnos (No trabaja 120, Trabaja 80; <6 mat. 100, ≥6 mat. 100). Evalúa independencia entre trabajar y materias, P(T ∪ <6M) = 130/200 = 0,65 y P(T ∩ <6M).',
        formulaTex: String.raw`P(NT \cap {<6M}) = \frac{50}{200} = 0{,}25 \ne \frac{120}{200}\cdot\frac{100}{200} = 0{,}30 \implies \text{dependientes}`,
        alertNote:
          'Corrección aritmética: en el manuscrito de 33a y 33c se escribió 50/200 = 0,4 por error de cuenta; el valor exacto es 50/200 = 0,25 (y como 0,25 ≠ 0,30 la conclusión de dependencia sigue siendo correcta).',
        page: 6,
      },
    ],
    videoResources: [
      {
        title: '12 01 Probabilidad Condicional',
        url: 'https://www.youtube.com/watch?v=zNSmRbG6aRE',
        youtubeId: 'zNSmRbG6aRE',
      },
    ],
  },
  {
    id: 'fund-contingencia-bayes',
    blockId: 'fundamentos',
    title: 'Tablas de Contingencia, Probabilidad Total y Teorema de Bayes',
    badge: 'Causas & Efectos',
    intuition:
      'Bayes sirve para "invertir el orden de condicionalidad": ya observamos un efecto (ej. una pieza salió con falla F) y queremos saber la probabilidad de la causa más probable (ej. que venga de la máquina C). En el apunte: 3 máquinas A (50%, 1% falla), B (30%, 2% falla), C (20%, 5% falla) dan P(F) = 0,021 y P(C|F) = 0,010/0,021 ≈ 0,476.',
    whenToUse: [
      'Tenés una partición de causas disjuntas (A, B, C o sobres/máquinas) con sus probabilidades previas y tasas condicionales P(E | Cᵢ).',
      'Te piden la probabilidad total del efecto P(E) o invertir la condicional hacia P(Cⱼ | E).',
    ],
    formulas: [
      {
        label: 'Probabilidad Total (partición en 3 eventos disjuntos F = (F∩A) ∪ (F∩B) ∪ (F∩C))',
        tex: String.raw`P(F) = \sum_{i=1}^k P(C_i)\,P(F \mid C_i) = 0{,}5\cdot 0{,}01 + 0{,}3\cdot 0{,}02 + 0{,}2\cdot 0{,}05 = 0{,}021`,
      },
      {
        label: 'Teorema de Bayes (invertir causa dado el efecto)',
        tex: String.raw`P(C_j \mid F) = \frac{P(C_j \cap F)}{P(F)} = \frac{P(C_j)\,P(F \mid C_j)}{\sum_{i=1}^k P(C_i)\,P(F \mid C_i)}`,
      },
    ],
    examChecklist: [
      'REGLA DE ORO UB: Definí con letras TODAS las causas Cᵢ y el efecto E antes de escribir números.',
      'Dibujá el árbol o diagrama de partición verificando que las ramas salientes de cada nodo sumen 1.',
      'Escribí explícitamente Probabilidad Total P(E) como unión de eventos disjuntos antes de dividir.',
    ],
    chairAlerts: [
      'Si no definís los sucesos ni dibujás el árbol al inicio del ejercicio, la cátedra suele descontar puntaje aunque el número final dé bien.',
      'En tests médicos, "sensibilidad" = P(+ | Enfermo) y "especificidad" = P(− | Sano); el falso positivo es 1 − especificidad = P(+ | Sano).',
    ],
    calculatorPreset: {
      distribution: 'bayes',
      label: 'Bayes · 3 Máquinas (Apunte)',
      causes: [
        { name: 'Máquina A', prior: 0.5, likelihood: 0.01 },
        { name: 'Máquina B', prior: 0.3, likelihood: 0.02 },
        { name: 'Máquina C', prior: 0.2, likelihood: 0.05 },
      ],
    },
    keywords: ['bayes', 'probabilidad total', 'contingencia', 'arbol', 'causas', 'efecto', 'maquinas', 'sobres', 'tp3'],
    oralPitch:
      'El Teorema de Bayes invierte el orden de condicionalidad cuando ya ocurrió un efecto y buscamos la probabilidad de cada causa posible. A partir de una partición disjunta de causas {Cᵢ} con sus priors P(Cᵢ) y verosimilitudes P(E|Cᵢ), Probabilidad Total suma las ramas disjuntas para hallar P(E) y Bayes divide la rama de la causa buscada por ese total.',
    oralSteps: [
      'Defino con letras las causas Cᵢ (partición de E) y el suceso efecto.',
      'Dibujo el árbol de probabilidades completo verificando suma 1 en cada nodo.',
      'Calculo P(Efecto) por Probabilidad Total sumando las intersecciones disjuntas.',
      'Aplico Bayes: P(Cⱼ | Efecto) = P(Cⱼ)·P(Efecto | Cⱼ) / P(Efecto).',
    ],
    oralFollowUps: [
      {
        question: '¿Qué requisito debe cumplir el conjunto de causas {C₁, ..., Cₖ} para poder aplicar Probabilidad Total y Bayes?',
        answer:
          'Debe formar una partición del espacio muestral: ser mutuamente excluyentes dos a dos (eventos disjuntos Cᵢ ∩ Cⱼ = ∅) y exhaustivos (∑P(Cᵢ) = 1).',
      },
      {
        question: '¿Qué pasa con P(Enfermo | Test +) si la enfermedad es muy rara aunque el test tenga 99% de sensibilidad?',
        answer:
          'Puede seguir siendo baja porque la baja prevalencia P(Enfermo) hace que los falsos positivos sobre la enorme población sana pesen mucho en el denominador P(+).',
      },
    ],
    sourcePages: [
      { file: 'teoria', page: 11, label: 'Pág. 11 · Teorema de Bayes (3 máquinas A/B/C: 50%/30%/20%)' },
    ],
    tpExamples: [
      {
        id: 'tp3-ej50',
        code: 'TP3 · Ej. 50',
        title: '3 Máquinas A, B, C con desperfectos (Bayes)',
        summary:
          'Producción: A 60% (2% def.), B 30% (3% def.), C 10% (4% def.). Probabilidad total de defecto P(D) = 0,012 + 0,009 + 0,004 = 0,025; luego P(C | D) = 0,004 / 0,025 = 4/25 = 0,16.',
        formulaTex: String.raw`P(C \mid D) = \frac{0{,}10 \cdot 0{,}04}{0{,}60\cdot 0{,}02 + 0{,}30\cdot 0{,}03 + 0{,}10\cdot 0{,}04} = \frac{0{,}004}{0{,}025} = \frac{4}{25} = 0{,}16`,
        page: 7,
      },
      {
        id: 'tp3-ej55',
        code: 'TP3 · Ej. 55',
        title: '4 sobres cerrados de examen (equiprobables al elegir)',
        summary:
          '4 sobres (1/4 c/u) con probs de resolver 0,1; 0,3; 0,5 y 0,8. P(aprobar) = 0,425. Sabiendo que aprobó, P(elegir difícil | aprobó) = (0,25·0,1)/0,425 = 1/17 ≈ 0,0588.',
        formulaTex: String.raw`P(\text{difícil} \mid \text{aprobó}) = \frac{0{,}25 \cdot 0{,}1}{0{,}25(0{,}1+0{,}3+0{,}5+0{,}8)} = \frac{0{,}025}{0{,}425} = \frac{1}{17}`,
        page: 8,
      },
    ],
    videoResources: [
      {
        title: '12 02 Teorema de Bayes',
        url: 'https://www.youtube.com/watch?v=gqWD_ENw9iM',
        youtubeId: 'gqWD_ENw9iM',
      },
    ],
  },

  // ================= BLOQUE 3: VARIABLES ALEATORIAS =================
  {
    id: 'va-discretas-continuas',
    blockId: 'variables-aleatorias',
    title: 'Variables Aleatorias: Discretas (Moneda) vs Continuas (f(x)=ax²)',
    badge: 'Puente Realidad–Teoría',
    intuition:
      'La Variable Aleatoria es el puente entre realidad y teoría: toma cada resultado "físico" del experimento y le asigna un número real. Sobre un mismo experimento podemos medir variables distintas: al tirar una moneda 2 veces (E={(c,c),(c,x),(x,c),(x,x)}), Y = cant. de caras ∈ {0,1,2} y U = cant. de rachas ∈ {1,2}.',
    whenToUse: [
      'Definir distintas variables aleatorias sobre un experimento discreto y comprobar f(x)≥0 y ∑f(xᵢ)=1.',
      'Hallar una constante desconocida a en una densidad continua (ej. f(x) = a·x² en [0, 1] → ∫₀¹ a·x² dx = a/3 = 1 ⇒ a = 3).',
    ],
    formulas: [
      {
        label: 'Condiciones de existencia — Discreta vs Continua',
        tex: String.raw`\text{Discreta: } f(x)\ge 0\;\forall x,\ \sum_i f(x_i)=1 \qquad\mid\qquad \text{Continua: } f(x)\ge 0\;\forall x,\ \int_{-\infty}^{+\infty} f(x)\,dx = 1`,
      },
      {
        label: 'Ejemplo VA Continua del apunte (f(x) = ax² en 0 ≤ x ≤ 1)',
        tex: String.raw`\int_{-\infty}^{+\infty} f(x)\,dx = \int_0^1 a x^2\,dx = \left[a\frac{x^3}{3}\right]_0^1 = \frac{a}{3} = 1 \implies a = 3`,
      },
    ],
    examChecklist: [
      'En VA discreta, verificá las 2 condiciones (f(x) ≥ 0 y ∑f(xᵢ) = 1); ej. moneda 2 veces: Y={0,1,2} con probs 1/4, 1/2, 1/4; U(rachas)={1,2}.',
      'En VA continua, partí la integral en todo el eje (−∞ a 0, 0 a 1, 1 a +∞) mostrando que fuera del soporte vale 0.',
      'Recordá que en continuas P(X = a) = 0, por lo que P(a < X < b) = P(a ≤ X ≤ b) = F(b) − F(a).',
    ],
    chairAlerts: [
      'En el ejemplo de las rachas al lanzar una moneda 2 veces: (c,c) y (x,x) tienen U = 1 racha (única racha de 2 iguales); (c,x) y (x,c) tienen U = 2 rachas (una de c y otra de x, aunque cada racha sea de 1 sola vez).',
      'F(x) siempre es no decreciente de 0 a 1; en discretas tiene saltos (gráfico escalonado) y en continuas es continua.',
    ],
    keywords: ['variable aleatoria', 'moneda', 'rachas', 'discreta', 'continua', 'ax2', 'existencia', 'densidad', 'tp6'],
    oralPitch:
      'Una variable aleatoria es el puente entre la realidad y la teoría: asigna un número real a cada resultado físico de E, y sobre un mismo experimento podemos definir varias variables (como cantidad de caras o cantidad de rachas al tirar dos monedas). En discretas exigimos f(x)≥0 y suma 1; en continuas exigimos f(x)≥0 e integral total igual a 1.',
    oralSteps: [
      'Identifico los resultados físicos de E y defino qué mide la variable X.',
      'Planteo la condición de cierre: ∑f(xᵢ) = 1 en discretas o ∫_{-∞}^{+∞} f(x)dx = 1 en continuas (como en f(x)=ax² en [0,1]).',
      'Verifico que f(x) ≥ 0 para todo x del soporte.',
      'Armo la acumulada F(x) = P(X ≤ x) y gráfico distribución puntual / escalonada si es discreta.',
    ],
    oralFollowUps: [
      {
        question: 'En el experimento de tirar una moneda 2 veces, ¿por qué Y (cantidad de caras) y U (cantidad de rachas) tienen distinto recorrido?',
        answer:
          'Porque sobre el mismo espacio muestral {(c,c), (c,x), (x,c), (x,x)} miden cosas distintas: Y cuenta caras y toma {0, 1, 2}, mientras U cuenta bloques iguales seguidos y toma {1, 2} (1 racha en (c,c) y (x,x); 2 rachas en (c,x) y (x,c)).',
      },
      {
        question: '¿Por qué en continuas P(X = x₀) = 0 aunque x₀ sea un resultado posible?',
        answer:
          'Porque la probabilidad es el área bajo f(x) obtenida por integración entre dos límites; en un punto único el ancho del intervalo es cero y la integral vale 0.',
      },
    ],
    sourcePages: [
      { file: 'teoria', page: 12, label: 'Pág. 12 · VA como puente, Moneda 2 veces (caras y rachas) y condiciones' },
      { file: 'teoria', page: 13, label: 'Pág. 13 · Ejemplo VA Continua f(x)=ax² (a=3), Esperanza y Varianza' },
    ],
    tpExamples: [
      {
        id: 'tp6-ej4',
        code: 'TP6 · Ej. 4',
        title: 'Ensayos en 2 laboratorios (VA Discreta, Gráfico, E y V)',
        summary:
          'X (Lab 1) e Y (Lab 2) toman valores 1..5. Se grafican con bastones y se calculan E(X)=3,23; V(X)=11,13−3,23²=0,70 y E(Y)=2,46; V(Y)=7,12−2,46²=1,07. Lab 1 es más homogéneo.',
        formulaTex: String.raw`E(X)=3{,}23,\; V(X)=0{,}70 \quad\text{vs}\quad E(Y)=2{,}46,\; V(Y)=1{,}07`,
        page: 12,
      },
    ],
  },
  {
    id: 'va-esperanza-varianza',
    blockId: 'variables-aleatorias',
    title: 'Esperanza, Varianza y Desvío de Variables Aleatorias',
    badge: 'Momentos de VA',
    intuition:
      'La Esperanza E(X) es la equivalente teórica de la media aritmética (siempre cae entre el menor y el mayor valor posible de X). La Varianza V(X) = E(X²) − E²(X) vale tanto para discretas como para continuas y hereda las propiedades de cambio de origen y escala.',
    whenToUse: [
      'Calcular ganancia o costo esperado en problemas con tablas o integrales (incluyendo pérdidas negativas).',
      'Aplicar propiedades de linealidad para Y = aX + b (ej. ganancia = 40% del precio de venta en TP6 Ej. 6).',
    ],
    formulas: [
      {
        label: 'Esperanza y Varianza (Discreta y Continua)',
        tex: String.raw`E(X) = \sum_i x_i f(x_i) \;\;\text{o}\;\; \int_{-\infty}^{+\infty} x f(x)\,dx, \qquad V(X) = E(X^2) - [E(X)]^2, \qquad \sigma(X) = +\sqrt{V(X)}`,
      },
      {
        label: 'Propiedades de E, σ² y σ (X, Y independientes)',
        tex: String.raw`E(kX+b)=kE(X)+b, \qquad \sigma^2(kX+b)=k^2\sigma^2(X), \qquad \sigma(kX+b)=|k|\sigma(X), \qquad \sigma(X+Y)=\sqrt{\sigma^2(X)+\sigma^2(Y)}`,
      },
    ],
    examChecklist: [
      'Anotá la propiedad: E(X) siempre queda comprendida entre el menor y el mayor valor de X.',
      'Calculá E(X) y E(X²) por separado antes de usar E(X²) − [E(X)]².',
      'Para transformaciones Y = kX, multiplicá E por k, σ² por k² y σ por |k| (nunca regla de tres lineal sobre σ²).',
    ],
    chairAlerts: [
      'CORRECCIÓN TIPOGRAFÍA APUNTE: En la pág. 13 del resumen se tipeó E(x)=∑f(xi)·f(xi) y σ(x+y)=+√σ(x)+σ(y); las expresiones correctas son E(X)=∑xᵢ·f(xᵢ) y σ(X+Y)=√(σ²(X)+σ²(Y)) si son independientes.',
      'TRAMPA EN TP6 EJ. 6: No apliques regla de tres sobre la varianza (0,60·σ² o 0,40·σ² está mal); el desvío escala linealmente: σ(0,4X) = 0,4·σ(X).',
    ],
    keywords: ['esperanza', 'varianza', 'desvio', 'propiedades', 'transformacion lineal', 'tp6'],
    oralPitch:
      'La Esperanza es la análoga teórica de la media aritmética y siempre cae entre el mínimo y el máximo de la variable; la Varianza E(X²) − [E(X)]² mide dispersión cuadrática y sirve tanto para discretas como para continuas. Al multiplicar una variable por k, la esperanza y el desvío escalan por k (y |k|), mientras que la varianza escala por k².',
    oralSteps: [
      'Verifico si la variable es discreta (sumatoria) o continua (integral) y defino sus valores netos (incluyendo negativos si hay pérdidas).',
      'Calculo E(X) y E(X²), y aplico la fórmula desarrollada V(X) = E(X²) − [E(X)]².',
      'Obtengo σ(X) = +√V(X) en la misma unidad que X.',
      'Si piden una transformación Y = kX + b, uso E(Y) = kE(X)+b, V(Y) = k²V(X) y σ(Y) = |k|σ(X).',
    ],
    oralFollowUps: [
      {
        question: 'Si la ganancia G es el 40% del precio X (G = 0,4X) y σ²(X) = 1,035, ¿por qué σ(G) = 0,4069 y NO √(0,4·1,035)?',
        answer:
          'Porque al multiplicar por 0,4 la varianza se multiplica por 0,4² = 0,16 (no por 0,4): V(0,4X) = 0,16·1,035 = 0,1656, y recién al sacar raíz cuadrada da σ(0,4X) = 0,4·√1,035 = 0,4069.',
        tex: String.raw`\sigma(0{,}4X) = 0{,}4\cdot\sigma(X) = 0{,}4\cdot\sqrt{1{,}035} = 0{,}4069`,
      },
    ],
    sourcePages: [
      { file: 'teoria', page: 13, label: 'Pág. 13 · Esperanza, Varianza y Desvío estándar (propiedades)' },
    ],
    tpExamples: [
      {
        id: 'tp6-ej6',
        code: 'TP6 · Ej. 6',
        title: 'Restaurante con 3 menús (Ganancia esperada y desvío)',
        summary:
          'Menú 1 ($3,5; 35%), Menú 2 ($5; 50%), Menú 3 ($6,5; 15%). Precio esperado E(X) = $4,70 y V(X) = 1,035. Como el 60% es costo, la ganancia es G = 0,4X → E(G) = $1,88 y σ(G) = 0,4069.',
        formulaTex: String.raw`E(G) = 0{,}4 \cdot 4{,}70 = \$1{,}88, \qquad \sigma(G) = 0{,}4 \cdot \sqrt{1{,}035} = 0{,}4069`,
        alertNote:
          'Corrección aritmética: en el manuscrito de la pág. 13 se aplicó 40% directo sobre la varianza (1,035 − 0,621 = 0,414). Usando la propiedad σ(0,4X) = 0,4·σ(X) se obtiene exactamente la respuesta oficial 0,4069.',
        page: 13,
      },
    ],
    videoResources: [
      {
        title: '13.02 Variable aleatoria - Esperanza y Varianza',
        url: 'https://www.youtube.com/watch?v=HJC5CGfDJw4',
        youtubeId: 'HJC5CGfDJw4',
      },
    ],
  },
  {
    id: 'va-combinatoria-conjuntas',
    blockId: 'variables-aleatorias',
    title: 'Combinatoria (Permutaciones vs Combinaciones) y Conjuntas / Covarianza',
    badge: 'Conteo & Conjuntas',
    intuition:
      'Para contar casos posibles sin errar, preguntate primero si el orden importa (Variaciones/Permutaciones) o no (Combinaciones). Cuando estudiás dos variables X e Y a la vez, la covarianza mide si tienden a moverse juntas.',
    whenToUse: [
      'Calcular probabilidades clásicas de grupos, comités, códigos o extracción simultánea sin orden.',
      'Combinar dos variables aleatorias (X + Y o X − Y) y chequear independencia o covarianza.',
    ],
    formulas: [
      {
        label: 'Permutaciones, Variaciones (importa orden) vs Combinaciones (no importa orden)',
        tex: String.raw`P_n = n!, \qquad V_{n,r} = \frac{n!}{(n-r)!}, \qquad \binom{n}{r} = \frac{n!}{r!(n-r)!}`,
      },
      {
        label: 'Covarianza y Varianza de Suma/Resta',
        tex: String.raw`\text{Cov}(X,Y) = E(XY) - E(X)E(Y), \qquad V(X \pm Y) = V(X) + V(Y) \pm 2\,\text{Cov}(X,Y)`,
      },
    ],
    examChecklist: [
      'Justificá por escrito si importa el orden antes de elegir V_{n,r} o C_{n,r}.',
      'En distribuciones conjuntas p(x,y), verificá si p(x,y) = p_X(x)·p_Y(y) para todo (x,y) antes de asumir Cov = 0.',
      'Ojo con V(X − Y): si son independientes, las varianzas SE SUMAN: V(X − Y) = V(X) + V(Y).',
    ],
    chairAlerts: [
      'ERROR CLÁSICO: Poner V(X − Y) = V(X) − V(Y). ¡Falso! Al restar dos variables independientes, la incertidumbre crece: V(X − Y) = V(X) + V(Y).',
      'Que Cov(X,Y) = 0 no garantiza independencia en general (aunque independencia sí implica Cov = 0).',
    ],
    keywords: ['combinatoria', 'permutaciones', 'combinaciones', 'covarianza', 'conjunta', 'marginal', 'correlacion'],
    oralPitch:
      'En conteo, la pregunta clave es si importa el orden (Permutaciones o Variaciones) o si solo importa qué elementos forman el grupo (Combinaciones). Cuando analizamos dos variables juntas, la distribución conjunta determina sus marginales y la Covarianza mide si tienen asociación lineal, además de determinar la varianza de sumas o diferencias.',
    oralSteps: [
      'En conteo: defino si hay reposición y si el orden altera el resultado (V_{n,r} vs C_{n,r}).',
      'En conjuntas: obtengo las marginales p_X(x) y p_Y(y) sumando filas y columnas.',
      'Compruebo independencia chequeando si p(x,y) = p_X(x)·p_Y(y) en todas las celdas.',
      'Calculo Cov(X,Y) = E(XY) − E(X)E(Y) y aplico V(X ± Y) = V(X) + V(Y) ± 2·Cov(X,Y).',
    ],
    oralFollowUps: [
      {
        question: 'Si Cov(X, Y) = 0, ¿son X e Y independientes? ¿Y por qué V(X − Y) suma las varianzas si son independientes?',
        answer:
          'Independencia implica Cov(X,Y) = 0, pero el recíproco es falso porque la covarianza solo detecta relación lineal. Y en V(X − Y), como Cov = 0 y el coeficiente −1 entra al cuadrado en la varianza, resulta V(X − Y) = V(X) + (−1)²V(Y) = V(X) + V(Y): restar dos ruidos independientes aumenta la incertidumbre.',
      },
    ],
    videoResources: [
      {
        title: '11 03 Combinatoria',
        url: 'https://www.youtube.com/watch?v=9WOMBAGVGSA',
        youtubeId: '9WOMBAGVGSA',
      },
    ],
  },

  // ================= BLOQUE 4: MODELOS DISCRETOS =================
  {
    id: 'disc-binomial',
    blockId: 'modelos-discretos',
    title: 'Uniforme Discreto, Bernoulli y Binomial B(n, p)',
    badge: 'Discreto · Ensayos',
    intuition:
      'Uniforme discreto da igual probabilidad a cada valor (ej. dado 1/6). Bernoulli mide 1 único ensayo dicotómico (0 fracaso con q=1−p, 1 éxito con p; E=p y Var=pq por momentos). Binomial repite Bernoulli n veces independientes con igual p (X = X₁ + ... + Xₙ): p<0,5 es asimétrica derecha, p>0,5 asimétrica izquierda y p=0,5 simétrica.',
    whenToUse: [
      'Uniforme discreto: cada resultado posible tiene la misma probabilidad (dado honesto 1/6).',
      'Bernoulli: único ensayo dicotómico (0 o 1).',
      'Binomial: n predeterminado de ensayos dicotómicos, independientes y con probabilidad constante p.',
    ],
    formulas: [
      {
        label: 'Bernoulli (1 ensayo) y Binomial (suma de n Bernoulli)',
        tex: String.raw`\text{Bernoulli: } E(X)=p,\; V(X)=m_2-m_1^2=p(1-p)=pq \qquad\mid\qquad \text{Binomial: } P(X=r)=\binom{n}{r}p^r(1-p)^{n-r}`,
      },
      {
        label: 'Parámetros y forma gráfica de Binomial',
        tex: String.raw`E(X)=n\cdot p,\quad V(X)=npq \qquad\text{Forma: }\; p<0{,}5\Rightarrow As>0\;(\text{der.}),\;\; p>0{,}5\Rightarrow As<0\;(\text{izq.}),\;\; p=0{,}5\Rightarrow\text{simétrica}`,
      },
    ],
    examChecklist: [
      'Chequeá las 4 características del apunte para Binomial: (1) n predeterminada de veces, (2) resultado dicotómico, (3) ensayos independientes, (4) probabilidad de éxito p constante en cada ensayo.',
      'Definí la variable (ej. del cuaderno: X = cant. de 2 en 5 lanzamientos de un dado → n=5, p=1/6).',
      'Traducí bordes estrictos antes de usar tabla acumulada: X < 6 ⇔ X ≤ 5; X > 10 ⇔ X ≥ 11.',
    ],
    chairAlerts: [
      'BORDES ESTRICTOS: "Menos de 6" es ≤ 5 (no incluye al 6). "Más de la mitad (sobre 20)" es X > 10 = X ≥ 11.',
      'Si es "sin reposición" con población N chica (ej. N = 20), NO es Binomial: es Hipergeométrica.',
    ],
    calculatorPreset: {
      distribution: 'binomial',
      label: 'Binomial B(10, 0.25), P(X ≥ 2)',
      n: 10,
      p: 0.25,
      operator: '>=',
      x: 2,
    },
    keywords: ['uniforme discreto', 'bernoulli', 'binomial', 'asimetria', 'dicotomico', 'independientes', 'tp3', 'tp6'],
    oralPitch:
      'Partimos del Uniforme Discreto (equiprobabilidad, como un dado) y de Bernoulli (un solo ensayo dicotómico con E=p y Var=pq). Al sumar n ensayos de Bernoulli independientes con igual probabilidad p nace la Binomial B(n, p), con E(X)=np, Var(X)=npq y forma simétrica solo si p=0,5 (sesgo a derecha si p<0,5 e izquierda si p>0,5).',
    oralSteps: [
      'Verifico las 4 características: n fijo, dicotómico, independencia y p constante.',
      'Defino X = cantidad de éxitos en n ensayos → X ~ Bi(n, p).',
      'Justifico E(X)=np y Var(X)=npq por suma de n Bernoulli independientes.',
      'Traduzco desigualdades estrictas a enteros no estrictos y busco en tabla acumulada.',
    ],
    oralFollowUps: [
      {
        question: '¿Cómo cambia la asimetría del gráfico de una Binomial según el valor de p?',
        answer:
          'Si p < 0,5 la probabilidad se concentra cerca de 0 y la cola larga queda a la derecha (As > 0); si p > 0,5 es más frecuente obtener muchos éxitos y la cola queda a la izquierda (As < 0); si p = 0,5 es perfectamente simétrica.',
      },
      {
        question: '¿Por qué la varianza de la Binomial vale npq?',
        answer:
          'Porque X = X₁ + ... + Xₙ donde cada Xᵢ es Bernoulli independiente con varianza pq; por independencia de los ensayos, las varianzas se suman n veces: Var(X) = n·pq.',
      },
    ],
    sourcePages: [
      { file: 'teoria', page: 13, label: 'Pág. 13 · Modelo Uniforme discreto (dado 1/6)' },
      { file: 'teoria', page: 14, label: 'Pág. 14 · Modelo Bernoulli (momentos) y 4 características de Binomial' },
      { file: 'teoria', page: 15, label: 'Pág. 15 · Gráfico de Binomial (asimetría p<0,5 / p>0,5) y suma de Bernoulli' },
    ],
    tpExamples: [
      {
        id: 'tp3-ej78',
        code: 'TP3 · Ej. 78',
        title: '4 bolillas con reposición · Despejar p (Binomial)',
        summary:
          'Extracción con reposición (n=4). Sabiendo que P(X=3) = 8·P(X=4), se plantea 4p³(1−p) = 8p⁴ ⇒ 4(1−p) = 8p ⇒ 4 = 12p ⇒ p = 1/3.',
        formulaTex: String.raw`4p^3(1-p) = 8p^4 \implies 4 - 4p = 8p \implies p = \frac{1}{3}`,
        page: 10,
      },
      {
        id: 'tp6-ej12',
        code: 'TP6 · Ej. 12',
        title: '20 circulares con tasa de respuesta 10% (Binomial)',
        summary:
          'n=20, p=0,10. a) E(X)=2; b) P(X=0)=0,1216; c) más de la mitad P(X≥11) ≈ 0; d) menos de 6 P(X<6) = P(X≤5) = 0,9887.',
        formulaTex: String.raw`X \sim Bi(20;\, 0{,}10), \quad P(X<6)=P(X\le 5)=0{,}9887`,
        page: 14,
      },
    ],
    videoResources: [
      {
        title: '14 01 Modelo Uniforme discreto',
        url: 'https://www.youtube.com/watch?v=9yk-uExXJQg',
        youtubeId: '9yk-uExXJQg',
      },
      {
        title: '14.04 Modelo Binomial: Gráfico, Esperanza y Varianza',
        url: 'https://www.youtube.com/watch?v=FfsRaspCiBY',
        youtubeId: 'FfsRaspCiBY',
      },
      {
        title: '14.05 Modelo Binomial - Uso de tablas',
        url: 'https://www.youtube.com/watch?v=5bNo3pK8j-Q',
        youtubeId: '5bNo3pK8j-Q',
      },
    ],
  },
  {
    id: 'disc-poisson',
    blockId: 'modelos-discretos',
    title: 'Modelo Poisson (3 Condiciones, λ = v·d) y Aprox. Binomial → Poisson',
    badge: 'Discreto · Tasa',
    intuition:
      'El apunte exige 3 condiciones físicas para Poisson: (1) volumen total prácticamente nulo (ej. peces en el mar), (2) ocurrencias independientes y (3) densidad uniforme. Además, cuando una Binomial tiene n muy alto (≥ 40), p bajo (≤ 0,05) y np ≤ 5, se aproxima por Poisson con λ = n·p.',
    whenToUse: [
      'Conteo de eventos en un soporte continuo con tasa v por unidad y tamaño d (λ = v · d), sin límite superior.',
      'Aproximar una Binomial cuando n ≥ 40, p ≤ 0,05 y n·p ≤ 5 usando la Poisson con igual esperanza λ = n·p.',
    ],
    formulas: [
      {
        label: 'Parámetro λ = v·d, Puntual y Propiedades',
        tex: String.raw`\lambda = v \cdot d, \qquad P(X = r) = \frac{e^{-\lambda}\,\lambda^r}{r!}, \qquad E(X) = \text{Var}(X) = \lambda \quad (r \ge 0\text{ sin tope})`,
      },
      {
        label: 'Aproximación de Binomial por Poisson',
        tex: String.raw`n \ge 40,\;\; p \le 0{,}05,\;\; n\cdot p \le 5 \implies X_B \sim Bi(n,p) \approx X_P \sim \mathcal{P}(\lambda = n\cdot p)`,
      },
    ],
    examChecklist: [
      'Citá las 3 condiciones de Poisson: (1) volumen prácticamente nulo, (2) independencia, (3) densidad uniforme.',
      'Definí la variable indicando la nueva unidad de observación d y calculá λ = v · d por regla de tres.',
      'Si aproximás Binomial por Poisson, verificá las 3 cotas (n ≥ 40, p ≤ 0,05, np ≤ 5) e igualá esperanzas: λ = np.',
    ],
    chairAlerts: [
      'TRAMPA MORTAL: Olvidar escalar λ al cambiar la longitud/tiempo (ej. 500 m → 100 m o 1 hora → 5 min).',
      'En Poisson, la media y la varianza son iguales a λ, y el soporte {0, 1, 2, ...} no tiene límite superior.',
    ],
    calculatorPreset: {
      distribution: 'poisson',
      label: 'Poisson (TP3 Ej. 87 · λ=0.4, P(X=0))',
      lambda: 0.4,
      operator: '=',
      x: 0,
    },
    keywords: ['poisson', 'lambda', '3 condiciones', 'volumen nulo', 'densidad uniforme', 'aproximacion binomial', 'tp3', 'tp6'],
    oralPitch:
      'Poisson modela conteos sin cota superior en un continuo de tiempo, longitud, área o volumen bajo 3 condiciones: volumen ocupado prácticamente nulo, independencia y densidad uniforme. Su parámetro es λ = v·d y cumple E(X) = Var(X) = λ. Además, aproxima a la Binomial cuando n ≥ 40, p ≤ 0,05 y np ≤ 5 tomando λ = np.',
    oralSteps: [
      'Verifico las 3 condiciones físicas (volumen prácticamente nulo, independencia, densidad uniforme).',
      'Defino X con el tamaño d pedido en la pregunta y ajusto λ = v · d.',
      'Si vengo de Binomial con n ≥ 40, p ≤ 0,05 y np ≤ 5, reemplazo por P(λ = np) manteniendo la misma esperanza.',
      'Traduzco bordes estrictos (ej. "menos de 5" ⇒ ≤ 4) y uso 1 − P(X=0) para "al menos 1".',
    ],
    oralFollowUps: [
      {
        question: '¿Cuáles son las 3 condiciones para aplicar Poisson y cuándo sirve para aproximar una Binomial?',
        answer:
          'Las 3 condiciones son: (1) volumen total prácticamente nulo (ej. peces en el mar), (2) independencia entre ocurrencias y (3) densidad uniforme. Aproxima una Binomial cuando n ≥ 40, p ≤ 0,05 y np ≤ 5, eligiendo la Poisson con la misma esperanza λ = np.',
      },
    ],
    sourcePages: [
      { file: 'teoria', page: 16, label: 'Pág. 16 · Poisson (3 condiciones, λ=v·d) y condiciones de aproximación' },
      { file: 'teoria', page: 17, label: 'Pág. 17 · Esquema de aproximación Binomial → Poisson (E(X_B)=np=λ)' },
    ],
    tpExamples: [
      {
        id: 'tp3-ej87',
        code: 'TP3 · Ej. 87',
        title: 'Lámina de acero de 500 m → segmento de 100 m (Poisson)',
        summary:
          'Promedio 2 imperfecciones en 500 m (v = 2/500 = 0,004 imp/m). Para d = 100 m, λ = 0,004·100 = 0,4. P(X = 0) = e^(−0,4) = 0,6703.',
        formulaTex: String.raw`\lambda = \frac{2}{500}\cdot 100 = 0{,}4 \implies P(X=0) = e^{-0{,}4} = 0{,}6703`,
        page: 11,
      },
      {
        id: 'tp6-ej38',
        code: 'TP6 · Ej. 38',
        title: '12 trenes entre las 6 y 7 hs · Cambio de intervalo (Poisson)',
        summary:
          'a) 60 min (λ=12): P(X≤10)=0,3472; b) 30 min (λ=6): P(X<5)=P(X≤4)=0,2851; c) 5 min (λ=1): P(X≥1)=1−e⁻¹=0,6321.',
        formulaTex: String.raw`a)\;\lambda=12:\;0{,}3472 \quad\mid\quad b)\;\lambda=6:\;0{,}2851 \quad\mid\quad c)\;\lambda=1:\;0{,}6321`,
        page: 15,
      },
    ],
    videoResources: [
      {
        title: '15 02 Modelo Poisson',
        url: 'https://www.youtube.com/watch?v=Gw_0oTTtirY',
        youtubeId: 'Gw_0oTTtirY',
      },
      {
        title: '15.03 Modelo Poisson - búsqueda en tablas',
        url: 'https://www.youtube.com/watch?v=E8HivDiNXvM',
        youtubeId: 'E8HivDiNXvM',
      },
    ],
  },
  {
    id: 'disc-hipergeometrica',
    blockId: 'modelos-discretos',
    title: 'Hipergeométrica Clásica y Multivariada (20 bolillas: 15R y 5V)',
    badge: 'Discreto · Sin reposición',
    intuition:
      'Cuando sacás n elementos SIN reposición de una población finita, la probabilidad cambia en cada extracción. En el ejemplo del apunte tenés 20 bolillas (15 rojas y 5 verdes) y sacás 5: P(4R, 1V) = C(15,4)·C(5,1) / C(20,5). Con 3 grupos (n₁, n₂, n₃) generalizás directamente multiplicando 3 combinatorios arriba.',
    whenToUse: [
      'Población finita conocida N y muestreo SIN reposición ("simultáneamente", "sin devolución").',
      '2 tipos: P(r₁, r₂) = C(n₁,r₁)C(n₂,r₂)/C(n₁+n₂, r₁+r₂). 3 tipos (Multivariada): 3 combinatorios en el numerador.',
    ],
    formulas: [
      {
        label: 'Hipergeométrica del apunte (Ejemplo 20 bolillas: 15R y 5V, sacar 5)',
        tex: String.raw`P(r_1, r_2) = \frac{\binom{n_1}{r_1}\binom{n_2}{r_2}}{\binom{n_1+n_2}{r_1+r_2}}, \qquad P(4R, 1V) = \frac{\binom{15}{4}\binom{5}{1}}{\binom{20}{5}} = \frac{1365 \cdot 5}{15504} \approx 0{,}4402`,
      },
      {
        label: 'Hipergeométrica Multivariada (3 grupos) y Varianza con corrección finita',
        tex: String.raw`P(r_1, r_2, r_3) = \frac{\binom{n_1}{r_1}\binom{n_2}{r_2}\binom{n_3}{r_3}}{\binom{n_1+n_2+n_3}{r_1+r_2+r_3}} \;\;(0\le r_i\le n_i), \qquad V(X)=n\frac{M}{N}\!\left(1-\frac{M}{N}\right)\!\frac{N-n}{N-1}`,
      },
    ],
    examChecklist: [
      'Anotá claramente las cantidades de cada grupo (n₁, n₂[, n₃]) y cuántas sacás de cada uno (r₁, r₂[, r₃]).',
      'Verificá los límites 0 ≤ rᵢ ≤ nᵢ y que ∑rᵢ = n y ∑nᵢ = N.',
      'Si hubo extracciones previas conocidas en orden, reducí N, M y n antes de armar la fórmula.',
    ],
    chairAlerts: [
      'No confundas "con reposición" (Binomial) con "sin reposición" (Hipergeométrica).',
      'En 3 grupos, aunque r₃ = 0, igual el tamaño N del denominador incluye a n₃.',
    ],
    calculatorPreset: {
      distribution: 'hypergeometric',
      label: 'Hipergeométrica Apunte (N=20, M=15, n=5, X=4)',
      N: 20,
      M: 15,
      n: 5,
      operator: '=',
      x: 4,
    },
    keywords: ['hipergeometrica', 'multivariada', 'sin reposicion', '20 bolillas', '15 rojas', '5 verdes', '3 grupos'],
    oralPitch:
      'La Hipergeométrica modela extracciones sin reposición desde una población finita particionada en 2 categorías (clásica) o 3 o más categorías (multivariada, como 15 rojas y 5 verdes al sacar 5). Al no devolver los elementos, los ensayos son dependientes y la varianza incorpora el factor de corrección por población finita (N−n)/(N−1).',
    oralSteps: [
      'Verifico que la muestra se extrae SIN reposición de una población finita N.',
      'Identifico los tamaños de cada clase (n₁, n₂[, n₃]) y las extracciones pedidas (r₁, r₂[, r₃]).',
      'Planteo el cociente de combinatorios asegurando 0 ≤ rᵢ ≤ nᵢ.',
      'Si hay extracciones iniciales conocidas, reduzco primero el espacio muestral.',
    ],
    oralFollowUps: [
      {
        question: '¿Qué rol cumple el factor (N − n)/(N − 1) en la varianza de la Hipergeométrica?',
        answer:
          'Es el factor de corrección por población finita: al no haber reposición la incertidumbre baja respecto de una Binomial; si N es muy grande frente a n, el factor tiende a 1 y recupera npq.',
        tex: String.raw`\lim_{N \to \infty} \frac{N-n}{N-1} = 1`,
      },
    ],
    sourcePages: [
      { file: 'teoria', page: 15, label: 'Pág. 15 · Hipergeométrica: ejemplo 20 bolillas (15R, 5V, sacar 5)' },
      { file: 'teoria', page: 16, label: 'Pág. 16 · Hipergeométrica Multivariada (3 grupos, 0 ≤ rᵢ ≤ nᵢ)' },
    ],
    videoResources: [
      {
        title: '15.01 Modelo Hipergeométrico',
        url: 'https://www.youtube.com/watch?v=vQzepLloON0',
        youtubeId: 'vQzepLloON0',
      },
    ],
  },

  // ================= BLOQUE 5: MODELOS CONTINUOS =================
  {
    id: 'cont-normal-regla',
    blockId: 'modelos-continuos',
    title: 'Distribución Normal: Puntos de Inflexión (μ±σ), Regla Empírica y Z',
    badge: 'Campana de Gauss',
    intuition:
      'La Normal queda determinada por (μ, σ) con E(X)=μ y Var(X)=σ². Tiene 2 puntos de inflexión en μ−σ y μ+σ (donde cambia la concavidad). Si μ crece la curva se corre a derecha; si σ crece se achata y expande (si σ disminuye se contrae y sube en el centro). Como P(X=a)=0 y cada (μ,σ) tendría su propia tabla, hacemos cambio de escala a Z.',
    whenToUse: [
      'Mediciones continuas naturales o industriales (tiempos de atención, vida útil de pilas, longitudes, sueldos).',
      'Justificar el efecto geométrico de μ y σ o usar la Regla Empírica (±1σ, ±2σ, ±3σ).',
    ],
    formulas: [
      {
        label: 'Parámetros, Puntos de Inflexión y Cambio de Escala Z',
        tex: String.raw`X \sim N(\mu, \sigma), \quad E(X)=\mu,\; \text{Var}(X)=\sigma^2, \quad \text{Inflexión: } \mu \pm \sigma, \quad Z = \frac{X-\mu}{\sigma} \sim N(0,1)`,
      },
      {
        label: 'Regla Empírica de cátedra UB y propiedad continua P(X=a)=0',
        tex: String.raw`P(X=a)=0, \qquad P(\mu\pm 1\sigma)\approx 68{,}26\% \;\mid\; \pm 2\sigma\approx 95{,}44\% \;\mid\; \pm 3\sigma\approx 99{,}74\%`,
      },
    ],
    examChecklist: [
      'Aclarar siempre si el segundo parámetro es el desvío σ o la varianza σ², y unificar unidades (ej. minutos a segundos en TP8 Ej. 3).',
      'Recordar que P(X=a) = 0 por ser variable continua: < y ≤ dan exactamente el mismo resultado.',
      'Bosquejar la campana indicando μ, los puntos de inflexión μ ± σ y sombrear el área pedida.',
    ],
    chairAlerts: [
      'TRAMPA MORTAL DE PARCIAL: Confundir σ² con σ o mezclar unidades (ej. "entre 2 y 3 minutos" con μ=130 seg, σ=45 seg → pasá a 120 y 180 seg).',
      'En TP8 Ej. 5 de la guía oficial figura respuesta 5,68%, pero el cálculo exacto para P(X < 65) con N(80; 10) es P(Z < −1,5) = 0,0668 = 6,68%.',
    ],
    calculatorPreset: {
      distribution: 'normal',
      label: 'Normal · TP8 Ej. 3 Ventanilla Banco (μ=130, σ=45)',
      normalMode: 'direct',
      mu: 130,
      sigma: 45,
      normalDirectMode: '<=',
      x: 100,
    },
    keywords: ['normal', 'puntos de inflexion', 'cambio de escala', 'z', 'regla empirica', 'varianza', 'tp8'],
    oralPitch:
      'La Normal N(μ, σ) es simétrica respecto de μ, con puntos de inflexión en μ ± σ: al variar μ la campana se traslada horizontalmente, y al crecer σ se achata y expande manteniendo área total 1. Como P(X=a)=0 y necesitaríamos infinitas tablas para cada par (μ, σ), aplicamos el cambio de escala Z = (X − μ)/σ para usar la tabla única N(0,1).',
    oralSteps: [
      'Defino la variable continua X con sus unidades y verifico si dieron σ o σ².',
      'Unifico unidades (ej. minutos a segundos) antes de estandarizar.',
      'Dibujo la campana centrada en μ (inflexiones en μ ± σ) y sombreo el área buscada.',
      'Aplico el cambio de escala Z = (X − μ)/σ (o Regla Empírica si es ±1σ, ±2σ, ±3σ).',
    ],
    oralFollowUps: [
      {
        question: '¿Qué efecto geométrico tienen μ y σ sobre la campana y por qué hacemos el cambio de escala Z?',
        answer:
          'Si μ crece la curva se corre a la derecha (si baja, a izquierda); si σ crece se achata y expande (si baja, se contrae y sube el pico). Hacemos Z = (X−μ)/σ para no necesitar una tabla distinta para cada combinación (μ, σ), llevando toda Normal a N(0, 1).',
      },
    ],
    sourcePages: [
      { file: 'teoria', page: 17, label: 'Pág. 17 · Normal: puntos de inflexión μ±σ, efecto μ/σ y cambio de escala Z' },
    ],
    tpExamples: [
      {
        id: 'tp8-ej3',
        code: 'TP8 · Ej. 3',
        title: 'Tiempo de atención en ventanilla de banco N(130 s; 45 s)',
        summary:
          'a.i) P(X<100)=0,2525; a.ii) entre 2 y 3 min = P(120<X<180) = 0,4547; b) 20% más rápido P(X<x)=0,20 → 92,13 s; c) 5% más lento P(X>x)=0,05 → 204 s.',
        formulaTex: String.raw`X\sim N(130;\,45),\quad P(120<X<180)=\Phi(1{,}11)-\Phi(-0{,}22)=0{,}4547`,
        page: 17,
      },
      {
        id: 'tp8-ej5',
        code: 'TP8 · Ej. 5',
        title: 'Vida útil de pilas N(80 hs; 10 hs) · Garantía',
        summary:
          'a) Fallan antes de 65 hs: P(X<65) = P(Z<−1,5) = 6,68%. b) Garantía para reemplazar como máximo el 5%: P(X<x₀) = 0,05 ⇒ z = −1,645 ⇒ x₀ ≈ 63,55 hs.',
        formulaTex: String.raw`P(X<65)=\Phi(-1{,}5)=0{,}0668\;(6{,}68\%), \qquad x_0 = 80 - 1{,}645\cdot 10 = 63{,}55\text{ hs}`,
        alertNote:
          'Nota de guía: en el impreso del TP figura Rta a) 5,68%, pero el valor exacto en tabla Z para z = −1,50 es 0,0668 (6,68%).',
        page: 18,
      },
    ],
    videoResources: [
      {
        title: '16.02 Normal - Búsqueda en tablas',
        url: 'https://www.youtube.com/watch?v=gcAirlQZLxE',
        youtubeId: 'gcAirlQZLxE',
      },
    ],
  },
  {
    id: 'cont-estandarizacion-inversa',
    blockId: 'modelos-continuos',
    title: 'Estandarización Z, Normal Inversa y Despeje de μ, σ',
    badge: 'Directo · Inverso · 2×2',
    intuition:
      'Cualquier Normal se traduce a Z ~ N(0, 1) mediante Z = (X − μ)/σ. En el problema inverso viajás desde una probabilidad acumulada q hasta z₀ y despejás x₀ = μ + z₀·σ; si desconocés μ y σ, armás un sistema 2×2 con dos cortes y dos probabilidades (como TP8 Ej. 12).',
    whenToUse: [
      'Directo: conocés μ, σ y x → buscás Φ(z).',
      'Inverso: conocés μ, σ y una cola o porcentaje (ej. hora límite de salida con 99% de probabilidad en TP8 Ej. 16).',
      'Despeje μ, σ: te dan dos cortes (ej. $4800 y $5400) con sus porcentajes (TP8 Ej. 12).',
    ],
    formulas: [
      {
        label: 'Directo e Inverso',
        tex: String.raw`\text{Directo: } Z = \frac{X - \mu}{\sigma} \qquad\mid\qquad \text{Inverso: } x_0 = \mu + z_0 \cdot \sigma \text{ con } \Phi(z_0) = q`,
      },
      {
        label: 'Despeje de parámetros (Sistema 2×2)',
        tex: String.raw`\begin{cases} x_1 = \mu + z_1 \sigma \\ x_2 = \mu + z_2 \sigma \end{cases} \implies \sigma = \frac{x_2 - x_1}{z_2 - z_1}, \quad \mu = x_1 - z_1 \sigma`,
      },
    ],
    examChecklist: [
      'En Directo, convertí P(a ≤ X ≤ b) = Φ(z₂) − Φ(z₁).',
      'En Inverso, traducí primero el enunciado a probabilidad acumulada a IZQUIERDA q = P(X ≤ x₀) antes de buscar z₀.',
      'En Despeje 2×2, verificá el signo de z₁ y z₂ (negativo si el área a izquierda es < 0,5, positivo si es > 0,5) y chequeá que σ > 0.',
    ],
    chairAlerts: [
      'Para un intervalo simétrico central del 95%, el área a la izquierda del límite superior NO es 0,95 sino 0,975 (queda 2,5% en cada cola).',
      'Si el ejercicio da una probabilidad "mayor que x" (como "15,87% gana más de $5400"), pasá primero a cola izquierda 1 − 0,1587 = 0,8413 ⇒ z = +1,00.',
    ],
    calculatorPreset: {
      distribution: 'normal',
      label: 'Despeje μ y σ (TP8 Ej. 12: $4800 y $5400)',
      normalMode: 'solve',
      solveX1: 4800,
      solveP1: 0.3085,
      solveType1: 'left',
      solveX2: 5400,
      solveP2: 0.1587,
      solveType2: 'right',
    },
    keywords: ['estandarizacion', 'z', 'inversa', 'despeje', 'mu', 'sigma', 'sistema', 'tp8'],
    oralPitch:
      'Al estandarizar llevamos X ~ N(μ, σ) a Z ~ N(0, 1), donde Z mide a cuántos desvíos de la media se encuentra X. En el camino inverso convertimos la condición del problema en un área acumulada a izquierda q = Φ(z₀) para despejar x₀ = μ + z₀σ; y si tanto μ como σ son incógnitas, planteamos un sistema lineal de dos ecuaciones con dos valores críticos z₁ y z₂.',
    oralSteps: [
      'Directo: verifico σ en la misma unidad, calculo z = (x − μ)/σ y leo Φ(z).',
      'Inverso: traduzco la cola o porcentaje a probabilidad acumulada a izquierda q = P(X ≤ x₀).',
      'Ubico z₀ en tabla (si q < 0,5 → z₀ < 0) y calculo x₀ = μ + z₀·σ.',
      'Despeje μ, σ: resuelvo x₁ = μ + z₁σ y x₂ = μ + z₂σ restando ambas ecuaciones para obtener σ y luego μ.',
    ],
    oralFollowUps: [
      {
        question: 'Si te piden el intervalo central simétrico que concentra el 90% de los casos, ¿qué área buscás en la tabla de Z?',
        answer:
          'Como queda 10% repartido en dos colas (5% a izquierda y 5% a derecha), el límite superior acumula 0,90 + 0,05 = 0,95 a su izquierda (z ≈ +1,645), y el inferior −1,645.',
      },
    ],
    sourcePages: [
      { file: 'teoria', page: 17, label: 'Pág. 17 · Cambio de escala Z en Normal' },
    ],
    tpExamples: [
      {
        id: 'tp8-ej12',
        code: 'TP8 · Ej. 12',
        title: 'Ingresos de ejecutivos metalúrgicos · Despeje de μ y σ',
        summary:
          'P(X < 4800) = 30,85% (z₁ = −0,50) y P(X > 5400) = 15,87% ⇒ P(X ≤ 5400) = 84,13% (z₂ = +1,00). Resolviendo el sistema 2×2: σ = (5400−4800)/(1−(−0,5)) = $400 y μ = $5000.',
        formulaTex: String.raw`\begin{cases} 4800 = \mu - 0{,}5\sigma \\ 5400 = \mu + 1{,}0\sigma \end{cases} \implies \sigma = \$400,\quad \mu = \$5000`,
        page: 19,
      },
      {
        id: 'tp8-ej16',
        code: 'TP8 · Ej. 16',
        title: 'Viaje en colectivo N(20 min; 5 min) · Hora de salida',
        summary:
          'Llegar a las 20:30 con 99% de probabilidad: P(X ≤ t) = 0,99 ⇒ z = 2,326 ⇒ t_max = 20 + 2,326·5 = 31,6 min. Restando 32 min a las 20:30 hs → salir a las 19:58 hs.',
        formulaTex: String.raw`t_{\max} = 20 + 2{,}326 \cdot 5 = 31{,}6\text{ min} \implies 20{:}30 - 32\text{ min} = 19{:}58\text{ hs}`,
        page: 20,
      },
    ],
    videoResources: [
      {
        title: '16.02 Normal - Búsqueda en tablas',
        url: 'https://www.youtube.com/watch?v=gcAirlQZLxE',
        youtubeId: 'gcAirlQZLxE',
      },
    ],
  },

  // ================= BLOQUE 6: MODELOS COMBINADOS (ESTRELLA DEL FINAL) =================
  {
    id: 'comb-normal-binomial',
    blockId: 'modelos-combinados',
    title: 'Normal → Binomial (2 Etapas)',
    badge: 'Estrella del Final',
    intuition:
      'Primero estudiás UNA unidad continua (su peso, diámetro o duración sigue Normal) para averiguar qué proporción p de la producción cumple o falla. Después, en esa proporción p apoyás una Binomial sobre n unidades elegidas al azar.',
    whenToUse: [
      'El inciso a) habla de una magnitud continua Normal y el inciso b) toma una muestra de n unidades independientes ("en un lote de 10 bolsas, prob. de que al menos 2...").',
    ],
    formulas: [
      {
        label: 'Encadenamiento Etapa 1 (Normal) → Etapa 2 (Binomial)',
        tex: String.raw`\text{Etapa 1: } X \sim N(\mu, \sigma) \implies p = P(X \in \text{criterio}) \quad\longrightarrow\quad \text{Etapa 2: } Y \sim B(n, p)`,
      },
    ],
    examChecklist: [
      'Definí DOS variables distintas con letras distintas: X (continua, 1 unidad) e Y (discreta, cantidad sobre n).',
      'Calculá p con al menos 4 decimales exactos en Etapa 1 antes de pasar a Y ~ B(n, p).',
      'Chequeá el operador de Etapa 2 ("al menos 2" = Y ≥ 2; "a lo sumo 1" = Y ≤ 1).',
    ],
    chairAlerts: [
      'No confundas X con Y: la media de X está en gramos/horas, mientras que Y cuenta unidades enteras de 0 a n.',
    ],
    calculatorPreset: {
      distribution: 'normal',
      label: 'Etapa 1 Normal → luego Encadenar a Binomial',
      normalMode: 'direct',
      mu: 500,
      sigma: 12,
      normalDirectMode: '<=',
      x: 485,
    },
    keywords: ['combinado', 'normal a binomial', '2 etapas', 'encadenado'],
    oralPitch:
      'Este problema encadena dos experimentos en niveles distintos: en la Etapa 1 se analiza una unidad individual cuya medición continua sigue una Normal para calcular la probabilidad p de que cumpla (o falle) cierto umbral; en la Etapa 2 se toman n unidades independientes y se cuenta cuántas cumplen mediante una Binomial B(n, p).',
    oralSteps: [
      'Defino X (variable continua de 1 unidad) con modelo Normal N(μ, σ).',
      'Estandarizo y calculo p = P(X ∈ condición de éxito/falla) con 4 decimales.',
      'Defino una NUEVA variable discreta Y = cantidad de unidades que cumplen en n ensayos.',
      'Planteo Y ~ B(n, p) asumiendo independencia y calculo la probabilidad final sobre Y.',
    ],
    oralFollowUps: [
      {
        question: '¿Por qué no puedo resolver todo junto con una sola Normal en lugar de pasar a Binomial?',
        answer:
          'Porque en la segunda etapa no estás sumando ni promediando los pesos continuos, sino contando cuántas unidades discretas (0, 1, ..., n) superaron un corte binario (cumple/no cumple).',
      },
    ],
  },
  {
    id: 'comb-poisson-binomial',
    blockId: 'modelos-combinados',
    title: 'Poisson → Binomial (2 Etapas)',
    badge: 'Estrella del Final',
    intuition:
      'Etapa 1 mide si UNA ventana (un día, un servidor, un m²) cumple una condición de conteo Poisson y te devuelve la probabilidad p. Etapa 2 repite ese experimento en n ventanas independientes (ej. 7 días o 5 servidores) con Binomial.',
    whenToUse: [
      'Te dan una tasa promedio por intervalo (Poisson) y luego preguntan en cuántos de n intervalos independientes ocurre cierto suceso.',
    ],
    formulas: [
      {
        label: 'Encadenamiento Etapa 1 (Poisson) → Etapa 2 (Binomial)',
        tex: String.raw`\text{Etapa 1: } X \sim \text{Pois}(\lambda) \implies p = P(X \in \text{criterio}) \quad\longrightarrow\quad \text{Etapa 2: } Y \sim B(n, p)`,
      },
    ],
    examChecklist: [
      'Asegurate de ajustar λ primero a la duración de UN bloque elemental de Etapa 1.',
      'Definí X = eventos en 1 bloque, luego Y = cantidad de bloques de n que cumplen el criterio.',
    ],
    chairAlerts: [
      'Distinguí si piden "total de eventos en 7 días" (Poisson con λ_nuevo = 7·λ) vs "en exactamente 3 de los 7 días hubo ≥2 eventos" (Poisson → Binomial).',
    ],
    calculatorPreset: {
      distribution: 'poisson',
      label: 'Etapa 1 Poisson (λ=1.5, X ≥ 2) → Encadenar a Binomial',
      lambda: 1.5,
      operator: '>=',
      x: 2,
    },
    keywords: ['combinado', 'poisson a binomial', '2 etapas', 'intervalos'],
    oralPitch:
      'En Poisson → Binomial el conteo elemental de un bloque temporal o espacial sigue Poisson(λ) y determina la probabilidad p de que ese bloque cumpla una condición (por ejemplo, "día colapsado"). Luego, la segunda etapa cuenta en cuántos de n bloques independientes se verificó esa condición mediante Y ~ B(n, p).',
    oralSteps: [
      'Ajusto λ al tamaño de UN bloque elemental y defino X ~ P(λ).',
      'Calculo p = P(X ∈ criterio del bloque) en Etapa 1.',
      'Defino Y = cantidad de bloques de los n observados que cumplen el criterio.',
      'Planteo Y ~ B(n, p) y evalúo la probabilidad sobre Y.',
    ],
    oralFollowUps: [
      {
        question: '¿Cómo diferenciás si 7 días seguidos se resuelven escalando λ por 7 o usando Poisson → Binomial?',
        answer:
          'Si preguntan por el total acumulado de eventos en toda la semana ("más de 10 fallas en 7 días"), es una única Poisson con λ_semana = 7·λ_día. Si imponen una condición día por día ("en al menos 3 de los 7 días hubo más de 2 fallas"), es Poisson para 1 día → Binomial con n = 7.',
      },
    ],
  },
  {
    id: 'comb-binomial-binomial',
    blockId: 'modelos-combinados',
    title: 'Binomial → Binomial (2 Etapas)',
    badge: 'Estrella del Final',
    intuition:
      'Es el clásico problema de "cajas que contienen sobres/piezas": la Etapa 1 evalúa qué probabilidad p′ tiene UNA caja de ser aceptada/rechazada según sus n₁ ítems; la Etapa 2 evalúa m cajas independientes con p′.',
    whenToUse: [
      'Hay jerarquía de empaque: primero inspeccionás n₁ unidades dentro de 1 paquete, y después comprás/revisás m paquetes.',
    ],
    formulas: [
      {
        label: 'Encadenamiento Etapa 1 (Binomial) → Etapa 2 (Binomial)',
        tex: String.raw`\text{Etapa 1: } X \sim B(n_1, p) \implies p' = P(X \in \text{criterio}) \quad\longrightarrow\quad \text{Etapa 2: } Y \sim B(m, p')`,
      },
    ],
    examChecklist: [
      'Separar n₁ (ítems por paquete) de m (cantidad de paquetes).',
      'Verificar que el éxito de Etapa 2 ("paquete rechazado/aceptado") coincida exactamente con la probabilidad p′ calculada en Etapa 1.',
    ],
    chairAlerts: [
      'NUNCA multipliques n₁ · m para hacer una única Binomial: el criterio de aceptación se evalúa paquete por paquete.',
    ],
    calculatorPreset: {
      distribution: 'binomial',
      label: 'Etapa 1 Binomial (n=6, p=0.15, X ≥ 2) → Encadenar a Binomial',
      n: 6,
      p: 0.15,
      operator: '>=',
      x: 2,
    },
    keywords: ['combinado', 'binomial a binomial', 'cajas', 'paquetes', '2 etapas'],
    oralPitch:
      'Aparece cuando hay dos niveles de agrupamiento (por ejemplo, ítems dentro de cajas y lotes de cajas). La primera Binomial evalúa n₁ ítems para obtener la probabilidad p\' de que una caja completa cumpla la regla de aceptación o rechazo, y la segunda Binomial usa ese p\' sobre m cajas independientes.',
    oralSteps: [
      'Separo n₁ (ítems por caja) de m (cantidad de cajas).',
      'Etapa 1: defino X ~ B(n₁, p) y calculo p\' = P(una caja cumpla el criterio).',
      'Etapa 2: defino Y = cantidad de cajas que cumplen sobre m → Y ~ B(m, p\').',
      'Calculo la probabilidad final sobre Y.',
    ],
    oralFollowUps: [
      {
        question: '¿Por qué es incorrecto juntar todo en una Binomial de tamaño n₁ · m?',
        answer:
          'Porque el evento de interés se decide caja por caja (por ejemplo, "caja rechazada si tiene ≥ 2 fallas"), no sobre el total mezclado de piezas; dos fallas en cajas distintas no rechazan una caja si el umbral era 2 por caja.',
      },
    ],
  },
  {
    id: 'comb-normal-bayes',
    blockId: 'modelos-combinados',
    title: 'Normal → Bayes (2 Etapas)',
    badge: 'Estrella del Final',
    intuition:
      'Tenés varias máquinas o proveedores (causas Cᵢ), pero el enunciado NO te da directamente "el 3% falla": te da la distribución Normal N(μᵢ, σᵢ) de cada máquina y un límite de tolerancia. Con la Normal fabricás P(E | Cᵢ) y luego resolvés Bayes.',
    whenToUse: [
      'Varias líneas de producción/orígenes con pesos de producción P(Cᵢ), cada una con su propia Normal, y una pregunta inversa tras observar rechazo/aceptación.',
    ],
    formulas: [
      {
        label: 'Etapa 1 (Normal por causa) → Etapa 2 (Prob. Total + Bayes)',
        tex: String.raw`p_i = P(E \mid C_i) = P(X_i \notin [\text{tolerancia}]), \qquad P(C_j \mid E) = \frac{P(C_j)\,p_j}{\sum_i P(C_i)\,p_i}`,
      },
    ],
    examChecklist: [
      'Definí las causas Cᵢ, el efecto E (ej. "pieza rechazada") y cada variable continua Xᵢ.',
      'Calculá por separado p₁ = P(E|C₁), p₂ = P(E|C₂), ... usando Z de cada máquina.',
      'Dibujá el árbol con P(Cᵢ) y los pᵢ recién hallados, y recién ahí aplicá Probabilidad Total + Bayes.',
    ],
    chairAlerts: [
      'Un error típico es invertir las ramas: la Normal te da P(Efecto | Causa), NO P(Causa | Efecto).',
    ],
    calculatorPreset: {
      distribution: 'normal',
      label: 'Etapa 1 Normal (Torno A: μ=100, σ=4, X ≥ 106)',
      normalMode: 'direct',
      mu: 100,
      sigma: 4,
      normalDirectMode: '>=',
      x: 106,
    },
    keywords: ['combinado', 'normal a bayes', 'maquinas', 'tolerancia', '2 etapas'],
    oralPitch:
      'Aquí la probabilidad de falla P(E | Cᵢ) de cada máquina o proveedor no viene dada como porcentaje directo, sino que se deduce a partir de su propia distribución Normal frente a las especificaciones de tolerancia. Una vez obtenidas esas verosimilitudes en Etapa 1, se arma el árbol habitual y se aplica Probabilidad Total y Bayes.',
    oralSteps: [
      'Defino causas Cᵢ (con sus pesos a priori P(Cᵢ)) y el suceso de rechazo/aceptación E.',
      'Etapa 1: para cada causa i, estandarizo Xᵢ ~ N(μᵢ, σᵢ) para hallar pᵢ = P(E | Cᵢ).',
      'Etapa 2: dibujo el árbol con P(Cᵢ) y pᵢ, y calculo P(E) por Probabilidad Total.',
      'Aplico Bayes para obtener la probabilidad a posteriori P(Cⱼ | E).',
    ],
    oralFollowUps: [
      {
        question: '¿Qué dirección probabilística tienen los resultados que obtenés al evaluar cada Normal?',
        answer:
          'Cada Normal describe la producción condicionada a una máquina específica, por eso te da P(Efecto | Causa) = P(E | Cᵢ) (la segunda rama del árbol), nunca P(Cᵢ | E).',
      },
    ],
  },
  {
    id: 'comb-condicional-discretas',
    blockId: 'modelos-combinados',
    title: 'Condicional sobre Discretas P(A | B)',
    badge: 'Trampa Mortal',
    intuition:
      'Cuando te piden una probabilidad condicional sobre Binomial, Poisson o Hipergeométrica (ej. "sabiendo que al menos hubo 1 falla, prob. de que haya más de 2"), estás condicionando sobre un evento B del mismo experimento.',
    whenToUse: [
      'Aparece "sabiendo que", "dado que", "si ocurrió al menos..." dentro de un ejercicio Binomial, Poisson o Hipergeométrico.',
    ],
    formulas: [
      {
        label: 'Definición exacta sobre el soporte discreto',
        tex: String.raw`P(A \mid B) = \frac{P(A \cap B)}{P(B)} = \frac{\sum_{k \in A \cap B} P(X = k)}{\sum_{k \in B} P(X = k)}`,
      },
    ],
    examChecklist: [
      'Escribí explícitamente el conjunto de enteros que cumple A, el que cumple B y su intersección A ∩ B.',
      'Calculá P(A ∩ B) y P(B) sobre la MISMA distribución original sin cambiar n ni λ.',
      'Verificá que P(A | B) ≥ P(A ∩ B) siempre (porque dividís por P(B) ≤ 1).',
    ],
    chairAlerts: [
      'TRAMPA MORTAL UB: En Binomial B(n, p), si te dicen "sabiendo que hubo al menos 1 éxito", ¡NO achiques n a n−1! No sabés en qué ensayo ocurrió el éxito. Usá P(A∩B)/P(B).',
      '(La única vez que se achica N, M, n es en Hipergeométrica cuando te dan una extracción ordenada conocida, ej. "la primera bolilla extraída fue roja").',
    ],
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
    keywords: ['condicional', 'discretas', 'binomial', 'poisson', 'achicar n', 'interseccion'],
    oralPitch:
      'Cuando un problema discreto pregunta la probabilidad de un evento A sabiendo que se cumplió una condición B sobre la misma variable aleatoria X, se aplica directamente la definición P(A | B) = P(A ∩ B) / P(B) sobre el soporte entero original, sin alterar los parámetros del modelo.',
    oralSteps: [
      'Identifico el modelo completo original de X (Binomial, Poisson o Hipergeométrica).',
      'Listo exactamente los enteros de A, de B y de su intersección A ∩ B.',
      'Calculo P(A ∩ B) y P(B) con la misma distribución sin modificar n ni λ.',
      'Divido P(A ∩ B) / P(B) y verifico que el resultado supere o iguale a P(A ∩ B).',
    ],
    oralFollowUps: [
      {
        question: '¿Por qué está mal bajar n en una Binomial cuando dicen "sabiendo que hubo al menos 2 éxitos", pero sí se puede reducir N, M, n en una Hipergeométrica si dicen "las 2 primeras fueron rojas"?',
        answer:
          'Porque "al menos 2 éxitos en n = 10" no fija ni cuántos fueron (pudieron ser 2, 3, ..., 10) ni en qué posición salieron, de modo que las combinaciones del espacio muestral no equivalen a B(n−2, p). En cambio, fijar el resultado exacto de las primeras extracciones ordenadas en una urna sin reposición determina exactamente cuántas bolillas quedan de cada clase para las extracciones restantes.',
      },
    ],
  },
];
