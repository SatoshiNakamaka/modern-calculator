import { useState, useEffect, useCallback } from 'react';
import { Display } from './components/Display';
import { Keypad } from './components/Keypad';
import { HistoryPanel } from './components/HistoryPanel';
import { ThemeToggle } from './components/ThemeToggle';
import { useLocalStorage } from './hooks/useLocalStorage';
import {
  appendToExpression,
  evaluateExpression,
  formatResult,
  tryPreviewExpression,
  type HistoryItem,
} from './utils/calculatorEngine';

type Theme = 'light' | 'dark';

const MAX_HISTORY_ITEMS = 50;

const ALLOWED_KEYS = new Set([
  '0', '1', '2', '3', '4', '5', '6', '7', '8', '9',
  '.', '(', ')', '+', '-', '*', '/', '%',
]);

function getSystemTheme(): Theme {
  if (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function'
  ) {
    return window.matchMedia('(prefers-color-scheme: dark)').matches
      ? 'dark'
      : 'light';
  }
  return 'light';
}

export default function App() {
  const [expression, setExpression] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [justEvaluated, setJustEvaluated] = useState(false);
  const [history, setHistory] = useLocalStorage<HistoryItem[]>('calc-history', []);
  const [theme, setTheme] = useLocalStorage<Theme>('calc-theme', getSystemTheme);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  const handleInput = useCallback(
    (value: string) => {
      setError(null);
      setExpression((prev) => {
        const next = appendToExpression(prev, value, justEvaluated);
        if (next.resetEvaluated) {
          setJustEvaluated(false);
        }
        return next.expression;
      });
    },
    [justEvaluated]
  );

  const handleClear = useCallback(() => {
    setExpression('');
    setError(null);
    setJustEvaluated(false);
  }, []);

  const handleBackspace = useCallback(() => {
    setError(null);
    setJustEvaluated(false);
    setExpression((prev) => prev.slice(0, -1));
  }, []);

  const handleEvaluate = useCallback(() => {
    if (!expression.trim()) return;

    try {
      const numericResult = evaluateExpression(expression);
      const formatted = formatResult(numericResult);
      const entry: HistoryItem = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        expression,
        result: formatted,
        timestamp: Date.now(),
      };

      setHistory((prev) => [entry, ...prev].slice(0, MAX_HISTORY_ITEMS));
      setExpression(formatted);
      setError(null);
      setJustEvaluated(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid expression');
    }
  }, [expression, setHistory]);

  const handleHistorySelect = useCallback((item: HistoryItem) => {
    setExpression(item.result);
    setError(null);
    setJustEvaluated(true);
  }, []);

  const handleClearHistory = useCallback(() => {
    setHistory([]);
  }, [setHistory]);

  const handleToggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, [setTheme]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;

      const { key } = event;

      if (ALLOWED_KEYS.has(key)) {
        event.preventDefault();
        handleInput(key);
        return;
      }

      if (key === 'Enter' || key === '=') {
        event.preventDefault();
        handleEvaluate();
        return;
      }

      if (key === 'Backspace') {
        event.preventDefault();
        handleBackspace();
        return;
      }

      if (key === 'Escape' || key === 'Delete') {
        event.preventDefault();
        handleClear();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleInput, handleEvaluate, handleBackspace, handleClear]);

  const preview =
    !justEvaluated && !error ? tryPreviewExpression(expression) : null;

  return (
    <div className="app-shell">
      <header className="app-header">
        <h1>Calculator</h1>
        <ThemeToggle theme={theme} onToggle={handleToggleTheme} />
      </header>

      <main className="app-layout">
        <section className="calculator-card" aria-label="Calculator">
          <Display expression={expression} preview={preview} error={error} />
          <Keypad
            onInput={handleInput}
            onClear={handleClear}
            onBackspace={handleBackspace}
            onEvaluate={handleEvaluate}
          />
          <p className="keyboard-hint">
            Keyboard: <code>0–9</code>, <code>+ − * / ( ) %</code>,{' '}
            <code>Enter</code>, <code>Backspace</code>, <code>Esc</code>
          </p>
        </section>

        <HistoryPanel
          history={history}
          onSelect={handleHistorySelect}
          onClear={handleClearHistory}
        />
      </main>
    </div>
  );
}
