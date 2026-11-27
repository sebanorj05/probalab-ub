import { useState } from 'react';
import {
  Bot,
  Calculator,
  CheckCircle2,
  ClipboardCheck,
  RefreshCw,
  Trophy,
  XCircle,
} from 'lucide-react';
import {
  PRE_PAPER_BANK,
  type ExamAxis,
  type PrePaperPrompt,
} from '../../data/arenaData';
import { useCalculator } from '../../context/CalculatorContext';
import { useProgress } from '../../store/progressStore';
import { useTutor } from '../../context/TutorContext';
import { mapExamAxisToArea } from '../../utils/masteryEngine';
import { MathFormula } from '../MathFormula';

const AXES_ORDER: ExamAxis[] = [
  'Descriptiva',
  'Bayes / Condicional',
  'Discretas',
  'Normal',
  'Combinados',
];

interface PreparedPrePaperItem {
  prompt: PrePaperPrompt;
  variableOptions: string[];
  modelOptions: string[];
  paramOptions: string[];
  inequalityOptions: string[];
}

interface ConsignaSelection {
  variable?: string;
  model?: string;
  param?: string;
  inequality?: string;
  validated?: boolean;
  allCorrect?: boolean;
}

function shuffle<T>(arr: readonly T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function generateBatch(): PreparedPrePaperItem[] {
  const picked = AXES_ORDER.map((axis) => {
    const candidates = PRE_PAPER_BANK.filter((item) => item.axis === axis);
    return candidates[Math.floor(Math.random() * candidates.length)];
  });

  return shuffle(picked).map((prompt) => ({
    prompt,
    variableOptions: shuffle(prompt.variableOptions),
    modelOptions: shuffle(prompt.modelOptions),
    paramOptions: shuffle(prompt.paramOptions),
    inequalityOptions: shuffle(prompt.inequalityOptions),
  }));
}

export function PrePaperSimulator() {
  const { openCalculatorWithPreset } = useCalculator();
  const { incrementSimulations, recordAnswer, completedSimulations } = useProgress();
  const { openTutor } = useTutor();

  const [batch, setBatch] = useState<PreparedPrePaperItem[]>(() => generateBatch());
  const [activeIdx, setActiveIdx] = useState<number>(0);
  const [answers, setAnswers] = useState<Record<string, ConsignaSelection>>({});
  const [batchRecorded, setBatchRecorded] = useState<boolean>(false);

  const current = batch[activeIdx];
  const p = current.prompt;
  const currentAns = answers[p.id] ?? {};
  const isValidated = Boolean(currentAns.validated);

  const allFieldsPicked = Boolean(
    currentAns.variable &&
      currentAns.model &&
      currentAns.param &&
      currentAns.inequality
  );

  const validatedCount = batch.filter(
    (item) => answers[item.prompt.id]?.validated
  ).length;
  const perfectCount = batch.filter(
    (item) => answers[item.prompt.id]?.allCorrect
  ).length;

  const handlePick = (
    field: 'variable' | 'model' | 'param' | 'inequality',
    value: string
  ) => {
    if (isValidated) return;
    setAnswers((prev) => ({
      ...prev,
      [p.id]: {
        ...prev[p.id],
        [field]: value,
      },
    }));
  };

  const handleValidate = () => {
    if (!allFieldsPicked || isValidated) return;

    const allOk =
      currentAns.variable === p.correctVariable &&
      currentAns.model === p.correctModel &&
      currentAns.param === p.correctParam &&
      currentAns.inequality === p.correctInequality;

    const nextAnswers: Record<string, ConsignaSelection> = {
      ...answers,
      [p.id]: {
        ...currentAns,
        validated: true,
        allCorrect: allOk,
      },
    };
    setAnswers(nextAnswers);
    recordAnswer(allOk, allOk ? 20 : 0, mapExamAxisToArea(p.axis));

    const allFiveDone = batch.every((item) => nextAnswers[item.prompt.id]?.validated);
    if (allFiveDone && !batchRecorded) {
      setBatchRecorded(true);
      incrementSimulations();
    }
  };

  const handleNewBatch = () => {
    setBatch(generateBatch());
    setActiveIdx(0);
    setAnswers({});
    setBatchRecorded(false);
  };

  const fieldGroups: {
    key: 'variable' | 'model' | 'param' | 'inequality';
    title: string;
    options: string[];
    correct: string;
  }[] = [
    {
      key: 'variable',
      title: '1. Variable / Sucesos',
      options: current.variableOptions,
      correct: p.correctVariable,
    },
    {
      key: 'model',
      title: '2. Modelo',
      options: current.modelOptions,
      correct: p.correctModel,
    },
    {
      key: 'param',
      title: '3. Parámetros',
      options: current.paramOptions,
      correct: p.correctParam,
    },
    {
      key: 'inequality',
      title: '4. Desigualdad / Expresión',
      options: current.inequalityOptions,
      correct: p.correctInequality,
    },
  ];

  return (
    <div className="space-y-4">
      {/* Cabecera de tanda */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
        <div className="flex items-center gap-2.5">
          <ClipboardCheck className="w-5 h-5 text-[var(--accent-amber)]" />
          <div>
            <h3 className="text-sm font-bold font-display">
              Modo Pre-Papel — Tanda de 5 ejes mezclados
            </h3>
            <p className="text-xs text-[var(--text-secondary)]">
              Simulaciones completadas: <strong className="font-mono text-[var(--accent-emerald)]">{completedSimulations}</strong> · Progreso tanda: {validatedCount}/5
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleNewBatch}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs font-medium cursor-pointer hover:border-[var(--accent-amber)] transition"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Nueva tanda (5)</span>
        </button>
      </div>

      {/* Selector de las 5 consignas */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
        {batch.map((item, idx) => {
          const st = answers[item.prompt.id];
          const active = idx === activeIdx;

          return (
            <button
              key={item.prompt.id}
              type="button"
              onClick={() => setActiveIdx(idx)}
              className={`p-2.5 rounded-lg border text-left transition cursor-pointer ${
                active
                  ? 'bg-[var(--accent-amber)]/15 border-[var(--accent-amber)] text-[var(--accent-amber)]'
                  : st?.validated
                  ? st.allCorrect
                    ? 'bg-[var(--accent-emerald)]/10 border-[var(--accent-emerald)]/40 text-[var(--accent-emerald)]'
                    : 'bg-[var(--accent-rose)]/10 border-[var(--accent-rose)]/40 text-[var(--accent-rose)]'
                  : 'bg-[var(--bg-elevated)] border-[var(--border-subtle)] text-[var(--text-secondary)]'
              }`}
            >
              <div className="flex items-center justify-between text-[11px] font-mono">
                <span>#{idx + 1}</span>
                {st?.validated &&
                  (st.allCorrect ? (
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  ) : (
                    <XCircle className="w-3.5 h-3.5" />
                  ))}
              </div>
              <div className="text-xs font-medium truncate mt-0.5">
                {item.prompt.axis}
              </div>
            </button>
          );
        })}
      </div>

      {/* Banner de tanda completada */}
      {batchRecorded && (
        <div className="p-4 rounded-xl bg-[var(--accent-emerald)]/15 border border-[var(--accent-emerald)]/40 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Trophy className="w-5 h-5 text-[var(--accent-emerald)]" />
            <div>
              <p className="text-sm font-bold text-[var(--accent-emerald)]">
                ¡Tanda Pre-Papel finalizada! ({perfectCount}/5 perfectas)
              </p>
              <p className="text-xs text-[var(--text-primary)]">
                Registramos tu simulación completada (+5 XP extra). ¿Querés otra tanda?
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleNewBatch}
            className="px-3.5 py-2 rounded-lg bg-[var(--accent-emerald)] text-[#0B0D0F] text-xs font-bold cursor-pointer hover:brightness-110 transition"
          >
            Generar nueva tanda
          </button>
        </div>
      )}

      {/* Consigna activa */}
      <div className="p-5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded bg-[var(--accent-sky)]/15 border border-[var(--accent-sky)]/30 text-[11px] font-mono text-[var(--accent-sky)]">
                {p.axis}
              </span>
              <h4 className="text-base font-bold font-display">{p.title}</h4>
            </div>
            <p className="text-sm leading-relaxed text-[var(--text-primary)]">
              {p.statement}
            </p>
          </div>

          <button
            type="button"
            onClick={() => openCalculatorWithPreset(p.calculatorPreset)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[var(--accent-sky)]/15 border border-[var(--accent-sky)]/40 text-[var(--accent-sky)] text-xs font-semibold cursor-pointer hover:bg-[var(--accent-sky)]/25 transition shrink-0"
          >
            <Calculator className="w-4 h-4" />
            <span>Chequear en Calculadora</span>
          </button>
        </div>

        {/* 4 selectores */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {fieldGroups.map((group) => {
            const picked = currentAns[group.key];
            return (
              <div
                key={group.key}
                className="p-3.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] space-y-2"
              >
                <p className="text-xs font-mono text-[var(--text-secondary)]">
                  {group.title}
                </p>
                <div className="space-y-1.5">
                  {group.options.map((opt) => {
                    const isPicked = picked === opt;
                    const isRight = opt === group.correct;

                    let style =
                      'bg-[var(--bg-elevated)] border-[var(--border-subtle)] hover:border-[var(--accent-amber)]/60';
                    if (!isValidated && isPicked) {
                      style =
                        'bg-[var(--accent-amber)]/15 border-[var(--accent-amber)] text-[var(--accent-amber)]';
                    } else if (isValidated) {
                      if (isRight) {
                        style =
                          'bg-[var(--accent-emerald)]/15 border-[var(--accent-emerald)] text-[var(--accent-emerald)]';
                      } else if (isPicked) {
                        style =
                          'bg-[var(--accent-rose)]/15 border-[var(--accent-rose)] text-[var(--accent-rose)]';
                      } else {
                        style =
                          'bg-[var(--bg-elevated)]/40 border-[var(--border-subtle)] opacity-55';
                      }
                    }

                    return (
                      <button
                        key={opt}
                        type="button"
                        disabled={isValidated}
                        onClick={() => handlePick(group.key, opt)}
                        className={`w-full text-left px-3 py-2 rounded-lg border text-xs font-medium transition flex items-center justify-between gap-2 ${
                          isValidated ? 'cursor-default' : 'cursor-pointer'
                        } ${style}`}
                      >
                        <span>{opt}</span>
                        {isValidated && isRight && (
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                        )}
                        {isValidated && isPicked && !isRight && (
                          <XCircle className="w-3.5 h-3.5 shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        {/* Botón validar o resumen */}
        {!isValidated ? (
          <div className="flex justify-end">
            <button
              type="button"
              disabled={!allFieldsPicked}
              onClick={handleValidate}
              className={`px-4 py-2 rounded-lg text-xs font-semibold transition ${
                allFieldsPicked
                  ? 'bg-[var(--accent-amber)] text-[#0B0D0F] cursor-pointer hover:brightness-110'
                  : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border border-[var(--border-subtle)] cursor-not-allowed opacity-60'
              }`}
            >
              Validar consigna
            </button>
          </div>
        ) : (
          <div
            className={`p-4 rounded-xl border space-y-3 ${
              currentAns.allCorrect
                ? 'bg-[var(--accent-emerald)]/10 border-[var(--accent-emerald)]/40'
                : 'bg-[var(--accent-rose)]/10 border-[var(--accent-rose)]/40'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span
                className={`text-sm font-bold ${
                  currentAns.allCorrect
                    ? 'text-[var(--accent-emerald)]'
                    : 'text-[var(--accent-rose)]'
                }`}
              >
                {currentAns.allCorrect
                  ? '¡Identificación perfecta! (+20 XP) Ya podés pasar al papel o verificar el número.'
                  : 'Revisá los bloques marcados en verde antes de empezar a hacer cuentas.'}
              </span>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    openTutor({
                      title: `Pre-Papel · ${p.title}`,
                      areaId: mapExamAxisToArea(p.axis),
                      prompt: p.statement,
                      summary: `Variable: ${p.correctVariable}. Modelo: ${p.correctModel}. Parámetros: ${p.correctParam}. Planteo: ${p.correctInequality}.`,
                      formulaTex: p.summaryTex,
                      mode: 'explain',
                    })
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--accent-sky)] text-xs font-medium cursor-pointer hover:border-[var(--accent-sky)] transition"
                >
                  <Bot className="w-3.5 h-3.5" />
                  <span>Explicámelo de otra forma</span>
                </button>
                <button
                  type="button"
                  onClick={() => openCalculatorWithPreset(p.calculatorPreset)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--accent-sky)]/50 text-[var(--accent-sky)] text-xs font-semibold cursor-pointer hover:bg-[var(--accent-sky)]/15 transition"
                >
                  <Calculator className="w-3.5 h-3.5" />
                  <span>Chequear en Calculadora</span>
                </button>
                {activeIdx + 1 < batch.length && (
                  <button
                    type="button"
                    onClick={() => setActiveIdx((prev) => prev + 1)}
                    className="px-3.5 py-1.5 rounded-lg bg-[var(--accent-amber)] text-[#0B0D0F] text-xs font-semibold cursor-pointer hover:brightness-110 transition"
                  >
                    Consigna {activeIdx + 2} →
                  </button>
                )}
              </div>
            </div>

            <div className="p-3 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)]">
              <MathFormula block tex={p.summaryTex} />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
