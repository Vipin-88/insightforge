import { DatePipe } from '@angular/common';
import { Component, OnInit, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { AuthService } from '../../auth/auth.service';
import { ApiError } from '../../services/api-response.types';
import { SurveyService } from '../survey.service';
import { SurveySummary } from '../survey.types';

@Component({
  selector: 'app-home-page',
  imports: [DatePipe, ReactiveFormsModule, RouterLink, MatButtonModule],
  templateUrl: './home-page.component.html',
})
export class HomePageComponent implements OnInit {
  readonly signingOut = signal(false);
  readonly error = signal('');
  readonly createError = signal('');
  readonly createNotice = signal('');
  readonly showCreateForm = signal(false);
  readonly creatingSurvey = signal(false);
  readonly surveys = signal<SurveySummary[]>([]);
  readonly loadingSurveys = signal(true);
  readonly surveyName = new FormControl('', {
    nonNullable: true,
    validators: [Validators.required, Validators.maxLength(120)],
  });
  readonly surveyType = new FormControl<'link' | 'app'>('link', { nonNullable: true });

  constructor(readonly auth: AuthService, private readonly surveyService: SurveyService, private readonly router: Router) {}

  openSurvey(surveyId: string): void {
    void this.router.navigate(['/surveys', surveyId]);
  }

  ngOnInit(): void {
    void this.loadSurveys();
  }

  async loadSurveys(): Promise<void> {
    this.loadingSurveys.set(true);
    this.error.set('');
    try {
      this.surveys.set(await this.surveyService.listSurveys());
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
    this.showCreateForm.set(true);
  }

  closeCreateForm(): void {
    if (this.creatingSurvey()) return;
    this.showCreateForm.set(false);
    this.createError.set('');
  }

  async submitCreateSurvey(): Promise<void> {
    if (this.creatingSurvey()) return;

    const name = this.surveyName.value.trim();
    this.surveyName.setValue(name);
    if (this.surveyName.invalid) {
      this.surveyName.markAsTouched();
      return;
    }

    const environmentId = this.surveys().find((survey) => survey.environmentId)?.environmentId;
    if (!environmentId) {
      this.createError.set('Formbricks did not return a workspace environment for survey creation.');
      return;
    }

    this.creatingSurvey.set(true);
    this.createError.set('');
    try {
      const created = await this.surveyService.createSurvey({
        environmentId,
        name,
        status: 'draft',
        type: this.surveyType.value,
      });
      this.surveys.update((surveys) => [created, ...surveys.filter((survey) => survey.id !== created.id)]);
      this.surveyName.reset();
      this.surveyType.setValue('link');
      this.showCreateForm.set(false);
      this.createNotice.set(`"${created.name}" was created in Formbricks.`);
    } catch (error) {
      this.createError.set(error instanceof ApiError ? error.message : 'Unable to create the survey. Please try again.');
    } finally {
      this.creatingSurvey.set(false);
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
}
