// Shared by the renderer and Electron. The keys, unlike titles, are permanent.
export const specialTitles = {
  reminder: 'Me rappeler',
  wish: 'Envie',
  ideas: 'Idées',
  todo: 'TODO',
  todo_now: 'TODO NOW!',
} as const;

export type SpecialDocumentRole = keyof typeof specialTitles;
export const specialRoles = Object.keys(specialTitles) as SpecialDocumentRole[];

export function isSpecialRole(value: unknown): value is SpecialDocumentRole {
  return typeof value === 'string' && Object.prototype.hasOwnProperty.call(specialTitles, value);
}
