'use client';

import { useState, useEffect, useMemo, useCallback } from 'react';
import {
  X, Download, Mail, LayoutGrid, Box, Cloud, BookOpen,
  HardDrive, Clock, History, FileText, Zap, Check, Loader2,
  Copy, CheckCheck, Link2, RefreshCw, CalendarClock,
  ChevronRight, AlertCircle, LayoutTemplate,
} from 'lucide-react';
import { Expense, Category } from '@/lib/types';
import { CATEGORIES, CATEGORY_BG, CATEGORY_ICONS } from '@/lib/constants';
import { formatCurrency } from '@/lib/utils';
import {
  ExportRecord, ExportSchedule, ExportFormat, ExportFrequency,
  loadHistory, saveHistory, loadSchedule, saveSchedule,
  loadConnections, saveConnections, makeShareToken, nextRunDate,
} from '@/lib/exportHistory';

// ── Static data ───────────────────────────────────────────────────────────────

interface Template {
  id: string;
  name: string;
  icon: string;
  description: string;
  format: ExportFormat;
  filter: 'all' | 'thisMonth' | 'thisYear';
  tag: string;
  ring: string;
  bg: string;
  text: string;
  dot: string;
}

const TEMPLATES: Template[] = [
  {
    id: 'tax',      name: 'Tax Report',         icon: '🧾',
    description: 'All expenses formatted for Schedule C & annual tax filing',
    format: 'pdf',  filter: 'all',       tag: 'Tax Filing',
    ring: 'ring-red-200',    bg: 'bg-red-50',    text: 'text-red-700',    dot: 'bg-red-400',
  },
  {
    id: 'monthly',  name: 'Monthly Summary',    icon: '📅',
    description: "This month's spending overview grouped by category",
    format: 'csv',  filter: 'thisMonth', tag: 'Accounting',
    ring: 'ring-blue-200',   bg: 'bg-blue-50',   text: 'text-blue-700',   dot: 'bg-blue-400',
  },
  {
    id: 'category', name: 'Category Analysis',  icon: '🔍',
    description: 'Structured breakdown of spending patterns across all time',
    format: 'json', filter: 'all',       tag: 'Analytics',
    ring: 'ring-purple-200', bg: 'bg-purple-50', text: 'text-purple-700', dot: 'bg-purple-400',
  },
  {
    id: 'ledger',   name: 'Expense Ledger',     icon: '📋',
    description: 'Complete transaction history with all metadata fields',
    format: 'csv',  filter: 'all',       tag: 'Bookkeeping',
    ring: 'ring-slate-200',  bg: 'bg-slate-50',  text: 'text-slate-700',  dot: 'bg-slate-400',
  },
  {
    id: 'budget',   name: 'Budget Review',      icon: '💰',
    description: 'Year-to-date spending trends and category comparison',
    format: 'pdf',  filter: 'thisYear',  tag: 'Planning',
    ring: 'ring-green-200',  bg: 'bg-green-50',  text: 'text-green-700',  dot: 'bg-green-400',
  },
  {
    id: 'custom',   name: 'Custom Export',      icon: '⚙️',
    description: 'All data, all time — raw and unfiltered for custom use',
    format: 'csv',  filter: 'all',       tag: 'Custom',
    ring: 'ring-orange-200', bg: 'bg-orange-50', text: 'text-orange-700', dot: 'bg-orange-400',
  },
];

interface Destination {
  id: string;
  name: string;
  icon: React.ReactNode;
  description: string;
  iconBg: string;
  alwaysOn?: boolean;
}

const DESTINATIONS: Destination[] = [
  { id: 'download', name: 'Direct Download', icon: <HardDrive size={18} />,  description: 'Save to your device',            iconBg: 'bg-slate-100 text-slate-600',   alwaysOn: true },
  { id: 'email',    name: 'Email',           icon: <Mail size={18} />,        description: 'Deliver to your inbox',          iconBg: 'bg-sky-100 text-sky-600' },
  { id: 'sheets',   name: 'Google Sheets',   icon: <LayoutGrid size={18} />,  description: 'Auto-import to a spreadsheet',   iconBg: 'bg-green-100 text-green-600' },
  { id: 'dropbox',  name: 'Dropbox',         icon: <Box size={18} />,         description: 'Sync to your Dropbox folder',    iconBg: 'bg-blue-100 text-blue-600' },
  { id: 'onedrive', name: 'OneDrive',        icon: <Cloud size={18} />,       description: 'Save to Microsoft cloud',        iconBg: 'bg-indigo-100 text-indigo-600' },
  { id: 'notion',   name: 'Notion',          icon: <BookOpen size={18} />,    description: 'Append to your Notion database', iconBg: 'bg-slate-100 text-slate-700' },
];

// ── File generation helpers ───────────────────────────────────────────────────

function filterForTemplate(expenses: Expense[], filter: Template['filter']): Expense[] {
  const now = new Date();
  if (filter === 'thisMonth') {
    const m = now.toISOString().slice(0, 7);
    return expenses.filter(e => e.date.startsWith(m));
  }
  if (filter === 'thisYear') {
    const y = now.getFullYear().toString();
    return expenses.filter(e => e.date.startsWith(y));
  }
  return expenses;
}

function triggerBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href = url; a.download = name; a.click();
  URL.revokeObjectURL(url);
}

function runCSV(expenses: Expense[], name: string) {
  const rows = expenses.map(e =>
    `${e.date},${e.category},${e.amount.toFixed(2)},"${e.description.replace(/"/g,'""')}"`
  );
  triggerBlob(new Blob([['Date,Category,Amount,Description', ...rows].join('\n')], { type: 'text/csv' }), `${name}.csv`);
}

function runJSON(expenses: Expense[], name: string) {
  const byCategory = CATEGORIES.reduce((acc, c) => {
    const group = expenses.filter(e => e.category === c);
    if (group.length) acc[c] = { count: group.length, total: group.reduce((s, e) => s + e.amount, 0), items: group };
    return acc;
  }, {} as Record<string, unknown>);
  triggerBlob(new Blob([JSON.stringify({ generated: new Date().toISOString(), total: expenses.length, byCategory }, null, 2)], { type: 'application/json' }), `${name}.json`);
}

function runPDF(expenses: Expense[], title: string) {
  const total = expenses.reduce((s, e) => s + e.amount, 0);
  const rows = expenses.map(e => `<tr><td>${e.date}</td><td>${e.category}</td><td class="r">$${e.amount.toFixed(2)}</td><td>${e.description.replace(/</g,'&lt;')}</td></tr>`).join('');
  const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${title}</title>
<style>body{font-family:system-ui,sans-serif;padding:40px;color:#0f172a;font-size:13px}
h1{font-size:18px;margin:0 0 4px}p.sub{color:#64748b;margin:0 0 24px;font-size:12px}
table{width:100%;border-collapse:collapse}th{background:#f8fafc;text-align:left;padding:8px 12px;font-weight:600;border-bottom:2px solid #e2e8f0;font-size:11px;text-transform:uppercase;letter-spacing:.05em}
td{padding:8px 12px;border-bottom:1px solid #f1f5f9}td.r,th.r{text-align:right}
.foot{display:flex;justify-content:flex-end;margin-top:16px;font-weight:700;font-size:14px}
@media print{body{padding:0}}</style></head><body>
<h1>${title}</h1><p class="sub">${expenses.length} records · Generated ${new Date().toLocaleDateString('en-US',{year:'numeric',month:'long',day:'numeric'})}</p>
<table><thead><tr><th>Date</th><th>Category</th><th class="r">Amount</th><th>Description</th></tr></thead>
<tbody>${rows}</tbody></table>
<div class="foot">Total: $${total.toFixed(2)}</div>
<script>window.onload=()=>window.print()<\/script></body></html>`;
  const w = window.open('', '_blank'); if (w) { w.document.write(html); w.document.close(); }
}

// ── QR Code visual ────────────────────────────────────────────────────────────

function QRCode({ token }: { token: string }) {
  const S = 15;
  // Finder pattern check (top-left 7x7, top-right, bottom-left)
  function isFinder(r: number, c: number): boolean | null {
    const inTL = r < 7 && c < 7;
    const inTR = r < 7 && c >= S - 7;
    const inBL = r >= S - 7 && c < 7;
    if (!inTL && !inTR && !inBL) return null;
    const fr = inTR ? r : inBL ? r - (S - 7) : r;
    const fc = inTR ? c - (S - 7) : c;
    return fr === 0 || fr === 6 || fc === 0 || fc === 6 || (fr >= 2 && fr <= 4 && fc >= 2 && fc <= 4);
  }
  const cells = Array.from({ length: S * S }, (_, i) => {
    const r = Math.floor(i / S), c = i % S;
    const f = isFinder(r, c);
    if (f !== null) return f;
    const ch = token.charCodeAt(i % token.length);
    return (ch * 3 + r * 7 + c * 11) % 4 !== 0;
  });
  return (
    <div className="inline-flex flex-col gap-px p-3 bg-white rounded-xl border border-slate-200 shadow-sm">
      {Array.from({ length: S }, (_, r) => (
        <div key={r} className="flex gap-px">
          {Array.from({ length: S }, (_, c) => (
            <div key={c} className={`w-3 h-3 rounded-[1px] ${cells[r * S + c] ? 'bg-slate-900' : 'bg-white'}`} />
          ))}
        </div>
      ))}
    </div>
  );
}

// ── Sub-components ────────────────────────────────────────────────────────────

type NavTab = 'templates' | 'destinations' | 'schedule' | 'history';

function NavItem({ id, label, icon, active, onClick }: { id: NavTab; label: string; icon: React.ReactNode; active: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className={`w-full flex flex-col items-center gap-1 py-3 px-1 text-[10px] font-medium transition-colors ${
        active ? 'text-indigo-600 bg-indigo-50 border-r-2 border-indigo-600' : 'text-slate-500 hover:text-slate-700 hover:bg-slate-50 border-r-2 border-transparent'
      }`}
    >
      {icon}
      <span className="leading-tight text-center">{label}</span>
    </button>
  );
}

// ── Main Component ────────────────────────────────────────────────────────────

interface ExportHubProps {
  isOpen: boolean;
  onClose: () => void;
  expenses: Expense[];
}

const delay = (ms: number) => new Promise(r => setTimeout(r, ms));

const DEFAULT_SCHEDULE: ExportSchedule = {
  enabled: false,
  frequency: 'monthly',
  templateId: 'monthly',
  destinationId: 'download',
  nextRun: nextRunDate('monthly'),
};

export function ExportHub({ isOpen, onClose, expenses }: ExportHubProps) {
  const [tab,         setTab]         = useState<NavTab>('templates');
  const [connected,   setConnected]   = useState<string[]>(['download']);
  const [history,     setHistory]     = useState<ExportRecord[]>([]);
  const [schedule,    setSchedule]    = useState<ExportSchedule>(DEFAULT_SCHEDULE);

  // Export flow state
  const [pickingFor,  setPickingFor]  = useState<Template | null>(null);   // destination picker
  const [exportJob,   setExportJob]   = useState<{ template: Template; dest: Destination; step: number } | null>(null);

  // Connecting animation
  const [connecting,  setConnecting]  = useState<string | null>(null);

  // Share panel
  const [sharingId,   setSharingId]   = useState<string | null>(null);
  const [copied,      setCopied]      = useState(false);

  // Schedule saving indicator
  const [scheduleSaved, setScheduleSaved] = useState(false);

  // Open/close animation state
  const [mounted,  setMounted]  = useState(isOpen);
  const [visible,  setVisible]  = useState(isOpen);

  useEffect(() => {
    if (isOpen) {
      setMounted(true);
      // defer one tick so the translate-x-full starting state is painted first
      const t = setTimeout(() => setVisible(true), 0);
      return () => clearTimeout(t);
    } else if (mounted) {
      setVisible(false);
      const t = setTimeout(() => setMounted(false), 280);
      return () => clearTimeout(t);
    }
  }, [isOpen]); // eslint-disable-line react-hooks/exhaustive-deps

  // Load from localStorage on mount
  useEffect(() => {
    setHistory(loadHistory());
    setConnected(loadConnections());
    setSchedule(loadSchedule() ?? DEFAULT_SCHEDULE);
  }, []);

  const connectedSet = useMemo(() => new Set(connected), [connected]);

  const connectedDests = useMemo(
    () => DESTINATIONS.filter(d => connectedSet.has(d.id)),
    [connectedSet]
  );

  // ── Connections ──

  async function toggleConnection(id: string) {
    if (id === 'download') return;
    if (connectedSet.has(id)) {
      const next = connected.filter(c => c !== id);
      setConnected(next); saveConnections(next);
    } else {
      setConnecting(id);
      await delay(1200);
      setConnecting(null);
      const next = [...connected, id];
      setConnected(next); saveConnections(next);
    }
  }

  // ── Export flow ──

  async function startExport(template: Template, dest: Destination) {
    setPickingFor(null);
    setExportJob({ template, dest, step: 0 });

    const steps = [800, 700, 900];
    for (let i = 0; i < steps.length; i++) {
      await delay(steps[i]);
      setExportJob(j => j ? { ...j, step: i + 1 } : null);
    }

    // Actually generate file for direct download
    const filtered = filterForTemplate(expenses, template.filter);
    if (dest.id === 'download') {
      const name = `${template.id}_${new Date().toISOString().slice(0, 10)}`;
      if (template.format === 'csv')  runCSV(filtered, name);
      if (template.format === 'json') runJSON(filtered, name);
      if (template.format === 'pdf')  runPDF(filtered, template.name);
    }

    // Record in history
    const record: ExportRecord = {
      id: `exp_${Date.now()}`,
      timestamp: new Date().toISOString(),
      templateId: template.id,
      templateName: template.name,
      templateIcon: template.icon,
      destinationId: dest.id,
      destinationName: dest.name,
      recordCount: filtered.length,
      format: template.format,
      status: 'success',
    };
    const next = [record, ...history];
    setHistory(next); saveHistory(next);

    await delay(1600);
    setExportJob(null);
    setTab('history');
  }

  // ── Schedule ──

  function updateSchedule(patch: Partial<ExportSchedule>) {
    const next = { ...schedule, ...patch };
    if (patch.frequency) next.nextRun = nextRunDate(patch.frequency);
    setSchedule(next);
    saveSchedule(next);
    setScheduleSaved(true);
    setTimeout(() => setScheduleSaved(false), 2000);
  }

  // ── Share ──

  function getShare(record: ExportRecord): ExportRecord {
    if (record.shareToken) return record;
    const token = makeShareToken();
    const updated = history.map(r => r.id === record.id ? { ...r, shareToken: token } : r);
    setHistory(updated); saveHistory(updated);
    return { ...record, shareToken: token };
  }

  function copyLink(token: string) {
    navigator.clipboard.writeText(`https://expensetracker.app/share/${token}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  }

  const sharingRecord = useMemo(
    () => history.find(r => r.id === sharingId) ?? null,
    [history, sharingId]
  );

  if (!mounted) return null;

  const STEP_LABELS = [
    'Preparing data…',
    (dest: string) => `Connecting to ${dest}…`,
    'Uploading records…',
    'Export complete!',
  ];

  // ── Render ──

  return (
    <div className="fixed inset-0 z-50 flex">
      {/* Backdrop */}
      <div
        className={`flex-1 bg-black/30 backdrop-blur-sm transition-opacity ease-out ${visible ? 'opacity-100' : 'opacity-0'}`}
        style={{ transitionDuration: '280ms' }}
        onClick={onClose}
      />

      {/* Drawer */}
      <div
        className={`flex flex-col w-full max-w-[680px] bg-white shadow-2xl h-full transition-transform ease-out ${visible ? 'translate-x-0' : 'translate-x-full'}`}
        style={{ transitionDuration: '280ms' }}
      >

        {/* ── Dark header ── */}
        <div className="shrink-0 bg-gradient-to-r from-slate-900 to-slate-800 px-5 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-white/10 rounded-lg flex items-center justify-center">
                <Zap size={16} className="text-white" />
              </div>
              <div>
                <p className="text-white font-semibold text-sm leading-tight">Export & Sync Hub</p>
                <p className="text-slate-400 text-xs">{expenses.length} records available</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              {/* Service status pips */}
              <div className="flex items-center gap-1.5">
                {DESTINATIONS.map(d => (
                  <div
                    key={d.id}
                    title={`${d.name}: ${connectedSet.has(d.id) ? 'Connected' : 'Not connected'}`}
                    className={`w-2 h-2 rounded-full transition-colors ${
                      connectedSet.has(d.id) ? 'bg-emerald-400' : 'bg-slate-600'
                    }`}
                  />
                ))}
              </div>
              <div className="w-px h-5 bg-white/10" />
              <button
                onClick={onClose}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
              >
                <X size={16} />
              </button>
            </div>
          </div>
        </div>

        {/* ── Body: sidebar + content ── */}
        <div className="flex flex-1 overflow-hidden">

          {/* Sidebar nav */}
          <div className="w-16 border-r border-slate-100 shrink-0 flex flex-col bg-white">
            <NavItem id="templates"    label="Templates"    active={tab==='templates'}    onClick={() => setTab('templates')}    icon={<LayoutTemplate size={18} />} />
            <NavItem id="destinations" label="Destinations" active={tab==='destinations'} onClick={() => setTab('destinations')} icon={<Cloud size={18} />} />
            <NavItem id="schedule"     label="Schedule"     active={tab==='schedule'}     onClick={() => setTab('schedule')}     icon={<CalendarClock size={18} />} />
            <NavItem id="history"      label="History"      active={tab==='history'}      onClick={() => setTab('history')}      icon={<History size={18} />} />
          </div>

          {/* Content */}
          <div className="flex-1 overflow-y-auto relative">

            {/* ── Export progress overlay ── */}
            {exportJob && (
              <div className="absolute inset-0 z-10 bg-white flex flex-col items-center justify-center gap-6 p-8">
                <div className="w-14 h-14 rounded-2xl bg-indigo-50 flex items-center justify-center">
                  {exportJob.step === 3
                    ? <Check size={28} className="text-emerald-500" />
                    : <Loader2 size={28} className="text-indigo-600 animate-spin" />
                  }
                </div>

                <div className="text-center">
                  <p className="text-base font-semibold text-slate-900 mb-1">
                    {exportJob.step === 3
                      ? 'Export Complete!'
                      : typeof STEP_LABELS[exportJob.step] === 'function'
                        ? (STEP_LABELS[exportJob.step] as (d: string) => string)(exportJob.dest.name)
                        : STEP_LABELS[exportJob.step] as string
                    }
                  </p>
                  {exportJob.step < 3 && (
                    <p className="text-sm text-slate-400">{exportJob.template.name} → {exportJob.dest.name}</p>
                  )}
                  {exportJob.step === 3 && (
                    <p className="text-sm text-slate-500">Added to your export history</p>
                  )}
                </div>

                {/* Step dots */}
                <div className="flex items-center gap-3">
                  {[0, 1, 2].map(s => (
                    <div key={s} className="flex items-center gap-3">
                      <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-semibold transition-all ${
                        exportJob.step > s
                          ? 'bg-emerald-100 text-emerald-600'
                          : exportJob.step === s
                            ? 'bg-indigo-600 text-white'
                            : 'bg-slate-100 text-slate-400'
                      }`}>
                        {exportJob.step > s ? <Check size={12} /> : s + 1}
                      </div>
                      {s < 2 && <div className={`w-8 h-px ${exportJob.step > s ? 'bg-emerald-300' : 'bg-slate-200'}`} />}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* ── Destination picker overlay ── */}
            {pickingFor && !exportJob && (
              <div className="absolute inset-0 z-10 bg-slate-900/50 flex items-end">
                <div className="w-full bg-white rounded-t-2xl p-5 shadow-2xl">
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <p className="font-semibold text-slate-900 text-sm">Select Destination</p>
                      <p className="text-xs text-slate-500">Where should <span className="font-medium">{pickingFor.name}</span> be sent?</p>
                    </div>
                    <button onClick={() => setPickingFor(null)} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400">
                      <X size={15} />
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {connectedDests.length === 0 && (
                      <div className="col-span-2 py-4 text-center text-sm text-slate-400">
                        No connected destinations.{' '}
                        <button onClick={() => { setPickingFor(null); setTab('destinations'); }} className="text-indigo-600 hover:underline">Connect one</button>
                      </div>
                    )}
                    {connectedDests.map(dest => (
                      <button
                        key={dest.id}
                        onClick={() => startExport(pickingFor, dest)}
                        className="flex items-center gap-3 p-3 rounded-xl border border-slate-200 hover:border-indigo-300 hover:bg-indigo-50 transition-all text-left"
                      >
                        <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${dest.iconBg}`}>
                          {dest.icon}
                        </div>
                        <div>
                          <p className="text-sm font-medium text-slate-800">{dest.name}</p>
                          <p className="text-xs text-slate-400">{dest.description}</p>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* ────────── TEMPLATES ────────── */}
            {tab === 'templates' && (
              <div className="p-5 space-y-3">
                <div className="mb-1">
                  <p className="text-sm font-semibold text-slate-900">Export Templates</p>
                  <p className="text-xs text-slate-400 mt-0.5">Pre-configured exports for common use cases</p>
                </div>
                {TEMPLATES.map(t => {
                  const filtered = filterForTemplate(expenses, t.filter);
                  return (
                    <div
                      key={t.id}
                      className={`rounded-xl border p-4 ring-1 ${t.ring} ${t.bg} flex items-start gap-4 group`}
                    >
                      <div className="text-2xl leading-none mt-0.5">{t.icon}</div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-0.5">
                          <p className={`text-sm font-semibold ${t.text}`}>{t.name}</p>
                          <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-medium bg-white/60 ${t.text}`}>
                            {t.tag}
                          </span>
                          <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-mono font-medium bg-white/60 ${t.text} uppercase`}>
                            {t.format}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 leading-relaxed">{t.description}</p>
                        <div className="flex items-center gap-3 mt-2.5">
                          <span className="text-xs text-slate-400 tabular-nums">
                            {filtered.length} record{filtered.length !== 1 ? 's' : ''}
                            {filtered.length > 0 && ` · ${formatCurrency(filtered.reduce((s, e) => s + e.amount, 0))}`}
                          </span>
                          <div className="flex-1" />
                          <button
                            onClick={() => setPickingFor(t)}
                            disabled={expenses.length === 0}
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${t.text} bg-white/70 hover:bg-white disabled:opacity-40 disabled:cursor-not-allowed shadow-sm`}
                          >
                            <Download size={12} />
                            Export now
                            <ChevronRight size={11} />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* ────────── DESTINATIONS ────────── */}
            {tab === 'destinations' && (
              <div className="p-5">
                <div className="mb-4">
                  <p className="text-sm font-semibold text-slate-900">Integrations</p>
                  <p className="text-xs text-slate-400 mt-0.5">Connect services to send exports automatically</p>
                </div>
                <div className="space-y-2.5">
                  {DESTINATIONS.map(dest => {
                    const isConnected = connectedSet.has(dest.id);
                    const isConnecting = connecting === dest.id;
                    return (
                      <div
                        key={dest.id}
                        className={`flex items-center gap-4 p-4 rounded-xl border transition-all ${
                          isConnected ? 'border-emerald-200 bg-emerald-50/40' : 'border-slate-200 bg-white'
                        }`}
                      >
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${dest.iconBg}`}>
                          {dest.icon}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="text-sm font-semibold text-slate-800">{dest.name}</p>
                            {isConnected && (
                              <span className="flex items-center gap-1 text-[10px] font-medium text-emerald-600 bg-emerald-100 px-1.5 py-0.5 rounded-full">
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 inline-block" />
                                Connected
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-slate-400">{dest.description}</p>
                        </div>
                        {!dest.alwaysOn && (
                          <button
                            onClick={() => toggleConnection(dest.id)}
                            disabled={isConnecting}
                            className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                              isConnecting
                                ? 'bg-slate-100 text-slate-400 cursor-wait'
                                : isConnected
                                  ? 'bg-white border border-slate-200 text-slate-600 hover:bg-red-50 hover:border-red-200 hover:text-red-600'
                                  : 'bg-indigo-600 text-white hover:bg-indigo-700'
                            }`}
                          >
                            {isConnecting ? <><Loader2 size={11} className="animate-spin" /> Connecting…</> :
                             isConnected  ? 'Disconnect' : 'Connect'}
                          </button>
                        )}
                        {dest.alwaysOn && (
                          <span className="shrink-0 text-xs text-slate-400 italic">Built-in</span>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Connected count summary */}
                <div className="mt-4 p-3 bg-slate-50 rounded-xl text-xs text-slate-500 flex items-center gap-2">
                  <RefreshCw size={12} className="text-slate-400" />
                  <span><span className="font-semibold text-slate-700">{connected.length}</span> of {DESTINATIONS.length} services connected</span>
                </div>
              </div>
            )}

            {/* ────────── SCHEDULE ────────── */}
            {tab === 'schedule' && (
              <div className="p-5 space-y-5">
                <div>
                  <p className="text-sm font-semibold text-slate-900">Scheduled Exports</p>
                  <p className="text-xs text-slate-400 mt-0.5">Automate recurring exports to any connected destination</p>
                </div>

                {/* Enable toggle */}
                <div className="flex items-center justify-between p-4 bg-slate-50 rounded-xl">
                  <div>
                    <p className="text-sm font-medium text-slate-800">Automatic Exports</p>
                    <p className="text-xs text-slate-400">Run exports on a recurring schedule</p>
                  </div>
                  <button
                    onClick={() => updateSchedule({ enabled: !schedule.enabled })}
                    className={`relative w-11 h-6 rounded-full transition-colors ${schedule.enabled ? 'bg-indigo-600' : 'bg-slate-300'}`}
                    role="switch"
                    aria-checked={schedule.enabled}
                  >
                    <span className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${schedule.enabled ? 'translate-x-5' : ''}`} />
                  </button>
                </div>

                {/* Config fields */}
                <div className={`space-y-4 transition-opacity ${schedule.enabled ? 'opacity-100' : 'opacity-40 pointer-events-none'}`}>

                  {/* Frequency */}
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wide mb-2">Frequency</label>
                    <div className="grid grid-cols-3 gap-2">
                      {(['daily', 'weekly', 'monthly'] as ExportFrequency[]).map(f => (
                        <button
                          key={f}
                          onClick={() => updateSchedule({ frequency: f })}
                          className={`py-2.5 rounded-lg text-sm font-medium capitalize border-2 transition-all ${
                            schedule.frequency === f
                              ? 'border-indigo-500 bg-indigo-50 text-indigo-700'
                              : 'border-slate-200 text-slate-600 hover:border-slate-300'
                          }`}
                        >
                          {f}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Template */}
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wide mb-2">Template</label>
                    <select
                      value={schedule.templateId}
                      onChange={e => updateSchedule({ templateId: e.target.value })}
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
                    >
                      {TEMPLATES.map(t => <option key={t.id} value={t.id}>{t.icon} {t.name}</option>)}
                    </select>
                  </div>

                  {/* Destination */}
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wide mb-2">Destination</label>
                    <select
                      value={schedule.destinationId}
                      onChange={e => updateSchedule({ destinationId: e.target.value })}
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
                    >
                      {connectedDests.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                    </select>
                    {connectedDests.length <= 1 && (
                      <p className="text-xs text-slate-400 mt-1.5 flex items-center gap-1">
                        <AlertCircle size={11} />
                        Connect more services in <button onClick={() => setTab('destinations')} className="text-indigo-600 hover:underline">Destinations</button>
                      </p>
                    )}
                  </div>

                  {/* Next run display */}
                  <div className="flex items-start gap-3 p-3.5 bg-indigo-50 rounded-xl border border-indigo-100">
                    <Clock size={15} className="text-indigo-500 mt-0.5 shrink-0" />
                    <div className="text-xs">
                      <p className="text-indigo-700 font-medium">
                        Next run: <span className="font-semibold">{new Date(schedule.nextRun).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}</span>
                      </p>
                      {schedule.lastRun && (
                        <p className="text-indigo-500 mt-0.5">
                          Last ran: {new Date(schedule.lastRun).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                        </p>
                      )}
                    </div>
                    {scheduleSaved && (
                      <div className="ml-auto flex items-center gap-1 text-emerald-600 text-xs font-medium">
                        <Check size={11} /> Saved
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* ────────── HISTORY ────────── */}
            {tab === 'history' && (
              <div className="p-5">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">Export History</p>
                    <p className="text-xs text-slate-400 mt-0.5">{history.length} export{history.length !== 1 ? 's' : ''} recorded</p>
                  </div>
                  {history.length > 0 && (
                    <button
                      onClick={() => { setHistory([]); saveHistory([]); setSharingId(null); }}
                      className="text-xs text-slate-400 hover:text-red-500 transition-colors"
                    >
                      Clear all
                    </button>
                  )}
                </div>

                {history.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-16 text-center">
                    <div className="w-14 h-14 bg-slate-100 rounded-2xl flex items-center justify-center mb-3">
                      <FileText size={24} className="text-slate-300" />
                    </div>
                    <p className="text-sm font-medium text-slate-500">No exports yet</p>
                    <p className="text-xs text-slate-400 mt-1">Run an export from Templates to see it here</p>
                    <button
                      onClick={() => setTab('templates')}
                      className="mt-4 text-xs font-medium text-indigo-600 hover:text-indigo-700 flex items-center gap-1"
                    >
                      Go to Templates <ChevronRight size={12} />
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {history.map(record => {
                      const dest = DESTINATIONS.find(d => d.id === record.destinationId);
                      const tmpl = TEMPLATES.find(t => t.id === record.templateId);
                      const isSharing = sharingId === record.id;
                      const withToken = isSharing ? getShare(record) : record;

                      return (
                        <div key={record.id} className="rounded-xl border border-slate-100 overflow-hidden">
                          {/* Record row */}
                          <div className="flex items-center gap-3 p-3.5">
                            <div className="text-xl leading-none">{record.templateIcon}</div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <p className="text-sm font-medium text-slate-800">{record.templateName}</p>
                                <span className="text-[10px] font-mono font-medium px-1.5 py-0.5 rounded bg-slate-100 text-slate-500 uppercase">
                                  {record.format}
                                </span>
                                <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${record.status === 'success' ? 'bg-emerald-400' : 'bg-red-400'}`} />
                              </div>
                              <p className="text-xs text-slate-400 mt-0.5">
                                {dest?.name} · {record.recordCount} records · {new Date(record.timestamp).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}
                              </p>
                            </div>
                            <button
                              onClick={() => setSharingId(isSharing ? null : record.id)}
                              className={`shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-all ${
                                isSharing ? 'bg-indigo-100 text-indigo-700' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                              }`}
                            >
                              <Link2 size={11} />
                              Share
                            </button>
                          </div>

                          {/* Share panel */}
                          {isSharing && withToken.shareToken && (
                            <div className="border-t border-slate-100 bg-slate-50 p-4">
                              <div className="flex gap-4 items-start">
                                <QRCode token={withToken.shareToken} />
                                <div className="flex-1 space-y-3">
                                  <div>
                                    <p className="text-xs font-semibold text-slate-600 mb-1.5">Shareable Link</p>
                                    <div className="flex gap-1.5">
                                      <input
                                        readOnly
                                        value={`https://expensetracker.app/share/${withToken.shareToken}`}
                                        className="flex-1 px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-600 font-mono focus:outline-none"
                                      />
                                      <button
                                        onClick={() => copyLink(withToken.shareToken!)}
                                        className={`shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-all ${
                                          copied ? 'bg-emerald-100 text-emerald-700' : 'bg-indigo-600 text-white hover:bg-indigo-700'
                                        }`}
                                      >
                                        {copied ? <><CheckCheck size={11} /> Copied!</> : <><Copy size={11} /> Copy</>}
                                      </button>
                                    </div>
                                  </div>
                                  <p className="text-[10px] text-slate-400 flex items-center gap-1">
                                    <AlertCircle size={10} />
                                    Link expires in 30 days. Recipient sees a read-only summary.
                                  </p>
                                  <div className="flex flex-wrap gap-1.5">
                                    {(['CSV', 'JSON', 'PDF'] as const).map(f => (
                                      <button key={f} className="text-[10px] px-2 py-1 rounded-md bg-white border border-slate-200 text-slate-500 hover:border-slate-300 font-medium">
                                        Download {f}
                                      </button>
                                    ))}
                                  </div>
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

          </div>{/* end content */}
        </div>{/* end body */}
      </div>{/* end drawer */}
    </div>
  );
}
