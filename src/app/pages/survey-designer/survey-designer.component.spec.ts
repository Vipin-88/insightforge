import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { AuthService } from '../../auth/auth.service';
import { MatDialog } from '@angular/material/dialog';
import { provideState, provideStore, Store } from '@ngrx/store';
import { of } from 'rxjs';
import { vi } from 'vitest';
import { SurveyDesignerComponent } from './survey-designer.component';
import { surveyDesignerFeature, surveyLoaded } from './survey-designer.state';
import { SurveyService } from '../../surveys/survey.service';
import { SurveyDetails } from '../../surveys/survey.types';

const survey: SurveyDetails = {
  id: 'survey',
  name: 'Example',
  status: 'draft',
  questions: [
    { id: 'first', type: 'openText', headline: { default: 'First' }, required: false },
    { id: 'second', type: 'openText', headline: { default: 'Second' }, required: true },
  ],
};

it('filters the palette and shows the type badge in collapsed and editing states', async () => {
  TestBed.configureTestingModule({
    providers: [
      provideRouter([{ path: 'surveys/:id/edit', component: SurveyDesignerComponent }]),
      provideStore(),
      provideState(surveyDesignerFeature),
      { provide: AuthService, useValue: { user: () => null } },
      { provide: SurveyService, useValue: { getSurvey: async () => survey } },
    ],
  });
  const harness = await RouterTestingHarness.create();
  await harness.navigateByUrl('/surveys/survey/edit');
  await harness.fixture.whenStable();
  const root = harness.routeNativeElement!;
  const search = root.querySelector<HTMLInputElement>('.palette-search input')!;
  search.value = 'single choice';
  search.dispatchEvent(new Event('input'));
  await harness.fixture.whenStable();
  expect(root.querySelectorAll('.palette-item')).toHaveLength(1);
  expect(root.querySelector('.palette-item .palette-grip')).toBeTruthy();
  expect(root.querySelector('.required-label + app-question-type-badge')?.textContent).toContain('Text');
  expect(root.querySelector('app-question-preview')).toBeNull();
  root.querySelector<HTMLButtonElement>('.edit-action')!.click();
  harness.detectChanges();
  // jsdom has no layout engine, so provide the browser's scroll method on this panel.
  const panel = root.querySelector<HTMLElement>('.active-editor')!;
  panel.scrollIntoView = vi.fn();
  await vi.waitFor(() => expect(panel.scrollIntoView).toHaveBeenCalled());
  expect(root.querySelector('.active-editor .type-pill')?.textContent).toContain('Text');
  expect(root.querySelector('.editor-actions')?.textContent).toContain('Update');
  expect(root.querySelector<HTMLButtonElement>('.edit-action')?.disabled).toBe(true);
});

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
  it('starts collapsed, opens independently and expands a question on edit', () => {
    expect(page.expandedIds()).toEqual([]);
    page.setExpanded('first', true);
    page.setExpanded('second', true);
    expect(page.expandedIds()).toEqual(['first', 'second']);
    page.setExpanded('first', false);
    expect(page.expandedIds()).toEqual(['second']);
    page.startEditingQuestion(survey.questions![0], 0);
    page.cancelQuestionEdit();
    expect(page.expandedIds()).toEqual(['second', 'first']);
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
  it('allows ten questions, keeps editing available, and unlocks additions after deletion', async () => {
    const questions = Array.from({ length: 9 }, (_, index) => ({
      id: 'q' + index,
      type: 'openText',
      headline: { default: 'Question ' + index },
    }));
    TestBed.inject(Store).dispatch(surveyLoaded({ survey: { ...survey, questions } }));
    updateSurvey.mockImplementation(async (_id, payload) => ({ ...survey, ...payload }));
    page.startNewQuestion('date');
    page.updateQuestionDraft({ ...page.activeEditor()!.draft, headline: 'When?' });
    await page.saveQuestion();
    expect(page.questions()).toHaveLength(10);
    expect(page.addingDisabled()).toBe(true);
    page.startNewQuestion('rating');
    expect(page.activeEditor()).toBeNull();
    page.startEditingQuestion(questions[0], 0);
    expect(page.activeEditor()?.draft.id).toBe('q0');
    page.cancelQuestionEdit();
    open.mockReturnValue({ afterClosed: () => of(true) });
    await page.confirmQuestionDeletion(questions[0], {} as never);
    expect(page.addingDisabled()).toBe(false);
    page.startNewQuestion('rating');
    expect(page.activeEditor()?.isNew).toBe(true);
  });

  it('keeps labels unique and saves a rename without changing the question ID', async () => {
    const questions = survey.questions!.map((question, index) => ({
      ...question,
      code: 'q' + (index + 1),
    }));
    TestBed.inject(Store).dispatch(surveyLoaded({ survey: { ...survey, questions } }));
    page.startNewQuestion('date');
    expect(page.activeEditor()?.draft.code).toBe('q3');
    page.cancelQuestionEdit();
    page.startEditingQuestion(questions[0], 0);
    page.updateQuestionDraft({ ...page.activeEditor()!.draft, code: 'Q2' });
    await page.saveQuestion();
    expect(updateSurvey).not.toHaveBeenCalled();
    updateSurvey.mockImplementation(async (_id, payload) => ({ ...survey, ...payload }));
    page.updateQuestionDraft({ ...page.activeEditor()!.draft, code: 'Age_Group' });
    await page.saveQuestion();
    expect(page.questions()[0]).toMatchObject({ id: 'first', code: 'age_group' });
    expect(page.questions()[1]).toEqual(questions[1]);
  });

  it('does not edit a published survey', () => {
    TestBed.inject(Store).dispatch(surveyLoaded({ survey: { ...survey, status: 'inProgress' } }));
    page.startNewQuestion('openText');
    expect(page.activeEditor()).toBeNull();
  });
});
