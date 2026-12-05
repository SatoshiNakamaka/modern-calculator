export interface HistoryItem {
  id: string;
  expression: string;
  result: string;
  timestamp: number;
}

type OperatorValue = '+' | '-' | '*' | '/' | 'u-' | 'u+';

type Token =
  | { type: 'number'; value: number }
  | { type: 'operator'; value: OperatorValue }
  | { type: 'percent'; value: '%' }
  | { type: 'paren'; value: '(' | ')' };

const PRECEDENCE: Record<OperatorValue, number> = {
  '+': 1,
  '-': 1,
  '*': 2,
  '/': 2,
  'u-': 3,
  'u+': 3,
};

const BINARY_OPERATORS = new Set(['+', '-', '*', '/']);

function tokenize(rawExpression: string): Token[] {
  const normalized = rawExpression
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/−/g, '-')
    .trim();

  if (!normalized) {
    throw new Error('Empty expression');
  }

  const rawTokens: Token[] = [];
  let i = 0;

  while (i < normalized.length) {
    const char = normalized[i];

    if (char === ' ') {
      i += 1;
      continue;
    }

    if (/[0-9.]/.test(char)) {
      let numStr = '';
      while (i < normalized.length && /[0-9.]/.test(normalized[i])) {
        numStr += normalized[i];
        i += 1;
      }

      const decimalCount = (numStr.match(/\./g) ?? []).length;
      if (numStr === '.' || decimalCount > 1) {
        throw new Error('Invalid number format');
      }

      rawTokens.push({ type: 'number', value: parseFloat(numStr) });
      continue;
    }

    if (char === '(' || char === ')') {
      rawTokens.push({ type: 'paren', value: char });
      i += 1;
      continue;
    }

    if (char === '%') {
      rawTokens.push({ type: 'percent', value: '%' });
      i += 1;
      continue;
    }

    if (BINARY_OPERATORS.has(char)) {
      const prev = rawTokens[rawTokens.length - 1];
      const isUnaryPosition =
        !prev ||
        prev.type === 'operator' ||
        (prev.type === 'paren' && prev.value === '(');

      if (isUnaryPosition && (char === '-' || char === '+')) {
        rawTokens.push({
          type: 'operator',
          value: char === '-' ? 'u-' : 'u+',
        });
      } else {
        rawTokens.push({
          type: 'operator',
          value: char as '+' | '-' | '*' | '/',
        });
      }

      i += 1;
      continue;
    }

    throw new Error(`Invalid character: ${char}`);
  }

  // Support implicit multiplication: 2(3+4), (2+3)(4+5), 50%(2)
  const tokensWithImplicitMul: Token[] = [];
  for (const current of rawTokens) {
    const prev = tokensWithImplicitMul[tokensWithImplicitMul.length - 1];
    if (prev) {
      const prevEndsOperand =
        prev.type === 'number' ||
        prev.type === 'percent' ||
        (prev.type === 'paren' && prev.value === ')');
      const currentStartsOperand =
        (current.type === 'paren' && current.value === '(') ||
        (current.type === 'number' && prev.type !== 'number');

      if (prevEndsOperand && currentStartsOperand) {
        tokensWithImplicitMul.push({ type: 'operator', value: '*' });
      }
    }
    tokensWithImplicitMul.push(current);
  }

  return tokensWithImplicitMul;
}

function toRPN(tokens: Token[]): Token[] {
  const output: Token[] = [];
  const opStack: Token[] = [];

  for (let i = 0; i < tokens.length; i += 1) {
    const token = tokens[i];
    const prev = tokens[i - 1];

    if (token.type === 'number') {
      output.push(token);
      continue;
    }

    if (token.type === 'percent') {
      const validPrev =
        prev &&
        (prev.type === 'number' ||
          prev.type === 'percent' ||
          (prev.type === 'paren' && prev.value === ')'));
      if (!validPrev) {
        throw new Error('Invalid percentage usage');
      }
      output.push(token);
      continue;
    }

    if (token.type === 'operator') {
      const isRightAssoc = token.value === 'u-' || token.value === 'u+';
      while (opStack.length > 0) {
        const top = opStack[opStack.length - 1];
        if (top.type !== 'operator') break;

        const topPrec = PRECEDENCE[top.value];
        const currPrec = PRECEDENCE[token.value];
        const shouldPop = isRightAssoc
          ? topPrec > currPrec
          : topPrec >= currPrec;

        if (shouldPop) {
          output.push(opStack.pop()!);
        } else {
          break;
        }
      }
      opStack.push(token);
      continue;
    }

    if (token.type === 'paren' && token.value === '(') {
      opStack.push(token);
      continue;
    }

    if (token.type === 'paren' && token.value === ')') {
      if (prev && prev.type === 'paren' && prev.value === '(') {
        throw new Error('Empty parentheses');
      }

      let foundOpening = false;
      while (opStack.length > 0) {
        const top = opStack.pop()!;
        if (top.type === 'paren' && top.value === '(') {
          foundOpening = true;
          break;
        }
        output.push(top);
      }

      if (!foundOpening) {
        throw new Error('Mismatched parentheses');
      }
    }
  }

  while (opStack.length > 0) {
    const top = opStack.pop()!;
    if (top.type === 'paren') {
      throw new Error('Mismatched parentheses');
    }
    output.push(top);
  }

  return output;
}

function evaluateRPN(rpn: Token[]): number {
  const stack: number[] = [];

  for (const token of rpn) {
    if (token.type === 'number') {
      stack.push(token.value);
      continue;
    }

    if (token.type === 'percent') {
      const operand = stack.pop();
      if (operand === undefined) {
        throw new Error('Invalid expression');
      }
      stack.push(operand / 100);
      continue;
    }

    if (token.type === 'operator' && (token.value === 'u-' || token.value === 'u+')) {
      const operand = stack.pop();
      if (operand === undefined) {
        throw new Error('Invalid expression');
      }
      stack.push(token.value === 'u-' ? -operand : operand);
      continue;
    }

    if (token.type === 'operator') {
      const right = stack.pop();
      const left = stack.pop();
      if (left === undefined || right === undefined) {
        throw new Error('Invalid expression');
      }

      switch (token.value) {
        case '+':
          stack.push(left + right);
          break;
        case '-':
          stack.push(left - right);
          break;
        case '*':
          stack.push(left * right);
          break;
        case '/':
          if (right === 0) {
            throw new Error('Cannot divide by zero');
          }
          stack.push(left / right);
          break;
      }
    }
  }

  if (stack.length !== 1) {
    throw new Error('Invalid expression');
  }

  const result = stack[0];
  if (!Number.isFinite(result) || Number.isNaN(result)) {
    throw new Error('Math error');
  }

  // Eliminate IEEE-754 floating-point drift (e.g., 0.1 + 0.2 -> 0.3)
  const precisionFixed = Number(result.toPrecision(12));
  return Object.is(precisionFixed, -0) ? 0 : precisionFixed;
}

export function evaluateExpression(expression: string): number {
  const tokens = tokenize(expression);
  const rpn = toRPN(tokens);
  return evaluateRPN(rpn);
}

export function formatResult(value: number): string {
  if (Math.abs(value) >= 1e12 || (value !== 0 && Math.abs(value) < 1e-9)) {
    return value.toExponential(6).replace(/\.?0+e/, 'e');
  }
  return String(value);
}

export function formatExpressionForDisplay(expression: string): string {
  return expression.replace(/\*/g, '×').replace(/\//g, '÷');
}

export function tryPreviewExpression(expression: string): string | null {
  if (!/[+\-*/%()]/.test(expression)) {
    return null;
  }
  try {
    return formatResult(evaluateExpression(expression));
  } catch {
    return null;
  }
}

export function appendToExpression(
  current: string,
  input: string,
  justEvaluated: boolean
): { expression: string; resetEvaluated: boolean } {
  if (justEvaluated) {
    if (BINARY_OPERATORS.has(input) || input === '%') {
      return {
        expression: (current || '0') + input,
        resetEvaluated: true,
      };
    }
    return {
      expression: input === '.' ? '0.' : input,
      resetEvaluated: true,
    };
  }

  if (input === '.') {
    const lastSegment = current.split(/[+\-*/()%]/).pop() ?? '';
    if (lastSegment.includes('.')) {
      return { expression: current, resetEvaluated: false };
    }
    return {
      expression: lastSegment === '' ? `${current}0.` : `${current}.`,
      resetEvaluated: false,
    };
  }

  if (BINARY_OPERATORS.has(input)) {
    if (current === '') {
      return {
        expression: input === '-' ? '-' : '',
        resetEvaluated: false,
      };
    }

    const lastChar = current.slice(-1);
    if (lastChar === '(' && input !== '-') {
      return { expression: current, resetEvaluated: false };
    }

    if (BINARY_OPERATORS.has(lastChar)) {
      if (input === '-' && (lastChar === '*' || lastChar === '/')) {
        return { expression: `${current}-`, resetEvaluated: false };
      }
      const stripped = current.replace(/[+\-*/]+\$/, '');
      if (stripped === '' && input !== '-') {
        return { expression: current, resetEvaluated: false };
      }
      return { expression: `${stripped}${input}`, resetEvaluated: false };
    }
  }

  return { expression: `${current}${input}`, resetEvaluated: false };
}
