import { useState, useEffect, type FormEvent } from 'react';
import { ThemeToggle } from './ThemeToggle';
import {
  checkPasswordRules,
  doPasswordsMatch,
  validateEmail,
  validatePassword,
} from '../utils/authValidation';
import { getFriendlyAuthError } from '../services/authService';

interface AuthPageProps {
  mode: 'login' | 'signup';
  theme: 'light' | 'dark';
  notice: string | null;
  onToggleTheme: () => void;
  onSwitchMode: (nextMode: 'login' | 'signup') => void;
  onLogin: (email: string, password: string) => Promise<void>;
  onSignup: (email: string, password: string) => Promise<void>;
}

export function AuthPage({
  mode,
  theme,
  notice,
  onToggleTheme,
  onSwitchMode,
  onLogin,
  onSignup,
}: AuthPageProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const isSignup = mode === 'signup';
  const rules = checkPasswordRules(password);

  useEffect(() => {
    setPassword('');
    setConfirmPassword('');
    setShowPassword(false);
    setShowConfirmPassword(false);
    setError(null);
  }, [mode]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    const emailError = validateEmail(email);
    if (emailError) {
      setError(emailError);
      return;
    }

    if (isSignup) {
      const passwordResult = validatePassword(password);
      if (!passwordResult.isValid) {
        setError(`Password must include: ${passwordResult.errors.join(' ')}`);
        return;
      }

      if (!doPasswordsMatch(password, confirmPassword)) {
        setError(
          'Passwords do not match. Remember that passwords are case-sensitive.'
        );
        return;
      }
    } else if (!password) {
      setError('Password is required.');
      return;
    }

    setSubmitting(true);
    try {
      if (isSignup) {
        await onSignup(email.trim(), password);
      } else {
        await onLogin(email.trim(), password);
      }
    } catch (err) {
      setError(getFriendlyAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="app-shell">
      <header className="app-header">
        <h1>Calculator</h1>
        <ThemeToggle theme={theme} onToggle={onToggleTheme} />
      </header>

      <main className="auth-layout">
        <section
          className="auth-card"
          aria-label={isSignup ? 'Create an account' : 'Log in to your account'}
        >
          <h2 className="auth-title">
            {isSignup ? 'Create Account' : 'Log In'}
          </h2>
          <p className="auth-subtitle">
            {isSignup
              ? 'Register to sync your 24-hour calculation history across all devices.'
              : 'Sign in to access your synced calculator history.'}
          </p>

          {notice && (
            <div className="auth-notice" role="status">
              {notice}
            </div>
          )}

          {error && (
            <div className="auth-error" role="alert">
              {error}
            </div>
          )}

          <form className="auth-form" onSubmit={handleSubmit} noValidate>
            <div className="form-field">
              <label htmlFor="auth-email">Email</label>
              <input
                id="auth-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                disabled={submitting}
              />
            </div>

            <div className="form-field">
              <label htmlFor="auth-password">Password</label>
              <div className="password-input-wrap">
                <input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={isSignup ? 'new-password' : 'current-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  disabled={submitting}
                />
                <button
                  type="button"
                  className="password-toggle-btn"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>
              {!isSignup && (
                <span className="field-hint">
                  Case-sensitive · 8+ characters with uppercase, lowercase, and
                  a symbol.
                </span>
              )}
            </div>

            {isSignup && (
              <>
                <ul
                  className="password-rules"
                  aria-label="Password requirements"
                >
                  <li className={rules.minLength ? 'rule-pass' : 'rule-fail'}>
                    {rules.minLength ? '✓' : '○'} Minimum 8 characters
                  </li>
                  <li className={rules.hasUppercase ? 'rule-pass' : 'rule-fail'}>
                    {rules.hasUppercase ? '✓' : '○'} At least 1 uppercase letter
                    (A–Z)
                  </li>
                  <li className={rules.hasLowercase ? 'rule-pass' : 'rule-fail'}>
                    {rules.hasLowercase ? '✓' : '○'} At least 1 lowercase letter
                    (a–z)
                  </li>
                  <li className={rules.hasSymbol ? 'rule-pass' : 'rule-fail'}>
                    {rules.hasSymbol ? '✓' : '○'} At least 1 symbol (e.g., !@#\$)
                  </li>
                </ul>

                <div className="form-field">
                  <label htmlFor="auth-confirm-password">
                    Confirm Password
                  </label>
                  <div className="password-input-wrap">
                    <input
                      id="auth-confirm-password"
                      type={showConfirmPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Re-enter password"
                      disabled={submitting}
                    />
                    <button
                      type="button"
                      className="password-toggle-btn"
                      onClick={() => setShowConfirmPassword((prev) => !prev)}
                      aria-label={
                        showConfirmPassword
                          ? 'Hide confirm password'
                          : 'Show confirm password'
                      }
                    >
                      {showConfirmPassword ? 'Hide' : 'Show'}
                    </button>
                  </div>
                </div>
              </>
            )}

            <button
              type="submit"
              className="auth-submit-btn"
              disabled={submitting}
            >
              {submitting
                ? isSignup
                  ? 'Creating account...'
                  : 'Logging in...'
                : isSignup
                  ? 'Create Account'
                  : 'Log In'}
            </button>
          </form>

          <p className="auth-switch">
            {isSignup ? 'Already have an account? ' : "Don't have an account? "}
            <button
              type="button"
              className="auth-switch-btn"
              onClick={() => onSwitchMode(isSignup ? 'login' : 'signup')}
            >
              {isSignup ? 'Log in' : 'Sign up'}
            </button>
          </p>
        </section>
      </main>
    </div>
  );
}
