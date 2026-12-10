import { calculate, formatResult } from './calculator-engine';

export interface CalculatorState {
  expression: string;
  result: string | null;
  error: string | null;
  history: string[];
}

export const initialCalculator: CalculatorState = { expression: '', result: null, error: null, history: [] };
const lastNumber = /(?:\d+(?:,\d*)?|,\d+)(?:e[+-]?\d+)?$/i;

export function displayExpression(value: string) {
  return value.replace(/[+×÷−]/g, (operator, offset) =>
    offset > 0 && value[offset - 1] !== 'e' ? ' ' + operator + ' ' : operator);
}

function clearEntry(expression: string): string {
  const value = expression.replace(/%+$/, '');
  let start = value.match(lastNumber)?.index;
  if (value.endsWith(')')) {
    let depth = 1;
    for (let i = value.length - 2; i >= 0; i--) {
      if (value[i] === ')') depth++;
      if (value[i] === '(' && --depth === 0) {
        start = value[i - 1] === '√' ? i - 1 : i;
        break;
      }
    }
  }
  if (start === undefined) return expression;
  return value.slice(0, start).replace(/(^|[+×÷−(])[−-]$/, '$1');
}

export function calculatorInput(state: CalculatorState, key: string): CalculatorState {
  if (key === 'C') return initialCalculator;
  let expression = state.expression;
  if (key === '=') {
    if (state.result !== null || !expression) return state;
    try {
      const result = formatResult(calculate(expression));
      const line = displayExpression(expression) + ' = ' + result;
      return { expression, result, error: null, history: [...state.history.slice(-49), line] };
    } catch (error) {
      return { ...state, error: error instanceof RangeError ? 'Expression trop longue' :
        error instanceof Error ? error.message : 'Expression invalide' };
    }
  }
  if (state.result !== null) {
    expression = ['+', '−', '×', '÷', '%', '⌫'].includes(key) ? state.result : '';
  }
  if (key === '⌫') expression = expression.slice(0, -1);
  else if (key === 'CE') expression = clearEntry(expression);
  else if (key === ',') {
    const current = expression.match(lastNumber)?.[0];
    if (current?.includes(',')) return state;
    expression += current ? ',' : '0,';
  } else if (key === '√') expression += '√(';
  else expression += key;
  return { ...state, expression, result: null, error: null };
}

export function currentEntry(expression: string) {
  if (/[)%]$/.test(expression)) {
    try { return formatResult(calculate(expression)); }
    catch { /* An outer parenthesis may still be open. */ }
  }
  const entry = expression.match(lastNumber);
  if (!entry || entry.index === undefined) return '0';
  const prefix = expression.slice(0, entry.index);
  return /(?:^|[+×÷−(])−$/.test(prefix) ? '−' + entry[0] : entry[0];
}
