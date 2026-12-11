/**
 * Unified JEE Main & Advanced Chapterwise Quiz Engine
 * Supports both Organic & Inorganic Chemistry banks extracted from
 * Arjuna (Class XI) & Lakshya (Class XII) Topper's Question Booklets.
 *
 * Authentic JEE Marking Schemes:
 *  - Single Correct: +3 / -1 / 0  (JEE Adv pattern)
 *  - One or More Than One Correct: +4 full / +1 per correct subset (0 wrong) / -2 any wrong / 0 unattempted
 *  - Numerical / Integer Value: +4 / 0 (no negative marking)
 */

export type QuizSubject = 'organic' | 'inorganic';

export type JeeQuestionType = 'single' | 'multiple' | 'numerical';

export type JeeLevelTag = 'JEE Mains' | 'JEE Adv';

export type JeeConceptTag =
  | 'Trick'
  | 'Exception'
  | 'Concept Gap'
  | 'Multi-Concept'
  | 'NCERT Trap'
  | 'Mechanism'
  | 'Calculation';

export type ClassLevel = 'Class 11' | 'Class 12';

export interface JeeQuizChapterMeta {
  id: string;
  order: number;
  subject: QuizSubject;
  classLevel: ClassLevel;
  title: string;
  shortTitle: string;
  sourceBook: 'Arjuna Class XI' | 'Lakshya Class XII' | 'Arjuna XI + Lakshya XII';
}

export interface JeeChapterQuestion {
  id: string;
  subject: QuizSubject;
  chapterId: string;
  chapterTitle: string;
  classLevel: ClassLevel;
  subtopic: string;
  type: JeeQuestionType;
  level: JeeLevelTag;
  tags: JeeConceptTag[];
  sourceRef: string; // e.g. 'Arjuna XI · Ch 4' or 'Lakshya XII · Ch 11'
  prompt: string;
  options?: string[];
  correctIndices?: number[];
  numericalAnswer?: number;
  numericalTolerance?: number;
  numericalUnit?: string;
  formulaOrRule: string;
  explanation: string;
  conceptGapCleared: string;
  learnSomethingNew: string;
  jeeTrap: string;
}

export interface UserChapterAnswer {
  selectedIndices?: number[];
  numericalInput?: string;
}

export type ChapterAnswerVerdict = 'unattempted' | 'correct' | 'partial' | 'wrong';

export interface EvaluatedChapterAnswer {
  questionId: string;
  verdict: ChapterAnswerVerdict;
  marks: number;
  maxMarks: number;
  feedbackSummary: string;
}

export interface ChapterDiagnosticRow {
  chapterId: string;
  chapterTitle: string;
  classLevel: ClassLevel;
  totalQuestions: number;
  attempted: number;
  correct: number;
  partial: number;
  wrong: number;
  marks: number;
  maxMarks: number;
  accuracyPct: number;
}

export interface TagDiagnosticRow {
  tag: string;
  total: number;
  correctOrPartial: number;
  wrong: number;
}

export interface ChapterExamReport {
  totalQuestions: number;
  attempted: number;
  unattempted: number;
  correct: number;
  partial: number;
  wrong: number;
  totalMarks: number;
  maxMarks: number;
  percentage: number;
  accuracyPct: number;
  chapterBreakdown: ChapterDiagnosticRow[];
  weakSubtopics: string[];
  tagBreakdown: TagDiagnosticRow[];
  perQuestion: Record<string, EvaluatedChapterAnswer>;
}

export interface QuizFilterCriteria {
  selectionMode: 'chapterwise' | 'selected';
  activeChapterId: string | 'all';
  selectedChapterIds: string[];
  levelFilter: 'All' | JeeLevelTag;
  tagFilter: 'All' | JeeConceptTag;
  formatFilter: 'all' | JeeQuestionType | 'bookmarked';
  bookmarkedIds: string[];
  mistakesOnlyIds?: string[] | null;
}

export const ALL_CONCEPT_TAGS: JeeConceptTag[] = [
  'Trick',
  'Exception',
  'Concept Gap',
  'Multi-Concept',
  'NCERT Trap',
  'Mechanism',
  'Calculation',
];

export function getQuestionMaxMarks(type: JeeQuestionType): number {
  return type === 'single' ? 3 : 4;
}

export function getQuestionMarkingLabel(type: JeeQuestionType): string {
  if (type === 'single') return 'Single Correct (+3 / −1)';
  if (type === 'multiple') return 'One or More Correct (+4 / +1 partial / −2)';
  return 'Numerical / Integer (+4 / 0)';
}

export function isChapterAnswerAttempted(
  question: JeeChapterQuestion,
  answer?: UserChapterAnswer,
): boolean {
  if (!answer) return false;
  if (question.type === 'numerical') {
    return typeof answer.numericalInput === 'string' && answer.numericalInput.trim().length > 0;
  }
  return Array.isArray(answer.selectedIndices) && answer.selectedIndices.length > 0;
}

export function evaluateChapterAnswer(
  question: JeeChapterQuestion,
  answer?: UserChapterAnswer,
): EvaluatedChapterAnswer {
  const maxMarks = getQuestionMaxMarks(question.type);

  if (!isChapterAnswerAttempted(question, answer)) {
    return {
      questionId: question.id,
      verdict: 'unattempted',
      marks: 0,
      maxMarks,
      feedbackSummary: 'Unattempted (0 marks)',
    };
  }

  if (question.type === 'single') {
    const chosen = answer!.selectedIndices![0];
    const correct = question.correctIndices?.[0];
    if (chosen === correct) {
      return {
        questionId: question.id,
        verdict: 'correct',
        marks: 3,
        maxMarks: 3,
        feedbackSummary: 'Correct (+3 marks)',
      };
    }
    return {
      questionId: question.id,
      verdict: 'wrong',
      marks: -1,
      maxMarks: 3,
      feedbackSummary: 'Incorrect (−1 negative mark)',
    };
  }

  if (question.type === 'multiple') {
    const correctSet = new Set(question.correctIndices ?? []);
    const chosenUnique = Array.from(new Set(answer!.selectedIndices ?? []));
    const hasWrong = chosenUnique.some((idx) => !correctSet.has(idx));

    if (hasWrong) {
      return {
        questionId: question.id,
        verdict: 'wrong',
        marks: -2,
        maxMarks: 4,
        feedbackSummary: 'Wrong option selected (−2 marks under JEE Adv marking)',
      };
    }

    if (chosenUnique.length === correctSet.size) {
      return {
        questionId: question.id,
        verdict: 'correct',
        marks: 4,
        maxMarks: 4,
        feedbackSummary: 'All correct options selected (+4 marks)',
      };
    }

    const partialMarks = chosenUnique.length;
    return {
      questionId: question.id,
      verdict: 'partial',
      marks: partialMarks,
      maxMarks: 4,
      feedbackSummary: `Partial credit: ${chosenUnique.length}/${correctSet.size} correct (+${partialMarks} mark${partialMarks > 1 ? 's' : ''})`,
    };
  }

  // Numerical / Integer (+4 / 0)
  const raw = (answer!.numericalInput ?? '').trim();
  const parsed = Number(raw);
  const expected = question.numericalAnswer ?? 0;
  const tol = question.numericalTolerance ?? 0.02;

  if (!Number.isFinite(parsed)) {
    return {
      questionId: question.id,
      verdict: 'wrong',
      marks: 0,
      maxMarks: 4,
      feedbackSummary: 'Invalid number entered (0 marks)',
    };
  }

  if (Math.abs(parsed - expected) <= tol + 1e-9) {
    return {
      questionId: question.id,
      verdict: 'correct',
      marks: 4,
      maxMarks: 4,
      feedbackSummary: 'Exact numerical match (+4 marks)',
    };
  }

  return {
    questionId: question.id,
    verdict: 'wrong',
    marks: 0,
    maxMarks: 4,
    feedbackSummary: 'Incorrect (0 marks · no negative marking for Numerical)',
  };
}

/**
 * Filter & deterministically sort questions:
 *  1. Chapter order (Class 11 Ch 1 -> Class 12 final chapter)
 *  2. Within chapter: JEE Mains before JEE Adv, then single -> multiple -> numerical
 */
export function filterAndSortQuestions(
  questions: JeeChapterQuestion[],
  chapters: JeeQuizChapterMeta[],
  criteria: QuizFilterCriteria,
): JeeChapterQuestion[] {
  const chapterOrder = new Map<string, number>();
  chapters.forEach((c) => chapterOrder.set(c.id, c.order));

  const selectedSet = new Set(criteria.selectedChapterIds);
  const bookmarkSet = new Set(criteria.bookmarkedIds);
  const mistakesSet = criteria.mistakesOnlyIds ? new Set(criteria.mistakesOnlyIds) : null;

  const filtered = questions.filter((q) => {
    if (mistakesSet) {
      return mistakesSet.has(q.id);
    }

    if (criteria.selectionMode === 'chapterwise') {
      if (criteria.activeChapterId !== 'all' && q.chapterId !== criteria.activeChapterId) {
        return false;
      }
    } else {
      if (selectedSet.size === 0 || !selectedSet.has(q.chapterId)) {
        return false;
      }
    }

    if (criteria.levelFilter !== 'All' && q.level !== criteria.levelFilter) {
      return false;
    }

    if (criteria.tagFilter !== 'All' && !q.tags.includes(criteria.tagFilter)) {
      return false;
    }

    if (criteria.formatFilter === 'bookmarked') {
      if (!bookmarkSet.has(q.id)) return false;
    } else if (criteria.formatFilter !== 'all' && q.type !== criteria.formatFilter) {
      return false;
    }

    return true;
  });

  const levelRank = (lvl: JeeLevelTag) => (lvl === 'JEE Mains' ? 0 : 1);
  const typeRank = (t: JeeQuestionType) => (t === 'single' ? 0 : t === 'multiple' ? 1 : 2);

  return filtered.slice().sort((a, b) => {
    const chDiff = (chapterOrder.get(a.chapterId) ?? 999) - (chapterOrder.get(b.chapterId) ?? 999);
    if (chDiff !== 0) return chDiff;
    const lvlDiff = levelRank(a.level) - levelRank(b.level);
    if (lvlDiff !== 0) return lvlDiff;
    const typeDiff = typeRank(a.type) - typeRank(b.type);
    if (typeDiff !== 0) return typeDiff;
    return a.id.localeCompare(b.id);
  });
}

export function computeChapterExamReport(
  questions: JeeChapterQuestion[],
  chapters: JeeQuizChapterMeta[],
  answers: Record<string, UserChapterAnswer>,
): ChapterExamReport {
  const chapterOrder = new Map<string, number>();
  chapters.forEach((c) => chapterOrder.set(c.id, c.order));

  const perQuestion: Record<string, EvaluatedChapterAnswer> = {};
  const chapterMap = new Map<string, ChapterDiagnosticRow>();
  const subtopicMap = new Map<
    string,
    { label: string; wrong: number; marks: number; maxMarks: number; fullOrPartial: number }
  >();
  const tagMap = new Map<string, TagDiagnosticRow>();

  let attempted = 0;
  let correct = 0;
  let partial = 0;
  let wrong = 0;
  let totalMarks = 0;
  let maxMarks = 0;

  for (const q of questions) {
    const res = evaluateChapterAnswer(q, answers[q.id]);
    perQuestion[q.id] = res;
    totalMarks += res.marks;
    maxMarks += res.maxMarks;

    if (!chapterMap.has(q.chapterId)) {
      chapterMap.set(q.chapterId, {
        chapterId: q.chapterId,
        chapterTitle: q.chapterTitle,
        classLevel: q.classLevel,
        totalQuestions: 0,
        attempted: 0,
        correct: 0,
        partial: 0,
        wrong: 0,
        marks: 0,
        maxMarks: 0,
        accuracyPct: 0,
      });
    }
    const chStat = chapterMap.get(q.chapterId)!;
    chStat.totalQuestions += 1;
    chStat.marks += res.marks;
    chStat.maxMarks += res.maxMarks;

    const sKey = `${q.chapterId}::${q.subtopic}`;
    if (!subtopicMap.has(sKey)) {
      subtopicMap.set(sKey, {
        label: `${q.subtopic} (${q.chapterTitle})`,
        wrong: 0,
        marks: 0,
        maxMarks: 0,
        fullOrPartial: 0,
      });
    }
    const sStat = subtopicMap.get(sKey)!;
    sStat.marks += res.marks;
    sStat.maxMarks += res.maxMarks;

    const tagKeys = [q.level, ...q.tags];
    for (const tk of tagKeys) {
      if (!tagMap.has(tk)) {
        tagMap.set(tk, { tag: tk, total: 0, correctOrPartial: 0, wrong: 0 });
      }
      tagMap.get(tk)!.total += 1;
    }

    if (res.verdict !== 'unattempted') {
      attempted += 1;
      chStat.attempted += 1;
      if (res.verdict === 'correct') {
        correct += 1;
        chStat.correct += 1;
        sStat.fullOrPartial += 1;
        for (const tk of tagKeys) tagMap.get(tk)!.correctOrPartial += 1;
      } else if (res.verdict === 'partial') {
        partial += 1;
        chStat.partial += 1;
        sStat.fullOrPartial += 1;
        for (const tk of tagKeys) tagMap.get(tk)!.correctOrPartial += 1;
      } else {
        wrong += 1;
        chStat.wrong += 1;
        sStat.wrong += 1;
        for (const tk of tagKeys) tagMap.get(tk)!.wrong += 1;
      }
    }
  }

  const chapterBreakdown = Array.from(chapterMap.values())
    .sort((a, b) => (chapterOrder.get(a.chapterId) ?? 999) - (chapterOrder.get(b.chapterId) ?? 999))
    .map((c) => ({
      ...c,
      accuracyPct:
        c.attempted > 0 ? Math.round(((c.correct + c.partial) / c.attempted) * 100) : 0,
    }));

  const weakSubtopics = Array.from(subtopicMap.values())
    .filter((s) => s.wrong > 0 || (s.maxMarks > 0 && s.marks / s.maxMarks < 0.5 && s.fullOrPartial === 0))
    .sort((a, b) => b.wrong - a.wrong || a.marks - b.marks)
    .slice(0, 5)
    .map((s) => s.label);

  const tagBreakdown = Array.from(tagMap.values()).sort((a, b) => b.total - a.total);

  const percentage =
    maxMarks > 0 ? Math.max(0, Math.round((totalMarks / maxMarks) * 100)) : 0;
  const accuracyPct =
    attempted > 0 ? Math.round(((correct + partial) / attempted) * 100) : 0;

  return {
    totalQuestions: questions.length,
    attempted,
    unattempted: questions.length - attempted,
    correct,
    partial,
    wrong,
    totalMarks,
    maxMarks,
    percentage,
    accuracyPct,
    chapterBreakdown,
    weakSubtopics,
    tagBreakdown,
    perQuestion,
  };
}
