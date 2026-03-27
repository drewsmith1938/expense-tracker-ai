export type ExportFormat = 'csv' | 'json' | 'pdf';
export type ExportFrequency = 'daily' | 'weekly' | 'monthly';

export interface ExportRecord {
  id: string;
  timestamp: string;       // ISO
  templateId: string;
  templateName: string;
  templateIcon: string;
  destinationId: string;
  destinationName: string;
  recordCount: number;
  format: ExportFormat;
  status: 'success' | 'failed';
  shareToken?: string;
}

export interface ExportSchedule {
  enabled: boolean;
  frequency: ExportFrequency;
  templateId: string;
  destinationId: string;
  nextRun: string;   // YYYY-MM-DD
  lastRun?: string;
}

const HISTORY_KEY  = 'exp_export_history';
const SCHEDULE_KEY = 'exp_export_schedule';
const CONNS_KEY    = 'exp_export_connections';

export function loadHistory(): ExportRecord[] {
  try { return JSON.parse(localStorage.getItem(HISTORY_KEY) ?? '[]'); }
  catch { return []; }
}
export function saveHistory(h: ExportRecord[]): void {
  localStorage.setItem(HISTORY_KEY, JSON.stringify(h));
}

export function loadSchedule(): ExportSchedule | null {
  try { const s = localStorage.getItem(SCHEDULE_KEY); return s ? JSON.parse(s) : null; }
  catch { return null; }
}
export function saveSchedule(s: ExportSchedule): void {
  localStorage.setItem(SCHEDULE_KEY, JSON.stringify(s));
}

export function loadConnections(): string[] {
  try { return JSON.parse(localStorage.getItem(CONNS_KEY) ?? '["download"]'); }
  catch { return ['download']; }
}
export function saveConnections(ids: string[]): void {
  localStorage.setItem(CONNS_KEY, JSON.stringify(ids));
}

export function makeShareToken(): string {
  return Array.from({ length: 16 }, () => Math.random().toString(36)[2]).join('');
}

/** Next run date string given a frequency starting from today */
export function nextRunDate(freq: ExportFrequency): string {
  const d = new Date();
  if (freq === 'daily')   d.setDate(d.getDate() + 1);
  if (freq === 'weekly')  d.setDate(d.getDate() + 7);
  if (freq === 'monthly') d.setMonth(d.getMonth() + 1);
  return d.toISOString().slice(0, 10);
}
