import { SurveyQuestion, SurveyResponse } from '../../surveys/survey.types';
import { responseAnswers, summarizeQuestion } from './report.model';

function response(answer: unknown): SurveyResponse {
  return { id: 'r', data: { q: answer }, createdAt: '', updatedAt: '', finished: true };
}

function summarize(type: string, answers: unknown[], settings: Partial<SurveyQuestion> = {}) {
  return summarizeQuestion({ id: 'q', type, ...settings }, answers.map(response));
}

const choices = [
  { id: 'a', label: { default: 'Apple' } },
  { id: 'b', label: 'Berry' },
];

describe('Question reports', () => {
  it('keeps the full scale in order even when the highest score is most common', () => {
    const rating = summarize('rating', [5, 5, 1], { range: 5 });
    expect(rating.bars.map(bar => bar.label)).toEqual(['1', '2', '3', '4', '5']);
    expect(rating.bars.map(bar => bar.percent)).toEqual([33, 0, 0, 0, 67]);
    expect(summarize('ces', [3]).bars).toHaveLength(7);
    expect(summarize('nps', [10]).bars).toHaveLength(11);
  });

  it('includes all text answers and skips empty responses', () => {
    const result = summarize('openText', [null, ' ', [], 'One', 'Two', 'Three', 'Four']);
    expect(result.answered).toBe(4);
    expect(result.textAnswers).toEqual(['One', 'Two', 'Three', 'Four']);
  });

  it('shows unselected choices and resolves choice IDs', () => {
    expect(summarize('multipleChoiceSingle', ['a'], { choices }).bars).toEqual([
      { label: 'Apple', count: 1, percent: 100 },
      { label: 'Berry', count: 0, percent: 0 },
    ]);
  });

  it('counts each respondent once per selection', () => {
    const result = summarize('multipleChoiceMulti', [['a', 'a', 'b'], ['b']], { choices });
    expect(result.bars.map((bar) => bar.percent)).toEqual([100, 50]);
  });

  it('matches picture IDs to their thumbnail', () => {
    const imageUrl = 'https://example.com/apple.jpg';
    const result = summarize('pictureSelection', [['a']], { choices: [{ id: 'a', imageUrl }] });
    expect(result.pictures.get(result.bars[0].label)).toBe(imageUrl);
  });

  it('counts first places and preserves individual rankings', () => {
    const ranking = ['b', 'a'];
    expect(summarize('ranking', [ranking], { choices }).bars[0].label).toBe('Berry');
    expect(
      responseAnswers(response(ranking), [{ id: 'q', type: 'ranking', choices }])[0].answer,
    ).toBe('1. Berry\n2. Apple');
  });

  it('uses the response count of each matrix row', () => {
    const result = summarize('matrix', [{ speed: 'a', price: 'b' }, { speed: 'b' }], {
      columns: choices,
    });
    expect(result.rows[0].bars[0].percent).toBe(50);
    expect(result.rows[1].bars[1]).toEqual({ label: 'Berry', count: 1, percent: 100 });
  });

  it('calculates NPS including zero scores', () => {
    expect(summarize('nps', [0, 6, 7, 8, 9, 10, 10, null]).note).toContain('NPS 14');
  });
  it('counts satisfied ratings', () => {
    expect(summarize('csat', [3, 4, 5]).note).toContain('67% satisfied');
  });
  it.each(['ces', 'rating'])('averages %s scores', (type) => {
    expect(summarize(type, [3, 4], { range: 5 }).note).toBe('Average 3.5 out of 5');
  });
  it.each(['contactInfo', 'address'])('keeps %s values out of the summary', (type) => {
    const result = summarize(type, [
      ['Private value', '', ''],
      ['', ''],
    ]);
    expect(result.answered).toBe(1);
    expect(result.bars).toHaveLength(1);
    expect(JSON.stringify(result)).not.toContain('Private value');
  });
  it('shows filenames without signed query parameters', () => {
    expect(
      summarize('fileUpload', [['https://example.com/My%20file.pdf?token=test']]).previews,
    ).toEqual(['My file.pdf']);
  });
  it('groups dates by calendar day', () => {
    expect(summarize('date', ['2026-02-01', '2026-02-01T00:00:00Z']).bars[0].count).toBe(2);
  });
  it.each([
    ['consent', 'accepted', 'Accepted'],
    ['cal', 'booked', 'Booked'],
    ['cta', 'clicked', 'Clicked'],
  ])('shows %s actions', (type, value, label) => {
    expect(summarize(type, [value]).bars[0].label).toBe(label);
  });
});
