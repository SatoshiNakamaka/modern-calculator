import { useState, useEffect, useCallback, useRef } from 'react';
import { Display } from './components/Display';
import { Keypad } from './components/Keypad';
import { HistoryPanel } from './components/HistoryPanel';
import { ThemeToggle } from './components/ThemeToggle';
import { AuthPage } from './components/AuthPage';
import { useLocalStorage } from './hooks/useLocalStorage';
import {
  appendToExpression,
  evaluateExpression,
  formatResult,
  tryPreviewExpression,
  type HistoryItem,
} from './utils/calculatorEngine';
import {
  filterActiveHistory,
  type CloudHistoryItem,
} from './utils/historyRetention';
import {
  loginUser,
  logoutUser,
  registerUser,
  subscribeToAuth,
  type AuthUser,
} from './services/authService';
import {
  addUserHistoryItem,
  clearUserHistory,
  subscribeToUserHistory,
} from './services/historyService';

type Theme = 'light' | 'dark';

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
  const [user, setUser] = useState<AuthUser | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  const [expression, setExpression] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [justEvaluated, setJustEvaluated] = useState(false);

  const [history, setHistory] = useState<CloudHistoryItem[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState<string | null>(null);

  const [theme, setTheme] = useLocalStorage<Theme>('calc-theme', getSystemTheme);
  const suppressAuthRef = useRef(false);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  useEffect(() => {
    const unsubscribe = subscribeToAuth((nextUser) => {
      if (suppressAuthRef.current) return;
      setUser(nextUser);
      setAuthLoading(false);
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    if (!user) {
      setHistory([]);
      setHistoryLoading(false);
      setHistoryError(null);
      return;
    }

    setHistoryLoading(true);
    setHistoryError(null);

    const unsubscribe = subscribeToUserHistory(
      user.uid,
      (items) => {
        setHistory(items);
        setHistoryLoading(false);
      },
      (errMsg) => {
        setHistoryError(errMsg);
        setHistoryLoading(false);
      }
    );

    const expiryTimer = window.setInterval(() => {
      setHistory((prev) => filterActiveHistory(prev));
    }, 60_000);

    return () => {
      unsubscribe();
      window.clearInterval(expiryTimer);
    };
  }, [user]);

  const handleToggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, [setTheme]);

  const handleSwitchAuthMode = useCallback((nextMode: 'login' | 'signup') => {
    setAuthNotice(null);
    setAuthMode(nextMode);
  }, []);

  const handleSignup = useCallback(async (email: string, password: string) => {
    suppressAuthRef.current = true;
    try {
      await registerUser(email, password);
      setUser(null);
      setAuthMode('login');
      setAuthNotice(
        'Account created successfully. Please log in with your credentials.'
      );
    } finally {
      suppressAuthRef.current = false;
    }
  }, []);

  const handleLogin = useCallback(async (email: string, password: string) => {
    const loggedInUser = await loginUser(email, password);
    setAuthNotice(null);
    setUser(loggedInUser);
  }, []);

  const handleLogout = useCallback(async () => {
    await logoutUser();
    setUser(null);
    setExpression('');
    setError(null);
    setJustEvaluated(false);
    setAuthMode('login');
    setAuthNotice('You have been logged out.');
  }, []);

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
    if (!expression.trim() || !user) return;

    try {
      const numericResult = evaluateExpression(expression);
      const formatted = formatResult(numericResult);
      const evaluatedExpression = expression;

      setExpression(formatted);
      setError(null);
      setJustEvaluated(true);
      setHistoryError(null);

      addUserHistoryItem(user.uid, evaluatedExpression, formatted).catch(() => {
        setHistoryError('Could not save calculation to cloud history.');
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid expression');
    }
  }, [expression, user]);

  const handleHistorySelect = useCallback((item: HistoryItem) => {
    setExpression(item.result);
    setError(null);
    setJustEvaluated(true);
  }, []);

  const handleClearHistory = useCallback(() => {
    if (!user) return;
    setHistoryError(null);
    clearUserHistory(user.uid).catch(() => {
      setHistoryError('Could not clear cloud history right now.');
    });
  }, [user]);

  useEffect(() => {
    if (!user) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      if (
        event.target instanceof HTMLInputElement ||
        event.target instanceof HTMLTextAreaElement
      ) {
        return;
      }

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
  }, [user, handleInput, handleEvaluate, handleBackspace, handleClear]);

  if (authLoading) {
    return (
      <div className="app-shell">
        <header className="app-header">
          <h1>Calculator</h1>
          <ThemeToggle theme={theme} onToggle={handleToggleTheme} />
        </header>
        <main className="auth-layout">
          <section className="auth-card loading-card" aria-live="polite">
            <p>Loading your account...</p>
          </section>
        </main>
      </div>
    );
  }

  if (!user) {
    return (
      <AuthPage
        mode={authMode}
        theme={theme}
        notice={authNotice}
        onToggleTheme={handleToggleTheme}
        onSwitchMode={handleSwitchAuthMode}
        onLogin={handleLogin}
        onSignup={handleSignup}
      />
    );
  }

  const preview =
    !justEvaluated && !error ? tryPreviewExpression(expression) : null;

  return (
    <div className="app-shell">
      <header className="app-header">
        <h1>Calculator</h1>
        <div className="header-actions">
          <span className="user-badge" title={user.email}>
            {user.email}
          </span>
          <ThemeToggle theme={theme} onToggle={handleToggleTheme} />
          <button
            type="button"
            className="logout-btn"
            onClick={handleLogout}
            aria-label="Log out"
          >
            Log out
          </button>
        </div>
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
          loading={historyLoading}
          syncError={historyError}
          onSelect={handleHistorySelect}
          onClear={handleClearHistory}
        />
      </main>
    </div>
  );
}
