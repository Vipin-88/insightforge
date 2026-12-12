import { MainHeaderComponent } from '../../shared/main-header/main-header.component';
import { Component, OnInit, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { ApiError } from '../../services/api-response.types';
import { SurveyService } from '../survey.service';
import { SurveyDetails, SurveyQuestion } from '../survey.types';

interface EditableQuestion {
  id: string;
  type: string;
  headline: string;
  required: boolean;
}

@Component({
  selector: 'app-survey-designer',
  imports: [MainHeaderComponent, RouterLink, MatButtonModule],
  templateUrl: './survey-designer.component.html',
})
export class SurveyDesignerComponent implements OnInit {
  readonly survey = signal<SurveyDetails | null>(null);
  readonly name = signal('');
  readonly questions = signal<EditableQuestion[]>([]);
  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly dirty = signal(false);
  readonly error = signal('');
  readonly notice = signal('');
  surveyId = '';

  constructor(private readonly route: ActivatedRoute, private readonly surveyService: SurveyService, private readonly router: Router) {}

  ngOnInit(): void {
    this.surveyId = this.route.snapshot.paramMap.get('id') ?? '';
    void this.loadSurvey();
  }

  async loadSurvey(): Promise<void> {
    this.loading.set(true);
    this.error.set('');
    try {
      const survey = await this.surveyService.getSurvey(this.surveyId);
      this.survey.set(survey);
      this.name.set(survey.name);
      this.questions.set((survey.questions ?? []).map((question) => this.toEditableQuestion(question)));
      this.dirty.set(false);
      this.notice.set('');
    } catch (error) {
      this.error.set(error instanceof ApiError ? error.message : 'Unable to load this survey. Please try again.');
    } finally {
      this.loading.set(false);
    }
  }

  updateName(value: string): void {
    this.name.set(value);
    this.markChanged();
  }

  updateQuestion(index: number, changes: Partial<EditableQuestion>): void {
    this.questions.update((questions) => questions.map((question, position) =>
      position === index ? { ...question, ...changes } : question));
    this.markChanged();
  }

  addQuestion(): void {
    const id = `q${crypto.randomUUID().replaceAll('-', '').toLowerCase().slice(0, 23)}`;
    this.questions.update((questions) => [...questions, { id, type: 'openText', headline: '', required: false }]);
    this.markChanged();
  }

  removeQuestion(index: number): void {
    this.questions.update((questions) => questions.filter((_, position) => position !== index));
    this.markChanged();
  }

  moveQuestion(index: number, offset: -1 | 1): void {
    const target = index + offset;
    const questions = [...this.questions()];
    if (target < 0 || target >= questions.length) return;
    [questions[index], questions[target]] = [questions[target], questions[index]];
    this.questions.set(questions);
    this.markChanged();
  }

  async save(): Promise<void> {
    if (!this.isDraft() || this.saving() || !this.dirty()) return;
    const name = this.name().trim();
    if (!name) {
      this.error.set('Enter a survey name before saving.');
      return;
    }
    if (this.questions().some((question) => !question.headline.trim())) {
      this.error.set('Add question text to every question before saving.');
      return;
    }

    this.saving.set(true);
    this.error.set('');
    this.notice.set('');
    try {
      const existingQuestions = this.survey()?.questions ?? [];
      const questions = this.questions().map((question) => {
        const existing = existingQuestions.find((item) => item.id === question.id);
        const originalHeadline = existing?.headline;
        return {
          ...(existing ?? {}),
          id: question.id,
          type: question.type,
          headline: this.withUpdatedHeadline(originalHeadline, question.headline.trim()),
          required: question.required,
        };
      });
      const updated = await this.surveyService.updateSurvey(this.surveyId, { name, questions });
      this.survey.set(updated);
      this.name.set(updated.name);
      this.questions.set((updated.questions ?? []).map((question) => this.toEditableQuestion(question)));
      this.dirty.set(false);
      this.notice.set('Changes saved to Formbricks.');
    } catch (error) {
      this.error.set(error instanceof ApiError ? error.message : 'Unable to save changes. Please try again.');
    } finally {
      this.saving.set(false);
    }
  }

  isDraft(): boolean {
    return this.survey()?.status?.toLowerCase() === 'draft';
  }

  goToPublish(): void {
    if (this.dirty()) {
      this.error.set('Save your changes before publishing.');
      return;
    }
    void this.router.navigate(['/surveys', this.surveyId, 'publish']);
  }

  private markChanged(): void {
    this.dirty.set(true);
    this.error.set('');
    this.notice.set('');
  }

  private toEditableQuestion(question: SurveyQuestion): EditableQuestion {
    const headline = question.headline;
    const value = typeof headline === 'string'
      ? headline
      : headline && typeof headline === 'object'
        ? Object.values(headline).find((text) => text.trim()) ?? ''
        : '';

    return {
      id: question.id,
      type: question.type ?? 'openText',
      headline: this.toPlainText(value),
      required: question.required ?? false,
    };
  }

  private toPlainText(value: string): string {
    if (!value.includes('<')) return value;
    return new DOMParser().parseFromString(value, 'text/html').body.textContent?.trim() ?? value;
  }

  private withUpdatedHeadline(original: SurveyQuestion['headline'], value: string): SurveyQuestion['headline'] {
    if (original && typeof original === 'object') {
      const language = Object.hasOwn(original, 'default') ? 'default' : Object.keys(original)[0] ?? 'default';
      return { ...original, [language]: value };
    }
    return value;
  }
}
