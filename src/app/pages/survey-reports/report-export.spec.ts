import { responseCsv, summaryCsv, toCsv } from './report-export';
import { summarizeQuestion } from './report.model';

describe('Report downloads', () => {
  it('quotes text, escapes quotes and protects spreadsheet formulas', () => {
    expect(toCsv([['a,"b"', '=1+1', '  +1', 'two\nlines']])).toBe(
      `"a,""b""","'=1+1","'  +1","two\nlines"`,
    );
  });

  it('exports all responses and keeps rating zero', () => {
    const questions = [{ id: 'q', type: 'nps', headline: 'Recommend?' }];
    const responses = Array.from({ length: 12 }, (_, index) => ({
      id: 'r' + index,
      createdAt: '',
      updatedAt: '',
      finished: false,
      data: { q: 0 },
    }));
    expect(responseCsv(responses, questions)).toContain('"r11","","Partial","Recommend?","0"');
    const summary = summaryCsv([summarizeQuestion(questions[0], responses)], 12, 0);
    expect(summary).toContain('"0","12","100%"');
  });
});
