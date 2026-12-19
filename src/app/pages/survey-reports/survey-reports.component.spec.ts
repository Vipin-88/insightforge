import { ApiError } from '../../services/api-response.types';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { vi } from 'vitest';
import { provideHighcharts } from 'highcharts-angular';
import { AuthService } from '../../auth/auth.service';
import { ToastService } from '../../services/toast.service';
import { SurveyPublishComponent } from '../survey-publish/survey-publish.component';
import { SurveyService } from '../../surveys/survey.service';
import { SurveyReportsComponent } from './survey-reports.component';
import { SurveyPreviewComponent } from '../survey-preview/survey-preview.component';

const survey = {
  id: 'test',
  name: 'Team feedback',
  type: 'link',
  status: 'inProgress',
  questions: [{ id: 'q1', type: 'rating', headline: { default: '<p>Score</p>' } }],
};

describe('Survey publishing and reports', () => {
  const getSurvey = vi.fn();
  const publishSurvey = vi.fn();
  const updateSurvey = vi.fn();
  const listResponses = vi.fn();
  let harness: RouterTestingHarness;

  beforeEach(async () => {
    vi.resetAllMocks();
    getSurvey.mockResolvedValue(survey);
    listResponses.mockResolvedValue([]);
    TestBed.configureTestingModule({
      providers: [
        provideHighcharts(),
        provideRouter([
          { path: 'surveys/:id/reports', component: SurveyReportsComponent },
          { path: 'surveys/:id/preview', component: SurveyPreviewComponent },
          { path: 'surveys/:id/publish', component: SurveyPublishComponent },
        ]),
        { provide: AuthService, useValue: { user: () => null } },
        { provide: ToastService, useValue: { show: vi.fn() } },
        { provide: SurveyService, useValue: { getSurvey, publishSurvey, updateSurvey, listResponses } },
      ],
    });
    harness = await RouterTestingHarness.create();
  });

  it('shows placeholders until survey data arrives on a direct visit', async () => {
    getSurvey.mockReturnValueOnce(new Promise(() => {}));
    await harness.navigateByUrl('/surveys/test/reports');
    const root = harness.routeNativeElement!;
    expect(root.querySelector('.pending-nav')).toBeTruthy();
    expect(root.textContent).toContain('Loading survey results');
    expect(root.textContent).not.toContain('No responses yet');
  });

  it('keeps the sidebar collapsed across survey pages until expanded', async () => {
    await harness.navigateByUrl('/surveys/test/reports');
    await harness.fixture.whenStable();
    harness.routeNativeElement!.querySelector<HTMLButtonElement>('.sidebar-toggle')!.click();
    await harness.fixture.whenStable();
    expect(harness.routeNativeElement!.querySelector('.sidebar.collapsed')).toBeTruthy();

    getSurvey.mockResolvedValueOnce({ ...survey, status: 'draft' });
    await harness.navigateByUrl('/surveys/test/publish');
    await harness.fixture.whenStable();
    const root = harness.routeNativeElement!;
    expect(root.querySelector('.sidebar.collapsed')).toBeTruthy();
    expect(root.querySelector('nav .active')?.getAttribute('href')).toBe('/surveys/test/publish');
    root.querySelector<HTMLButtonElement>('[title="Expand sidebar"]')!.click();
    await harness.fixture.whenStable();
    expect(root.querySelector('.sidebar.collapsed')).toBeNull();
  });

  it('keeps the survey navigation visible when switching tabs', async () => {
    await harness.navigateByUrl('/surveys/test/reports');
    await harness.fixture.whenStable();
    getSurvey.mockReturnValueOnce(new Promise(() => {}));
    harness
      .routeNativeElement!.querySelector<HTMLAnchorElement>('nav a[href$="/publish"]')!
      .click();
    await harness.fixture.whenStable();
    const root = harness.routeNativeElement!;
    expect(root.textContent).toContain('Loading publishing details');
    expect(root.querySelector('.sub-header h1')?.textContent).toContain(survey.name);
    expect(root.querySelector('[title="Reports"]')).toBeTruthy();
  });

  it('keeps existing results visible while refreshing', async () => {
    listResponses.mockResolvedValueOnce([{ id: 'a', finished: true, data: { q1: 4 } }]);
    const page = await harness.navigateByUrl('/surveys/test/reports', SurveyReportsComponent);
    await harness.fixture.whenStable();
    listResponses.mockReturnValueOnce(new Promise(() => {}));
    void page.loadReports();
    await harness.fixture.whenStable();
    expect(page.loading()).toBe(true);
    expect(harness.routeNativeElement?.textContent).toContain('Total responses');
    expect(harness.routeNativeElement?.querySelector('.loading-content')).toBeNull();
  });

  it('previews saved questions without sending responses or activating the survey', async () => {
    getSurvey.mockResolvedValue({ ...survey, status: 'draft' });
    await harness.navigateByUrl('/surveys/test/preview');
    await harness.fixture.whenStable();
    const root = harness.routeNativeElement!;
    expect(root.querySelector('main')?.textContent).toContain('Score');
    expect(root.querySelector('app-question-preview')).toBeTruthy();
    expect(root.querySelector('.sub-header a[href$="/publish"]')).toBeTruthy();
    expect(publishSurvey).not.toHaveBeenCalled();
    expect(updateSurvey).not.toHaveBeenCalled();
  });

  it('requires a trigger and activates an app survey without generating a public link', async () => {
    const draft = { ...survey, type: 'app', status: 'draft' };
    getSurvey.mockResolvedValue(draft);
    const page = await harness.navigateByUrl('/surveys/test/publish', SurveyPublishComponent);
    await harness.fixture.whenStable();
    const activate = harness.routeNativeElement!.querySelector<HTMLButtonElement>('.sub-header button')!;
    expect(activate.disabled).toBe(true);
    const configured = { ...draft, triggers: [{ actionClass: { name: 'Visit', id: 'visit' } }] };
    getSurvey.mockResolvedValue(configured);
    await page.loadSurvey();
    await harness.fixture.whenStable();
    expect(activate.disabled).toBe(false);
    updateSurvey.mockResolvedValue({ ...configured, status: 'inProgress' });
    activate.click();
    await harness.fixture.whenStable();
    document.querySelector<HTMLButtonElement>('mat-dialog-actions button:last-child')!.click();
    await vi.waitFor(() => expect(updateSurvey).toHaveBeenCalledWith('test', { status: 'inProgress' }));
    expect(publishSurvey).not.toHaveBeenCalled();
    expect(page.publicUrl()).toBe('');
  });

  it('keeps drafts private until activation is confirmed', async () => {
    getSurvey.mockResolvedValue({ ...survey, status: 'draft' });
    publishSurvey.mockResolvedValue({ data: survey, publicUrl: 'https://example.com/s/test' });
    await harness.navigateByUrl('/surveys/test/publish', SurveyPublishComponent);
    await harness.fixture.whenStable();
    const root = harness.routeNativeElement!;
    expect(root.querySelector('.sub-header h1')?.textContent).toContain(survey.name);
    expect(root.querySelector('[title="Reports"]')).toBeNull();
    const activate = root.querySelector<HTMLButtonElement>('.sub-header button')!;
    activate.click();
    await harness.fixture.whenStable();
    expect(publishSurvey).not.toHaveBeenCalled();
    for (const selector of ['.modal-close mat-icon', 'mat-dialog-actions button']) {
      document.querySelector<HTMLElement>(selector)!.click();
      await vi.waitFor(() => expect(document.querySelector('mat-dialog-actions')).toBeNull());
      expect(publishSurvey).not.toHaveBeenCalled();
      activate.click();
      await harness.fixture.whenStable();
    }
    document.querySelector<HTMLButtonElement>('mat-dialog-actions button:last-child')!.click();
    await harness.fixture.whenStable();
    await vi.waitFor(() => expect(publishSurvey).toHaveBeenCalledExactlyOnceWith('test'));
    await harness.fixture.whenStable();
    expect(root.querySelector('[title="Reports"]')).toBeTruthy();
    expect(root.querySelector<HTMLInputElement>('#survey-link')?.value).toBe(
      'https://example.com/s/test',
    );
  });

  it('explains a missing response action and retries after deployment', async () => {
    listResponses.mockRejectedValueOnce(new ApiError(400, 'Unsupported Formbricks action.'));
    const page = await harness.navigateByUrl('/surveys/test/reports', SurveyReportsComponent);
    await harness.fixture.whenStable();
    expect(page.error()).toContain('Deploy the latest Formbricks function');
    await page.loadReports();
    expect(page.error()).toBe('');
    expect(listResponses).toHaveBeenCalledTimes(2);
  });

  it('does not load responses for a draft even on a direct URL', async () => {
    getSurvey.mockResolvedValue({ ...survey, status: 'draft' });
    await harness.navigateByUrl('/surveys/test/reports');
    await harness.fixture.whenStable();
    expect(listResponses).not.toHaveBeenCalled();
    expect(harness.routeNativeElement?.textContent).toContain('after activation');
  });

  it.each(['inProgress', 'paused', 'completed'])(
    'shows empty reports for %s surveys',
    async (status) => {
      getSurvey.mockResolvedValue({ ...survey, status });
      await harness.navigateByUrl('/surveys/test/reports');
      await harness.fixture.whenStable();
      expect(harness.routeNativeElement?.querySelector('[title="Reports"]')).toBeTruthy();
      expect(harness.routeNativeElement?.textContent).toContain('No responses yet');
    },
  );

  it('keeps text answers in Responses and preserves the original summary numbering', async () => {
    getSurvey.mockResolvedValue({
      ...survey,
      questions: [
        { id: 'comment', type: 'openText', headline: { default: 'Any feedback?' } },
        { ...survey.questions[0], subheader: { default: 'Choose a score' } },
      ],
    });
    listResponses.mockResolvedValue([
      { id: 'a', finished: true, data: { comment: 'Easy to use', q1: 4 } },
    ]);
    await harness.navigateByUrl('/surveys/test/reports', SurveyReportsComponent);
    await harness.fixture.whenStable();
    const root = harness.routeNativeElement!;
    expect(root.textContent).not.toContain('Any feedback?');
    expect(root.textContent).not.toContain('Easy to use');
    expect(root.querySelector('.question-heading')?.textContent).toContain('Q2');
    expect(root.querySelector('.answered + .type-pill')?.textContent).toBe('Rating');
    expect(root.textContent).not.toContain('Choose a score');
    expect(root.querySelector('app-answer-chart + h2')?.textContent).toBe('Question text: Score');
    expect(root.querySelector('h2 + .insight')?.textContent).toContain('Report insight: Average');
    expect(root.querySelector('.sub-header .totals')?.textContent).toContain('Completion rate');
    expect(root.querySelector('.completion')).toBeNull();
    root.querySelector<HTMLButtonElement>('.report-views button:last-child')!.click();
    await harness.fixture.whenStable();
    expect(root.textContent).toContain('Any feedback?');
    expect(root.textContent).toContain('Easy to use');
  });

  it('includes partial responses, zero scores and individual answers across pages', async () => {
    listResponses.mockResolvedValue(
      Array.from({ length: 11 }, (_, i) => ({
        id: String(i),
        finished: i !== 10,
        data: { q1: i === 10 ? 0 : 5 },
      })),
    );
    const page = await harness.navigateByUrl('/surveys/test/reports', SurveyReportsComponent);
    await harness.fixture.whenStable();
    expect(page.completed()).toBe(10);
    expect(page.completionRate()).toBe(91);
    expect(page.summaries()[0].title).toBe('Score');
    expect(page.summaries()[0].bars[0]).toEqual({ label: '0', count: 1, percent: 9 });
    const root = harness.routeNativeElement!;
    expect(root.querySelector('app-answer-chart')).toBeTruthy();
    const toggle = root.querySelector<HTMLButtonElement>('.summary-tools button')!;
    toggle.click();
    await harness.fixture.whenStable();
    expect(root.querySelector('app-answer-chart')).toBeNull();
    const firstRow = root.querySelectorAll('tbody tr:first-child td');
    expect(root.querySelector('thead th:last-child')?.textContent).toBe('Percentage');
    expect(Array.from(firstRow, cell => cell.textContent?.trim())).toEqual(['0', '1', '9%']);
    toggle.click();
    await harness.fixture.whenStable();
    expect(root.querySelector('app-answer-chart')).toBeTruthy();
    root.querySelector<HTMLButtonElement>('.sub-header .report-views button:last-child')!.click();
    await harness.fixture.whenStable();
    expect(root.querySelectorAll('details').length).toBe(10);
    root.querySelector<HTMLButtonElement>('footer button:last-child')!.click();
    await harness.fixture.whenStable();
    expect(root.querySelector('.answer')?.textContent).toBe('0');
  });
});
