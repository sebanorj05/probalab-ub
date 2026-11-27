import type { CalculatorPreset } from '../types/proba';

// ============================================================================
// 1. RADAR DE MODELOS (SPEEDRUN — 24 micro-enunciados estilo final UB)
// ============================================================================

export interface ModelRadarOption {
  id: string;
  label: string;
}

export interface ModelRadarQuestion {
  id: string;
  topicTag: string;
  prompt: string;
  options: ModelRadarOption[];
  correctId: string;
  keyClue: string;
  formulaTex: string;
  explanation: string;
}

export const MODEL_RADAR_QUESTIONS: ModelRadarQuestion[] = [
  {
    id: 'mr-01',
    topicTag: 'Figuritas',
    prompt:
      'Un álbum trae 50 figuritas distintas. Comprás un paquete con 5 figuritas distintas elegidas al azar de una caja de 50 (sin repetidas en el sobre), donde 12 son doradas. ¿Probabilidad de que te toquen exactamente 2 doradas?',
    options: [
      { id: 'hg', label: 'Hipergeométrica H(N=50, M=12, n=5)' },
      { id: 'bin', label: 'Binomial B(n=5, p=12/50)' },
      { id: 'poi', label: 'Poisson(λ = 1.2)' },
      { id: 'hg_multi', label: 'Hipergeométrica Multivariada' },
    ],
    correctId: 'hg',
    keyClue: 'Muestra sin reposición (no hay repetidas) sobre población finita N=50.',
    formulaTex: String.raw`X \sim H(N=50,\, M=12,\, n=5), \quad P(X=2)=\frac{\binom{12}{2}\binom{38}{3}}{\binom{50}{5}}`,
    explanation:
      'Como el sobre no trae repetidas y la población es finita (N=50), las extracciones son dependientes sin reposición: corresponde Hipergeométrica.',
  },
  {
    id: 'mr-02',
    topicTag: 'Figuritas (2 etapas)',
    prompt:
      'En sobres cerrados, la probabilidad de que un sobre traiga al menos una figurita brillante es 0.18 de forma independiente. Si comprás 8 sobres, ¿probabilidad de conseguir brillantes en al menos 2 sobres?',
    options: [
      { id: 'bin', label: 'Binomial B(n=8, p=0.18)' },
      { id: 'hg', label: 'Hipergeométrica H(N=8, M=2, n=2)' },
      { id: 'poi', label: 'Poisson(λ = 1.44)' },
      { id: 'norm', label: 'Normal(μ=1.44, σ=1.09)' },
    ],
    correctId: 'bin',
    keyClue: 'n=8 ensayos independientes con probabilidad constante p=0.18.',
    formulaTex: String.raw`Y \sim B(n=8,\, p=0.18), \quad P(Y \ge 2) = 1 - P(Y \le 1)`,
    explanation:
      'Contás cuántos sobres (de 8 independientes) cumplen el éxito con probabilidad fija p=0.18: Binomial clásica.',
  },
  {
    id: 'mr-03',
    topicTag: 'Pan dulce',
    prompt:
      'Una masa artesanal lleva en promedio 18 frutas abrillantadas por kilo, distribuidas al azar. Horneás un pan dulce de 500 g. ¿Probabilidad de que tenga más de 10 frutas?',
    options: [
      { id: 'poi', label: 'Poisson con λ ajustado (λ = 9)' },
      { id: 'bin', label: 'Binomial B(n=18, p=0.5)' },
      { id: 'norm', label: 'Normal(μ=9, σ=3)' },
      { id: 'hg', label: 'Hipergeométrica H(N=18, M=9, n=10)' },
    ],
    correctId: 'poi',
    keyClue: 'Conteo en un soporte continuo (masa/peso) y regla de tres para λ.',
    formulaTex: String.raw`X \sim \text{Poisson}(\lambda = 18 \cdot 0.5 = 9), \quad P(X > 10) = 1 - P(X \le 10)`,
    explanation:
      'Eventos puntuales en un medio continuo (gramos de masa): usás Poisson y ajustás λ por regla de tres de 1000 g a 500 g.',
  },
  {
    id: 'mr-04',
    topicTag: 'Call center',
    prompt:
      'Un call center recibe en promedio 24 llamadas por hora según un proceso de Poisson. ¿Cuál es la probabilidad de recibir exactamente 3 llamadas en un lapso de 10 minutos?',
    options: [
      { id: 'poi', label: 'Poisson(λ = 4)' },
      { id: 'poi_raw', label: 'Poisson(λ = 24)' },
      { id: 'bin', label: 'Binomial B(n=10, p=0.4)' },
      { id: 'norm', label: 'Normal(μ=4, σ=2)' },
    ],
    correctId: 'poi',
    keyClue: 'Proceso de Poisson reescalado de 60 min a 10 min (λ = 24 · 10/60 = 4).',
    formulaTex: String.raw`X \sim \text{Poisson}(\lambda = 4), \quad P(X=3) = \frac{e^{-4} 4^3}{3!}`,
    explanation:
      'En Poisson el parámetro λ es proporcional al intervalo de tiempo: 10 minutos es 1/6 de hora, por lo tanto λ = 24/6 = 4.',
  },
  {
    id: 'mr-05',
    topicTag: 'Limoneros (Combinado)',
    prompt:
      'El diámetro de los limones de una quinta sigue una Normal con μ = 6.2 cm y σ = 0.4 cm. Se descarta todo limón menor a 5.5 cm. Si armás una bolsa de 12 limones al azar, ¿probabilidad de que haya como máximo 1 descartado?',
    options: [
      { id: 'norm_bin', label: 'Combinado: Normal → Binomial' },
      { id: 'norm_only', label: 'Normal directa únicamente' },
      { id: 'poi_bin', label: 'Combinado: Poisson → Binomial' },
      { id: 'hg', label: 'Hipergeométrica H(N=12, M=1, n=5)' },
    ],
    correctId: 'norm_bin',
    keyClue: 'Etapa 1: variable continua (diámetro Normal) define p; Etapa 2: conteo en n=12.',
    formulaTex: String.raw`p = P(X < 5.5) \text{ con } X \sim N(6.2,\,0.4) \;\Rightarrow\; Y \sim B(12,\, p),\; P(Y \le 1)`,
    explanation:
      'Primero hallás la probabilidad p de descarte con la Normal y luego esa p alimenta una Binomial de n=12 limones.',
  },
  {
    id: 'mr-06',
    topicTag: 'Sobres de examen',
    prompt:
      'Una mesa tiene 15 sobres de examen: 6 de Tema A, 5 de Tema B y 4 de Tema C. Un docente saca 4 sobres sin reposición. ¿Probabilidad de que salgan exactamente 2 de Tema A, 1 de Tema B y 1 de Tema C?',
    options: [
      { id: 'hg_multi', label: 'Hipergeométrica Multivariada' },
      { id: 'hg_simple', label: 'Hipergeométrica Clásica (2 categorías)' },
      { id: 'bin', label: 'Binomial B(n=4, p=6/15)' },
      { id: 'bayes', label: 'Teorema de Bayes' },
    ],
    correctId: 'hg_multi',
    keyClue: 'Extracción sin reposición con 3 categorías simultáneas.',
    formulaTex: String.raw`P(2,1,1) = \frac{\binom{6}{2}\binom{5}{1}\binom{4}{1}}{\binom{15}{4}}`,
    explanation:
      'Cuando muestrás sin reposición y contás frecuencias de 3 o más clases a la vez, aplicás Hipergeométrica Multivariada.',
  },
  {
    id: 'mr-07',
    topicTag: 'Máquinas defectuosas',
    prompt:
      'Una fábrica tiene 3 máquinas: M1 produce el 50% (2% de fallas), M2 el 30% (4% de fallas) y M3 el 20% (5% de fallas). Elegís una pieza al azar y resulta defectuosa. ¿Probabilidad de que provenga de M2?',
    options: [
      { id: 'bayes', label: 'Teorema de Bayes (3 causas)' },
      { id: 'bin', label: 'Binomial B(n=3, p=0.04)' },
      { id: 'hg', label: 'Hipergeométrica' },
      { id: 'poi', label: 'Poisson(λ = 0.04)' },
    ],
    correctId: 'bayes',
    keyClue: 'Partición del espacio muestral (M1, M2, M3) y probabilidad a posteriori dado el defecto.',
    formulaTex: String.raw`P(M_2 \mid D) = \frac{P(M_2)P(D\mid M_2)}{\sum_{i=1}^3 P(M_i)P(D\mid M_i)}`,
    explanation:
      'Conocés las causas posibles y sus tasas de falla, y observás el efecto (defectuosa). Invertís la condicional con Bayes.',
  },
  {
    id: 'mr-08',
    topicTag: 'Bandejas de fiambre',
    prompt:
      'El peso de las bandejas de jamón sigue una distribución Normal con media 250 g y varianza 64 g². ¿Por encima de qué peso se ubica el 10% de las bandejas más pesadas?',
    options: [
      { id: 'norm_inv', label: 'Normal Inversa (P90, cola derecha 10%)' },
      { id: 'norm_dir', label: 'Normal Directa P(X ≤ 250)' },
      { id: 'norm_solve', label: 'Despeje de parámetros μ y σ' },
      { id: 'bin', label: 'Binomial B(n=10, p=0.10)' },
    ],
    correctId: 'norm_inv',
    keyClue: 'Te dan la probabilidad (10% superior → P90) y te piden el valor x₀ en gramos (ojo: σ = √64 = 8).',
    formulaTex: String.raw`P(X > x_0) = 0.10 \iff \Phi\!\left(\frac{x_0 - 250}{8}\right) = 0.90 \;\Rightarrow\; z = 1.2816`,
    explanation:
      'Buscás un cuantil a partir de un área: es Normal Inversa. Además recordá sacar raíz cuadrada a la varianza: σ = √64 = 8 g.',
  },
  {
    id: 'mr-09',
    topicTag: 'Bolsas de café',
    prompt:
      'En una envasadora de café (Normal), sabés que el 15% de las bolsas pesa menos de 490 g y el 5% pesa más de 515 g. Te piden calcular μ y σ.',
    options: [
      { id: 'norm_solve', label: 'Normal: Despeje de μ y σ (sistema 2×2)' },
      { id: 'norm_inv', label: 'Normal Inversa simple' },
      { id: 'desc', label: 'Estadística Descriptiva (Sturges)' },
      { id: 'bayes', label: 'Teorema de Bayes' },
    ],
    correctId: 'norm_solve',
    keyClue: 'Dos pares (x₁, p₁) y (x₂, p₂) permiten estandarizar dos ecuaciones lineales en μ y σ.',
    formulaTex: String.raw`\begin{cases} 490 = \mu + z_{0.15}\,\sigma \\ 515 = \mu + z_{0.95}\,\sigma \end{cases}`,
    explanation:
      'Con dos puntos y sus probabilidades acumuladas planteás dos ecuaciones z = (x − μ)/σ y despejás μ y σ.',
  },
  {
    id: 'mr-10',
    topicTag: 'Operarios',
    prompt:
      'Un lote de 24 planillas fue cargado por un operario, y exactamente 4 tienen error. Revisás 6 planillas sin reposición. Sabiendo que encontraste al menos 1 con error, ¿probabilidad de que haya exactamente 2 con error?',
    options: [
      { id: 'hg_cond', label: 'Hipergeométrica + Condicional P(A | B)' },
      { id: 'bin_cond', label: 'Binomial B(n=6, p=4/24)' },
      { id: 'hg_reduce', label: 'Hipergeométrica clásica directa sin condición' },
      { id: 'poi', label: 'Poisson(λ = 1)' },
    ],
    correctId: 'hg_cond',
    keyClue: 'Sin reposición (N=24, M=4, n=6) y restricción "sabiendo que X ≥ 1".',
    formulaTex: String.raw`X \sim H(24,4,6), \quad P(X=2 \mid X \ge 1) = \frac{P(X=2)}{1 - P(X=0)}`,
    explanation:
      'Es muestreo sin reposición con una condición sobre el mismo conteo: planteás P(A∩B)/P(B) usando la PMF Hipergeométrica.',
  },
  {
    id: 'mr-11',
    topicTag: 'Tornillos (Combinado)',
    prompt:
      'Una fábrica produce tornillos con 4% de defectuosos de forma independiente y los empaqueta en cajas de 10. Si comprás 6 cajas, ¿probabilidad de que exactamente 2 cajas tengan algún tornillo defectuoso?',
    options: [
      { id: 'bin_bin', label: 'Combinado: Binomial → Binomial' },
      { id: 'hg_bin', label: 'Hipergeométrica → Binomial' },
      { id: 'bin_simple', label: 'Binomial única B(n=60, p=0.04)' },
      { id: 'poi', label: 'Poisson(λ = 2.4)' },
    ],
    correctId: 'bin_bin',
    keyClue: 'Etapa 1: probabilidad de falla en 1 caja (10 tornillos); Etapa 2: cantidad de cajas falladas entre 6.',
    formulaTex: String.raw`p_{\text{caja}} = P(X \ge 1) = 1 - 0.96^{10}, \quad Y \sim B(6,\, p_{\text{caja}})`,
    explanation:
      'No podés juntar todo en B(60, 0.04) porque el evento pregunta por "cajas con al menos 1 falla". Se encadenan dos Binomiales.',
  },
  {
    id: 'mr-12',
    topicTag: 'Vacunados',
    prompt:
      'Una tabla 2×2 clasifica a 400 pacientes según si recibieron la vacuna (Sí/No) y si contrajeron gripe (Sí/No). Te preguntan si estar vacunado es independiente de contraer gripe y cuánto vale P(Gripe | Vacuna).',
    options: [
      { id: 'cont2x2', label: 'Tabla de Contingencia 2×2 (Condicional e Independencia)' },
      { id: 'hg_multi', label: 'Hipergeométrica Multivariada' },
      { id: 'poi', label: 'Poisson de dos parámetros' },
      { id: 'norm', label: 'Normal Bivariada' },
    ],
    correctId: 'cont2x2',
    keyClue: 'Frecuencias conjuntas en 2×2: comparás P(A∩B) vs P(A)·P(B) y distinguís P(A|B) de P(B|A).',
    formulaTex: String.raw`P(G \mid V) = \frac{P(G \cap V)}{P(V)}, \quad \text{Indep.} \iff P(G \cap V) = P(G)P(V)`,
    explanation:
      'Es el clásico análisis de tabla 2×2 de cátedra: permite chequear independencia y evitar la falacia de condicional inversa.',
  },
  {
    id: 'mr-13',
    topicTag: 'Servidores (Combinado)',
    prompt:
      'Un servidor sufre microcortes según Poisson a razón de 0.8 por día. Un día se considera "crítico" si tiene 2 o más microcortes. En una semana de 7 días independientes, ¿probabilidad de tener a lo sumo 2 días críticos?',
    options: [
      { id: 'poi_bin', label: 'Combinado: Poisson → Binomial' },
      { id: 'poi_only', label: 'Poisson con λ = 5.6' },
      { id: 'bin_only', label: 'Binomial B(n=7, p=0.8)' },
      { id: 'norm_bin', label: 'Normal → Binomial' },
    ],
    correctId: 'poi_bin',
    keyClue: 'Etapa 1: día crítico vía Poisson(0.8); Etapa 2: cantidad de días críticos en n=7.',
    formulaTex: String.raw`p = P(X \ge 2 \mid \lambda=0.8) \;\Rightarrow\; Y \sim B(7,\, p),\; P(Y \le 2)`,
    explanation:
      'Cada día es un ensayo de Bernoulli cuyo éxito "día crítico" tiene probabilidad p calculada por Poisson.',
  },
  {
    id: 'mr-14',
    topicTag: 'Normal → Bayes',
    prompt:
      'Dos líneas (L1 hace el 60%, L2 el 40%) envasan aceite. L1 tiene μ=1000 ml, σ=10 ml y L2 tiene μ=995 ml, σ=15 ml. Una botella pesa menos de 980 ml. ¿Probabilidad de que sea de L2?',
    options: [
      { id: 'norm_bayes', label: 'Combinado: Normal → Bayes' },
      { id: 'norm_bin', label: 'Normal → Binomial' },
      { id: 'bayes_only', label: 'Tabla 2×2 directa' },
      { id: 'desc', label: 'Descriptiva (medidas de posición)' },
    ],
    correctId: 'norm_bayes',
    keyClue: 'Las verosimilitudes P(E | L₁) y P(E | L₂) salen de dos Normales y luego aplicás Bayes.',
    formulaTex: String.raw`P(L_2 \mid X<980) = \frac{0.40 \cdot P(X_2 < 980)}{0.60 \cdot P(X_1 < 980) + 0.40 \cdot P(X_2 < 980)}`,
    explanation:
      'Primero calculás las áreas de cola izquierda en cada Normal y después actualizás las probabilidades a priori con Bayes.',
  },
  {
    id: 'mr-15',
    topicTag: 'Descriptiva (CV)',
    prompt:
      'Tenés una muestra de 30 tiempos de entrega en minutos. Te piden armar la tabla de intervalos con regla de Sturges, calcular el Coeficiente de Variación y decidir si la muestra es homogénea.',
    options: [
      { id: 'desc', label: 'Estadística Descriptiva (Sturges + CV + Box-Plot)' },
      { id: 'norm', label: 'Distribución Normal directa' },
      { id: 'poi', label: 'Poisson(λ = x̄)' },
      { id: 'hg', label: 'Hipergeométrica' },
    ],
    correctId: 'desc',
    keyClue: 'Datos muestrales empíricos, intervalos por Sturges y criterio CV < 20% para homogeneidad.',
    formulaTex: String.raw`k \approx \text{round}(1 + 3.322 \log_{10} n), \quad CV = \frac{s}{\bar{x}} \cdot 100\%`,
    explanation:
      'Sin modelo teórico previo: resumís datos muestrales con tabla agrupada, medidas y criterio de homogeneidad CV < 20%.',
  },
  {
    id: 'mr-16',
    topicTag: 'Condicional en Discreta',
    prompt:
      'En un proceso de Poisson con λ = 3 fallas por turno, ya ocurrió al menos 1 falla en el turno actual. ¿Cuál es la probabilidad de que el total de fallas del turno sea menor que 4?',
    options: [
      { id: 'poi_cond', label: 'Poisson + Condicional P(X < 4 | X ≥ 1)' },
      { id: 'poi_shift', label: 'Poisson(λ = 2) por falta de memoria' },
      { id: 'bin_cond', label: 'Binomial B(3, p)' },
      { id: 'norm', label: 'Normal aproximada' },
    ],
    correctId: 'poi_cond',
    keyClue: 'Borde estricto (< 4 → ≤ 3) y condición sobre el mismo turno (P(1 ≤ X ≤ 3) / P(X ≥ 1)).',
    formulaTex: String.raw`P(X < 4 \mid X \ge 1) = \frac{P(1 \le X \le 3)}{1 - P(X = 0)}`,
    explanation:
      'La Poisson no "resta 1" a λ al condicionar sobre X ≥ 1 en el mismo turno; usás P(A∩B)/P(B) y cuidás que X < 4 es X ≤ 3.',
  },
  {
    id: 'mr-17',
    topicTag: 'Hipergeométrica reducida',
    prompt:
      'De una caja con 20 fusibles (5 quemados y 15 sanos), sacás uno y ves que está quemado (no lo devolvés). Luego sacás 4 fusibles más sin reposición. ¿Probabilidad de que exactamente 2 de esos 4 estén quemados?',
    options: [
      { id: 'hg_red', label: 'Hipergeométrica con espacio reducido H(N=19, M=4, n=4)' },
      { id: 'hg_orig', label: 'Hipergeométrica original H(N=20, M=5, n=4)' },
      { id: 'bin', label: 'Binomial B(n=4, p=0.25)' },
      { id: 'bayes', label: 'Bayes con 2 causas' },
    ],
    correctId: 'hg_red',
    keyClue: 'Ya se extrajo 1 fusible quemado conocido sin reposición: quedan N=19 y M=4.',
    formulaTex: String.raw`Y \sim H(N'=19,\, M'=4,\, n=4), \quad P(Y=2) = \frac{\binom{4}{2}\binom{15}{2}}{\binom{19}{4}}`,
    explanation:
      'Cuando conocés el resultado de extracciones previas sin reposición, actualizás N y M antes de armar la nueva Hipergeométrica.',
  },
  {
    id: 'mr-18',
    topicTag: 'Tubos LED',
    prompt:
      'La vida útil de unos tubos LED es Normal con μ = 12000 h y σ = 800 h. ¿Cuál es la probabilidad de que un tubo dure entre 11000 y 13200 horas?',
    options: [
      { id: 'norm_dir', label: 'Normal Directa (intervalo entre a y b)' },
      { id: 'norm_inv', label: 'Normal Inversa' },
      { id: 'poi', label: 'Poisson(λ = 12000)' },
      { id: 'norm_bin', label: 'Normal → Binomial' },
    ],
    correctId: 'norm_dir',
    keyClue: 'Te piden P(a ≤ X ≤ b) para un único tubo cuya variable continua es Normal.',
    formulaTex: String.raw`P(11000 \le X \le 13200) = \Phi\!\left(\frac{13200-12000}{800}\right) - \Phi\!\left(\frac{11000-12000}{800}\right)`,
    explanation:
      'Se evalúa un solo tubo, no un lote de n tubos: es un cálculo directo en Normal estandarizando ambos extremos.',
  },
  {
    id: 'mr-19',
    topicTag: 'Encomiendas',
    prompt:
      'Una empresa despacha paquetes muy grandes (miles por día); históricamente el 3% llega con demora, de forma independiente. Si auditás 25 paquetes al azar, ¿probabilidad de que al menos 2 lleguen con demora?',
    options: [
      { id: 'bin', label: 'Binomial B(n=25, p=0.03)' },
      { id: 'hg', label: 'Hipergeométrica (sin población N dada)' },
      { id: 'norm', label: 'Normal directa' },
      { id: 'bayes', label: 'Teorema de Bayes' },
    ],
    correctId: 'bin',
    keyClue: 'Población muy grande (N desconocido / reposición efectiva), n=25 fijo, p=0.03 constante.',
    formulaTex: String.raw`X \sim B(n=25,\, p=0.03), \quad P(X \ge 2) = 1 - P(X \le 1)`,
    explanation:
      'Con n=25 y tasa constante p=0.03 sobre un flujo enorme, el modelo exacto es Binomial(25, 0.03).',
  },
  {
    id: 'mr-20',
    topicTag: 'Condicional Binomial',
    prompt:
      'Un tirador acierta cada tiro con probabilidad 0.7 independientemente. Efectúa 6 tiros. Sabiendo que acertó al menos 4 tiros, ¿probabilidad de que haya acertado los 6?',
    options: [
      { id: 'bin_cond', label: 'Binomial + Condicional P(X=6 | X ≥ 4)' },
      { id: 'bin_shrink', label: 'Binomial B(n=2, p=0.7) con X=2' },
      { id: 'hg', label: 'Hipergeométrica H(6, 4, 2)' },
      { id: 'poi', label: 'Poisson(λ = 4.2)' },
    ],
    correctId: 'bin_cond',
    keyClue: 'Nunca achiques n en una Binomial condicional: planteá P(A∩B)/P(B).',
    formulaTex: String.raw`P(X=6 \mid X \ge 4) = \frac{P(X=6)}{P(X \ge 4)}, \quad X \sim B(6,\,0.7)`,
    explanation:
      'En una Binomial, saber que X ≥ 4 no equivale a fijar 4 aciertos y jugar B(2, 0.7). Hay que dividir P(X=6) sobre P(X ≥ 4).',
  },
  {
    id: 'mr-21',
    topicTag: 'Control de calidad (2 etapas)',
    prompt:
      'El peso de los paquetes de yerba es N(500, 10) g. Un paquete es "subpeso" si pesa menos de 485 g. En un fardo de 15 paquetes independientes, ¿probabilidad de encontrar exactamente 1 subpeso?',
    options: [
      { id: 'norm_bin', label: 'Combinado: Normal → Binomial' },
      { id: 'norm_only', label: 'Normal con μ = 15·500' },
      { id: 'poi_bin', label: 'Poisson → Binomial' },
      { id: 'bayes', label: 'Teorema de Bayes' },
    ],
    correctId: 'norm_bin',
    keyClue: 'Etapa 1 calcula p = P(X < 485) vía Normal; Etapa 2 cuenta subpesos en n=15 vía Binomial.',
    formulaTex: String.raw`p = \Phi\!\left(\frac{485-500}{10}\right) = \Phi(-1.5) \;\Rightarrow\; Y \sim B(15,\,p),\; P(Y=1)`,
    explanation:
      'Primero convertís la condición continua (< 485 g) en probabilidad p de éxito, y luego contás éxitos en 15 paquetes.',
  },
  {
    id: 'mr-22',
    topicTag: 'Descriptiva (Outliers)',
    prompt:
      'Tenés 18 mediciones de demora en ventanilla con dos valores extremos muy altos. Te piden verificar si son outliers usando el rango intercuartílico (vallas de Tukey) y analizar la asimetría.',
    options: [
      { id: 'desc', label: 'Estadística Descriptiva (Q1, Q3, RI, Vallas)' },
      { id: 'norm_inv', label: 'Normal Inversa (z = ±3)' },
      { id: 'bayes', label: 'Bayes' },
      { id: 'hg', label: 'Hipergeométrica' },
    ],
    correctId: 'desc',
    keyClue: 'Vallas f₁ = Q₁ − 1.5·RI y f₂ = Q₃ + 1.5·RI pertenecen al análisis de Box-Plot en Descriptiva.',
    formulaTex: String.raw`RI = Q_3 - Q_1, \quad f_1 = Q_1 - 1.5\,RI, \quad f_2 = Q_3 + 1.5\,RI`,
    explanation:
      'Los outliers de cátedra se detectan con las vallas de Tukey del Box-Plot y la asimetría comparando x̄ con la mediana.',
  },
  {
    id: 'mr-23',
    topicTag: 'Baches en ruta',
    prompt:
      'En una ruta provincial aparecen en promedio 2 baches cada 5 km siguiendo un proceso de Poisson. ¿Cuál es la probabilidad de no encontrar ningún bache en un tramo de 2.5 km?',
    options: [
      { id: 'poi', label: 'Poisson(λ = 1)' },
      { id: 'poi_raw', label: 'Poisson(λ = 2)' },
      { id: 'bin', label: 'Binomial B(n=5, p=0.4)' },
      { id: 'norm', label: 'Normal(μ=1, σ=1)' },
    ],
    correctId: 'poi',
    keyClue: 'Soporte espacial (km) con λ proporcional: 2.5 km es la mitad de 5 km → λ = 1.',
    formulaTex: String.raw`X \sim \text{Poisson}(\lambda = 2 \cdot \tfrac{2.5}{5} = 1), \quad P(X=0) = e^{-1} \approx 0.3679`,
    explanation:
      'Poisson aplica tanto en tiempo como en longitud, área o volumen; siempre ajustá λ al tamaño del tramo pedido.',
  },
  {
    id: 'mr-24',
    topicTag: 'Operarios (Normal → Bayes)',
    prompt:
      'Dos operarios (Juan 70% de las piezas, Ana 30%) calibran ejes cuyo diámetro sigue N(20, 0.2) para Juan y N(20, 0.5) para Ana. Un eje sale fuera de tolerancia (|X − 20| > 0.4). ¿Probabilidad de que lo haya hecho Ana?',
    options: [
      { id: 'norm_bayes', label: 'Combinado: Normal → Bayes' },
      { id: 'norm_bin', label: 'Normal → Binomial' },
      { id: 'bin_bin', label: 'Binomial → Binomial' },
      { id: 'hg_multi', label: 'Hipergeométrica Multivariada' },
    ],
    correctId: 'norm_bayes',
    keyClue: 'Cada operario tiene su Normal para calcular P(fuera de tolerancia | operario), y luego Bayes.',
    formulaTex: String.raw`P(\text{Ana} \mid F) = \frac{0.30\,P(F \mid \text{Ana})}{0.70\,P(F \mid \text{Juan}) + 0.30\,P(F \mid \text{Ana})}`,
    explanation:
      'Las dos distribuciones Normales dan las verosimilitudes de falla; después invertís con Bayes usando 70% y 30% como priors.',
  },
];

// ============================================================================
// 2. CAZADOR DE TRAMPAS DE CÁTEDRA (11 desafíos cubriendo las 7 trampas)
// ============================================================================

export interface MandatoryTrapMeta {
  id: string;
  shortName: string;
  ruleSummary: string;
}

export const MANDATORY_TRAPS: MandatoryTrapMeta[] = [
  {
    id: 'trampa-varianza-desvio',
    shortName: 'Varianza σ² vs Desvío σ y Unidades',
    ruleSummary: 'En N(μ, σ²) usá √σ² para estandarizar y pasá todo a la misma unidad.',
  },
  {
    id: 'trampa-condicional-inversa',
    shortName: 'Falacia de Condicional Inversa',
    ruleSummary: 'P(A | B) ≠ P(B | A); invertí siempre ponderando con Bayes o tabla 2×2.',
  },
  {
    id: 'trampa-achicar-n-binomial',
    shortName: 'Achicar n en Binomial Condicional',
    ruleSummary: 'Nunca restes de n: planteá P(A ∩ B) / P(B) sobre el modelo original.',
  },
  {
    id: 'trampa-bordes-discretos',
    shortName: 'Bordes Estrictos en Discretas',
    ruleSummary: 'En enteros, X < 5 es X ≤ 4 y X > 70 es X ≥ 71 = 1 − P(X ≤ 70).',
  },
  {
    id: 'trampa-poisson-lambda',
    shortName: 'Olvidar Regla de Tres en Poisson',
    ruleSummary: 'λ siempre se escala proporcionalmente al intervalo o volumen pedido.',
  },
  {
    id: 'trampa-percentil-inverso',
    shortName: 'Percentiles al Revés ("superior" vs "inferior")',
    ruleSummary: 'El "20% superior" deja 80% a la izquierda (P₈₀, z > 0), no P₂₀.',
  },
  {
    id: 'trampa-sturges-redondeo',
    shortName: 'Redondeo de Sturges',
    ruleSummary: 'k = 1 + 3.322·log₁₀(n) se redondea al entero más próximo, no hacia abajo.',
  },
];

export interface StudentResolutionStep {
  label: string;
  tex: string;
  explanation?: string;
}

export interface TrapHunterChallenge {
  id: string;
  trapId: string;
  trapTitle: string;
  prompt: string;
  steps: StudentResolutionStep[];
  buggyStepIndex: number;
  whyWrong: string;
  fixTex: string;
}

export const TRAP_HUNTER_CHALLENGES: TrapHunterChallenge[] = [
  {
    id: 'th-01',
    trapId: 'trampa-varianza-desvio',
    trapTitle: 'Confundir σ² con σ en la estandarización',
    prompt:
      'El peso de las bolsas de café sigue X ~ N(μ = 500 g, σ² = 100 g²). Calculá P(X ≤ 515).',
    steps: [
      {
        label: 'Paso 1 — Modelo',
        tex: String.raw`X \sim N(\mu = 500,\; \sigma^2 = 100)`,
      },
      {
        label: 'Paso 2 — Estandarización',
        tex: String.raw`Z = \frac{515 - 500}{100} = 0.15`,
      },
      {
        label: 'Paso 3 — Tabla Normal',
        tex: String.raw`P(Z \le 0.15) = \Phi(0.15) \approx 0.5596`,
      },
    ],
    buggyStepIndex: 1,
    whyWrong:
      '¡Cayó en la trampa clásica! Dividió por la varianza σ² = 100 en lugar de sacar la raíz cuadrada para usar el desvío σ = √100 = 10 g.',
    fixTex: String.raw`Z = \frac{515 - 500}{\sqrt{100}} = \frac{15}{10} = 1.50 \;\Rightarrow\; \Phi(1.50) \approx 0.9332`,
  },
  {
    id: 'th-02',
    trapId: 'trampa-varianza-desvio',
    trapTitle: 'Mezclar unidades (metros vs cm)',
    prompt:
      'La altura de una partida de estantes tiene media μ = 1.80 m y desvío estándar σ = 5 cm. Calculá P(X > 188 cm).',
    steps: [
      {
        label: 'Paso 1 — Datos',
        tex: String.raw`\mu = 1.80\text{ m}, \quad \sigma = 5\text{ cm}, \quad x = 188\text{ cm}`,
      },
      {
        label: 'Paso 2 — Estandarización directa',
        tex: String.raw`Z = \frac{188 - 1.80}{5} = 37.24`,
      },
      {
        label: 'Paso 3 — Conclusión',
        tex: String.raw`P(Z > 37.24) \approx 0`,
      },
    ],
    buggyStepIndex: 1,
    whyWrong:
      'Mezcló metros con centímetros en la misma resta (188 cm − 1.80 m). Primero hay que unificar todo a cm (μ = 180 cm) o todo a metros.',
    fixTex: String.raw`\mu = 180\text{ cm} \;\Rightarrow\; Z = \frac{188 - 180}{5} = 1.60 \;\Rightarrow\; P(Z > 1.60) = 1 - \Phi(1.60) \approx 0.0548`,
  },
  {
    id: 'th-03',
    trapId: 'trampa-condicional-inversa',
    trapTitle: 'El locutor de TV (Vacunados vs Internados)',
    prompt:
      'Un periodista dice: "El 75% de los internados estaban vacunados, por lo tanto vacunarse te da 75% de probabilidad de internarte." En la ciudad el 90% está vacunado y la tasa global de internación es 2%.',
    steps: [
      {
        label: 'Paso 1 — Dato del informe',
        tex: String.raw`P(\text{Vacunado} \mid \text{Internado}) = 0.75`,
      },
      {
        label: 'Paso 2 — Tasas poblacionales',
        tex: String.raw`P(V) = 0.90, \quad P(I) = 0.02`,
      },
      {
        label: 'Paso 3 — Conclusión del locutor',
        tex: String.raw`P(\text{Internado} \mid \text{Vacunado}) = 0.75 = 75\%`,
      },
    ],
    buggyStepIndex: 2,
    whyWrong:
      '¡Falacia de condicional inversa! Confundió P(V | I) = 0.75 con P(I | V). Con Bayes, P(I | V) = (0.75 · 0.02) / 0.90 ≈ 0.0167 (1.67%), menor que la de los no vacunados (5%).',
    fixTex: String.raw`P(I \mid V) = \frac{P(V \mid I)\,P(I)}{P(V)} = \frac{0.75 \cdot 0.02}{0.90} \approx 0.0167 < P(I \mid \bar{V}) = 0.05`,
  },
  {
    id: 'th-04',
    trapId: 'trampa-condicional-inversa',
    trapTitle: 'Test médico y falso positivo',
    prompt:
      'Una enfermedad afecta al 1% de la población. Un test tiene 95% de sensibilidad P(+ | E) = 0.95 y 5% de falsos positivos P(+ | Ē) = 0.05. Si te da positivo, ¿cuál es la probabilidad real de estar enfermo?',
    steps: [
      {
        label: 'Paso 1 — Datos previos',
        tex: String.raw`P(E) = 0.01,\quad P(\bar{E}) = 0.99`,
      },
      {
        label: 'Paso 2 — Verosimilitudes del test',
        tex: String.raw`P(+ \mid E) = 0.95,\quad P(+ \mid \bar{E}) = 0.05`,
      },
      {
        label: 'Paso 3 — Respuesta del alumno',
        tex: String.raw`P(E \mid +) = P(+ \mid E) = 0.95`,
      },
    ],
    buggyStepIndex: 2,
    whyWrong:
      'Ignoró la baja prevalencia P(E) = 1% e igualó P(E | +) con P(+ | E). Al haber muchos sanos (99%), los falsos positivos dominan y el valor predictivo positivo es solo 16.1%.',
    fixTex: String.raw`P(E \mid +) = \frac{0.01 \cdot 0.95}{0.01 \cdot 0.95 + 0.99 \cdot 0.05} = \frac{0.0095}{0.0590} \approx 0.1610`,
  },
  {
    id: 'th-05',
    trapId: 'trampa-achicar-n-binomial',
    trapTitle: 'Achicar mal el n en Binomial condicional',
    prompt:
      'Cada chip falla con p = 0.10 en forma independiente. Inspeccionás n = 5 chips. Sabiendo que al menos 1 falló, calculá la probabilidad de que hayan fallado exactamente 2.',
    steps: [
      {
        label: 'Paso 1 — Variable original',
        tex: String.raw`X \sim B(n=5,\, p=0.10)`,
      },
      {
        label: 'Paso 2 — Reducción del alumno',
        tex: String.raw`\text{Como ya falló 1, quedan } 4 \text{ chips: } Y \sim B(4, 0.10) \Rightarrow P(Y=1)`,
      },
      {
        label: 'Paso 3 — Cálculo',
        tex: String.raw`\binom{4}{1}(0.10)^1(0.90)^3 = 0.2916`,
      },
    ],
    buggyStepIndex: 1,
    whyWrong:
      '¡Trampa clásica de Binomial condicional! Saber que "al menos 1 falló" no te fija cuál chip falló para bajar n a 4. Hay que usar la definición de condicional sobre X ~ B(5, 0.10).',
    fixTex: String.raw`P(X=2 \mid X \ge 1) = \frac{P(X=2)}{1 - P(X=0)} = \frac{0.0729}{1 - 0.59049} \approx 0.1780`,
  },
  {
    id: 'th-06',
    trapId: 'trampa-bordes-discretos',
    trapTitle: 'Borde estricto "< 5" en Poisson',
    prompt:
      'En una guardia entran pacientes según Poisson con λ = 4 por hora. Calculá la probabilidad de que entren menos de 5 pacientes en una hora.',
    steps: [
      {
        label: 'Paso 1 — Modelo',
        tex: String.raw`X \sim \text{Poisson}(\lambda = 4)`,
      },
      {
        label: 'Paso 2 — Traducción de desigualdad',
        tex: String.raw`P(X < 5) = P(X \le 5) = \sum_{k=0}^{5} \frac{e^{-4} 4^k}{k!}`,
      },
      {
        label: 'Paso 3 — Resultado numérico',
        tex: String.raw`P(X \le 5) \approx 0.7851`,
      },
    ],
    buggyStepIndex: 1,
    whyWrong:
      'En variables discretas enteras, "menos de 5" (< 5) excluye al 5: equivale a X ≤ 4, nunca a X ≤ 5.',
    fixTex: String.raw`P(X < 5) = P(X \le 4) = \sum_{k=0}^{4} \frac{e^{-4} 4^k}{k!} \approx 0.6288`,
  },
  {
    id: 'th-07',
    trapId: 'trampa-bordes-discretos',
    trapTitle: 'Borde estricto "> 70" en complemento discreto',
    prompt:
      'Un lote tiene X ~ B(n = 100, p = 0.65). Calculá la probabilidad de obtener más de 70 éxitos.',
    steps: [
      {
        label: 'Paso 1 — Evento pedido',
        tex: String.raw`P(X > 70)`,
      },
      {
        label: 'Paso 2 — Complemento del alumno',
        tex: String.raw`P(X > 70) = 1 - P(X \le 69)`,
      },
      {
        label: 'Paso 3 — Evaluación',
        tex: String.raw`1 - F_X(69) \approx 0.1725`,
      },
    ],
    buggyStepIndex: 1,
    whyWrong:
      '¡Contó dos veces o dejó afuera el 70 mal! El complemento de X > 70 (o sea X ≥ 71) es X ≤ 70, no X ≤ 69.',
    fixTex: String.raw`P(X > 70) = P(X \ge 71) = 1 - P(X \le 70) = 1 - F_X(70) \approx 0.1236`,
  },
  {
    id: 'th-08',
    trapId: 'trampa-poisson-lambda',
    trapTitle: 'Olvidar la regla de tres para λ en Poisson',
    prompt:
      'Un servidor recibe 6 consultas por minuto según Poisson. Calculá la probabilidad de que reciba exactamente 2 consultas en un intervalo de 20 segundos.',
    steps: [
      {
        label: 'Paso 1 — Tasa del enunciado',
        tex: String.raw`\text{Tasa} = 6 \text{ consultas / minuto}`,
      },
      {
        label: 'Paso 2 — Modelo planteado',
        tex: String.raw`X \sim \text{Poisson}(\lambda = 6) \text{ en 20 segundos}`,
      },
      {
        label: 'Paso 3 — Cálculo',
        tex: String.raw`P(X = 2) = \frac{e^{-6} 6^2}{2!} \approx 0.0446`,
      },
    ],
    buggyStepIndex: 1,
    whyWrong:
      'Usó λ = 6 (que es para 60 segundos) dentro de un intervalo de 20 segundos. Falta escalar λ por regla de tres: 6 · (20/60) = 2.',
    fixTex: String.raw`\lambda_{20\text{s}} = 6 \cdot \frac{20}{60} = 2 \;\Rightarrow\; P(X = 2) = \frac{e^{-2} 2^2}{2!} \approx 0.2707`,
  },
  {
    id: 'th-09',
    trapId: 'trampa-percentil-inverso',
    trapTitle: 'Invertir percentil en "20% superior"',
    prompt:
      'Los puntajes de un examen siguen X ~ N(μ = 60, σ = 10). El 20% superior obtiene beca. Calculá el puntaje mínimo necesario.',
    steps: [
      {
        label: 'Paso 1 — Condición',
        tex: String.raw`\text{20\% superior} \Rightarrow \text{Percentil } 20\; (P_{20})`,
      },
      {
        label: 'Paso 2 — Valor z en tabla',
        tex: String.raw`\Phi(z) = 0.20 \;\Rightarrow\; z = -0.8416`,
      },
      {
        label: 'Paso 3 — Despeje',
        tex: String.raw`x_0 = 60 + (-0.8416)\cdot 10 = 51.58`,
      },
    ],
    buggyStepIndex: 0,
    whyWrong:
      'El "20% superior" deja un 20% a la derecha y un 80% por debajo: corresponde al Percentil 80 (P₈₀, con z positivo), nunca a P₂₀ (que sería debajo de la media).',
    fixTex: String.raw`P(X > x_0) = 0.20 \iff P(X \le x_0) = 0.80 \;\Rightarrow\; z = +0.8416 \;\Rightarrow\; x_0 = 60 + 8.42 = 68.42`,
  },
  {
    id: 'th-10',
    trapId: 'trampa-sturges-redondeo',
    trapTitle: 'Truncar Sturges hacia abajo en lugar de redondear',
    prompt:
      'Tenés n = 25 observaciones de tiempo de viaje. Determiná la cantidad de intervalos k por la regla de Sturges para armar la tabla de frecuencias.',
    steps: [
      {
        label: 'Paso 1 — Fórmula de Sturges',
        tex: String.raw`k = 1 + 3.322 \cdot \log_{10}(25)`,
      },
      {
        label: 'Paso 2 — Cuenta decimal',
        tex: String.raw`k = 1 + 3.322 \cdot 1.3979 = 5.644`,
      },
      {
        label: 'Paso 3 — Elección de k',
        tex: String.raw`\text{Se trunca la parte decimal: } k = 5 \text{ intervalos}`,
      },
    ],
    buggyStepIndex: 2,
    whyWrong:
      '¡Ojo con el criterio de la cátedra! Sturges (5.644) se redondea al entero más próximo (k = 6), NO se trunca hacia abajo a 5.',
    fixTex: String.raw`k = \text{round}(5.644) = 6 \text{ intervalos}`,
  },
  {
    id: 'th-11',
    trapId: 'trampa-achicar-n-binomial',
    trapTitle: 'Achicar muestra en Bayes / Hipergeométrica sin plantear división',
    prompt:
      'De una caja de 10 lamparitas (3 quemadas) sacás 3 sin reposición. Sabiendo que salió al menos 1 quemada, ¿probabilidad de que hayan salido exactamente 2 quemadas?',
    steps: [
      {
        label: 'Paso 1 — Modelo original',
        tex: String.raw`X \sim H(N=10,\, M=3,\, n=3)`,
      },
      {
        label: 'Paso 2 — Planteo del alumno',
        tex: String.raw`\text{Saco 1 quemada fija y busco 1 en las 2 restantes: } Y \sim H(9, 2, 2),\; P(Y=1)`,
      },
      {
        label: 'Paso 3 — Resultado erróneo',
        tex: String.raw`P(Y=1) = \frac{\binom{2}{1}\binom{7}{1}}{\binom{9}{2}} = \frac{14}{36} \approx 0.3889`,
      },
    ],
    buggyStepIndex: 1,
    whyWrong:
      'Solo podés reducir (N, M, n) si el enunciado dice "la primera fue quemada". Al decir "al menos 1 quemada" en el lote, tenés que aplicar P(X=2 | X ≥ 1) = P(X=2) / P(X ≥ 1).',
    fixTex: String.raw`P(X=2 \mid X \ge 1) = \frac{\binom{3}{2}\binom{7}{1}/\binom{10}{3}}{1 - \binom{7}{3}/\binom{10}{3}} = \frac{21}{120 - 35} = \frac{21}{85} \approx 0.2471`,
  },
];

// ============================================================================
// 3. ARMÁ EL PLANTEO (SIN HACER CUENTAS LARGAS — 7 ejercicios Bayes & 2 Etapas)
// ============================================================================

export interface SetupSlotOption {
  id: string;
  label: string;
  tex?: string;
}

export interface SetupSlot {
  id: string;
  stepTitle: string;
  question: string;
  options: SetupSlotOption[];
  correctOptionId: string;
  hintIfWrong: string;
}

export interface SetupBuilderExercise {
  id: string;
  category: 'Bayes' | '2 Etapas' | 'Condicional';
  title: string;
  statement: string;
  slots: SetupSlot[];
  masterFormulaTex: string;
  takeaway: string;
}

export const SETUP_BUILDER_EXERCISES: SetupBuilderExercise[] = [
  {
    id: 'sb-01',
    category: 'Bayes',
    title: 'Fábrica con 3 máquinas (A, B, C)',
    statement:
      'La máquina A produce el 50% de los tornillos (2% fallados), B produce el 30% (4% fallados) y C el 20% (5% fallados). Se toma un tornillo al azar y está fallado (D). ¿Cuál es la probabilidad de que lo haya fabricado B?',
    slots: [
      {
        id: 'given',
        stepTitle: '1. ¿Qué suceso ya ocurrió (condicionante)?',
        question: 'Identificá qué evento sabemos con certeza y va después de la barra "|":',
        options: [
          { id: 'D', label: 'El tornillo está fallado (D)', tex: 'D' },
          { id: 'B', label: 'Proviene de la máquina B', tex: 'B' },
          { id: 'A', label: 'Proviene de la máquina A', tex: 'A' },
        ],
        correctOptionId: 'D',
        hintIfWrong: 'Leé el final: "se toma un tornillo y está fallado". Ese dato observado es D.',
      },
      {
        id: 'target',
        stepTitle: '2. ¿Qué probabilidad te piden calcular?',
        question: 'Elegí la expresión simbólica exacta de la consigna:',
        options: [
          { id: 'p_d_given_b', label: 'Prob. de falla dado B', tex: String.raw`P(D \mid B)` },
          { id: 'p_b_given_d', label: 'Prob. de B dado falla', tex: String.raw`P(B \mid D)` },
          { id: 'p_b_and_d', label: 'Intersección B y D', tex: String.raw`P(B \cap D)` },
        ],
        correctOptionId: 'p_b_given_d',
        hintIfWrong: 'Buscás la causa (B) condicionada al efecto observado (D): P(B | D).',
      },
      {
        id: 'num',
        stepTitle: '3. ¿Qué va en el NUMERADOR de Bayes?',
        question: 'Seleccioná la rama favorable al caso pedido:',
        options: [
          { id: 'num_ok', label: 'Prior B × Verosimilitud D|B', tex: String.raw`0.30 \cdot 0.04` },
          { id: 'num_prior', label: 'Solo el prior de B', tex: String.raw`0.30` },
          { id: 'num_like', label: 'Solo la tasa de falla de B', tex: String.raw`0.04` },
        ],
        correctOptionId: 'num_ok',
        hintIfWrong: 'El numerador es P(B ∩ D) = P(B)·P(D | B) = 0.30 · 0.04.',
      },
      {
        id: 'den',
        stepTitle: '4. ¿Qué va en el DENOMINADOR?',
        question: 'Seleccioná cómo se arma la probabilidad total P(D):',
        options: [
          {
            id: 'den_sum_likes',
            label: 'Suma simple de tasas de falla',
            tex: String.raw`0.02 + 0.04 + 0.05`,
          },
          {
            id: 'den_total',
            label: 'Suma ponderada de las 3 ramas',
            tex: String.raw`0.50\cdot 0.02 + 0.30\cdot 0.04 + 0.20\cdot 0.05`,
          },
          {
            id: 'den_priors',
            label: 'Suma de los priors',
            tex: String.raw`0.50 + 0.30 + 0.20`,
          },
        ],
        correctOptionId: 'den_total',
        hintIfWrong: 'Por Probabilidad Total, P(D) suma P(Mᵢ)·P(D | Mᵢ) sobre todas las máquinas.',
      },
    ],
    masterFormulaTex: String.raw`P(B \mid D) = \frac{0.30 \cdot 0.04}{0.50 \cdot 0.02 + 0.30 \cdot 0.04 + 0.20 \cdot 0.05} = \frac{0.012}{0.032} = 0.375`,
    takeaway: 'En Bayes nunca pongas solo P(D|B) arriba ni sumes tasas sin ponderar por sus priors.',
  },
  {
    id: 'sb-02',
    category: '2 Etapas',
    title: 'Bolsas de café: Normal → Binomial',
    statement:
      'El peso neto sigue X ~ N(μ = 500 g, σ = 8 g). Se considera "fuera de norma" si pesa menos de 488 g. En una caja de 10 bolsas independientes, ¿cuál es la probabilidad de encontrar al menos 2 bolsas fuera de norma?',
    slots: [
      {
        id: 'stage1_model',
        stepTitle: '1. Modelo y parámetro en Etapa 1',
        question: '¿Cómo definís la probabilidad p de que una bolsa salga fuera de norma?',
        options: [
          {
            id: 's1_ok',
            label: 'Cola izquierda en Normal',
            tex: String.raw`p = P(X < 488),\; X \sim N(500, 8)`,
          },
          {
            id: 's1_right',
            label: 'Cola derecha en Normal',
            tex: String.raw`p = P(X > 488),\; X \sim N(500, 8)`,
          },
          {
            id: 's1_var',
            label: 'Estandarizar con σ = 64',
            tex: String.raw`p = \Phi\left(\frac{488-500}{64}\right)`,
          },
        ],
        correctOptionId: 's1_ok',
        hintIfWrong: 'Fuera de norma es "menos de 488 g" (cola izquierda) y σ = 8 g ya es desvío.',
      },
      {
        id: 'bridge',
        stepTitle: '2. ¿Qué pasa de Etapa 1 a Etapa 2?',
        question: 'El número p obtenido en Etapa 1 se convierte en:',
        options: [
          { id: 'br_p', label: 'Probabilidad de éxito p en Binomial', tex: String.raw`p \text{ de } Y \sim B(n, p)` },
          { id: 'br_mu', label: 'Nueva media μ de otra Normal', tex: String.raw`\mu' = p` },
          { id: 'br_lam', label: 'Tasa λ de Poisson', tex: String.raw`\lambda = p` },
        ],
        correctOptionId: 'br_p',
        hintIfWrong: 'Ese p es la probabilidad individual de que una bolsa sea éxito ("fuera de norma").',
      },
      {
        id: 'stage2_model',
        stepTitle: '3. Modelo en Etapa 2',
        question: 'Definí la variable Y = "cantidad de bolsas fuera de norma en la caja":',
        options: [
          { id: 's2_bin', label: 'Binomial con n = 10', tex: String.raw`Y \sim B(n=10,\, p)` },
          { id: 's2_hg', label: 'Hipergeométrica H(10, 2, p)', tex: String.raw`Y \sim H(10, 2, p)` },
          { id: 's2_norm', label: 'Normal N(10·500, 10·8)', tex: String.raw`Y \sim N(5000, 80)` },
        ],
        correctOptionId: 's2_bin',
        hintIfWrong: 'Hay n = 10 bolsas independientes con probabilidad fija p: es Binomial.',
      },
      {
        id: 'stage2_event',
        stepTitle: '4. Desigualdad final en Etapa 2',
        question: '"Al menos 2 bolsas fuera de norma" se escribe:',
        options: [
          { id: 'ev_gt2', label: 'Estrictamente mayor a 2', tex: String.raw`P(Y > 2) = 1 - P(Y \le 2)` },
          { id: 'ev_ge2', label: 'Mayor o igual a 2', tex: String.raw`P(Y \ge 2) = 1 - P(Y \le 1)` },
          { id: 'ev_eq2', label: 'Exactamente 2', tex: String.raw`P(Y = 2)` },
        ],
        correctOptionId: 'ev_ge2',
        hintIfWrong: '"Al menos 2" incluye al 2 (Y ≥ 2), por eso el complemento resta P(Y ≤ 1).',
      },
    ],
    masterFormulaTex: String.raw`p = \Phi\!\left(\frac{488-500}{8}\right) = \Phi(-1.5) \approx 0.0668 \;\longrightarrow\; Y \sim B(10,\,0.0668),\; P(Y \ge 2) = 1 - P(Y \le 1)`,
    takeaway: 'En Normal → Binomial: la probabilidad de la Normal pasa intacta como parámetro p de la Binomial.',
  },
  {
    id: 'sb-03',
    category: '2 Etapas',
    title: 'Call center: Poisson → Binomial',
    statement:
      'Entran 12 llamadas por hora según Poisson. Un bloque de 15 minutos se considera "saturado" si entran más de 4 llamadas. En 6 bloques de 15 minutos independientes, ¿probabilidad de que exactamente 2 estén saturados?',
    slots: [
      {
        id: 'lam_scale',
        stepTitle: '1. Parámetro de Etapa 1 (Regla de tres)',
        question: '¿Cuál es el λ correcto para un bloque de 15 minutos?',
        options: [
          { id: 'lam_3', label: 'λ = 3 llamadas / 15 min', tex: String.raw`\lambda = 12 \cdot \frac{15}{60} = 3` },
          { id: 'lam_12', label: 'λ = 12 llamadas / hora', tex: String.raw`\lambda = 12` },
          { id: 'lam_4', label: 'λ = 4 llamadas', tex: String.raw`\lambda = 4` },
        ],
        correctOptionId: 'lam_3',
        hintIfWrong: '15 minutos es un cuarto de hora: 12 / 4 = 3.',
      },
      {
        id: 's1_ineq',
        stepTitle: '2. Evento "bloque saturado" (Etapa 1)',
        question: '"Más de 4 llamadas" en Poisson(3) equivale a:',
        options: [
          { id: 'p_ge4', label: 'Mayor o igual a 4', tex: String.raw`p = 1 - P(X \le 3)` },
          { id: 'p_gt4', label: 'Estrictamente mayor a 4 (≥ 5)', tex: String.raw`p = 1 - P(X \le 4)` },
          { id: 'p_eq4', label: 'Exactamente 4', tex: String.raw`p = P(X = 4)` },
        ],
        correctOptionId: 'p_gt4',
        hintIfWrong: '"Más de 4" es X > 4, o sea desde 5 en adelante: 1 − P(X ≤ 4).',
      },
      {
        id: 's2_model',
        stepTitle: '3. Modelo en Etapa 2',
        question: 'Y = "cantidad de bloques saturados entre los 6 analizados":',
        options: [
          { id: 's2_poi', label: 'Poisson(6 · 3)', tex: String.raw`Y \sim \text{Poisson}(18)` },
          { id: 's2_bin', label: 'Binomial(n=6, p)', tex: String.raw`Y \sim B(6,\, p)` },
          { id: 's2_hg', label: 'Hipergeométrica(6, 2, 2)', tex: String.raw`Y \sim H(6, 2, 2)` },
        ],
        correctOptionId: 's2_bin',
        hintIfWrong: 'Contás cuántos de los 6 bloques independientes cumplen la condición: Binomial.',
      },
      {
        id: 's2_target',
        stepTitle: '4. Qué evaluás en Etapa 2',
        question: 'Elegí la probabilidad pedida sobre Y:',
        options: [
          { id: 't_eq2', label: 'Exactamente 2 bloques', tex: String.raw`P(Y = 2) = \binom{6}{2} p^2 (1-p)^4` },
          { id: 't_ge2', label: 'Al menos 2 bloques', tex: String.raw`P(Y \ge 2)` },
          { id: 't_le2', label: 'A lo sumo 2 bloques', tex: String.raw`P(Y \le 2)` },
        ],
        correctOptionId: 't_eq2',
        hintIfWrong: 'La consigna pide "exactamente 2 estén saturados".',
      },
    ],
    masterFormulaTex: String.raw`X \sim \text{Poisson}(\lambda=3) \;\Rightarrow\; p = 1 - P(X \le 4) \approx 0.1847 \;\longrightarrow\; Y \sim B(6,\,0.1847),\; P(Y = 2)`,
    takeaway: 'Cuidá los 2 pasos críticos: regla de tres en λ y borde estricto (> 4 ⇒ ≥ 5) antes de pasar p a la Binomial.',
  },
  {
    id: 'sb-04',
    category: '2 Etapas',
    title: 'Cajas de repuestos: Binomial → Binomial',
    statement:
      'La probabilidad de que un repuesto salga fallado es 0.05. Se arman cajas de 8 repuestos independientes. Una caja se aprueba si tiene como máximo 1 fallado. Si recibís 5 cajas, ¿probabilidad de que todas sean aprobadas?',
    slots: [
      {
        id: 's1_var',
        stepTitle: '1. Variable y modelo de Etapa 1 (1 caja)',
        question: 'X = "repuestos fallados en una caja":',
        options: [
          { id: 'b1_ok', label: 'Binomial(8, 0.05)', tex: String.raw`X \sim B(n=8,\, p=0.05)` },
          { id: 'b1_bad', label: 'Binomial(5, 0.05)', tex: String.raw`X \sim B(n=5,\, p=0.05)` },
          { id: 'b1_poi', label: 'Poisson(0.4)', tex: String.raw`X \sim \text{Poisson}(0.4)` },
        ],
        correctOptionId: 'b1_ok',
        hintIfWrong: 'Cada caja contiene 8 repuestos con probabilidad de falla 0.05.',
      },
      {
        id: 's1_prob',
        stepTitle: '2. Probabilidad de aprobar una caja (p_aprob)',
        question: '"Como máximo 1 fallado" se traduce como:',
        options: [
          { id: 'ap_le1', label: 'X ≤ 1 (0 o 1 fallado)', tex: String.raw`p_{\text{aprob}} = P(X \le 1) = P(X=0)+P(X=1)` },
          { id: 'ap_lt1', label: 'X < 1 (solo 0 fallados)', tex: String.raw`p_{\text{aprob}} = P(X = 0)` },
          { id: 'ap_ge1', label: 'X ≥ 1', tex: String.raw`p_{\text{aprob}} = 1 - P(X=0)` },
        ],
        correctOptionId: 'ap_le1',
        hintIfWrong: '"Como máximo 1" incluye al 1: X = 0 o X = 1.',
      },
      {
        id: 's2_var',
        stepTitle: '3. Modelo en Etapa 2 (5 cajas)',
        question: 'Y = "cajas aprobadas entre las 5":',
        options: [
          { id: 'b2_ok', label: 'Binomial(5, p_aprob)', tex: String.raw`Y \sim B(n=5,\, p_{\text{aprob}})` },
          { id: 'b2_40', label: 'Binomial(40, 0.05)', tex: String.raw`Y \sim B(n=40,\, 0.05)` },
          { id: 'b2_hg', label: 'Hipergeométrica(8, 5, 1)', tex: String.raw`Y \sim H(8, 5, 1)` },
        ],
        correctOptionId: 'b2_ok',
        hintIfWrong: 'No podés multiplicar 8×5 = 40 porque la aprobación se decide caja por caja.',
      },
      {
        id: 's2_ev',
        stepTitle: '4. Evento "todas aprobadas"',
        question: 'En Y ~ B(5, p_aprob), ¿qué calculás?',
        options: [
          { id: 'ev_5', label: 'Y = 5', tex: String.raw`P(Y = 5) = (p_{\text{aprob}})^5` },
          { id: 'ev_0', label: 'Y = 0', tex: String.raw`P(Y = 0)` },
          { id: 'ev_ge1', label: 'Y ≥ 1', tex: String.raw`P(Y \ge 1)` },
        ],
        correctOptionId: 'ev_5',
        hintIfWrong: 'Que todas las 5 cajas aprueben significa Y = 5.',
      },
    ],
    masterFormulaTex: String.raw`X \sim B(8, 0.05),\; p_{\text{aprob}} = P(X \le 1) \approx 0.9428 \;\longrightarrow\; Y \sim B(5, 0.9428),\; P(Y=5) = (0.9428)^5`,
    takeaway: 'Cuando el criterio es por envase/lote, nunca colapses n₁·n₂ en una sola Binomial.',
  },
  {
    id: 'sb-05',
    category: '2 Etapas',
    title: 'Embotelladoras: Normal → Bayes',
    statement:
      'Línea 1 (65% de la producción) llena botellas según N(1000, 10) ml; Línea 2 (35%) llena según N(995, 12) ml. Una botella elegida al azar tiene menos de 985 ml (evento E). ¿Probabilidad de que provenga de la Línea 2?',
    slots: [
      {
        id: 'priors',
        stepTitle: '1. Probabilidades a priori',
        question: '¿Cuáles son los priors de las causas L₁ y L₂?',
        options: [
          { id: 'pr_ok', label: 'P(L₁)=0.65, P(L₂)=0.35', tex: String.raw`P(L_1)=0.65,\; P(L_2)=0.35` },
          { id: 'pr_eq', label: '50% y 50%', tex: String.raw`P(L_1)=0.50,\; P(L_2)=0.50` },
          { id: 'pr_norm', label: 'Las medias 1000 y 995', tex: String.raw`1000,\; 995` },
        ],
        correctOptionId: 'pr_ok',
        hintIfWrong: 'Los priors son las participaciones de cada línea en la producción total.',
      },
      {
        id: 'like',
        stepTitle: '2. Verosimilitudes desde las Normales',
        question: '¿Cómo obtenés P(E | L₁) y P(E | L₂)?',
        options: [
          {
            id: 'lk_ok',
            label: 'Estandarizando 985 ml en cada Normal',
            tex: String.raw`P(E\mid L_1)=\Phi\!\left(\tfrac{985-1000}{10}\right),\; P(E\mid L_2)=\Phi\!\left(\tfrac{985-995}{12}\right)`,
          },
          {
            id: 'lk_inv',
            label: 'Con cola derecha 1 − Φ(z)',
            tex: String.raw`P(E\mid L_i) = 1 - \Phi(z_i)`,
          },
          {
            id: 'lk_bin',
            label: 'Con Binomial B(2, 0.35)',
            tex: String.raw`\binom{2}{1}0.35 \cdot 0.65`,
          },
        ],
        correctOptionId: 'lk_ok',
        hintIfWrong: 'El evento E es "menos de 985 ml", así que usás cola izquierda Φ(z) en cada Normal.',
      },
      {
        id: 'num',
        stepTitle: '3. Numerador de P(L₂ | E)',
        question: '¿Qué producto va arriba?',
        options: [
          { id: 'num_l2', label: 'P(L₂) · P(E | L₂)', tex: String.raw`0.35 \cdot P(E \mid L_2)` },
          { id: 'num_l1', label: 'P(L₁) · P(E | L₁)', tex: String.raw`0.65 \cdot P(E \mid L_1)` },
          { id: 'num_only', label: 'Solo P(E | L₂)', tex: String.raw`P(E \mid L_2)` },
        ],
        correctOptionId: 'num_l2',
        hintIfWrong: 'Preguntan por L₂: va la rama conjunta de la Línea 2.',
      },
      {
        id: 'den',
        stepTitle: '4. Denominador P(E)',
        question: '¿Cómo cerrás el denominador?',
        options: [
          {
            id: 'den_ok',
            label: 'Probabilidad Total P(L₁)P(E|L₁) + P(L₂)P(E|L₂)',
            tex: String.raw`0.65\,P(E\mid L_1) + 0.35\,P(E\mid L_2)`,
          },
          {
            id: 'den_sum',
            label: 'Suma sin priors',
            tex: String.raw`P(E\mid L_1) + P(E\mid L_2)`,
          },
          {
            id: 'den_one',
            label: 'Dividir por 0.35',
            tex: String.raw`0.35`,
          },
        ],
        correctOptionId: 'den_ok',
        hintIfWrong: 'El denominador siempre es la suma de todas las ramas conjuntas.',
      },
    ],
    masterFormulaTex: String.raw`P(L_2 \mid X<985) = \frac{0.35\,\Phi(-0.8333)}{0.65\,\Phi(-1.5) + 0.35\,\Phi(-0.8333)}`,
    takeaway: 'Cuando cada proveedor tiene su propia distribución Normal, la Normal te da las verosimilitudes para alimentar Bayes.',
  },
  {
    id: 'sb-06',
    category: 'Condicional',
    title: 'Condicional sobre Binomial sin achicar n',
    statement:
      'El 20% de los paquetes tiene falla de sellado en forma independiente. Revisás 6 paquetes. Sabiendo que hubo menos de 4 fallados, ¿cuál es la probabilidad de que haya habido más de 1 fallado?',
    slots: [
      {
        id: 'model',
        stepTitle: '1. Modelo base',
        question: '¿Sobre qué variable aleatoria se definen ambos eventos?',
        options: [
          { id: 'm_ok', label: 'Binomial(6, 0.20)', tex: String.raw`X \sim B(n=6,\, p=0.20)` },
          { id: 'm_3', label: 'Binomial(3, 0.20)', tex: String.raw`X \sim B(n=3,\, p=0.20)` },
          { id: 'm_hg', label: 'Hipergeométrica(6, 4, 1)', tex: String.raw`X \sim H(6, 4, 1)` },
        ],
        correctOptionId: 'm_ok',
        hintIfWrong: 'No se achica n: la variable sigue siendo X ~ B(6, 0.20).',
      },
      {
        id: 'events',
        stepTitle: '2. Traducción de bordes discretos',
        question: '"Más de 1" (A) y "Menos de 4" (B) en enteros son:',
        options: [
          {
            id: 'ev_ok',
            label: 'A: X ≥ 2  y  B: X ≤ 3',
            tex: String.raw`A=\{X \ge 2\},\quad B=\{X \le 3\}`,
          },
          {
            id: 'ev_bad1',
            label: 'A: X ≥ 1  y  B: X ≤ 4',
            tex: String.raw`A=\{X \ge 1\},\quad B=\{X \le 4\}`,
          },
          {
            id: 'ev_bad2',
            label: 'A: X ≥ 2  y  B: X ≤ 4',
            tex: String.raw`A=\{X \ge 2\},\quad B=\{X \le 4\}`,
          },
        ],
        correctOptionId: 'ev_ok',
        hintIfWrong: 'Más de 1 empieza en 2 (≥ 2); menos de 4 termina en 3 (≤ 3).',
      },
      {
        id: 'inter',
        stepTitle: '3. Numerador P(A ∩ B)',
        question: '¿Qué valores enteros están en A ∩ B = {X ≥ 2} ∩ {X ≤ 3}?',
        options: [
          { id: 'in_23', label: 'X = 2 y X = 3', tex: String.raw`P(2 \le X \le 3) = P(X=2)+P(X=3)` },
          { id: 'in_14', label: 'X = 1, 2, 3, 4', tex: String.raw`P(1 \le X \le 4)` },
          { id: 'in_prod', label: 'Producto P(A)·P(B)', tex: String.raw`P(X \ge 2)\cdot P(X \le 3)` },
        ],
        correctOptionId: 'in_23',
        hintIfWrong: 'La intersección pide que sea ≥ 2 y ≤ 3 al mismo tiempo: solo 2 y 3.',
      },
      {
        id: 'den',
        stepTitle: '4. Denominador P(B)',
        question: '¿Por qué probabilidad dividís?',
        options: [
          { id: 'd_le3', label: 'P(X ≤ 3)', tex: String.raw`P(X \le 3) = P(0)+P(1)+P(2)+P(3)` },
          { id: 'd_ge2', label: 'P(X ≥ 2)', tex: String.raw`P(X \ge 2)` },
          { id: 'd_1', label: '1 (sin dividir)', tex: String.raw`1` },
        ],
        correctOptionId: 'd_le3',
        hintIfWrong: 'El evento condicionante es B ("menos de 4") → P(X ≤ 3).',
      },
    ],
    masterFormulaTex: String.raw`P(X > 1 \mid X < 4) = \frac{P(2 \le X \le 3)}{P(X \le 3)} = \frac{P(X=2)+P(X=3)}{P(X \le 3)}`,
    takeaway: 'En condicionales discretas, primero traducí bordes (<, >) a intervalos cerrados e intersecá los conjuntos enteros.',
  },
  {
    id: 'sb-07',
    category: 'Bayes',
    title: 'Test de antígenos y prevalencia',
    statement:
      'El 4% de los viajeros porta un virus (V). Un test rápido detecta al 90% de los portadores (P(+ | V) = 0.90), pero da falso positivo en el 6% de los sanos (P(+ | V̄) = 0.06). Un viajero da positivo (+). ¿Probabilidad de que porte el virus?',
    slots: [
      {
        id: 'target',
        stepTitle: '1. Incógnita del problema',
        question: 'Elegí la condicional pedida:',
        options: [
          { id: 't_vg', label: 'P(V | +)', tex: String.raw`P(V \mid +)` },
          { id: 't_pv', label: 'P(+ | V)', tex: String.raw`P(+ \mid V)` },
          { id: 't_nv', label: 'P(V̄ | −)', tex: String.raw`P(\bar{V} \mid -)` },
        ],
        correctOptionId: 't_vg',
        hintIfWrong: 'El dato es que dio positivo (+) y buscás si porta el virus (V).',
      },
      {
        id: 'num',
        stepTitle: '2. Numerador P(V ∩ +)',
        question: '¿Cómo se calcula la rama de verdaderos positivos?',
        options: [
          { id: 'n_ok', label: '0.04 · 0.90', tex: String.raw`P(V)P(+ \mid V) = 0.04 \cdot 0.90` },
          { id: 'n_bad', label: '0.96 · 0.90', tex: String.raw`0.96 \cdot 0.90` },
          { id: 'n_only', label: 'Solo 0.90', tex: String.raw`0.90` },
        ],
        correctOptionId: 'n_ok',
        hintIfWrong: 'Prevalencia P(V) = 0.04 multiplicada por sensibilidad P(+ | V) = 0.90.',
      },
      {
        id: 'other_branch',
        stepTitle: '3. Segunda rama del denominador P(V̄ ∩ +)',
        question: 'Los sanos que dan positivo aportan:',
        options: [
          { id: 'o_ok', label: '0.96 · 0.06', tex: String.raw`P(\bar{V})P(+ \mid \bar{V}) = 0.96 \cdot 0.06` },
          { id: 'o_bad1', label: '0.96 · 0.94', tex: String.raw`0.96 \cdot 0.94` },
          { id: 'o_bad2', label: '0.04 · 0.06', tex: String.raw`0.04 \cdot 0.06` },
        ],
        correctOptionId: 'o_ok',
        hintIfWrong: 'Sano es P(V̄) = 1 − 0.04 = 0.96 y falso positivo es P(+ | V̄) = 0.06.',
      },
      {
        id: 'den',
        stepTitle: '4. Denominador total P(+)',
        question: 'Armá la probabilidad total de test positivo:',
        options: [
          { id: 'd_ok', label: '0.04·0.90 + 0.96·0.06', tex: String.raw`0.04\cdot 0.90 + 0.96\cdot 0.06` },
          { id: 'd_bad', label: '0.90 + 0.06', tex: String.raw`0.90 + 0.06` },
          { id: 'd_bad2', label: '0.04 + 0.96', tex: String.raw`0.04 + 0.96` },
        ],
        correctOptionId: 'd_ok',
        hintIfWrong: 'Sumá verdaderos positivos + falsos positivos.',
      },
    ],
    masterFormulaTex: String.raw`P(V \mid +) = \frac{0.04 \cdot 0.90}{0.04 \cdot 0.90 + 0.96 \cdot 0.06} = \frac{0.0360}{0.0936} \approx 0.3846`,
    takeaway: 'Aunque el test tenga 90% de sensibilidad, si la prevalencia es baja (4%), más de la mitad de los positivos pueden ser falsos positivos.',
  },
];

// ============================================================================
// 4. SIMULADOR EXPRESS "MODO PRE-PAPEL" (5 ejes del examen × 3 consignas = 15)
// ============================================================================

export type ExamAxis =
  | 'Descriptiva'
  | 'Bayes / Condicional'
  | 'Discretas'
  | 'Normal'
  | 'Combinados';

export interface PrePaperPrompt {
  id: string;
  axis: ExamAxis;
  title: string;
  statement: string;
  variableOptions: string[];
  correctVariable: string;
  modelOptions: string[];
  correctModel: string;
  paramOptions: string[];
  correctParam: string;
  inequalityOptions: string[];
  correctInequality: string;
  summaryTex: string;
  calculatorPreset: CalculatorPreset;
}

export const PRE_PAPER_BANK: PrePaperPrompt[] = [
  // --- EJE 1: Descriptiva ---
  {
    id: 'pp-desc-1',
    axis: 'Descriptiva',
    title: 'Demoras en ventanilla con extremos',
    statement:
      'Se midieron 19 tiempos de atención (seg): [10, 12, 14, 15, 16, 16, 17, 18, 18, 19, 20, 21, 22, 24, 25, 28, 30, 58, 65] con u = 1. Evaluá homogeneidad (CV), P₇₅ y outliers.',
    variableOptions: [
      'X: tiempo de atención (seg, muestra empírica)',
      'X: cantidad de clientes por hora',
      'X: proporción poblacional conocida',
    ],
    correctVariable: 'X: tiempo de atención (seg, muestra empírica)',
    modelOptions: [
      'Descriptiva: Tabla Sturges + Tukey + CV',
      'Normal teórica conocida N(μ, σ)',
      'Poisson(λ = 19)',
    ],
    correctModel: 'Descriptiva: Tabla Sturges + Tukey + CV',
    paramOptions: [
      'n = 19, k = round(1 + 3.322 log₁₀ 19) = 5, u = 1',
      'n = 19, k = 4 (truncado), u = 0.5',
      'n = 19, μ = 19, σ = 1',
    ],
    correctParam: 'n = 19, k = round(1 + 3.322 log₁₀ 19) = 5, u = 1',
    inequalityOptions: [
      'Homogénea si CV < 20%; outlier si x > Q₃ + 1.5·RI',
      'Homogénea si CV > 50%; outlier si x > x̄ + σ',
      'Simétrica si x̄ > Me',
    ],
    correctInequality: 'Homogénea si CV < 20%; outlier si x > Q₃ + 1.5·RI',
    summaryTex: String.raw`k = \text{round}(5.25) = 5,\quad CV = \frac{s}{\bar{x}}\cdot 100\%,\quad f_2 = Q_3 + 1.5\,RI`,
    calculatorPreset: {
      distribution: 'descriptive',
      label: 'Pre-Papel: Demoras con outliers',
      rawData: [10, 12, 14, 15, 16, 16, 17, 18, 18, 19, 20, 21, 22, 24, 25, 28, 30, 58, 65],
      precisionU: 1,
      percentileK: 75,
    },
  },
  {
    id: 'pp-desc-2',
    axis: 'Descriptiva',
    title: 'Pesos con precisión decimal u = 0.1',
    statement:
      'Tenés 16 pesos de paquetes en kg (u = 0.1): [4.8, 5.0, 5.1, 4.9, 5.2, 5.3, 5.0, 5.1, 4.7, 5.4, 5.1, 5.2, 5.0, 4.9, 5.3, 5.5]. Verificá k por Sturges, el percentil 90 (P₉₀) y si CV < 20%.',
    variableOptions: [
      'X: peso del paquete (kg, muestra continua)',
      'X: cantidad de paquetes fallados',
      'X: tasa de producción por minuto',
    ],
    correctVariable: 'X: peso del paquete (kg, muestra continua)',
    modelOptions: [
      'Descriptiva: Intervalos con u = 0.1 y Percentil',
      'Binomial B(16, 0.9)',
      'Hipergeométrica H(16, 5, 1)',
    ],
    correctModel: 'Descriptiva: Intervalos con u = 0.1 y Percentil',
    paramOptions: [
      'n = 16, k = round(1 + 3.322 log₁₀ 16) = 5, u = 0.1',
      'n = 16, k = 4, u = 1',
      'λ = 5.1, u = 0.1',
    ],
    correctParam: 'n = 16, k = round(1 + 3.322 log₁₀ 16) = 5, u = 0.1',
    inequalityOptions: [
      'P₉₀ deja 90% por debajo; homogénea si CV < 20%',
      'P₉₀ deja 90% por encima; homogénea si CV > 20%',
      'Outlier si x < Q₁ − RI',
    ],
    correctInequality: 'P₉₀ deja 90% por debajo; homogénea si CV < 20%',
    summaryTex: String.raw`k = \text{round}(5.00) = 5,\quad LI_1 = x_{\min} - \frac{u}{2} = 4.65,\quad P_{90}`,
    calculatorPreset: {
      distribution: 'descriptive',
      label: 'Pre-Papel: Pesos u = 0.1 kg',
      rawData: [4.8, 5.0, 5.1, 4.9, 5.2, 5.3, 5.0, 5.1, 4.7, 5.4, 5.1, 5.2, 5.0, 4.9, 5.3, 5.5],
      precisionU: 0.1,
      percentileK: 90,
    },
  },
  {
    id: 'pp-desc-3',
    axis: 'Descriptiva',
    title: 'Tiempos de atención homogéneos',
    statement:
      'Se registraron 20 tiempos en minutos (u = 1): [18, 20, 21, 19, 22, 20, 21, 23, 19, 20, 22, 21, 18, 24, 20, 21, 22, 19, 20, 21]. Chequeá amplitud de intervalos, CV y P₉₀.',
    variableOptions: [
      'X: tiempo de atención (min, n = 20)',
      'X: llegadas de clientes en 20 min',
      'X: proporción de atenciones rápidas',
    ],
    correctVariable: 'X: tiempo de atención (min, n = 20)',
    modelOptions: [
      'Descriptiva: Tabla 9 columnas + CV',
      'Poisson(λ = 20)',
      'Bayes 2 causas',
    ],
    correctModel: 'Descriptiva: Tabla 9 columnas + CV',
    paramOptions: [
      'n = 20, k = round(5.32) = 5, u = 1',
      'n = 20, k = 6, u = 1',
      'μ = 20.5, σ² = 20',
    ],
    correctParam: 'n = 20, k = round(5.32) = 5, u = 1',
    inequalityOptions: [
      'CV < 20% ⇒ muestra homogénea y x̄ representativa',
      'CV < 20% ⇒ muestra heterogénea',
      'P₉₀ = Q₁',
    ],
    correctInequality: 'CV < 20% ⇒ muestra homogénea y x̄ representativa',
    summaryTex: String.raw`k = \text{round}(1+3.322\log_{10}20)=5,\quad CV = \frac{s}{\bar{x}}\cdot 100\% < 20\%`,
    calculatorPreset: {
      distribution: 'descriptive',
      label: 'Pre-Papel: Tiempos homogéneos',
      rawData: [18, 20, 21, 19, 22, 20, 21, 23, 19, 20, 22, 21, 18, 24, 20, 21, 22, 19, 20, 21],
      precisionU: 1,
      percentileK: 90,
    },
  },

  // --- EJE 2: Bayes / Condicional ---
  {
    id: 'pp-bayes-1',
    axis: 'Bayes / Condicional',
    title: 'Tres máquinas y pieza defectuosa',
    statement:
      'M1 produce 50% (2% defectos), M2 produce 30% (4% defectos) y M3 produce 20% (5% defectos). Elegida una pieza defectuosa (D), hallá P(M₂ | D).',
    variableOptions: [
      'Sucesos: M₁, M₂, M₃ (causas) y D (pieza defectuosa)',
      'X: cantidad de máquinas en la fábrica',
      'X: peso de la pieza en gramos',
    ],
    correctVariable: 'Sucesos: M₁, M₂, M₃ (causas) y D (pieza defectuosa)',
    modelOptions: [
      'Teorema de Bayes + Probabilidad Total (3 causas)',
      'Binomial B(n = 3, p = 0.04)',
      'Hipergeométrica H(100, 30, 1)',
    ],
    correctModel: 'Teorema de Bayes + Probabilidad Total (3 causas)',
    paramOptions: [
      'Priors (0.50, 0.30, 0.20) y P(D|Mᵢ) = (0.02, 0.04, 0.05)',
      'Priors (1/3, 1/3, 1/3) y P(D|Mᵢ) = (0.02, 0.04, 0.05)',
      'n = 3, p = 0.30',
    ],
    correctParam: 'Priors (0.50, 0.30, 0.20) y P(D|Mᵢ) = (0.02, 0.04, 0.05)',
    inequalityOptions: [
      'P(M₂ | D) = P(M₂)P(D | M₂) / ∑ P(Mᵢ)P(D | Mᵢ)',
      'P(M₂ | D) = P(D | M₂) = 0.04',
      'P(M₂ | D) = P(M₂) / (0.02+0.04+0.05)',
    ],
    correctInequality: 'P(M₂ | D) = P(M₂)P(D | M₂) / ∑ P(Mᵢ)P(D | Mᵢ)',
    summaryTex: String.raw`P(M_2 \mid D) = \frac{0.30 \cdot 0.04}{0.50\cdot 0.02 + 0.30\cdot 0.04 + 0.20\cdot 0.05} = 0.375`,
    calculatorPreset: {
      distribution: 'bayes',
      label: 'Pre-Papel: 3 Máquinas (Bayes)',
      causes: [
        { name: 'Máquina 1', prior: 0.5, likelihood: 0.02 },
        { name: 'Máquina 2', prior: 0.3, likelihood: 0.04 },
        { name: 'Máquina 3', prior: 0.2, likelihood: 0.05 },
      ],
    },
  },
  {
    id: 'pp-bayes-2',
    axis: 'Bayes / Condicional',
    title: 'Control de calidad en 2 turnos',
    statement:
      'El turno Día fabrica 70% de los envases (1.5% fallados) y el turno Noche el 30% (4.5% fallados). Si un envase sale fallado (F), calculá P(Noche | F).',
    variableOptions: [
      'Sucesos: Día, Noche (turnos) y F (envase fallado)',
      'X: horas trabajadas en cada turno',
      'X: litros por envase',
    ],
    correctVariable: 'Sucesos: Día, Noche (turnos) y F (envase fallado)',
    modelOptions: [
      'Teorema de Bayes (2 causas)',
      'Poisson(λ = 4.5)',
      'Normal N(0.70, 0.30)',
    ],
    correctModel: 'Teorema de Bayes (2 causas)',
    paramOptions: [
      'P(Día)=0.70, P(F|Día)=0.015; P(Noche)=0.30, P(F|Noche)=0.045',
      'P(Día)=0.50, P(Noche)=0.50; P(F)=0.06',
      'n = 2, p = 0.045',
    ],
    correctParam: 'P(Día)=0.70, P(F|Día)=0.015; P(Noche)=0.30, P(F|Noche)=0.045',
    inequalityOptions: [
      'P(Noche | F) = (0.30·0.045) / (0.70·0.015 + 0.30·0.045)',
      'P(Noche | F) = 0.045',
      'P(Noche | F) = 0.30 / (0.015 + 0.045)',
    ],
    correctInequality: 'P(Noche | F) = (0.30·0.045) / (0.70·0.015 + 0.30·0.045)',
    summaryTex: String.raw`P(\text{Noche} \mid F) = \frac{0.0135}{0.0105 + 0.0135} = \frac{0.0135}{0.0240} = 0.5625`,
    calculatorPreset: {
      distribution: 'bayes',
      label: 'Pre-Papel: Turno Día vs Noche',
      causes: [
        { name: 'Turno Día', prior: 0.7, likelihood: 0.015 },
        { name: 'Turno Noche', prior: 0.3, likelihood: 0.045 },
      ],
    },
  },
  {
    id: 'pp-bayes-3',
    axis: 'Bayes / Condicional',
    title: 'Condicional sobre Binomial sin achicar n',
    statement:
      'En una línea de empaque, el 15% de las cajas tiene falla estética en forma independiente. Revisás n = 8 cajas. Sabiendo que hubo al menos 1 con falla, calculá P(exactamente 2 con falla).',
    variableOptions: [
      'X: cantidad de cajas con falla estética en n = 8',
      'X: cantidad de cajas en 7 restantes',
      'X: tiempo entre fallas',
    ],
    correctVariable: 'X: cantidad de cajas con falla estética en n = 8',
    modelOptions: [
      'Binomial + Condicional P(A | B) sin achicar n',
      'Binomial reducida B(7, 0.15)',
      'Hipergeométrica H(8, 2, 1)',
    ],
    correctModel: 'Binomial + Condicional P(A | B) sin achicar n',
    paramOptions: [
      'n = 8, p = 0.15, evento A: X = 2, condición B: X ≥ 1',
      'n = 7, p = 0.15, evento X = 1',
      'λ = 1.2, X = 2',
    ],
    correctParam: 'n = 8, p = 0.15, evento A: X = 2, condición B: X ≥ 1',
    inequalityOptions: [
      'P(X = 2 | X ≥ 1) = P(X = 2) / P(X ≥ 1)',
      'P(Y = 1) con Y ~ B(7, 0.15)',
      'P(X = 2) · P(X ≥ 1)',
    ],
    correctInequality: 'P(X = 2 | X ≥ 1) = P(X = 2) / P(X ≥ 1)',
    summaryTex: String.raw`X \sim B(8, 0.15),\quad P(X = 2 \mid X \ge 1) = \frac{P(X=2)}{1 - P(X=0)}`,
    calculatorPreset: {
      distribution: 'binomial',
      label: 'Pre-Papel: Condicional Binomial B(8, 0.15)',
      n: 8,
      p: 0.15,
      operator: '=',
      x: 2,
      conditionOperator: '>=',
      conditionX: 1,
    },
  },

  // --- EJE 3: Discretas ---
  {
    id: 'pp-disc-1',
    axis: 'Discretas',
    title: 'Call center con ajuste de λ y borde estricto',
    statement:
      'Un soporte técnico recibe 9 consultas por hora según Poisson. Calculá la probabilidad de recibir menos de 4 consultas en un intervalo de 20 minutos.',
    variableOptions: [
      'X: cantidad de consultas en 20 minutos',
      'X: tiempo entre consultas',
      'X: consultas en 1 hora fija',
    ],
    correctVariable: 'X: cantidad de consultas en 20 minutos',
    modelOptions: [
      'Poisson con λ ajustado por regla de tres',
      'Binomial B(20, 0.15)',
      'Normal(μ = 3, σ = 3)',
    ],
    correctModel: 'Poisson con λ ajustado por regla de tres',
    paramOptions: [
      'λ = 9 · (20 / 60) = 3 consultas en 20 min',
      'λ = 9 consultas',
      'λ = 9 · 20 = 180',
    ],
    correctParam: 'λ = 9 · (20 / 60) = 3 consultas en 20 min',
    inequalityOptions: [
      'P(X < 4) = P(X ≤ 3)',
      'P(X < 4) = P(X ≤ 4)',
      'P(X < 4) = 1 − P(X ≤ 3)',
    ],
    correctInequality: 'P(X < 4) = P(X ≤ 3)',
    summaryTex: String.raw`X \sim \text{Poisson}(\lambda=3),\quad P(X < 4) = P(X \le 3) \approx 0.6472`,
    calculatorPreset: {
      distribution: 'poisson',
      label: 'Pre-Papel: Poisson(λ=3), X < 4',
      lambda: 3,
      operator: '<',
      x: 4,
    },
  },
  {
    id: 'pp-disc-2',
    axis: 'Discretas',
    title: 'Muestra sin reposición en lote finito',
    statement:
      'En una caja hay 20 tornillos, de los cuales 5 son defectuosos. Extraés 6 tornillos al azar sin reposición. Calculá la probabilidad de sacar al menos 2 defectuosos.',
    variableOptions: [
      'X: cantidad de tornillos defectuosos en los 6 extraídos',
      'X: peso del tornillo',
      'X: tornillos hasta el primer defecto',
    ],
    correctVariable: 'X: cantidad de tornillos defectuosos en los 6 extraídos',
    modelOptions: [
      'Hipergeométrica clásica H(N, M, n)',
      'Binomial B(6, 0.25)',
      'Poisson(λ = 1.5)',
    ],
    correctModel: 'Hipergeométrica clásica H(N, M, n)',
    paramOptions: [
      'N = 20, M = 5, n = 6',
      'N = 20, M = 6, n = 5',
      'n = 6, p = 0.25',
    ],
    correctParam: 'N = 20, M = 5, n = 6',
    inequalityOptions: [
      'P(X ≥ 2) = 1 − P(X ≤ 1)',
      'P(X ≥ 2) = 1 − P(X ≤ 2)',
      'P(X = 2)',
    ],
    correctInequality: 'P(X ≥ 2) = 1 − P(X ≤ 1)',
    summaryTex: String.raw`X \sim H(N=20,\, M=5,\, n=6),\quad P(X \ge 2) = 1 - P(X \le 1)`,
    calculatorPreset: {
      distribution: 'hypergeometric',
      label: 'Pre-Papel: H(20, 5, 6), X ≥ 2',
      N: 20,
      M: 5,
      n: 6,
      operator: '>=',
      x: 2,
    },
  },
  {
    id: 'pp-disc-3',
    axis: 'Discretas',
    title: 'Sobres con 3 categorías (Multivariada)',
    statement:
      'De un bolillero con 15 bolillas (6 rojas, 5 azules, 4 verdes) extraés 4 sin reposición. Calculá la probabilidad de sacar 2 rojas, 1 azul y 1 verde.',
    variableOptions: [
      '(R, A, V): vector de cantidades de cada color en 4 extracciones',
      'X: cantidad de bolillas en el bolillero',
      'X: tiempo de extracción',
    ],
    correctVariable: '(R, A, V): vector de cantidades de cada color en 4 extracciones',
    modelOptions: [
      'Hipergeométrica Multivariada (3 categorías)',
      'Binomial B(4, 6/15)',
      'Poisson(λ = 4)',
    ],
    correctModel: 'Hipergeométrica Multivariada (3 categorías)',
    paramOptions: [
      'N = (6, 5, 4), r = (2, 1, 1)',
      'N = 15, M = 6, n = 4',
      'n = 4, p = 0.40',
    ],
    correctParam: 'N = (6, 5, 4), r = (2, 1, 1)',
    inequalityOptions: [
      'P(R=2, A=1, V=1) = C(6,2)·C(5,1)·C(4,1) / C(15,4)',
      'P(R=2) = C(6,2)·C(9,2) / C(15,4)',
      '(6/15)² · (5/15) · (4/15)',
    ],
    correctInequality: 'P(R=2, A=1, V=1) = C(6,2)·C(5,1)·C(4,1) / C(15,4)',
    summaryTex: String.raw`P(2,1,1) = \frac{\binom{6}{2}\binom{5}{1}\binom{4}{1}}{\binom{15}{4}} = \frac{300}{1365} \approx 0.2198`,
    calculatorPreset: {
      distribution: 'hypergeometric_multi',
      label: 'Pre-Papel: HG Multivariada (6,5,4)',
      groupsN: [6, 5, 4],
      drawsR: [2, 1, 1],
    },
  },

  // --- EJE 4: Normal ---
  {
    id: 'pp-norm-1',
    axis: 'Normal',
    title: 'Varianza dada + cola superior (20% superior)',
    statement:
      'La duración de una batería sigue X ~ N(μ = 40 h, σ² = 25 h²). ¿Por encima de qué duración se ubica el 20% superior de las baterías?',
    variableOptions: [
      'X: duración de la batería en horas (continua)',
      'X: cantidad de baterías que superan 40 h',
      'X: fallas por hora',
    ],
    correctVariable: 'X: duración de la batería en horas (continua)',
    modelOptions: [
      'Normal Inversa (búsqueda de cuantil P₈₀)',
      'Normal Directa P(X > 20)',
      'Despeje de μ y σ',
    ],
    correctModel: 'Normal Inversa (búsqueda de cuantil P₈₀)',
    paramOptions: [
      'μ = 40, σ = √25 = 5, área derecha = 0.20 (Φ = 0.80)',
      'μ = 40, σ = 25, Φ = 0.20',
      'μ = 40, σ = 5, Φ = 0.20',
    ],
    correctParam: 'μ = 40, σ = √25 = 5, área derecha = 0.20 (Φ = 0.80)',
    inequalityOptions: [
      'P(X > x₀) = 0.20 ⇔ x₀ = μ + z₀.₈₀ · σ',
      'P(X ≤ x₀) = 0.20 ⇔ x₀ = μ + z₀.₂₀ · σ',
      'Z = (20 − 40) / 5',
    ],
    correctInequality: 'P(X > x₀) = 0.20 ⇔ x₀ = μ + z₀.₈₀ · σ',
    summaryTex: String.raw`\sigma = \sqrt{25} = 5,\quad P(X > x_0)=0.20 \iff x_0 = 40 + 0.8416 \cdot 5 \approx 44.21\text{ h}`,
    calculatorPreset: {
      distribution: 'normal',
      label: 'Pre-Papel: Normal Inversa (20% sup)',
      normalMode: 'inverse',
      mu: 40,
      sigma: 5,
      normalInverseMode: 'right',
      targetProb: 0.2,
    },
  },
  {
    id: 'pp-norm-2',
    axis: 'Normal',
    title: 'Despeje de μ y σ con dos cuantiles',
    statement:
      'El peso de bolsas de café es Normal. El 15.87% pesa menos de 485 g y el 2.28% pesa más de 530 g. Hallá μ y σ.',
    variableOptions: [
      'X: peso de la bolsa de café (g)',
      'X: cantidad de bolsas livianas',
      'X: peso promedio muestral',
    ],
    correctVariable: 'X: peso de la bolsa de café (g)',
    modelOptions: [
      'Normal: Despeje de μ y σ (sistema 2×2)',
      'Normal Directa entre 485 y 530',
      'Descriptiva agrupada',
    ],
    correctModel: 'Normal: Despeje de μ y σ (sistema 2×2)',
    paramOptions: [
      'x₁=485 (P izq=0.1587 → z₁=-1) y x₂=530 (P der=0.0228 → z₂=+2)',
      'x₁=485 (z₁=+1) y x₂=530 (z₂=-2)',
      'μ=500 y σ=15 directamente',
    ],
    correctParam: 'x₁=485 (P izq=0.1587 → z₁=-1) y x₂=530 (P der=0.0228 → z₂=+2)',
    inequalityOptions: [
      '485 = μ + z₁·σ  y  530 = μ + z₂·σ',
      '485 = μ − 2σ  y  530 = μ + σ',
      'P(485 ≤ X ≤ 530) = 0.9544',
    ],
    correctInequality: '485 = μ + z₁·σ  y  530 = μ + z₂·σ',
    summaryTex: String.raw`485 = \mu - 1\sigma,\; 530 = \mu + 2\sigma \;\Rightarrow\; 3\sigma = 45 \Rightarrow \sigma = 15,\; \mu = 500`,
    calculatorPreset: {
      distribution: 'normal',
      label: 'Pre-Papel: Despeje μ y σ',
      normalMode: 'solve',
      solveX1: 485,
      solveP1: 0.1587,
      solveType1: 'left',
      solveX2: 530,
      solveP2: 0.0228,
      solveType2: 'right',
    },
  },
  {
    id: 'pp-norm-3',
    axis: 'Normal',
    title: 'Intervalo central en Normal directa',
    statement:
      'El diámetro de arandelas es Normal con μ = 25 mm y σ = 0.5 mm. Una arandela es aceptada si mide entre 24.2 mm y 25.8 mm. Calculá la proporción aceptada.',
    variableOptions: [
      'X: diámetro de la arandela (mm)',
      'X: cantidad de arandelas aceptadas en un lote',
      'X: errores por metro',
    ],
    correctVariable: 'X: diámetro de la arandela (mm)',
    modelOptions: [
      'Normal Directa (intervalo entre x₁ y x₂)',
      'Normal Inversa central',
      'Binomial B(25, 0.5)',
    ],
    correctModel: 'Normal Directa (intervalo entre x₁ y x₂)',
    paramOptions: [
      'μ = 25, σ = 0.5, intervalo [24.2, 25.8]',
      'μ = 25, σ² = 0.5, intervalo [24.2, 25.8]',
      'μ = 25, σ = 0.8',
    ],
    correctParam: 'μ = 25, σ = 0.5, intervalo [24.2, 25.8]',
    inequalityOptions: [
      'P(24.2 ≤ X ≤ 25.8) = Φ(1.6) − Φ(−1.6)',
      'P(24.2 ≤ X ≤ 25.8) = Φ(1.6) + Φ(−1.6)',
      'P(X ≤ 24.2)',
    ],
    correctInequality: 'P(24.2 ≤ X ≤ 25.8) = Φ(1.6) − Φ(−1.6)',
    summaryTex: String.raw`Z_1 = \frac{24.2-25}{0.5} = -1.6,\; Z_2 = +1.6 \;\Rightarrow\; \Phi(1.6)-\Phi(-1.6) \approx 0.8904`,
    calculatorPreset: {
      distribution: 'normal',
      label: 'Pre-Papel: Normal directa [24.2, 25.8]',
      normalMode: 'direct',
      mu: 25,
      sigma: 0.5,
      normalDirectMode: 'between',
      x: 24.2,
      x2: 25.8,
    },
  },

  // --- EJE 5: Combinados ---
  {
    id: 'pp-comb-1',
    axis: 'Combinados',
    title: 'Limones: Normal → Binomial',
    statement:
      'El diámetro de los limones es X ~ N(6.2, 0.4) cm. Se descarta si X < 5.6 cm. Si tomás una bolsa de 12 limones independientes, hallá la probabilidad de tener como máximo 2 descartados.',
    variableOptions: [
      'Etapa 1: X (diámetro en cm) | Etapa 2: Y (descartados en 12)',
      'X: diámetro promedio de los 12 limones únicamente',
      'X: limones por árbol (Poisson)',
    ],
    correctVariable: 'Etapa 1: X (diámetro en cm) | Etapa 2: Y (descartados en 12)',
    modelOptions: [
      'Combinado: Normal → Binomial',
      'Normal directa con μ = 12·6.2',
      'Poisson → Binomial',
    ],
    correctModel: 'Combinado: Normal → Binomial',
    paramOptions: [
      'Etapa 1: N(6.2, 0.4) → p = P(X<5.6); Etapa 2: B(n=12, p)',
      'Etapa 1: N(6.2, 0.4); Etapa 2: H(12, 2, p)',
      'B(12, 0.4)',
    ],
    correctParam: 'Etapa 1: N(6.2, 0.4) → p = P(X<5.6); Etapa 2: B(n=12, p)',
    inequalityOptions: [
      'p = Φ(−1.5) ≈ 0.0668  y  P(Y ≤ 2)',
      'p = 1 − Φ(−1.5)  y  P(Y < 2)',
      'P(Y = 2)',
    ],
    correctInequality: 'p = Φ(−1.5) ≈ 0.0668  y  P(Y ≤ 2)',
    summaryTex: String.raw`p = \Phi\!\left(\frac{5.6-6.2}{0.4}\right) = \Phi(-1.5) \approx 0.0668 \;\Rightarrow\; Y \sim B(12, 0.0668),\; P(Y \le 2)`,
    calculatorPreset: {
      distribution: 'normal',
      label: 'Pre-Papel Et.1: Limones N(6.2, 0.4) → luego Encadenar',
      normalMode: 'direct',
      mu: 6.2,
      sigma: 0.4,
      normalDirectMode: '<=',
      x: 5.6,
    },
  },
  {
    id: 'pp-comb-2',
    axis: 'Combinados',
    title: 'Servidores: Poisson → Binomial',
    statement:
      'Un servidor tiene en promedio 1.2 caídas por día según Poisson. Un día es "estable" si tiene a lo sumo 1 caída. En 5 días hábiles independientes, calculá la probabilidad de que al menos 4 días sean estables.',
    variableOptions: [
      'Etapa 1: X (caídas/día) | Etapa 2: Y (días estables en 5)',
      'X: caídas en 5 días directamente',
      'X: duración de la caída (Normal)',
    ],
    correctVariable: 'Etapa 1: X (caídas/día) | Etapa 2: Y (días estables en 5)',
    modelOptions: [
      'Combinado: Poisson → Binomial',
      'Poisson(λ = 6) únicamente',
      'Normal → Binomial',
    ],
    correctModel: 'Combinado: Poisson → Binomial',
    paramOptions: [
      'Etapa 1: Poisson(λ=1.2) → p = P(X ≤ 1); Etapa 2: B(n=5, p)',
      'Etapa 1: Poisson(λ=6); Etapa 2: B(n=5, 0.2)',
      'B(5, 1.2)',
    ],
    correctParam: 'Etapa 1: Poisson(λ=1.2) → p = P(X ≤ 1); Etapa 2: B(n=5, p)',
    inequalityOptions: [
      'p = P(X ≤ 1) ≈ 0.6626  y  P(Y ≥ 4)',
      'p = P(X < 1)  y  P(Y > 4)',
      'P(Y = 4)',
    ],
    correctInequality: 'p = P(X ≤ 1) ≈ 0.6626  y  P(Y ≥ 4)',
    summaryTex: String.raw`X \sim \text{Poisson}(1.2),\; p = P(X \le 1) \approx 0.6626 \;\Rightarrow\; Y \sim B(5, 0.6626),\; P(Y \ge 4)`,
    calculatorPreset: {
      distribution: 'poisson',
      label: 'Pre-Papel Et.1: Servidor Poisson(1.2) → luego Encadenar',
      lambda: 1.2,
      operator: '<=',
      x: 1,
    },
  },
  {
    id: 'pp-comb-3',
    axis: 'Combinados',
    title: 'Cajas de tornillos: Binomial → Binomial',
    statement:
      'Cada tornillo tiene 4% de falla independiente. Se arman cajas de 10 tornillos. Una caja es "perfecta" si no tiene fallas. Si comprás 6 cajas, hallá la probabilidad de tener al menos 5 cajas perfectas.',
    variableOptions: [
      'Etapa 1: X (fallas en 1 caja de 10) | Etapa 2: Y (cajas perfectas de 6)',
      'X: fallas en 60 tornillos juntos',
      'X: largo del tornillo',
    ],
    correctVariable: 'Etapa 1: X (fallas en 1 caja de 10) | Etapa 2: Y (cajas perfectas de 6)',
    modelOptions: [
      'Combinado: Binomial → Binomial',
      'Binomial única B(60, 0.04)',
      'Hipergeométrica H(60, 10, 6)',
    ],
    correctModel: 'Combinado: Binomial → Binomial',
    paramOptions: [
      'Etapa 1: B(10, 0.04) → p = P(X=0); Etapa 2: B(n=6, p)',
      'Etapa 1: B(6, 0.04); Etapa 2: B(10, p)',
      'Poisson(λ = 0.4)',
    ],
    correctParam: 'Etapa 1: B(10, 0.04) → p = P(X=0); Etapa 2: B(n=6, p)',
    inequalityOptions: [
      'p = P(X = 0) = 0.96¹⁰ ≈ 0.6648  y  P(Y ≥ 5)',
      'p = 1 − 0.96¹⁰  y  P(Y > 5)',
      'P(Y = 6)',
    ],
    correctInequality: 'p = P(X = 0) = 0.96¹⁰ ≈ 0.6648  y  P(Y ≥ 5)',
    summaryTex: String.raw`X \sim B(10, 0.04),\; p = P(X=0) \approx 0.6648 \;\Rightarrow\; Y \sim B(6, 0.6648),\; P(Y \ge 5)`,
    calculatorPreset: {
      distribution: 'binomial',
      label: 'Pre-Papel Et.1: Caja B(10, 0.04), X=0 → luego Encadenar',
      n: 10,
      p: 0.04,
      operator: '=',
      x: 0,
    },
  },
];
