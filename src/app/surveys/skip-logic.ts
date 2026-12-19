import { createQuestionId, plainQuestionText } from './question-content';
import { SurveyQuestion } from './survey.types';

export function skipAnswers(question: SurveyQuestion) {
  const choices = question['choices'];
  if (question.type === 'multipleChoiceSingle' && Array.isArray(choices)) {
    return choices.map((choice) => ({
      value: String(choice.id),
      label: plainQuestionText(choice.label),
    }));
  }
  if (!['rating', 'csat', 'ces', 'nps'].includes(question.type ?? '')) return [];
  const first = question.type === 'nps' ? 0 : 1;
  const last =
    question.type === 'nps' ? 10 : Number(question['range'] ?? (question.type === 'ces' ? 7 : 5));
  const answers = [];
  for (let score = first; score <= last && score <= 10; score++) {
    answers.push({ value: String(score), label: String(score) });
  }
  return answers;
}

export function skipRule(question: SurveyQuestion, answer: string, target: string) {
  // Only rules with this prefix are editable here. Preserve other Formbricks rules.
  return {
    id: 'ifjump' + createQuestionId().slice(6),
    conditions: {
      id: createQuestionId(),
      connector: 'and',
      conditions: [
        {
          id: createQuestionId(),
          leftOperand: { type: 'question', value: question.id },
          operator: 'equals',
          rightOperand: {
            type: 'static',
            value: question.type === 'multipleChoiceSingle' ? answer : Number(answer),
          },
        },
      ],
    },
    actions: [{ id: createQuestionId(), objective: 'jumpToQuestion', target }],
  };
}

export function rulesFor(question: SurveyQuestion): ReturnType<typeof skipRule>[] {
  const logic = question['logic'];
  if (!Array.isArray(logic)) return [];
  return logic.filter(
    (rule) =>
      rule.id?.startsWith('ifjump') &&
      rule.actions?.length === 1 &&
      rule.actions[0].objective === 'jumpToQuestion' &&
      rule.conditions?.conditions?.length === 1 &&
      rule.conditions.conditions[0].rightOperand,
  );
}

export function describeSkips(question: SurveyQuestion, questions: SurveyQuestion[]) {
  const answers = skipAnswers(question);
  return rulesFor(question).map((rule) => {
    const value = String(rule.conditions.conditions[0].rightOperand.value);
    const answer = answers.find((item) => item.value === value)?.label ?? value;
    const target = questions.find((item) => item.id === rule.actions[0].target);
    const destination = target?.code || plainQuestionText(target?.headline) || 'Missing question';
    return { id: rule.id, label: 'If ' + answer + ', go to ' + destination };
  });
}

export function validateSkips(questions: SurveyQuestion[]): string {
  for (const [index, question] of questions.entries()) {
    for (const rule of rulesFor(question)) {
      const target = questions.findIndex((item) => item.id === rule.actions[0].target);
      const value = rule.conditions.conditions[0].rightOperand.value;
      if (
        target <= index ||
        !skipAnswers(question).some((answer) => answer.value === String(value))
      ) {
        return (
          'Remove the skip rule on ' +
          (question.code || 'Q' + (index + 1)) +
          ' before changing its answer or destination.'
        );
      }
    }
  }
  return '';
}
