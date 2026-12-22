export const positions = { word: 'Début de mot', anywhere: 'Partout', line: 'Début de ligne' };
export interface Rule {
  trigger: string;
  template: string;
  position: keyof typeof positions;
  enabled: boolean;
}
export interface Settings { version: 1; enabled: boolean; rules: Rule[] }

export const defaults: Settings = {
  version: 1, enabled: true,
  rules: [
    ...['ç','à','é','è'].map(letter => ({
      trigger: letter.repeat(2), template: letter.toUpperCase(), position: 'word' as const, enabled: true,
    })),
    ...[['oe','œ'],['oeoe','Œ'],['ae','æ'],['aeae','Æ']].map(([trigger, template]) => ({
      trigger, template, position: 'anywhere' as const, enabled: true,
    })),
    { trigger: '---', template: '-- -----------------------------------------------------------------\n-  {titre} : {date} à {heure}\n', position: 'line', enabled: true },
  ],
};

export function expand(template: string, title: string, now = new Date()) {
  const pad = (n: number) => String(n).padStart(2, '0');
  const tokens: Record<string, string> = {
    '{{': '{', '}}': '}', '{titre}': title.trim() ? title : 'Sans titre',
    '{date}': pad(now.getDate()) + '/' + pad(now.getMonth()+1) + '/' + now.getFullYear(),
    '{heure}': pad(now.getHours()) + ':' + pad(now.getMinutes()),
  };
  return template.replace(/\{\{|\}\}|\{(?:titre|date|heure)\}|[{}]/g, token => {
    if (token.length === 1) throw Error('Variable inconnue ou accolade isolée. Utilisez {{ ou }} pour une accolade.');
    return tokens[token];
  });
}

export function ruleErrors(rule: Rule, rules: Rule[], index: number) {
  let trigger = '', template = '';
  if (!rule.trigger || /\s/.test(rule.trigger)) trigger = 'Saisissez un déclencheur sans espace ni saut de ligne.';
  else if (rules.some((other,i) => i !== index && other.trigger === rule.trigger)) trigger = 'Ce déclencheur existe déjà.';
  if (!rule.template || /\r/.test(rule.template)) template = 'Saisissez un modèle de texte.';
  else {
    try { expand(rule.template, ''); }
    catch (error) { template = (error as Error).message; }
  }
  return { trigger, template };
}

export function validSettings(value: unknown): value is Settings {
  const s = value as Settings;
  if (s?.version !== 1 || typeof s.enabled !== 'boolean' || !Array.isArray(s.rules) || Object.keys(s).length !== 3) return false;
  const seen = new Set<string>();
  for (const rule of s.rules) {
    if (typeof rule?.trigger !== 'string' || typeof rule.template !== 'string' || typeof rule.enabled !== 'boolean' ||
        typeof rule.position !== 'string' || !Object.prototype.hasOwnProperty.call(positions, rule.position) || Object.keys(rule).length !== 4 ||
        seen.has(rule.trigger)) return false;
    const errors = ruleErrors(rule, [], -1);
    if (errors.trigger || errors.template) return false;
    seen.add(rule.trigger);
  }
  return true;
}

// Keep typed units separate from their displayed text. Only whole units may
// participate in a longer trigger, never a suffix of an expansion.
export function typingContext(settings: Settings) {
  const rules = settings.rules.filter(r => settings.enabled && r.enabled).sort((a,b) => b.trigger.length-a.trigger.length);
  const max = rules[0]?.trigger.length ?? 0;
  let units: { raw: string; size: number }[] = [];
  let caret = -1;
  function reset() { units = []; caret = -1; }
  function type(text: string, end: number, data: string, title: string) {
    if (end-data.length !== caret) reset();
    caret = end;
    units.push({raw:data, size:data.length});
    let raw = units.map(unit => unit.raw).join('');
    while (raw.length > max) raw = raw.slice(units.shift()!.raw.length);
    for (const rule of rules) {
      if (!raw.endsWith(rule.trigger)) continue;
      let start = end, length = 0, index = units.length;
      while (length < rule.trigger.length) {
        const unit = units[--index];
        start -= unit.size;
        length += unit.raw.length;
      }
      if (length !== rule.trigger.length) continue;
      if (rule.position === 'line' && start && text[start-1] !== '\n') continue;
      if (rule.position === 'word' && /[\p{L}\p{M}\p{N}_]$/u.test(text.slice(Math.max(0,start-2),start))) continue;
      let left = start;
      while (left && !/[\s<>"«»]/.test(text[left-1])) left--;
      if (/(?:https?:\/\/|www\.)/i.test(text.slice(left,end))) { reset(); return; }
      const result = expand(rule.template,title);
      units.splice(index,units.length,{raw:rule.trigger,size:result.length});
      caret = start+result.length;
      return {start, literal:rule.trigger, result};
    }
  }
  return {type,reset, moved: (start: number,end: number) => { if (start !== end || end !== caret) reset(); }};
}
