interface KeyDefinition {
  label: string;
  value: string;
  ariaLabel: string;
  variant: 'number' | 'operator' | 'utility' | 'danger' | 'equals';
  action: 'input' | 'clear' | 'backspace' | 'evaluate';
}

const KEYS: KeyDefinition[] = [
  { label: 'AC', value: 'AC', ariaLabel: 'Clear all', variant: 'danger', action: 'clear' },
  { label: '(', value: '(', ariaLabel: 'Open parenthesis', variant: 'utility', action: 'input' },
  { label: ')', value: ')', ariaLabel: 'Close parenthesis', variant: 'utility', action: 'input' },
  { label: '⌫', value: 'Backspace', ariaLabel: 'Backspace', variant: 'utility', action: 'backspace' },

  { label: '7', value: '7', ariaLabel: '7', variant: 'number', action: 'input' },
  { label: '8', value: '8', ariaLabel: '8', variant: 'number', action: 'input' },
  { label: '9', value: '9', ariaLabel: '9', variant: 'number', action: 'input' },
  { label: '÷', value: '/', ariaLabel: 'Divide', variant: 'operator', action: 'input' },

  { label: '4', value: '4', ariaLabel: '4', variant: 'number', action: 'input' },
  { label: '5', value: '5', ariaLabel: '5', variant: 'number', action: 'input' },
  { label: '6', value: '6', ariaLabel: '6', variant: 'number', action: 'input' },
  { label: '×', value: '*', ariaLabel: 'Multiply', variant: 'operator', action: 'input' },

  { label: '1', value: '1', ariaLabel: '1', variant: 'number', action: 'input' },
  { label: '2', value: '2', ariaLabel: '2', variant: 'number', action: 'input' },
  { label: '3', value: '3', ariaLabel: '3', variant: 'number', action: 'input' },
  { label: '−', value: '-', ariaLabel: 'Subtract', variant: 'operator', action: 'input' },

  { label: '%', value: '%', ariaLabel: 'Percent', variant: 'utility', action: 'input' },
  { label: '0', value: '0', ariaLabel: '0', variant: 'number', action: 'input' },
  { label: '.', value: '.', ariaLabel: 'Decimal point', variant: 'number', action: 'input' },
  { label: '+', value: '+', ariaLabel: 'Add', variant: 'operator', action: 'input' },

  { label: '=', value: '=', ariaLabel: 'Equals', variant: 'equals', action: 'evaluate' },
];

interface KeypadProps {
  onInput: (value: string) => void;
  onClear: () => void;
  onBackspace: () => void;
  onEvaluate: () => void;
}

export function Keypad({
  onInput,
  onClear,
  onBackspace,
  onEvaluate,
}: KeypadProps) {
  const handleKeyClick = (key: KeyDefinition) => {
    switch (key.action) {
      case 'clear':
        onClear();
        break;
      case 'backspace':
        onBackspace();
        break;
      case 'evaluate':
        onEvaluate();
        break;
      case 'input':
        onInput(key.value);
        break;
    }
  };

  return (
    <section className="keypad" aria-label="Calculator keypad">
      {KEYS.map((key) => (
        <button
          key={key.ariaLabel}
          type="button"
          className={`key key-${key.variant}`}
          aria-label={key.ariaLabel}
          onClick={() => handleKeyClick(key)}
        >
          {key.label}
        </button>
      ))}
    </section>
  );
}
