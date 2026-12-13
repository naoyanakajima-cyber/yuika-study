// Check the actual inline unit data without starting React or sending reports.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const source = html.match(/const UNITS = (\[[\s\S]*?\n\]);/)[1];
const units = runInNewContext(source, {T: {}});
const allIds = units.flatMap(u => u.quizQuestions.map(q => q.id));
const prompts = new Set();
for (const code of ['540-29', '540-30', '540-31', '540-32', 'summary']) {
  const id = 'shakai-edo-' + code;
  const matches = units.filter(u => u.id === id);
  assert.equal(matches.length, 1, id);
  const [unit] = matches;
  assert.equal(unit.subject, '社会');
  assert.ok(unit.name && unit.textbook);
  const questions = unit.quizQuestions;
  const count = code === 'summary' ? 15 : 30;
  assert.equal(questions.length, count, id);
  assert.equal(questions.filter(q => q.category.startsWith('基本・')).length, count * 0.8);
  for (const q of questions) {
    assert.ok(Number.isInteger(q.id) && allIds.filter(n => n === q.id).length === 1, q.id);
    assert.match(q.category, /^(基本|標準)・\S+$/);
    assert.equal(q.type, 'multi_choice');
    assert.ok(q.question.trim() && q.hint.trim() && q.explanation.trim(), q.id);
    assert.ok(!prompts.has(q.question), q.question);
    prompts.add(q.question);
    assert.equal(q.options.length, 4);
    assert.equal(new Set(q.options.map(o => o.text.trim())).size, 4);
    assert.ok(q.options.every(o => o.text.trim() && typeof o.correct === 'boolean'));
    assert.equal(q.options.filter(o => o.correct).length, 1, q.id);
  }
}
console.log(prompts.size, 'Edo questions validated');
