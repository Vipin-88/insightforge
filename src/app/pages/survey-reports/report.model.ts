import { SurveyQuestion, SurveyResponse } from '../../surveys/survey.types';
import { plainQuestionText, isHttpUrl } from '../../surveys/question-content';
import {
  addressFields,
  contactFields,
  getQuestionTypeLabel,
  questionTypes,
} from '../../surveys/question-catalog';

function hasAnswer(value: unknown): boolean {
  if (value == null) return false;
  if (typeof value === 'string') return value.trim().length > 0;
  if (typeof value === 'object') return Object.values(value).some(hasAnswer);
  return true;
}

function asList(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [value];
}

function questionTitle(question: SurveyQuestion) {
  return plainQuestionText(question.headline) || question.code || question.id;
}

function options(question: SurveyQuestion, field = 'choices') {
  const items = question[field];
  if (!Array.isArray(items)) return [];
  return items.map((item, index) => ({
    id: String(item.id),
    label: plainQuestionText(item.label) || 'Picture ' + (index + 1),
    image: item.imageUrl && isHttpUrl(item.imageUrl) ? String(item.imageUrl) : '',
  }));
}

type Option = ReturnType<typeof options>[number];

function optionLabel(items: Option[], value: unknown): string {
  const text = String(value).trim();
  return items.find((item) => item.id === text || item.image === text)?.label ?? text;
}

function fieldAnswers(question: SurveyQuestion, value: unknown) {
  const fields = question.type === 'address' ? addressFields : contactFields;
  if (Array.isArray(value)) {
    return value.map((answer, index) => ({
      label: fields[index]?.label ?? 'Field ' + (index + 1),
      answer,
    }));
  }
  if (value && typeof value === 'object') {
    return Object.entries(value).map(([key, answer]) => ({
      label: fields.find((field) => field.key === key)?.label ?? key,
      answer,
    }));
  }
  return [{ label: 'Details', answer: value }];
}

function matrixAnswers(question: SurveyQuestion, value: unknown) {
  const rows = options(question, 'rows');
  const columns = options(question, 'columns');
  if (!value || typeof value !== 'object') return [];
  return Object.entries(value)
    .filter(([, answer]) => hasAnswer(answer))
    .map(([key, answer]) => ({
      row: optionLabel(rows, key),
      column: optionLabel(columns, answer),
    }));
}

function fileName(value: unknown): string {
  const name = String(value).split(/[?#]/)[0].split('/').pop() || 'Uploaded file';
  try {
    return decodeURIComponent(name);
  } catch {
    return name;
  }
}

function displayValue(question: SurveyQuestion, value: unknown): string {
  const text = String(value).trim();
  switch (question.type) {
    case 'date': {
      if (!/^\d{4}-\d{2}-\d{2}/.test(text)) return text;
      const date = new Date(text.slice(0, 10));
      return Number.isNaN(date.getTime())
        ? text
        : date.toLocaleDateString('en-GB', { dateStyle: 'medium', timeZone: 'UTC' });
    }
    case 'fileUpload':
      return fileName(value);
    case 'consent':
      if (value === true || text === 'accepted') return 'Accepted';
      if (value === false || text === 'declined') return 'Declined';
      return text === 'dismissed' ? 'Dismissed' : text;
    case 'cal':
    case 'cta':
      return text.charAt(0).toUpperCase() + text.slice(1);
    default:
      return optionLabel(options(question), value);
  }
}

function formatAnswer(question: SurveyQuestion, value: unknown): string {
  if (!hasAnswer(value)) return 'No answer';
  if (question.type === 'contactInfo' || question.type === 'address') {
    return fieldAnswers(question, value)
      .filter((item) => hasAnswer(item.answer))
      .map((item) => item.label + ': ' + item.answer)
      .join('\n');
  }
  if (question.type === 'matrix') {
    return matrixAnswers(question, value)
      .map((item) => item.row + ': ' + item.column)
      .join('\n');
  }
  if (question.type === 'ranking') {
    return asList(value)
      .map((item, index) => index + 1 + '. ' + displayValue(question, item))
      .join('\n');
  }
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    return Object.entries(value)
      .map(([key, item]) => key + ': ' + item)
      .join('\n');
  }
  return asList(value)
    .map((item) => displayValue(question, item))
    .join(', ');
}

export function responseAnswers(response: SurveyResponse, questions: SurveyQuestion[]) {
  return Object.entries(response.data).map(([id, value]) => {
    const question = questions.find((item) => item.id === id) ?? { id };
    return { id, label: questionTitle(question), answer: formatAnswer(question, value) };
  });
}

function countAnswers(labels: string[], total: number, available: string[] = [], order: 'count' | 'survey' = 'count') {
  const counts = new Map<string, number>();
  for (const label of available) counts.set(label, 0);
  for (const label of labels) counts.set(label, (counts.get(label) ?? 0) + 1);
  const bars = Array.from(counts, ([label, count]) => ({
    label,
    count,
    percent: total ? Math.round((count * 100) / total) : 0,
  }));
  return order === 'survey' ? bars : bars.sort((a, b) => b.count - a.count);
}

function scoreDistribution(question: SurveyQuestion, answers: unknown[]) {
  const first = question.type === 'nps' ? 0 : 1;
  const last = question.type === 'nps' ? 10 : Number(question['range'] ?? (question.type === 'ces' ? 7 : 5));
  const scale: string[] = [];
  for (let score = first; score <= last && score <= 10; score++) {
    scale.push(String(score));
  }
  return countAnswers(answers.map(String), answers.length, scale)
    .sort((a, b) => Number(a.label) - Number(b.label));
}

function scoreSummary(question: SurveyQuestion, answers: unknown[]) {
  const scores = answers.map(Number).filter(Number.isFinite);
  if (!scores.length) return '';
  if (question.type === 'nps') {
    const promoters = scores.filter((score) => score >= 9).length;
    const detractors = scores.filter((score) => score <= 6).length;
    const passives = scores.length - promoters - detractors;
    const nps = Math.round((100 * (promoters - detractors)) / scores.length);
    return `NPS ${nps} · Promoters ${promoters} · Passives ${passives} · Detractors ${detractors}`;
  }
  if (question.type === 'csat') {
    const satisfied = scores.filter((score) => score >= 4).length;
    return Math.round((satisfied * 100) / scores.length) + '% satisfied (rated 4 or 5 out of 5)';
  }
  const average = scores.reduce((sum, score) => sum + score, 0) / scores.length;
  return (
    'Average ' + average.toFixed(1) + (question['range'] ? ' out of ' + question['range'] : '')
  );
}

function matrixResults(question: SurveyQuestion, answers: unknown[]) {
  const rows = new Map<string, string[]>();
  const columns = options(question, 'columns').map((item) => item.label);
  for (const row of options(question, 'rows')) rows.set(row.label, []);
  for (const answer of answers) {
    for (const { row, column } of matrixAnswers(question, answer)) {
      if (!rows.has(row)) rows.set(row, []);
      rows.get(row)?.push(column);
    }
  }
  return Array.from(rows, ([label, values]) => ({
    label,
    bars: countAnswers(values, values.length, columns, 'survey'),
  }));
}

export function summarizeQuestion(question: SurveyQuestion, responses: SurveyResponse[]) {
  const answers = responses.map((response) => response.data[question.id]).filter(hasAnswer);
  const choices = options(question);
  const result = {
    isStatement: question.type === 'cta',
    id: question.id,
    title: questionTitle(question),
    type: getQuestionTypeLabel(question.type),
    icon: questionTypes.find((item) => item.type === question.type)?.icon ?? 'help_outline',
    answered: answers.length,
    note: '',
    textAnswers: [] as string[],
    previews: [] as string[],
    bars: [] as ReturnType<typeof countAnswers>,
    rows: [] as ReturnType<typeof matrixResults>,
    pictures: new Map(choices.filter((item) => item.image).map((item) => [item.label, item.image])),
  };
  if (!answers.length) return result;

  switch (question.type) {
    case 'multipleChoiceSingle':
    case 'multipleChoiceMulti':
    case 'pictureSelection': {
      const selected = answers.flatMap((answer) => [
        ...new Set(
          asList(answer)
            .filter(hasAnswer)
            .map((item) => optionLabel(choices, item)),
        ),
      ]);
      result.bars = countAnswers(
        selected,
        answers.length,
        choices.map((item) => item.label),
      );
      if (question.type === 'multipleChoiceMulti' || question['allowMulti']) {
        result.note =
          'People could select more than one option. Percentages may add up to more than 100%.';
      }
      break;
    }
    case 'ranking':
      result.note = 'How often each option ranked first';
      result.bars = countAnswers(
        answers.map((answer) => optionLabel(choices, asList(answer)[0])),
        answers.length,
        choices.map((item) => item.label),
      );
      break;
    case 'matrix':
      result.rows = matrixResults(question, answers);
      result.note = 'Percentages use the answers for each row.';
      break;
    case 'contactInfo':
    case 'address': {
      const labels = answers.flatMap((answer) =>
        fieldAnswers(question, answer)
          .filter((field) => hasAnswer(field.answer))
          .map((field) => field.label),
      );
      result.note = 'People who filled in each field';
      result.bars = countAnswers(labels, answers.length);
      break;
    }
    case 'fileUpload': {
      const files = answers.flatMap(asList).filter(hasAnswer);
      result.note = files.length === 1 ? '1 file uploaded' : files.length + ' files uploaded';
      result.previews = files.slice(0, 3).map(fileName);
      break;
    }
    case 'date': {
      const dates = answers.map((answer) => displayValue(question, answer));
      result.bars = countAnswers(dates, dates.length);
      if (result.bars.length > 5) {
        result.note = 'Five most common dates. See Responses for all dates.';
        result.bars = result.bars.slice(0, 5);
      }
      break;
    }
    case 'openText':
      result.textAnswers = answers.map(String);
      break;
    case 'nps':
    case 'csat':
    case 'ces':
    case 'rating':
      result.note = scoreSummary(question, answers);
      result.bars = scoreDistribution(question, answers);
      break;
    default:
      result.bars = countAnswers(
        answers.map((answer) => formatAnswer(question, answer)),
        answers.length,
      );
  }
  return result;
}
