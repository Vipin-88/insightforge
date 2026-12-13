import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { SurveyQuestion } from '../survey.types';
import { createQuestionDraft, isHttpUrl, plainQuestionText } from './question-editor.model';
import { isSupportedQuestionType } from './question-catalog';

@Component({
  selector: 'app-question-preview',
  imports: [MatIconModule],
  templateUrl: './question-preview.component.html',
  styleUrl: './question-preview.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class QuestionPreviewComponent {
  readonly question = input.required<SurveyQuestion>();
  readonly draft = computed(() => {
    const question = this.question();
    return isSupportedQuestionType(question.type)
      ? createQuestionDraft(question.type, question)
      : null;
  });
  readonly scaleValues = computed(() => {
    const draft = this.draft();
    const length = draft?.type === 'nps' ? 11 : (draft?.range ?? 5);
    return Array.from({ length }, (_, index) => (draft?.type === 'nps' ? index : index + 1));
  });
  readonly plainText = plainQuestionText;
  readonly isImageUrl = isHttpUrl;
}
