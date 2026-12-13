import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { ChoiceDraft, createChoice, isHttpUrl } from './question-editor.model';

@Component({
  selector: 'app-question-options',
  imports: [FormsModule, MatButtonModule, MatIconModule],
  templateUrl: './question-options.component.html',
  styleUrl: './question-options.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class QuestionOptionsComponent {
  readonly choices = input.required<ChoiceDraft[]>();
  readonly label = input('Choice');
  readonly pictures = input(false);
  readonly minimum = input(2);
  readonly maximum = input(100);
  readonly choicesChanged = output<ChoiceDraft[]>();
  readonly isImageUrl = isHttpUrl;

  updateChoice(id: string, field: 'label' | 'imageUrl', value: string): void {
    this.choicesChanged.emit(
      this.choices().map((choice) => (choice.id === id ? { ...choice, [field]: value } : choice)),
    );
  }
  addChoice(): void {
    this.choicesChanged.emit([...this.choices(), createChoice()]);
  }
  removeChoice(id: string): void {
    this.choicesChanged.emit(this.choices().filter((choice) => choice.id !== id));
  }
}
