/**
 * Deterministic IIT-JEE Advanced Scoring & Diagnostic Analytics Engine
 * Supports authentic JEE Advanced paper formats:
 *  - Single Correct (+3 / -1 / 0)
 *  - One or More Than One Correct (+4 full / +1 per correct subset / -2 any wrong / 0 unattempted)
 *  - Numerical Value / Integer Type (+4 / 0)
 */

export type JeeAdvQuestionType = 'single' | 'multiple' | 'numerical';

export type JeeAdvTopicDomain = 'Periodic Trends' | 'Coordination Compounds';

export interface JeeAdvInorganicQuestion {
  id: string;
  domain: JeeAdvTopicDomain;
  subtopic: string;
  type: JeeAdvQuestionType;
  yearTag: string; // e.g., 'JEE Adv Pattern · High Yield'
  prompt: string;
  options?: string[]; // Required for 'single' and 'multiple'
  correctIndices?: number[]; // 1 index for 'single', 1..4 indices for 'multiple'
  numericalAnswer?: number; // Required for 'numerical'
  numericalTolerance?: number; // Default 0.02 for decimals, 0 for integers
  numericalUnit?: string; // e.g., 'BM', 'stereoisomers', 'Δ₀'
  formulaOrRule: string;
  explanation: string;
  jeeTrap: string;
}

export interface UserQuizAnswer {
  selectedIndices?: number[];
  numericalInput?: string;
}

export type AnswerVerdict = 'unattempted' | 'correct' | 'partial' | 'wrong';

export interface EvaluatedAnswer {
  questionId: string;
  verdict: AnswerVerdict;
  marks: number;
  maxMarks: number;
  feedbackSummary: string;
}

export interface DomainDiagnostics {
  domain: JeeAdvTopicDomain;
  totalQuestions: number;
  attempted: number;
  correct: number;
  partial: number;
  wrong: number;
  marks: number;
  maxMarks: number;
  accuracyPct: number;
}

export interface SubtopicDiagnostic {
  subtopic: string;
  domain: JeeAdvTopicDomain;
  total: number;
  fullOrPartial: number;
  wrong: number;
  marks: number;
  maxMarks: number;
}

export interface JeeAdvExamReport {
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
  domainBreakdown: DomainDiagnostics[];
  subtopicBreakdown: SubtopicDiagnostic[];
  weakSubtopics: string[];
  perQuestion: Record<string, EvaluatedAnswer>;
}

export function getMaxMarks(type: JeeAdvQuestionType): number {
  return type === 'single' ? 3 : 4;
}

export function getMarkingSchemeLabel(type: JeeAdvQuestionType): string {
  if (type === 'single') return 'Single Correct (+3 / −1)';
  if (type === 'multiple') return 'One or More Correct (+4 / +1 partial / −2)';
  return 'Numerical Value (+4 / 0)';
}

export function isAnswerAttempted(
  question: JeeAdvInorganicQuestion,
  answer?: UserQuizAnswer,
): boolean {
  if (!answer) return false;
  if (question.type === 'numerical') {
    return typeof answer.numericalInput === 'string' && answer.numericalInput.trim().length > 0;
  }
  return Array.isArray(answer.selectedIndices) && answer.selectedIndices.length > 0;
}

export function evaluateJeeAdvAnswer(
  question: JeeAdvInorganicQuestion,
  answer?: UserQuizAnswer,
): EvaluatedAnswer {
  const maxMarks = getMaxMarks(question.type);

  if (!isAnswerAttempted(question, answer)) {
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
        feedbackSummary: 'Wrong option selected (−2 marks under JEE Adv partial marking)',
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

    // Authentic JEE Advanced partial marking: +1 for each correct option chosen (with 0 wrong)
    const partialMarks = chosenUnique.length;
    return {
      questionId: question.id,
      verdict: 'partial',
      marks: partialMarks,
      maxMarks: 4,
      feedbackSummary: `Partial credit: ${chosenUnique.length}/${correctSet.size} correct options (+${partialMarks} mark${partialMarks > 1 ? 's' : ''})`,
    };
  }

  // Numerical value (+4 / 0, no negative marking)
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
    feedbackSummary: `Incorrect (0 marks · no negative marking for Numerical type)`,
  };
}

export function computeExamReport(
  questions: JeeAdvInorganicQuestion[],
  answers: Record<string, UserQuizAnswer>,
): JeeAdvExamReport {
  const perQuestion: Record<string, EvaluatedAnswer> = {};
  let attempted = 0;
  let correct = 0;
  let partial = 0;
  let wrong = 0;
  let totalMarks = 0;
  let maxMarks = 0;

  const domainMap = new Map<JeeAdvTopicDomain, DomainDiagnostics>();
  const subtopicMap = new Map<string, SubtopicDiagnostic>();

  const domains: JeeAdvTopicDomain[] = ['Periodic Trends', 'Coordination Compounds'];
  for (const d of domains) {
    domainMap.set(d, {
      domain: d,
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

  for (const q of questions) {
    const res = evaluateJeeAdvAnswer(q, answers[q.id]);
    perQuestion[q.id] = res;
    totalMarks += res.marks;
    maxMarks += res.maxMarks;

    const dStat = domainMap.get(q.domain)!;
    dStat.totalQuestions += 1;
    dStat.marks += res.marks;
    dStat.maxMarks += res.maxMarks;

    const sKey = `${q.domain}::${q.subtopic}`;
    if (!subtopicMap.has(sKey)) {
      subtopicMap.set(sKey, {
        subtopic: q.subtopic,
        domain: q.domain,
        total: 0,
        fullOrPartial: 0,
        wrong: 0,
        marks: 0,
        maxMarks: 0,
      });
    }
    const sStat = subtopicMap.get(sKey)!;
    sStat.total += 1;
    sStat.marks += res.marks;
    sStat.maxMarks += res.maxMarks;

    if (res.verdict !== 'unattempted') {
      attempted += 1;
      dStat.attempted += 1;
      if (res.verdict === 'correct') {
        correct += 1;
        dStat.correct += 1;
        sStat.fullOrPartial += 1;
      } else if (res.verdict === 'partial') {
        partial += 1;
        dStat.partial += 1;
        sStat.fullOrPartial += 1;
      } else {
        wrong += 1;
        dStat.wrong += 1;
        sStat.wrong += 1;
      }
    }
  }

  const domainBreakdown = Array.from(domainMap.values())
    .filter((d) => d.totalQuestions > 0)
    .map((d) => ({
      ...d,
      accuracyPct:
        d.attempted > 0 ? Math.round(((d.correct + d.partial) / d.attempted) * 100) : 0,
    }));

  const subtopicBreakdown = Array.from(subtopicMap.values()).sort(
    (a, b) => b.wrong - a.wrong || a.marks - b.marks,
  );

  const weakSubtopics = subtopicBreakdown
    .filter((s) => s.wrong > 0 || (s.maxMarks > 0 && s.marks / s.maxMarks < 0.5 && s.fullOrPartial === 0))
    .slice(0, 4)
    .map((s) => `${s.subtopic} (${s.domain === 'Periodic Trends' ? 'PT' : 'Coord'})`);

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
    domainBreakdown,
    subtopicBreakdown,
    weakSubtopics,
    perQuestion,
  };
}
