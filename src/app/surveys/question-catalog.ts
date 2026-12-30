export const questionTypes = [
  { type: 'openText', label: 'Text', icon: 'short_text', group: 'Input' },
  {
    type: 'multipleChoiceSingle',
    label: 'Single choice',
    icon: 'radio_button_checked',
    group: 'Choice',
  },
  { type: 'multipleChoiceMulti', label: 'Multiple choice', icon: 'check_box', group: 'Choice' },
  { type: 'pictureSelection', label: 'Picture selection', icon: 'image', group: 'Choice' },
  { type: 'rating', label: 'Rating', icon: 'star', group: 'Rating' },
  { type: 'nps', label: 'Net Promoter Score', icon: 'speed', group: 'Rating' },
  { type: 'csat', label: 'Satisfaction (CSAT)', icon: 'sentiment_satisfied', group: 'Rating' },
  { type: 'ces', label: 'Effort score (CES)', icon: 'bolt', group: 'Rating' },
  { type: 'ranking', label: 'Ranking', icon: 'format_list_numbered', group: 'Choice' },
  { type: 'matrix', label: 'Matrix', icon: 'grid_on', group: 'Choice' },
  { type: 'date', label: 'Date', icon: 'calendar_today', group: 'Input' },
  { type: 'fileUpload', label: 'File upload', icon: 'upload_file', group: 'Input' },
  { type: 'address', label: 'Address', icon: 'location_on', group: 'Contact' },
  { type: 'contactInfo', label: 'Contact information', icon: 'contact_mail', group: 'Contact' },
  { type: 'consent', label: 'Consent', icon: 'verified_user', group: 'Content' },
  { type: 'cal', label: 'Schedule a meeting', icon: 'event_available', group: 'Contact' },
  { type: 'cta', label: 'Statement', icon: 'article', group: 'Content' },
] as const;

export type QuestionType = (typeof questionTypes)[number]['type'];
export function isSupportedQuestionType(type: unknown): type is QuestionType {
  return questionTypes.some((question) => question.type === type);
}
export function getQuestionTypeLabel(type: string | undefined): string {
  return questionTypes.find((question) => question.type === type)?.label ?? type ?? 'Question';
}
export const addressFields = [
  { key: 'addressLine1', label: 'Address line 1' },
  { key: 'addressLine2', label: 'Address line 2' },
  { key: 'city', label: 'City' },
  { key: 'state', label: 'State' },
  { key: 'zip', label: 'Postal code' },
  { key: 'country', label: 'Country' },
];
export const contactFields = [
  { key: 'firstName', label: 'First name' },
  { key: 'lastName', label: 'Last name' },
  { key: 'email', label: 'Email' },
  { key: 'phone', label: 'Phone' },
  { key: 'company', label: 'Company' },
];
