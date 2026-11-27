import { useEffect } from 'react';
import { Calculator, Maximize2, X } from 'lucide-react';
import { useCalculator } from '../../context/CalculatorContext';
import { CalculatorWorkspace } from './CalculatorWorkspace';

export interface CalculatorDrawerProps {
  onExpandToTab?: () => void;
  hideFloatingButton?: boolean;
}

export function CalculatorDrawer({
  onExpandToTab,
  hideFloatingButton = false,
}: CalculatorDrawerProps) {
  const { isDrawerOpen, openDrawer, closeDrawer } = useCalculator();

  useEffect(() => {
    if (!isDrawerOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeDrawer();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isDrawerOpen, closeDrawer]);

  return (
    <>
      {/* Botón flotante Calculadora Proba (elevado sobre la barra móvil inferior) */}
      {!hideFloatingButton && (
        <button
          type="button"
          onClick={openDrawer}
          className="fixed bottom-[4.75rem] right-3.5 md:bottom-5 md:right-5 z-30 flex items-center gap-2 px-3.5 py-2.5 md:px-4 md:py-3 rounded-xl bg-[var(--accent-amber)] text-[#0B0D0F] font-semibold text-xs md:text-sm shadow-lg hover:brightness-110 transition cursor-pointer"
        >
          <Calculator className="w-4 h-4 shrink-0" />
          <span className="hidden sm:inline">Calculadora Proba</span>
          <span className="sm:hidden">Calc</span>
        </button>
      )}

      {/* Drawer lateral */}
      {isDrawerOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/65 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label="Calculadora Proba"
          onClick={(e) => {
            if (e.target === e.currentTarget) closeDrawer();
          }}
        >
          <div className="w-full max-w-2xl bg-[var(--bg-surface)] border-l border-[var(--border-subtle)] h-dvh flex flex-col shadow-2xl">
            <div className="px-5 py-4 border-b border-[var(--border-subtle)] flex items-center justify-between gap-3 shrink-0 bg-[var(--bg-elevated)]/60">
              <div className="flex items-center gap-2.5">
                <Calculator className="w-5 h-5 text-[var(--accent-amber)]" />
                <div>
                  <h3 className="text-base font-bold font-display leading-tight">
                    Calculadora Proba
                  </h3>
                  <p className="text-[11px] text-[var(--text-secondary)]">
                    Acceso rápido desde cualquier pestaña
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {onExpandToTab && (
                  <button
                    type="button"
                    onClick={() => {
                      closeDrawer();
                      onExpandToTab();
                    }}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                  >
                    <Maximize2 className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Expandir en Tab 3</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={closeDrawer}
                  className="p-1.5 rounded-lg hover:bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                  aria-label="Cerrar calculadora"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4 sm:p-5">
              <CalculatorWorkspace compact />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
