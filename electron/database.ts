import { isSpecialRole, specialTitles, type SpecialDocumentRole } from './special-roles.js';
import Database from 'better-sqlite3';
import fs from 'node:fs';
import path from 'node:path';

export type ContentFormat = 'plain' | 'markdown' | 'rich';
export type DocumentStatus = 'draft' | 'active' | 'to_review' | 'final' | 'archived';
export type { SpecialDocumentRole };
export type CatalogSortField =
  | 'title'
  | 'folder'
  | 'status'
  | 'favorite'
  | 'created_at'
  | 'updated_at';
export type CatalogSortDirection = 'asc' | 'desc';
export type SearchTextField = 'title' | 'content' | 'notes';
export type SearchMatchMode = 'all' | 'any' | 'phrase';
export type DatePeriod = 'all' | 'last7days' | 'last15days' | 'last30days' | 'thisYear' | 'custom';
export type CreatedPeriod = Exclude<DatePeriod, 'custom'>;
export type SearchSortField = 'relevance' | CatalogSortField;

export interface SearchDateFilter {
  period: DatePeriod;
  from: string | null;
  to: string | null;
}

export interface SearchFolderSelection {
  folderIds: number[];
  includeUnclassified: boolean;
}

export interface DocumentCatalogOptions {
  sortBy: CatalogSortField;
  direction: CatalogSortDirection;
}

export interface CatalogDocument {
  id: number;
  title: string;
  folderId: number | null;
  folderName: string | null;
  status: DocumentStatus;
  favorite: boolean;
  createdAt: string;
  updatedAt: string;
  specialRole: SpecialDocumentRole | null;
}

export interface SearchDocument extends CatalogDocument {
  snippet: string | null;
  relevance: number | null;
}

export interface SearchDocumentsOptions {
  query: string;
  fields: SearchTextField[];
  matchMode: SearchMatchMode;
  folderSelection: SearchFolderSelection;
  statuses: DocumentStatus[];
  favoriteOnly: boolean;
  created: SearchDateFilter;
  modified: SearchDateFilter;
  sortBy: SearchSortField;
  direction: CatalogSortDirection;
}

export interface SavedSearchSummary {
  id: number;
  name: string;
  updatedAt: string;
}

export interface SavedSearchInput extends SearchDocumentsOptions {
  name: string;
}

export interface SavedSearchDefinition extends SavedSearchInput {
  id: number;
  createdAt: string;
  updatedAt: string;
}

export interface TextDocument {
  id: number;
  title: string;
  content: string;
  content_format: ContentFormat;
  status: DocumentStatus;
  favorite: number;
  folder_id: number | null;
  special_role: SpecialDocumentRole | null;
  created_at: string;
  updated_at: string;
  last_opened_at: string | null;
  deleted_at: string | null;
  notes: string;
}

export interface Folder {
  id: number;
  name: string;
  parent_id: number | null;
  position: number;
  created_at: string;
  updated_at: string;
}

export interface DocumentInput {
  title: string;
  content: string;
  notes: string;
  status: DocumentStatus;
  favorite: boolean;
  folder_id: number | null;
}

export const CURRENT_SCHEMA_VERSION = 6;
export const TEXTOTHEQUE_APPLICATION_ID = 0x5445584f;
export const MAX_AUTOMATIC_DOCUMENTS_PER_DAY = 99;
export const SEARCH_SNIPPET_START = '\uE000';
export const SEARCH_SNIPPET_END = '\uE001';

export type LibraryCompatibility = 'compatible' | 'legacy-textotheque' | 'too-new' | 'foreign' | 'invalid';

export interface LibraryInfo {
  path: string;
  fileName: string;
  applicationId: number;
  userVersion: number;
  isTextotheque: boolean;
}

export interface LibraryInspection {
  path: string;
  fileName: string;
  readable: boolean;
  applicationId: number | null;
  userVersion: number | null;
  isTextotheque: boolean;
  compatibility: LibraryCompatibility;
}

export interface LibraryBackupResult {
  canceled: boolean;
  path: string | null;
  fileName: string | null;
  error: 'same-source' | null;
}

export interface PreMigrationBackupResult {
  path: string;
  inspection: LibraryInspection;
}

function nowIso(date = new Date()): string {
  return date.toISOString();
}

export function quoteFts5Value(value: string): string {
  return `"${value.replace(/"/g, '""')}"`;
}

export function datePeriodStartIso(period: CreatedPeriod, referenceDate = new Date()): string | null {
  if (period === 'all') return null;
  const start = new Date(referenceDate);
  start.setHours(0, 0, 0, 0);
  if (period === 'thisYear') {
    start.setMonth(0, 1);
    return start.toISOString();
  }
  const dayCounts: Record<Exclude<CreatedPeriod, 'all' | 'thisYear'>, number> = {
    last7days: 7,
    last15days: 15,
    last30days: 30,
  };
  if (!Object.prototype.hasOwnProperty.call(dayCounts, period)) {
    throw new Error(`Période de date inconnue: ${String(period)}.`);
  }
  start.setDate(start.getDate() - (dayCounts[period as keyof typeof dayCounts] - 1));
  return start.toISOString();
}

export function createdPeriodStartIso(period: CreatedPeriod, referenceDate = new Date()): string | null {
  return datePeriodStartIso(period, referenceDate);
}

export interface SearchDateBounds {
  lower: string | null;
  upperExclusive: string | null;
}

function parseLocalCivilDate(value: string, label: string): Date {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) throw new Error(`${label} doit être une date civile valide.`);
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(year, month - 1, day, 0, 0, 0, 0);
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) {
    throw new Error(`${label} doit être une date civile valide.`);
  }
  return date;
}

export function searchDateBounds(filter: SearchDateFilter, referenceDate = new Date()): SearchDateBounds {
  const allowedPeriods: DatePeriod[] = ['all', 'last7days', 'last15days', 'last30days', 'thisYear', 'custom'];
  if (!filter || !allowedPeriods.includes(filter.period)) {
    throw new Error(`Période de recherche inconnue: ${String(filter?.period)}.`);
  }
  if (filter.period === 'all') return { lower: null, upperExclusive: null };
  if (filter.period !== 'custom') {
    const upperExclusive = new Date(referenceDate);
    upperExclusive.setHours(0, 0, 0, 0);
    upperExclusive.setDate(upperExclusive.getDate() + 1);
    return { lower: datePeriodStartIso(filter.period, referenceDate), upperExclusive: upperExclusive.toISOString() };
  }

  const fromDate = filter.from ? parseLocalCivilDate(filter.from, 'La date de début') : null;
  const toDate = filter.to ? parseLocalCivilDate(filter.to, 'La date de fin') : null;
  if (fromDate && toDate && fromDate.getTime() > toDate.getTime()) {
    throw new Error('La date de début doit précéder la date de fin.');
  }
  if (toDate) toDate.setDate(toDate.getDate() + 1);
  return {
    lower: fromDate?.toISOString() ?? null,
    upperExclusive: toDate?.toISOString() ?? null,
  };
}

export function buildSafeFtsQuery(query: string, fields: SearchTextField[], matchMode: SearchMatchMode): string {
  const fieldNames: Record<SearchTextField, string> = {
    title: 'title',
    content: 'content',
    notes: 'notes',
  };
  const uniqueFields = [...new Set(fields)];
  if (uniqueFields.length === 0) {
    throw new Error('Choisissez au moins une zone de recherche.');
  }
  if (uniqueFields.some((field) => !Object.prototype.hasOwnProperty.call(fieldNames, field))) {
    throw new Error('Zone de recherche inconnue.');
  }
  if (!['all', 'any', 'phrase'].includes(matchMode)) {
    throw new Error(`Mode de correspondance inconnu: ${String(matchMode)}.`);
  }
  const selectedColumns = uniqueFields.map((field) => fieldNames[field]).join(' ');
  const trimmedQuery = query.trim();
  const expression = matchMode === 'phrase'
    ? quoteFts5Value(trimmedQuery)
    : trimmedQuery
        .split(/\s+/u)
        .map((term) => `${quoteFts5Value(term)}*`)
        .join(matchMode === 'all' ? ' AND ' : matchMode === 'any' ? ' OR ' : '');
  return `{${selectedColumns}} : (${expression})`;
}

interface StructuredSearchSql {
  commonTableExpression: string;
  predicates: string[];
  parameters: Record<string, string | number>;
}

function buildStructuredSearchSql(options: SearchDocumentsOptions, referenceDate: Date): StructuredSearchSql {
  const predicates = ['d.deleted_at IS NULL'];
  const parameters: Record<string, string | number> = {};

  if (!options.folderSelection || !Array.isArray(options.folderSelection.folderIds) ||
      typeof options.folderSelection.includeUnclassified !== 'boolean') {
    throw new Error('Sélection de dossiers invalide.');
  }
  const folderIds = [...new Set(options.folderSelection.folderIds)];
  if (folderIds.some((folderId) => !Number.isSafeInteger(folderId) || folderId <= 0)) {
    throw new Error('La sélection de dossiers contient un identifiant invalide.');
  }
  const selectedFolderSql = folderIds.map((folderId, index) => {
    parameters[`folderId${index}`] = folderId;
    return `SELECT @folderId${index} AS id`;
  }).join('\n  UNION\n  ');
  const commonTableExpression = folderIds.length > 0
    ? `WITH RECURSIVE selected_folders(id) AS (
  ${selectedFolderSql}
), folder_scope(id) AS (
  SELECT id FROM selected_folders
  UNION
  SELECT f.id
  FROM folders f
  JOIN folder_scope parent ON f.parent_id = parent.id
)`
    : '';
  if (folderIds.length > 0 && options.folderSelection.includeUnclassified) {
    predicates.push('(d.folder_id IN (SELECT id FROM folder_scope) OR d.folder_id IS NULL)');
  } else if (folderIds.length > 0) {
    predicates.push('d.folder_id IN (SELECT id FROM folder_scope)');
  } else if (options.folderSelection.includeUnclassified) {
    predicates.push('d.folder_id IS NULL');
  }

  const statuses: DocumentStatus[] = ['draft', 'active', 'to_review', 'final', 'archived'];
  if (!Array.isArray(options.statuses)) throw new Error('Sélection de statuts invalide.');
  const selectedStatuses = [...new Set(options.statuses)];
  if (selectedStatuses.some((status) => !statuses.includes(status))) {
    throw new Error('La sélection contient un statut inconnu.');
  }
  if (selectedStatuses.length > 0) {
    const placeholders = selectedStatuses.map((status, index) => {
      parameters[`status${index}`] = status;
      return `@status${index}`;
    });
    predicates.push(`d.status IN (${placeholders.join(', ')})`);
  }

  if (typeof options.favoriteOnly !== 'boolean') throw new Error('Filtre favori invalide.');
  if (options.favoriteOnly) predicates.push('d.favorite = 1');

  const dateFilters: Array<{ column: 'created_at' | 'updated_at'; prefix: 'created' | 'modified'; filter: SearchDateFilter }> = [
    { column: 'created_at', prefix: 'created', filter: options.created },
    { column: 'updated_at', prefix: 'modified', filter: options.modified },
  ];
  for (const { column, prefix, filter } of dateFilters) {
    const bounds = searchDateBounds(filter, referenceDate);
    if (bounds.lower) {
      predicates.push(`d.${column} >= @${prefix}Lower`);
      parameters[`${prefix}Lower`] = bounds.lower;
    }
    if (bounds.upperExclusive) {
      predicates.push(`d.${column} < @${prefix}UpperExclusive`);
      parameters[`${prefix}UpperExclusive`] = bounds.upperExclusive;
    }
  }

  return { commonTableExpression, predicates, parameters };
}

const searchFieldOrder: SearchTextField[] = ['title', 'content', 'notes'];
const documentStatusOrder: DocumentStatus[] = ['draft', 'active', 'to_review', 'final', 'archived'];
const searchMatchModes: SearchMatchMode[] = ['all', 'any', 'phrase'];
const searchSortFields: SearchSortField[] = ['relevance', 'title', 'folder', 'status', 'favorite', 'created_at', 'updated_at'];

function normalizedSavedSearchDate(filter: SearchDateFilter, label: string): SearchDateFilter {
  if (!filter) throw new Error(`${label} : filtre de date manquant.`);
  searchDateBounds(filter);
  if (filter.period === 'custom') {
    if (!filter.from && !filter.to) throw new Error(`${label} : une plage personnalisée exige au moins une borne.`);
    return { period: filter.period, from: filter.from, to: filter.to };
  }
  if (filter.from || filter.to) throw new Error(`${label} : les dates civiles sont réservées aux plages personnalisées.`);
  return { period: filter.period, from: null, to: null };
}

function normalizeSavedSearchInput(input: SavedSearchInput): SavedSearchInput {
  const name = input?.name?.trim() ?? '';
  if (name.length < 1 || name.length > 120) {
    throw new Error('Le nom de la recherche doit contenir entre 1 et 120 caractères.');
  }
  const query = input.query.trim();
  if (!Array.isArray(input.fields) || input.fields.some((field) => !searchFieldOrder.includes(field))) {
    throw new Error('La recherche contient une zone inconnue.');
  }
  const fields = searchFieldOrder.filter((field) => input.fields.includes(field));
  if (query && fields.length === 0) throw new Error('Une recherche textuelle exige au moins une zone.');
  if (!searchMatchModes.includes(input.matchMode)) throw new Error('Mode de correspondance inconnu.');
  if (!input.folderSelection || !Array.isArray(input.folderSelection.folderIds) ||
      typeof input.folderSelection.includeUnclassified !== 'boolean') {
    throw new Error('Sélection de dossiers invalide.');
  }
  const folderIds = [...new Set(input.folderSelection.folderIds)].sort((left, right) => left - right);
  if (folderIds.some((folderId) => !Number.isSafeInteger(folderId) || folderId <= 0)) {
    throw new Error('La sélection de dossiers contient un identifiant invalide.');
  }
  if (!Array.isArray(input.statuses) || input.statuses.some((status) => !documentStatusOrder.includes(status))) {
    throw new Error('La sélection contient un statut inconnu.');
  }
  const statuses = documentStatusOrder.filter((status) => input.statuses.includes(status));
  if (typeof input.favoriteOnly !== 'boolean') throw new Error('Filtre favori invalide.');
  if (!searchSortFields.includes(input.sortBy)) throw new Error('Champ de tri recherche inconnu.');
  if (!['asc', 'desc'].includes(input.direction)) throw new Error('Direction de tri recherche inconnue.');
  if (!query && input.sortBy === 'relevance') throw new Error('Le tri par pertinence exige une recherche textuelle.');

  return {
    name,
    query,
    fields,
    matchMode: input.matchMode,
    folderSelection: { folderIds, includeUnclassified: input.folderSelection.includeUnclassified },
    statuses,
    favoriteOnly: input.favoriteOnly,
    created: normalizedSavedSearchDate(input.created, 'Création'),
    modified: normalizedSavedSearchDate(input.modified, 'Modification'),
    sortBy: input.sortBy,
    direction: input.direction,
  };
}

interface SavedSearchRow {
  id: number;
  name: string;
  query_text: string;
  search_title: number;
  search_content: number;
  search_notes: number;
  match_mode: SearchMatchMode;
  include_unclassified: number;
  favorite_only: number;
  created_period: DatePeriod;
  created_from: string | null;
  created_to: string | null;
  modified_period: DatePeriod;
  modified_from: string | null;
  modified_to: string | null;
  sort_field: SearchSortField;
  sort_direction: CatalogSortDirection;
  created_at: string;
  updated_at: string;
}

function savedSearchDefinition(
  row: SavedSearchRow,
  folderIds: number[],
  statuses: DocumentStatus[]
): SavedSearchDefinition {
  return {
    id: row.id,
    name: row.name,
    query: row.query_text,
    fields: searchFieldOrder.filter((field) => ({
      title: row.search_title,
      content: row.search_content,
      notes: row.search_notes,
    })[field] === 1),
    matchMode: row.match_mode,
    folderSelection: { folderIds, includeUnclassified: row.include_unclassified === 1 },
    statuses,
    favoriteOnly: row.favorite_only === 1,
    created: { period: row.created_period, from: row.created_from, to: row.created_to },
    modified: { period: row.modified_period, from: row.modified_from, to: row.modified_to },
    sortBy: row.sort_field,
    direction: row.sort_direction,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function localDocumentTitleDate(date: Date): string {
  return `${date.getFullYear()}${String(date.getMonth() + 1).padStart(2, '0')}${String(date.getDate()).padStart(2, '0')}`;
}

export function isAutomaticDocumentTitle(title: string): boolean {
  return /^tot_\d{8}_(?:0[1-9]|[1-9]\d)$/.test(title);
}

// Application writes timestamps explicitly through nowIso(); SQL defaults are fallback only.
const fullTextSchema = `
CREATE VIRTUAL TABLE IF NOT EXISTS documents_fts USING fts5(
  title,
  content,
  notes,
  content='documents',
  content_rowid='id',
  tokenize='unicode61 remove_diacritics 2'
);

CREATE TRIGGER IF NOT EXISTS documents_fts_after_insert
AFTER INSERT ON documents
BEGIN
  INSERT INTO documents_fts(rowid, title, content, notes)
  VALUES (new.id, new.title, new.content, new.notes);
END;

CREATE TRIGGER IF NOT EXISTS documents_fts_after_delete
AFTER DELETE ON documents
BEGIN
  INSERT INTO documents_fts(documents_fts, rowid, title, content, notes)
  VALUES ('delete', old.id, old.title, old.content, old.notes);
END;

CREATE TRIGGER IF NOT EXISTS documents_fts_after_text_update
AFTER UPDATE OF title, content, notes ON documents
WHEN old.title IS NOT new.title OR old.content IS NOT new.content OR old.notes IS NOT new.notes
BEGIN
  INSERT INTO documents_fts(documents_fts, rowid, title, content, notes)
  VALUES ('delete', old.id, old.title, old.content, old.notes);
  INSERT INTO documents_fts(rowid, title, content, notes)
  VALUES (new.id, new.title, new.content, new.notes);
END;
`;

const savedSearchSchema = `
CREATE TABLE IF NOT EXISTS saved_searches (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE CHECK (length(name) BETWEEN 1 AND 120 AND name = trim(name)),
  query_text TEXT NOT NULL DEFAULT '',
  search_title INTEGER NOT NULL CHECK (search_title IN (0, 1)),
  search_content INTEGER NOT NULL CHECK (search_content IN (0, 1)),
  search_notes INTEGER NOT NULL CHECK (search_notes IN (0, 1)),
  match_mode TEXT NOT NULL CHECK (match_mode IN ('all', 'any', 'phrase')),
  include_unclassified INTEGER NOT NULL CHECK (include_unclassified IN (0, 1)),
  favorite_only INTEGER NOT NULL CHECK (favorite_only IN (0, 1)),
  created_period TEXT NOT NULL CHECK (created_period IN ('all', 'last7days', 'last15days', 'last30days', 'thisYear', 'custom')),
  created_from TEXT,
  created_to TEXT,
  modified_period TEXT NOT NULL CHECK (modified_period IN ('all', 'last7days', 'last15days', 'last30days', 'thisYear', 'custom')),
  modified_from TEXT,
  modified_to TEXT,
  sort_field TEXT NOT NULL CHECK (sort_field IN ('relevance', 'title', 'folder', 'status', 'favorite', 'created_at', 'updated_at')),
  sort_direction TEXT NOT NULL CHECK (sort_direction IN ('asc', 'desc')),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  CHECK (
    (created_period = 'custom' AND (created_from IS NOT NULL OR created_to IS NOT NULL)) OR
    (created_period <> 'custom' AND created_from IS NULL AND created_to IS NULL)
  ),
  CHECK (
    (modified_period = 'custom' AND (modified_from IS NOT NULL OR modified_to IS NOT NULL)) OR
    (modified_period <> 'custom' AND modified_from IS NULL AND modified_to IS NULL)
  ),
  CHECK (query_text = '' OR search_title = 1 OR search_content = 1 OR search_notes = 1),
  CHECK (query_text <> '' OR sort_field <> 'relevance')
);

CREATE TABLE IF NOT EXISTS saved_search_folders (
  saved_search_id INTEGER NOT NULL,
  folder_id INTEGER NOT NULL,
  PRIMARY KEY (saved_search_id, folder_id)
);

CREATE TABLE IF NOT EXISTS saved_search_statuses (
  saved_search_id INTEGER NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('draft', 'active', 'to_review', 'final', 'archived')),
  PRIMARY KEY (saved_search_id, status)
);
`;

const roleDomainV6 = "'reminder', 'wish', 'ideas', 'todo', 'todo_now'";
const documentsSchema = `CREATE TABLE IF NOT EXISTS documents (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL DEFAULT '',
  content TEXT NOT NULL DEFAULT '',
  content_format TEXT NOT NULL DEFAULT 'plain' CHECK (content_format IN ('plain', 'markdown', 'rich')),
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'active', 'to_review', 'final', 'archived')),
  favorite INTEGER NOT NULL DEFAULT 0 CHECK (favorite IN (0, 1)),
  folder_id INTEGER,
  special_role TEXT CHECK (special_role IS NULL OR special_role IN (${roleDomainV6})),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  last_opened_at TEXT,
  deleted_at TEXT,
  notes TEXT NOT NULL DEFAULT ''
);`;

const currentSchema = `
${documentsSchema}

CREATE TABLE IF NOT EXISTS folders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  parent_id INTEGER,
  position INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (parent_id) REFERENCES folders(id) ON DELETE SET NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_documents_special_role_unique
ON documents(special_role)
WHERE special_role IS NOT NULL;

${fullTextSchema}
${savedSearchSchema}`;

interface SchemaMigration {
  version: number;
  name: string;
  migrate: (db: Database.Database) => void;
}

function tableExists(db: Database.Database, tableName: string): boolean {
  return Boolean(
    db.prepare(`SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = ?`).get(tableName)
  );
}

function columnExists(db: Database.Database, tableName: string, columnName: string): boolean {
  const columns = db.prepare(`PRAGMA table_info(${tableName})`).all() as Array<{ name: string }>;
  return columns.some((column) => column.name === columnName);
}

function indexExists(db: Database.Database, indexName: string): boolean {
  return Boolean(db.prepare(`SELECT 1 FROM sqlite_master WHERE type = 'index' AND name = ?`).get(indexName));
}

function triggerExists(db: Database.Database, triggerName: string): boolean {
  return Boolean(db.prepare(`SELECT 1 FROM sqlite_master WHERE type = 'trigger' AND name = ?`).get(triggerName));
}

const legacyDocumentColumns = [
  'id',
  'title',
  'content',
  'content_format',
  'status',
  'favorite',
  'created_at',
  'updated_at',
  'last_opened_at',
  'notes',
];
const currentFolderColumns = ['id', 'name', 'parent_id', 'position', 'created_at', 'updated_at'];
const savedSearchColumns = [
  'id', 'name', 'query_text', 'search_title', 'search_content', 'search_notes', 'match_mode',
  'include_unclassified', 'favorite_only', 'created_period', 'created_from', 'created_to',
  'modified_period', 'modified_from', 'modified_to', 'sort_field', 'sort_direction', 'created_at', 'updated_at',
];
const savedSearchFolderColumns = ['saved_search_id', 'folder_id'];
const savedSearchStatusColumns = ['saved_search_id', 'status'];

function hasExactColumns(db: Database.Database, tableName: string, expectedColumns: string[]): boolean {
  if (!tableExists(db, tableName)) {
    return false;
  }

  const actualColumns = (db.pragma(`table_info(${tableName})`) as Array<{ name: string }>).map(
    (column) => column.name
  );
  return (
    actualColumns.length === expectedColumns.length &&
    expectedColumns.every((columnName) => actualColumns.includes(columnName))
  );
}

function hasOnlyHistoricalTables(db: Database.Database, expectedTables: string[]): boolean {
  const tables = db
    .prepare(`SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name`)
    .all() as Array<{ name: string }>;
  return (
    tables.length === expectedTables.length &&
    expectedTables.every((tableName) => tables.some((table) => table.name === tableName))
  );
}

function roleSchemaVersion(db: Database.Database): 5 | 6 | null {
  const sql = db.prepare("SELECT sql FROM sqlite_master WHERE type='table' AND name='documents'").pluck().get() as string;
  const index = db.prepare("SELECT sql FROM sqlite_master WHERE type='index' AND name='idx_documents_special_role_unique'").pluck().get() as string | undefined;
  if (index?.replace(/\s+/g, '').toLowerCase() !==
      'createuniqueindexidx_documents_special_role_uniqueondocuments(special_role)wherespecial_roleisnotnull') return null;
  const compact = sql.replace(/\s+/g, '').toLowerCase();
  const check = (roles: string) => compact.includes(
    `check(special_roleisnullorspecial_rolein(${roles.replaceAll(' ', '')}))`
  );
  if (check(roleDomainV6)) return 6;
  return check("'todo'") ? 5 : null;
}

function inferKnownTextothequeSchemaVersion(db: Database.Database): number | null {
  const documentColumnsV0 = legacyDocumentColumns;
  const documentColumnsV1 = [...legacyDocumentColumns, 'deleted_at'];
  const documentColumnsV2 = [...legacyDocumentColumns, 'deleted_at', 'folder_id'];
  const documentColumnsV3 = [...documentColumnsV2, 'special_role'];

  if (
    hasOnlyHistoricalTables(db, [
      'documents',
      'documents_fts',
      'documents_fts_config',
      'documents_fts_data',
      'documents_fts_docsize',
      'documents_fts_idx',
      'folders',
      'saved_search_folders',
      'saved_search_statuses',
      'saved_searches',
    ]) &&
    hasExactColumns(db, 'documents', documentColumnsV3) &&
    hasExactColumns(db, 'folders', currentFolderColumns) &&
    hasExactColumns(db, 'saved_searches', savedSearchColumns) &&
    hasExactColumns(db, 'saved_search_folders', savedSearchFolderColumns) &&
    hasExactColumns(db, 'saved_search_statuses', savedSearchStatusColumns) &&
    indexExists(db, 'idx_documents_special_role_unique') &&
    triggerExists(db, 'documents_fts_after_insert') &&
    triggerExists(db, 'documents_fts_after_delete') &&
    triggerExists(db, 'documents_fts_after_text_update')
  ) {
    return roleSchemaVersion(db);
  }

  if (
    hasOnlyHistoricalTables(db, [
      'documents',
      'documents_fts',
      'documents_fts_config',
      'documents_fts_data',
      'documents_fts_docsize',
      'documents_fts_idx',
      'folders',
    ]) &&
    hasExactColumns(db, 'documents', documentColumnsV3) &&
    hasExactColumns(db, 'folders', currentFolderColumns) &&
    indexExists(db, 'idx_documents_special_role_unique') &&
    triggerExists(db, 'documents_fts_after_insert') &&
    triggerExists(db, 'documents_fts_after_delete') &&
    triggerExists(db, 'documents_fts_after_text_update')
  ) {
    return roleSchemaVersion(db) === 5 ? 4 : null;
  }

  if (
    hasOnlyHistoricalTables(db, ['documents', 'folders']) &&
    hasExactColumns(db, 'documents', documentColumnsV3) &&
    hasExactColumns(db, 'folders', currentFolderColumns) &&
    indexExists(db, 'idx_documents_special_role_unique')
  ) {
    return roleSchemaVersion(db) === 5 ? 3 : null;
  }

  if (
    hasOnlyHistoricalTables(db, ['documents', 'folders']) &&
    hasExactColumns(db, 'documents', documentColumnsV2) &&
    hasExactColumns(db, 'folders', currentFolderColumns)
  ) {
    return 2;
  }
  if (hasOnlyHistoricalTables(db, ['documents']) && hasExactColumns(db, 'documents', documentColumnsV1)) {
    return 1;
  }
  if (hasOnlyHistoricalTables(db, ['documents']) && hasExactColumns(db, 'documents', documentColumnsV0)) {
    return 0;
  }
  return null;
}

function isKnownSchemaForDeclaredVersion(db: Database.Database, declaredVersion: number): boolean {
  const inferredVersion = inferKnownTextothequeSchemaVersion(db);
  return declaredVersion === 0 ? inferredVersion !== null : inferredVersion === declaredVersion;
}

function getApplicationId(db: Database.Database): number {
  return db.pragma('application_id', { simple: true }) as number;
}

function getUserVersion(db: Database.Database): number {
  return db.pragma('user_version', { simple: true }) as number;
}

function inspectOpenDatabase(db: Database.Database, dbPath: string): LibraryInspection {
  const applicationId = getApplicationId(db);
  const userVersion = getUserVersion(db);
  const base = {
    path: path.resolve(dbPath),
    fileName: path.basename(dbPath),
    readable: true,
    applicationId,
    userVersion,
  };

  if (applicationId !== 0 && applicationId !== TEXTOTHEQUE_APPLICATION_ID) {
    return { ...base, isTextotheque: false, compatibility: 'foreign' };
  }
  if (applicationId === TEXTOTHEQUE_APPLICATION_ID) {
    if (userVersion > CURRENT_SCHEMA_VERSION) {
      return { ...base, isTextotheque: true, compatibility: 'too-new' };
    }
    if (!isKnownSchemaForDeclaredVersion(db, userVersion)) {
      return { ...base, isTextotheque: true, compatibility: 'invalid' };
    }
    return {
      ...base,
      isTextotheque: true,
      compatibility: userVersion === CURRENT_SCHEMA_VERSION ? 'compatible' : 'legacy-textotheque',
    };
  }

  if (userVersion <= CURRENT_SCHEMA_VERSION && isKnownSchemaForDeclaredVersion(db, userVersion)) {
    return { ...base, isTextotheque: true, compatibility: 'legacy-textotheque' };
  }
  return { ...base, isTextotheque: false, compatibility: 'foreign' };
}

export function inspectTextothequeLibrary(dbPath: string): LibraryInspection {
  const resolvedPath = path.resolve(dbPath);
  let inspectionDb: Database.Database | null = null;
  try {
    inspectionDb = new Database(resolvedPath, { readonly: true, fileMustExist: true });
    return inspectOpenDatabase(inspectionDb, resolvedPath);
  } catch {
    return {
      path: resolvedPath,
      fileName: path.basename(resolvedPath),
      readable: false,
      applicationId: null,
      userVersion: null,
      isTextotheque: false,
      compatibility: 'invalid',
    };
  } finally {
    inspectionDb?.close();
  }
}

interface LibraryContentFingerprint {
  documents: number;
  documentPayload: number;
  favorites: number;
  deleted: number;
  folders: number;
  folderPayload: number;
}

function fingerprintLibrary(db: Database.Database): LibraryContentFingerprint {
  const deletedExpression = columnExists(db, 'documents', 'deleted_at')
    ? 'COALESCE(SUM(deleted_at IS NOT NULL), 0)'
    : '0';
  const documentSummary = db
    .prepare(
      `SELECT COUNT(*) AS count,
              COALESCE(SUM(length(title) + length(content) + length(notes)), 0) AS payload,
              COALESCE(SUM(favorite), 0) AS favorites,
              ${deletedExpression} AS deleted
       FROM documents`
    )
    .get() as { count: number; payload: number; favorites: number; deleted: number };
  const hasFolders = tableExists(db, 'folders');
  const folderSummary = hasFolders
    ? (db
        .prepare(
          `SELECT COUNT(*) AS count,
                  COALESCE(SUM(length(name)), 0) AS payload
           FROM folders`
        )
        .get() as { count: number; payload: number })
    : { count: 0, payload: 0 };

  return {
    documents: documentSummary.count,
    documentPayload: documentSummary.payload,
    favorites: documentSummary.favorites,
    deleted: documentSummary.deleted,
    folders: folderSummary.count,
    folderPayload: folderSummary.payload,
  };
}

function backupTimestamp(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}_${String(now.getHours()).padStart(2, '0')}${String(now.getMinutes()).padStart(2, '0')}${String(now.getSeconds()).padStart(2, '0')}_${String(now.getMilliseconds()).padStart(3, '0')}`;
}

function availablePreMigrationBackupPath(source: LibraryInspection): string {
  const extension = path.extname(source.fileName);
  const baseName = path.basename(source.fileName, extension);
  const operation =
    source.userVersion !== null && source.userVersion < CURRENT_SCHEMA_VERSION
      ? `pre-migration_v${source.userVersion}-to-v${CURRENT_SCHEMA_VERSION}`
      : 'pre-adoption';
  const stem = `${baseName}_${operation}_${backupTimestamp()}`;
  let candidate = path.join(path.dirname(source.path), `${stem}.sqlite`);
  let suffix = 2;
  while (fs.existsSync(candidate)) {
    candidate = path.join(path.dirname(source.path), `${stem}_${suffix}.sqlite`);
    suffix += 1;
  }
  return candidate;
}

export async function createVerifiedPreMigrationBackup(
  sourceInspection: LibraryInspection,
  backupDirectory?: string
): Promise<PreMigrationBackupResult> {
  if (
    !sourceInspection.readable ||
    !sourceInspection.isTextotheque ||
    sourceInspection.compatibility !== 'legacy-textotheque' ||
    sourceInspection.userVersion === null
  ) {
    throw new Error("La source n'est pas une bibliothèque legacy sauvegardable avant migration.");
  }

  const destinationPath = availablePreMigrationBackupPath(backupDirectory
    ? { ...sourceInspection, path: path.join(backupDirectory, sourceInspection.fileName) }
    : sourceInspection);
  let sourceDb: Database.Database | null = null;
  let destinationDb: Database.Database | null = null;
  try {
    sourceDb = new Database(sourceInspection.path, { readonly: true, fileMustExist: true });
    const sourceFingerprint = fingerprintLibrary(sourceDb);
    await sourceDb.backup(destinationPath);
    sourceDb.close();
    sourceDb = null;

    const backupInspection = inspectTextothequeLibrary(destinationPath);
    if (
      !backupInspection.readable ||
      !backupInspection.isTextotheque ||
      backupInspection.compatibility !== sourceInspection.compatibility ||
      backupInspection.applicationId !== sourceInspection.applicationId ||
      backupInspection.userVersion !== sourceInspection.userVersion
    ) {
      throw new Error("Le backup pré-migration ne correspond pas à l'identité et à la version de la source.");
    }

    destinationDb = new Database(destinationPath, { readonly: true, fileMustExist: true });
    if (destinationDb.pragma('integrity_check', { simple: true }) !== 'ok') {
      throw new Error('Sauvegarde pré-migration corrompue.');
    }
    const destinationFingerprint = fingerprintLibrary(destinationDb);
    if (JSON.stringify(destinationFingerprint) !== JSON.stringify(sourceFingerprint)) {
      throw new Error("Le contenu représentatif du backup pré-migration ne correspond pas à la source.");
    }

    return { path: destinationPath, inspection: backupInspection };
  } finally {
    destinationDb?.close();
    sourceDb?.close();
  }
}

const schemaMigrations: SchemaMigration[] = [
  {
    version: 1,
    name: 'add documents.deleted_at',
    migrate: (db) => {
      if (!columnExists(db, 'documents', 'deleted_at')) {
        db.exec(`ALTER TABLE documents ADD COLUMN deleted_at TEXT`);
      }
    },
  },
  {
    version: 2,
    name: 'add folders and documents.folder_id',
    migrate: (db) => {
      db.exec(`
        CREATE TABLE IF NOT EXISTS folders (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          name TEXT NOT NULL,
          parent_id INTEGER,
          position INTEGER NOT NULL DEFAULT 0,
          created_at TEXT NOT NULL DEFAULT (datetime('now')),
          updated_at TEXT NOT NULL DEFAULT (datetime('now')),
          FOREIGN KEY (parent_id) REFERENCES folders(id) ON DELETE SET NULL
        )
      `);
      if (!columnExists(db, 'documents', 'folder_id')) {
        db.exec(`ALTER TABLE documents ADD COLUMN folder_id INTEGER`);
      }
    },
  },
  {
    version: 3,
    name: 'add documents.special_role and unique role index',
    migrate: (db) => {
      if (!columnExists(db, 'documents', 'special_role')) {
        db.exec(
          `ALTER TABLE documents
           ADD COLUMN special_role TEXT
           CHECK (special_role IS NULL OR special_role IN ('todo'))`
        );
      }
      db.exec(
        `CREATE UNIQUE INDEX IF NOT EXISTS idx_documents_special_role_unique
         ON documents(special_role)
         WHERE special_role IS NOT NULL`
      );
    },
  },
  {
    version: 4,
    name: 'add external-content FTS5 document index',
    migrate: (db) => {
      db.exec(fullTextSchema);
      db.prepare(`INSERT INTO documents_fts(documents_fts) VALUES ('rebuild')`).run();
      db.prepare(`INSERT INTO documents_fts(documents_fts, rank) VALUES ('integrity-check', 1)`).run();
    },
  },
  {
    version: 5,
    name: 'add persistent saved searches',
    migrate: (db) => {
      db.exec(savedSearchSchema);
    },
  },
  {
    version: 6,
    name: 'extend permanent document roles',
    migrate: (db) => {
      if (roleSchemaVersion(db) === 6) return;
      // Column order differs between fresh v5 and libraries upgraded from v2.
      const columns = [...legacyDocumentColumns, 'deleted_at', 'folder_id', 'special_role'].join(', ');
      const sequence = db.prepare("SELECT CAST(seq AS TEXT) FROM sqlite_sequence WHERE name='documents'").pluck().get();
      const objects = db.prepare(`SELECT sql FROM sqlite_master WHERE tbl_name='documents'
        AND type IN ('index','trigger') AND sql IS NOT NULL ORDER BY rowid`).pluck().all() as string[];
      db.exec(documentsSchema.replace('IF NOT EXISTS documents', 'documents_v6'));
      db.exec(`INSERT INTO documents_v6 (${columns}) SELECT ${columns} FROM documents;
        DROP TABLE documents;
        ALTER TABLE documents_v6 RENAME TO documents;`);
      if (sequence !== undefined) {
        db.prepare("UPDATE sqlite_sequence SET seq=max(seq, CAST(? AS INTEGER)) WHERE name='documents'").run(sequence);
      }
      // FTS is external-content. Its rowids and text are unchanged, so do not feed it twice.
      for (const sql of objects) db.prepare(sql).run();
      db.prepare("INSERT INTO documents_fts(documents_fts, rank) VALUES ('integrity-check', 1)").run();
      if (inferKnownTextothequeSchemaVersion(db) !== 6 || db.pragma('integrity_check', { simple: true }) !== 'ok') {
        throw new Error('Migration des documents spéciaux non validée.');
      }
    },
  },
];

export class TextothequeDatabase {
  private db: Database.Database;
  private readonly dbPath: string;

  constructor(dbPath: string, reservedNewDatabase = false) {
    this.dbPath = path.resolve(dbPath);
    const databaseAlreadyExisted = fs.existsSync(this.dbPath) && !reservedNewDatabase;
    fs.mkdirSync(path.dirname(this.dbPath), { recursive: true });
    this.db = new Database(this.dbPath);

    try {
      this.assertAdoptableIdentity(databaseAlreadyExisted);
      this.db.pragma('journal_mode = WAL');
      this.initializeSchema(databaseAlreadyExisted);
      this.createIndexes();
      this.cleanupEmptyDraftDocuments();
    } catch (error) {
      this.db.close();
      throw error;
    }
  }

  private assertAdoptableIdentity(databaseAlreadyExisted: boolean): void {
    const applicationId = getApplicationId(this.db);
    const declaredVersion = this.getSchemaVersion();

    if (applicationId !== 0 && applicationId !== TEXTOTHEQUE_APPLICATION_ID) {
      throw new Error(`Cette base SQLite n'est pas une bibliothèque Textothèque.`);
    }
    if (declaredVersion > CURRENT_SCHEMA_VERSION) {
      throw new Error(
        `La base utilise le schema ${declaredVersion}, plus recent que le schema ${CURRENT_SCHEMA_VERSION} pris en charge.`
      );
    }
    if (
      databaseAlreadyExisted &&
      applicationId === 0 &&
      !isKnownSchemaForDeclaredVersion(this.db, declaredVersion)
    ) {
      throw new Error(`Cette base SQLite non signée ne correspond pas à un schéma historique Textothèque connu.`);
    }
    if (
      databaseAlreadyExisted &&
      applicationId === TEXTOTHEQUE_APPLICATION_ID &&
      !isKnownSchemaForDeclaredVersion(this.db, declaredVersion)
    ) {
      throw new Error(`Cette bibliothèque Textothèque déclare un schéma incohérent.`);
    }
  }

  private initializeSchema(databaseAlreadyExisted: boolean): void {
    const declaredVersion = this.getSchemaVersion();

    if (!databaseAlreadyExisted) {
      const createLatestSchema = this.db.transaction(() => {
        this.db.exec(currentSchema);
        this.validateCurrentSchema();
        this.setSchemaVersion(CURRENT_SCHEMA_VERSION);
        this.setApplicationId(TEXTOTHEQUE_APPLICATION_ID);
      });
      createLatestSchema();
      return;
    }

    if (declaredVersion === 0) {
      this.setSchemaVersion(this.inferUnversionedSchemaVersion());
    }

    this.validateSchemaVersion(this.getSchemaVersion());
    this.runMigrations();
    this.validateCurrentSchema();
    if (getApplicationId(this.db) === 0) {
      this.setApplicationId(TEXTOTHEQUE_APPLICATION_ID);
    }
  }

  private getSchemaVersion(): number {
    return this.db.pragma('user_version', { simple: true }) as number;
  }

  private setSchemaVersion(version: number): void {
    this.db.pragma(`user_version = ${version}`);
  }

  private setApplicationId(applicationId: number): void {
    this.db.pragma(`application_id = ${applicationId}`);
  }

  private inferUnversionedSchemaVersion(): number {
    const hasDeletedAt = columnExists(this.db, 'documents', 'deleted_at');
    const hasFolderId = columnExists(this.db, 'documents', 'folder_id');
    const hasSpecialRole = columnExists(this.db, 'documents', 'special_role');
    const hasFolders = tableExists(this.db, 'folders');

    if (
      hasDeletedAt &&
      hasFolderId &&
      hasSpecialRole &&
      hasFolders &&
      tableExists(this.db, 'documents_fts') &&
      triggerExists(this.db, 'documents_fts_after_insert') &&
      triggerExists(this.db, 'documents_fts_after_delete') &&
      triggerExists(this.db, 'documents_fts_after_text_update')
    ) {
      if (
        tableExists(this.db, 'saved_searches') &&
        tableExists(this.db, 'saved_search_folders') &&
        tableExists(this.db, 'saved_search_statuses')
      ) {
        return roleSchemaVersion(this.db) ?? 0;
      }
      return 4;
    }

    if (hasDeletedAt && hasFolderId && hasSpecialRole && hasFolders) {
      return 3;
    }
    if (hasDeletedAt && hasFolderId && hasFolders) {
      return 2;
    }
    if (hasDeletedAt) {
      return 1;
    }
    return 0;
  }

  private runMigrations(): void {
    let currentVersion = this.getSchemaVersion();

    for (const migration of schemaMigrations) {
      if (migration.version <= currentVersion) {
        continue;
      }

      const applyMigration = this.db.transaction(() => {
        migration.migrate(this.db);
        this.setSchemaVersion(migration.version);
      });
      applyMigration();
      currentVersion = migration.version;
    }

    if (currentVersion !== CURRENT_SCHEMA_VERSION) {
      throw new Error(
        `La base utilise le schema ${currentVersion}; le schema attendu est ${CURRENT_SCHEMA_VERSION}.`
      );
    }
  }

  private validateSchemaVersion(version: number): void {
    const missingStructures: string[] = [];
    if (version >= 1 && !columnExists(this.db, 'documents', 'deleted_at')) {
      missingStructures.push('documents.deleted_at');
    }
    if (version >= 2 && !columnExists(this.db, 'documents', 'folder_id')) {
      missingStructures.push('documents.folder_id');
    }
    if (version >= 2 && !tableExists(this.db, 'folders')) {
      missingStructures.push('folders');
    }
    if (version >= 3 && !columnExists(this.db, 'documents', 'special_role')) {
      missingStructures.push('documents.special_role');
    }
    if (version >= 4 && !tableExists(this.db, 'documents_fts')) {
      missingStructures.push('documents_fts');
    }
    if (version >= 4 && !triggerExists(this.db, 'documents_fts_after_insert')) {
      missingStructures.push('documents_fts_after_insert');
    }
    if (version >= 4 && !triggerExists(this.db, 'documents_fts_after_delete')) {
      missingStructures.push('documents_fts_after_delete');
    }
    if (version >= 4 && !triggerExists(this.db, 'documents_fts_after_text_update')) {
      missingStructures.push('documents_fts_after_text_update');
    }
    if (version >= 5 && !tableExists(this.db, 'saved_searches')) {
      missingStructures.push('saved_searches');
    }
    if (version >= 5 && !tableExists(this.db, 'saved_search_folders')) {
      missingStructures.push('saved_search_folders');
    }
    if (version >= 5 && !tableExists(this.db, 'saved_search_statuses')) {
      missingStructures.push('saved_search_statuses');
    }

    if (missingStructures.length > 0) {
      throw new Error(
        `Le schema declare la version ${version}, mais il manque: ${missingStructures.join(', ')}.`
      );
    }
  }

  private validateCurrentSchema(): void {
    const missingStructures: string[] = [];
    if (roleSchemaVersion(this.db) !== 6) {
      missingStructures.push('documents.special_role v6');
    }
    if (!columnExists(this.db, 'documents', 'deleted_at')) {
      missingStructures.push('documents.deleted_at');
    }
    if (!columnExists(this.db, 'documents', 'folder_id')) {
      missingStructures.push('documents.folder_id');
    }
    if (!tableExists(this.db, 'folders')) {
      missingStructures.push('folders');
    }
    if (!columnExists(this.db, 'documents', 'special_role')) {
      missingStructures.push('documents.special_role');
    }
    if (!tableExists(this.db, 'documents_fts')) {
      missingStructures.push('documents_fts');
    }
    for (const triggerName of [
      'documents_fts_after_insert',
      'documents_fts_after_delete',
      'documents_fts_after_text_update',
    ]) {
      if (!triggerExists(this.db, triggerName)) missingStructures.push(triggerName);
    }
    for (const tableName of ['saved_searches', 'saved_search_folders', 'saved_search_statuses']) {
      if (!tableExists(this.db, tableName)) missingStructures.push(tableName);
    }

    if (missingStructures.length > 0) {
      throw new Error(`Schema SQLite incomplet: ${missingStructures.join(', ')}.`);
    }
  }

  private createIndexes(): void {
    this.db.exec(`CREATE INDEX IF NOT EXISTS idx_documents_updated_at ON documents(updated_at DESC)`);
    this.db.exec(`CREATE INDEX IF NOT EXISTS idx_documents_last_opened_at ON documents(last_opened_at DESC)`);
    this.db.exec(`CREATE INDEX IF NOT EXISTS idx_documents_deleted_at ON documents(deleted_at DESC)`);
    this.db.exec(`CREATE INDEX IF NOT EXISTS idx_documents_folder_id ON documents(folder_id)`);
    this.db.exec(
      `CREATE UNIQUE INDEX IF NOT EXISTS idx_documents_special_role_unique
       ON documents(special_role)
       WHERE special_role IS NOT NULL`
    );
    this.db.exec(`CREATE INDEX IF NOT EXISTS idx_folders_parent_id ON folders(parent_id)`);
  }

  private assertFolderExists(folderId: number | null, operation: string): void {
    if (folderId === null) {
      return;
    }

    const folder = this.db.prepare(`SELECT 1 FROM folders WHERE id = ?`).get(folderId);
    if (!folder) {
      throw Object.assign(new Error(`${operation} : le dossier ${folderId} est introuvable.`), {code:'FOLDER_MISSING'});
    }
  }

  cleanupEmptyDraftDocuments(): number {
    const now = nowIso();
    const candidates = this.db
      .prepare(
        `SELECT id, title
         FROM documents
         WHERE content_format = 'plain'
           AND status = 'draft'
           AND favorite = 0
           AND special_role IS NULL
           AND deleted_at IS NULL
           AND trim(content) = ''
           AND trim(notes) = ''`
      )
      .all() as Array<{ id: number; title: string }>;
    const idsToCleanup = candidates
      .filter(({ title }) => title.trim() === '' || title === 'Sans titre' || isAutomaticDocumentTitle(title))
      .map(({ id }) => id);

    if (idsToCleanup.length === 0) return 0;

    const trashDraft = this.db.prepare(
      `UPDATE documents
       SET deleted_at = @now,
           updated_at = @now
       WHERE id = @id AND deleted_at IS NULL`
    );
    const cleanupDrafts = this.db.transaction((documentIds: number[]) =>
      documentIds.reduce((changes, id) => changes + trashDraft.run({ id, now }).changes, 0)
    );

    return cleanupDrafts(idsToCleanup);
  }

  listDocuments(): TextDocument[] {
    return this.db
      .prepare(
        `SELECT id, title, content, content_format, status, favorite, folder_id, special_role, created_at, updated_at, last_opened_at, deleted_at, notes
         FROM documents
         WHERE deleted_at IS NULL
         ORDER BY updated_at DESC, id DESC`
      )
      .all() as TextDocument[];
  }

  listSavedSearches(): SavedSearchSummary[] {
    return this.db.prepare(
      `SELECT id, name, updated_at AS updatedAt
       FROM saved_searches
       ORDER BY name COLLATE NOCASE ASC, name ASC, id ASC`
    ).all() as SavedSearchSummary[];
  }

  getSavedSearch(id: number): SavedSearchDefinition | null {
    if (!Number.isSafeInteger(id) || id <= 0) throw new Error('Identifiant de recherche enregistrée invalide.');
    const row = this.db.prepare(`SELECT * FROM saved_searches WHERE id = ?`).get(id) as SavedSearchRow | undefined;
    if (!row) return null;
    const folderIds = (this.db.prepare(
      `SELECT folder_id AS folderId FROM saved_search_folders WHERE saved_search_id = ? ORDER BY folder_id ASC`
    ).all(id) as Array<{ folderId: number }>).map(({ folderId }) => folderId);
    const statuses = (this.db.prepare(
      `SELECT status FROM saved_search_statuses
       WHERE saved_search_id = ?
       ORDER BY CASE status WHEN 'draft' THEN 1 WHEN 'active' THEN 2 WHEN 'to_review' THEN 3 WHEN 'final' THEN 4 ELSE 5 END`
    ).all(id) as Array<{ status: DocumentStatus }>).map(({ status }) => status);
    return savedSearchDefinition(row, folderIds, statuses);
  }

  private savedSearchParameters(input: SavedSearchInput, now: string): Record<string, string | number | null> {
    return {
      name: input.name,
      queryText: input.query,
      searchTitle: input.fields.includes('title') ? 1 : 0,
      searchContent: input.fields.includes('content') ? 1 : 0,
      searchNotes: input.fields.includes('notes') ? 1 : 0,
      matchMode: input.matchMode,
      includeUnclassified: input.folderSelection.includeUnclassified ? 1 : 0,
      favoriteOnly: input.favoriteOnly ? 1 : 0,
      createdPeriod: input.created.period,
      createdFrom: input.created.from,
      createdTo: input.created.to,
      modifiedPeriod: input.modified.period,
      modifiedFrom: input.modified.from,
      modifiedTo: input.modified.to,
      sortField: input.sortBy,
      sortDirection: input.direction,
      now,
    };
  }

  private replaceSavedSearchRelations(id: number, input: SavedSearchInput): void {
    for (const folderId of input.folderSelection.folderIds) {
      this.assertFolderExists(folderId, 'Enregistrement de la recherche');
    }
    this.db.prepare(`DELETE FROM saved_search_folders WHERE saved_search_id = ?`).run(id);
    this.db.prepare(`DELETE FROM saved_search_statuses WHERE saved_search_id = ?`).run(id);
    const insertFolder = this.db.prepare(
      `INSERT INTO saved_search_folders (saved_search_id, folder_id) VALUES (?, ?)`
    );
    for (const folderId of input.folderSelection.folderIds) insertFolder.run(id, folderId);
    const insertStatus = this.db.prepare(
      `INSERT INTO saved_search_statuses (saved_search_id, status) VALUES (?, ?)`
    );
    for (const status of input.statuses) insertStatus.run(id, status);
  }

  createSavedSearch(input: SavedSearchInput): SavedSearchDefinition {
    const normalized = normalizeSavedSearchInput(input);
    const create = this.db.transaction(() => {
      for (const folderId of normalized.folderSelection.folderIds) {
        this.assertFolderExists(folderId, 'Enregistrement de la recherche');
      }
      const now = nowIso();
      const result = this.db.prepare(
        `INSERT INTO saved_searches (
           name, query_text, search_title, search_content, search_notes, match_mode,
           include_unclassified, favorite_only, created_period, created_from, created_to,
           modified_period, modified_from, modified_to, sort_field, sort_direction, created_at, updated_at
         ) VALUES (
           @name, @queryText, @searchTitle, @searchContent, @searchNotes, @matchMode,
           @includeUnclassified, @favoriteOnly, @createdPeriod, @createdFrom, @createdTo,
           @modifiedPeriod, @modifiedFrom, @modifiedTo, @sortField, @sortDirection, @now, @now
         )`
      ).run(this.savedSearchParameters(normalized, now));
      const id = Number(result.lastInsertRowid);
      this.replaceSavedSearchRelations(id, normalized);
      return id;
    });
    const created = this.getSavedSearch(create());
    if (!created) throw new Error('La recherche enregistrée créée est introuvable.');
    return created;
  }

  updateSavedSearch(id: number, criteria: SearchDocumentsOptions): SavedSearchDefinition {
    const current = this.getSavedSearch(id);
    if (!current) throw new Error('La recherche enregistrée est introuvable.');
    const normalized = normalizeSavedSearchInput({ ...criteria, name: current.name });
    const update = this.db.transaction(() => {
      const now = nowIso();
      this.db.prepare(
        `UPDATE saved_searches SET
           query_text = @queryText, search_title = @searchTitle, search_content = @searchContent,
           search_notes = @searchNotes, match_mode = @matchMode,
           include_unclassified = @includeUnclassified, favorite_only = @favoriteOnly,
           created_period = @createdPeriod, created_from = @createdFrom, created_to = @createdTo,
           modified_period = @modifiedPeriod, modified_from = @modifiedFrom, modified_to = @modifiedTo,
           sort_field = @sortField, sort_direction = @sortDirection, updated_at = @now
         WHERE id = @id`
      ).run({ ...this.savedSearchParameters(normalized, now), id });
      this.replaceSavedSearchRelations(id, normalized);
    });
    update();
    return this.getSavedSearch(id)!;
  }

  renameSavedSearch(id: number, name: string): SavedSearchDefinition {
    const current = this.getSavedSearch(id);
    if (!current) throw new Error('La recherche enregistrée est introuvable.');
    const normalized = normalizeSavedSearchInput({ ...current, name });
    this.db.prepare(`UPDATE saved_searches SET name = ?, updated_at = ? WHERE id = ?`).run(
      normalized.name,
      nowIso(),
      id
    );
    return this.getSavedSearch(id)!;
  }

  deleteSavedSearch(id: number): void {
    if (!this.getSavedSearch(id)) throw new Error('La recherche enregistrée est introuvable.');
    const remove = this.db.transaction(() => {
      this.db.prepare(`DELETE FROM saved_search_folders WHERE saved_search_id = ?`).run(id);
      this.db.prepare(`DELETE FROM saved_search_statuses WHERE saved_search_id = ?`).run(id);
      this.db.prepare(`DELETE FROM saved_searches WHERE id = ?`).run(id);
    });
    remove();
  }

  listDocumentCatalog(options: DocumentCatalogOptions): CatalogDocument[] {
    const sortExpressions: Record<CatalogSortField, string[]> = {
      title: ['d.title COLLATE NOCASE'],
      folder: ['f.name IS NULL', 'f.name COLLATE NOCASE'],
      status: ['d.status COLLATE NOCASE'],
      favorite: ['d.favorite'],
      created_at: ['d.created_at'],
      updated_at: ['d.updated_at'],
    };
    const sortBy = options?.sortBy;
    if (!Object.prototype.hasOwnProperty.call(sortExpressions, sortBy)) {
      throw new Error(`Champ de tri catalogue inconnu: ${String(sortBy)}.`);
    }
    const sqlDirection = options?.direction === 'asc'
      ? 'ASC'
      : options?.direction === 'desc'
        ? 'DESC'
        : null;
    if (!sqlDirection) {
      throw new Error(`Direction de tri catalogue inconnue: ${String(options?.direction)}.`);
    }
    const orderBy = [
      ...sortExpressions[sortBy as CatalogSortField].map((expression) => `${expression} ${sqlDirection}`),
      `d.id ${sqlDirection}`,
    ].join(', ');
    const rows = this.db
      .prepare(
        `SELECT d.id AS id,
                d.title AS title,
                d.folder_id AS folderId,
                f.name AS folderName,
                d.status AS status,
                d.favorite AS favorite,
                d.created_at AS createdAt,
                d.updated_at AS updatedAt,
                d.special_role AS specialRole
         FROM documents d
         LEFT JOIN folders f ON f.id = d.folder_id
         WHERE d.deleted_at IS NULL
         ORDER BY ${orderBy}`
      )
      .all() as Array<Omit<CatalogDocument, 'favorite'> & { favorite: number }>;

    return rows.map((row) => ({ ...row, favorite: row.favorite === 1 }));
  }

  searchDocuments(options: SearchDocumentsOptions, referenceDate = new Date()): SearchDocument[] {
    const trimmedQuery = options?.query?.trim() ?? '';
    const sqlDirection = options?.direction === 'asc'
      ? 'ASC'
      : options?.direction === 'desc'
        ? 'DESC'
        : null;
    if (!sqlDirection) {
      throw new Error(`Direction de tri recherche inconnue: ${String(options?.direction)}.`);
    }

    const sortExpressions: Record<CatalogSortField, string[]> = {
      title: ['d.title COLLATE NOCASE'],
      folder: ['f.name IS NULL', 'f.name COLLATE NOCASE'],
      status: ['d.status COLLATE NOCASE'],
      favorite: ['d.favorite'],
      created_at: ['d.created_at'],
      updated_at: ['d.updated_at'],
    };
    const sortBy = options?.sortBy;
    if (sortBy !== 'relevance' && !Object.prototype.hasOwnProperty.call(sortExpressions, sortBy)) {
      throw new Error(`Champ de tri recherche inconnu: ${String(sortBy)}.`);
    }
    if (!trimmedQuery && sortBy === 'relevance') {
      throw new Error('Le tri par pertinence nécessite une recherche textuelle.');
    }
    const orderBy = sortBy === 'relevance'
      ? 'relevance ASC, d.id ASC'
      : [
          ...sortExpressions[sortBy as CatalogSortField].map((expression) => `${expression} ${sqlDirection}`),
          `d.id ${sqlDirection}`,
        ].join(', ');
    const structured = buildStructuredSearchSql(options, referenceDate);
    const structuredWhere = structured.predicates.join('\n           AND ');

    if (!trimmedQuery) {
      const rows = this.db.prepare(
        `${structured.commonTableExpression}
         SELECT d.id AS id,
                d.title AS title,
                d.folder_id AS folderId,
                f.name AS folderName,
                d.status AS status,
                d.favorite AS favorite,
                d.created_at AS createdAt,
                d.updated_at AS updatedAt,
                d.special_role AS specialRole,
                NULL AS snippet,
                NULL AS relevance
         FROM documents d
         LEFT JOIN folders f ON f.id = d.folder_id
         WHERE ${structuredWhere}
         ORDER BY ${orderBy}`
      ).all(structured.parameters) as Array<Omit<SearchDocument, 'favorite'> & { favorite: number }>;
      return rows.map((row) => ({ ...row, favorite: row.favorite === 1 }));
    }

    const ftsQuery = buildSafeFtsQuery(trimmedQuery, options.fields, options.matchMode);
    const rows = this.db.prepare(
      `${structured.commonTableExpression}
       SELECT d.id AS id,
              d.title AS title,
              d.folder_id AS folderId,
              f.name AS folderName,
              d.status AS status,
              d.favorite AS favorite,
              d.created_at AS createdAt,
              d.updated_at AS updatedAt,
              d.special_role AS specialRole,
              snippet(documents_fts, -1, @snippetStart, @snippetEnd, '…', 24) AS snippet,
              bm25(documents_fts) AS relevance
       FROM documents_fts
       JOIN documents d ON d.id = documents_fts.rowid
       LEFT JOIN folders f ON f.id = d.folder_id
       WHERE documents_fts MATCH @ftsQuery
         AND ${structuredWhere}
       ORDER BY ${orderBy}`
    ).all({
      ftsQuery,
      snippetStart: SEARCH_SNIPPET_START,
      snippetEnd: SEARCH_SNIPPET_END,
      ...structured.parameters,
    }) as Array<Omit<SearchDocument, 'favorite'> & { favorite: number }>;
    return rows.map((row) => ({ ...row, favorite: row.favorite === 1 }));
  }

  verifyFullTextIndex(): void {
    this.db.prepare(`INSERT INTO documents_fts(documents_fts, rank) VALUES ('integrity-check', 1)`).run();
  }

  listDeletedDocuments(): TextDocument[] {
    return this.db
      .prepare(
        `SELECT id, title, content, content_format, status, favorite, folder_id, special_role, created_at, updated_at, last_opened_at, deleted_at, notes
         FROM documents
         WHERE deleted_at IS NOT NULL
         ORDER BY deleted_at DESC, updated_at DESC, id DESC`
      )
      .all() as TextDocument[];
  }

  getDocument(id: number): TextDocument | null {
    const document = this.db
      .prepare(
        `SELECT id, title, content, content_format, status, favorite, folder_id, special_role, created_at, updated_at, last_opened_at, deleted_at, notes
         FROM documents
         WHERE id = ?`
      )
      .get(id) as TextDocument | undefined;

    return document ?? null;
  }

  createDocument(folderId: number | null = null, creationDate = new Date()): TextDocument {
    const create = this.db.transaction(() => {
      this.assertFolderExists(folderId, 'Impossible de creer le document');
      const localDate = localDocumentTitleDate(creationDate);
      const prefix = `tot_${localDate}_`;
      const suffixStart = prefix.length + 1;
      const maximum = this.db
        .prepare(
          `SELECT COALESCE(MAX(CAST(substr(title, @suffix_start, 2) AS INTEGER)), 0) AS maximum_suffix
           FROM documents
           WHERE length(title) = @title_length
             AND substr(title, 1, @prefix_length) = @prefix
             AND substr(title, @suffix_start, 2) GLOB '[0-9][0-9]'
             AND CAST(substr(title, @suffix_start, 2) AS INTEGER) BETWEEN 1 AND @maximum_allowed`
        )
        .get({
          prefix,
          prefix_length: prefix.length,
          suffix_start: suffixStart,
          title_length: prefix.length + 2,
          maximum_allowed: MAX_AUTOMATIC_DOCUMENTS_PER_DAY,
        }) as { maximum_suffix: number };
      if (maximum.maximum_suffix >= MAX_AUTOMATIC_DOCUMENTS_PER_DAY) {
        throw new Error(
          `Impossible de créer un nouveau document : la limite de ${MAX_AUTOMATIC_DOCUMENTS_PER_DAY} documents automatiques pour aujourd'hui est atteinte.`
        );
      }
      const title = `${prefix}${String(maximum.maximum_suffix + 1).padStart(2, '0')}`;
      const now = nowIso(creationDate);
      const result = this.db
        .prepare(
          `INSERT INTO documents (title, content, content_format, status, favorite, folder_id, created_at, updated_at, last_opened_at, notes)
           VALUES (@title, @content, 'plain', 'draft', 0, @folder_id, @now, @now, @now, '')`
        )
        .run({ title, content: '', folder_id: folderId, now });

      const document = this.getDocument(Number(result.lastInsertRowid));
      if (!document) throw new Error('Le document cree est introuvable.');
      return document;
    });

    return create();
  }

  activeDocumentRole(id: number): SpecialDocumentRole | null | undefined {
    return this.db.prepare('SELECT special_role FROM documents WHERE id=? AND deleted_at IS NULL')
      .pluck().get(id) as SpecialDocumentRole | null | undefined;
  }

  specialDocumentId(role: SpecialDocumentRole): number | undefined {
    if (!isSpecialRole(role)) throw new Error('Rôle de document spécial inconnu.');
    return this.db.prepare('SELECT id FROM documents WHERE special_role = ? AND deleted_at IS NULL')
      .pluck().get(role) as number | undefined;
  }

  getOrCreateSpecialDocument(role: SpecialDocumentRole, expectedId?: number | null): TextDocument {
    if (!isSpecialRole(role)) {
      throw new Error('Rôle de document spécial inconnu.');
    }

    const getOrCreate = this.db.transaction(() => {
      const existing = this.db
        .prepare(`SELECT id FROM documents WHERE special_role = ?`)
        .get(role) as { id: number } | undefined;
      if (expectedId !== undefined && (existing?.id ?? null) !== expectedId) {
        throw Object.assign(new Error('Cible spéciale différente.'), { code: 'UNAVAILABLE' });
      }
      if (existing) {
        const document = this.markOpened(existing.id, role);
        if (document.special_role !== role) throw new Error('Rôle inattendu.');
        return document;
      }

      const now = nowIso();
      const result = this.db
        .prepare(
          `INSERT INTO documents
             (title, content, content_format, status, favorite, folder_id, special_role, created_at, updated_at, last_opened_at, notes)
           VALUES
             (@title, '', 'plain', 'active', 0, NULL, @role, @now, @now, @now, '')`
        )
        .run({ role, now, title: specialTitles[role] });
      const document = this.getDocument(Number(result.lastInsertRowid));
      if (result.changes !== 1 || !document || document.id !== Number(result.lastInsertRowid) || document.special_role !== role || document.deleted_at !== null ||
          document.last_opened_at !== now) throw new Error('Création du document spécial non confirmée.');
      return document;
    });

    return getOrCreate.immediate();
  }

  updateDocument(id: number, input: DocumentInput, progress?: (step: string) => void): TextDocument {
    const folderId = input.folder_id ?? null;
    return this.db.transaction(() => {
      this.assertFolderExists(folderId, 'Impossible de mettre a jour le document');
      const now = nowIso();
      progress?.('écriture');
      const write = this.db
        .prepare(
          `UPDATE documents
           SET title = @title,
               content = @content,
               notes = @notes,
               status = @status,
               favorite = @favorite,
               folder_id = @folder_id,
               content_format = 'plain',
               updated_at = @now
           WHERE id = @id AND deleted_at IS NULL`
        )
        .run({
          id,
          title: input.title.trim(),
          content: input.content,
          notes: input.notes,
          status: input.status,
          favorite: input.favorite ? 1 : 0,
          folder_id: folderId,
          now,
        });
      progress?.('relecture');
      const document = this.getDocument(id);
      if (!document || document.deleted_at !== null) {
        throw Object.assign(new Error('Document indisponible.'), { code: 'UNAVAILABLE' });
      }
      if (write.changes !== 1 || document.id !== id || document.title !== input.title.trim() ||
          document.content !== input.content || document.notes !== input.notes || document.status !== input.status ||
          document.favorite !== Number(input.favorite) || document.folder_id !== folderId || document.content_format !== 'plain') {
        throw Object.assign(new Error('Écart à la relecture.'), { code: 'MISMATCH' });
      }
      progress?.('validation');
      return document;
    })();
  }

  listFolders(): Folder[] {
    return this.db
      .prepare(
        `SELECT id, name, parent_id, position, created_at, updated_at
         FROM folders
         ORDER BY parent_id IS NOT NULL, parent_id, position, name COLLATE NOCASE, id`
      )
      .all() as Folder[];
  }

  createFolder(parentId: number | null = null): Folder {
    return this.db.transaction(() => {
      this.assertFolderExists(parentId, 'Impossible de creer le sous-dossier');
      const now = nowIso();
      const position = this.db
        .prepare(
          `SELECT COALESCE(MAX(position), 0) + 1 AS next_position
           FROM folders
           WHERE (parent_id IS NULL AND @parent_id IS NULL) OR parent_id = @parent_id`
        )
        .get({ parent_id: parentId }) as { next_position: number };
      const result = this.db
        .prepare(
          `INSERT INTO folders (name, parent_id, position, created_at, updated_at)
           VALUES ('Nouveau dossier', @parent_id, @position, @now, @now)`
        )
        .run({ parent_id: parentId, position: position.next_position, now });

      const folder = this.db
        .prepare(`SELECT id, name, parent_id, position, created_at, updated_at FROM folders WHERE id = ?`)
        .get(Number(result.lastInsertRowid)) as Folder | undefined;
      if (result.changes !== 1 || !folder || folder.id !== Number(result.lastInsertRowid) || folder.parent_id !== parentId) {
        throw Object.assign(new Error('Création du dossier non conforme.'), {code:'MISMATCH'});
      }
      return folder;
    }).immediate();
  }

  deleteEmptyFolder(id: number): void {
    const remove = this.db.transaction(() => {
      this.assertFolderExists(id, 'Suppression du dossier');
      const occupied = this.db.prepare(`
        SELECT 1 WHERE EXISTS (SELECT 1 FROM folders WHERE parent_id = @id)
                    OR EXISTS (SELECT 1 FROM documents WHERE folder_id = @id AND deleted_at IS NULL)
      `).get({ id });
      if (occupied) throw new Error('Le dossier doit être vide avant d’être supprimé.');

      this.db.prepare('UPDATE documents SET folder_id = NULL WHERE folder_id = ? AND deleted_at IS NOT NULL').run(id);
      this.db.prepare('DELETE FROM folders WHERE id = ?').run(id);
    });
    remove.immediate();
  }

  renameFolder(id: number, name: string): Folder {
    const now = nowIso();
    const normalizedName = name.trim() || 'Nouveau dossier';
    this.db
      .prepare(
        `UPDATE folders
         SET name = @name,
             updated_at = @now
         WHERE id = @id`
      )
      .run({ id, name: normalizedName, now });

    const folder = this.db
      .prepare(`SELECT id, name, parent_id, position, created_at, updated_at FROM folders WHERE id = ?`)
      .get(id) as Folder | undefined;
    if (!folder) {
      throw new Error('Le dossier a renommer est introuvable.');
    }
    return folder;
  }

  private static readonly recentDocuments = `SELECT id, title, folder_id FROM documents
    WHERE deleted_at IS NULL AND last_opened_at IS NOT NULL
    ORDER BY last_opened_at DESC, id DESC LIMIT 15`;
  private static readonly favoriteDocuments = `SELECT id, title, folder_id FROM documents
    WHERE deleted_at IS NULL AND favorite = 1`;

  isFileMenuTarget(id: number, favorite: boolean): boolean {
    const source = favorite ? TextothequeDatabase.favoriteDocuments : TextothequeDatabase.recentDocuments;
    return Boolean(this.db.prepare(`SELECT 1 FROM (${source}) WHERE id = ?`).get(id));
  }

  fileMenuDocuments() {
    type Row = Pick<TextDocument, 'id' | 'title' | 'folder_id'>;
    return {
      recent: this.db.prepare(TextothequeDatabase.recentDocuments).all() as Row[],
      favorites: this.db.prepare(TextothequeDatabase.favoriteDocuments).all() as Row[],
    };
  }

  markOpened(id: number, expectedRole?: SpecialDocumentRole | null): TextDocument {
    return this.db.transaction(() => {
      const now = nowIso();
      const write = this.db.prepare(`UPDATE documents SET last_opened_at = @now
        WHERE id = @id AND deleted_at IS NULL`).run({ id, now });
      const document = this.getDocument(id);
      if (!document || document.deleted_at !== null) {
        throw Object.assign(new Error('Document indisponible.'), { code: 'UNAVAILABLE' });
      }
      if ((expectedRole !== undefined && document.special_role !== expectedRole) || write.changes !== 1 || document.last_opened_at !== now) {
        throw Object.assign(new Error('Ouverture non confirmée.'), { code: 'OPEN_FAILED' });
      }
      return document;
    })();
  }

  trashDocument(id: number): TextDocument {
    const current = this.getDocument(id);
    if (!current) {
      throw new Error('Le document a mettre a la corbeille est introuvable.');
    }
    if (current.special_role !== null) {
      throw new Error('Un document permanent ne peut pas etre place dans la corbeille.');
    }

    const now = nowIso();
    this.db
      .prepare(`UPDATE documents SET deleted_at = @now, updated_at = @now WHERE id = @id AND deleted_at IS NULL`)
      .run({ id, now });

    const document = this.getDocument(id);
    if (!document) {
      throw new Error('Le document a mettre a la corbeille est introuvable.');
    }
    return document;
  }

  restoreDocument(id: number): TextDocument {
    const now = nowIso();
    this.db
      .prepare(`UPDATE documents SET deleted_at = NULL, updated_at = @now WHERE id = @id AND deleted_at IS NOT NULL`)
      .run({ id, now });

    const document = this.getDocument(id);
    if (!document) {
      throw new Error('Le document a restaurer est introuvable.');
    }
    return document;
  }

  emptyTrash(): number {
    const result = this.db.prepare(`DELETE FROM documents WHERE deleted_at IS NOT NULL`).run();
    return result.changes;
  }

  getLibraryInfo(): LibraryInfo {
    return {
      path: this.dbPath,
      fileName: path.basename(this.dbPath),
      applicationId: getApplicationId(this.db),
      userVersion: this.getSchemaVersion(),
      isTextotheque: getApplicationId(this.db) === TEXTOTHEQUE_APPLICATION_ID,
    };
  }

  async backupTo(destinationPath: string): Promise<LibraryInspection> {
    const resolvedDestination = path.resolve(destinationPath);
    if (this.isCurrentLibraryPath(resolvedDestination)) {
      throw new Error('La destination de sauvegarde doit être différente de la bibliothèque courante.');
    }

    await this.db.backup(resolvedDestination);
    const inspection = inspectTextothequeLibrary(resolvedDestination);
    if (
      inspection.compatibility !== 'compatible' ||
      inspection.applicationId !== TEXTOTHEQUE_APPLICATION_ID ||
      inspection.userVersion !== CURRENT_SCHEMA_VERSION
    ) {
      throw new Error("La copie créée n'a pas pu être vérifiée comme bibliothèque Textothèque compatible.");
    }
    return inspection;
  }

  isCurrentLibraryPath(candidatePath: string): boolean {
    const comparablePath = (candidatePath: string) => {
      const resolvedPath = path.resolve(candidatePath);
      const canonicalPath = fs.existsSync(resolvedPath) ? fs.realpathSync.native(resolvedPath) : resolvedPath;
      return process.platform === 'win32' ? canonicalPath.toLocaleLowerCase('en-US') : canonicalPath;
    };
    return comparablePath(this.dbPath) === comparablePath(candidatePath);
  }

  close(): void {
    this.db.close();
  }
}

export function createTextothequeDatabase(dbPath: string): TextothequeDatabase {
  return new TextothequeDatabase(dbPath);
}

export function createNewTextothequeDatabase(dbPath: string): TextothequeDatabase {
  const resolvedPath = path.resolve(dbPath);
  fs.mkdirSync(path.dirname(resolvedPath), { recursive: true });
  const descriptor = fs.openSync(resolvedPath, 'wx');
  fs.closeSync(descriptor);
  try {
    return new TextothequeDatabase(resolvedPath, true);
  } catch (error) {
    try {
      fs.unlinkSync(resolvedPath);
    } catch (cleanupError) {
      console.error('[Database new-library cleanup]', cleanupError);
    }
    throw error;
  }
}
