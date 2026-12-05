import { formatExpressionForDisplay } from '../utils/calculatorEngine';

interface DisplayProps {
  expression: string;
  preview: string | null;
  error: string | null;
}

export function Display({ expression, preview, error }: DisplayProps) {
  const formatted = expression ? formatExpressionForDisplay(expression) : '0';

  return (
    <section className="display" aria-label="Calculator display">
      <output
        className="display-expression"
        data-testid="calc-display"
        aria-live="polite"
      >
        {formatted}
      </output>

      <div className="display-secondary">
        {error ? (
          <span className="display-error" role="alert">
            {error}
          </span>
        ) : (
          <span className="display-preview" data-testid="calc-preview">
            {preview !== null ? `= ${preview}` : ''}
          </span>
        )}
      </div>
    </section>
  );
}
