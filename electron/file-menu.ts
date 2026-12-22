import type { MenuItemConstructorOptions } from 'electron';
import type { TextothequeDatabase } from './database.js';

type Entry = ReturnType<TextothequeDatabase['fileMenuDocuments']>['recent'][number];
export type Origin = 'file:recent' | 'file:favorite';

const collator = new Intl.Collator('fr', { sensitivity: 'base', numeric: true });
const clean = (text: string) => text.normalize('NFC').replace(/\s+/gu, ' ').trim();
const title = (row: Entry) => clean(row.title) || 'Sans titre';
function short(text: string, limit: number) {
  const chars = Array.from(text);
  return chars.length > limit ? chars.slice(0, limit - 1).join('') + '…' : text;
}

function duplicates(labels: string[]) {
  const seen = new Set<string>();
  const repeated = new Set<string>();
  for (const label of labels) {
    if (seen.has(label)) repeated.add(label);
    seen.add(label);
  }
  return repeated;
}

export function documentMenus(db: TextothequeDatabase, open: (origin: Origin, id: number) => void): MenuItemConstructorOptions[] {
  const { recent, favorites } = db.fileMenuDocuments();
  favorites.sort((a,b) => collator.compare(title(a), title(b)) || a.id - b.id);
  let folders: Map<number, string> | undefined;
  function branch(row: Entry) {
    if (row.folder_id === null) return 'Non classés';
    folders ??= new Map(db.listFolders().map(folder => [folder.id, clean(folder.name)]));
    return short(folders.get(row.folder_id) || 'Dossier', 24);
  }
  function items(rows: Entry[], origin: Origin, empty: string): MenuItemConstructorOptions[] {
    if (!rows.length) return [{ label: empty, enabled: false }];
    const labels = rows.map(row => short(title(row), 52));
    const repeated = duplicates(labels);
    const qualified = rows.map((row,i) => repeated.has(labels[i]) ? labels[i] + ' — ' + branch(row) : labels[i]);
    const ambiguous = duplicates(qualified);
    // Reserve literal titles first, even when they imitate a generated suffix.
    const reserved = new Set(qualified);
    return rows.map(({id}, i) => {
      let label = qualified[i];
      if (ambiguous.has(label)) {
        label += ' · #' + id;
        if (reserved.has(label)) label = qualified[i] + ' (document ' + id + ')';
        while (reserved.has(label)) label += ' · #' + id;
        reserved.add(label);
      }
      return { label: label.replaceAll('&', '&&'), click: () => open(origin, id) };
    });
  }
  return [
    { label: 'Récents', submenu: items(recent, 'file:recent', 'Aucun document récent') },
    { label: 'Favoris', submenu: items(favorites, 'file:favorite', 'Aucun favori') },
  ];
}
