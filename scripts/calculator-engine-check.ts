import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { calculate, formatResult } from '../src/services/calculator-engine';
import { calculatorInput, initialCalculator } from '../src/services/calculator-state';

for (const [source, expected] of [
  ['2+3', '5'], ['3−8', '-5'], ['5×4', '20'], ['6/4', '1,5'],
  ['2+3*4','14'], ['(2+3)*4','20'], ['-(8-3)*-2','10'], ['−2×(-3+1)','4'],
  ['0,1+0.2','0,3'], ['50%','0,5'], ['200×10%','20'], ['√(9)%','0,03'],
  ['√(9+7)/2','2'], ['1e-8 * 10','1e-7'],
]) assert.equal(formatResult(calculate(source)), expected, source);

for (const source of ['', '3/0', '√(-1)', '3+', '2×÷3', '(2+3', '2+3)', '1,2.4', '1e999', '1e300*1e300', 'Math.random()']) {
  assert.throws(() => calculate(source), error => error instanceof Error && !/NaN|Infinity|undefined/.test(error.message), source);
}
assert.doesNotMatch(readFileSync(new URL('../src/services/calculator-engine.ts', import.meta.url), 'utf8'), /\b(?:eval|Function)\s*\(/);
let state = initialCalculator;
function enter(...keys: string[]) { for (const key of keys) state = calculatorInput(state, key); }
enter('1', ',', ',', '2', '×', '3', 'CE', '5', '=');
assert.equal(state.result, '6');
enter('÷', '0', '=');
assert.equal(state.error, 'Division par zéro');
enter('⌫', '2', '=');
assert.equal(state.result, '3');
for (let i=0; i<55; i++) enter('+','1','=');
assert.equal(state.history.length, 50);
assert.equal(state.result,'58');
enter('C','2','+','√','−','9',')','=');
assert.equal(state.error, 'Racine négative');
enter('CE','3','=');
assert.equal(state.result, '5');
enter('C');
assert.deepEqual(state,initialCalculator);
console.log('Calculatrice : opérations, erreurs, enchaînement, correction et historique borné OK.');
