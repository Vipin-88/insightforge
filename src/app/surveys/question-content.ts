export function createQuestionId(): string {
  return 'q' + crypto.randomUUID().replaceAll('-', '').slice(0, 23);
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

export function isHttpUrl(value: string): boolean {
  try {
    return ['http:', 'https:'].includes(new URL(value).protocol);
  } catch {
    return false;
  }
}
