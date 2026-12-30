import { Component, computed, input } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { questionTypes } from '../../surveys/question-catalog';

@Component({
  selector: 'app-question-type-badge',
  imports: [MatIconModule],
  template: `
    <strong class="type-pill flex items-center gap-1">
      <mat-icon>{{ item()?.icon ?? 'help_outline' }}</mat-icon>
      {{ item()?.label ?? type() ?? 'Question' }}
    </strong>
  `,
  styleUrl: './question-type-badge.component.css',
})
export class QuestionTypeBadgeComponent {
  readonly type = input.required<string | undefined>();
  readonly item = computed(() => questionTypes.find(item => item.type === this.type()));
}
