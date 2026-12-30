import { provideRouter, Router } from '@angular/router';
import { TestBed } from '@angular/core/testing';
import { AuthService } from '../../auth/auth.service';
import { MatDialog } from '@angular/material/dialog';
import { vi } from 'vitest';
import { HomePageComponent } from './home-page.component';
import { SurveyService } from '../../surveys/survey.service';
import { ApiError } from '../../services/api-response.types';

describe('Home survey actions', () => {
  const survey = { id: 'survey-1', name: 'Original name', status: 'draft' };
  const deleteSurvey = vi.fn();
  const createSurvey = vi.fn();
  const getSurvey = vi.fn();
  const updateSurvey = vi.fn();
  const navigate = vi.fn();
  let page: HomePageComponent;

  beforeEach(() => {
    vi.resetAllMocks();
    page = new HomePageComponent(
      { deleteSurvey, updateSurvey, createSurvey, getSurvey } as unknown as SurveyService,
      { navigate } as unknown as Router,
      {} as MatDialog,
    );
    page.surveys.set([survey]);
    page.selectedSurvey.set(survey);
  });

  it('pauses and resumes a study using status updates only', async () => {
    page.selectedSurvey.set({ ...survey, status: 'inProgress' });
    updateSurvey.mockResolvedValueOnce({ ...survey, status: 'paused' });
    await page.togglePause();
    expect(updateSurvey).toHaveBeenCalledWith(survey.id, { status: 'paused' });
    page.selectedSurvey.set(page.surveys()[0]);
    updateSurvey.mockResolvedValueOnce({ ...survey, status: 'inProgress' });
    await page.togglePause();
    expect(updateSurvey).toHaveBeenLastCalledWith(survey.id, { status: 'inProgress' });
    expect(page.surveys()[0].status).toBe('inProgress');
  });

  it('duplicates questions in a fresh draft without responses or delivery settings', async () => {
    const questions = [{ id: 'q1', type: 'openText' }];
    getSurvey.mockResolvedValue({
      ...survey,
      type: 'app',
      status: 'completed',
      environmentId: 'env',
      questions,
      responses: ['private'],
      triggers: [{ id: 'action' }],
    });
    const copy = { id: 'new', name: 'Copy of Original name', status: 'draft' };
    createSurvey.mockResolvedValue(copy);
    await page.duplicateSurvey();
    expect(createSurvey).toHaveBeenCalledWith({
      name: copy.name,
      type: 'app',
      environmentId: 'env',
      questions,
      status: 'draft',
    });
    expect(navigate).toHaveBeenCalledWith(['/surveys', copy.id, 'edit'], { info: copy });
  });

  it('sorts by update date in both directions without moving undated surveys to the top', () => {
    const older = { ...survey, id: 'older', updatedAt: '2026-12-01' };
    const newer = { ...survey, id: 'newer', updatedAt: '2026-12-20' };
    page.surveys.set([survey, older, newer]);
    expect(page.sortedSurveys()).toEqual([newer, older, survey]);
    page.toggleDateSort();
    expect(page.sortedSurveys()).toEqual([older, newer, survey]);
    expect(page.surveys()).toEqual([survey, older, newer]);
  });

  it('keeps sorting, search and the actions menu working together', async () => {
    const surveys = [
      { ...survey, name: 'Draft survey', type: 'link', updatedAt: '2026-12-01' },
      { id: 'live', name: 'Active survey', type: 'app', status: 'inProgress', updatedAt: '2026-12-10' },
    ];
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: { user: () => null } },
        { provide: SurveyService, useValue: { listSurveys: async () => surveys, getEnvironmentId: async () => 'env' } },
      ],
    });
    const fixture = TestBed.createComponent(HomePageComponent);
    await fixture.whenStable();
    const root: HTMLElement = fixture.nativeElement;
    expect(root.querySelector('.survey-name')?.textContent).toContain('Active survey');
    root.querySelector<HTMLButtonElement>('.sort-button')!.click();
    await fixture.whenStable();
    expect(root.querySelector('.survey-name')?.textContent).toContain('Draft survey');
    const search = root.querySelector<HTMLInputElement>('#survey-search')!;
    search.value = 'Draft';
    search.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    expect(root.querySelectorAll('.survey-row')).toHaveLength(1);
    root.querySelector<HTMLButtonElement>('.survey-actions-button')!.click();
    await fixture.whenStable();
    const menu = document.querySelector('[role="menu"]');
    expect(menu?.textContent).toContain('Survey Designer');
    expect(menu?.textContent).toContain('Delete survey');
  });

  it('opens the questionnaire directly', () => {
    page.openSurvey(survey.id);
    expect(navigate).toHaveBeenCalledWith(['/surveys', survey.id, 'edit'], { info: survey });
  });

  it.each(['inProgress', 'paused'])(
    'closes a %s study and keeps reports available',
    async (status) => {
      const active = { ...survey, status };
      page.surveys.set([active]);
      page.selectedSurvey.set(active);
      updateSurvey.mockResolvedValue({ ...survey, status: 'completed' });
      await page.closeStudy();
      expect(updateSurvey).toHaveBeenCalledWith(survey.id, { status: 'completed' });
      const closed = page.surveys()[0];
      expect(page.surveyStatus(closed.status)).toBe('Closed');
      expect(page.canViewReports(closed)).toBe(true);
      expect(page.canCloseStudy(closed)).toBe(false);
    },
  );

  it('blocks reports and closing for drafts', async () => {
    expect(page.canViewReports(survey)).toBe(false);
    await page.closeStudy();
    expect(updateSurvey).not.toHaveBeenCalled();
  });

  it('renames without sending or replacing questions', async () => {
    updateSurvey.mockResolvedValue({ ...survey, name: 'New name' });
    page.editName.setValue('  New name  ');
    await page.saveSurveyName();
    expect(updateSurvey).toHaveBeenCalledWith(survey.id, { name: 'New name' });
    expect(page.surveys()[0].name).toBe('New name');
  });

  it('keeps the row and shows the error if deletion fails', async () => {
    deleteSurvey.mockRejectedValue(new ApiError(403, 'Permission denied'));
    await page.deleteSurvey();
    expect(page.surveys()).toEqual([survey]);
    expect(page.actionError()).toBe('Permission denied');
    expect(page.savingAction()).toBe(false);
  });

  it('removes the row only after successful deletion', async () => {
    deleteSurvey.mockResolvedValue(undefined);
    await page.deleteSurvey();
    expect(deleteSurvey).toHaveBeenCalledWith(survey.id);
    expect(page.surveys()).toEqual([]);
  });
});
