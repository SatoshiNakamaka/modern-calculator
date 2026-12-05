import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from './App';

describe('Calculator App', () => {
  beforeEach(() => {
    window.localStorage.clear();
    document.documentElement.removeAttribute('data-theme');
  });

  it('calculates via button clicks and updates history in localStorage', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: '7' }));
    await user.click(screen.getByRole('button', { name: 'Add' }));
    await user.click(screen.getByRole('button', { name: '8' }));
    await user.click(screen.getByRole('button', { name: 'Equals' }));

    expect(screen.getByTestId('calc-display')).toHaveTextContent('15');
    expect(screen.getByText('7+8')).toBeInTheDocument();

    const saved = JSON.parse(window.localStorage.getItem('calc-history') ?? '[]');
    expect(saved).toHaveLength(1);
    expect(saved[0].result).toBe('15');
  });

  it('supports full keyboard input and escape clear', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.keyboard('(2+3)*4{Enter}');
    expect(screen.getByTestId('calc-display')).toHaveTextContent('20');

    await user.keyboard('{Escape}');
    expect(screen.getByTestId('calc-display')).toHaveTextContent('0');
  });

  it('shows accessible error message on division by zero', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.keyboard('9/0{Enter}');
    expect(screen.getByRole('alert')).toHaveTextContent(/divide by zero/i);
  });

  it('toggles between light and dark themes', async () => {
    const user = userEvent.setup();
    render(<App />);

    const initialTheme = document.documentElement.getAttribute('data-theme');
    const toggleBtn = screen.getByRole('button', { name: /switch to/i });
    await user.click(toggleBtn);

    const updatedTheme = document.documentElement.getAttribute('data-theme');
    expect(updatedTheme).not.toBe(initialTheme);
  });

  it('clears persisted calculation history', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.keyboard('4+5{Enter}');
    expect(screen.getByText('4+5')).toBeInTheDocument();

    await user.click(
      screen.getByRole('button', { name: /clear calculation history/i })
    );
    expect(screen.getByText(/no calculations yet/i)).toBeInTheDocument();
  });
});
