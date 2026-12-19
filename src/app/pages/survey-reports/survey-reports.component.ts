import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  OnInit,
  signal,
} from '@angular/core';
import { DatePipe, NgTemplateOutlet } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { SurveyLayoutComponent } from '../../shared/survey-layout/survey-layout.component';
import { ApiError } from '../../services/api-response.types';
import { SurveyService } from '../../surveys/survey.service';
import { canViewReports, SurveyDetails, SurveyResponse } from '../../surveys/survey.types';
import { responseAnswers, summarizeQuestion } from './report.model';
import { AnswerChartComponent } from './answer-chart.component';
import { downloadCsv, responseCsv, summaryCsv } from './report-export';

@Component({
  selector: 'app-survey-reports',
  imports: [
    AnswerChartComponent,
    SurveyLayoutComponent,
    DatePipe,
    NgTemplateOutlet,
    RouterLink,
    MatButtonModule,
    MatIconModule,
  ],
  templateUrl: './survey-reports.component.html',
  styleUrl: './survey-reports.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SurveyReportsComponent implements OnInit {
  private readonly service = inject(SurveyService);
  private readonly surveyId = inject(ActivatedRoute).snapshot.paramMap.get('id') ?? '';
  readonly survey = signal<SurveyDetails | null>(null);
  readonly responses = signal<SurveyResponse[]>([]);
  readonly hasResults = signal(false);
  readonly loading = signal(false);
  readonly error = signal('');
  readonly tab = signal<'summary' | 'responses'>('summary');
  readonly showTables = signal(false);
  readonly page = signal(0);
  readonly pageSize = 10;
  readonly canViewReports = canViewReports;
  readonly total = computed(() => this.responses().length);
  readonly completed = computed(() => this.responses().filter((item) => item.finished).length);
  readonly completionRate = computed(() =>
    this.total() ? Math.round((this.completed() * 100) / this.total()) : 0,
  );
  readonly summaries = computed(() =>
    (this.survey()?.questions ?? [])
      .map((question, index) => ({ question, number: index + 1 }))
      .filter(({ question }) => question.type !== 'openText')
      .map(({ question, number }) => ({
        number,
        ...summarizeQuestion(question, this.responses()),
      })),
  );
  readonly hasTables = computed(() =>
    this.summaries().some(question => question.bars.length > 0 || question.rows.length > 0),
  );
  readonly visibleResponses = computed(() => {
    const start = this.page() * this.pageSize;
    return this.responses()
      .slice(start, start + this.pageSize)
      .map((item) => ({
        ...item,
        answers: responseAnswers(item, this.survey()?.questions ?? []),
      }));
  });

  canChart(question: ReturnType<typeof summarizeQuestion>): boolean {
    return question.bars.length > 1 && question.pictures.size === 0 &&
      question.bars.every(bar => bar.label.length <= 24);
  }

  exportReport(): void {
    const survey = this.survey();
    if (!survey || !this.total()) return;
    const csv = this.tab() === 'summary'
      ? summaryCsv(this.summaries(), this.total(), this.completed())
      : responseCsv(this.responses(), survey.questions ?? []);
    downloadCsv(survey.name + '-' + this.tab(), csv);
  }

  jumpToQuestion(select: HTMLSelectElement): void {
    document.getElementById(select.value)?.scrollIntoView({ block: 'start' });
    select.selectedIndex = 0;
  }

  ngOnInit(): void {
    void this.loadReports();
  }

  async loadReports(): Promise<void> {
    if (this.loading()) return;
    this.loading.set(true);
    this.error.set('');
    try {
      const survey = await this.service.getSurvey(this.surveyId);
      if (!this.hasResults()) this.survey.set(survey);
      const responses = canViewReports(survey) ? await this.service.listResponses(survey.id) : [];
      this.survey.set(survey);
      this.responses.set(responses);
      this.hasResults.set(true);
      const lastPage = Math.max(0, Math.ceil(responses.length / this.pageSize) - 1);
      this.page.update((page) => Math.min(page, lastPage));
    } catch (error) {
      if (error instanceof ApiError && (error.code === 401 || error.code === 403)) {
        this.responses.set([]);
        this.hasResults.set(false);
      }
      if (error instanceof ApiError && error.code === 401) {
        this.error.set('Your session may have expired. Sign in again to view reports.');
      } else if (error instanceof ApiError && error.code === 403) {
        this.error.set('You do not have access to these responses.');
      } else if (
        error instanceof ApiError &&
        error.message.includes('Unsupported Formbricks action')
      ) {
        this.error.set(
          'The deployed Supabase function does not support reports. Deploy the latest Formbricks function, then try again.',
        );
      } else if (error instanceof ApiError) {
        this.error.set('Could not load reports (' + error.code + '). ' + error.message);
      } else {
        this.error.set('Could not load reports. Check the Formbricks connection and try again.');
      }
    } finally {
      this.loading.set(false);
    }
  }
}
