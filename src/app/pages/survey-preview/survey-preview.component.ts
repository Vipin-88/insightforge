import { Component, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { SurveyLayoutComponent } from '../../shared/survey-layout/survey-layout.component';
import { SurveyService } from '../../surveys/survey.service';
import { SurveyDetails } from '../../surveys/survey.types';
import { plainQuestionText } from '../../surveys/question-content';
import { describeSkips } from '../../surveys/skip-logic';
import { QuestionPreviewComponent } from '../survey-designer/question-preview/question-preview.component';

@Component({
  selector: 'app-survey-preview',
  imports: [SurveyLayoutComponent, RouterLink, MatButtonModule, QuestionPreviewComponent],
  templateUrl: './survey-preview.component.html',
})
export class SurveyPreviewComponent implements OnInit {
  private readonly service = inject(SurveyService);
  private readonly id = inject(ActivatedRoute).snapshot.paramMap.get('id')!;
  readonly survey = signal<SurveyDetails | null>(null);
  readonly loading = signal(true);
  readonly text = plainQuestionText;
  readonly describeSkips = describeSkips;

  async ngOnInit(): Promise<void> {
    await this.loadSurvey();
  }

  async loadSurvey(): Promise<void> {
    this.loading.set(true);
    try {
      this.survey.set(await this.service.getSurvey(this.id));
    } catch {
      this.survey.set(null);
    } finally {
      this.loading.set(false);
    }
  }
}
