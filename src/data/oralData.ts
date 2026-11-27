export type OralBlock =
  | 'Descriptiva'
  | 'Fundamentos'
  | 'Variables Aleatorias'
  | 'Bayes'
  | 'Discretas'
  | 'Normal y Combinados';

export type OralCardType =
  | 'Concepto'
  | 'Paso a Paso'
  | 'Repregunta / Falacia'
  | 'Cambio de Supuesto';

export type OralDifficulty = 'Baja' | 'Media' | 'Alta';

export interface OralCard {
  id: string;
  block: OralBlock;
  type: OralCardType;
  difficulty: OralDifficulty;
  professorQuestion: string;
  hint: string;
  modelAnswer: string;
  stepByStep?: string[];
  formulaTex?: string;
  pitfall: string;
}

export const ORAL_BLOCKS: OralBlock[] = [
  'Descriptiva',
  'Fundamentos',
  'Variables Aleatorias',
  'Bayes',
  'Discretas',
  'Normal y Combinados',
];

export const ORAL_CARD_TYPES: OralCardType[] = [
  'Concepto',
  'Paso a Paso',
  'Repregunta / Falacia',
  'Cambio de Supuesto',
];

export const ORAL_CARDS: OralCard[] = [
  // ================= 1. DESCRIPTIVA (5) =================
  {
    id: 'oral-desc-01',
    block: 'Descriptiva',
    type: 'Paso a Paso',
    difficulty: 'Baja',
    professorQuestion:
      'Te doy 30 datos crudos en el pizarrón con precisión p = 0,1. ¿Cómo armás la tabla de frecuencias por intervalos (ficticios y reales) y cómo aplicás Sturges?',
    hint: 'Recordá la nota del apunte sobre Sturges vs regla oficial UB y cómo se construyen los extremos reales (±0,05).',
    modelAnswer:
      'Primero ordeno los datos para obtener x_min, x_max y la precisión p (1 para enteros, 0,1 para un decimal). Calculo R = x_max − x_min + p y aplico Sturges k = 1 + 3,322·log10(n) redondeando al entero más próximo (regla oficial UB, aunque en algún apunte diga chequear). Luego calculo c = R/k redondeando para arriba y construyo intervalos reales sumando y restando 0,5p (ej. ±0,05 si p = 0,1).',
    stepByStep: [
      'Identificá n, x_min, x_max y la precisión p (1 para enteros, 0,1 para un decimal).',
      'Calculá R = x_max − x_min + p y k = round(1 + 3,322 · log10(n)) al entero más cercano.',
      'Calculá el ancho c = R / k redondeando siempre hacia arriba según p.',
      'Armá intervalos ficticios y reales (±0,5p en cada extremo, ej. ±0,05 si p=0,1) y completá las 9 columnas (si el histograma tiene distinto ancho, usá Densidad = K·fᵢ/ancho).',
    ],
    formulaTex: String.raw`k = \text{round}\big(1 + 3{,}322 \log_{10}(n)\big), \qquad R = x_{\max} - x_{\min} + p, \qquad \text{Densidad}_i = K\cdot\frac{f_i}{\text{ancho}_i}`,
    pitfall:
      'Truncar Sturges para abajo, olvidar el ±0,05 al pasar a intervalos reales con p = 0,1, o usar fᵢ sin ajustar por Densidad cuando el histograma tiene anchos desiguales.',
  },
  {
    id: 'oral-desc-02',
    block: 'Descriptiva',
    type: 'Concepto',
    difficulty: 'Baja',
    professorQuestion:
      'La Empresa A paga sueldos 900–1000–1100 (σ=100) y la Empresa B paga 9000–10000–11000 (σ=1000). ¿Cuál es más variable? ¿Cuál es la escala exacta de representatividad del CV?',
    hint: 'Dividí σ por la media de cada empresa y recordá los cuatro tramos del cuaderno (0–5%, 5–10%, 10–20%, >20%).',
    modelAnswer:
      'Ambas tienen exactamente la MISMA variabilidad relativa: si mirás solo σ parece que B varía más (1000 vs 100), pero σ mide variabilidad absoluta y engaña al cambiar la escala. Con el Coeficiente de Variabilidad CV = σ/m(x) cancelamos unidades: 100/1000 = 10% y 1000/10000 = 10%. Según la escala del apunte: 0–5% altamente representativa, 5–10% muy representativa, 10–20% representativa y >20% poco representativa.',
    formulaTex: String.raw`CV_A = \frac{100}{1000}=10\%, \quad CV_B = \frac{1000}{10000}=10\% \;\mid\; 0\text{–}5\%:\text{ alt.},\; 5\text{–}10\%:\text{ muy},\; 10\text{–}20\%:\text{ repr.},\; >20\%:\text{ poco repr.}`,
    pitfall:
      'Comparar desvíos σ en términos absolutos entre poblaciones de distinta escala o decir simplemente "<20%" sin detallar la graduación.',
  },
  {
    id: 'oral-desc-03',
    block: 'Descriptiva',
    type: 'Paso a Paso',
    difficulty: 'Media',
    professorQuestion:
      '¿Cuáles son los 6 pasos exactos del cuaderno para armar el Box-Plot (con el ejemplo Q₁=16,4; Q₂=17,1; Q₃=18,6) y cómo se vinculan los Momentos con la Varianza y Asimetría?',
    hint: 'Mencioná vallas, bigotes dentro de las vallas, outliers con *, σ² = m₂ − m₁² y As(x) = μ₃/σ³.',
    modelAnswer:
      'En los 6 pasos: (1) ubicás Q₁, Q₂, Q₃ y dibujás la caja; (2) marcás Q₂ (mediana); (3) calculás 1,5·(Q₃−Q₁) = 3,3; (4) hallás las vallas LI = 13,1 y LS = 21,9; (5) trazás bigotes hasta los datos reales más extremos DENTRO de las vallas (15,9 y 20,8); (6) marcás outliers fuera de ellas con * (ej. 22,8*). Además, por momentos: σ²(x) = m₂ − m₁(x)² evita errores de redondeo cuando la media tiene muchos decimales, y As(x) = μ₃(x)/σ³(x) indica hacia qué lado cae la cola larga.',
    stepByStep: [
      '1–2) Ubicá {Q₁, Q₂, Q₃}, dibujá la caja [Q₁; Q₃] y el segmento de la mediana Q₂.',
      '3–4) Calculá 1,5·(Q₃ − Q₁) (= 3,3) y restá/sumá a Q₁ y Q₃ para obtener las vallas (LI = 13,1; LS = 21,9).',
      '5–6) Trazá bigotes hasta el dato real más chico y más grande dentro de [LI; LS] y marcá outliers externos con *.',
      'Analizá asimetría visualmente (hacia qué lado está la cola larga) o analíticamente con As(x) = μ₃(x) / σ³(x).',
    ],
    formulaTex: String.raw`\sigma^2(x)=m_2-m_1(x)^2, \qquad As(x)=\frac{\mu_3(x)}{\sigma^3(x)}, \qquad LI=13{,}1,\;\; LS=21{,}9`,
    pitfall:
      'Dibujar los bigotes hasta las vallas LI/LS en lugar de frenar en el dato observado dentro de ellas, o confundir el pico con el lado del sesgo.',
  },
  {
    id: 'oral-desc-04',
    block: 'Descriptiva',
    type: 'Repregunta / Falacia',
    difficulty: 'Media',
    professorQuestion:
      'Un enunciado pide: "Hallá el valor mínimo que debe alcanzar un postulante para estar dentro del 20% superior". Un compañero calculó P₂₀. ¿Está bien?',
    hint: 'Pensá qué porcentaje queda POR DEBAJO de ese umbral.',
    modelAnswer:
      'Está mal. Los percentiles acumulan de izquierda a derecha, es decir, indican qué porcentaje de la muestra queda por debajo. Si buscás el corte que deja un 20% por encima, necesariamente deja un 80% por debajo: corresponde calcular el Percentil 80 (P₈₀), no P₂₀.',
    formulaTex: String.raw`\text{Umbral del } 20\% \text{ más alto} \iff P_{100-20} = P_{80} = L_i + \frac{0.80\,n - F_{i-1}}{f_i}\cdot c`,
    pitfall:
      'Leer "20%" y meter r = 20 mecánicamente en la fórmula del percentil sin chequear si la cola es superior o inferior.',
  },
  {
    id: 'oral-desc-05',
    block: 'Descriptiva',
    type: 'Concepto',
    difficulty: 'Media',
    professorQuestion:
      '¿Cuándo elegís Media Aritmética, cuándo Media Geométrica y cuándo Media Armónica? Dame un ejemplo concreto de cada una.',
    hint: 'Pensá en magnitudes aditivas, tasas multiplicativas y cocientes con numerador fijo.',
    modelAnswer:
      'Uso Media Aritmética para magnitudes aditivas como pesos o tiempos de espera. Uso Media Geométrica cuando las magnitudes se multiplican entre sí, como tasas de crecimiento o inflación anual (promediando factores 1 + r). Uso Media Armónica para promediar razones con numerador fijo, como velocidades en tramos de igual distancia o precios por igual monto gastado.',
    formulaTex: String.raw`M_h \le M_g \le \bar{x} \quad (\text{para todo dato } x_i > 0)`,
    pitfall:
      'Promediar aritméticamente velocidades de ida y vuelta en un mismo trayecto o promediar porcentajes de inflación sin pasar a factores.',
  },

  // ================= 2. FUNDAMENTOS (4) =================
  {
    id: 'oral-fund-01',
    block: 'Fundamentos',
    type: 'Concepto',
    difficulty: 'Baja',
    professorQuestion:
      'Enunciá los 3 axiomas de Kolmogorov y enumerá las 5 consecuencias (a–e) que se desprenden de ellos según el apunte.',
    hint: 'No negatividad, aditividad disjunta y certeza total; y las 5 propiedades del conjunto vacío, opuesto, unión, inclusión y cota ≤ 1.',
    modelAnswer:
      'Los 3 axiomas exigen: (1) P(A) ≥ 0 ∀ A∈S, (2) si A∩B = ∅ entonces P(A∪B) = P(A)+P(B), y (3) P(E) = 1. De ahí salen las 5 consecuencias: (a) P(∅)=0, (b) P(Ā)=1−P(A), (c) P(A∪B)=P(A)+P(B)−P(A∩B), (d) si A⊂B entonces P(A)≤P(B), y (e) P(A)≤1 ∀ A∈S.',
    formulaTex: String.raw`a)\;P(\emptyset)=0,\; b)\;P(\bar{A})=1-P(A),\; c)\;P(A\cup B)=P(A)+P(B)-P(A\cap B),\; d)\;A\subset B\Rightarrow P(A)\le P(B),\; e)\;P(A)\le 1`,
    pitfall:
      'Sumar P(A) + P(B) olvidando restar P(A ∩ B) cuando los sucesos no son disjuntos, o confundir Laplace (que exige equiprobabilidad) con la axiomática.',
  },
  {
    id: 'oral-fund-02',
    block: 'Fundamentos',
    type: 'Concepto',
    difficulty: 'Media',
    professorQuestion:
      'Conceptualmente, ¿qué hace la probabilidad condicional P(A | B) sobre el espacio muestral? ¿Cómo se distingue de A ∩ B?',
    hint: 'Pensá qué cambia en el denominador y cuál es el nuevo universo de referencia.',
    modelAnswer:
      'P(A ∩ B) mide la proporción conjunta dentro del universo original Ω. En cambio, condicionar por B achica el espacio muestral: Ω se reemplaza por B, porque sabemos con certeza que B ocurrió, y medimos qué fracción de B también pertenece a A.',
    formulaTex: String.raw`P(A \mid B) = \frac{P(A \cap B)}{P(B)}, \qquad \text{nuevo universo: } B \text{ (con } P(B)>0\text{)}`,
    pitfall:
      'Confundir P(A | B) con P(A ∩ B), o dividir por P(A) en vez de dividir por el evento condicionante P(B).',
  },
  {
    id: 'oral-fund-03',
    block: 'Fundamentos',
    type: 'Repregunta / Falacia',
    difficulty: 'Alta',
    professorQuestion:
      'Si dos sucesos A y B tienen probabilidades positivas y son mutuamente excluyentes, ¿pueden ser independientes? Justificalo con la definición.',
    hint: 'Escribí cuánto vale P(A ∩ B) en cada caso y compará.',
    modelAnswer:
      'No, nunca pueden ser independientes. Si son mutuamente excluyentes, A ∩ B = ∅, por lo que P(A ∩ B) = 0. Pero si fueran independientes debería cumplirse P(A ∩ B) = P(A)·P(B), que es estrictamente mayor que 0 porque ambos tienen probabilidad positiva. Intuitivamente, son lo opuesto: si ocurre B, sabés con seguridad que A no ocurrió.',
    formulaTex: String.raw`A \cap B = \emptyset \implies P(A\cap B)=0 \ne P(A)\cdot P(B) > 0`,
    pitfall:
      'Confundir "no tienen elementos en común" (disjuntos) con "no se influyen probabilísticamente" (independientes).',
  },
  {
    id: 'oral-fund-04',
    block: 'Fundamentos',
    type: 'Repregunta / Falacia',
    difficulty: 'Alta',
    professorQuestion:
      'Un locutor de TV dice: "El 70% de los internados está vacunado, así que la vacuna aumenta el riesgo". Y en Monty Hall, ¿por qué conviene cambiar de puerta?',
    hint: 'En ambos casos la clave está en confundir la dirección de la condicional o el espacio muestral.',
    modelAnswer:
      'El locutor comete la falacia de la condicional inversa: confunde P(Vacunado | Internado) con P(Internado | Vacunado), ignorando que la población vacunada (base rate) es muchísimo mayor que la no vacunada. En Monty Hall, al inicio tu puerta tiene 1/3 y las otras dos juntas tienen 2/3; como el conductor sabe dónde está el auto y abre una puerta con cabra, concentra todo ese 2/3 en la única puerta cerrada restante.',
    formulaTex: String.raw`P(V \mid I) \ne P(I \mid V); \qquad \text{Monty Hall: } P(\text{ganar si cambiás}) = \frac{2}{3}`,
    pitfall:
      'Creer que al quedar dos puertas en Monty Hall la probabilidad pasa a 1/2 por simetría, ignorando la información condicional de que Monty nunca abre la puerta ganadora.',
  },

  // ================= 3. VARIABLES ALEATORIAS (3) =================
  {
    id: 'oral-va-01',
    block: 'Variables Aleatorias',
    type: 'Concepto',
    difficulty: 'Media',
    professorQuestion:
      '¿Por qué en una variable aleatoria continua P(X = x₀) = 0 y da exactamente lo mismo escribir P(X < x₀) que P(X ≤ x₀), pero en una discreta no?',
    hint: 'Diferenciá masa puntual (probabilidad en un punto) de densidad (probabilidad = área).',
    modelAnswer:
      'En una variable discreta la probabilidad se concentra en puntos aislados con masa p(x₀) > 0, por eso incluir o excluir el borde cambia la suma. En una variable continua la probabilidad es el área bajo la función de densidad f(x): un único punto x₀ tiene base de ancho cero, por lo que su integral vale 0 y los extremos no suman área.',
    formulaTex: String.raw`\text{Continua: } P(X = x_0) = \int_{x_0}^{x_0} f(t)\,dt = 0 \implies P(X < x_0) = P(X \le x_0)`,
    pitfall:
      'Aplicar f(x₀) como si fuera una probabilidad puntual o confundir la función de densidad f(x) (que puede ser > 1) con la probabilidad acumulada F(x).',
  },
  {
    id: 'oral-va-02',
    block: 'Variables Aleatorias',
    type: 'Concepto',
    difficulty: 'Media',
    professorQuestion:
      '¿Qué significan la Esperanza E(X) y la Varianza σ²(X) de una variable aleatoria? ¿Qué pasa si transformamos Y = aX + b (por ejemplo en un juego o cambio de unidad)?',
    hint: 'Pensá en el centro de gravedad a largo plazo y en que sumar b traslada pero no dispersa.',
    modelAnswer:
      'E(X) es el valor esperado o promedio teórico al repetir el experimento infinitas veces (centro de gravedad; en juegos, si E(X) = 0 el juego es justo). La Varianza σ²(X) mide la dispersión cuadrática respecto de E(X). Al aplicar Y = aX + b, la media se traslada y escala (aE(X)+b), mientras que la varianza solo escala por a² porque sumar una constante b no cambia la dispersión.',
    formulaTex: String.raw`E(aX+b) = aE(X)+b, \qquad V(aX+b) = a^2 V(X), \qquad \sigma(aX+b) = |a|\sigma(X)`,
    pitfall:
      'Olvidar los valores netos negativos (costo de entrada) en juegos, o hacer V(aX + b) = a·V(X) sin elevar "a" al cuadrado.',
  },
  {
    id: 'oral-va-03',
    block: 'Variables Aleatorias',
    type: 'Repregunta / Falacia',
    difficulty: 'Alta',
    professorQuestion:
      'Si Cov(X, Y) = 0, ¿podemos afirmar que X e Y son independientes? ¿Y qué pasa con V(X − Y) si sí son independientes?',
    hint: 'La covarianza solo mide relación lineal; y ojo con el signo de la varianza de una resta.',
    modelAnswer:
      'No: independencia implica Cov(X,Y) = 0, pero el recíproco es falso porque la covarianza solo capta dependencia lineal (puede haber relación cuadrática exacta con Cov = 0). Además, si X e Y son independientes, al restarlas las varianzas SE SUMAN: V(X − Y) = V(X) + V(Y), porque (±1)² = +1 y las incertidumbres se acumulan.',
    formulaTex: String.raw`X \perp Y \implies \text{Cov}(X,Y)=0 \quad (\nLeftarrow), \qquad V(X - Y) = V(X) + V(Y) - 2\,\text{Cov}(X,Y)`,
    pitfall:
      'Escribir V(X − Y) = V(X) − V(Y) (lo que incluso podría dar varianza negativa) o afirmar independencia solo porque Cov = 0.',
  },

  // ================= 4. BAYES (3) =================
  {
    id: 'oral-bayes-01',
    block: 'Bayes',
    type: 'Concepto',
    difficulty: 'Baja',
    professorQuestion:
      '¿Qué problema resuelve el Teorema de Bayes y qué representa exactamente su denominador?',
    hint: 'Pensá en el sentido temporal/causal de los datos vs la pregunta.',
    modelAnswer:
      'Bayes permite invertir una probabilidad condicional: partís de probabilidades a priori de causas P(Cᵢ) y verosimilitudes P(E | Cᵢ) (dirección causa → efecto), y calculás la probabilidad a posteriori P(Cⱼ | E) dado que observaste el efecto. El denominador es la Probabilidad Total P(E), es decir, la suma de todas las ramas del árbol que conducen al efecto E.',
    formulaTex: String.raw`P(C_j \mid E) = \frac{P(C_j)\,P(E \mid C_j)}{P(E)}, \qquad P(E) = \sum_{i=1}^k P(C_i)\,P(E \mid C_i)`,
    pitfall:
      'Responder P(E | Cⱼ) en lugar de P(Cⱼ | E), o dividir solo por la suma de las tasas P(E | Cᵢ) sin ponderar por P(Cᵢ).',
  },
  {
    id: 'oral-bayes-02',
    block: 'Bayes',
    type: 'Paso a Paso',
    difficulty: 'Media',
    professorQuestion:
      'Si te toca un ejercicio de Bayes en el pizarrón, ¿cuál es el protocolo obligatorio de cátedra antes de hacer ninguna cuenta?',
    hint: 'La cátedra evalúa la formalización previa: notación y diagrama.',
    modelAnswer:
      'Antes de escribir un solo número hay que definir con letras mayúsculas las causas disjuntas Cᵢ (partición de Ω) y el suceso efecto E, y dibujar el árbol de probabilidades completo verificando que las ramas salientes de cada nodo sumen 1.',
    stepByStep: [
      'Definí las causas C₁, C₂, ..., Cₖ y el efecto E con letras claras.',
      'Dibujá el árbol: primer nivel con P(Cᵢ) y segundo nivel con P(E | Cᵢ) y P(Ē | Cᵢ).',
      'Planteá analíticamente Probabilidad Total P(E) sumando los productos de cada rama favorable.',
      'Planteá Bayes P(Cⱼ | E) = rama j / P(E) y recién ahí reemplazá con números.',
    ],
    formulaTex: String.raw`\Omega = \bigsqcup_{i=1}^k C_i, \qquad \sum_{i=1}^k P(C_i) = 1`,
    pitfall:
      'Tirar números sueltos en una fracción sin definir sucesos ni escribir qué va en cada rama del árbol.',
  },
  {
    id: 'oral-bayes-03',
    block: 'Bayes',
    type: 'Cambio de Supuesto',
    difficulty: 'Alta',
    professorQuestion:
      'En un problema de test diagnóstico te dicen: "La especificidad es 95%, la sensibilidad es 90% y la prevalencia es 2%". ¿Dónde ubicás cada dato en el árbol y qué pasa si la prevalencia sube al 20%?',
    hint: 'Identificá qué es P(+ | Sano) y cómo impacta la prioridad P(Enfermo) en el posterior.',
    modelAnswer:
      'La prevalencia es el prior P(E) = 0.02 (y P(S) = 0.98). La sensibilidad es P(+ | E) = 0.90. La especificidad es P(− | S) = 0.95, por lo que la tasa de falso positivo es el complemento P(+ | S) = 0.05. Si la prevalencia sube del 2% al 20%, el peso de los verdaderos positivos frente a los falsos positivos crece fuertemente y P(E | +) aumenta de manera marcada.',
    formulaTex: String.raw`P(+ \mid S) = 1 - \text{Especificidad}, \qquad P(E \mid +) = \frac{P(E)P(+\mid E)}{P(E)P(+\mid E) + P(S)P(+\mid S)}`,
    pitfall:
      'Poner la especificidad (0.95) en la rama de falso positivo P(+ | S) en lugar de usar su complemento 1 − 0.95 = 0.05.',
  },

  // ================= 5. DISCRETAS (5) =================
  {
    id: 'oral-disc-01',
    block: 'Discretas',
    type: 'Concepto',
    difficulty: 'Media',
    professorQuestion:
      'Compará Binomial, Hipergeométrica (20 bolillas: 15R y 5V) y Poisson (3 condiciones del apunte + aproximación Binomial → Poisson).',
    hint: 'Mencioná reposición vs sin reposición, las 3 condiciones físicas de Poisson y las 3 cotas n≥40, p≤0,05, np≤5.',
    modelAnswer:
      'Binomial repite n ensayos dicotómicos independientes con p constante (p<0,5 sesgo derecho; p>0,5 izquierdo). Hipergeométrica muestrea sin reposición en población finita (ej. 20 bolillas: 15R y 5V, sacar 5 → P(4R,1V)). Poisson exige 3 condiciones: (1) volumen prácticamente nulo (ej. peces en el mar), (2) independencia y (3) densidad uniforme; además aproxima la Binomial cuando n ≥ 40, p ≤ 0,05 y np ≤ 5 tomando λ = np.',
    formulaTex: String.raw`\text{Aprox. Binomial}\to\text{Poisson: } n\ge 40,\;\; p\le 0{,}05,\;\; np\le 5 \implies \lambda = np`,
    pitfall:
      'Olvidar alguna de las 3 condiciones de Poisson o usar Binomial cuando el muestreo es sin reposición en población chica.',
  },
  {
    id: 'oral-disc-02',
    block: 'Discretas',
    type: 'Repregunta / Falacia',
    difficulty: 'Alta',
    professorQuestion:
      'Tenés X ~ B(10, 0.18) y te piden P(X < 5 | X > 2). ¿Por qué está MAL achicar el n de 10 a 7 o a 8?',
    hint: 'En Binomial no sabés en qué posición ocurrieron los éxitos; usá la definición de condicional.',
    modelAnswer:
      'En una Binomial, si sabés que X > 2 (hubo al menos 3 éxitos en 10 ensayos), NO sabés en cuáles de los 10 ensayos ocurrieron ni cuántos hubo exactamente (pudieron ser 3, 4, ..., 10). Por eso no podés truncar n: tenés que aplicar la definición P(A ∩ B) / P(B) sobre el mismo modelo B(10, 0.18), sumando X = 3 y X = 4 en el numerador y dividiendo por P(X ≥ 3).',
    formulaTex: String.raw`P(X < 5 \mid X > 2) = \frac{P(3 \le X \le 4)}{P(X \ge 3)} = \frac{P(X=3)+P(X=4)}{1 - P(X \le 2)}`,
    pitfall:
      'Confundir la falta de memoria o extracciones ordenadas con una condición sobre la suma total de una Binomial.',
  },
  {
    id: 'oral-disc-03',
    block: 'Discretas',
    type: 'Paso a Paso',
    difficulty: 'Baja',
    professorQuestion:
      'En un call center entran 24 llamadas por hora según Poisson y te preguntan por un lapso de 10 minutos. ¿Cómo lo planteás paso a paso en el pizarrón?',
    hint: 'Redefiní la variable para el nuevo intervalo y mostrale la regla de tres al profesor.',
    modelAnswer:
      'Como la tasa en Poisson es proporcional al tamaño del intervalo, primero defino la nueva variable X para la ventana exacta de 10 minutos. Luego calculo el nuevo λ mediante regla de tres (λ = v · d), aclaro que X ~ P(λ = 4) y recién ahí escribo la probabilidad pedida.',
    stepByStep: [
      'Definí la variable con su unidad nueva: "X = cantidad de llamadas en d = 10 minutos".',
      'Aplicá regla de tres: v = 24 llamadas / 60 min → λ = 24 · (10/60) = 4 llamadas.',
      'Indicá modelo: X ~ P(λ = 4) con E(X) = V(X) = 4.',
      'Planteá la fórmula puntual o acumulada solicitada.',
    ],
    formulaTex: String.raw`\lambda = v \cdot d = 24 \cdot \frac{10}{60} = 4, \qquad P(X=k) = \frac{e^{-4}\,4^k}{k!}`,
    pitfall:
      'Usar λ = 24 directamente sin escalar al intervalo de 10 minutos.',
  },
  {
    id: 'oral-disc-04',
    block: 'Discretas',
    type: 'Repregunta / Falacia',
    difficulty: 'Baja',
    professorQuestion:
      'En una distribución discreta (Binomial, Poisson o Hipergeométrica), ¿qué diferencia hay entre P(X > 70) y P(X ≥ 70), o entre P(X < 5) y P(X ≤ 5)?',
    hint: 'Recordá que el soporte son números enteros y cómo se usa el complemento.',
    modelAnswer:
      'Como una variable discreta solo toma valores enteros, no existen decimales entre 70 y 71 ni entre 4 y 5. Por lo tanto, P(X > 70) excluye al 70 y equivale a P(X ≥ 71) = 1 − P(X ≤ 70); y P(X < 5) excluye al 5 y equivale a P(X ≤ 4).',
    formulaTex: String.raw`P(X > 70) = P(X \ge 71) = 1 - P(X \le 70), \qquad P(X < 5) = P(X \le 4)`,
    pitfall:
      'Usar el complemento 1 − P(X ≤ 69) para P(X > 70), dejando adentro al 70 por error.',
  },
  {
    id: 'oral-disc-05',
    block: 'Discretas',
    type: 'Cambio de Supuesto',
    difficulty: 'Media',
    professorQuestion:
      'Tenés una urna con 20 bolillas (5 rojas y 15 azules) y sacás 5 sin reposición. Si te dicen "sabiendo que las dos primeras fueron rojas", ¿acá sí se reducen N, M y n?',
    hint: 'Compará saber el resultado exacto de extracciones iniciales vs no saber dónde ocurrieron.',
    modelAnswer:
      'Sí, en Hipergeométrica cuando conocés exactamente el resultado de las primeras extracciones sin reposición, podés reducir el espacio muestral para las extracciones restantes: quedan N\' = 18 bolillas totales, M\' = 3 rojas y te faltan sacar n\' = 3. También podés plantear P(A ∩ B)/P(B) y da exactamente lo mismo.',
    formulaTex: String.raw`(N, M, n) = (20, 5, 5) \xrightarrow{\text{2 primeras rojas}} (N', M', n') = (18, 3, 3)`,
    pitfall:
      'Restar mal solo M y olvidarse de restar también el tamaño poblacional N y las extracciones pendientes n.',
  },

  // ================= 6. NORMAL Y COMBINADOS (5) =================
  {
    id: 'oral-norm-01',
    block: 'Normal y Combinados',
    type: 'Concepto',
    difficulty: 'Baja',
    professorQuestion:
      '¿Dónde están los 2 puntos de inflexión de la Normal, cómo la deforman μ y σ, y cuáles son los porcentajes de la Regla Empírica?',
    hint: 'Inflexión en μ ± σ, corrimiento horizontal vs achatamiento, y 68,26% / 95,44% / 99,74%.',
    modelAnswer:
      'La Normal N(μ, σ) tiene sus 2 puntos de inflexión (donde cambia la concavidad) en μ − σ y μ + σ. Si μ crece la curva se corre a la derecha (si baja, a la izquierda); si σ crece se achata y expande (si baja, se contrae y sube en el centro). Por la Regla Empírica, en μ ± 1σ cae el 68,26%, en μ ± 2σ el 95,44% y en μ ± 3σ el 99,74%.',
    formulaTex: String.raw`\text{Inflexión: } \mu \pm \sigma; \qquad \mu \pm 1\sigma \approx 68{,}26\%, \quad \pm 2\sigma \approx 95{,}44\%, \quad \pm 3\sigma \approx 99{,}74\%`,
    pitfall:
      'Confundir cómo actúa σ (achatar/expandir) con μ (trasladar), u olvidar que fuera de μ ± 2σ queda 4,56% (2,28% por cola).',
  },
  {
    id: 'oral-norm-02',
    block: 'Normal y Combinados',
    type: 'Concepto',
    difficulty: 'Baja',
    professorQuestion:
      '¿Qué significa geométrica y conceptualmente estandarizar una variable Normal a Z?',
    hint: 'Pensá qué mide el valor de Z en términos de desvíos estándar.',
    modelAnswer:
      'Estandarizar consiste en centrar la variable en 0 restando μ y reescalarla dividiendo por σ, transformando cualquier X ~ N(μ, σ) en la Normal Estándar Z ~ N(0, 1). Conceptualmente, el número Z indica a cuántos desvíos estándar por encima (Z > 0) o por debajo (Z < 0) de la media está el valor X, lo que permite usar una única tabla acumulada Φ(z).',
    formulaTex: String.raw`Z = \frac{X - \mu}{\sigma} \sim N(0, 1), \qquad P(X \le x) = \Phi\!\left(\frac{x-\mu}{\sigma}\right)`,
    pitfall:
      'Invertir el orden de la resta (μ − X) cambiando el signo de Z, o dividir por la varianza σ² en lugar de σ.',
  },
  {
    id: 'oral-norm-03',
    block: 'Normal y Combinados',
    type: 'Paso a Paso',
    difficulty: 'Media',
    professorQuestion:
      '¿Cómo resolvés un problema Normal inverso (te dan el porcentaje) y qué cambia cuando te piden despejar μ y σ a partir de dos datos?',
    hint: 'Primero siempre pasá el área a cola izquierda para buscar z en la tabla.',
    modelAnswer:
      'En el problema inverso traducís el porcentaje del enunciado a probabilidad acumulada a izquierda q = P(X ≤ x₀), buscás el z₀ crítico tal que Φ(z₀) = q y desestandarizás con x₀ = μ + z₀·σ. Si te faltan μ y σ, repetís eso para dos pares (x₁, q₁) y (x₂, q₂) armando un sistema lineal 2×2.',
    stepByStep: [
      'Convertí la condición del enunciado (cola derecha, izquierda o central) en áreas acumuladas a izquierda q₁, q₂.',
      'Buscá los valores críticos z₁, z₂ en la tabla de Normal Estándar (cuidado con los signos).',
      'Si μ, σ son dato: x₀ = μ + z₀ · σ.',
      'Si μ, σ son incógnitas: resolvé x₁ = μ + z₁σ y x₂ = μ + z₂σ restando ambas ecuaciones.',
    ],
    formulaTex: String.raw`x_0 = \mu + z_0 \sigma; \qquad \sigma = \frac{x_2 - x_1}{z_2 - z_1}, \quad \mu = x_1 - z_1\sigma`,
    pitfall:
      'Para un intervalo simétrico central del 95%, usar z de 0.95 en vez de 0.975 (porque queda 2.5% en cada cola).',
  },
  {
    id: 'oral-norm-04',
    block: 'Normal y Combinados',
    type: 'Repregunta / Falacia',
    difficulty: 'Media',
    professorQuestion:
      'El enunciado dice: "La longitud sigue N(μ = 1.20 m, σ² = 25 cm²)". ¿Cuál es el error más común que cometen los alumnos acá?',
    hint: 'Hay dos trampas juntas en el segundo parámetro.',
    modelAnswer:
      'Cometen un doble error: primero toman 25 como si fuera el desvío σ en lugar de sacar la raíz cuadrada (σ = 5 cm); segundo, mezclan metros con centímetros en la fórmula de Z. Siempre hay que unificar unidades antes de calcular: σ = 0.05 m (o μ = 120 cm y σ = 5 cm).',
    formulaTex: String.raw`\sigma^2 = 25\,\text{cm}^2 \implies \sigma = \sqrt{25\,\text{cm}^2} = 5\,\text{cm} = 0.05\,\text{m}`,
    pitfall:
      'Dividir (1.10 − 1.20) / 25 en lugar de (1.10 − 1.20) / 0.05.',
  },
  {
    id: 'oral-norm-05',
    block: 'Normal y Combinados',
    type: 'Paso a Paso',
    difficulty: 'Alta',
    professorQuestion:
      '¿Cómo reconocés en un final un problema combinado de 2 etapas (Normal → Binomial, Poisson → Binomial o Binomial → Binomial) y cómo lo defendés en voz alta?',
    hint: 'Fijate si cambia el objeto contado entre la primera y la segunda parte del enunciado.',
    modelAnswer:
      'Lo reconocés cuando la unidad cambia a mitad del problema: primero estudiás un ítem o bloque elemental (una pieza Normal, un intervalo Poisson o una caja Binomial) para hallar la probabilidad p de que cumpla cierta condición; luego repetís esa prueba en n elementos o bloques independientes y contás cuántos cumplen con una nueva variable Y ~ B(n, p).',
    stepByStep: [
      'Definí claramente DOS variables con letras distintas: X (Etapa 1, ej. peso de 1 limón) e Y (Etapa 2, cantidad de limones descartados en n = 12).',
      'Modelá X según corresponda (Normal, Poisson con λ ajustado, o Binomial B(n₁, p₀)) y calculá p = P(X ∈ criterio).',
      'Aclarando independencia entre unidades, planteá Y ~ B(n, p) usando ese p calculado en Etapa 1.',
      'Calculá la probabilidad final pedida sobre Y cuidando bordes estrictos.',
    ],
    formulaTex: String.raw`\text{Etapa 1: } X \implies p = P(X \in C) \quad\longrightarrow\quad \text{Etapa 2: } Y \sim B(n, p)`,
    pitfall:
      'Mezclar X con Y, o multiplicar n₁·m en Binomial → Binomial en lugar de evaluar el criterio ítem por ítem en cada paquete.',
  },
];
