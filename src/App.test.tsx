import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from './App';
import {
  createExpiryTimestamp,
  type CloudHistoryItem,
} from './utils/historyRetention';

const mocks = vi.hoisted(() => {
  let currentUser: { uid: string; email: string } | null = null;
  let historyStore: CloudHistoryItem[] = [];
  let historyListener: ((items: CloudHistoryItem[]) => void) | null = null;

  return {
    reset() {
      currentUser = null;
      historyStore = [];
      historyListener = null;
    },
    setUser(user: { uid: string; email: string } | null) {
      currentUser = user;
    },
    subscribeToAuth: vi.fn((cb: (user: { uid: string; email: string } | null) => void) => {
      cb(currentUser);
      return () => {};
    }),
    registerUser: vi.fn(async () => {}),
    loginUser: vi.fn(async (email: string, password: string) => {
      if (email === 'mahi@example.com' && password === 'Calc@2026') {
        currentUser = { uid: 'uid-1', email };
        return currentUser;
      }
      throw { code: 'auth/invalid-credential' };
    }),
    logoutUser: vi.fn(async () => {
      currentUser = null;
    }),
    subscribeToUserHistory: vi.fn(
      (_uid: string, onChange: (items: CloudHistoryItem[]) => void) => {
        historyListener = onChange;
        onChange([...historyStore]);
        return () => {
          historyListener = null;
        };
      }
    ),
    addUserHistoryItem: vi.fn(
      async (_uid: string, expression: string, result: string) => {
        const now = Date.now();
        const item: CloudHistoryItem = {
          id: `item-${historyStore.length + 1}`,
          expression,
          result,
          timestamp: now,
          expiresAt: createExpiryTimestamp(now),
        };
        historyStore = [item, ...historyStore];
        historyListener?.([...historyStore]);
      }
    ),
    clearUserHistory: vi.fn(async () => {
      historyStore = [];
      historyListener?.([]);
    }),
  };
});

vi.mock('./services/authService', () => ({
  subscribeToAuth: mocks.subscribeToAuth,
  registerUser: mocks.registerUser,
  loginUser: mocks.loginUser,
  logoutUser: mocks.logoutUser,
  getFriendlyAuthError: (err: unknown) => {
    const code =
      typeof err === 'object' && err !== null && 'code' in err
        ? String((err as { code: unknown }).code)
        : '';
    if (code === 'auth/invalid-credential') {
      return 'Invalid email or password. Passwords are case-sensitive.';
    }
    return 'Authentication failed.';
  },
}));

vi.mock('./services/historyService', () => ({
  subscribeToUserHistory: mocks.subscribeToUserHistory,
  addUserHistoryItem: mocks.addUserHistoryItem,
  clearUserHistory: mocks.clearUserHistory,
}));

describe('Calculator App with Auth & Synced History', () => {
  beforeEach(() => {
    window.localStorage.clear();
    document.documentElement.removeAttribute('data-theme');
    mocks.reset();
    vi.clearAllMocks();
  });

  it('shows theme toggle on both login and signup pages and toggles theme', async () => {
    const user = userEvent.setup();
    render(<App />);

    expect(screen.getByRole('heading', { name: 'Log In' })).toBeInTheDocument();
    const initialTheme = document.documentElement.getAttribute('data-theme');

    await user.click(screen.getByRole('button', { name: /switch to/i }));
    const toggledTheme = document.documentElement.getAttribute('data-theme');
    expect(toggledTheme).not.toBe(initialTheme);

    await user.click(screen.getByRole('button', { name: 'Sign up' }));
    expect(
      screen.getByRole('heading', { name: 'Create Account' })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /switch to/i })
    ).toBeInTheDocument();
  });

  it('validates password rules and confirmation on signup, then redirects to login', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: 'Sign up' }));
    await user.type(screen.getByLabelText('Email'), 'mahi@example.com');
    await user.type(screen.getByLabelText('Password'), 'weakpass');
    await user.type(screen.getByLabelText('Confirm Password'), 'weakpass');
    await user.click(screen.getByRole('button', { name: 'Create Account' }));

    expect(screen.getByRole('alert')).toHaveTextContent(/uppercase/i);

    await user.clear(screen.getByLabelText('Password'));
    await user.clear(screen.getByLabelText('Confirm Password'));
    await user.type(screen.getByLabelText('Password'), 'Calc@2026');
    await user.type(screen.getByLabelText('Confirm Password'), 'calc@2026');
    await user.click(screen.getByRole('button', { name: 'Create Account' }));

    expect(screen.getByRole('alert')).toHaveTextContent(/do not match/i);

    await user.clear(screen.getByLabelText('Confirm Password'));
    await user.type(screen.getByLabelText('Confirm Password'), 'Calc@2026');
    await user.click(screen.getByRole('button', { name: 'Create Account' }));

    expect(mocks.registerUser).toHaveBeenCalledWith(
      'mahi@example.com',
      'Calc@2026'
    );
    expect(screen.getByRole('heading', { name: 'Log In' })).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent(
      /account created successfully/i
    );
  });

  it('shows error message when login credentials or password case do not match', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.type(screen.getByLabelText('Email'), 'mahi@example.com');
    await user.type(screen.getByLabelText('Password'), 'calc@2026');
    await user.click(screen.getByRole('button', { name: 'Log In' }));

    expect(screen.getByRole('alert')).toHaveTextContent(
      /invalid email or password/i
    );
  });

  it('logs in, calculates via clicks and keyboard, syncs cloud history, and clears it', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.type(screen.getByLabelText('Email'), 'mahi@example.com');
    await user.type(screen.getByLabelText('Password'), 'Calc@2026');
    await user.click(screen.getByRole('button', { name: 'Log In' }));

    expect(screen.getByTestId('calc-display')).toHaveTextContent('0');

    await user.click(screen.getByRole('button', { name: '7' }));
    await user.click(screen.getByRole('button', { name: 'Add' }));
    await user.click(screen.getByRole('button', { name: '8' }));
    await user.click(screen.getByRole('button', { name: 'Equals' }));

    expect(screen.getByTestId('calc-display')).toHaveTextContent('15');
    expect(mocks.addUserHistoryItem).toHaveBeenCalledWith('uid-1', '7+8', '15');
    expect(screen.getByText('7+8')).toBeInTheDocument();

    await user.keyboard('{Escape}(2+3)*4{Enter}');
    expect(screen.getByTestId('calc-display')).toHaveTextContent('20');

    await user.click(
      screen.getByRole('button', { name: /clear calculation history/i })
    );
    expect(mocks.clearUserHistory).toHaveBeenCalledWith('uid-1');
    expect(
      screen.getByText(/no calculations in the last 24 hours/i)
    ).toBeInTheDocument();
  });

  it('shows division by zero error and logs out back to login page', async () => {
    const user = userEvent.setup();
    mocks.setUser({ uid: 'uid-1', email: 'mahi@example.com' });
    render(<App />);

    await user.keyboard('9/0{Enter}');
    expect(screen.getByRole('alert')).toHaveTextContent(/divide by zero/i);

    await user.click(screen.getByRole('button', { name: 'Log out' }));
    expect(mocks.logoutUser).toHaveBeenCalled();
    expect(screen.getByRole('heading', { name: 'Log In' })).toBeInTheDocument();
  });
});
