import { Calculator } from 'lucide-react';
import { CalculatorWorkspace } from './CalculatorWorkspace';

export function CalculatorView() {
  return (
    <section className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-4 sm:p-6 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-[var(--border-subtle)]">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[var(--accent-amber)]/15 border border-[var(--accent-amber)]/35 text-[var(--accent-amber)] flex items-center justify-center shrink-0">
            <Calculator className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-xl font-bold font-display">
              Calculadora Proba & Verificador Descriptivo
            </h2>
            <p className="text-sm text-[var(--text-secondary)]">
              Calculá distribuciones, condicionales, Bayes y tablas completas en tiempo real con
              notación lista para tu hoja de examen.
            </p>
          </div>
        </div>
      </div>

      <CalculatorWorkspace />
    </section>
  );
}
