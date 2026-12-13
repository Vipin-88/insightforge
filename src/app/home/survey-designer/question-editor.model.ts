import { SurveyQuestion } from '../survey.types';
import { addressFields, contactFields, QuestionType } from './question-catalog';

export interface ChoiceDraft {
  id: string;
  label: string;
  imageUrl: string;
}
export interface ContactFieldDraft {
  key: string;
  label: string;
  show: boolean;
  required: boolean;
  placeholder: string;
}
export interface QuestionDraft {
  code: string;
  id: string;
  type: QuestionType;
  headline: string;
  description: string;
  required: boolean;
  choices: ChoiceDraft[];
  rows: ChoiceDraft[];
  columns: ChoiceDraft[];
  fields: ContactFieldDraft[];
  inputType: string;
  placeholder: string;
  longAnswer: boolean;
  shuffleOption: string;
  scale: string;
  range: number;
  lowerLabel: string;
  upperLabel: string;
  colorCoding: boolean;
  allowMultiple: boolean;
  dateFormat: string;
  maxFileSize: number;
  fileExtensions: string;
  consentLabel: string;
  bookingPath: string;
  bookingHost: string;
  externalButton: boolean;
  buttonLabel: string;
  buttonUrl: string;
}

export function createQuestionId(): string {
  return 'q' + crypto.randomUUID().replaceAll('-', '').slice(0, 23);
}
export function createChoice(): ChoiceDraft {
  return { id: createQuestionId(), label: '', imageUrl: '' };
}
export function readLocalizedText(value: unknown): string {
  if (typeof value === 'string') return value;
  if (!value || typeof value !== 'object') return '';
  const translations = value as Record<string, unknown>;
  if (typeof translations['default'] === 'string') return translations['default'];
  return Object.values(translations).find((text): text is string => typeof text === 'string') ?? '';
}
export function plainQuestionText(value: unknown): string {
  const text = readLocalizedText(value);
  return text.includes('<')
    ? (new DOMParser().parseFromString(text, 'text/html').body.textContent ?? '')
    : text;
}
function readChoices(value: unknown): ChoiceDraft[] {
  if (!Array.isArray(value)) return [createChoice(), createChoice()];
  return value.map((choice) => ({
    id: choice.id,
    label: plainQuestionText(choice.label),
    imageUrl: choice.imageUrl ?? '',
  }));
}
export function createQuestionDraft(type: QuestionType, original?: SurveyQuestion): QuestionDraft {
  const question: Partial<SurveyQuestion> = original ?? {};
  const fieldDefinitions =
    type === 'address' ? addressFields : type === 'contactInfo' ? contactFields : [];
  return {
    code: original?.code ?? '',
    id: original?.id ?? createQuestionId(),
    type,
    headline: plainQuestionText(question.headline),
    description: plainQuestionText(question['subheader']),
    required: question.required ?? false,
    choices: readChoices(question['choices']),
    rows: readChoices(question['rows']),
    columns: readChoices(question['columns']),
    fields: fieldDefinitions.map((field) => {
      const saved = question[field.key] as
        { show?: boolean; required?: boolean; placeholder?: unknown } | undefined;
      return {
        ...field,
        show: saved?.show ?? true,
        required: saved?.required ?? false,
        placeholder: saved ? readLocalizedText(saved.placeholder) : field.label,
      };
    }),
    inputType: String(question['inputType'] ?? 'text'),
    placeholder: readLocalizedText(question['placeholder']),
    longAnswer: question['longAnswer'] === true,
    shuffleOption: String(question['shuffleOption'] ?? 'none'),
    scale: String(question['scale'] ?? 'number'),
    range: Number(question['range'] ?? (type === 'ces' ? 7 : 5)),
    lowerLabel: readLocalizedText(question['lowerLabel']),
    upperLabel: readLocalizedText(question['upperLabel']),
    colorCoding: question['isColorCodingEnabled'] === true,
    allowMultiple: question['allowMulti'] === true || question['allowMultipleFiles'] === true,
    dateFormat: String(question['format'] ?? 'd-M-y'),
    maxFileSize: Number(question['maxSizeInMB'] ?? 10),
    fileExtensions: Array.isArray(question['allowedFileExtensions'])
      ? question['allowedFileExtensions'].join(', ')
      : '',
    consentLabel: readLocalizedText(question['label']),
    bookingPath: String(question['calUserName'] ?? ''),
    bookingHost: String(question['calHost'] ?? 'cal.com'),
    externalButton: question['buttonExternal'] === true,
    buttonLabel: readLocalizedText(question['buttonLabel']) || 'Continue',
    buttonUrl: String(question['buttonUrl'] ?? ''),
  };
}

// Replace only the edited language. Other translations and API settings must survive a save.
function updateLocalizedText(original: unknown, value: string): Record<string, string> {
  const translations =
    original && typeof original === 'object' ? (original as Record<string, string>) : {};
  const language = Object.hasOwn(translations, 'default')
    ? 'default'
    : (Object.keys(translations)[0] ?? 'default');
  const existingText = translations[language];
  const savedText =
    typeof existingText === 'string' && plainQuestionText(existingText).trim() === value.trim()
      ? existingText
      : value.trim();
  return { ...translations, [language]: savedText };
}
function buildChoices(
  choices: ChoiceDraft[],
  original: unknown,
  pictures = false,
): Record<string, unknown>[] {
  const savedChoices = Array.isArray(original) ? (original as Record<string, unknown>[]) : [];
  return choices.map((choice) => {
    const saved = savedChoices.find((item) => item['id'] === choice.id);
    return pictures
      ? { ...saved, id: choice.id, imageUrl: choice.imageUrl.trim() }
      : { ...saved, id: choice.id, label: updateLocalizedText(saved?.['label'], choice.label) };
  });
}
export function buildQuestionPayload(
  draft: QuestionDraft,
  original?: SurveyQuestion,
): SurveyQuestion {
  const question: SurveyQuestion = {
    ...original,
    id: draft.id,
    type: draft.type,
    headline: updateLocalizedText(original?.headline, draft.headline),
    subheader: updateLocalizedText(original?.['subheader'], draft.description),
    required: draft.type === 'cta' ? false : draft.required,
  };
  if (draft.type !== 'cta' && draft.code.trim()) {
    question.code = draft.code.trim().toLowerCase();
  }
  switch (draft.type) {
    case 'openText':
      Object.assign(question, {
        inputType: draft.inputType,
        longAnswer: draft.longAnswer,
        placeholder: updateLocalizedText(original?.['placeholder'], draft.placeholder),
      });
      break;
    case 'multipleChoiceSingle':
    case 'multipleChoiceMulti':
    case 'ranking':
      Object.assign(question, {
        choices: buildChoices(draft.choices, original?.['choices']),
        shuffleOption: draft.shuffleOption,
      });
      break;
    case 'pictureSelection':
      Object.assign(question, {
        choices: buildChoices(draft.choices, original?.['choices'], true),
        allowMulti: draft.allowMultiple,
      });
      break;
    case 'matrix':
      Object.assign(question, {
        rows: buildChoices(draft.rows, original?.['rows']),
        columns: buildChoices(draft.columns, original?.['columns']),
        shuffleOption: draft.shuffleOption,
      });
      break;
    case 'rating':
    case 'csat':
    case 'ces':
    case 'nps':
      Object.assign(question, {
        lowerLabel: updateLocalizedText(original?.['lowerLabel'], draft.lowerLabel),
        upperLabel: updateLocalizedText(original?.['upperLabel'], draft.upperLabel),
        isColorCodingEnabled: draft.colorCoding,
      });
      if (draft.type !== 'nps')
        Object.assign(question, {
          scale: draft.scale,
          range: draft.type === 'csat' ? 5 : draft.range,
        });
      break;
    case 'date':
      question['format'] = draft.dateFormat;
      break;
    case 'fileUpload':
      Object.assign(question, {
        allowMultipleFiles: draft.allowMultiple,
        maxSizeInMB: draft.maxFileSize,
        allowedFileExtensions: draft.fileExtensions
          .split(',')
          .map((value) => value.trim().replace(/^\./, '').toLowerCase())
          .filter(Boolean),
      });
      break;
    case 'address':
    case 'contactInfo':
      for (const field of draft.fields) {
        const saved = original?.[field.key] as Record<string, unknown> | undefined;
        question[field.key] = {
          ...saved,
          show: field.show,
          required: field.show && field.required,
          placeholder: updateLocalizedText(saved?.['placeholder'], field.placeholder),
        };
      }
      break;
    case 'consent':
      question['label'] = updateLocalizedText(original?.['label'], draft.consentLabel);
      break;
    case 'cal':
      Object.assign(question, {
        calUserName: draft.bookingPath.trim(),
        calHost: draft.bookingHost.trim(),
      });
      break;
    case 'cta':
      Object.assign(question, {
        buttonExternal: draft.externalButton,
        buttonUrl: draft.buttonUrl.trim(),
        buttonLabel: updateLocalizedText(original?.['buttonLabel'], draft.buttonLabel),
      });
      break;
  }
  return question;
}

export function isHttpUrl(value: string): boolean {
  try {
    return ['http:', 'https:'].includes(new URL(value).protocol);
  } catch {
    return false;
  }
}
const allowedFileExtensions = new Set([
  'heic',
  'png',
  'jpeg',
  'jpg',
  'webp',
  'ico',
  'pdf',
  'eml',
  'doc',
  'docx',
  'xls',
  'xlsx',
  'ppt',
  'pptx',
  'txt',
  'csv',
  'mp4',
  'mov',
  'avi',
  'mkv',
  'webm',
  'mp3',
  'zip',
  'rar',
  '7z',
  'tar',
]);

export function validateQuestionDraft(draft: QuestionDraft): string[] {
  const errors: string[] = [];
  if (!plainQuestionText(draft.headline).trim()) errors.push('Enter the question text.');
  const validateLabels = (choices: ChoiceDraft[], label: string, minimum: number) => {
    if (choices.length < minimum) errors.push('Add at least ' + minimum + ' ' + label + '.');
    if (choices.some((choice) => !plainQuestionText(choice.label).trim()))
      errors.push('Complete every ' + label + ' label.');
    const labels = choices.map((choice) => plainQuestionText(choice.label).trim().toLowerCase());
    if (new Set(labels).size !== labels.length)
      errors.push('Use different labels for each ' + label + '.');
  };
  switch (draft.type) {
    case 'multipleChoiceSingle':
    case 'multipleChoiceMulti':
    case 'ranking':
      validateLabels(draft.choices, 'choice', 2);
      if (draft.type === 'ranking' && draft.choices.length > 25)
        errors.push('Ranking supports up to 25 choices.');
      break;
    case 'pictureSelection':
      if (draft.choices.length < 2) errors.push('Add at least two pictures.');
      if (
        draft.choices.some(
          (choice) => !isHttpUrl(choice.imageUrl) && !choice.imageUrl.startsWith('/storage/'),
        )
      )
        errors.push('Enter a valid HTTP or HTTPS image URL for every picture.');
      break;
    case 'matrix':
      validateLabels(draft.rows, 'row', 1);
      validateLabels(draft.columns, 'column', 2);
      break;
    case 'rating':
      if (![3, 4, 5, 6, 7, 10].includes(draft.range))
        errors.push('Choose a supported rating range.');
      break;
    case 'ces':
      if (![5, 7].includes(draft.range)) errors.push('Effort scores use 5 or 7 points.');
      break;
    case 'fileUpload':
      if (!Number.isFinite(draft.maxFileSize) || draft.maxFileSize <= 0)
        errors.push('Enter a positive file-size limit.');
      if (draft.fileExtensions && !/^[a-z0-9.,\s]+$/i.test(draft.fileExtensions))
        errors.push('Enter file extensions separated by commas, such as pdf, png.');
      if (
        draft.fileExtensions
          .split(',')
          .some(
            (extension) =>
              extension.trim() &&
              !allowedFileExtensions.has(extension.trim().replace(/^\./, '').toLowerCase()),
          )
      ) {
        errors.push('One or more file extensions are not supported by Formbricks.');
      }
      break;
    case 'address':
    case 'contactInfo':
      if (!draft.fields.some((field) => field.show)) errors.push('Show at least one field.');
      break;
    case 'consent':
      if (!plainQuestionText(draft.consentLabel).trim())
        errors.push('Enter the consent checkbox label.');
      break;
    case 'cal':
      if (!/^[a-z0-9_-]+\/[a-z0-9_/-]+$/i.test(draft.bookingPath.trim()))
        errors.push('Enter a Cal.com booking path, such as your-name/30min.');
      if (!/^[a-z0-9.-]+(?::[0-9]+)?$/i.test(draft.bookingHost.trim()))
        errors.push('Enter a booking host, such as cal.com.');
      break;
    case 'cta':
      if (!draft.buttonLabel.trim()) errors.push('Enter the button label.');
      if (draft.externalButton && !isHttpUrl(draft.buttonUrl))
        errors.push('Enter a valid HTTP or HTTPS button URL.');
      break;
  }
  return errors;
}
