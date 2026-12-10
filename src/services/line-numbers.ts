import { useLayoutEffect, useState } from 'react';
import { logRendererError } from './errors';

const key = 'textotheque:line-numbers:v1';

export function useLineNumbers(): boolean {
  const [visible, setVisible] = useState(() => {
    try { return localStorage.getItem(key) === 'true'; }
    catch (error) { logRendererError('read-line-numbers', error); return false; }
  });
  useLayoutEffect(() => window.textotheque?.onToggleLineNumbers(() => setVisible(value => !value)), []);
  useLayoutEffect(() => {
    try { localStorage.setItem(key, String(visible)); }
    catch (error) { logRendererError('persist-line-numbers', error); }
    void window.textotheque?.setLineNumbers(visible).catch(error => logRendererError('set-line-numbers', error));
  }, [visible]);
  return visible;
}
