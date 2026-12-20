import { nextQuestionCode, questionCodeError } from './question-code';
import { CdkScrollable } from '@angular/cdk/scrolling';
import { QuestionPreviewComponent } from './question-preview/question-preview.component';
import { CdkDragDrop, DragDropModule } from '@angular/cdk/drag-drop';
import {
  ChangeDetectionStrategy,
  HostListener,
  ElementRef,
  Component,
  OnInit,
  TemplateRef,
  ViewChild,
  computed,
  inject,
  signal,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { Store } from '@ngrx/store';
import { firstValueFrom } from 'rxjs';
import { SurveyLayoutComponent } from '../../shared/survey-layout/survey-layout.component';
import { ApiError } from '../../services/api-response.types';
import { SurveyService } from '../../surveys/survey.service';
import { plainQuestionText } from '../../surveys/question-content';
import { SurveyQuestion, surveyStatusLabel } from '../../surveys/survey.types';
import { validateSkips } from '../../surveys/skip-logic';
import { SkipRulesComponent } from './skip-rules/skip-rules.component';
import { QuestionTypeBadgeComponent } from './question-type-badge.component';
import { QuestionEditorComponent } from './question-editor/question-editor.component';
import {
  isSupportedQuestionType,
  questionTypes,
  QuestionType,
} from '../../surveys/question-catalog';
import {
  buildQuestionPayload,
  createQuestionDraft,
  QuestionDraft,
  validateQuestionDraft,
} from './question-editor.model';
import {
  designerMessagesCleared,
  designerOpened,
  surveyDesignerFeature,
  surveyLoaded,
  surveyRequestFailed,
  surveySaved,
  surveySaveStarted,
} from './survey-designer.state';

interface ActiveQuestionEditor {
  draft: QuestionDraft;
  isNew: boolean;
  insertionIndex: number;
}

@Component({
  selector: 'app-survey-designer',
  imports: [
    CdkScrollable,
    QuestionPreviewComponent,
    SkipRulesComponent,
    QuestionTypeBadgeComponent,
    DragDropModule,
    NgTemplateOutlet,
    SurveyLayoutComponent,
    MatButtonModule,
    MatDialogModule,
    MatIconModule,
    QuestionEditorComponent,
  ],
  templateUrl: './survey-designer.component.html',
  styleUrl: './survey-designer.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SurveyDesignerComponent implements OnInit {
  private readonly store = inject(Store);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly surveyService = inject(SurveyService);
  private readonly dialog = inject(MatDialog);

  readonly survey = this.store.selectSignal(surveyDesignerFeature.selectSurvey);
  readonly loading = this.store.selectSignal(surveyDesignerFeature.selectLoading);
  readonly saving = this.store.selectSignal(surveyDesignerFeature.selectSaving);
  readonly error = this.store.selectSignal(surveyDesignerFeature.selectError);
  readonly notice = this.store.selectSignal(surveyDesignerFeature.selectNotice);
  readonly questions = computed(() => this.survey()?.questions ?? []);
  readonly surveyStatus = surveyStatusLabel;
  readonly isEditable = computed(() => this.survey()?.status === 'draft');
  readonly activeEditor = signal<ActiveQuestionEditor | null>(null);
  readonly questionLimit = 10;
  readonly limitReached = computed(() => this.questions().length >= this.questionLimit);
  readonly addingDisabled = computed(
    () => this.limitReached() || !!this.activeEditor() || this.saving(),
  );
  readonly codeError = computed(() => {
    const draft = this.activeEditor()?.draft;
    if (!draft || draft.type === 'cta') return '';
    return questionCodeError(draft.code, draft.id, this.questions());
  });
  readonly validationErrors = signal<string[]>([]);
  readonly paletteSearch = signal('');
  readonly filteredQuestionTypes = computed(() =>
    questionTypes.filter((type) =>
      type.label.toLowerCase().includes(this.paletteSearch().toLowerCase()),
    ),
  );

  readonly questionText = plainQuestionText;
  readonly isSupportedQuestion = isSupportedQuestionType;
  readonly preventPaletteDrop = () => false;
  readonly questionToDelete = signal<SurveyQuestion | null>(null);
  @ViewChild('leaveDialog') private leaveDialog!: TemplateRef<unknown>;
  @ViewChild('editorPanel')
  set editorPanel(panel: ElementRef<HTMLElement> | undefined) {
    if (!panel) return;
    requestAnimationFrame(() => panel.nativeElement.scrollIntoView({ block: 'nearest' }));
  }

  readonly expandedIds = signal<string[]>([]);
  private surveyId = '';

  setExpanded(id: string, open: boolean): void {
    this.expandedIds.update(ids => {
      if (!open) return ids.filter(item => item !== id);
      return ids.includes(id) ? ids : [...ids, id];
    });
  }

  ngOnInit(): void {
    this.surveyId = this.route.snapshot.paramMap.get('id') ?? '';
    void this.loadSurvey();
  }

  async loadSurvey(): Promise<void> {
    this.expandedIds.set([]);
    this.store.dispatch(designerOpened());
    try {
      const survey = await this.surveyService.getSurvey(this.surveyId);
      this.store.dispatch(surveyLoaded({ survey }));
    } catch (error) {
      this.showRequestError(error, 'Unable to load this survey.');
    }
  }

  startNewQuestion(type: QuestionType, insertionIndex = this.questions().length): void {
    if (!this.isEditable() || this.addingDisabled()) return;
    this.clearMessages();
    const draft = createQuestionDraft(type);
    if (type !== 'cta') draft.code = nextQuestionCode(this.questions());
    this.activeEditor.set({ draft, isNew: true, insertionIndex });
  }

  startEditingQuestion(question: SurveyQuestion, index: number): void {
    if (
      !this.isEditable() ||
      this.activeEditor() ||
      this.saving() ||
      !isSupportedQuestionType(question.type)
    )
      return;
    this.clearMessages();
    this.setExpanded(question.id, true);
    const draft = createQuestionDraft(question.type, question);
    if (!draft.code && question.type !== 'cta') draft.code = nextQuestionCode(this.questions());
    this.activeEditor.set({
      draft,
      isNew: false,
      insertionIndex: index,
    });
  }

  updateQuestionDraft(draft: QuestionDraft): void {
    this.activeEditor.update((editor) => (editor ? { ...editor, draft } : null));
  }

  cancelQuestionEdit(): void {
    if (this.saving()) return;
    this.activeEditor.set(null);
    this.clearMessages();
  }

  async saveQuestion(): Promise<void> {
    const editor = this.activeEditor();
    if (!editor || this.saving() || !this.isEditable()) return;
    if (editor.isNew && this.limitReached()) return;
    if (this.codeError() || validateQuestionDraft(editor.draft).length) return;

    const questions = [...this.questions()];
    const savedQuestionIndex = questions.findIndex((question) => question.id === editor.draft.id);
    const original = savedQuestionIndex >= 0 ? questions[savedQuestionIndex] : undefined;
    const updatedQuestion = buildQuestionPayload(editor.draft, original);
    if (editor.isNew) questions.splice(editor.insertionIndex, 0, updatedQuestion);
    else if (savedQuestionIndex >= 0) questions[savedQuestionIndex] = updatedQuestion;
    else {
      this.validationErrors.set(['This question no longer exists. Reload the survey.']);
      return;
    }

    if (await this.saveQuestionList(questions)) this.activeEditor.set(null);
  }

  async dropQuestion(event: CdkDragDrop<unknown>): Promise<void> {
    if (!this.isEditable() || this.activeEditor() || this.saving()) return;
    if (!event.isPointerOverContainer) return;
    if (event.previousContainer !== event.container) {
      if (isSupportedQuestionType(event.item.data))
        this.startNewQuestion(event.item.data, event.currentIndex);
      return;
    }
    await this.reorderQuestion(event.previousIndex, event.currentIndex);
  }

  async reorderQuestion(fromIndex: number, toIndex: number): Promise<void> {
    if (!this.isEditable() || this.activeEditor() || this.saving() || fromIndex === toIndex) return;
    const questions = [...this.questions()];
    if (
      fromIndex < 0 ||
      fromIndex >= questions.length ||
      toIndex < 0 ||
      toIndex >= questions.length
    )
      return;
    const [question] = questions.splice(fromIndex, 1);
    questions.splice(toIndex, 0, question);
    await this.saveQuestionList(questions);
  }

  async confirmQuestionDeletion(
    question: SurveyQuestion,
    template: TemplateRef<unknown>,
  ): Promise<void> {
    if (this.saving() || !this.isEditable()) return;
    this.questionToDelete.set(question);
    const confirmed = await firstValueFrom(
      this.dialog
        .open(template, {
          width: '440px',
          maxWidth: 'calc(100vw - 32px)',
          panelClass: 'compact-dialog',
        })
        .afterClosed(),
    );
    if (!confirmed) return;
    const editor = this.activeEditor();
    if (editor?.isNew && editor.draft.id === question.id) {
      this.cancelQuestionEdit();
      return;
    }
    if (this.questions().length <= 1) {
      this.validationErrors.set(['Keep at least one question in the survey.']);
      return;
    }
    if (await this.saveQuestionList(this.questions().filter((item) => item.id !== question.id)))
      this.activeEditor.set(null);
  }

  deleteEditedQuestion(template: TemplateRef<unknown>): void {
    const editor = this.activeEditor();
    if (!editor) return;
    void this.confirmQuestionDeletion(
      { id: editor.draft.id, headline: editor.draft.headline },
      template,
    );
  }

  @HostListener('window:beforeunload', ['$event'])
  warnBeforeReload(event: BeforeUnloadEvent): void {
    if (this.activeEditor() || this.saving()) {
      event.preventDefault();
      event.returnValue = '';
    }
  }

  async canLeavePage(): Promise<boolean> {
    if (this.saving()) return false;
    if (!this.activeEditor()) return true;
    const confirmed = await firstValueFrom(
      this.dialog
        .open(this.leaveDialog, {
          width: '420px',
          maxWidth: 'calc(100vw - 32px)',
          panelClass: 'compact-dialog',
        })
        .afterClosed(),
    );
    return confirmed === true;
  }

  goToPublish(): void {
    if (!this.activeEditor() && !this.saving())
      void this.router.navigate(['/surveys', this.surveyId, 'publish'], { info: this.survey() });
  }

  async saveSkipRules(question: SurveyQuestion): Promise<void> {
    if (this.activeEditor()) return;
    const questions = this.questions().map(item => item.id === question.id ? question : item);
    await this.saveQuestionList(questions);
  }

  private async saveQuestionList(questions: SurveyQuestion[]): Promise<boolean> {
    const survey = this.survey();
    if (!survey || this.saving() || !this.isEditable()) return false;
    const skipError = validateSkips(questions);
    if (skipError) {
      this.showRequestError(null, skipError);
      return false;
    }
    this.store.dispatch(surveySaveStarted());
    try {
      const updatedSurvey = await this.surveyService.updateSurvey(this.surveyId, {
        name: survey.name,
        questions,
      });
      this.store.dispatch(surveySaved({ survey: updatedSurvey }));
      return true;
    } catch (error) {
      this.showRequestError(error, 'Unable to save changes. Please try again.');
      return false;
    }
  }

  private clearMessages(): void {
    this.validationErrors.set([]);
    this.store.dispatch(designerMessagesCleared());
  }

  private showRequestError(error: unknown, fallback: string): void {
    this.store.dispatch(
      surveyRequestFailed({ message: error instanceof ApiError ? error.message : fallback }),
    );
  }
}
