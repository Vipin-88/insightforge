import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { vi } from 'vitest';
import { AuthService } from '../../auth/auth.service';
import { ToastService } from '../../services/toast.service';
import { SurveyService } from '../../surveys/survey.service';
import { SurveyPublishComponent } from './survey-publish.component';

describe('Publish and share a link survey', () => {
  const url = 'https://example.com/s/study';
  const show = vi.fn();
  const writeText = vi.fn();
  let root: HTMLElement;
  let harness: RouterTestingHarness;

  beforeEach(async () => {
    vi.resetAllMocks();
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
    const survey = {
      id: 'study',
      name: 'Customer feedback',
      type: 'link',
      status: 'inProgress',
      questions: [{ id: 'q1' }, { id: 'q2' }],
    };
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: 'surveys/:id/publish', component: SurveyPublishComponent }]),
        { provide: AuthService, useValue: { user: () => null } },
        { provide: ToastService, useValue: { show } },
        {
          provide: SurveyService,
          useValue: { getSurvey: async () => survey, getSurveyLink: async () => url },
        },
      ],
    });
    harness = await RouterTestingHarness.create('/surveys/study/publish');
    await harness.fixture.whenStable();
    root = harness.routeNativeElement!;
  });

  afterEach(() => {
    Reflect.deleteProperty(navigator, 'clipboard');
  });

  it('shows the active survey details and copies the same URL that Open survey uses', async () => {
    const meta = root.querySelector('.survey-meta')!;
    expect(meta.textContent).toContain('In Field');
    expect(meta.textContent).toContain('2 questions');
    expect(meta.querySelector('a')?.getAttribute('href')).toBe('/surveys/study/reports');
    expect(root.querySelector('.link-actions a')?.getAttribute('href')).toBe(url);
    root.querySelector<HTMLButtonElement>('.link-actions button')!.click();
    await harness.fixture.whenStable();
    expect(writeText).toHaveBeenCalledWith(url);
    expect(show).toHaveBeenCalledWith('Survey link copied.', 'success');
  });

  it('keeps the link available for manual copying if clipboard access fails', async () => {
    writeText.mockRejectedValueOnce(new Error('Clipboard disabled'));
    root.querySelector<HTMLButtonElement>('.link-actions button')!.click();
    await harness.fixture.whenStable();
    expect(root.querySelector('.error')?.textContent).toContain('Select and copy');
    expect(root.querySelector<HTMLInputElement>('#survey-link')?.value).toBe(url);
    expect(show).not.toHaveBeenCalled();
  });
});
