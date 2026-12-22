import { isTheme, type Theme } from '../../electron/theme';
import { logRendererError } from './errors';

const storageKey = 'textotheque:theme:v1';

function applyTheme(theme: Theme): void {
  document.documentElement.dataset.theme = theme;
  void window.textotheque?.setTheme(theme).catch((error: unknown) => logRendererError('set-theme', error));
}

export function initializeTheme(): void {
  let initial: Theme = 'light';
  try {
    const stored = localStorage.getItem(storageKey);
    if (isTheme(stored)) initial = stored;
  } catch (error) {
    logRendererError('read-theme', error);
  }
  applyTheme(initial);
  window.textotheque?.onThemeChoice((theme) => {
    if (!isTheme(theme)) return;
    applyTheme(theme);
    try {
      localStorage.setItem(storageKey, theme);
    } catch (error) {
      logRendererError('persist-theme', error);
    }
  });
}
