import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router } from '@angular/router';
import { MatDialog } from '@angular/material/dialog';
import { provideState, provideStore, Store } from '@ngrx/store';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { SurveyDesignerComponent } from './survey-designer.component';
import { surveyDesignerFeature, surveyLoaded } from './survey-designer.state';
import { SurveyService } from '../survey.service';
import { SurveyDetails } from '../survey.types';

const survey: SurveyDetails = {
  id: 'survey',
  name: 'Example',
  status: 'draft',
  questions: [
    { id: 'first', type: 'openText', headline: { default: 'First' }, required: false },
    { id: 'second', type: 'openText', headline: { default: 'Second' }, required: true },
  ],
};

describe('Survey designer persistence', () => {
  const updateSurvey = vi.fn();
  const open = vi.fn();
  let page: SurveyDesignerComponent;
  beforeEach(() => {
    vi.resetAllMocks();
    TestBed.configureTestingModule({
      providers: [
        provideStore(),
        provideState(surveyDesignerFeature),
        { provide: SurveyService, useValue: { updateSurvey } },
        { provide: ActivatedRoute, useValue: {} },
        { provide: Router, useValue: {} },
        { provide: MatDialog, useValue: { open } },
      ],
    });
    page = TestBed.runInInjectionContext(() => new SurveyDesignerComponent());
    TestBed.inject(Store).dispatch(surveyLoaded({ survey }));
  });
  it('saves an inserted question at the requested position without changing others', async () => {
    page.startNewQuestion('date', 1);
    page.updateQuestionDraft({ ...page.activeEditor()!.draft, headline: 'When?' });
    updateSurvey.mockImplementation(async (_id, payload) => ({ ...survey, ...payload }));
    await page.saveQuestion();
    const payload = updateSurvey.mock.calls[0][1];
    expect(payload.questions.map((q: { id: string }) => q.id)).toEqual([
      'first',
      expect.any(String),
      'second',
    ]);
    expect(payload.questions[0]).toEqual(survey.questions![0]);
    expect(payload.questions[2]).toEqual(survey.questions![1]);
    expect(page.activeEditor()).toBeNull();
  });
  it('retains the draft and saved questions after a failed save', async () => {
    page.startNewQuestion('openText');
    page.updateQuestionDraft({ ...page.activeEditor()!.draft, headline: 'Retry me' });
    updateSurvey.mockRejectedValue(new Error('offline'));
    await page.saveQuestion();
    expect(page.activeEditor()?.draft.headline).toBe('Retry me');
    expect(page.questions()).toEqual(survey.questions);
    expect(page.saving()).toBe(false);
  });
  it('does not delete when the modal is cancelled', async () => {
    open.mockReturnValue({ afterClosed: () => of(false) });
    await page.confirmQuestionDeletion(survey.questions![0], {} as never);
    expect(updateSurvey).not.toHaveBeenCalled();
  });
  it('reorders existing questions with their IDs and data intact', async () => {
    updateSurvey.mockImplementation(async (_id, payload) => ({ ...survey, ...payload }));
    await page.reorderQuestion(0, 1);
    expect(page.questions()).toEqual([survey.questions![1], survey.questions![0]]);
  });
  it('does not edit a published survey', () => {
    TestBed.inject(Store).dispatch(surveyLoaded({ survey: { ...survey, status: 'inProgress' } }));
    page.startNewQuestion('openText');
    expect(page.activeEditor()).toBeNull();
  });
});
