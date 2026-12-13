import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  input,
  OnInit,
  output,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { createQuestionForm, QuestionForm } from '../question-form';
import { ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { QuestionDraft, QuestionErrors } from '../question-editor.model';
import { getQuestionTypeLabel } from '../../../surveys/question-catalog';
import { QuestionOptionsComponent } from '../question-options/question-options.component';

@Component({
  selector: 'app-question-editor',
  imports: [ReactiveFormsModule, MatButtonModule, MatIconModule, QuestionOptionsComponent],
  templateUrl: './question-editor.component.html',
  styleUrl: './question-editor.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class QuestionEditorComponent implements OnInit {
  readonly draft = input.required<QuestionDraft>();
  readonly isNew = input(false);
  readonly saving = input(false);
  readonly codeError = input('');
  readonly errors = input<string[]>([]);
  readonly draftChanged = output<QuestionDraft>();
  readonly saveRequested = output<void>();
  readonly cancelRequested = output<void>();
  readonly deleteRequested = output<void>();
  readonly typeLabel = computed(() => getQuestionTypeLabel(this.draft().type));
  readonly ratingRanges = computed(() =>
    this.draft().type === 'csat' ? [5] : this.draft().type === 'ces' ? [5, 7] : [3, 4, 5, 6, 7, 10],
  );

  private readonly destroyRef = inject(DestroyRef);
  form!: QuestionForm;

  submitted = false;

  get fieldErrors(): QuestionErrors {
    return this.submitted ? (this.form.getError('question') ?? {}) : {};
  }

  save(): void {
    this.submitted = true;
    this.form.markAllAsTouched();
    if (this.form.valid && !this.codeError()) this.saveRequested.emit();
  }

  ngOnInit(): void {
    this.form = createQuestionForm(this.draft());
    for (const field of this.form.controls.fields.controls) {
      const { show, placeholder, required } = field.controls;
      const setFieldEnabled = (visible: boolean) => {
        for (const control of [placeholder, required]) {
          if (visible) control.enable({ emitEvent: false });
          else control.disable({ emitEvent: false });
        }
      };
      setFieldEnabled(show.value);
      show.valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(setFieldEnabled);
    }

    this.form.valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => {
      const code = this.form.controls.code;
      const lowercase = code.value.toLowerCase();
      if (code.value !== lowercase) code.setValue(lowercase, { emitEvent: false });
      this.draftChanged.emit(this.form.getRawValue());
    });
  }
}
