import { questionTypes, QuestionType } from '../../surveys/question-catalog';
import {
  buildQuestionPayload,
  createQuestionDraft,
  validateQuestionDraft,
} from './question-editor.model';
import { SurveyQuestion } from '../../surveys/survey.types';

function completeDraft(type: QuestionType) {
  const draft = createQuestionDraft(type);
  draft.headline = 'A sample question';
  draft.choices = draft.choices.map((choice, index) => ({
    ...choice,
    label: 'Choice ' + index,
    imageUrl: 'https://example.com/' + index + '.png',
  }));
  draft.rows = draft.rows.map((choice, index) => ({ ...choice, label: 'Row ' + index }));
  draft.columns = draft.columns.map((choice, index) => ({ ...choice, label: 'Column ' + index }));
  draft.consentLabel = 'I agree';
  draft.bookingPath = 'sample/30min';
  return draft;
}

describe('Question payloads', () => {
  it.each(questionTypes)('validates and round-trips $label', ({ type }) => {
    const draft = completeDraft(type);
    expect(validateQuestionDraft(draft)).toEqual([]);
    const payload = buildQuestionPayload(draft);
    const restored = createQuestionDraft(type, payload);
    expect(validateQuestionDraft(restored)).toEqual([]);
    expect(payload.type).toBe(type);
    expect(payload.id).toBe(draft.id);
    expect(restored.headline).toBe(draft.headline);
  });

  it('preserves translations, HTML, choices, codes, and unrelated settings', () => {
    const original: SurveyQuestion = {
      id: 'existing',
      type: 'multipleChoiceSingle',
      required: true,
      headline: { default: '<p>Hello</p>', fr: '<p>Bonjour</p>' },
      subheader: { default: 'Description', fr: 'Description fran?aise' },
      choices: [
        { id: 'first', label: { default: 'First', fr: 'Premier' }, code: 'A' },
        { id: 'second', label: { default: 'Second', fr: 'Deuxi?me' }, code: 'B' },
      ],
      logic: [{ id: 'rule', target: 'next' }],
      customSetting: { enabled: true },
    };
    const draft = createQuestionDraft('multipleChoiceSingle', original);
    draft.choices[0].label = 'Updated first';
    const payload = buildQuestionPayload(draft, original);
    expect(payload.headline).toEqual(original.headline);
    expect(payload['logic']).toEqual(original['logic']);
    expect(payload['customSetting']).toEqual(original['customSetting']);
    expect(payload['choices']).toEqual([
      { id: 'first', label: { default: 'Updated first', fr: 'Premier' }, code: 'A' },
      { id: 'second', label: { default: 'Second', fr: 'Deuxi?me' }, code: 'B' },
    ]);
    expect((original['choices'] as { label: { default: string } }[])[0].label.default).toBe(
      'First',
    );
  });

  it('updates the existing locale when there is no default locale', () => {
    const original = { id: 'q1', type: 'openText', headline: { en: 'Old', de: 'Alt' } };
    const draft = createQuestionDraft('openText', original);
    draft.headline = 'New';
    expect(buildQuestionPayload(draft, original).headline).toEqual({ en: 'New', de: 'Alt' });
  });

  it('rejects blank text, duplicate choices, unsafe URLs and invalid matrix rows', () => {
    const blank = completeDraft('openText');
    blank.headline = '<p> </p>';
    expect(validateQuestionDraft(blank).length).toBeGreaterThan(0);
    const choice = completeDraft('multipleChoiceSingle');
    choice.choices[1].label = choice.choices[0].label;
    expect(validateQuestionDraft(choice).length).toBeGreaterThan(0);
    const picture = completeDraft('pictureSelection');
    picture.choices[0].imageUrl = 'javascript:alert(1)';
    expect(validateQuestionDraft(picture).length).toBeGreaterThan(0);
    const matrix = completeDraft('matrix');
    matrix.rows = [];
    expect(validateQuestionDraft(matrix).length).toBeGreaterThan(0);
  });

  it('keeps CSAT fixed at five points and validates CES points', () => {
    const csat = completeDraft('csat');
    csat.range = 10;
    expect(buildQuestionPayload(csat)['range']).toBe(5);
    const ces = completeDraft('ces');
    ces.range = 10;
    expect(validateQuestionDraft(ces).length).toBeGreaterThan(0);
  });

  it('requires visible contact fields and removes required from hidden fields', () => {
    const draft = completeDraft('contactInfo');
    draft.fields.forEach((field) => {
      field.show = false;
      field.required = true;
    });
    expect(validateQuestionDraft(draft).length).toBeGreaterThan(0);
    expect(buildQuestionPayload(draft)['email']).toMatchObject({ show: false, required: false });
  });
});
