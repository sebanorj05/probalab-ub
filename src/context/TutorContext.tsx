import React, { createContext, useContext, useState, useCallback } from 'react';
import type { TutorContextPayload } from '../types/proba';
import { getGeminiApiKey } from '../services/geminiTutor';

export interface TutorContextValue {
  isOpen: boolean;
  contextPayload: TutorContextPayload | null;
  openTutor: (payload?: TutorContextPayload) => void;
  closeTutor: () => void;
  hasApiKey: boolean;
  refreshApiKeyState: () => void;
}

const TutorContext = createContext<TutorContextValue | null>(null);

export function TutorProvider({ children }: { children: React.ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);
  const [contextPayload, setContextPayload] = useState<TutorContextPayload | null>(null);
  const [hasApiKey, setHasApiKey] = useState<boolean>(() => Boolean(getGeminiApiKey()));

  const refreshApiKeyState = useCallback(() => {
    setHasApiKey(Boolean(getGeminiApiKey()));
  }, []);

  const openTutor = useCallback((payload?: TutorContextPayload) => {
    if (payload) {
      setContextPayload(payload);
    }
    setHasApiKey(Boolean(getGeminiApiKey()));
    setIsOpen(true);
  }, []);

  const closeTutor = useCallback(() => {
    setIsOpen(false);
  }, []);

  return (
    <TutorContext.Provider
      value={{
        isOpen,
        contextPayload,
        openTutor,
        closeTutor,
        hasApiKey,
        refreshApiKeyState,
      }}
    >
      {children}
    </TutorContext.Provider>
  );
}

export function useTutor(): TutorContextValue {
  const ctx = useContext(TutorContext);
  if (!ctx) {
    throw new Error('useTutor debe usarse dentro de TutorProvider');
  }
  return ctx;
}
