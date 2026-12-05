import { describe, it, expect } from 'vitest';
import {
  evaluateExpression,
  formatResult,
  appendToExpression,
  tryPreviewExpression,
} from './calculatorEngine';

describe('calculatorEngine', () => {
  it('handles basic arithmetic operations', () => {
    expect(evaluateExpression('2 + 3')).toBe(5);
    expect(evaluateExpression('10 - 4')).toBe(6);
    expect(evaluateExpression('6 * 7')).toBe(42);
    expect(evaluateExpression('6 × 7')).toBe(42);
    expect(evaluateExpression('20 / 4')).toBe(5);
    expect(evaluateExpression('20 ÷ 4')).toBe(5);
  });

  it('respects operator precedence and parentheses', () => {
    expect(evaluateExpression('2 + 3 * 4')).toBe(14);
    expect(evaluateExpression('(2 + 3) * 4')).toBe(20);
    expect(evaluateExpression('((2 + 3) * (4 - 1)) / 3')).toBe(5);
  });

  it('handles implicit multiplication', () => {
    expect(evaluateExpression('2(3 + 4)')).toBe(14);
    expect(evaluateExpression('(2 + 1)(3 + 2)')).toBe(15);
  });

  it('fixes floating-point precision artifacts', () => {
    expect(evaluateExpression('0.1 + 0.2')).toBe(0.3);
    expect(evaluateExpression('0.3 - 0.1')).toBe(0.2);
  });

  it('handles unary minus and percentages', () => {
    expect(evaluateExpression('-5 + 3')).toBe(-2);
    expect(evaluateExpression('5 * -2')).toBe(-10);
    expect(evaluateExpression('-(2 + 3)')).toBe(-5);
    expect(evaluateExpression('50%')).toBe(0.5);
    expect(evaluateExpression('200 * 10%')).toBe(20);
    expect(evaluateExpression('(50 + 50)%')).toBe(1);
  });

  it('throws clear errors on edge cases and invalid expressions', () => {
    expect(() => evaluateExpression('5 / 0')).toThrow(/divide by zero/i);
    expect(() => evaluateExpression('(2 + 3')).toThrow(/parentheses/i);
    expect(() => evaluateExpression('()')).toThrow(/empty parentheses/i);
    expect(() => evaluateExpression('2 + * 3')).toThrow(/invalid/i);
    expect(() => evaluateExpression('1.2.3 + 1')).toThrow(/invalid number/i);
    expect(() => evaluateExpression('')).toThrow(/empty/i);
  });

  it('formats standard and scientific results cleanly', () => {
    expect(formatResult(42)).toBe('42');
    expect(formatResult(1e13)).toBe('1e+13');
  });

  it('guards input appending against duplicate decimals and bad operators', () => {
    expect(appendToExpression('12.3', '.', false).expression).toBe('12.3');
    expect(appendToExpression('12+', '.', false).expression).toBe('12+0.');
    expect(appendToExpression('5+', '*', false).expression).toBe('5*');
    expect(appendToExpression('5*', '-', false).expression).toBe('5*-');
    expect(appendToExpression('15', '3', true).expression).toBe('3');
    expect(appendToExpression('15', '+', true).expression).toBe('15+');
  });

  it('returns live preview only for valid compound expressions', () => {
    expect(tryPreviewExpression('42')).toBeNull();
    expect(tryPreviewExpression('2+3')).toBe('5');
    expect(tryPreviewExpression('2+')).toBeNull();
  });
});
