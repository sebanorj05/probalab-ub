# ProbaLab UB — Laboratorio Interactivo de Probabilidad, Estadística y Tutoría Adaptativa con IA

Plataforma web interactiva (PWA *offline-first*) diseñada para eliminar los errores conceptuales más frecuentes en **Probabilidad y Estadística** mediante cálculo simbólico/numérico exacto, visualización dinámica de distribuciones y tutoría asistida por IA. Resuelve la brecha entre la teoría matemática y la resolución práctica de problemas reales con trazabilidad paso a paso.

---

## 🛠️ Stack Tecnológico

- **Frontend:** React 19, TypeScript (strict mode), Vite 8, Tailwind CSS v4
- **Notación Matemática & Visualización:** KaTeX, gráficos SVG reactivos a medida (Campana de Gauss, Box-Plot con vallas de Tukey, diagramas de barras discretos)
- **IA & Accesibilidad por Voz:** Google Gemini SDK (`@google/genai`) con cadena automática de *retry + fallback* entre modelos, `Web Speech API` (`es-AR`) + transcripción multimodal de respaldo
- **Backend Serverless & Persistencia:** Netlify Functions (TypeScript) + `@netlify/blobs` (sincronización en la nube PC ↔ móvil con resolución de conflictos *Last-Write-Wins* por ítem) y `localStorage` offline-first
- **Testing Automatizado:** Vitest (`28/28` tests unitarios y de resiliencia en verde)

---

## ✨ Funcionalidades Destacadas y Métricas Técnicas

- **Motor Matemático Determinístico Propio (`src/math/`):** Implementación desde cero sin librerías pesadas externas (`logGamma`, `erf`, CDF normal directa/inversa, despeje 2×2 de parámetros $\mu$ y $\sigma$, Binomial, Poisson con escalado proporcional, Hipergeométrica simple y multivariada, Teorema de Bayes para $n$ causas y Estadística Descriptiva agrupada por regla de Sturges con detección de *outliers*).
- **Tutor IA Resiliente con Degradación Elegante:** Integración con Gemini configurada con reintentos ante errores transitorios (`503`/`429`), *fallback* automático entre 4 modelos y generador determinístico *offline* para que la aplicación funcione al 100% aún sin conexión ni API Key.
- **Defensa Oral con Dictado Continuo (`One-Handed UX`):** 25 tarjetas de defensa técnica con cronómetro, normalización automática de vocabulario estadístico hablado y evaluación estructurada de respuestas orales.
- **Arena de Entrenamiento & Motor de Dominio (`Mastery Engine`):** 4 simuladores interactivos (*Model Radar*, *Trap Hunter*, *Setup Builder*, *Pre-Paper*) y tablero adaptativo que pondera telemetría de práctica para recomendar qué eje reforzar.
- **Sincronización Cloud mediante QR:** Vinculación instantánea entre escritorio y celular mediante código QR generado en SVG offline y fusión sin pérdida de progreso en Netlify Blobs.
- **Calidad Verificada:** **28/28 tests automatizados en Vitest** cubriendo precisión numérica de distribuciones, fusión *cloud sync* y resiliencia ante fallos de red/autenticación del cliente LLM.

---

## 🚀 Ejecución en Entorno Local

### Prerrequisitos
- **Node.js** v20 LTS o superior
- **npm** v10+

### Paso a paso

```bash
# 1. Clonar el repositorio
git clone https://github.com/sebanorj05/probalab-ub.git
cd probalab-ub

# 2. Instalar dependencias
npm install

# 3. (Opcional) Configurar variables de entorno locales
cp .env.example .env

# 4. Ejecutar la suite de tests automatizados (28 tests)
npm test

# 5. Levantar el servidor de desarrollo
npm run dev
```

La aplicación quedará disponible en `http://localhost:5173`. Para compilar el bundle optimizado de producción:

```bash
npm run build
```

---

## 📂 Estructura Principal

```text
probalab-ub/
├── netlify/functions/     # Endpoint serverless de sincronización (Netlify Blobs)
├── src/
│   ├── components/        # Calculadora, Arena, Teoría, Defensa Oral, Pomodoro, Tutor IA
│   ├── context/           # Estado global de Calculadora, Tutor y Pomodoro
│   ├── data/              # Bancos tipados de problemas, árboles de decisión y exámenes
│   ├── hooks/             # Hook híbrido Speech-to-Text (Web Speech + Gemini Audio)
│   ├── math/              # Motor numérico/estadístico puro + suite de tests
│   ├── services/          # Cliente Gemini con retry/fallback y servicio Cloud Sync
│   └── utils/             # Algoritmo de cálculo de dominio adaptativo (Mastery Engine)
└── .env.example           # Plantilla segura de variables de entorno
```

---

## 👤 Autor

Desarrollado por **Sebastián Norjean** — Estudiante avanzado de Ingeniería en Informática (Universidad de Belgrano).
