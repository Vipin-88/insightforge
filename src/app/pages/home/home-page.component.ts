import { MatMenuModule } from '@angular/material/menu';
import { MatIconModule } from '@angular/material/icon';
import { MainHeaderComponent } from '../../shared/main-header/main-header.component';
import { DatePipe, NgTemplateOutlet } from '@angular/common';
import { Component, computed, OnInit, TemplateRef, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { ApiError } from '../../services/api-response.types';
import { buildSurveyDraft } from '../../surveys/survey-draft';
import { SurveyService } from '../../surveys/survey.service';
import {
  canViewReports,
  surveyStatusLabel,
  SurveySummary,
  SurveyChanges,
} from '../../surveys/survey.types';
import { SurveyFilterPipe } from './survey-filter.pipe';

@Component({
  selector: 'app-home-page',
  imports: [
    MatMenuModule,
    MatIconModule,
    MainHeaderComponent,
    DatePipe,
    NgTemplateOutlet,
    ReactiveFormsModule,
    RouterLink,
    MatButtonModule,
    MatDialogModule,
    SurveyFilterPipe,
  ],
  templateUrl: './home-page.component.html',
  styleUrl: './home-page.component.css',
})
export class HomePageComponent implements OnInit {
  readonly canViewReports = canViewReports;
  readonly surveyStatus = surveyStatusLabel;
  readonly error = signal('');
  readonly selectedSurvey = signal<SurveySummary | null>(null);
  readonly actionError = signal('');
  readonly savingAction = signal(false);
  readonly editName = new FormControl('', {
    nonNullable: true,
    validators: [Validators.required, Validators.maxLength(120)],
  });
  private actionDialogRef: MatDialogRef<unknown> | null = null;
  readonly createError = signal('');
  readonly createNotice = signal('');
  readonly creatingSurvey = signal(false);
  readonly tabs = [
    { value: 'all', label: 'All' },
    { value: 'draft', label: 'Drafts' },
    { value: 'active', label: 'In Field' },
  ] as const;
  readonly surveyFilter = signal<'all' | 'draft' | 'active'>('all');
  readonly searchText = signal('');
  readonly surveys = signal<SurveySummary[]>([]);
  readonly newestFirst = signal(true);
  readonly sortedSurveys = computed(() => {
    const direction = this.newestFirst() ? -1 : 1;
    return [...this.surveys()].sort((a, b) => {
      const first = Date.parse(a.updatedAt ?? '');
      const second = Date.parse(b.updatedAt ?? '');
      if (Number.isNaN(first)) return Number.isNaN(second) ? 0 : 1;
      if (Number.isNaN(second)) return -1;
      return direction * (first - second);
    });
  });
  readonly environmentId = signal('');
  readonly loadingSurveys = signal(true);
  readonly surveyName = new FormControl('', {
    nonNullable: true,
    validators: [Validators.required, Validators.maxLength(120)],
  });
  readonly surveyType = new FormControl<'link' | 'app'>('link', { nonNullable: true });
  private createDialogRef: MatDialogRef<unknown> | null = null;

  constructor(
    private readonly surveyService: SurveyService,
    private readonly router: Router,
    private readonly dialog: MatDialog,
  ) {}

  toggleDateSort(): void {
    this.newestFirst.update(value => !value);
  }

  openSurvey(surveyId: string): void {
    const survey = this.surveys().find((item) => item.id === surveyId);
    void this.router.navigate(['/surveys', surveyId, 'edit'], { info: survey });
  }

  openSurveyAction(survey: SurveySummary, template: TemplateRef<unknown>): void {
    this.selectedSurvey.set(survey);
    this.editName.reset(survey.name);
    this.actionError.set('');
    this.actionDialogRef = this.dialog.open(template, {
      width: '440px',
      maxWidth: 'calc(100vw - 32px)',
      panelClass: 'compact-dialog',
    });
  }

  async saveSurveyName(): Promise<void> {
    const survey = this.selectedSurvey();
    this.editName.setValue(this.editName.value.trim());
    if (!survey || this.savingAction()) return;
    if (this.editName.invalid) {
      this.editName.markAsTouched();
      return;
    }
    await this.updateSurvey(survey, { name: this.editName.value });
  }

  canCloseStudy(survey: SurveySummary): boolean {
    return survey.status === 'inProgress' || survey.status === 'paused';
  }

  async closeStudy(): Promise<void> {
    const survey = this.selectedSurvey();
    if (!survey || !this.canCloseStudy(survey) || this.savingAction()) return;
    await this.updateSurvey(survey, { status: 'completed' });
  }

  async togglePause(): Promise<void> {
    const survey = this.selectedSurvey();
    if (!survey || !this.canCloseStudy(survey) || this.savingAction()) return;
    const status = survey.status === 'paused' ? 'inProgress' : 'paused';
    await this.updateSurvey(survey, { status });
  }

  async duplicateSurvey(): Promise<void> {
    const survey = this.selectedSurvey();
    if (!survey || this.savingAction()) return;
    this.savingAction.set(true);
    this.actionError.set('');
    if (this.actionDialogRef) this.actionDialogRef.disableClose = true;
    try {
      const source = await this.surveyService.getSurvey(survey.id);
      if (!source.questions?.length || (source.type !== 'link' && source.type !== 'app')) {
        throw new ApiError(400, 'This survey has no supported questionnaire to copy.');
      }
      const copy = await this.surveyService.createSurvey({
        environmentId:
          source.environmentId ||
          this.environmentId() ||
          (await this.surveyService.getEnvironmentId()),
        name: ('Copy of ' + source.name).slice(0, 120),
        type: source.type,
        status: 'draft',
        questions: source.questions,
      });
      this.surveys.update((items) => [copy, ...items]);
      this.actionDialogRef?.close();
      this.openSurvey(copy.id);
    } catch (error) {
      this.actionError.set(
        error instanceof ApiError ? error.message : 'Could not duplicate this survey.',
      );
    } finally {
      this.savingAction.set(false);
      if (this.actionDialogRef) this.actionDialogRef.disableClose = false;
    }
  }

  private async updateSurvey(survey: SurveySummary, changes: SurveyChanges): Promise<void> {
    this.savingAction.set(true);
    this.actionError.set('');
    if (this.actionDialogRef) this.actionDialogRef.disableClose = true;
    try {
      const updated = await this.surveyService.updateSurvey(survey.id, changes);
      this.surveys.update((items) =>
        items.map((item) => (item.id === updated.id ? updated : item)),
      );
      this.actionDialogRef?.close();
    } catch (error) {
      this.actionError.set(
        error instanceof ApiError
          ? error.message
          : 'Unable to update the survey. Please try again.',
      );
    } finally {
      this.savingAction.set(false);
      if (this.actionDialogRef) this.actionDialogRef.disableClose = false;
    }
  }

  async deleteSurvey(): Promise<void> {
    const survey = this.selectedSurvey();
    if (!survey || this.savingAction()) return;
    this.savingAction.set(true);
    this.actionError.set('');
    if (this.actionDialogRef) this.actionDialogRef.disableClose = true;
    try {
      await this.surveyService.deleteSurvey(survey.id);
      this.surveys.update((items) => items.filter((item) => item.id !== survey.id));
      this.actionDialogRef?.close();
    } catch (error) {
      this.actionError.set(
        error instanceof ApiError
          ? error.message
          : 'Unable to delete the survey. Please try again.',
      );
    } finally {
      this.savingAction.set(false);
      if (this.actionDialogRef) this.actionDialogRef.disableClose = false;
    }
  }

  surveyCount(filter: 'all' | 'draft' | 'active'): number {
    if (filter === 'all') return this.surveys().length;
    return this.surveys().filter((survey) => {
      const status = survey.status?.toLowerCase();
      return filter === 'draft' ? status === 'draft' : status === 'inprogress';
    }).length;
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
      this.error.set(
        error instanceof ApiError && error.code === 404
          ? 'The secure Formbricks connection has not been deployed yet.'
          : error instanceof ApiError
            ? error.message
            : 'Unable to load surveys. Please try again.',
      );
    } finally {
      this.loadingSurveys.set(false);
    }
  }

  openCreateForm(template: TemplateRef<unknown>): void {
    this.createError.set('');
    this.createNotice.set('');
    this.surveyName.reset('');
    this.surveyType.reset('link');
    this.createDialogRef = this.dialog.open(template, {
      width: '480px',
      maxWidth: 'calc(100vw - 32px)',
      panelClass: 'compact-dialog',
      autoFocus: '#survey-name',
    });
  }

  handleCreateSurveySubmit(event: SubmitEvent): void {
    event.preventDefault();
    void this.submitCreateSurvey();
  }

  async submitCreateSurvey(): Promise<void> {
    if (this.creatingSurvey()) return;

    const name = this.surveyName.value.trim();
    this.surveyName.setValue(name);
    if (this.surveyName.invalid) {
      this.surveyName.markAsTouched();
      return;
    }

    this.creatingSurvey.set(true);
    this.createError.set('');
    this.createNotice.set('');
    let created: SurveySummary;
    try {
      let environmentId = this.environmentId();
      if (!environmentId) {
        environmentId = await this.surveyService.getEnvironmentId();
        this.environmentId.set(environmentId);
      }
      const draft = buildSurveyDraft(environmentId, name, this.surveyType.value);
      created = await this.surveyService.createSurvey(draft);
      this.surveys.update((surveys) => [
        created,
        ...surveys.filter((survey) => survey.id !== created.id),
      ]);
      this.surveyFilter.set('all');
      this.searchText.set('');
      this.createDialogRef?.close();
      this.createDialogRef = null;
    } catch (error) {
      this.createError.set(
        error instanceof ApiError && (error.code === 401 || error.code === 403)
          ? 'Formbricks did not allow this action. Check that the API key has Write access to this workspace.'
          : error instanceof ApiError
            ? error.message
            : 'Unable to create the survey. Please try again.',
      );
      return;
    } finally {
      this.creatingSurvey.set(false);
    }
    this.createNotice.set('Survey created. Opening Survey Designer...');
    const navigated = await this.router.navigate(['/surveys', created.id, 'edit'], {
      info: created,
    });
    if (!navigated)
      this.createNotice.set('Survey created. Open it from the survey list to continue.');
  }
}
