import { DatePipe } from '@angular/common';
import { Component, OnInit, TemplateRef, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { AuthService } from '../../auth/auth.service';
import { ApiError } from '../../services/api-response.types';
import { SurveyService } from '../survey.service';
import { SurveySummary } from '../survey.types';
import { SurveyFilterPipe } from '../survey-filter.pipe';

@Component({
  selector: 'app-home-page',
  imports: [DatePipe, ReactiveFormsModule, RouterLink, MatButtonModule, MatDialogModule, MatIconModule, SurveyFilterPipe],
  templateUrl: './home-page.component.html',
  styleUrl: './home-page.component.css',
})
export class HomePageComponent implements OnInit {
  readonly signingOut = signal(false);
  readonly error = signal('');
  readonly createError = signal('');
  readonly createNotice = signal('');
  readonly showCreateForm = signal(false);
  readonly creatingSurvey = signal(false);
  readonly surveyFilter = signal<'all' | 'draft' | 'active'>('all');
  readonly searchText = signal('');
  readonly surveys = signal<SurveySummary[]>([]);
  readonly environmentId = signal('');
  readonly loadingSurveys = signal(true);
  readonly surveyName = new FormControl('', {
    nonNullable: true,
    validators: [Validators.required, Validators.maxLength(120)],
  });
  readonly firstQuestion = new FormControl('', {
    nonNullable: true,
    validators: [Validators.required, Validators.maxLength(2000)],
  });

  constructor(
    readonly auth: AuthService,
    private readonly surveyService: SurveyService,
    private readonly router: Router,
    private readonly dialog: MatDialog,
  ) {}

  openSurvey(surveyId: string): void {
    void this.router.navigate(['/surveys', surveyId]);
  }

  surveyCount(filter: 'all' | 'draft' | 'active'): number {
    if (filter === 'all') return this.surveys().length;
    return this.surveys().filter((survey) => {
      const status = survey.status?.toLowerCase();
      return filter === 'draft' ? status === 'draft' : status === 'inprogress';
    }).length;
  }

  surveyStatus(status?: string): string {
    switch (status?.toLowerCase()) {
      case 'draft': return 'Draft';
      case 'inprogress': return 'In progress';
      case 'paused': return 'Paused';
      case 'completed': return 'Completed';
      default: return status || 'Unknown';
    }
  }

  ngOnInit(): void {
    void this.loadSurveys();
  }

  async loadSurveys(): Promise<void> {
    this.loadingSurveys.set(true);
    this.error.set('');
    this.environmentId.set('');
    try {
      const surveys = await this.surveyService.listSurveys();
      this.surveys.set(surveys);
      const environmentId = surveys.find((survey) => survey.environmentId)?.environmentId;
      if (environmentId) {
        this.environmentId.set(environmentId);
      } else {
        try {
          this.environmentId.set(await this.surveyService.getEnvironmentId());
        } catch {
          this.environmentId.set('');
        }
      }
    } catch (error) {
      this.error.set(error instanceof ApiError && error.code === 404
        ? 'The secure Formbricks connection has not been deployed yet.'
        : error instanceof ApiError ? error.message : 'Unable to load surveys. Please try again.');
    } finally {
      this.loadingSurveys.set(false);
    }
  }

  openCreateForm(): void {
    this.createError.set('');
    this.createNotice.set('');
    this.surveyName.reset('');
    this.firstQuestion.reset('');
    this.showCreateForm.set(true);
  }

  handleCreateSurveySubmit(event: SubmitEvent): void {
    event.preventDefault();
    void this.submitCreateSurvey();
  }

  closeCreateForm(): void {
    if (this.creatingSurvey()) return;
    this.showCreateForm.set(false);
    this.createError.set('');
  }

  async submitCreateSurvey(): Promise<void> {
    if (this.creatingSurvey()) return;

    const name = this.surveyName.value.trim();
    const firstQuestion = this.firstQuestion.value.trim();
    this.surveyName.setValue(name);
    this.firstQuestion.setValue(firstQuestion);
    if (this.surveyName.invalid || this.firstQuestion.invalid) {
      this.surveyName.markAsTouched();
      this.firstQuestion.markAsTouched();
      return;
    }

    this.creatingSurvey.set(true);
    this.createError.set('');
    this.createNotice.set('');
    let createdSurveyId = '';
    try {
      let environmentId = this.environmentId();
      if (!environmentId) {
        environmentId = await this.surveyService.getEnvironmentId();
        this.environmentId.set(environmentId);
      }
      const created = await this.surveyService.createSurvey({
        environmentId,
        name,
        status: 'draft',
        type: 'link',
        questions: [{
          id: `q${crypto.randomUUID().replaceAll('-', '').toLowerCase().slice(0, 23)}`,
          type: 'openText',
          headline: { default: firstQuestion },
          subheader: { default: '' },
          placeholder: { default: 'Type your answer here...' },
          inputType: 'text',
          required: false,
        }],
      });
      createdSurveyId = created.id;
      this.surveys.update((surveys) => [created, ...surveys.filter((survey) => survey.id !== created.id)]);
      this.surveyFilter.set('all');
      this.searchText.set('');
      this.showCreateForm.set(false);
    } catch (error) {
      this.createError.set(error instanceof ApiError && (error.code === 401 || error.code === 403)
        ? 'Formbricks did not allow this action. Check that the API key has Write access to this workspace.'
        : error instanceof ApiError ? error.message : 'Unable to create the survey. Please try again.');
    } finally {
      this.creatingSurvey.set(false);
    }
    if (createdSurveyId) {
      this.createNotice.set('Survey created. Opening Survey Designer...');
      const navigated = await this.router.navigate(['/surveys', createdSurveyId, 'edit']);
      if (!navigated) this.createNotice.set('Survey created. Open it from the survey list to continue.');
    }
  }

  async signOut(): Promise<void> {
    if (this.signingOut()) return;
    this.signingOut.set(true);
    this.error.set('');
    try {
      await this.auth.signOut();
    } catch (error) {
      this.error.set(error instanceof ApiError ? error.message : 'Unable to sign out. Please try again.');
    } finally {
      this.signingOut.set(false);
    }
  }

  confirmSignOut(template: TemplateRef<unknown>): void {
    if (this.signingOut()) return;

    this.dialog.open(template, {
      width: '360px',
      maxWidth: 'calc(100vw - 32px)',
      panelClass: 'compact-dialog',
    }).afterClosed().subscribe((confirmed: boolean | undefined) => {
      if (confirmed) void this.signOut();
    });
  }
}
