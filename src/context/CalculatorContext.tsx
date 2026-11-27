import React, { createContext, useContext, useState, useCallback } from 'react';
import type { CalculatorPreset, DistributionType } from '../types/proba';

export interface CalculatorContextValue {
  isDrawerOpen: boolean;
  openDrawer: () => void;
  closeDrawer: () => void;
  preset: CalculatorPreset | null;
  openCalculatorWithPreset: (preset: CalculatorPreset) => void;
  applyPreset: (preset: CalculatorPreset) => void;
  activeCalcTab: DistributionType;
  setActiveCalcTab: (tab: DistributionType) => void;
}

const CalculatorContext = createContext<CalculatorContextValue | null>(null);

export function CalculatorProvider({ children }: { children: React.ReactNode }) {
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [preset, setPreset] = useState<CalculatorPreset | null>(null);
  const [activeCalcTab, setActiveCalcTab] = useState<DistributionType>('binomial');

  const openDrawer = useCallback(() => {
    setIsDrawerOpen(true);
  }, []);

  const closeDrawer = useCallback(() => {
    setIsDrawerOpen(false);
  }, []);

  const applyPreset = useCallback((nextPreset: CalculatorPreset) => {
    setPreset(nextPreset);
    setActiveCalcTab(nextPreset.distribution);
  }, []);

  const openCalculatorWithPreset = useCallback((nextPreset: CalculatorPreset) => {
    setPreset(nextPreset);
    setActiveCalcTab(nextPreset.distribution);
    setIsDrawerOpen(true);
  }, []);

  return (
    <CalculatorContext.Provider
      value={{
        isDrawerOpen,
        openDrawer,
        closeDrawer,
        preset,
        openCalculatorWithPreset,
        applyPreset,
        activeCalcTab,
        setActiveCalcTab,
      }}
    >
      {children}
    </CalculatorContext.Provider>
  );
}

export function useCalculator(): CalculatorContextValue {
  const ctx = useContext(CalculatorContext);
  if (!ctx) {
    throw new Error('useCalculator debe usarse dentro de CalculatorProvider');
  }
  return ctx;
}
