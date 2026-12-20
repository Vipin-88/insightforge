import { SurveyQuestion, SurveyResponse } from '../../surveys/survey.types';
import { responseAnswers, summarizeQuestion } from './report.model';

type Cell = string | number;

function csvCell(value: Cell): string {
  let text = String(value);
  // Prevent spreadsheet apps from treating a respondent's text as a formula.
  if (typeof value === 'string' && /^\s*[=+@-]/.test(value)) text = "'" + text;
  return '"' + text.replaceAll('"', '""') + '"';
}

export function toCsv(rows: Cell[][]): string {
  return rows.map((row) => row.map(csvCell).join(',')).join('\r\n');
}

export function responseCsv(responses: SurveyResponse[], questions: SurveyQuestion[]): string {
  const rows: Cell[][] = [['Response ID', 'Created at', 'Status', 'Question', 'Answer']];
  for (const response of responses) {
    const status = response.finished ? 'Completed' : 'Partial';
    const details = [response.id, response.createdAt, status];
    const answers = responseAnswers(response, questions);
    if (!answers.length) rows.push([...details, '', '']);
    for (const answer of answers) rows.push([...details, answer.label, answer.answer]);
  }
  return toCsv(rows);
}

export function summaryCsv(
  questions: ReturnType<typeof summarizeQuestion>[],
  total: number,
  completed: number,
): string {
  const rows: Cell[][] = [
    ['Total responses', 'Completed', 'Partial', 'Completion rate'],
    [
      total,
      completed,
      total - completed,
      total ? Math.round((100 * completed) / total) + '%' : '0%',
    ],
    [],
    ['Question', 'Type', 'Answered', 'Row', 'Answer', 'Count', 'Percentage', 'Report insight'],
  ];
  for (const question of questions) {
    const details = [question.title, question.type, question.answered];
    if (question.textAnswers.length) {
      for (const answer of question.textAnswers) rows.push([...details, '', answer, '', '', '']);
      continue;
    }
    const groups = question.rows.length ? question.rows : [{ label: '', bars: question.bars }];
    for (const group of groups) {
      if (!group.bars.length) rows.push([...details, group.label, '', '', '', question.note]);
      for (const bar of group.bars) {
        rows.push([
          ...details,
          group.label,
          bar.label,
          bar.count,
          bar.percent + '%',
          question.note,
        ]);
      }
    }
  }
  return toCsv(rows);
}

export function downloadCsv(name: string, csv: string): void {
  const file = new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(file);
  link.download = name + '.csv';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}
