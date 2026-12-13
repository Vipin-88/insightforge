import { TestBed } from '@angular/core/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { QuestionEditorComponent } from './question-editor.component';
import { createQuestionDraft } from './question-editor.model';
import { QuestionType } from './question-catalog';

const editorCases: { type: QuestionType; field: string }[] = [
  { type: 'openText', field: '#answer-type' },
  { type: 'multipleChoiceSingle', field: 'app-question-options input' },
  { type: 'multipleChoiceMulti', field: 'app-question-options input' },
  { type: 'pictureSelection', field: 'input[type=url]' },
  { type: 'rating', field: '#rating-range' },
  { type: 'nps', field: '#lower-label' },
  { type: 'csat', field: '#rating-style' },
  { type: 'ces', field: '#rating-range' },
  { type: 'ranking', field: 'app-question-options input' },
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
});
