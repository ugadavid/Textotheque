import fs from 'node:fs';
import path from 'node:path';
import { createVerifiedPreMigrationBackup, inspectTextothequeLibrary } from './database.js';

// Run before retiring 0.1.31, with Chromium using an unrelated scratch profile.
export async function saveSquirrelState(profile: string, database: string, history: string): Promise<void> {
  const sources = [database];
  if (fs.existsSync(history)) {
    const data = JSON.parse(fs.readFileSync(history, 'utf8'));
    if (data.version !== 1 || !Array.isArray(data.libraries)) throw new Error('Registre invalide');
    if (data.lastActivePath && !sources.includes(data.lastActivePath)) sources.push(data.lastActivePath);
  }
  const root = fs.mkdtempSync(path.join(path.dirname(profile), 'Textotheque-reprise-'));
  const snapshots = [];
  for (const file of sources) {
    if (!fs.existsSync(file)) {
      if (file !== database) throw new Error('Bibliothèque active indisponible');
      continue;
    }
    const source = inspectTextothequeLibrary(file);
    if (source.userVersion !== 5) throw new Error('Version de départ inattendue');
    const copy = await createVerifiedPreMigrationBackup(source, root);
    snapshots.push({ original: file, backup: path.basename(copy.path) });
  }
  // Preferences and history only. Never copy a live SQLite file with fs.copyFile.
  for (const name of ['Local Storage', 'Local State', 'Preferences', 'library-history.json', 'substitutions.json']) {
    const src = name === 'library-history.json' ? history : path.join(profile, name);
    if (!fs.existsSync(src)) continue;
    fs.cpSync(src, path.join(root, name), { recursive: true, filter(file) {
      if (fs.lstatSync(file).isSymbolicLink()) throw new Error('Lien inattendu');
      return true;
    } });
    function verify(file: string, saved: string) {
      if (fs.statSync(file).isDirectory()) {
        for (const child of fs.readdirSync(file)) verify(path.join(file, child), path.join(saved, child));
      } else if (!fs.readFileSync(file).equals(fs.readFileSync(saved))) throw new Error('Copie incomplète');
    }
    verify(src, path.join(root, name));
  }
  fs.writeFileSync(path.join(root, 'reprise.json'), JSON.stringify(snapshots, null, 2));
}
