export type HelpTab = 'presentation' | 'shortcuts' | 'version' | 'tools';

export interface HelpRequest {
  tab: HelpTab;
  schema: number;
  packaged: boolean;
}
