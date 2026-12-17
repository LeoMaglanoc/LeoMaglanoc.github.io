import assert from 'node:assert/strict';
import test from 'node:test';
import { QUESTIONS, createBelief, update, informationGain, pickQuestion, summarize } from '../../assets/interactive/dating-signals/model.mjs';

test('question bank, prior and likelihood updates are well formed', () => {
  assert.equal(new Set(QUESTIONS.map(q => q.id)).size, 20);
  const prior = createBelief();
  const question = QUESTIONS[0];
  const a = update(prior, question, 0);
  const b = update(prior, question, 1);
  assert.ok(Math.abs(a.reduce((sum, h) => sum + h.mass, 0) - 1) < 1e-10);
  assert.ok(a.every(h => h.mass > 0));
  assert.ok(summarize(a, [{ question, choice: 0 }]).early.mean > 0.5);
  assert.ok(summarize(b, [{ question, choice: 1 }]).early.mean < 0.5);
  assert.equal(update(prior, question, null), prior);
});

test('each step selects an eligible fresh question and can maximize expected information', () => {
  let belief = createBelief();
  const history = [];
  for (let i = 0; i < 7; i++) {
    const next = pickQuestion(belief, history);
    assert.ok(!history.some(h => h.question.id === next.id));
    if (i > 0) assert.ok(informationGain(belief, next) > 0);
    const choice = i % 2;
    history.push({ question: next, choice });
    belief = update(belief, next, choice);
  }
  assert.equal(pickQuestion(belief, history), null);
  const followup = pickQuestion(createBelief(), history.slice(0, 3), 'reciprocity');
  assert.equal(followup.topic, 'reciprocity');
});

test('mixed evidence separates early and established contexts', () => {
  const prior = createBelief();
  const choices = QUESTIONS.filter(q => q.stage !== 0).slice(0, 12).map(question => ({
    question, choice: question.stage < 0 ? 1 : 0,
  }));
  const belief = choices.reduce((p, h) => update(p, h.question, h.choice), prior);
  const result = summarize(belief, choices);
  assert.equal(result.kind, 'later');
  assert.ok(result.established.mean > result.early.mean);
  assert.ok(result.evidence.length >= 2);
});

test('skipping everyone gives no tendency or invented evidence', () => {
  const result = summarize(createBelief(), QUESTIONS.slice(0, 7).map(question => ({ question, choice: null })));
  assert.equal(result.kind, 'unclear');
  assert.deepEqual(result.evidence, []);
  assert.match(result.limit, /skipped/i);
});
