import { test } from 'node:test';
import assert from 'node:assert/strict';
import { evaluateExpression } from './tools.ts';
import { renderText } from './api.ts';

test('calculatrice : priorités, puissances, signes et séparateurs français', () => {
  assert.equal(evaluateExpression('12*(3+4)'), 84);
  assert.equal(evaluateExpression('2^3^2'), 512);
  assert.equal(evaluateExpression('-2 + 3 × 4 ÷ 2'), 4);
  assert.equal(evaluateExpression('1,5*2'), 3);
  assert.throws(() => evaluateExpression('2+'), /invalide/);
  assert.throws(() => evaluateExpression('(1+2'), /Parenthèse/);
  assert.throws(() => evaluateExpression('1/0'), /indéfini/);
});

test('renderText échappe le HTML avant de rendre le gras', () => {
  assert.equal(renderText('<img src=x onerror=alert(1)> **ok**\nfin'), '&lt;img src=x onerror=alert(1)&gt; <strong>ok</strong><br>fin');
});

import { completionRatio, roadStep, smooth, known } from '../training.ts';

test('données d’entraînement : lissage, progression, étape, valeurs inconnues', () => {
  assert.deepEqual(smooth([2, 2, 2]), [2, 2, 2]);
  assert.ok(smooth([10, 0, 0])[2] < 10 && smooth([10, 0, 0])[2] > 0);
  assert.equal(completionRatio('50/7,597 (0.66%)'), 0.0066);
  assert.equal(completionRatio('100%'), 1);
  assert.equal(completionRatio('3/3'), null);
  assert.equal(roadStep('SFT Training'), 1);
  assert.equal(roadStep('Pretraining'), 0);
  assert.equal(roadStep('autre'), null);
  assert.equal(known('N/A'), null);
  assert.equal(known('2,221'), '2,221');
});
