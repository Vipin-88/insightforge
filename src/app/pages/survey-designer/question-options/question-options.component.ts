import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { isHttpUrl } from '../../../surveys/question-content';
import { createChoice, maxOptions, QuestionErrors } from '../question-editor.model';
import { ToastService } from '../../../services/toast.service';
import { ChoiceArray, createChoiceForm } from '../question-form';

@Component({
  selector: 'app-question-options',
  imports: [ReactiveFormsModule, MatButtonModule, MatIconModule],
  templateUrl: './question-options.component.html',
  styleUrl: './question-options.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class QuestionOptionsComponent {
  readonly choices = input.required<ChoiceArray>();
  readonly group = input<'choices' | 'rows' | 'columns'>('choices');
  readonly errors = input<QuestionErrors>({});
  readonly label = input('Choice');
  readonly pictures = input(false);
  readonly minimum = input(2);
  private readonly toast = inject(ToastService);
  readonly maximum = maxOptions;
  readonly rowsToAdd = new FormControl<number | null>(null);
  readonly isImageUrl = isHttpUrl;

  insertAfter(index: number): void {
    const choices = this.choices();
    if (choices.length >= this.maximum) return;
    choices.insert(index + 1, createChoiceForm(createChoice()));
    choices.markAsDirty();
  }

  addRows(): void {
    const count = this.rowsToAdd.value;
    const choices = this.choices();
    const remaining = this.maximum - choices.length;

    if (!count || !Number.isInteger(count) || count < 1) {
      this.toast.show('Enter a whole number greater than zero.', 'warning');
      return;
    }
    if (count > remaining) {
      this.toast.show(
        'Limit of ' +
          this.maximum +
          ' reached or exceeded. Available slots: ' +
          Math.max(0, remaining) +
          '.',
        'warning',
      );
      return;
    }

    const rows = Array.from({ length: count }, () => createChoiceForm(createChoice()));
    choices.push(rows);
    choices.markAsDirty();
    this.rowsToAdd.reset();
  }

  removeChoice(index: number): void {
    const choices = this.choices();
    if (choices.length <= this.minimum()) return;
    choices.removeAt(index);
    choices.markAsDirty();
  }
}
