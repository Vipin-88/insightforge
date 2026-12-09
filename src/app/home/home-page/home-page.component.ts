import { Component, OnInit, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { AuthService } from '../../auth/auth.service';
import { ApiError } from '../../services/api-response.types';
import { SurveyService } from '../survey.service';
import { SurveySummary } from '../survey.types';

@Component({
  selector: 'app-home-page',
  imports: [MatButtonModule, MatIconModule],
  templateUrl: './home-page.component.html',
})
export class HomePageComponent implements OnInit {
  readonly signingOut = signal(false);
  readonly error = signal('');
  readonly connectionNotice = signal('The secure Formbricks connection is being set up.');
  readonly surveys = signal<SurveySummary[]>([]);
  readonly loadingSurveys = signal(true);

  constructor(readonly auth: AuthService, private readonly surveyService: SurveyService) {}

  ngOnInit(): void {
    void this.loadSurveys();
  }

  async loadSurveys(): Promise<void> {
    this.loadingSurveys.set(true);
    this.error.set('');
    try {
      this.surveys.set(await this.surveyService.listSurveys());
      this.connectionNotice.set('Surveys are provided by your Formbricks workspace.');
    } catch (error) {
      this.error.set(error instanceof ApiError && error.code === 404
        ? 'The secure Formbricks connection has not been deployed yet.'
        : error instanceof ApiError ? error.message : 'Unable to load surveys. Please try again.');
    } finally {
      this.loadingSurveys.set(false);
    }
  }

  createSurvey(): void {
    this.connectionNotice.set('Survey creation will be available after the secure Formbricks connection is configured.');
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
