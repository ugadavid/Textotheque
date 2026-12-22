export interface DiagnosticEvent {
  utc: string;
  application: string;
  platform: string;
  version: string;
  environment: string;
  session: string;
  operation: string;
  component: string;
  action: string;
  step: string;
  durationMs: number;
  expected: string;
  observed: string;
  severity: 'info' | 'error' | 'warning';
  result: 'success' | 'error' | 'cancelled' | 'unknown';
  code: string;
  cause: string;
}

export interface DiagnosticView {
  directory: string;
  degraded: boolean;
  events: DiagnosticEvent[];
}
