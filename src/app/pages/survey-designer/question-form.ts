import { FormBuilder, Validators } from '@angular/forms';
import { ChoiceDraft, QuestionDraft, questionFieldErrors } from './question-editor.model';

const builder = new FormBuilder().nonNullable;

export function createChoiceForm(choice: ChoiceDraft) {
  return builder.group(choice);
}

export function createQuestionForm(draft: QuestionDraft) {
  const { choices, rows, columns, fields, ...values } = draft;
  const form = builder.group({
    ...values,
    headline: builder.control(draft.headline, Validators.required),
    code: builder.control(
      draft.code,
      draft.type === 'cta' ? [] : [Validators.required, Validators.maxLength(30)],
    ),
    choices: builder.array(choices.map(createChoiceForm)),
    rows: builder.array(rows.map(createChoiceForm)),
    columns: builder.array(columns.map(createChoiceForm)),
    fields: builder.array(fields.map((field) => builder.group(field))),
  });

  form.setValidators(() => {
    const errors = questionFieldErrors(form.getRawValue());
    return Object.keys(errors).length ? { question: errors } : null;
  });
  form.updateValueAndValidity();
  return form;
}

export type QuestionForm = ReturnType<typeof createQuestionForm>;
export type ChoiceArray = QuestionForm['controls']['choices'];
