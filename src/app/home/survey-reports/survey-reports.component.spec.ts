import { ApiError } from '../../services/api-response.types';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { vi } from 'vitest';
import { AuthService } from '../../auth/auth.service';
import { ToastService } from '../../services/toast.service';
import { SupabaseService } from '../../services/supabase.service';
import { SurveyPublishComponent } from '../survey-publish/survey-publish.component';
import { SurveyService } from '../survey.service';
import { SurveyReportsComponent } from './survey-reports.component';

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
  const listResponses = vi.fn();
  let harness: RouterTestingHarness;

  beforeEach(async () => {
    vi.resetAllMocks();
    getSurvey.mockResolvedValue(survey);
    listResponses.mockResolvedValue([]);
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: 'surveys/:id/reports', component: SurveyReportsComponent },
          { path: 'surveys/:id/publish', component: SurveyPublishComponent },
        ]),
        { provide: AuthService, useValue: { user: () => null } },
        { provide: ToastService, useValue: { show: vi.fn() } },
        { provide: SurveyService, useValue: { getSurvey, publishSurvey, listResponses } },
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
    harness.routeNativeElement!.querySelector<HTMLAnchorElement>('nav a[href$="/publish"]')!.click();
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
    expect(page.summaries()[0].bars[1]).toEqual({ label: '0', count: 1, percent: 9 });
    const root = harness.routeNativeElement!;
    root.querySelector<HTMLButtonElement>('.sub-header .report-views button:last-child')!.click();
    await harness.fixture.whenStable();
    expect(root.querySelectorAll('details').length).toBe(10);
    root.querySelector<HTMLButtonElement>('footer button:last-child')!.click();
    await harness.fixture.whenStable();
    expect(root.querySelector('.answer')?.textContent).toBe('0');
  });
});

it('uses the response offset and ignores duplicates across Formbricks pages', async () => {
  const invoke = vi
    .fn()
    .mockResolvedValueOnce({ data: { data: [{ id: 'a' }, { id: 'b' }], hasMore: true } })
    .mockResolvedValueOnce({ data: { data: [{ id: 'b' }, { id: 'c' }], hasMore: false } });
  TestBed.configureTestingModule({
    providers: [
      { provide: SupabaseService, useValue: { getClient: () => ({ functions: { invoke } }) } },
    ],
  });
  const responses = await TestBed.inject(SurveyService).listResponses('test');
  expect(invoke).toHaveBeenLastCalledWith('Formbricks', {
    body: { action: 'list-responses', surveyId: 'test', skip: 2 },
  });
  expect(responses.map((item) => item.id)).toEqual(['a', 'b', 'c']);
});
