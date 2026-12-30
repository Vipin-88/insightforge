import { SurveyLayoutComponent } from '../../shared/survey-layout/survey-layout.component';
import { Component, inject, OnInit, signal, TemplateRef } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { firstValueFrom } from 'rxjs';
import { ToastService } from '../../services/toast.service';
import { ApiError } from '../../services/api-response.types';
import { SurveyService } from '../../surveys/survey.service';
import { SurveyDetails } from '../../surveys/survey.types';

@Component({
  selector: 'app-survey-publish',
  imports: [SurveyLayoutComponent, RouterLink, MatButtonModule, MatIconModule, MatDialogModule],
  styleUrl: './survey-publish.component.css',
  templateUrl: './survey-publish.component.html',
})
export class SurveyPublishComponent implements OnInit {
  readonly survey = signal<SurveyDetails | null>(null);
  readonly publicUrl = signal('');
  readonly loading = signal(true);
  readonly publishing = signal(false);
  readonly copying = signal(false);
  readonly error = signal('');
  private readonly dialog = inject(MatDialog);
  private readonly toast = inject(ToastService);
  surveyId = '';

  constructor(
    private readonly route: ActivatedRoute,
    private readonly surveyService: SurveyService,
  ) {}

  ngOnInit(): void {
    this.surveyId = this.route.snapshot.paramMap.get('id') ?? '';
    void this.loadSurvey();
  }

  async loadSurvey(): Promise<void> {
    if (this.publishing()) return;
    this.loading.set(true);
    this.error.set('');
    try {
      const survey = await this.surveyService.getSurvey(this.surveyId);
      this.survey.set(survey);
      if (survey.type === 'link' && this.isPublished())
        this.publicUrl.set(await this.surveyService.getSurveyLink(this.surveyId));
    } catch (error) {
      this.error.set(
        error instanceof ApiError ? error.message : 'Unable to load this survey. Please try again.',
      );
    } finally {
      this.loading.set(false);
    }
  }

  async confirmActivation(template: TemplateRef<unknown>): Promise<void> {
    if (this.publishing() || this.loading() || !this.isDraft()) return;
    const dialog = this.dialog.open(template, { panelClass: 'compact-dialog', width: '440px' });
    const confirmed = await firstValueFrom(dialog.afterClosed());
    if (confirmed === true) await this.publish();
  }

  private async publish(): Promise<void> {
    const survey = this.survey();
    if (!survey || !this.isDraft() || this.publishing()) return;
    if (survey.type !== 'link' && survey.type !== 'app') {
      this.error.set('This survey type cannot be activated here.');
      return;
    }
    if (survey.type === 'app' && !survey.triggers?.length) {
      this.error.set('Choose a trigger in Formbricks and refresh this survey before activation.');
      return;
    }
    if (!survey.questions?.length) {
      this.error.set('Add at least one question before publishing.');
      return;
    }

    this.publishing.set(true);
    this.error.set('');
    try {
      if (survey.type === 'app') {
        const published = await this.surveyService.updateSurvey(this.surveyId, {
          status: 'inProgress',
        });
        this.survey.set(published);
        this.toast.show('In-app survey activated.', 'success');
        return;
      }
      const published = await this.surveyService.publishSurvey(this.surveyId);
      this.survey.set(published.data);
      this.publicUrl.set(published.publicUrl);
      this.toast.show('Survey activated. Your link is ready to share.', 'success');
    } catch (error) {
      this.error.set(
        error instanceof ApiError && (error.code === 401 || error.code === 403)
          ? 'Formbricks did not allow publishing. Check that the API key has Write access to this workspace.'
          : error instanceof ApiError
            ? error.message
            : 'Unable to publish the survey. Please try again.',
      );
    } finally {
      this.publishing.set(false);
    }
  }

  async copyLink(): Promise<void> {
    const link = this.publicUrl();
    if (!link || this.copying()) return;
    this.copying.set(true);
    this.error.set('');
    try {
      await navigator.clipboard.writeText(link);
      this.toast.show('Survey link copied.', 'success');
    } catch {
      this.error.set('Could not copy the link. Select and copy it from the box.');
    } finally {
      this.copying.set(false);
    }
  }

  isDraft(): boolean {
    return this.survey()?.status?.toLowerCase() === 'draft';
  }

  isPublished(): boolean {
    return this.survey()?.status?.toLowerCase() === 'inprogress';
  }
}
