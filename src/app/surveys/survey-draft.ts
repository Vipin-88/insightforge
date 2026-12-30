import { createQuestionId } from './question-content';
import { CreateSurveyRequest } from './survey.types';

// Formbricks needs at least one question when creating a draft.
export function buildSurveyDraft(
  environmentId: string,
  name: string,
  type: CreateSurveyRequest['type'],
): CreateSurveyRequest {
  return {
    environmentId,
    name,
    type,
    status: 'draft',
    questions: [
      {
        id: createQuestionId(),
        type: 'openText',
        headline: { default: 'What would you like to know?' },
        subheader: { default: '' },
        placeholder: { default: 'Type your answer here...' },
        inputType: 'text',
        required: true,
      },
    ],
  };
}
