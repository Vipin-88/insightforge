import { SurveyQuestion } from '../../surveys/survey.types';

const reservedCodes = new Set([
  'all',
  'and',
  'by',
  'eq',
  'ge',
  'gt',
  'le',
  'lt',
  'ne',
  'not',
  'or',
  'to',
  'with',
  'response_id',
  'language',
  'outcome',
  'timestamp',
  'finished',
]);

export function nextQuestionCode(questions: SurveyQuestion[]): string {
  const used = new Set(
    questions.flatMap((question) => [question.code?.toLowerCase(), question.id.toLowerCase()]),
  );
  let number = 1;
  while (used.has('q' + number)) number++;
  return 'q' + number;
}

export function questionCodeError(value: string, id: string, questions: SurveyQuestion[]): string {
  const code = value.trim().toLowerCase();
  if (!code) return 'Enter a question label.';
  if (code.length > 30 || !/^[a-z][a-z0-9]*(_[a-z0-9]+)*$/.test(code)) {
    return 'Start with a letter and use up to 30 letters, numbers or single underscores, like age_group.';
  }
  if (reservedCodes.has(code)) return 'This label is reserved. Choose another label.';
  const duplicate = questions.some(
    (question) =>
      question.id !== id &&
      (question.code?.toLowerCase() === code || question.id.toLowerCase() === code),
  );
  return duplicate ? 'This label is already in use. Choose another label.' : '';
}
