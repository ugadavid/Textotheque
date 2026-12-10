/** Decimal literals and previously formatted results (including scientific notation). */
const numericLiteral = /(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?/iy;

export function calculate(source: string): number {
  const text = source.replace(/,/g, '.').replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-').trim();
  let at = 0;
  function finite(value: number) {
    if (!Number.isFinite(value)) throw Error('Valeur hors limites');
    return value;
  }
  function take(symbol: string) {
    while (at < text.length && /\s/.test(text[at])) at++;
    if (text[at] !== symbol) return false;
    at++;
    return true;
  }
  function primary(): number {
    if (take('√')) {
      const value = primary();
      if (value < 0) throw Error('Racine négative');
      return Math.sqrt(value);
    }
    if (take('(')) {
      const value = sum();
      if (!take(')')) throw Error('Parenthèse manquante');
      return value;
    }
    numericLiteral.lastIndex = at;
    const match = numericLiteral.exec(text);
    if (!match) throw Error('Nombre attendu');
    at += match[0].length;
    return finite(Number(match[0]));
  }
  function unary(): number {
    if (take('-')) return -unary();
    if (take('+')) return unary();
    let value = primary();
    while (take('%')) value /= 100;
    return value;
  }
  function product() {
    let value = unary();
    while (true) {
      if (take('*')) value = finite(value * unary());
      else if (take('/')) {
        const divisor = unary();
        if (divisor === 0) throw Error('Division par zéro');
        value = finite(value / divisor);
      } else return value;
    }
  }
  function sum() {
    let value = product();
    while (true) {
      if (take('+')) value = finite(value + product());
      else if (take('-')) value = finite(value - product());
      else return value;
    }
  }
  const result = sum();
  if (at !== text.length) throw Error('Expression invalide');
  return result;
}

export function formatResult(value: number) {
  const rounded = Number(value.toPrecision(15));
  return String(Number.isFinite(rounded) ? rounded : value).replace('.', ',');
}
