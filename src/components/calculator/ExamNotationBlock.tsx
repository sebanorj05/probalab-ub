import { useState } from 'react';
import { ChevronDown, ChevronUp, Copy, Check, GraduationCap } from 'lucide-react';
import { MathFormula } from '../MathFormula';

export interface ExamNotationBlockProps {
  variableDef: string;
  modelTex: string;
  setupTex: string;
  resultTex: string;
  defaultOpen?: boolean;
}

export function ExamNotationBlock({
  variableDef,
  modelTex,
  setupTex,
  resultTex,
  defaultOpen = false,
}: ExamNotationBlockProps) {
  const [isOpen, setIsOpen] = useState(defaultOpen);
  const [copied, setCopied] = useState(false);

  const fullLatex = `${modelTex}\n${setupTex}\n${resultTex}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(fullLatex);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Fallback silencioso si el navegador bloquea el portapapeles
    }
  };

  return (
    <div className="rounded-xl border border-[var(--accent-amber)]/30 bg-[var(--bg-elevated)]/70 overflow-hidden">
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        className="w-full px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-[var(--bg-elevated)] transition-colors cursor-pointer"
      >
        <div className="flex items-center gap-2.5">
          <span className="w-7 h-7 rounded-lg bg-[var(--accent-amber)]/15 text-[var(--accent-amber)] flex items-center justify-center shrink-0">
            <GraduationCap className="w-4 h-4" />
          </span>
          <div>
            <span className="text-sm font-semibold text-[var(--text-primary)] font-display">
              Qué escribir en la hoja del examen
            </span>
            <span className="block text-xs text-[var(--text-secondary)]">
              Notación formal UB: variable, modelo, planteo y resultado (4 decimales + %)
            </span>
          </div>
        </div>
        {isOpen ? (
          <ChevronUp className="w-4 h-4 text-[var(--accent-amber)] shrink-0" />
        ) : (
          <ChevronDown className="w-4 h-4 text-[var(--text-secondary)] shrink-0" />
        )}
      </button>

      {isOpen && (
        <div className="px-4 pb-4 pt-2 border-t border-[var(--border-subtle)] space-y-3 text-sm">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-mono bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[var(--accent-emerald)]" />
                  <span className="text-[var(--accent-emerald)]">LaTeX copiado</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copiar LaTeX</span>
                </>
              )}
            </button>
          </div>

          <div className="space-y-2.5">
            <div className="p-3 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)]">
              <p className="text-[11px] uppercase tracking-wider font-mono text-[var(--text-secondary)] mb-1">
                1. Definición de la variable
              </p>
              <p className="text-sm text-[var(--text-primary)]">{variableDef}</p>
            </div>

            <div className="p-3 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)]">
              <p className="text-[11px] uppercase tracking-wider font-mono text-[var(--text-secondary)] mb-1">
                2. Modelo probabilístico
              </p>
              <MathFormula block tex={modelTex} />
            </div>

            <div className="p-3 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)]">
              <p className="text-[11px] uppercase tracking-wider font-mono text-[var(--text-secondary)] mb-1">
                3. Planteo analítico
              </p>
              <MathFormula block tex={setupTex} />
            </div>

            <div className="p-3 rounded-lg bg-[var(--accent-emerald)]/10 border border-[var(--accent-emerald)]/30">
              <p className="text-[11px] uppercase tracking-wider font-mono text-[var(--accent-emerald)] mb-1">
                4. Respuesta final
              </p>
              <MathFormula block tex={resultTex} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
