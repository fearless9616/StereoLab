import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  ALL_CONCEPT_TAGS,
  computeChapterExamReport,
  evaluateChapterAnswer,
  filterAndSortQuestions,
  type JeeChapterQuestion,
  type JeeQuizChapterMeta,
} from './jeeQuizEngine';
import { JEE_INORGANIC_BANK, JEE_INORGANIC_QUIZ_CHAPTERS } from '../data/jeeInorganicBank';
import { JEE_ORGANIC_BANK, JEE_ORGANIC_QUIZ_CHAPTERS } from '../data/jeeOrganicBank';

function verifyBankIntegrity(
  label: string,
  chapters: JeeQuizChapterMeta[],
  questions: JeeChapterQuestion[],
  expectedSubject: 'organic' | 'inorganic',
) {
  assert.ok(chapters.length >= 11, `${label}: expected at least 11 chapters`);
  const chapterMap = new Map(chapters.map((c) => [c.id, c]));
  assert.equal(chapterMap.size, chapters.length, `${label}: duplicate chapter IDs`);

  // Ensure strictly ascending order
  for (let i = 1; i < chapters.length; i++) {
    assert.ok(
      chapters[i].order > chapters[i - 1].order,
      `${label}: chapter order not ascending at ${chapters[i].id}`,
    );
  }

  const seenIds = new Set<string>();
  const validTagSet = new Set<string>(ALL_CONCEPT_TAGS);
  const perChapterCount = new Map<string, number>();

  for (const q of questions) {
    assert.ok(!seenIds.has(q.id), `${label}: duplicate question id ${q.id}`);
    seenIds.add(q.id);

    assert.equal(q.subject, expectedSubject, `${label}: wrong subject on ${q.id}`);
    const ch = chapterMap.get(q.chapterId);
    assert.ok(ch, `${label}: unknown chapterId ${q.chapterId} on ${q.id}`);
    assert.equal(q.chapterTitle, ch.title, `${label}: chapterTitle mismatch on ${q.id}`);

    assert.ok(q.level === 'JEE Mains' || q.level === 'JEE Adv', `${label}: invalid level on ${q.id}`);
    assert.ok(q.tags.length >= 1, `${label}: missing tags on ${q.id}`);
    for (const t of q.tags) {
      assert.ok(validTagSet.has(t), `${label}: invalid tag "${t}" on ${q.id}`);
    }

    assert.ok(q.prompt.trim().length > 20, `${label}: prompt too short on ${q.id}`);
    assert.ok(q.sourceRef.trim().length > 3, `${label}: missing sourceRef on ${q.id}`);
    assert.ok(q.formulaOrRule.trim().length > 10, `${label}: missing formulaOrRule on ${q.id}`);
    assert.ok(q.explanation.trim().length > 20, `${label}: missing explanation on ${q.id}`);
    assert.ok(q.conceptGapCleared.trim().length > 20, `${label}: missing conceptGapCleared on ${q.id}`);
    assert.ok(q.learnSomethingNew.trim().length > 20, `${label}: missing learnSomethingNew on ${q.id}`);
    assert.ok(q.jeeTrap.trim().length > 15, `${label}: missing jeeTrap on ${q.id}`);

    if (q.type === 'single') {
      assert.ok(Array.isArray(q.options) && q.options.length === 4, `${label}: single Q must have 4 options (${q.id})`);
      assert.ok(
        Array.isArray(q.correctIndices) &&
          q.correctIndices.length === 1 &&
          q.correctIndices[0] >= 0 &&
          q.correctIndices[0] < q.options.length,
        `${label}: invalid correctIndices on single Q ${q.id}`,
      );
    } else if (q.type === 'multiple') {
      assert.ok(Array.isArray(q.options) && q.options.length === 4, `${label}: multi Q must have 4 options (${q.id})`);
      assert.ok(
        Array.isArray(q.correctIndices) && q.correctIndices.length >= 1,
        `${label}: multi Q must have >= 1 correct index (${q.id})`,
      );
      for (const idx of q.correctIndices) {
        assert.ok(idx >= 0 && idx < q.options.length, `${label}: out-of-bounds correct index on ${q.id}`);
      }
    } else {
      assert.equal(typeof q.numericalAnswer, 'number', `${label}: missing numericalAnswer on ${q.id}`);
      assert.ok(Number.isFinite(q.numericalAnswer), `${label}: non-finite numericalAnswer on ${q.id}`);
    }

    perChapterCount.set(q.chapterId, (perChapterCount.get(q.chapterId) ?? 0) + 1);
  }

  // Every chapter must have at least 3 questions
  for (const ch of chapters) {
    const count = perChapterCount.get(ch.id) ?? 0;
    assert.ok(count >= 3, `${label}: chapter "${ch.id}" only has ${count} questions (expected >= 3)`);
  }
}

describe('JEE Chapterwise Quiz Engine & PDF Banks', () => {
  it('validates schema, chapter coverage, and 5-layer concept pellets for all Inorganic & Organic questions', () => {
    verifyBankIntegrity('Inorganic Bank', JEE_INORGANIC_QUIZ_CHAPTERS, JEE_INORGANIC_BANK, 'inorganic');
    verifyBankIntegrity('Organic Bank', JEE_ORGANIC_QUIZ_CHAPTERS, JEE_ORGANIC_BANK, 'organic');

    // Verify zero ID collisions across both subjects
    const allIds = new Set([...JEE_INORGANIC_BANK, ...JEE_ORGANIC_BANK].map((q) => q.id));
    assert.equal(allIds.size, JEE_INORGANIC_BANK.length + JEE_ORGANIC_BANK.length);
  });

  it('scores Single (+3/-1), Multi (+4/+1 partial/-2), and Numerical (+4/0) accurately', () => {
    const singleQ = JEE_ORGANIC_BANK.find((q) => q.type === 'single')!;
    const multiQ = JEE_ORGANIC_BANK.find((q) => q.type === 'multiple' && (q.correctIndices?.length ?? 0) >= 2)!;
    const numQ = JEE_ORGANIC_BANK.find((q) => q.type === 'numerical')!;

    // Single correct, wrong, unattempted
    assert.equal(
      evaluateChapterAnswer(singleQ, { selectedIndices: [singleQ.correctIndices![0]] }).marks,
      3,
    );
    const wrongIdx = [0, 1, 2, 3].find((i) => i !== singleQ.correctIndices![0])!;
    assert.equal(evaluateChapterAnswer(singleQ, { selectedIndices: [wrongIdx] }).marks, -1);
    assert.equal(evaluateChapterAnswer(singleQ, undefined).marks, 0);

    // Multi full, partial, wrong
    assert.equal(
      evaluateChapterAnswer(multiQ, { selectedIndices: multiQ.correctIndices }).marks,
      4,
    );
    const partialRes = evaluateChapterAnswer(multiQ, { selectedIndices: [multiQ.correctIndices![0]] });
    assert.equal(partialRes.verdict, 'partial');
    assert.equal(partialRes.marks, 1);

    const wrongMultiIdx = [0, 1, 2, 3].find((i) => !multiQ.correctIndices!.includes(i))!;
    const wrongMultiRes = evaluateChapterAnswer(multiQ, {
      selectedIndices: [multiQ.correctIndices![0], wrongMultiIdx],
    });
    assert.equal(wrongMultiRes.verdict, 'wrong');
    assert.equal(wrongMultiRes.marks, -2);

    // Numerical exact & wrong
    assert.equal(
      evaluateChapterAnswer(numQ, { numericalInput: String(numQ.numericalAnswer) }).marks,
      4,
    );
    assert.equal(evaluateChapterAnswer(numQ, { numericalInput: '9999' }).marks, 0);
  });

  it('filters by Chapterwise mode, Selected Chapters mode, Level, Tag, and sorts deterministically', () => {
    // Chapterwise single chapter
    const gocOnly = filterAndSortQuestions(JEE_ORGANIC_BANK, JEE_ORGANIC_QUIZ_CHAPTERS, {
      selectionMode: 'chapterwise',
      activeChapterId: 'org-goc',
      selectedChapterIds: [],
      levelFilter: 'All',
      tagFilter: 'All',
      formatFilter: 'all',
      bookmarkedIds: [],
    });
    assert.ok(gocOnly.length >= 4);
    assert.ok(gocOnly.every((q) => q.chapterId === 'org-goc'));
    // Within chapter, JEE Mains must appear before JEE Adv
    const firstAdvIdx = gocOnly.findIndex((q) => q.level === 'JEE Adv');
    const lastMainsIdx = gocOnly.map((q) => q.level).lastIndexOf('JEE Mains');
    if (firstAdvIdx !== -1 && lastMainsIdx !== -1) {
      assert.ok(lastMainsIdx < firstAdvIdx, 'JEE Mains should sort before JEE Adv within a chapter');
    }

    // Selected Chapters mode across 2 specific Inorganic chapters + Exception tag
    const selectedTwo = filterAndSortQuestions(JEE_INORGANIC_BANK, JEE_INORGANIC_QUIZ_CHAPTERS, {
      selectionMode: 'selected',
      activeChapterId: 'all',
      selectedChapterIds: ['inorg-coordination', 'inorg-periodicity'],
      levelFilter: 'All',
      tagFilter: 'Exception',
      formatFilter: 'all',
      bookmarkedIds: [],
    });
    assert.ok(selectedTwo.length >= 2);
    assert.ok(
      selectedTwo.every(
        (q) =>
          (q.chapterId === 'inorg-periodicity' || q.chapterId === 'inorg-coordination') &&
          q.tags.includes('Exception'),
      ),
    );
    // Periodicity (order 1) must appear before Coordination (order 7)
    const firstCoordIdx = selectedTwo.findIndex((q) => q.chapterId === 'inorg-coordination');
    const lastPeriodIdx = selectedTwo.map((q) => q.chapterId).lastIndexOf('inorg-periodicity');
    if (firstCoordIdx !== -1 && lastPeriodIdx !== -1) {
      assert.ok(lastPeriodIdx < firstCoordIdx, 'Chapters must be sorted by chapter order');
    }
  });

  it('computes chapterwise diagnostic report and identifies weak subtopics', () => {
    const subset = filterAndSortQuestions(JEE_INORGANIC_BANK, JEE_INORGANIC_QUIZ_CHAPTERS, {
      selectionMode: 'selected',
      activeChapterId: 'all',
      selectedChapterIds: ['inorg-periodicity', 'inorg-bonding'],
      levelFilter: 'All',
      tagFilter: 'All',
      formatFilter: 'all',
      bookmarkedIds: [],
    });
    const q0 = subset[0];
    const q1 = subset[subset.length - 1];
    const ans: Record<string, { selectedIndices?: number[]; numericalInput?: string }> = {};
    // Answer q0 correctly
    if (q0.type === 'numerical') ans[q0.id] = { numericalInput: String(q0.numericalAnswer) };
    else ans[q0.id] = { selectedIndices: q0.correctIndices };
    // Answer q1 incorrectly
    if (q1.type === 'numerical') ans[q1.id] = { numericalInput: '-999' };
    else {
      const bad = [0, 1, 2, 3].find((i) => !q1.correctIndices!.includes(i))!;
      ans[q1.id] = { selectedIndices: [bad] };
    }

    const report = computeChapterExamReport(subset, JEE_INORGANIC_QUIZ_CHAPTERS, ans);
    assert.equal(report.attempted, 2);
    assert.equal(report.correct, 1);
    assert.equal(report.wrong, 1);
    assert.equal(report.chapterBreakdown.length, 2);
    assert.equal(report.chapterBreakdown[0].chapterId, 'inorg-periodicity');
    assert.equal(report.chapterBreakdown[1].chapterId, 'inorg-bonding');
    assert.ok(report.weakSubtopics.some((s) => s.includes(q1.subtopic)));
  });
});
