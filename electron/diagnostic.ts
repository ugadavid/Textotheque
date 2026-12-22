import { randomUUID } from 'node:crypto';
import * as fs from 'node:fs/promises';
import path from 'node:path';
import type { DiagnosticEvent, DiagnosticView } from '../src/types/diagnostic.js';

const limits = { days: 14, fileBytes: 512 * 1024, totalBytes: 8 * 1024 * 1024, events: 500 };
const managed = /^textotheque-\d{4}-\d{2}-\d{2}-[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}-\d{5}\.jsonl$/;
const causes = {
  FOLDER_VISIBLE: 'Dossier créé, relu et sélectionné', FOLDER_HIDDEN: 'Dossier créé, affichage non confirmé',
  FOLDER_MISSING: 'Dossier introuvable', FOLDER_CANCELLED: 'Création de dossier annulée',
  SETTINGS_FAILED: 'Réglages non confirmés', ACTIVE: 'Réglages relus et actifs',
  WEB_REFUSED: 'Demande web refusée', WEB_FAILED: 'Échec de la remise au système',
  WEB_ACCEPTED: 'Demande acceptée par le système, chargement non vérifié',
  PENDING: 'Issue inconnue', VERIFIED: 'Lecture conforme et transaction validée',
  VISIBLE: 'Document affiché dans l’éditeur', OPEN_FAILED: 'Ouverture non confirmée',
  MEMORY_FAILED: 'Préférence du bouton non enregistrée',
  MENU_FAILED: 'Actualisation du menu impossible', DISCARDED: 'Changement de texte annulé', SETTINGS_CANCELLED: 'Réglages annulés',
  WRONG_LIBRARY: 'Bibliothèque différente', MISMATCH: 'Relecture non conforme',
  UNAVAILABLE: 'Document absent ou en corbeille', CANCELLED: 'Annulation volontaire',
  SQLITE_CONSTRAINT_TRIGGER: 'Écriture refusée par une contrainte', SQLITE_CONSTRAINT: 'Contrainte SQLite',
  SQLITE_BUSY: 'Base occupée', SQLITE_READONLY: 'Lecture seule', SQLITE_FULL: 'Disque plein',
  SQLITE_IOERR: 'Erreur d’entrée ou sortie', SQLITE_CANTOPEN: 'Ouverture impossible',
  SQLITE_ERROR: 'Erreur SQLite', SQLITE_CORRUPT: 'Base endommagée', UNKNOWN: 'Cause inconnue',
};
type Code = keyof typeof causes;
export function failureCode(error: unknown): Code {
  if (error instanceof Error && /^Cannot open database/i.test(error.message)) return 'SQLITE_CANTOPEN';
  const code = (error as {code?: unknown})?.code;
  if (typeof code === 'string' && Object.hasOwn(causes, code) && !['FOLDER_VISIBLE','FOLDER_CANCELLED','SETTINGS_CANCELLED','ACTIVE','WEB_ACCEPTED','PENDING','VERIFIED','CANCELLED','VISIBLE','DISCARDED'].includes(code)) return code as Code;
  if (typeof code === 'string') {
    for (const family of ['SQLITE_CANTOPEN', 'SQLITE_IOERR', 'SQLITE_BUSY', 'SQLITE_READONLY', 'SQLITE_CONSTRAINT'] as const) {
      if (code.startsWith(family + '_')) return family;
    }
  }
  return 'UNKNOWN';
}

export class DiagnosticLog {
  readonly actions = new Set(['substitutions:apply', 'special:open', 'special:memory', 'file:recent', 'file:favorite', 'file:refresh', 'documents:update', 'signalement', 'save-response', 'preferences', 'interface']);
  private readonly session = randomUUID();
  private buffer: DiagnosticEvent[] = [];
  private queue: DiagnosticEvent[] = [];
  private writing?: Promise<void>;
  private degraded = false;
  private day = '';
  private bytes = 0;
  private part = 0;
  private directoryBytes = 0;

  constructor(readonly directory: string, private environment: string, private version: string,
    private config = limits, private now = Date.now) {}

  private ready?: Promise<void>;

  initialize() {
    return this.ready ??= this.prepare();
  }

  private async prepare() {
    try {
      await fs.mkdir(this.directory, { recursive: true });
      await this.rotate(0);
    } catch { this.degraded = true; }
  }

  record(component: string, action: string, step: string, code: Code, operation: string = randomUUID(), start = this.now()) {
    const time = this.now();
    const result = code === 'PENDING' ? 'unknown' : (code === 'FOLDER_VISIBLE' || code === 'ACTIVE' || code === 'VERIFIED' || code === 'VISIBLE' || code === 'WEB_ACCEPTED') ? 'success' :
      (code === 'FOLDER_CANCELLED' || code === 'CANCELLED' || code === 'DISCARDED' || code === 'SETTINGS_CANCELLED') ? 'cancelled' : 'error';
    const event: DiagnosticEvent = {
      utc: new Date(time).toISOString(), application: 'Textotheque', platform: process.platform,
      version: this.version, environment: this.environment, session: this.session, operation,
      component, action, step, durationMs: Math.max(0, time - start),
      expected: action === 'web:open' ? 'Remise au système' :
        action === 'special:open' || action === 'file:recent' || action === 'file:favorite' ? 'Document demandé visible' :
        action === 'documents:update' ? 'Instantané conforme sur la cible' :
        code === 'CANCELLED' ? 'Abandon sans copie' : 'Opération terminée',
      observed: code === 'PENDING' ? 'Dernière étape atteinte, suite inconnue' : causes[code],
      severity: result === 'error' ? 'error' : 'info', result, code, cause: causes[code],
    };
    if (!this.valid(event)) return;
    this.buffer.push(event);
    if (this.buffer.length > this.config.events) this.buffer.shift();
    if (this.degraded) return;
    if (this.queue.length >= this.config.events) { this.degraded = true; return; }
    this.queue.push(event);
    if (!this.writing) this.writing = this.drain();
  }

  // Treat old JSONL as untrusted too. Never relay arbitrary fields into a report.
  private valid(event: DiagnosticEvent) {
    const uuid = /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/;
    return Object.keys(event).length === 17 && Object.values(event).every(v => typeof v === 'string' || typeof v === 'number') &&
      event.application === 'Textotheque' && event.environment === this.environment && event.platform === process.platform &&
      /^\d+\.\d+\.\d+$/.test(event.version) && uuid.test(event.operation) && uuid.test(event.session) &&
      Number.isSafeInteger(event.durationMs) && event.durationMs >= 0 && new Date(event.utc).toISOString() === event.utc &&
      this.actions.has(event.action) && ['Interface', 'IPC', 'SQLite'].includes(event.component) &&
      ['demande', 'affichage', 'menu', 'instantané reçu', 'cible', 'écriture', 'relecture', 'validation', 'commit', 'exécution', 'traitement', 'annulation'].includes(event.step) &&
      ['Remise au système', 'Document demandé visible', 'Instantané conforme sur la cible', 'Abandon sans copie', 'Opération terminée'].includes(event.expected) &&
      ['unknown','success','cancelled','error'].includes(event.result) && ['info','error'].includes(event.severity) &&
      Object.hasOwn(causes, event.code) && event.cause === causes[event.code as Code] &&
      event.observed === (event.code === 'PENDING' ? 'Dernière étape atteinte, suite inconnue' : event.cause);
  }

  private async files() {
    return (await fs.readdir(this.directory, { withFileTypes: true }))
      .filter(entry => entry.isFile() && managed.test(entry.name))
      .map(entry => path.join(this.directory, entry.name));
  }

  private async rotate(incoming: number) {
    const files = await Promise.all((await this.files()).map(async file => ({ file, ...await fs.stat(file) })));
    this.directoryBytes = files.reduce((total, f) => total + f.size, 0);
    for (const f of files.sort((a,b) => a.mtimeMs - b.mtimeMs)) {
      if (this.now() - f.mtimeMs <= this.config.days * 86400000 && this.directoryBytes + incoming <= this.config.totalBytes) break;
      await fs.unlink(f.file);
      this.directoryBytes -= f.size;
    }
  }

  private async drain() {
    try {
      await this.initialize();
      if (this.degraded) { this.queue = []; return; }
      while (this.queue.length) {
        const event = this.queue.shift()!;
        const day = event.utc.slice(0,10);
        const line = JSON.stringify(event) + '\n';
        const bytes = Buffer.byteLength(line);
        if (this.day !== day || this.bytes + bytes > this.config.fileBytes || this.directoryBytes + bytes > this.config.totalBytes) {
          this.day = day;
          this.part++;
          this.bytes = 0;
          await this.rotate(bytes);
        }
        const file = 'textotheque-' + day + '-' + this.session + '-' + String(this.part).padStart(5,'0') + '.jsonl';
        await fs.appendFile(path.join(this.directory, file), line, { flag: this.bytes ? 'a' : 'wx' });
        this.bytes += bytes;
        this.directoryBytes += bytes;
      }
    } catch {
      this.degraded = true;
      this.queue = [];
    } finally { this.writing = undefined; }
  }

  async flush() { await this.writing; }

  async view(cutoff?: number): Promise<DiagnosticView> {
    const recent = [...this.buffer];
    const previous: DiagnosticEvent[] = [];
    await this.initialize();
    try {
      const files = await Promise.all((await this.files()).map(async file => ({ file, ...await fs.stat(file) })));
      let budget = 1024 * 1024;
      for (const f of files.sort((a,b) => b.mtimeMs - a.mtimeMs)) {
        if (budget <= 0 || previous.length >= this.config.events) break;
        if (f.file.includes(this.session)) continue;
        const handle = await fs.open(f.file, 'r');
        try {
          const length = Math.min(f.size, budget);
          budget -= length;
          const data = Buffer.alloc(length);
          await handle.read(data, 0, length, f.size - length);
          for (const line of data.toString('utf8').split('\n').reverse()) {
            if (!line || previous.length >= this.config.events) continue;
            try {
              const event = JSON.parse(line);
              if (this.valid(event)) previous.push(event);
            } catch { /* Dernière ligne interrompue. */ }
          }
        } finally { await handle.close(); }
      }
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') this.degraded = true;
    }
    recent.reverse();
    if (cutoff === undefined) recent.splice(this.config.events - Math.min(previous.length, Math.floor(this.config.events / 5)));
    const events = [...recent, ...previous].filter(event => cutoff === undefined ||
      (Date.parse(event.utc) >= cutoff - 120000 && Date.parse(event.utc) <= cutoff));
    return { directory: this.directory, degraded: this.degraded, events: events.slice(0, this.config.events) };
  }
}
