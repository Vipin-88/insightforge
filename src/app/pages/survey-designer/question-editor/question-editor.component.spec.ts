import { TestBed } from '@angular/core/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { QuestionEditorComponent } from './question-editor.component';
import { createQuestionDraft } from '../question-editor.model';
import { QuestionType } from '../../../surveys/question-catalog';

const editorCases: { type: QuestionType; field: string }[] = [
  { type: 'openText', field: '#answer-type' },
  { type: 'multipleChoiceSingle', field: 'app-question-options .option-row input' },
  { type: 'multipleChoiceMulti', field: 'app-question-options .option-row input' },
  { type: 'pictureSelection', field: 'input[type=url]' },
  { type: 'rating', field: '#rating-range' },
  { type: 'nps', field: '#lower-label' },
  { type: 'csat', field: '#rating-style' },
  { type: 'ces', field: '#rating-range' },
  { type: 'ranking', field: 'app-question-options .option-row input' },
  { type: 'matrix', field: 'app-question-options' },
  { type: 'date', field: '#date-format' },
  { type: 'fileUpload', field: '#file-size' },
  { type: 'address', field: '.contact-field' },
  { type: 'contactInfo', field: '.contact-field' },
  { type: 'consent', field: '#consent-label' },
  { type: 'cal', field: '#booking-path' },
  { type: 'cta', field: '#statement-button' },
];

describe('Question editors in zoneless Angular', () => {
  beforeEach(() =>
    TestBed.configureTestingModule({
      imports: [QuestionEditorComponent],
      providers: [provideZonelessChangeDetection()],
    }),
  );
  it.each(editorCases)('renders the $type editor', async ({ type, field }) => {
    const fixture = TestBed.createComponent(QuestionEditorComponent);
    fixture.componentRef.setInput('draft', createQuestionDraft(type));
    fixture.componentRef.setInput('isNew', true);
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector(field)).not.toBeNull();
    expect(fixture.nativeElement.querySelector('.editor-actions').textContent).toContain('Save');
    fixture.componentRef.setInput('isNew', false);
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('.editor-actions').textContent).toContain('Update');
  });

  it('emits the latest choices when editing, adding and removing options', async () => {
    const fixture = TestBed.createComponent(QuestionEditorComponent);
    let draft = createQuestionDraft('multipleChoiceSingle');
    const initialCount = draft.choices.length;
    fixture.componentRef.setInput('draft', draft);
    fixture.componentInstance.draftChanged.subscribe((value) => (draft = value));
    await fixture.whenStable();

    const options = fixture.nativeElement.querySelector('app-question-options');
    const input = options.querySelector('.option-row input');
    input.value = 'Yes';
    input.dispatchEvent(new Event('input'));
    expect(draft.choices[0].label).toBe('Yes');

    options.querySelector('.option-row .add-option').click();
    await fixture.whenStable();
    expect(draft.choices.length).toBe(initialCount + 1);
    expect(draft.choices[1].label).toBe('');
    options.querySelector('.delete-option').click();
    expect(draft.choices.length).toBe(initialCount);
    expect(draft.choices[0].label).not.toBe('Yes');
  });

  it('preserves disabled contact fields in the draft', async () => {
    const fixture = TestBed.createComponent(QuestionEditorComponent);
    let draft = createQuestionDraft('contactInfo');
    fixture.componentRef.setInput('draft', draft);
    fixture.componentInstance.draftChanged.subscribe((value) => (draft = value));
    await fixture.whenStable();

    const field = fixture.componentInstance.form.controls.fields.at(0).controls;
    field.show.setValue(true);
    field.placeholder.setValue('Your name');
    field.show.setValue(false);
    expect(field.placeholder.disabled).toBe(true);
    expect(draft.fields[0].placeholder).toBe('Your name');
    field.show.setValue(true);
    expect(field.placeholder.enabled).toBe(true);
  });

  it('shows inline errors after save and clears them as fields are fixed', async () => {
    const fixture = TestBed.createComponent(QuestionEditorComponent);
    const draft = createQuestionDraft('multipleChoiceSingle');
    draft.code = 'q1';
    fixture.componentRef.setInput('draft', draft);
    await fixture.whenStable();
    const root = fixture.nativeElement;
    expect(root.querySelector('.field-error')).toBeNull();
    root.querySelector('.editor-actions button').click();
    await fixture.whenStable();
    expect(root.querySelector('#question-headline.invalid')).toBeTruthy();
    expect(root.querySelectorAll('.option-row input.invalid').length).toBe(draft.choices.length);
    expect(root.textContent).not.toContain('different choice');

    const controls = fixture.componentInstance.form.controls;
    controls.headline.setValue('Choose one');
    controls.choices.controls.forEach((choice) => choice.controls.label.setValue('Yes'));
    fixture.changeDetectorRef.markForCheck();
    await fixture.whenStable();
    expect(root.querySelector('#question-headline.invalid')).toBeNull();
    expect(root.textContent).toContain('Use a different choice label.');
    controls.choices.controls.forEach((choice, i) => choice.controls.label.setValue('Option ' + i));
    fixture.changeDetectorRef.markForCheck();
    await fixture.whenStable();
    expect(root.querySelector('.field-error')).toBeNull();
  });

  it('rejects an oversized batch and re-enables adding after a deletion', async () => {
    const fixture = TestBed.createComponent(QuestionEditorComponent);
    const draft = createQuestionDraft('multipleChoiceSingle');
    fixture.componentRef.setInput('draft', draft);
    await fixture.whenStable();

    const root = fixture.nativeElement;
    const quantity = root.querySelector('.bulk-options input');
    const add = root.querySelector('.bulk-options button');
    const choices = fixture.componentInstance.form.controls.choices;
    function enterCount(count: number) {
      quantity.value = String(count);
      quantity.dispatchEvent(new Event('input'));
    }

    enterCount(11);
    add.click();
    await fixture.whenStable();
    expect(choices.length).toBe(draft.choices.length);
    expect(document.querySelector('.app-toast')?.textContent).toContain('10');

    enterCount(10 - choices.length);
    quantity.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
    await fixture.whenStable();
    expect(choices.length).toBe(10);
    expect(add.disabled).toBe(true);
    expect(root.querySelector('.option-row .add-option').disabled).toBe(true);

    root.querySelector('.delete-option').click();
    await fixture.whenStable();
    expect(choices.length).toBe(9);
    expect(add.disabled).toBe(false);
  });
});
