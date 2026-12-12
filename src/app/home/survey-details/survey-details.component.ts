import { MainHeaderComponent } from '../../shared/main-header/main-header.component';
import { DatePipe } from '@angular/common';
import { Component, OnInit, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { ApiError } from '../../services/api-response.types';
import { SurveyService } from '../survey.service';
import { SurveyDetails, SurveyQuestion } from '../survey.types';

@Component({
  selector: 'app-survey-details',
  imports: [MainHeaderComponent, DatePipe, RouterLink, MatButtonModule],
  templateUrl: './survey-details.component.html',
})
export class SurveyDetailsComponent implements OnInit {
  readonly survey = signal<SurveyDetails | null>(null);
  readonly loading = signal(true);
  readonly error = signal('');
  private surveyId = '';

  constructor(private readonly route: ActivatedRoute, private readonly surveyService: SurveyService) {}

  ngOnInit(): void {
    this.surveyId = this.route.snapshot.paramMap.get('id') ?? '';
    void this.loadSurvey();
  }

  async loadSurvey(): Promise<void> {
    this.loading.set(true);
    this.error.set('');
    try {
      this.survey.set(await this.surveyService.getSurvey(this.surveyId));
    } catch (error) {
      this.error.set(error instanceof ApiError ? error.message : 'Unable to load this survey. Please try again.');
    } finally {
      this.loading.set(false);
    }
  }

  questionHeadline(question: SurveyQuestion): string {
    const headline = question.headline;
    if (typeof headline === 'string') return headline;
    if (headline && typeof headline === 'object') return Object.values(headline).find((value) => value.trim()) ?? 'Untitled question';
    return 'Untitled question';
  }
}
