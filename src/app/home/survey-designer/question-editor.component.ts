import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { QuestionDraft } from './question-editor.model';
import { getQuestionTypeLabel } from './question-catalog';
import { QuestionOptionsComponent } from './question-options.component';

@Component({
  selector: 'app-question-editor',
  imports: [FormsModule, MatButtonModule, MatIconModule, QuestionOptionsComponent],
  templateUrl: './question-editor.component.html',
  styleUrl: './question-editor.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class QuestionEditorComponent {
  readonly draft = input.required<QuestionDraft>();
  readonly isNew = input(false);
  readonly saving = input(false);
  readonly errors = input<string[]>([]);
  readonly draftChanged = output<QuestionDraft>();
  readonly saveRequested = output<void>();
  readonly cancelRequested = output<void>();
  readonly deleteRequested = output<void>();
  readonly typeLabel = computed(() => getQuestionTypeLabel(this.draft().type));
  readonly ratingRanges = computed(() =>
    this.draft().type === 'csat' ? [5] : this.draft().type === 'ces' ? [5, 7] : [3, 4, 5, 6, 7, 10],
  );

  updateField<Key extends keyof QuestionDraft>(field: Key, value: QuestionDraft[Key]): void {
    this.draftChanged.emit({ ...this.draft(), [field]: value });
  }
  updateContactField(
    key: string,
    field: 'show' | 'required' | 'placeholder',
    value: boolean | string,
  ): void {
    this.updateField(
      'fields',
      this.draft().fields.map((item) => (item.key === key ? { ...item, [field]: value } : item)),
    );
  }
}
