export const themes = [
  { id: 'light', label: 'Clair' },
  { id: 'dark', label: 'Sombre' },
  { id: 'noel', label: 'Noël' },
] as const;

export type Theme = typeof themes[number]['id'];

export function isTheme(value: unknown): value is Theme {
  return themes.some(({ id }) => id === value);
}
