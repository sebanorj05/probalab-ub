import { describe, expect, it } from 'vitest';
import { analyzeDescriptive } from '../../math';
import { FINAL_EXAM_EXERCISES } from '../finalExamData';

describe('finalExamData — Examen Final 01/07/2026', () => {
  it('contiene los 6 ejercicios completos numerados del 1 al 6 con presets y guías', () => {
    expect(FINAL_EXAM_EXERCISES).toHaveLength(6);
    expect(FINAL_EXAM_EXERCISES.map((e) => e.number)).toEqual([1, 2, 3, 4, 5, 6]);

    for (const ex of FINAL_EXAM_EXERCISES) {
      expect(ex.statement.length).toBeGreaterThan(20);
      expect(ex.howToRecognize.keywords.length).toBeGreaterThanOrEqual(3);
      expect(ex.stepByStep.length).toBeGreaterThanOrEqual(2);
      expect(ex.examTraps.length).toBeGreaterThanOrEqual(2);
      expect(ex.oralPitch.length).toBeGreaterThan(30);
      expect(ex.calculatorPreset).toBeDefined();
    }
  });

  it('el preset del Ejercicio 1 reproduce exactamente la tabla de Sturges y medidas del final en Calculadora Proba', () => {
    const ej1 = FINAL_EXAM_EXERCISES[0];
    expect(ej1.frequencyTable?.rows).toHaveLength(7);
    expect(ej1.frequencyTable?.totals).toEqual({
      n: 50,
      sumXiFi: 8481,
      sumXi2Fi: 1666121,
    });

    const rawData = ej1.calculatorPreset?.rawData ?? [];
    expect(rawData).toHaveLength(50);

    const res = analyzeDescriptive(rawData, 1, 80);
    expect(res.k).toBe(7);
    expect(res.Ci).toBe(41);
    expect(res.groupedMean).toBeCloseTo(169.62, 2);
    expect(res.median).toBeCloseTo(172.9, 1);
    expect(res.mode).toBeCloseTo(177, 1);
    expect(res.sampleStdDev).toBeCloseTo(68.15, 2);
    expect(res.percentileValue).toBeCloseTo(228.25, 2);
    expect(res.q1).toBeCloseTo(123.19, 2);
    expect(res.q3).toBeCloseTo(215.44, 2);
    expect(res.iqr).toBeCloseTo(92.25, 2);
    expect(res.outliers).toHaveLength(0);
    expect(res.groupedMean).toBeLessThan(res.median);
    expect(res.median).toBeLessThan(res.mode);

    const ej6 = FINAL_EXAM_EXERCISES[5];
    const step6c = ej6.stepByStep[2];
    expect(step6c.resultHighlight).toContain('0.57');
  });
});
