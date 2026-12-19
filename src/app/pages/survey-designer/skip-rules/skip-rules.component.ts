import { Component, computed, input, output } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { SurveyQuestion } from '../../../surveys/survey.types';
import { describeSkips, rulesFor, skipAnswers, skipRule } from '../../../surveys/skip-logic';
import { plainQuestionText } from '../../../surveys/question-content';

@Component({
  selector: 'app-skip-rules',
  imports: [ReactiveFormsModule, MatButtonModule],
  templateUrl: './skip-rules.component.html',
})
export class SkipRulesComponent {
  readonly question = input.required<SurveyQuestion>();
  readonly destinations = input.required<SurveyQuestion[]>();
  readonly disabled = input(false);
  readonly changed = output<SurveyQuestion>();
  readonly answer = new FormControl('', { nonNullable: true });
  readonly target = new FormControl('', { nonNullable: true });
  readonly answers = computed(() => skipAnswers(this.question()));
  readonly rules = computed(() => describeSkips(this.question(), this.destinations()));
  readonly text = plainQuestionText;
  readonly availableAnswers = computed(() =>
    this.answers().filter(
      (answer) =>
        !rulesFor(this.question()).some(
          (rule) => String(rule.conditions.conditions[0].rightOperand.value) === answer.value,
        ),
    ),
  );

  add(): void {
    const question = this.question();
    if (
      this.disabled() ||
      !this.availableAnswers().some((answer) => answer.value === this.answer.value)
    )
      return;
    if (!this.destinations().some((item) => item.id === this.target.value)) return;
    const logic = Array.isArray(question['logic']) ? question['logic'] : [];
    this.changed.emit({
      ...question,
      logic: [...logic, skipRule(question, this.answer.value, this.target.value)],
    });
    this.answer.reset();
    this.target.reset();
  }

  remove(id: string): void {
    const question = this.question();
    const logic = question['logic'];
    if (this.disabled() || !Array.isArray(logic)) return;
    this.changed.emit({ ...question, logic: logic.filter((rule) => rule.id !== id) });
  }
}
