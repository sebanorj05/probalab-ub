import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App';
import { ProgressProvider } from './store/progressStore';
import { CalculatorProvider } from './context/CalculatorContext';
import { TutorProvider } from './context/TutorContext';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ProgressProvider>
      <CalculatorProvider>
        <TutorProvider>
          <App />
        </TutorProvider>
      </CalculatorProvider>
    </ProgressProvider>
  </StrictMode>
);
