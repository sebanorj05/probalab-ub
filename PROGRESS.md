# ProbaLab UB — Progreso de Implementación

## 1. Esqueleto & Infraestructura
- [x] `package.json` y `vite.config.ts` (React, TS, Tailwind v4, KaTeX, Lucide, Vitest)
- [x] `tsconfig.json` / `tsconfig.app.json` / `tsconfig.node.json`
- [x] `index.html` (idioma `es`, fuentes Space Grotesk, Inter, JetBrains Mono)
- [x] `src/index.css` (variables lab académico interactivo, grilla milimetrada, KaTeX CSS, accesibilidad)
- [x] `src/types/proba.ts` (tipos compartidos para distribuciones, operadores, presets, resultados y progreso)
- [x] `src/components/MathFormula.tsx` (componente KaTeX responsive)
- [x] `src/store/progressStore.ts` (contexto + `useProgress()` persistido en `localStorage` clave `probalab_ub_v1`)
- [x] `src/context/CalculatorContext.tsx` (contexto + `useCalculator()` para drawer y presets)
- [x] `src/App.tsx` (shell inicial, header con racha/XP, 4 pestañas, botón flotante Calculadora Proba)

## 2. Motor Matemático & Tests (src/math/)
- [x] `src/math/utils.ts` (`logGamma`, `logFactorial`, `logComb`, `erf`, `normalCdfStd`, `normalInvCdfStd`, `roundTo`)
- [x] `src/math/binomial.ts` (`Binomial(n, p)`)
- [x] `src/math/poisson.ts` (`Poisson(lambda)`, `scaleLambda`)
- [x] `src/math/hypergeometric.ts` (`Hypergeometric(N, M, n)`, `reduceSampleSpace`, `multivariatePmf`)
- [x] `src/math/normal.ts` (`Normal(mu, sigma)`, `direct`, `inverse`, `solveParameters`)
- [x] `src/math/bayes.ts` (`solveBayes`, `solveContingency2x2`)
- [x] `src/math/descriptive.ts` (tabla 9 columnas, Sturges, media agrupada/geométrica/armónica, mediana, moda, desvío, CV, cuartiles, percentil, vallas, outliers, asimetría)
- [x] `src/math/index.ts` (re-exportación unificada)
- [x] `src/math/__tests__/math.test.ts` (9 tests obligatorios + tests extendidos)

## 3. Calculadora Proba & Descriptiva (src/components/calculator/)
- [x] `ExamNotationBlock.tsx` (planteo riguroso en KaTeX para hoja de examen y copiar LaTeX)
- [x] `GaussChart.tsx` & `NormalPanel.tsx` (Directo, Inverso, Despeje 2x2, switch σ/σ² con alerta de unidades, campana SVG interactiva)
- [x] `DiscreteBarChart.tsx` & `DiscretePanel.tsx` (Binomial, Poisson con regla de tres, HG clásica con reducción de espacio y multivariada 3 categorías, traductor de bordes discretos, condicional P(A|B) y encadenado a Etapa 2)
- [x] `BayesPanel.tsx` (Bayes 2-4 causas con tabla de ramas y Contingencia 2x2 con P(A|B) vs P(B|A) e independencia)
- [x] `BoxPlotChart.tsx` & `DescriptiveVerifier.tsx` (datasets UB, tabla 9 columnas, Box-Plot SVG con vallas y outliers, veredicto CV < 20% y sesgo)
- [x] `CalculatorWorkspace.tsx`, `CalculatorView.tsx`, `CalculatorDrawer.tsx` & wiring en `src/App.tsx` / `CalculatorContext.tsx`

## 4. Mapa & Teoría (src/components/theory/ y src/data/)
- [x] `src/data/decisionTreeData.ts` & `src/components/theory/DecisionTreeView.tsx` (árbol guiado 2-4 clics, breadcrumb, volver/reiniciar, KaTeX, ejemplos UB, presets a Calculadora y salto a Teoría)
- [x] `src/data/theoryData.ts` & `src/components/theory/TheoryLibraryView.tsx` (6 bloques UB completos, buscador/filtro por eje, progreso `useProgress()`, SVG método de diagonales para Moda, checklists y alertas de cátedra)

## 5. Arena Anti-Trampas (src/components/arena/ y src/data/)
- [x] `src/data/arenaData.ts` (24 enunciados Radar, 11 desafíos / 7 trampas obligatorias, 7 planteos Bayes & 2 etapas, 15 consignas Pre-Papel)
- [x] `src/components/arena/ModelRadarGame.tsx` (speedrun con multiplicador x3.0 → x1.0 y explicación KaTeX)
- [x] `src/components/arena/TrapHunterGame.tsx` (cazador de errores con `markTrapMastered(id)` y tracker de 7 trampas)
- [x] `src/components/arena/SetupBuilderGame.tsx` (armador de planteos paso a paso sin cuentas largas)
- [x] `src/components/arena/PrePaperSimulator.tsx` (tandas de 5 ejes con `openCalculatorWithPreset` e `incrementSimulations()`)
- [x] `src/components/arena/ArenaView.tsx` (hub conectado a `useProgress()`)

## 6. Integración & Verificación Final
- [x] `src/App.tsx` (integración de los 4 módulos: `DecisionTreeView`, `TheoryLibraryView`, `CalculatorView`, `ArenaView`, `CalculatorDrawer`, navegación árbol → teoría con `initialTopicId`, header con racha, XP, temas repasados y trampas dominadas)
- [x] Verificación final (`npm test`: 16/16 tests en verde; `npm run build`: `tsc -b && vite build` OK)

## 7. Modo Examen Oral (FI-UB Cátedra Kleiner)
- [x] `src/types/proba.ts` & `src/store/progressStore.ts` (`OralCardStatus`, `oralCardStatus` persistido en `localStorage` retrocompatible y `setOralCardStatus`)
- [x] `src/data/theoryData.ts` & `src/components/theory/TheoryLibraryView.tsx` (`oralPitch`, `oralSteps` y `oralFollowUps` en los 18 temas + toggle Modo Lectura / Modo Autoevaluación Oral + bloque "Cómo explicarlo en el oral")
- [x] `src/data/oralData.ts`, `src/components/arena/OralDefenseGame.tsx` & `src/components/arena/ArenaView.tsx` (25 flashcards orales en 6 bloques, filtros, cronómetro opcional 30/45/60s, atajo Espacio, autoevaluación 3 estados e integración destacada "Ideal Oral")

## 8. Nivel Adaptativo & Tutor Gemini Híbrido
- [x] `@google/genai` instalado y configurado en `package.json`
- [x] `src/types/proba.ts` (`MainTab` con `'mastery'`, `MasteryAreaId`, `TopicConfidence`, `AreaActivityStats`, `TutorExplainStyle`, `TutorContextPayload`, `topicConfidence` y `areaStats` en `ProgressState`)
- [x] `src/store/progressStore.ts` (`setTopicConfidence`, sincronización bidireccional con `reviewedTopics` / `toggleTopicReviewed`, `recordAnswer` con `areaId` y carga defensiva retrocompatible)
- [x] `src/utils/masteryEngine.ts` (mapeadores por eje y `computeGlobalMastery()` con promedio ponderado dinámico Teoría/Oral/Arena y recomendaciones)
- [x] `src/services/geminiTutor.ts` (cliente `@google/genai` Interactions API con `gemini-4-hydrogen` / `gemini-3.5-flash-lite`, helpers de `localStorage` y generadores offline rioplatenses)
- [x] `src/context/TutorContext.tsx` (`TutorProvider` y `useTutor()`)
- [x] `src/components/mastery/MasteryDashboardView.tsx` (tablero adaptativo de dominio por eje, acciones recomendadas y plan de estudio)
- [x] `src/components/tutor/TutorDrawer.tsx` (drawer híbrido offline/Gemini con estilos de explicación, evaluación oral y configuración de API Key)
- [x] Wiring en `TheoryLibraryView.tsx`, `DecisionTreeView.tsx` y módulos de Arena (`recordAnswer` con `areaId`, semáforo 3 estados, props iniciales y botones al Tutor)
- [x] Wiring final en `src/App.tsx` y `src/main.tsx` (pestaña Nivel Adaptativo, `TutorProvider` y `<TutorDrawer />`)

## 9. Resiliencia Gemini API (Retry + Fallback de Modelos) & Tests IA
- [x] `src/services/geminiTutor.ts` (`GeminiModelId` ampliado a 4 modelos vigentes, `isTransientGeminiError` / `isAuthGeminiError`, retry tras `retryDelayMs` + cadena de fallback automática, `getLastGeminiMeta()` y `testGeminiConnectionDetailed()`)
- [x] `src/components/tutor/TutorDrawer.tsx` (selector con `gemini-3.1-flash-lite` y `gemini-4-argon`, badge de fallback automático y mensajes diferenciados ante key inválida vs saturación temporal)
- [x] `src/services/__tests__/geminiTutor.test.ts` (tests unitarios Vitest con mock de `@google/genai`: retry 503, fallback en explain/oral/study-plan, fast-fail 401, `testGeminiConnectionDetailed` y generadores offline)

## 10. Apuntes Originales, TP Resueltos, Videos de Kleiner y Persistencia
- [x] `public/apuntes/` renombrados a `teoria-companera.pdf` y `tp-resueltos.pdf` (`apuntes-prep`)
- [x] `src/types/proba.ts` (`TheorySourcePage`, `TheoryTpExample`, `TheoryVideoResource` y campos opcionales `watchedVideos` / `reviewedTpExamples` en `ProgressState`) (`apuntes-prep`)
- [x] `src/store/progressStore.ts` (`DEFAULT_PROGRESS`, carga defensiva desde `probalab_ub_v1`, `toggleVideoWatched` y `toggleTpExampleReviewed` con +5 XP) (`apuntes-prep`)
- [x] `src/data/theoryData.ts` (extensión de `TheoryTopic` con `sourcePages?`, `tpExamples?`, `videoResources?`) (`apuntes-prep`)
- [x] Alineación de contenidos, páginas de apunte, ejemplos de TP resueltos y videos de Kleiner en `THEORY_TOPICS` (`content-alignment`)
- [x] UI multimedia de teoría, visor de apuntes/TP y tracking de videos/ejemplos (`theory-media-ui`)
- [x] Verificación final (`npm test`, `npx tsc --noEmit` y build)

## 11. Temporizador Pomodoro de Estudio
- [x] `src/context/PomodoroContext.tsx` (`PomodoroProvider` y `usePomodoro()` con cálculo por timestamps `Date.now()` inmune a pestañas en segundo plano, modos `'focus'` / `'shortBreak'` / `'longBreak'`, persistencia aislada en `probalab_ub_pomodoro_v1`, campana armónica de dos notas con Web Audio API y sincronización de `document.title`)
- [x] `src/components/pomodoro/PomodoroView.tsx` (interfaz dark lab con identidad cromática por estado, anillo circular SVG `stroke-linecap="round"` con tipografía `tabular-nums`, indicador de bloques del ciclo, atajo `Espacio`, presets rápidos 25/5/15 · 50/10/20 · 15/3/10, objetivo editable, panel de personalización con validación de rango y mini-panel de métricas diarias)
- [x] Integración quirúrgica en `src/types/proba.ts` (`MainTab` con `'pomodoro'`) y `src/App.tsx` (`PomodoroProvider`, pestaña `Pomodoro` con icono `Timer` y pastilla compacta con Play/Pause en el header al navegar por otras secciones)
- [x] Verificación final (`npm test` y `npm run build` sin tocar `progressStore.ts` ni `probalab_ub_v1`)

## 12. Traductor de Micrófono a Texto (Accesibilidad One-Handed en Defensa Oral y Tutor IA)
- [x] `src/hooks/useSpeechToText.ts` (motor híbrido de dictado continuo en español `es-AR` con `SpeechRecognition` en tiempo real + respaldo automático con `MediaRecorder` y Gemini Audio para navegadores sin dictado nativo)
- [x] `src/services/geminiTutor.ts` (`transcribeAudioWithGemini` con `gemini-3.5-transcribe` y cadena de fallback multimodal, `normalizeProbabilitySpeechTerms` para términos como Bayes/Poisson/Sturges/Tukey/Kleiner, e instrucción en `askGeminiEvaluateOral` para interpretar fórmulas habladas)
- [x] `src/components/tutor/TutorDrawer.tsx` & `src/components/arena/OralDefenseGame.tsx` (barra ergonómica para usar con una sola mano: botón **Dictar respuesta oral con micrófono (IA)** desde las flashcards con auto-inicio, vista previa en vivo, **Detener y evaluar ya** en un clic, **Limpiar texto** en un clic y micrófono en el buscador de dudas puntuales)

## 13. Versión Móvil Responsive (PWA) + Sincronización en la Nube PC ↔ Celular + Deploy en Netlify
- [x] `netlify/functions/sync.mts` & `netlify.toml` (función serverless en TypeScript + `@netlify/blobs` con consistencia fuerte para sincronizar el progreso entre computadora y celular)
- [x] `src/services/cloudSync.ts`, `src/store/progressStore.ts` & `src/services/__tests__/cloudSync.test.ts` (fusión automática por ítem `LWW` sin pérdida de avances en `probalab_ub_v1`, parámetro rápido `?sync=` y respaldo portátil `PLUB1:...`)
- [x] `src/components/sync/CloudSyncModal.tsx` (generación offline de código QR en SVG para abrir y vincular el celular con la cámara sin tipear URLs)
- [x] Diseño móvil responsive e instalable (`MobileBottomNav` táctil de 6 pestañas incluyendo Pomodoro, header compacto de una fila, fórmulas `.katex-display` con scroll horizontal contenido, `100dvh` en drawers y manifiesto PWA en `public/manifest.webmanifest` + `public/icon.svg`)

## 14. Examen Final Resuelto (01/07/2026 — FI-UB Cátedra Kleiner)
- [x] `src/data/finalExamData.ts` & `src/data/__tests__/finalExamData.test.ts` (modelo tipado `FinalExamExercise` con los 6 ejercicios completos del final 01/07/2026: Descriptiva con tabla Sturges de 7 intervalos, Binomial 2 etapas, Hipergeométrica 3 grupos y condicional con universo reducido, Normal con despeje de σ, Bayes 3 causas y Poisson con escalado, combinación Binomial y condicional exacta desde `src/math/`)
- [x] `src/components/final/FinalExamView.tsx` (navegación mobile-friendly por chips scrolleables, toggle **Modo Estudio** vs **Modo Práctica / Oral**, acordeón paso a paso con KaTeX, tabla responsiva, presets directos a Calculadora Proba, práctica oral con micrófono y persistencia aislada en `probalab_ub_final_0107_v1`)
- [x] Integración como sub-pestaña superior destacada en `src/components/theory/TheoryLibraryView.tsx` (`Temas del Programa` | `Final Resuelto 01/07`), sin tocar `progressStore.ts`, `cloudSync.ts` ni `netlify/functions/`
