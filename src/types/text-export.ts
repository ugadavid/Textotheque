export interface TextExportDraft {
  title: string;
  content: string;
}

export interface TextExportResult {
  canceled: boolean;
  fileName: string | null;
}

export type FileMenuAction =
  | { action: 'export-text' | 'open-todo' | 'unavailable' }
  | { action: 'open-document'; id: number; libraryPath: string; operation: string };
