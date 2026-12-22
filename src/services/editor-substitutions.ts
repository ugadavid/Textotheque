import { typingContext, type Settings } from '../../electron/substitutions';

export function trackSubstitutions(editor: HTMLTextAreaElement, settings: Settings, title: () => string, failed: () => void) {
  const context = typingContext(settings);
  const controller = new AbortController();
  const options = { signal: controller.signal };
  let applying = false;
  const moved = () => context.moved(editor.selectionStart,editor.selectionEnd);
  editor.addEventListener('selectionchange', moved, options);
  for (const event of ['blur','pointerdown','compositionstart','compositionend','paste','drop','cut']) {
    editor.addEventListener(event,context.reset,options);
  }
  window.addEventListener('blur',context.reset,options);
  editor.addEventListener('keydown', event => {
    if (['Tab','Home','End','PageUp','PageDown','Backspace','Delete'].includes(event.key) || event.key.startsWith('Arrow')) context.reset();
  },options);
  editor.addEventListener('beforeinput', event => {
    if (!applying && (event.inputType !== 'insertText' || event.isComposing || editor.selectionStart !== editor.selectionEnd)) context.reset();
  },options);

  editor.addEventListener('input', event => {
    if (applying) return;
    const { inputType, data, isComposing } = event as InputEvent;
    const end = editor.selectionEnd;
    const text = editor.value;
    if (inputType === 'historyUndo' && settings.rules.some(r => r.trigger === text.slice(editor.selectionStart,end))) {
      // Chromium selects the restored trigger. Resume typing after it.
      editor.setSelectionRange(end,end);
    }
    if (!event.isTrusted || inputType !== 'insertText' || isComposing || !data || [...data].length !== 1 ||
        editor.readOnly || editor.selectionStart !== end || !text.endsWith(data,end)) {
      context.reset();
      return;
    }
    const match = context.type(text,end,data,title());
    if (!match) return;
    const {start,literal,result} = match;
    const before = text.slice(0,start), after = text.slice(end);
    function replace(value: string) {
      editor.setSelectionRange(start,editor.selectionEnd);
      // Native undo/redo, including the original timestamp. Close Chromium's
      // typing group so subsequent keystrokes have their own undo step.
      if (!document.execCommand('insertText',false,value) || editor.value !== before+value+after) throw Error();
      const caret = start+value.length;
      editor.setSelectionRange(start,caret);
      editor.setSelectionRange(caret,caret);
    }
    applying = true;
    try {
      // A prefix may already be displayed as a ligature. Materialize the
      // complete literal first so one native undo always returns that text.
      if (text.slice(start,end) !== literal) replace(literal);
      if (result !== literal) replace(result);
    } catch {
      context.reset();
      if (editor.value !== before+literal+after) editor.setRangeText(literal,start,editor.value.length-after.length,'end');
      editor.setSelectionRange(start+literal.length,start+literal.length);
      // Let the original input reach React before rendering the alert.
      window.setTimeout(failed,0);
    } finally { applying = false; }
  },options);
  return () => controller.abort();
}
