import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeExamReport,
  evaluateJeeAdvAnswer,
  type JeeAdvInorganicQuestion,
} from './jeeAdvQuizEngine';
import { JEE_ADV_INORGANIC_QUESTIONS } from '../data/jeeAdvInorganicQuiz';

test('JEE Advanced Single Correct scoring awards +3, -1, and 0 accurately', () => {
  const q: JeeAdvInorganicQuestion = {
    id: 'test-single',
    domain: 'Periodic Trends',
    subtopic: 'IE',
    type: 'single',
    yearTag: 'Test',
    prompt: 'Test single',
    options: ['A', 'B', 'C', 'D'],
    correctIndices: [2],
    formulaOrRule: 'rule',
    explanation: 'exp',
    jeeTrap: 'trap',
  };

  assert.equal(evaluateJeeAdvAnswer(q, undefined).marks, 0);
  assert.equal(evaluateJeeAdvAnswer(q, { selectedIndices: [] }).marks, 0);
  assert.equal(evaluateJeeAdvAnswer(q, { selectedIndices: [2] }).marks, 3);
  assert.equal(evaluateJeeAdvAnswer(q, { selectedIndices: [2] }).verdict, 'correct');
  assert.equal(evaluateJeeAdvAnswer(q, { selectedIndices: [1] }).marks, -1);
  assert.equal(evaluateJeeAdvAnswer(q, { selectedIndices: [1] }).verdict, 'wrong');
});

test('JEE Advanced Multi-Correct partial marking awards +4 full, +1/+2 partial, -2 wrong, and 0 unattempted', () => {
  const q: JeeAdvInorganicQuestion = {
    id: 'test-multi',
    domain: 'Coordination Compounds',
    subtopic: 'CFT',
    type: 'multiple',
    yearTag: 'Test',
    prompt: 'Test multi',
    options: ['A', 'B', 'C', 'D'],
    correctIndices: [0, 1, 2],
    formulaOrRule: 'rule',
    explanation: 'exp',
    jeeTrap: 'trap',
  };

  // Unattempted
  assert.equal(evaluateJeeAdvAnswer(q, undefined).marks, 0);

  // Full credit (+4)
  const full = evaluateJeeAdvAnswer(q, { selectedIndices: [2, 0, 1] });
  assert.equal(full.marks, 4);
  assert.equal(full.verdict, 'correct');

  // Partial credit (+1 for 1 correct, +2 for 2 correct, zero wrong)
  const partial1 = evaluateJeeAdvAnswer(q, { selectedIndices: [1] });
  assert.equal(partial1.marks, 1);
  assert.equal(partial1.verdict, 'partial');

  const partial2 = evaluateJeeAdvAnswer(q, { selectedIndices: [0, 2] });
  assert.equal(partial2.marks, 2);
  assert.equal(partial2.verdict, 'partial');

  // Any wrong option triggers -2 even when 2 correct options are also selected!
  const wrongWithCorrect = evaluateJeeAdvAnswer(q, { selectedIndices: [0, 1, 3] });
  assert.equal(wrongWithCorrect.marks, -2);
  assert.equal(wrongWithCorrect.verdict, 'wrong');
});

test('JEE Advanced Numerical scoring awards +4 within tolerance and 0 (no negative) otherwise', () => {
  const qDecimal: JeeAdvInorganicQuestion = {
    id: 'test-num',
    domain: 'Periodic Trends',
    subtopic: 'Slater',
    type: 'numerical',
    yearTag: 'Test',
    prompt: 'Zn Z_eff',
    numericalAnswer: 4.35,
    numericalTolerance: 0.02,
    formulaOrRule: 'rule',
    explanation: 'exp',
    jeeTrap: 'trap',
  };

  assert.equal(evaluateJeeAdvAnswer(qDecimal, { numericalInput: '4.35' }).marks, 4);
  assert.equal(evaluateJeeAdvAnswer(qDecimal, { numericalInput: '4.36' }).marks, 4);
  assert.equal(evaluateJeeAdvAnswer(qDecimal, { numericalInput: '4.10' }).marks, 0);
  assert.equal(evaluateJeeAdvAnswer(qDecimal, { numericalInput: '4.10' }).verdict, 'wrong');
  assert.equal(evaluateJeeAdvAnswer(qDecimal, { numericalInput: '' }).verdict, 'unattempted');
});

test('computeExamReport aggregates marks, domain breakdown, and weak subtopics accurately', () => {
  const sample = JEE_ADV_INORGANIC_QUESTIONS.slice(0, 4); // pt-01 (single), pt-02 (multi), pt-03 (multi), pt-04 (num)
  const report = computeExamReport(sample, {
    'pt-01': { selectedIndices: [2] }, // +3
    'pt-02': { selectedIndices: [0, 1] }, // +2 partial (of 0,1,2)
    'pt-03': { selectedIndices: [2] }, // -2 wrong
    'pt-04': { numericalInput: '4.35' }, // +4
  });

  assert.equal(report.totalQuestions, 4);
  assert.equal(report.attempted, 4);
  assert.equal(report.correct, 2);
  assert.equal(report.partial, 1);
  assert.equal(report.wrong, 1);
  assert.equal(report.totalMarks, 3 + 2 - 2 + 4);
  assert.equal(report.maxMarks, 3 + 4 + 4 + 4);
  assert.equal(report.domainBreakdown.length, 1);
  assert.equal(report.domainBreakdown[0].domain, 'Periodic Trends');
  assert.ok(report.weakSubtopics.some((s) => s.includes('Electron Gain Enthalpy')));
});

test('JEE_ADV_INORGANIC_QUESTIONS bank has 12 Periodic Trends + 12 Coordination Compounds with valid integrity', () => {
  assert.equal(JEE_ADV_INORGANIC_QUESTIONS.length, 24);
  const ptCount = JEE_ADV_INORGANIC_QUESTIONS.filter((q) => q.domain === 'Periodic Trends').length;
  const ccCount = JEE_ADV_INORGANIC_QUESTIONS.filter((q) => q.domain === 'Coordination Compounds').length;
  assert.equal(ptCount, 12);
  assert.equal(ccCount, 12);

  for (const q of JEE_ADV_INORGANIC_QUESTIONS) {
    assert.ok(q.prompt.length > 15, `Prompt too short for ${q.id}`);
    assert.ok(q.explanation.length > 20, `Explanation too short for ${q.id}`);
    assert.ok(q.jeeTrap.length > 10, `Trap missing for ${q.id}`);
    if (q.type === 'numerical') {
      assert.equal(typeof q.numericalAnswer, 'number', `Missing numericalAnswer for ${q.id}`);
    } else {
      assert.ok(Array.isArray(q.options) && q.options.length === 4, `Options invalid for ${q.id}`);
      assert.ok(Array.isArray(q.correctIndices) && q.correctIndices.length >= 1, `correctIndices invalid for ${q.id}`);
      for (const idx of q.correctIndices!) {
        assert.ok(idx >= 0 && idx < 4, `Index out of range for ${q.id}`);
      }
    }
  }
});
