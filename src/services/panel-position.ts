export interface PanelPosition { x: number; y: number }

export function boundPanel(position: PanelPosition, panel: HTMLElement): PanelPosition {
  const rect = panel.getBoundingClientRect();
  return { x: Math.max(0, Math.min(position.x, window.innerWidth - rect.width)),
    y: Math.max(0, Math.min(position.y, window.innerHeight - rect.height)) };
}
