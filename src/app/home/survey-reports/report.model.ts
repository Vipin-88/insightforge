import { SurveyQuestion, SurveyResponse } from '../survey.types';
import { plainQuestionText } from '../survey-designer/question-editor.model';

export function formatAnswer(value: unknown): string {
  if (value == null || value === '') return 'No answer';
  if (Array.isArray(value)) return value.map(formatAnswer).join(', ') || 'No answer';
  if (typeof value === 'object') {
    return (
      Object.entries(value)
        .map(([key, item]) => key + ': ' + formatAnswer(item))
        .join('\n') || 'No answer'
    );
  }
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  return String(value);
}

export function responseAnswers(response: SurveyResponse, questions: SurveyQuestion[]) {
  const labels = new Map(
    questions.map((question) => [
      question.id,
      plainQuestionText(question.headline) || question.code || question.id,
    ]),
  );
  return Object.entries(response.data).map(([id, answer]) => ({
    id,
    label: labels.get(id) ?? id,
    answer: formatAnswer(answer),
  }));
}

const chartTypes = [
  'multipleChoiceSingle',
  'multipleChoiceMulti',
  'rating',
  'nps',
  'csat',
  'ces',
  'consent',
];

export function summarizeQuestion(question: SurveyQuestion, responses: SurveyResponse[]) {
  const answers = responses
    .map((response) => response.data[question.id])
    .filter((value) => value != null && value !== '' && (!Array.isArray(value) || value.length));
  const counts = new Map<string, number>();
  if (chartTypes.includes(question.type ?? '')) {
    for (const answer of answers) {
      const values = Array.isArray(answer) ? answer : [answer];
      for (const label of new Set(values.map(formatAnswer))) {
        counts.set(label, (counts.get(label) ?? 0) + 1);
      }
    }
  }
  const bars = Array.from(counts, ([label, count]) => ({
    label,
    count,
    percent: Math.round((count * 100) / answers.length),
  }));
  return {
    id: question.id,
    title: plainQuestionText(question.headline) || question.code || question.id,
    answered: answers.length,
    bars: bars.sort((a, b) => b.count - a.count),
  };
}
