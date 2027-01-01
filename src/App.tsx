import React, { useEffect, useMemo, useRef, useState } from 'react';
import type {
  AccentKey, AppBrand, AppearancePreferences, CornerStyle, DailyRating, Habit, LayoutDensity, LifeOSData, Milestone, NoteCategory, NoteItem,
  Priority, Project, ProjectStatus, SavingGoal, TabKey, Task, TaskCategory, ThemeMode, Transaction, TxType,
} from './domain/types';
import { formatCompactStep, formatRupiah, formatShortDate, getCurrentYear, getScoreLabel, getTodayISO } from './domain/formatters';
import { collectArchiveYears } from './domain/yearArchive';
import { create } from 'zustand';
import {
  cancelTaskReminder,
  getNotificationSoundMode,
  requestNotificationPermission,
  scheduleTaskReminder,
  sendTestNotification,
  setNotificationSoundMode,
  syncAllTaskReminders,
  type NotificationSoundMode,
} from './notifications';
import { exportFileSmart } from './exportHelper';
import { LIFEOS_STORAGE_KEY, readLocalJSON, writeLocalJSON } from './persistence';
import { toggleHabitCompletion } from './habitEngine';
import { validateLifeOSBackup } from './domain/backupValidation';
import {
  AlertTriangle,
  BadgeCheck,
  Check,
  CheckSquare,
  BookOpen,
  Clock,
  Pin,
  Copy,
  Download,
  Flame,
  FolderKanban,
  GraduationCap,
  Moon,
  Pause,
  Pencil,
  Play,
  Plus,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Sparkles,
  Star,
  Sun,
  Target,
  Timer,
  Trash2,
  TrendingDown,
  TrendingUp,
  Trophy,
  Upload,
  Wallet,
  X,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

/* =====================================================================
 * 1. TYPESCRIPT INTERFACES (Arsitektur Modular Skala Industri)
 *    Cocok langsung dipindahkan ke React Native / Expo & Next.js
 * ===================================================================== */
/* =====================================================================
 * 2. KONSTANTA, UTILITAS & SAFE STORAGE
 * ===================================================================== */
const STORAGE_KEY = LIFEOS_STORAGE_KEY;
const PIE_COLORS = ['#6366F1', '#F43F5E', '#F59E0B', '#10B981', '#38BDF8', '#A855F7'];

const ACCENTS: Record<AccentKey, { label: string; grad: string; solid: string; soft: string; text: string }> = {
  indigo: {
    label: 'Indigo Violet',
    grad: 'from-indigo-600 via-violet-600 to-pink-500',
    solid: 'bg-indigo-600',
    soft: 'bg-indigo-500/15',
    text: 'text-indigo-500',
  },
  emerald: {
    label: 'Emerald Cyber',
    grad: 'from-emerald-600 via-teal-500 to-cyan-500',
    solid: 'bg-emerald-600',
    soft: 'bg-emerald-500/15',
    text: 'text-emerald-500',
  },
  coral: {
    label: 'Sunset Coral',
    grad: 'from-rose-600 via-orange-500 to-amber-500',
    solid: 'bg-rose-600',
    soft: 'bg-rose-500/15',
    text: 'text-rose-500',
  },
  ocean: {
    label: 'Ocean Cyan',
    grad: 'from-blue-600 via-sky-500 to-indigo-500',
    solid: 'bg-sky-600',
    soft: 'bg-sky-500/15',
    text: 'text-sky-500',
  },
};

function uid(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

interface ModernTooltipPayloadItem {
  name?: string;
  value?: number;
  color?: string;
  dataKey?: string;
  payload?: Record<string, unknown>;
}

function ModernChartTooltip({
  active,
  payload,
  label,
  dark,
  valueFormatter,
  labelPrefix,
  showNet,
  extraMeta,
}: {
  active?: boolean;
  payload?: ModernTooltipPayloadItem[];
  label?: string | number;
  dark: boolean;
  valueFormatter?: (value: number, item: ModernTooltipPayloadItem) => string;
  labelPrefix?: string;
  showNet?: boolean;
  extraMeta?: (item: ModernTooltipPayloadItem) => string | null;
}) {
  if (!active || !payload || payload.length === 0) return null;
  const headerText = label !== undefined && label !== '' ? `${labelPrefix || ''}${label}` : '';
  const masuk = showNet ? Number(payload.find((p) => p.dataKey === 'masuk')?.value || 0) : 0;
  const keluar = showNet ? Number(payload.find((p) => p.dataKey === 'keluar')?.value || 0) : 0;
  const net = masuk - keluar;

  return (
    <div
      className={`rounded-2xl px-3.5 py-2.5 border shadow-2xl backdrop-blur-xl min-w-[140px] ${
        dark
          ? 'bg-slate-900/95 border-white/15 text-slate-100 shadow-black/50'
          : 'bg-white/95 border-slate-200 text-slate-900 shadow-slate-900/15'
      }`}
    >
      {headerText && (
        <div
          className={`text-[10px] font-bold uppercase tracking-wider pb-1.5 mb-1.5 border-b ${
            dark ? 'border-white/10 text-slate-400' : 'border-slate-200 text-slate-500'
          }`}
        >
          {headerText}
        </div>
      )}
      <div className="space-y-1.5">
        {payload.map((entry, idx) => {
          const val = Number(entry.value || 0);
          const color = entry.color || '#38BDF8';
          const formatted = valueFormatter ? valueFormatter(val, entry) : String(val);
          const meta = extraMeta ? extraMeta(entry) : null;
          return (
            <div key={idx} className="space-y-0.5">
              <div className="flex items-center justify-between gap-3">
                <span className={`text-[11px] font-medium flex items-center gap-1.5 ${dark ? 'text-slate-300' : 'text-slate-600'}`}>
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: color, boxShadow: `0 0 8px ${color}99` }}
                  />
                  {entry.name || entry.dataKey}
                </span>
                <span className="text-[11px] font-extrabold tabular-nums">{formatted}</span>
              </div>
              {meta && (
                <div className={`text-[10px] pl-3.5 ${dark ? 'text-slate-400' : 'text-slate-500'}`}>{meta}</div>
              )}
            </div>
          );
        })}
      </div>
      {showNet && (
        <div
          className={`mt-2 pt-1.5 border-t flex items-center justify-between gap-3 text-[10px] font-bold ${
            dark ? 'border-white/10' : 'border-slate-200'
          }`}
        >
          <span className={dark ? 'text-slate-400' : 'text-slate-500'}>Selisih</span>
          <span className={`tabular-nums ${net >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
            {net >= 0 ? '+' : ''}{formatRupiah(net)}
          </span>
        </div>
      )}
    </div>
  );
}

function playChime() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(660, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.18);
    gain.gain.setValueAtTime(0.12, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.45);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.45);
  } catch {
    // Silent fallback if audio blocked
  }
}

function copyTextFallback(text: string): boolean {
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

function createSeedData(): LifeOSData {
  return {
    accent: 'indigo',
    appearance: { mode: 'dark', density: 'comfortable', corners: 'rounded' },
    brand: {
      name: 'LifeOS',
      suffix: 'Max',
      logoMode: 'default',
      logoEmoji: '🚀',
      logoImage: '',
    },
    monthlyBudget: 0,
    savingGoal: {
      title: 'Target Tabungan',
      target: 0,
      current: 0,
      quickStep: 25000,
    },
    habits: [],
    notes: [],
    tasks: [],
    transactions: [],
    ratings: [],
    projects: [],
    milestones: [],
    yearlyNotes: {},
  };
}

function loadPersistedData(): LifeOSData {
  const parsed = readLocalJSON<Partial<LifeOSData>>(STORAGE_KEY);
  const seed = createSeedData();
  if (!parsed || !Array.isArray(parsed.tasks) || !Array.isArray(parsed.transactions)) return seed;

  // Migrate legacy habits that only stored lastDoneDate/streak into date history.
  const habits = Array.isArray(parsed.habits)
    ? parsed.habits.filter((h): h is Habit => Boolean(h && typeof h.id === 'string' && typeof h.title === 'string'))
      .map((h) => ({
        ...h,
        icon: typeof h.icon === 'string' ? h.icon : '✨',
        lastDoneDate: typeof h.lastDoneDate === 'string' ? h.lastDoneDate : null,
        completedDates: Array.isArray(h.completedDates)
          ? h.completedDates.filter((date): date is string => typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date))
          : (typeof h.lastDoneDate === 'string' ? [h.lastDoneDate] : []),
      }))
    : seed.habits;

  return {
    tasks: parsed.tasks,
    notes: Array.isArray(parsed.notes) ? parsed.notes : seed.notes,
    habits,
    transactions: parsed.transactions,
    monthlyBudget: typeof parsed.monthlyBudget === 'number' && Number.isFinite(parsed.monthlyBudget) ? parsed.monthlyBudget : seed.monthlyBudget,
    savingGoal: parsed.savingGoal || seed.savingGoal,
    ratings: Array.isArray(parsed.ratings) ? parsed.ratings : [],
    projects: Array.isArray(parsed.projects) ? parsed.projects : [],
    milestones: Array.isArray(parsed.milestones) ? parsed.milestones : [],
    yearlyNotes: parsed.yearlyNotes && typeof parsed.yearlyNotes === 'object' ? parsed.yearlyNotes : {},
    accent: parsed.accent && ACCENTS[parsed.accent] ? parsed.accent : 'indigo',
    appearance: {
      mode: parsed.appearance?.mode === 'light' ? 'light' : 'dark',
      density: parsed.appearance?.density === 'compact' ? 'compact' : 'comfortable',
      corners: parsed.appearance?.corners === 'soft' || parsed.appearance?.corners === 'sharp' ? parsed.appearance.corners : 'rounded',
    },
    brand: parsed.brand && typeof parsed.brand.name === 'string'
      ? {
          name: parsed.brand.name,
          suffix: typeof parsed.brand.suffix === 'string' ? parsed.brand.suffix : '',
          logoMode: parsed.brand.logoMode || 'default',
          logoEmoji: parsed.brand.logoEmoji || '🚀',
          logoImage: parsed.brand.logoImage || '',
        }
      : seed.brand,
  };
}

function savePersistedData(data: LifeOSData): boolean {
  const result = writeLocalJSON(STORAGE_KEY, data);
  if (!result.ok) {
    // Never silently pretend a write succeeded. The caller can inspect this result;
    // the UI remains usable but the user should be warned by the storage status layer.
    console.error('LifeOS local persistence failed:', result.reason, result.error);
    return false;
  }
  return true;
}

/* =====================================================================
 * 3. ZUSTAND STORE (Global State + Actions)
 * ===================================================================== */
interface LifeOSStore extends LifeOSData {
  setAccent: (accent: AccentKey) => void;
  setAppearance: (appearance: Partial<AppearancePreferences>) => void;
  setBrand: (brand: Partial<AppBrand>) => void;
  toggleTask: (id: string) => void;
  upsertTask: (task: Omit<Task, 'id' | 'done'>, editId?: string) => void;
  deleteTask: (id: string) => void;
  completeTaskWithNote: (id: string, completionNote: string) => void;
  upsertNote: (note: Omit<NoteItem, 'id' | 'date'>, editId?: string) => void;
  togglePinNote: (id: string) => void;
  deleteNote: (id: string) => void;
  toggleHabit: (id: string) => void;
  addHabit: (title: string, icon: string) => void;
  deleteHabit: (id: string) => void;
  addTransaction: (tx: Omit<Transaction, 'id'>) => void;
  deleteTransaction: (id: string) => void;
  setMonthlyBudget: (amount: number) => void;
  updateSavingGoal: (goal: SavingGoal) => void;
  topUpSavingGoal: (delta: number) => void;
  upsertRating: (rating: Omit<DailyRating, 'id'>) => void;
  deleteRating: (id: string) => void;
  upsertProject: (project: Omit<Project, 'id' | 'date'>, editId?: string) => void;
  bumpProject: (id: string) => void;
  deleteProject: (id: string) => void;
  addMilestone: (ms: Omit<Milestone, 'id'>) => void;
  deleteMilestone: (id: string) => void;
  setYearlyNote: (year: number, note: string) => void;
  importData: (data: LifeOSData) => void;
  clearAll: () => void;
}

const initialData = loadPersistedData();

const extractData = (s: LifeOSStore): LifeOSData => ({
  tasks: s.tasks,
  notes: s.notes,
  habits: s.habits,
  transactions: s.transactions,
  monthlyBudget: s.monthlyBudget,
  savingGoal: s.savingGoal,
  ratings: s.ratings,
  projects: s.projects,
  milestones: s.milestones,
  yearlyNotes: s.yearlyNotes,
  accent: s.accent,
  appearance: s.appearance,
  brand: s.brand,
});

const useLifeOSStore = create<LifeOSStore>((set) => ({
  ...initialData,

  setAccent: (accent) =>
    set((s) => {
      const next = { ...s, accent };
      savePersistedData(extractData(next));
      return next;
    }),

  setAppearance: (partial) =>
    set((s) => {
      const next = { ...s, appearance: { ...s.appearance, ...partial } };
      savePersistedData(extractData(next));
      return next;
    }),

  setBrand: (partial) =>
    set((s) => {
      const next = { ...s, brand: { ...s.brand, ...partial } };
      savePersistedData(extractData(next));
      return next;
    }),

  toggleTask: (id) =>
    set((s) => {
      const tasks = s.tasks.map((t) => (t.id === id ? { ...t, done: !t.done } : t));
      const updated = tasks.find((t) => t.id === id);
      if (updated) {
        if (updated.done) void cancelTaskReminder(updated.id);
        else void scheduleTaskReminder(updated);
      }
      const next = { ...s, tasks };
      savePersistedData(extractData(next));
      return next;
    }),

  upsertTask: (payload, editId) =>
    set((s) => {
      const newId = editId || uid('t');
      const tasks = editId
        ? s.tasks.map((t) => (t.id === editId ? { ...t, ...payload } : t))
        : [{ id: newId, ...payload, done: false }, ...s.tasks];
      const saved = tasks.find((t) => t.id === newId);
      if (saved) void scheduleTaskReminder(saved);
      const next = { ...s, tasks };
      savePersistedData(extractData(next));
      return next;
    }),

  deleteTask: (id) =>
    set((s) => {
      void cancelTaskReminder(id);
      const next = { ...s, tasks: s.tasks.filter((t) => t.id !== id) };
      savePersistedData(extractData(next));
      return next;
    }),

  completeTaskWithNote: (id, completionNote) =>
    set((s) => {
      const tasks = s.tasks.map((t) =>
        t.id === id ? { ...t, done: true, completionNote: completionNote.trim() } : t
      );
      void cancelTaskReminder(id);
      const next = { ...s, tasks };
      savePersistedData(extractData(next));
      return next;
    }),

  upsertNote: (payload, editId) =>
    set((s) => {
      const notes = editId
        ? s.notes.map((n) => (n.id === editId ? { ...n, ...payload, date: getTodayISO() } : n))
        : [{ id: uid('n'), ...payload, date: getTodayISO() }, ...s.notes];
      const next = { ...s, notes };
      savePersistedData(extractData(next));
      return next;
    }),

  togglePinNote: (id) =>
    set((s) => {
      const notes = s.notes.map((n) => (n.id === id ? { ...n, pinned: !n.pinned } : n));
      const next = { ...s, notes };
      savePersistedData(extractData(next));
      return next;
    }),

  deleteNote: (id) =>
    set((s) => {
      const next = { ...s, notes: s.notes.filter((n) => n.id !== id) };
      savePersistedData(extractData(next));
      return next;
    }),

  toggleHabit: (id) =>
    set((s) => {
      const today = getTodayISO();
      const habits = s.habits.map((h) =>
        h.id === id ? toggleHabitCompletion(h, today) : h
      );
      const next = { ...s, habits };
      savePersistedData(extractData(next));
      return next;
    }),

  addHabit: (title, icon) =>
    set((s) => {
      const next = { ...s, habits: [...s.habits, { id: uid('h'), title, icon: icon || '✨', streak: 0, lastDoneDate: null, completedDates: [] }] };
      savePersistedData(extractData(next));
      return next;
    }),

  deleteHabit: (id) =>
    set((s) => {
      const next = { ...s, habits: s.habits.filter((h) => h.id !== id) };
      savePersistedData(extractData(next));
      return next;
    }),

  addTransaction: (payload) =>
    set((s) => {
      const next = { ...s, transactions: [{ id: uid('f'), ...payload }, ...s.transactions] };
      savePersistedData(extractData(next));
      return next;
    }),

  deleteTransaction: (id) =>
    set((s) => {
      const next = { ...s, transactions: s.transactions.filter((t) => t.id !== id) };
      savePersistedData(extractData(next));
      return next;
    }),

  setMonthlyBudget: (amount) =>
    set((s) => {
      const next = { ...s, monthlyBudget: Math.max(0, amount) };
      savePersistedData(extractData(next));
      return next;
    }),

  updateSavingGoal: (goal) =>
    set((s) => {
      const next = { ...s, savingGoal: goal };
      savePersistedData(extractData(next));
      return next;
    }),

  topUpSavingGoal: (delta) =>
    set((s) => {
      const next = { ...s, savingGoal: { ...s.savingGoal, current: Math.max(0, s.savingGoal.current + delta) } };
      savePersistedData(extractData(next));
      return next;
    }),

  upsertRating: (payload) =>
    set((s) => {
      const exists = s.ratings.some((r) => r.date === payload.date);
      const ratings = exists
        ? s.ratings.map((r) => (r.date === payload.date ? { ...r, ...payload } : r))
        : [...s.ratings, { id: uid('r'), ...payload }];
      const next = { ...s, ratings };
      savePersistedData(extractData(next));
      return next;
    }),

  deleteRating: (id) =>
    set((s) => {
      const next = { ...s, ratings: s.ratings.filter((r) => r.id !== id) };
      savePersistedData(extractData(next));
      return next;
    }),

  upsertProject: (payload, editId) =>
    set((s) => {
      const status: ProjectStatus = payload.progress >= 100 ? 'Selesai' : payload.status;
      const projects = editId
        ? s.projects.map((p) => (p.id === editId ? { ...p, ...payload, status } : p))
        : [{ id: uid('p'), ...payload, status, date: getTodayISO() }, ...s.projects];
      const next = { ...s, projects };
      savePersistedData(extractData(next));
      return next;
    }),

  bumpProject: (id) =>
    set((s) => {
      const projects = s.projects.map((p) => {
        if (p.id !== id) return p;
        const progress = Math.min(100, p.progress + 10);
        const status: ProjectStatus = progress >= 100 ? 'Selesai' : p.status === 'Ide' ? 'Progress' : p.status;
        return { ...p, progress, status };
      });
      const next = { ...s, projects };
      savePersistedData(extractData(next));
      return next;
    }),

  deleteProject: (id) =>
    set((s) => {
      const next = { ...s, projects: s.projects.filter((p) => p.id !== id) };
      savePersistedData(extractData(next));
      return next;
    }),

  addMilestone: (payload) =>
    set((s) => {
      const next = { ...s, milestones: [{ id: uid('m'), ...payload }, ...s.milestones] };
      savePersistedData(extractData(next));
      return next;
    }),

  deleteMilestone: (id) =>
    set((s) => {
      const next = { ...s, milestones: s.milestones.filter((m) => m.id !== id) };
      savePersistedData(extractData(next));
      return next;
    }),

  setYearlyNote: (year, note) =>
    set((s) => {
      const next = { ...s, yearlyNotes: { ...s.yearlyNotes, [year]: note } };
      savePersistedData(extractData(next));
      return next;
    }),

  importData: (data) =>
    set(() => {
      savePersistedData(data);
      return data;
    }),


  clearAll: () =>
    set((s) => {
      const empty: LifeOSData = {
        tasks: [],
        notes: [],
        habits: [],
        transactions: [],
        monthlyBudget: 0,
        savingGoal: { title: 'Target Tabungan Baru', target: 5000000, current: 0, quickStep: 25000 },
        ratings: [],
        projects: [],
        milestones: [],
        yearlyNotes: {},
        accent: s.accent,
        appearance: s.appearance,
        brand: s.brand,
      };
      savePersistedData(empty);
      return empty;
    }),
}));

/* =====================================================================
 * 4. KOMPONEN UTAMA APLIKASI
 * ===================================================================== */
function LifeOSLogoMark({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path d="M6.1 14.5A6.7 6.7 0 0 1 13.5 5.3" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" />
      <path d="M17.9 9.5A6.7 6.7 0 0 1 10.5 18.7" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" />
      <path d="M5.2 18.8L15.4 8.6" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" />
      <path d="M12.0 7.8L17.0 7.0L16.2 12.0Z" fill="currentColor" />
      <circle cx="19.4" cy="4.6" r="1.45" fill="currentColor" />
    </svg>
  );
}

export default function App() {
  const store = useLifeOSStore();
  const accentTheme = ACCENTS[store.accent] || ACCENTS.indigo;
  const dark = store.appearance.mode === 'dark';
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = store.appearance.mode;
    root.dataset.density = store.appearance.density;
    root.dataset.corners = store.appearance.corners;
    root.style.setProperty('--lifeos-accent', store.accent === 'emerald' ? '16 185 129' : store.accent === 'coral' ? '244 63 94' : store.accent === 'ocean' ? '14 165 233' : '129 140 248');
  }, [store.appearance, store.accent]);
  const [activeTab, setActiveTab] = useState<TabKey>('today');
  const [toast, setToast] = useState<{ msg: string; kind: 'ok' | 'info' } | null>(null);
  const [storageIssue, setStorageIssue] = useState<'unavailable' | 'quota' | 'unknown' | null>(null);

  // Filter lokal per halaman
  const [taskFilter, setTaskFilter] = useState<'all' | 'active' | 'done'>('all');
  const [taskCat, setTaskCat] = useState<string>('Semua');
  const [taskQuery, setTaskQuery] = useState('');
  const [finFilter, setFinFilter] = useState<'all' | TxType>('all');
  const [projFilter, setProjFilter] = useState<'all' | ProjectStatus>('all');
  const [projQuery, setProjQuery] = useState('');
  const [noteFilter, setNoteFilter] = useState<'all' | NoteCategory>('all');
  const [noteQuery, setNoteQuery] = useState('');
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [completingTaskId, setCompletingTaskId] = useState<string | null>(null);
  const [selectedYear, setSelectedYear] = useState<number>(getCurrentYear());
  const [showTimer, setShowTimer] = useState(false);
  const [notifSoundMode, setNotifSoundMode] = useState<NotificationSoundMode>(() => getNotificationSoundMode());

  // Focus Timer (Kustom Penuh oleh User)
  const [focusMinsInput, setFocusMinsInput] = useState<number>(() => {
    try {
      const saved = Number(localStorage.getItem('lifeos_focus_mins_v1'));
      return Number.isFinite(saved) && saved >= 1 && saved <= 180 ? Math.round(saved) : 25;
    } catch {
      return 25;
    }
  });
  const [focusSecsInput, setFocusSecsInput] = useState<number>(() => {
    try {
      const saved = Number(localStorage.getItem('lifeos_focus_secs_v1'));
      return Number.isFinite(saved) && saved >= 0 && saved <= 59 ? Math.round(saved) : 0;
    } catch {
      return 0;
    }
  });
  const [totalTimerSeconds, setTotalTimerSeconds] = useState<number>(() => {
    try {
      const m = Number(localStorage.getItem('lifeos_focus_mins_v1'));
      const sc = Number(localStorage.getItem('lifeos_focus_secs_v1'));
      const safeM = Number.isFinite(m) && m >= 1 && m <= 180 ? Math.round(m) : 25;
      const safeS = Number.isFinite(sc) && sc >= 0 && sc <= 59 ? Math.round(sc) : 0;
      return Math.max(10, safeM * 60 + safeS);
    } catch {
      return 25 * 60;
    }
  });
  const [secondsLeft, setSecondsLeft] = useState<number>(totalTimerSeconds);
  const [timerRunning, setTimerRunning] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const logoInputRef = useRef<HTMLInputElement | null>(null);

  // Modal Sheet
  const [modal, setModal] = useState<null | 'task' | 'completeTask' | 'note' | 'habit' | 'tx' | 'budget' | 'project' | 'milestone' | 'guide' | 'settings'>(null);
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [editingProjectId, setEditingProjectId] = useState<string | null>(null);

  // Form rating inline
  const todayISO = getTodayISO();
  const todayRating = store.ratings.find((r) => r.date === todayISO);
  const [ratingScore, setRatingScore] = useState(todayRating ? todayRating.score : 8);
  const [ratingMood, setRatingMood] = useState(todayRating ? todayRating.mood : 'Produktif');
  const [ratingTags, setRatingTags] = useState<string[]>(todayRating ? todayRating.tags : []);
  const [customTagInput, setCustomTagInput] = useState('');
  const [savedRatingTags, setSavedRatingTags] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem('lifeos_custom_rating_tags_v1');
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string' && x.trim().length > 0) : [];
    } catch {
      return [];
    }
  });
  const [ratingDate, setRatingDate] = useState(todayISO);
  const [ratingNote, setRatingNote] = useState(todayRating ? todayRating.note : '');

  const persistSavedTags = (next: string[]) => {
    setSavedRatingTags(next);
    try {
      localStorage.setItem('lifeos_custom_rating_tags_v1', JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
  };

  const addCustomRatingTag = () => {
    const clean = customTagInput.replace(/^#+/, '').trim();
    if (!clean) return;
    const existing = savedRatingTags.find((t) => t.toLowerCase() === clean.toLowerCase());
    const finalTag = existing || clean;
    if (!existing) {
      persistSavedTags([...savedRatingTags, finalTag]);
    }
    setRatingTags((prev) => (prev.includes(finalTag) ? prev : [...prev, finalTag]));
    setCustomTagInput('');
  };

  const removeSavedRatingTag = (tag: string) => {
    persistSavedTags(savedRatingTags.filter((t) => t !== tag));
    setRatingTags((prev) => prev.filter((t) => t !== tag));
  };

  // Yearly note draft
  const [noteDraft, setNoteDraft] = useState(store.yearlyNotes[selectedYear] || '');

  // Surface local persistence failures instead of silently losing user changes.
  useEffect(() => {
    const handleStorageStatus = (event: Event) => {
      const detail = (event as CustomEvent<{ ok: boolean; reason?: 'unavailable' | 'quota' | 'unknown' }>).detail;
      setStorageIssue(detail?.ok ? null : (detail?.reason || 'unknown'));
    };
    window.addEventListener('lifeos:storage-status', handleStorageStatus);
    return () => window.removeEventListener('lifeos:storage-status', handleStorageStatus);
  }, []);

  // Sinkronkan judul tab browser dengan nama kustom user
  useEffect(() => {
    const fullTitle = `${store.brand.name || 'LifeOS'}${store.brand.suffix ? ` ${store.brand.suffix}` : ''}`.trim();
    document.title = fullTitle;
  }, [store.brand.name, store.brand.suffix]);

  const handleUploadLogo = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      notify('Pilih file gambar (PNG / JPG / WebP).', 'info');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        try {
          // Resize otomatis ke 160x160 agar super ringan di localStorage & HP lama
          const canvas = document.createElement('canvas');
          const size = 160;
          canvas.width = size;
          canvas.height = size;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            const minSide = Math.min(img.width, img.height);
            const sx = (img.width - minSide) / 2;
            const sy = (img.height - minSide) / 2;
            ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
            store.setBrand({ logoMode: 'image', logoImage: canvas.toDataURL('image/png', 0.9) });
            notify('Logo berhasil diperbarui! ✨');
          }
        } catch {
          notify('Gagal memproses gambar logo.', 'info');
        }
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const notify = (msg: string, kind: 'ok' | 'info' = 'ok') => {
    setToast({ msg, kind });
    setTimeout(() => setToast(null), 2400);
  };

  // Timestamp-based timer: interval hanya memperbarui tampilan, bukan sumber waktu.
  const timerEndAtRef = useRef<number | null>(null);
  useEffect(() => {
    if (!timerRunning) return;
    if (timerEndAtRef.current === null) timerEndAtRef.current = Date.now() + secondsLeft * 1000;
    const update = () => {
      const remaining = Math.max(0, Math.ceil(((timerEndAtRef.current ?? Date.now()) - Date.now()) / 1000));
      setSecondsLeft(remaining);
      if (remaining === 0) {
        timerEndAtRef.current = null;
        setTimerRunning(false);
        playChime();
        notify('Sesi Fokus selesai! Istirahat sebentar 🎉');
        setSecondsLeft(totalTimerSeconds);
      }
    };
    update();
    const id = window.setInterval(update, 500);
    return () => window.clearInterval(id);
  }, [timerRunning, totalTimerSeconds]);

  const toggleFocusTimer = () => {
    if (timerRunning) {
      const remaining = Math.max(0, Math.ceil(((timerEndAtRef.current ?? Date.now()) - Date.now()) / 1000));
      timerEndAtRef.current = null;
      setSecondsLeft(remaining);
      setTimerRunning(false);
      return;
    }
    timerEndAtRef.current = Date.now() + secondsLeft * 1000;
    setTimerRunning(true);
  };

  const applyCustomTimer = (mins: number, secs: number, showToast = false) => {
    const safeM = Math.max(0, Math.min(180, Math.round(Number(mins) || 0)));
    const safeS = Math.max(0, Math.min(59, Math.round(Number(secs) || 0)));
    const total = Math.max(10, safeM * 60 + safeS);
    const finalM = Math.floor(total / 60);
    const finalS = total % 60;
    timerEndAtRef.current = null;
    setTimerRunning(false);
    setFocusMinsInput(finalM);
    setFocusSecsInput(finalS);
    setTotalTimerSeconds(total);
    setSecondsLeft(total);
    try {
      localStorage.setItem('lifeos_focus_mins_v1', String(finalM));
      localStorage.setItem('lifeos_focus_secs_v1', String(finalS));
    } catch {
      // ignore storage error
    }
    if (showToast) {
      notify(`Durasi fokus diatur ke ${finalM}m ${finalS > 0 ? `${finalS}d` : ''}`.trim());
    }
  };

  const resetFocusTimer = () => {
    timerEndAtRef.current = null;
    setTimerRunning(false);
    setSecondsLeft(totalTimerSeconds);
  };

  const timerProgressPct = totalTimerSeconds > 0
    ? Math.max(0, Math.min(100, ((totalTimerSeconds - secondsLeft) / totalTimerSeconds) * 100))
    : 0;
  const timerMinsDisplay = Math.floor(secondsLeft / 60);
  const timerSecsDisplay = secondsLeft % 60;
  const timerText = `${String(timerMinsDisplay).padStart(2, '0')}:${String(timerSecsDisplay).padStart(2, '0')}`;

  // Streak & Gamifikasi
  const gamification = useMemo(() => {
    const doneTasks = store.tasks.filter((t) => t.done).length;
    const doneProjects = store.projects.filter((p) => p.status === 'Selesai').length;
    const habitsDoneToday = store.habits.filter((h) => h.lastDoneDate === todayISO).length;
    const xp =
      doneTasks * 25 +
      store.ratings.length * 20 +
      doneProjects * 100 +
      store.milestones.length * 50 +
      store.transactions.length * 5 +
      habitsDoneToday * 15;

    // Hitung streak rating berturut-turut
    const dateSet = new Set(store.ratings.map((r) => r.date));
    let streak = 0;
    for (let i = 0; i < 60; i++) {
      if (dateSet.has(getTodayISO(-i))) streak++;
      else if (i === 0) continue;
      else break;
    }
    return { xp, level: Math.floor(xp / 200) + 1, xpInLevel: xp % 200, streak };
  }, [store.tasks, store.ratings, store.projects, store.milestones, store.transactions, store.habits, todayISO]);

  // Agregat Keuangan
  const financeStats = useMemo(() => {
    const ym = todayISO.slice(0, 7);
    const income = store.transactions.filter((t) => t.type === 'income').reduce((a, b) => a + b.amount, 0);
    const expense = store.transactions.filter((t) => t.type === 'expense').reduce((a, b) => a + b.amount, 0);
    const monthExpense = store.transactions
      .filter((t) => t.type === 'expense' && t.date.startsWith(ym))
      .reduce((a, b) => a + b.amount, 0);
    const balance = income - expense;
    const savingRate = income > 0 ? Math.max(0, Math.round((balance / income) * 100)) : 0;
    const budgetPct = store.monthlyBudget > 0 ? Math.round((monthExpense / store.monthlyBudget) * 100) : 0;
    const catMap: Record<string, number> = {};
    store.transactions.filter((t) => t.type === 'expense').forEach((t) => {
      catMap[t.category] = (catMap[t.category] || 0) + t.amount;
    });
    const pieData = Object.entries(catMap)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);
    const topCategory = pieData[0]?.name || '-';
    return { income, expense, monthExpense, balance, savingRate, budgetPct, pieData, topCategory };
  }, [store.transactions, store.monthlyBudget, todayISO]);

  // Agregat Tahunan & Smart Insight
  const yearOptions = useMemo(
    () => collectArchiveYears({
      tasks: store.tasks,
      ratings: store.ratings,
      transactions: store.transactions,
      habits: store.habits,
      projects: store.projects,
      milestones: store.milestones,
      yearlyNotes: store.yearlyNotes,
    }, getCurrentYear()),
    [store.tasks, store.ratings, store.transactions, store.habits, store.projects, store.milestones, store.yearlyNotes],
  );

  const yearlyStats = useMemo(() => {
    const yrStr = String(selectedYear);
    const tasksDone = store.tasks.filter((t) => t.done && t.date.startsWith(yrStr)).length;
    const projCount = store.projects.filter((p) => p.year === selectedYear).length;
    const yrRatings = store.ratings.filter((r) => r.date.startsWith(yrStr));
    const avgRating = yrRatings.length
      ? (yrRatings.reduce((a, b) => a + b.score, 0) / yrRatings.length).toFixed(1)
      : '—';
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
    const monthly = months.map((m) => ({ month: m, masuk: 0, keluar: 0 }));
    let totalIn = 0;
    let totalOut = 0;
    store.transactions.forEach((t) => {
      if (t.date.startsWith(yrStr)) {
        const idx = Number(t.date.split('-')[1]) - 1;
        if (idx >= 0 && idx < 12) {
          if (t.type === 'income') { monthly[idx].masuk += t.amount; totalIn += t.amount; }
          else { monthly[idx].keluar += t.amount; totalOut += t.amount; }
        }
      }
    });
    const bestMonthObj = [...monthly].sort((a, b) => (b.masuk - b.keluar) - (a.masuk - a.keluar))[0];
    const insight = totalIn > 0 || totalOut > 0
      ? `Bulan cashflow terbaik ${selectedYear}: ${bestMonthObj.month} (surplus ${formatRupiah(bestMonthObj.masuk - bestMonthObj.keluar)}). Pengeluaran terbesar: ${financeStats.topCategory}.`
      : `Mulai catat transaksi di tahun ${selectedYear} agar insight otomatis muncul.`;
    return { tasksDone, projCount, avgRating, totalIn, totalOut, netCash: totalIn - totalOut, monthly, insight };
  }, [selectedYear, store.tasks, store.projects, store.ratings, store.transactions, financeStats.topCategory]);

  // Tema warna dinamis
  const bgShell = dark ? 'bg-[#09090B] text-slate-100' : 'bg-slate-100 text-slate-900';
  const appFrame = dark ? 'bg-[#0E0E14] border-white/10' : 'bg-white border-slate-200';
  const cardCls = dark ? 'bg-[#171722] border-white/10' : 'bg-white border-slate-200/80 shadow-sm';
  const mutedCls = dark ? 'text-slate-400' : 'text-slate-500';
  const inputCls = dark
    ? 'bg-white/5 border-white/10 text-slate-100 placeholder:text-slate-500'
    : 'bg-slate-100 border-slate-200 text-slate-900 placeholder:text-slate-400';

  const dateLabel = new Date().toLocaleDateString('id-ID', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
  });

  const handleOpenFab = () => {
    if (activeTab === 'today') { setEditingTaskId(null); setModal('task'); }
    else if (activeTab === 'finance') setModal('tx');
    else if (activeTab === 'notes') { setEditingNoteId(null); setModal('note'); }
    else if (activeTab === 'projects') { setEditingProjectId(null); setModal('project'); }
    else if (activeTab === 'yearly') setModal('milestone');
  };

  const downloadBlob = (content: string, filename: string, mime: string) => {
    try {
      const blob = new Blob([content], { type: mime });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      return true;
    } catch {
      return false;
    }
  };

  const handleExportJSON = async () => {
    const res = await exportFileSmart(
      JSON.stringify(extractData(store), null, 2),
      `lifeos-max-backup-${todayISO}.json`,
      'application/json'
    );
    if (res === 'shared') notify('Pilih lokasi simpan / bagikan backup!');
    else if (res === 'downloaded') notify('Backup JSON berhasil diunduh!');
    else notify('Gagal mengekspor JSON.', 'info');
  };

  const handleExportCSV = async () => {
    const csvCell = (val: unknown): string => {
      const s = String(val ?? '');
      const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
      return `"${safe.replace(/"/g, '""')}"`;
    };
    const header = 'Tanggal,Tipe,Kategori,Judul,Nominal\n';
    const rows = store.transactions
      .map((t) => [csvCell(t.date), csvCell(t.type), csvCell(t.category), csvCell(t.title), csvCell(t.amount)].join(','))
      .join('\n');
    const res = await exportFileSmart(
      header + rows,
      `lifeos-keuangan-${todayISO}.csv`,
      'text/csv;charset=utf-8;'
    );
    if (res === 'shared') notify('Pilih lokasi simpan / bagikan CSV!');
    else if (res === 'downloaded') notify('CSV Keuangan berhasil diunduh!');
    else notify('Gagal mengekspor CSV.', 'info');
  };

  const handleImportJSON = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const validation = validateLifeOSBackup(JSON.parse(String(reader.result)) as unknown);
        if (!validation.ok) {
          notify(`Backup ditolak: ${validation.reason}`, 'info');
          return;
        }
        const parsed = validation.data;
        const seed = createSeedData();
        store.importData({
          tasks: parsed.tasks,
          notes: Array.isArray(parsed.notes) ? parsed.notes : store.notes,
          habits: Array.isArray(parsed.habits) ? parsed.habits : seed.habits,
          transactions: parsed.transactions,
          monthlyBudget: typeof parsed.monthlyBudget === 'number' ? parsed.monthlyBudget : seed.monthlyBudget,
          savingGoal: parsed.savingGoal || seed.savingGoal,
          ratings: parsed.ratings || [],
          projects: parsed.projects || [],
          milestones: parsed.milestones || [],
          yearlyNotes: parsed.yearlyNotes || {},
          accent: parsed.accent && ACCENTS[parsed.accent] ? parsed.accent : store.accent,
          appearance: {
            mode: parsed.appearance?.mode === 'light' ? 'light' : store.appearance.mode,
            density: parsed.appearance?.density === 'compact' ? 'compact' : store.appearance.density,
            corners: parsed.appearance?.corners === 'soft' || parsed.appearance?.corners === 'sharp' ? parsed.appearance.corners : store.appearance.corners,
          },
          brand: parsed.brand && typeof parsed.brand.name === 'string'
            ? {
                name: parsed.brand.name,
                suffix: typeof parsed.brand.suffix === 'string' ? parsed.brand.suffix : '',
                logoMode: parsed.brand.logoMode || 'default',
                logoEmoji: parsed.brand.logoEmoji || '🚀',
                logoImage: parsed.brand.logoImage || '',
              }
            : store.brand,
        });
        setModal(null);
        notify('Data backup berhasil dipulihkan! 🎉');
      } catch {
        notify('File JSON rusak atau tidak terbaca.', 'info');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleCopyAnnualReport = () => {
    const msList = store.milestones
      .filter((m) => m.year === selectedYear)
      .map((m) => `- [${m.month}] **${m.title}** (${m.category})`)
      .join('\n');
    const report = `# Laporan Tahunan LifeOS — ${selectedYear}\n\n- Tugas Selesai: ${yearlyStats.tasksDone}\n- Project Tercatat: ${yearlyStats.projCount}\n- Rata-rata Rating: ${yearlyStats.avgRating}/10\n- Pemasukan: ${formatRupiah(yearlyStats.totalIn)}\n- Pengeluaran: ${formatRupiah(yearlyStats.totalOut)}\n- Net Cashflow: ${formatRupiah(yearlyStats.netCash)}\n\n## Milestone ${selectedYear}\n${msList || '- Belum ada milestone'}\n\n## Catatan Utama\n${store.yearlyNotes[selectedYear] || '-'}`;
    const ok = copyTextFallback(report);
    notify(ok ? `Laporan ${selectedYear} disalin ke clipboard!` : 'Gagal menyalin laporan.', ok ? 'ok' : 'info');
  };

  const filteredTasks = store.tasks
    .filter((t) => {
      if (taskFilter === 'active' && t.done) return false;
      if (taskFilter === 'done' && !t.done) return false;
      if (taskCat !== 'Semua' && t.category !== taskCat) return false;
      if (taskQuery.trim()) {
        const q = taskQuery.toLowerCase();
        return t.title.toLowerCase().includes(q) || t.note.toLowerCase().includes(q);
      }
      return true;
    })
    .sort((a, b) => Number(a.done) - Number(b.done));

  const doneCount = store.tasks.filter((t) => t.done).length;
  const donePct = store.tasks.length ? Math.round((doneCount / store.tasks.length) * 100) : 0;

  const avgRatingAll = store.ratings.length
    ? (store.ratings.reduce((a, b) => a + b.score, 0) / store.ratings.length).toFixed(1)
    : '—';

  const ratingChartData = [...store.ratings]
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(-7)
    .map((r) => ({ tgl: formatShortDate(r.date).slice(0, 6), skor: r.score }));

  const filteredTx = store.transactions
    .filter((t) => (finFilter === 'all' ? true : t.type === finFilter))
    .sort((a, b) => b.date.localeCompare(a.date));

  const filteredProjects = store.projects.filter((p) => {
    if (projFilter !== 'all' && p.status !== projFilter) return false;
    if (projQuery.trim()) {
      const q = projQuery.toLowerCase();
      return p.title.toLowerCase().includes(q) || p.note.toLowerCase().includes(q) || p.tags.join(' ').toLowerCase().includes(q);
    }
    return true;
  });

  const editingTask = editingTaskId ? store.tasks.find((t) => t.id === editingTaskId) : undefined;
  const editingProject = editingProjectId ? store.projects.find((p) => p.id === editingProjectId) : undefined;
  const editingNote = editingNoteId ? store.notes.find((n) => n.id === editingNoteId) : undefined;
  const completingTask = completingTaskId ? store.tasks.find((t) => t.id === completingTaskId) : undefined;
  const filteredNotes = [...store.notes]
    .filter((n) => {
      if (noteFilter !== 'all' && n.category !== noteFilter) return false;
      if (noteQuery.trim()) {
        const q = noteQuery.toLowerCase();
        return n.title.toLowerCase().includes(q) || n.content.toLowerCase().includes(q);
      }
      return true;
    })
    .sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.date.localeCompare(a.date));
  const savingGoalPct = store.savingGoal.target > 0 ? Math.min(100, Math.round((store.savingGoal.current / store.savingGoal.target) * 100)) : 0;

  return (
    <div className={`min-h-screen w-full flex justify-center transition-colors duration-300 ${bgShell}`}>
      <input ref={fileInputRef} type="file" accept="application/json" onChange={handleImportJSON} className="hidden" />
      <input ref={logoInputRef} type="file" accept="image/*" onChange={handleUploadLogo} className="hidden" />

      {toast && (
        <div className={`fixed top-16 left-1/2 -translate-x-1/2 z-[70] px-4 py-2 rounded-2xl text-xs font-bold text-white shadow-xl ${toast.kind === 'ok' ? 'bg-emerald-600' : accentTheme.solid}`}>
          {toast.msg}
        </div>
      )}

      <div className={`w-full max-w-3xl min-h-screen flex flex-col relative md:border-x shadow-2xl ${appFrame}`}>
        {/* Top Navbar */}
        <header className={`sticky top-0 z-30 border-b px-4 py-3 backdrop-blur-md ${dark ? 'bg-[#0E0E14]/90 border-white/10' : 'bg-white/90 border-slate-200'}`}>
          <div className="flex items-center justify-between gap-2">
            <button
              onClick={() => setModal('settings')}
              title="Ketuk untuk ubah Logo & Nama Aplikasi"
              className="flex items-center gap-2.5 min-w-0 text-left group"
            >
              <div className={`w-9 h-9 rounded-2xl overflow-hidden bg-gradient-to-br ${accentTheme.grad} flex items-center justify-center text-white shadow-lg shrink-0 group-active:scale-95 transition`}>
                {store.brand.logoMode === 'image' && store.brand.logoImage ? (
                  <img src={store.brand.logoImage} alt="Logo" className="w-full h-full object-cover" />
                ) : store.brand.logoMode === 'emoji' ? (
                  <span className="text-lg leading-none">{store.brand.logoEmoji || '🚀'}</span>
                ) : (
                  <LifeOSLogoMark className="w-5 h-5" />
                )}
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <h1 className="text-base font-extrabold tracking-tight truncate">
                    {store.brand.name || 'LifeOS'}{' '}
                    {store.brand.suffix ? <span className={accentTheme.text}>{store.brand.suffix}</span> : null}
                  </h1>
                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-amber-500/15 text-amber-500 shrink-0">
                    Lv.{gamification.level}
                  </span>
                </div>
                <p className={`text-[11px] truncate ${mutedCls}`}>{dateLabel} · Local-only</p>
              </div>
            </button>
            <div className="flex items-center gap-1.5 shrink-0">
              <button onClick={() => setModal('guide')} title="Arsitektur & Panduan Profesor" className={`w-9 h-9 rounded-xl flex items-center justify-center transition ${dark ? 'bg-white/10 text-indigo-300 hover:bg-white/20' : 'bg-slate-100 text-indigo-600 hover:bg-slate-200'}`}>
                <GraduationCap className="w-4 h-4" />
              </button>
              <button onClick={() => setModal('settings')} title="Tema, Backup & Pengaturan" className={`w-9 h-9 rounded-xl flex items-center justify-center transition ${dark ? 'bg-white/10 text-slate-300 hover:bg-white/20' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>
                <SlidersHorizontal className="w-4 h-4" />
              </button>
              <button onClick={() => store.setAppearance({ mode: dark ? 'light' : 'dark' })} title="Ganti Tema" className={`w-9 h-9 rounded-xl flex items-center justify-center transition ${dark ? 'bg-white/10 text-amber-300 hover:bg-white/20' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}>
                {dark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>
            </div>
          </div>
        </header>

        {storageIssue && (
          <div role="alert" className="mx-4 mt-3 rounded-2xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-3 text-xs text-amber-200">
            <div className="font-bold">Penyimpanan lokal bermasalah</div>
            <p className="mt-1 text-amber-100/80">{storageIssue === 'quota' ? 'Ruang penyimpanan browser penuh. Ekspor backup lalu kosongkan ruang sebelum melanjutkan.' : storageIssue === 'unavailable' ? 'Penyimpanan browser tidak tersedia. Perubahan mungkin tidak tersimpan.' : 'Perubahan terbaru gagal disimpan. Segera ekspor backup dan periksa ruang penyimpanan.'}</p>
          </div>
        )}

        {/* Main Content */}
        <main className="flex-1 px-4 pt-4 pb-28 space-y-4 overflow-x-hidden">
          {/* ================= TAB 1: HARI INI ================= */}
          {activeTab === 'today' && (() => {
            const hr = new Date().getHours();
            const greeting = hr < 11 ? 'Selamat pagi' : hr < 15 ? 'Semangat siang' : hr < 18 ? 'Santai sore' : 'Fokus malam';
            const habitsDoneToday = store.habits.filter((h) => h.lastDoneDate === todayISO).length;
            const habitPct = store.habits.length > 0 ? Math.round((habitsDoneToday / store.habits.length) * 100) : 0;
            const lastMood = store.ratings.length > 0 ? store.ratings[0].mood : '—';
            const lastScore = store.ratings.length > 0 ? store.ratings[0].score : 0;
            const activeSignals = (store.tasks.length > 0 ? 1 : 0) + (store.habits.length > 0 ? 1 : 0) + (store.ratings.length > 0 ? 1 : 0);
            const momentumScore = activeSignals === 0 ? 0 : Math.round(
              ((store.tasks.length > 0 ? donePct : 0) * 0.5) +
              ((store.habits.length > 0 ? habitPct : 0) * 0.3) +
              ((lastScore > 0 ? lastScore * 10 : 0) * 0.2)
            );
            const prioLeft = store.tasks.filter((t) => !t.done && t.priority === 'Tinggi').length;
            const budUsedPct = store.monthlyBudget > 0 ? Math.round((store.transactions.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0) / store.monthlyBudget) * 100) : 0;
            const insightText =
              store.tasks.length === 0 && store.habits.length === 0
                ? 'Mulai pelan dari 1 tugas kecil atau 1 habit hari ini biar momentum cepat jalan.'
                : prioLeft > 0
                ? `Ada ${prioLeft} tugas prioritas Tinggi menunggu — coba selesaikan 1 dulu pakai timer Fokus.`
                : budUsedPct >= 85
                ? `Pengeluaranmu sudah ${budUsedPct}% dari budget bulan ini. Jaga ritme belanja dulu ya.`
                : donePct === 100 && store.tasks.length > 0
                ? 'Semua tugas selesai! Saatnya istirahat santai atau catat rating harianmu.'
                : habitsDoneToday < store.habits.length
                ? `Masih ada ${store.habits.length - habitsDoneToday} habit harian lagi untuk jaga streak kamu tetap menyala.`
                : 'Ritme produktifmu stabil hari ini. Pertahankan fokus pelan tapi konsisten!';
            return (
            <div className="space-y-4 lifeos-enter">
              <div className="flex items-center justify-between px-1">
                <div>
                  <p className={`text-xs font-medium ${mutedCls}`}>{greeting} 👋</p>
                  <p className="text-sm font-extrabold tracking-tight">Ringkasan Fokus Hari Ini</p>
                </div>
                <span className={`text-[11px] font-bold px-2.5 py-1 rounded-full tabular-nums ${
                  dark ? 'bg-white/10 text-cyan-300' : 'bg-sky-50 text-sky-700 border border-sky-200/70'
                }`}>
                  Momentum {momentumScore}/100
                </span>
              </div>
              <section className={`rounded-3xl p-5 text-white bg-gradient-to-br ${accentTheme.grad} shadow-xl`}>
                <div className="flex items-start justify-between">
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-white/20 flex items-center gap-1">
                        <Flame className="w-3 h-3 text-amber-200" /> {gamification.streak} hari streak
                      </span>
                    </div>
                    <h2 className="text-2xl font-extrabold tracking-tight mt-1.5">{donePct}% Selesai</h2>
                    <p className="text-xs text-white/85 mt-0.5">
                      {doneCount}/{store.tasks.length} tugas · {gamification.xp} XP ({gamification.xpInLevel}/200)
                    </p>
                  </div>
                  <button
                    onClick={() => setShowTimer((v) => !v)}
                    className="px-3 py-2 rounded-2xl bg-white/20 hover:bg-white/30 text-xs font-bold flex items-center gap-1.5 transition"
                  >
                    <Timer className="w-4 h-4" /> {timerRunning ? timerText : 'Fokus'}
                  </button>
                </div>
                <div className="mt-4 h-2.5 w-full rounded-full bg-white/25 overflow-hidden">
                  <div className="h-full rounded-full bg-white transition-all duration-300" style={{ width: `${donePct}%` }} />
                </div>
              </section>

              {/* Bento Quick Pulse & Smart Insight */}
              <div className="grid grid-cols-3 gap-2.5">
                <div className={`rounded-2xl p-3 border lifeos-bento-card ${cardCls}`}>
                  <p className={`text-[10px] font-semibold ${mutedCls}`}>Momentum</p>
                  <p className="text-lg font-extrabold tabular-nums tracking-tight mt-0.5">{momentumScore}<span className={`text-[10px] font-bold ${mutedCls}`}>/100</span></p>
                </div>
                <div className={`rounded-2xl p-3 border lifeos-bento-card ${cardCls}`}>
                  <p className={`text-[10px] font-semibold ${mutedCls}`}>Habit Hari Ini</p>
                  <p className="text-lg font-extrabold tabular-nums tracking-tight mt-0.5">{habitsDoneToday}<span className={`text-[10px] font-bold ${mutedCls}`}>/{store.habits.length}</span></p>
                </div>
                <div className={`rounded-2xl p-3 border lifeos-bento-card ${cardCls}`}>
                  <p className={`text-[10px] font-semibold ${mutedCls}`}>Mood Terakhir</p>
                  <p className="text-xs font-extrabold truncate mt-1.5">{lastMood}</p>
                </div>
              </div>
              <div className={`rounded-2xl px-3.5 py-2.5 border text-xs leading-relaxed lifeos-bento-card ${
                dark ? 'bg-indigo-500/10 border-indigo-400/20 text-indigo-100' : 'bg-indigo-50/80 border-indigo-200/80 text-indigo-900'
              }`}>
                <span className="font-bold">Insight hari ini: </span>{insightText}
              </div>

              {/* Collapsible Custom Deep Focus Timer */}
              {showTimer && (
                <section className={`rounded-3xl p-4 border space-y-3.5 ${cardCls}`}>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold flex items-center gap-1.5">
                      <Timer className={`w-4 h-4 ${accentTheme.text}`} /> Deep Focus Timer
                    </span>
                    <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${
                      timerRunning
                        ? 'bg-emerald-500/15 text-emerald-500'
                        : secondsLeft < totalTimerSeconds
                        ? 'bg-amber-500/15 text-amber-500'
                        : dark ? 'bg-white/10 text-slate-300' : 'bg-slate-100 text-slate-600'
                    }`}>
                      {timerRunning ? 'Fokus Berjalan' : secondsLeft < totalTimerSeconds ? 'Dijeda' : 'Kustom'}
                    </span>
                  </div>

                  {/* Countdown Display & Controls */}
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <span className="text-3xl font-extrabold tabular-nums tracking-tight block leading-none">{timerText}</span>
                      <span className={`text-[10px] font-medium block mt-1 ${mutedCls}`}>
                        Target {Math.floor(totalTimerSeconds / 60)}m {totalTimerSeconds % 60 > 0 ? `${totalTimerSeconds % 60}d` : ''} · {Math.round(timerProgressPct)}% selesai
                      </span>
                    </div>
                    <div className="flex gap-2">
                      <button onClick={toggleFocusTimer} className={`px-4 py-2.5 rounded-2xl text-xs font-bold text-white flex items-center gap-1.5 shadow-lg bg-gradient-to-r ${accentTheme.grad}`}>
                        {timerRunning ? <><Pause className="w-3.5 h-3.5" /> Jeda</> : <><Play className="w-3.5 h-3.5" /> Mulai</>}
                      </button>
                      <button onClick={resetFocusTimer} title="Reset" className={`p-2.5 rounded-2xl border ${cardCls}`}>
                        <RotateCcw className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Live Gradient Progress Bar */}
                  <div className={`h-2 w-full rounded-full overflow-hidden ${dark ? 'bg-white/10' : 'bg-slate-200'}`}>
                    <div
                      className={`h-full rounded-full bg-gradient-to-r ${accentTheme.grad} transition-all duration-500`}
                      style={{ width: `${timerProgressPct}%` }}
                    />
                  </div>

                  {/* Custom Duration Controls (Bebas diatur user) */}
                  {!timerRunning && (
                    <div className={`rounded-2xl p-3 border space-y-2.5 ${dark ? 'bg-white/[0.03] border-white/10' : 'bg-slate-50 border-slate-200'}`}>
                      <div className="flex items-center justify-between">
                        <span className={`text-[10px] font-bold uppercase tracking-wide ${mutedCls}`}>Atur Durasi Sendiri</span>
                        <div className="flex gap-1">
                          <button
                            type="button"
                            onClick={() => applyCustomTimer(Math.max(1, focusMinsInput - 5), focusSecsInput)}
                            className={`px-2 py-0.5 rounded-lg text-[10px] font-bold ${dark ? 'bg-white/10 text-slate-200' : 'bg-white border border-slate-200 text-slate-700'}`}
                          >
                            -5m
                          </button>
                          <button
                            type="button"
                            onClick={() => applyCustomTimer(Math.max(1, focusMinsInput - 1), focusSecsInput)}
                            className={`px-2 py-0.5 rounded-lg text-[10px] font-bold ${dark ? 'bg-white/10 text-slate-200' : 'bg-white border border-slate-200 text-slate-700'}`}
                          >
                            -1m
                          </button>
                          <button
                            type="button"
                            onClick={() => applyCustomTimer(Math.min(180, focusMinsInput + 1), focusSecsInput)}
                            className={`px-2 py-0.5 rounded-lg text-[10px] font-bold ${dark ? 'bg-white/10 text-slate-200' : 'bg-white border border-slate-200 text-slate-700'}`}
                          >
                            +1m
                          </button>
                          <button
                            type="button"
                            onClick={() => applyCustomTimer(Math.min(180, focusMinsInput + 5), focusSecsInput)}
                            className={`px-2 py-0.5 rounded-lg text-[10px] font-bold ${dark ? 'bg-white/10 text-slate-200' : 'bg-white border border-slate-200 text-slate-700'}`}
                          >
                            +5m
                          </button>
                        </div>
                      </div>
                      <div className="grid grid-cols-5 gap-2 items-end">
                        <div className="col-span-2">
                          <label className={`text-[10px] font-semibold block mb-1 ${mutedCls}`}>Menit</label>
                          <input
                            type="number"
                            min={0}
                            max={180}
                            value={focusMinsInput}
                            onChange={(e) => setFocusMinsInput(Math.max(0, Math.min(180, Number(e.target.value) || 0)))}
                            className={`w-full px-3 py-1.5 rounded-xl text-xs font-bold tabular-nums border ${inputCls}`}
                          />
                        </div>
                        <div className="col-span-2">
                          <label className={`text-[10px] font-semibold block mb-1 ${mutedCls}`}>Detik</label>
                          <input
                            type="number"
                            min={0}
                            max={59}
                            value={focusSecsInput}
                            onChange={(e) => setFocusSecsInput(Math.max(0, Math.min(59, Number(e.target.value) || 0)))}
                            className={`w-full px-3 py-1.5 rounded-xl text-xs font-bold tabular-nums border ${inputCls}`}
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() => applyCustomTimer(focusMinsInput, focusSecsInput, true)}
                          className={`col-span-1 py-1.5 rounded-xl text-[10px] font-extrabold text-white ${accentTheme.solid}`}
                        >
                          Set
                        </button>
                      </div>
                    </div>
                  )}
                </section>
              )}

              {/* Quick Bento Metrics */}
              <section className="grid grid-cols-3 gap-2.5">
                <button onClick={() => setActiveTab('finance')} className={`rounded-2xl p-3 border text-left transition ${cardCls}`}>
                  <span className={`text-[10px] font-semibold block ${mutedCls}`}>Saldo</span>
                  <span className="text-xs font-extrabold text-emerald-500 block truncate mt-0.5">
                    {formatRupiah(financeStats.balance).replace('Rp', '').trim()}
                  </span>
                  <span className={`text-[9px] ${mutedCls}`}>IDR</span>
                </button>
                <button onClick={() => setActiveTab('rating')} className={`rounded-2xl p-3 border text-left transition ${cardCls}`}>
                  <span className={`text-[10px] font-semibold block ${mutedCls}`}>Avg Rating</span>
                  <span className="text-sm font-extrabold text-amber-500 block mt-0.5">{avgRatingAll}<span className={`text-[10px] ${mutedCls}`}>/10</span></span>
                </button>
                <button onClick={() => setActiveTab('projects')} className={`rounded-2xl p-3 border text-left transition ${cardCls}`}>
                  <span className={`text-[10px] font-semibold block ${mutedCls}`}>Project Aktif</span>
                  <span className={`text-sm font-extrabold block mt-0.5 ${accentTheme.text}`}>
                    {store.projects.filter((p) => p.status !== 'Selesai').length}
                  </span>
                </button>
              </section>

              {/* Daily Habit Strip */}
              <section className="space-y-2">
                <div className="flex items-center justify-between px-1">
                  <h3 className={`text-xs font-bold ${mutedCls}`}>Habit Harian</h3>
                  <button onClick={() => setModal('habit')} className={`text-[11px] font-bold ${accentTheme.text}`}>+ Habit</button>
                </div>
                <div className="flex gap-2 overflow-x-auto pb-1">
                  {store.habits.map((h) => {
                    const done = h.lastDoneDate === todayISO;
                    return (
                      <div key={h.id} className={`shrink-0 rounded-2xl p-2.5 border flex items-center gap-2 ${done ? 'border-emerald-500/50 bg-emerald-500/10' : cardCls}`}>
                        <button onClick={() => { store.toggleHabit(h.id); if (!done) notify(`${h.title} selesai! +15 XP`); }} className="flex items-center gap-2 text-left">
                          <span className="text-base">{h.icon}</span>
                          <div>
                            <p className={`text-[11px] font-bold leading-tight ${done ? 'text-emerald-500' : ''}`}>{h.title}</p>
                            <p className={`text-[9px] ${mutedCls}`}>{h.streak} hari</p>
                          </div>
                        </button>
                        <button onClick={() => store.deleteHabit(h.id)} className={`p-0.5 ${mutedCls} hover:text-rose-500`} title="Hapus habit">
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* Search & Filter */}
              <section className="space-y-2.5">
                <div className="relative">
                  <Search className={`w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 ${mutedCls}`} />
                  <input value={taskQuery} onChange={(e) => setTaskQuery(e.target.value)} placeholder="Cari to-do list kamu..." className={`w-full pl-10 pr-4 py-2.5 rounded-2xl text-xs border focus:outline-none focus:ring-2 focus:ring-indigo-500/50 ${inputCls}`} />
                </div>
                <div className="flex items-center gap-1.5">
                  {([['all', 'Semua'], ['active', 'Belum'], ['done', 'Selesai']] as const).map(([val, lbl]) => (
                    <button key={val} onClick={() => setTaskFilter(val)} className={`px-3 py-1.5 rounded-full text-xs font-semibold transition ${taskFilter === val ? `${accentTheme.solid} text-white` : `border ${cardCls}`}`}>
                      {lbl}
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                  {['Semua', 'Belajar', 'Project', 'Pribadi', 'Kesehatan', 'Kerja'].map((cat) => (
                    <button key={cat} onClick={() => setTaskCat(cat)} className={`shrink-0 px-2.5 py-1 rounded-xl text-[11px] font-semibold transition ${taskCat === cat ? (dark ? 'bg-white text-slate-900' : 'bg-slate-900 text-white') : (dark ? 'bg-white/5 text-slate-400' : 'bg-slate-200/70 text-slate-600')}`}>
                      {cat}
                    </button>
                  ))}
                </div>
              </section>

              {/* Task List */}
              <section className="space-y-2.5">
                {filteredTasks.length === 0 ? (
                  <div className={`rounded-2xl p-8 text-center border border-dashed ${cardCls} ${mutedCls} text-xs`}>
                    Belum ada tugas di filter ini. Tekan <strong>+</strong> untuk menambah.
                  </div>
                ) : (
                  filteredTasks.map((t) => (
                    <div key={t.id} className={`rounded-2xl p-3.5 border flex items-start gap-3 ${cardCls}`}>
                      <button onClick={() => { if (!t.done) { setCompletingTaskId(t.id); setModal('completeTask'); } else { store.toggleTask(t.id); } }} className={`mt-0.5 w-6 h-6 rounded-xl border-2 flex items-center justify-center shrink-0 transition ${t.done ? 'bg-emerald-500 border-emerald-500 text-white' : 'border-slate-400/50 hover:border-indigo-500'}`}>
                        {t.done && <Check className="w-3.5 h-3.5" />}
                      </button>
                      <div className="flex-1 min-w-0">
                        <p className={`text-sm font-semibold leading-snug ${t.done ? 'line-through opacity-50' : ''}`}>{t.title}</p>
                        {t.note && <p className={`text-xs mt-0.5 ${mutedCls}`}>{t.note}</p>}
                        {t.done && t.completionNote && (
                          <p className="text-[11px] mt-1 px-2 py-1 rounded-xl bg-emerald-500/10 text-emerald-500">
                            ✓ Catatan selesai: {t.completionNote}
                          </p>
                        )}
                        <div className="flex flex-wrap items-center gap-1.5 mt-2">
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${accentTheme.soft} ${accentTheme.text}`}>{t.category}</span>
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${t.priority === 'Tinggi' ? 'bg-rose-500/15 text-rose-500' : t.priority === 'Sedang' ? 'bg-amber-500/15 text-amber-500' : 'bg-emerald-500/15 text-emerald-500'}`}>
                            {t.priority}
                          </span>
                          {t.time && (
                            <span className={`text-[10px] flex items-center gap-0.5 ${mutedCls}`}>
                              <Clock className="w-3 h-3" /> {t.time}
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="flex flex-col gap-1 shrink-0">
                        <button onClick={() => { setEditingTaskId(t.id); setModal('task'); }} className={`p-1.5 rounded-lg ${mutedCls} hover:text-indigo-500`}>
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button onClick={() => { store.deleteTask(t.id); notify('Tugas dihapus', 'info'); }} className={`p-1.5 rounded-lg ${mutedCls} hover:text-rose-500`}>
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </section>
            </div>
            );
          })()}

          {/* ================= TAB 2: KEUANGAN ================= */}
          {activeTab === 'finance' && (
            <>
              <section className="rounded-3xl p-5 text-white bg-gradient-to-br from-slate-900 via-indigo-950 to-indigo-900 shadow-xl">
                <div className="flex items-center justify-between">
                  <p className="text-xs text-indigo-200 font-medium">Total Saldo Bersih</p>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white/15">Saving {financeStats.savingRate}%</span>
                </div>
                <h2 className="text-2xl font-extrabold tracking-tight mt-1">{formatRupiah(financeStats.balance)}</h2>
                <div className="grid grid-cols-2 gap-2.5 mt-4">
                  <div className="rounded-2xl p-3 bg-white/10">
                    <p className="text-[10px] text-emerald-300 font-semibold flex items-center gap-1"><TrendingUp className="w-3 h-3" /> Pemasukan</p>
                    <p className="text-xs font-extrabold mt-1 truncate">{formatRupiah(financeStats.income)}</p>
                  </div>
                  <div className="rounded-2xl p-3 bg-white/10">
                    <p className="text-[10px] text-rose-300 font-semibold flex items-center gap-1"><TrendingDown className="w-3 h-3" /> Pengeluaran</p>
                    <p className="text-xs font-extrabold mt-1 truncate">{formatRupiah(financeStats.expense)}</p>
                  </div>
                </div>
              </section>

              {/* Budget Bulanan & Saving Goal */}
              <section className="grid grid-cols-1 gap-2.5">
                <div className={`rounded-3xl p-4 border space-y-2 ${cardCls}`}>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold flex items-center gap-1.5">
                      {financeStats.budgetPct >= 80 && <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />}
                      Budget Bulan Ini ({financeStats.budgetPct}%)
                    </span>
                    <button onClick={() => setModal('budget')} className={`text-[11px] font-bold ${accentTheme.text}`}>Atur</button>
                  </div>
                  <div className={`h-2 w-full rounded-full overflow-hidden ${dark ? 'bg-white/10' : 'bg-slate-200'}`}>
                    <div
                      className={`h-full rounded-full transition-all ${financeStats.budgetPct >= 100 ? 'bg-rose-500' : financeStats.budgetPct >= 80 ? 'bg-amber-500' : 'bg-emerald-500'}`}
                      style={{ width: `${Math.min(100, financeStats.budgetPct)}%` }}
                    />
                  </div>
                  <p className={`text-[11px] ${mutedCls}`}>
                    Terpakai {formatRupiah(financeStats.monthExpense)} dari {formatRupiah(store.monthlyBudget)}
                  </p>
                </div>

                {(() => {
                  const step = Math.max(1000, Number(store.savingGoal.quickStep) || 25000);
                  return (
                    <div className={`rounded-3xl p-4 border space-y-2.5 ${cardCls}`}>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold flex items-center gap-1.5 min-w-0 truncate">
                          <Target className="w-3.5 h-3.5 text-emerald-500 shrink-0" /> {store.savingGoal.title}
                        </span>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            onClick={() => setModal('budget')}
                            className={`text-[10px] font-bold px-2 py-1 rounded-xl ${dark ? 'bg-white/10 text-slate-300' : 'bg-slate-100 text-slate-600'}`}
                          >
                            Ubah
                          </button>
                          <button
                            onClick={() => {
                              store.topUpSavingGoal(step);
                              notify(`Tabungan +${formatRupiah(step)}!`);
                            }}
                            className="text-[10px] font-extrabold px-2.5 py-1 rounded-xl bg-emerald-500/15 text-emerald-500 hover:bg-emerald-500/25 transition"
                          >
                            +{formatCompactStep(step)}
                          </button>
                        </div>
                      </div>
                      <div className={`h-2.5 w-full rounded-full overflow-hidden ${dark ? 'bg-white/10' : 'bg-slate-200'}`}>
                        <div
                          className={`h-full rounded-full bg-gradient-to-r ${accentTheme.grad} transition-all duration-500`}
                          style={{ width: `${savingGoalPct}%` }}
                        />
                      </div>
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className={mutedCls}>
                          {formatRupiah(store.savingGoal.current)} / {formatRupiah(store.savingGoal.target)} ({savingGoalPct}%)
                        </span>
                        <span className={`text-[10px] font-semibold ${mutedCls}`}>
                          Step {formatCompactStep(step)}
                        </span>
                      </div>
                    </div>
                  );
                })()}
              </section>

              <section className={`rounded-3xl p-4 border space-y-3 ${cardCls}`}>
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-xs font-extrabold">Distribusi Pengeluaran</h3>
                    <p className={`text-[10px] ${mutedCls}`}>Ketuk bagian grafik untuk detail nominal</p>
                  </div>
                  <button onClick={handleExportCSV} className={`text-[10px] font-bold px-2.5 py-1 rounded-xl ${accentTheme.soft} ${accentTheme.text}`}>
                    Export CSV
                  </button>
                </div>
                <div className="h-56 w-full relative">
                  {financeStats.pieData.length === 0 ? (
                    <div className={`h-full rounded-2xl border border-dashed flex flex-col items-center justify-center gap-1 text-xs ${dark ? 'border-white/10 text-slate-400' : 'border-slate-200 text-slate-500'}`}>
                      <Wallet className="w-5 h-5 opacity-50" />
                      <span>Belum ada pengeluaran bulan ini.</span>
                    </div>
                  ) : (
                    <>
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={financeStats.pieData}
                            dataKey="value"
                            nameKey="name"
                            cx="50%"
                            cy="50%"
                            innerRadius={56}
                            outerRadius={82}
                            paddingAngle={4}
                            cornerRadius={6}
                            stroke="none"
                          >
                            {financeStats.pieData.map((_, i) => (
                              <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                            ))}
                          </Pie>
                          <Tooltip
                            content={
                              <ModernChartTooltip
                                dark={dark}
                                valueFormatter={(v) => formatRupiah(v)}
                                extraMeta={(item) => {
                                  const total = financeStats.pieData.reduce((acc, d) => acc + d.value, 0);
                                  const pct = total > 0 ? Math.round((Number(item.value || 0) / total) * 100) : 0;
                                  return `${pct}% dari total pengeluaran`;
                                }}
                              />
                            }
                          />
                        </PieChart>
                      </ResponsiveContainer>
                      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                        <span className={`text-[9px] font-bold uppercase tracking-wider ${mutedCls}`}>Total Keluar</span>
                        <span className="text-xs font-extrabold tabular-nums mt-0.5">
                          {formatCompactStep(financeStats.pieData.reduce((acc, d) => acc + d.value, 0))}
                        </span>
                      </div>
                    </>
                  )}
                </div>
                {financeStats.pieData.length > 0 && (
                  <div className="grid grid-cols-2 gap-1.5">
                    {financeStats.pieData.map((d, i) => {
                      const total = financeStats.pieData.reduce((acc, item) => acc + item.value, 0);
                      const pct = total > 0 ? Math.round((d.value / total) * 100) : 0;
                      const color = PIE_COLORS[i % PIE_COLORS.length];
                      return (
                        <div key={d.name} className={`flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl text-[10px] ${dark ? 'bg-white/[0.04]' : 'bg-slate-50'}`}>
                          <span className="font-semibold flex items-center gap-1.5 min-w-0 truncate">
                            <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: color, boxShadow: `0 0 6px ${color}88` }} />
                            <span className="truncate">{d.name}</span>
                          </span>
                          <span className={`font-extrabold tabular-nums shrink-0 ${mutedCls}`}>{pct}%</span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>

              <div className="flex gap-2">
                {([['all', 'Semua'], ['income', 'Pemasukan'], ['expense', 'Pengeluaran']] as const).map(([val, lbl]) => (
                  <button key={val} onClick={() => setFinFilter(val)} className={`flex-1 py-2 rounded-2xl text-xs font-semibold transition ${finFilter === val ? `${accentTheme.solid} text-white` : `border ${cardCls}`}`}>
                    {lbl}
                  </button>
                ))}
              </div>

              <section className="space-y-2.5">
                {filteredTx.map((t) => (
                  <div key={t.id} className={`rounded-2xl p-3.5 border flex items-center gap-3 ${cardCls}`}>
                    <div className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 ${t.type === 'income' ? 'bg-emerald-500/15 text-emerald-500' : 'bg-rose-500/15 text-rose-500'}`}>
                      {t.type === 'income' ? <TrendingUp className="w-5 h-5" /> : <TrendingDown className="w-5 h-5" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold truncate">{t.title}</p>
                      <p className={`text-[11px] ${mutedCls}`}>{t.category} · {formatShortDate(t.date)}</p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className={`text-xs font-extrabold ${t.type === 'income' ? 'text-emerald-500' : 'text-rose-500'}`}>
                        {t.type === 'income' ? '+' : '-'}{formatRupiah(t.amount)}
                      </p>
                      <button onClick={() => { store.deleteTransaction(t.id); notify('Transaksi dihapus', 'info'); }} className={`text-[10px] ${mutedCls} hover:text-rose-500`}>
                        Hapus
                      </button>
                    </div>
                  </div>
                ))}
              </section>
            </>
          )}

          {/* ================= TAB CATATAN (IDE & CERITA) ================= */}
          {activeTab === 'notes' && (
            <>
              <div className="relative">
                <Search className={`w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 ${mutedCls}`} />
                <input value={noteQuery} onChange={(e) => setNoteQuery(e.target.value)} placeholder="Cari ide, cerita, atau catatan..." className={`w-full pl-10 pr-4 py-2.5 rounded-2xl text-xs border ${inputCls}`} />
              </div>

              <div className="flex gap-1.5 overflow-x-auto pb-1">
                {(['all', 'Ide', 'Cerita', 'Jurnal', 'Lainnya'] as const).map((cat) => (
                  <button key={cat} onClick={() => setNoteFilter(cat)} className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-semibold ${noteFilter === cat ? `${accentTheme.solid} text-white` : `border ${cardCls}`}`}>
                    {cat === 'all' ? 'Semua' : cat}
                  </button>
                ))}
              </div>

              <section className="space-y-3">
                {filteredNotes.length === 0 ? (
                  <div className={`rounded-2xl p-8 text-center border border-dashed ${cardCls} ${mutedCls} text-xs`}>
                    Belum ada catatan di kategori ini. Tekan tombol <strong>+</strong> untuk menulis ide atau cerita baru.
                  </div>
                ) : (
                  filteredNotes.map((n) => (
                    <article key={n.id} className={`rounded-3xl p-4 border space-y-2 ${n.pinned ? 'border-amber-500/50' : ''} ${cardCls}`}>
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${accentTheme.soft} ${accentTheme.text}`}>{n.category}</span>
                            <span className={`text-[10px] ${mutedCls}`}>{formatShortDate(n.date)}</span>
                            {n.pinned && <span className="text-[10px] font-bold text-amber-500">📌 Disematkan</span>}
                          </div>
                          <h3 className="text-sm font-extrabold mt-1">{n.title}</h3>
                        </div>
                        <div className="flex gap-1 shrink-0">
                          <button onClick={() => store.togglePinNote(n.id)} title="Sematkan" className={`p-1.5 ${n.pinned ? 'text-amber-500' : mutedCls}`}><Pin className="w-3.5 h-3.5" /></button>
                          <button onClick={() => { setEditingNoteId(n.id); setModal('note'); }} title="Edit" className={`p-1.5 ${mutedCls} hover:text-indigo-500`}><Pencil className="w-3.5 h-3.5" /></button>
                          <button onClick={() => { store.deleteNote(n.id); notify('Catatan dihapus', 'info'); }} title="Hapus" className={`p-1.5 ${mutedCls} hover:text-rose-500`}><Trash2 className="w-3.5 h-3.5" /></button>
                        </div>
                      </div>
                      <p className={`text-xs leading-relaxed whitespace-pre-wrap ${mutedCls}`}>{n.content}</p>
                    </article>
                  ))
                )}
              </section>
            </>
          )}

          {/* ================= TAB 3: RATING HARIAN ================= */}
          {activeTab === 'rating' && (
            <>
              <section className={`rounded-3xl p-5 border space-y-3.5 ${cardCls}`}>
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-sm font-extrabold">Rating Aktivitas Harian</h2>
                    <p className={`text-[11px] ${mutedCls}`}>Rata-rata: <strong className="text-amber-500">{avgRatingAll}/10</strong></p>
                  </div>
                  <div className={`w-11 h-11 rounded-2xl bg-gradient-to-br ${accentTheme.grad} text-white flex items-center justify-center font-extrabold text-lg`}>
                    {ratingScore}
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className={`font-bold ${accentTheme.text}`}>{getScoreLabel(ratingScore)}</span>
                    <span className={mutedCls}>1–10</span>
                  </div>
                  <input type="range" min={1} max={10} value={ratingScore} onChange={(e) => setRatingScore(Number(e.target.value))} className="w-full accent-indigo-600" />
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {['Produktif', 'Bahagia', 'Fokus', 'Biasa', 'Lelah', 'Stres'].map((m) => (
                    <button key={m} type="button" onClick={() => setRatingMood(m)} className={`px-3 py-1.5 rounded-xl text-[11px] font-semibold transition ${ratingMood === m ? `${accentTheme.solid} text-white` : (dark ? 'bg-white/5 text-slate-300' : 'bg-slate-100 text-slate-600')}`}>
                      {m}
                    </button>
                  ))}
                </div>

                <div className="space-y-2">
                  <div className="flex gap-1.5">
                    <input
                      value={customTagInput}
                      onChange={(e) => setCustomTagInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          addCustomRatingTag();
                        }
                      }}
                      placeholder="Buat #tag sendiri (tanpa template)..."
                      className={`flex-1 min-w-0 px-3 py-1.5 rounded-xl text-[11px] border ${inputCls}`}
                    />
                    <button
                      type="button"
                      onClick={addCustomRatingTag}
                      className={`px-3 py-1.5 rounded-xl text-[11px] font-bold text-white shrink-0 ${accentTheme.solid}`}
                    >
                      + Tambah
                    </button>
                  </div>
                  {(() => {
                    const mergedTags = Array.from(new Set([...savedRatingTags, ...ratingTags]));
                    if (mergedTags.length === 0) {
                      return (
                        <p className={`text-[10px] ${mutedCls}`}>
                          Belum ada tag. Tambahkan tag buatanmu sendiri di atas.
                        </p>
                      );
                    }
                    return (
                      <div className="flex flex-wrap gap-1.5">
                        {mergedTags.map((tag) => {
                          const active = ratingTags.includes(tag);
                          return (
                            <div
                              key={tag}
                              className={`inline-flex items-center rounded-lg border text-[10px] font-semibold transition ${
                                active
                                  ? 'border-emerald-500 bg-emerald-500/15 text-emerald-500'
                                  : dark
                                  ? 'border-white/10 text-slate-300'
                                  : 'border-slate-200 text-slate-600'
                              }`}
                            >
                              <button
                                type="button"
                                onClick={() =>
                                  setRatingTags((prev) =>
                                    active ? prev.filter((x) => x !== tag) : [...prev, tag]
                                  )
                                }
                                className="pl-2.5 pr-1 py-1"
                              >
                                #{tag}
                              </button>
                              <button
                                type="button"
                                onClick={() => removeSavedRatingTag(tag)}
                                aria-label={`Hapus tag ${tag}`}
                                className="pr-2 pl-0.5 py-1 opacity-60 hover:opacity-100"
                              >
                                ×
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    );
                  })()}
                </div>

                <input type="date" value={ratingDate} onChange={(e) => setRatingDate(e.target.value)} className={`w-full px-3 py-2 rounded-xl text-xs border ${inputCls}`} />
                <textarea rows={2} value={ratingNote} onChange={(e) => setRatingNote(e.target.value)} placeholder="Apa hal terbaik atau refleksi hari ini?" className={`w-full px-3 py-2 rounded-xl text-xs border ${inputCls}`} />
                <button
                  onClick={() => {
                    store.upsertRating({ date: ratingDate, score: ratingScore, mood: ratingMood, tags: ratingTags, note: ratingNote.trim() });
                    notify('Rating hari ini tersimpan! +20 XP 🌟');
                  }}
                  className={`w-full py-2.5 rounded-2xl bg-gradient-to-r ${accentTheme.grad} text-white text-xs font-bold shadow-lg`}
                >
                  Simpan Rating Hari Ini
                </button>
              </section>

              <section className={`rounded-3xl p-4 border space-y-3 ${cardCls}`}>
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h3 className="text-xs font-extrabold">Tren Skor Harian</h3>
                    <p className={`text-[10px] ${mutedCls}`}>Visual performa & konsistensi harian</p>
                  </div>
                  <div className="flex gap-1.5">
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${dark ? 'bg-violet-500/15 text-violet-300' : 'bg-violet-100 text-violet-700'}`}>
                      Avg {avgRatingAll}
                    </span>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${dark ? 'bg-white/10 text-slate-300' : 'bg-slate-100 text-slate-600'}`}>
                      {store.ratings.length} log
                    </span>
                  </div>
                </div>
                <div className="h-52 w-full">
                  {ratingChartData.length === 0 ? (
                    <div className={`h-full rounded-2xl border border-dashed flex items-center justify-center text-xs ${dark ? 'border-white/10 text-slate-400' : 'border-slate-200 text-slate-500'}`}>
                      Belum ada skor tersimpan.
                    </div>
                  ) : (
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={ratingChartData} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
                        <defs>
                          <linearGradient id="ratingAreaGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#8B5CF6" stopOpacity={0.55} />
                            <stop offset="60%" stopColor="#38BDF8" stopOpacity={0.18} />
                            <stop offset="100%" stopColor="#38BDF8" stopOpacity={0} />
                          </linearGradient>
                          <linearGradient id="ratingLineGrad" x1="0" y1="0" x2="1" y2="0">
                            <stop offset="0%" stopColor="#38BDF8" />
                            <stop offset="100%" stopColor="#A855F7" />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="4 4" vertical={false} stroke={dark ? 'rgba(255,255,255,0.07)' : 'rgba(15,23,42,0.07)'} />
                        <XAxis
                          dataKey="tgl"
                          axisLine={false}
                          tickLine={false}
                          tick={{ fontSize: 10, fill: dark ? '#94A3B8' : '#64748B' }}
                        />
                        <YAxis
                          domain={[0, 10]}
                          ticks={[0, 2, 4, 6, 8, 10]}
                          axisLine={false}
                          tickLine={false}
                          tick={{ fontSize: 10, fill: dark ? '#94A3B8' : '#64748B' }}
                          width={34}
                        />
                        <Tooltip
                          cursor={{ stroke: dark ? 'rgba(148,163,184,0.35)' : 'rgba(100,116,139,0.35)', strokeWidth: 1, strokeDasharray: '4 4' }}
                          content={
                            <ModernChartTooltip
                              dark={dark}
                              labelPrefix="Tanggal "
                              valueFormatter={(v) => `${v}/10`}
                              extraMeta={(item) => getScoreLabel(Number(item.value || 0))}
                            />
                          }
                        />
                        <Area
                          type="monotone"
                          dataKey="skor"
                          name="Skor"
                          stroke="url(#ratingLineGrad)"
                          strokeWidth={3}
                          fill="url(#ratingAreaGrad)"
                          dot={{ r: 4, fill: '#0F172A', stroke: '#38BDF8', strokeWidth: 2 }}
                          activeDot={{ r: 7, fill: '#A855F7', stroke: '#FFFFFF', strokeWidth: 2 }}
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  )}
                </div>
              </section>

              <section className="space-y-2.5">
                {[...store.ratings].sort((a, b) => b.date.localeCompare(a.date)).map((r) => (
                  <div key={r.id} className={`rounded-2xl p-3.5 border flex items-start gap-3 ${cardCls}`}>
                    <div className={`w-11 h-11 rounded-2xl flex flex-col items-center justify-center shrink-0 font-extrabold ${r.score >= 8 ? 'bg-emerald-500/15 text-emerald-500' : r.score >= 5 ? 'bg-amber-500/15 text-amber-500' : 'bg-rose-500/15 text-rose-500'}`}>
                      <span className="text-base leading-none">{r.score}</span>
                      <span className="text-[8px]">/10</span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex justify-between gap-2">
                        <p className="text-xs font-bold">{formatShortDate(r.date)} · <span className={accentTheme.text}>{r.mood}</span></p>
                        <button onClick={() => { store.deleteRating(r.id); notify('Rating dihapus', 'info'); }} className={`text-[10px] ${mutedCls} hover:text-rose-500`}>Hapus</button>
                      </div>
                      {r.note && <p className="text-xs mt-1 opacity-85">{r.note}</p>}
                    </div>
                  </div>
                ))}
              </section>
            </>
          )}

          {/* ================= TAB 4: PROJECT VAULT ================= */}
          {activeTab === 'projects' && (
            <>
              <section className="grid grid-cols-3 gap-2.5">
                <div className={`rounded-2xl p-3 border text-center ${cardCls}`}>
                  <p className={`text-lg font-extrabold ${accentTheme.text}`}>{store.projects.length}</p>
                  <p className={`text-[10px] font-semibold ${mutedCls}`}>Total Record</p>
                </div>
                <div className={`rounded-2xl p-3 border text-center ${cardCls}`}>
                  <p className="text-lg font-extrabold text-amber-500">{store.projects.filter((p) => p.status === 'Progress').length}</p>
                  <p className={`text-[10px] font-semibold ${mutedCls}`}>Berjalan</p>
                </div>
                <div className={`rounded-2xl p-3 border text-center ${cardCls}`}>
                  <p className="text-lg font-extrabold text-emerald-500">{store.projects.filter((p) => p.status === 'Selesai').length}</p>
                  <p className={`text-[10px] font-semibold ${mutedCls}`}>Selesai</p>
                </div>
              </section>

              <div className="relative">
                <Search className={`w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 ${mutedCls}`} />
                <input value={projQuery} onChange={(e) => setProjQuery(e.target.value)} placeholder="Cari project atau stack..." className={`w-full pl-10 pr-4 py-2.5 rounded-2xl text-xs border ${inputCls}`} />
              </div>

              <div className="flex gap-1.5 overflow-x-auto pb-1">
                {(['all', 'Ide', 'Progress', 'Review', 'Selesai'] as const).map((s) => (
                  <button key={s} onClick={() => setProjFilter(s)} className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-semibold ${projFilter === s ? `${accentTheme.solid} text-white` : `border ${cardCls}`}`}>
                    {s === 'all' ? 'Semua' : s}
                  </button>
                ))}
              </div>

              <section className="space-y-3">
                {filteredProjects.map((p) => (
                  <article key={p.id} className={`rounded-3xl p-4 border space-y-2.5 ${cardCls}`}>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${p.status === 'Selesai' ? 'bg-emerald-500/15 text-emerald-500' : p.status === 'Progress' ? `${accentTheme.soft} ${accentTheme.text}` : p.status === 'Review' ? 'bg-amber-500/15 text-amber-500' : 'bg-sky-500/15 text-sky-500'}`}>
                            {p.status}
                          </span>
                          <span className={`text-[10px] ${mutedCls}`}>{p.type} · {p.year}</span>
                        </div>
                        <h3 className="text-sm font-extrabold mt-1.5">{p.title}</h3>
                      </div>
                      <div className="flex gap-1 shrink-0">
                        <button onClick={() => { setEditingProjectId(p.id); setModal('project'); }} className={`p-1.5 ${mutedCls} hover:text-indigo-500`}><Pencil className="w-3.5 h-3.5" /></button>
                        <button onClick={() => { store.deleteProject(p.id); notify('Project dihapus', 'info'); }} className={`p-1.5 ${mutedCls} hover:text-rose-500`}><Trash2 className="w-3.5 h-3.5" /></button>
                      </div>
                    </div>
                    {p.note && <p className={`text-xs leading-relaxed ${mutedCls}`}>{p.note}</p>}
                    <div>
                      <div className="flex justify-between text-[11px] mb-1">
                        <span className={mutedCls}>Progress</span>
                        <span className={`font-extrabold ${accentTheme.text}`}>{p.progress}%</span>
                      </div>
                      <div className={`h-2 w-full rounded-full overflow-hidden ${dark ? 'bg-white/10' : 'bg-slate-200'}`}>
                        <div className={`h-full rounded-full transition-all ${p.progress >= 100 ? 'bg-emerald-500' : `bg-gradient-to-r ${accentTheme.grad}`}`} style={{ width: `${p.progress}%` }} />
                      </div>
                    </div>
                    <div className="flex items-center justify-between gap-2 pt-1">
                      <div className="flex flex-wrap gap-1">
                        {p.tags.map((tg) => (
                          <span key={tg} className={`text-[10px] font-semibold px-2 py-0.5 rounded-lg ${dark ? 'bg-white/10 text-slate-300' : 'bg-slate-100 text-slate-600'}`}>{tg}</span>
                        ))}
                      </div>
                      {p.progress < 100 ? (
                        <button onClick={() => { store.bumpProject(p.id); if (p.progress + 10 >= 100) notify('Project selesai! +100 XP 🏆'); }} className={`shrink-0 text-[10px] font-bold px-2.5 py-1 rounded-xl ${accentTheme.soft} ${accentTheme.text}`}>
                          +10%
                        </button>
                      ) : (
                        <span className="text-[10px] font-bold text-emerald-500 flex items-center gap-1"><BadgeCheck className="w-3.5 h-3.5" />Arsip</span>
                      )}
                    </div>
                  </article>
                ))}
              </section>
            </>
          )}

          {/* ================= TAB 5: TAHUNAN ================= */}
          {activeTab === 'yearly' && (
            <>
              <div className="flex gap-2 overflow-x-auto pb-1">
                {yearOptions.map((y) => (
                  <button
                    key={y}
                    onClick={() => { setSelectedYear(y); setNoteDraft(store.yearlyNotes[y] || ''); }}
                    className={`px-4 py-2 rounded-2xl text-xs font-extrabold shrink-0 transition ${selectedYear === y ? `bg-gradient-to-r ${accentTheme.grad} text-white shadow-lg` : `border ${cardCls}`}`}
                  >
                    {y}
                  </button>
                ))}
              </div>

              <section className={`rounded-3xl p-5 border space-y-3 ${cardCls}`}>
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-extrabold">Rekap Pencapaian {selectedYear}</h2>
                  <button onClick={handleCopyAnnualReport} className={`text-[11px] font-bold flex items-center gap-1 ${accentTheme.text}`}>
                    <Copy className="w-3.5 h-3.5" /> Salin Laporan
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div className={`rounded-2xl p-3 ${accentTheme.soft}`}>
                    <p className={`text-[10px] font-semibold ${accentTheme.text}`}>Tugas Selesai</p>
                    <p className="text-lg font-extrabold">{yearlyStats.tasksDone}</p>
                  </div>
                  <div className="rounded-2xl p-3 bg-emerald-500/10">
                    <p className="text-[10px] font-semibold text-emerald-500">Project Tercatat</p>
                    <p className="text-lg font-extrabold">{yearlyStats.projCount}</p>
                  </div>
                  <div className="rounded-2xl p-3 bg-amber-500/10">
                    <p className="text-[10px] font-semibold text-amber-500">Rata-rata Rating</p>
                    <p className="text-lg font-extrabold">{yearlyStats.avgRating}<span className="text-xs opacity-60">/10</span></p>
                  </div>
                  <div className="rounded-2xl p-3 bg-rose-500/10">
                    <p className="text-[10px] font-semibold text-rose-500">Net Cashflow</p>
                    <p className="text-xs font-extrabold mt-1 truncate">{formatRupiah(yearlyStats.netCash)}</p>
                  </div>
                </div>
                <p className={`text-[11px] rounded-2xl p-2.5 leading-relaxed ${dark ? 'bg-white/5 text-slate-300' : 'bg-slate-100 text-slate-600'}`}>
                  💡 {yearlyStats.insight}
                </p>
              </section>

              <section className={`rounded-3xl p-4 border space-y-3 ${cardCls}`}>
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h3 className="text-xs font-extrabold">Cashflow Tahunan ({selectedYear})</h3>
                    <p className={`text-[10px] ${mutedCls}`}>Perbandingan arus masuk & keluar bulanan</p>
                  </div>
                  <div className="flex items-center gap-2 text-[10px] font-bold">
                    <span className="flex items-center gap-1 text-emerald-500">
                      <span className="w-2 h-2 rounded-full bg-emerald-500" /> Masuk
                    </span>
                    <span className="flex items-center gap-1 text-rose-500">
                      <span className="w-2 h-2 rounded-full bg-rose-500" /> Keluar
                    </span>
                  </div>
                </div>
                <div className="h-52 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={yearlyStats.monthly} margin={{ top: 8, right: 6, left: -6, bottom: 0 }} barGap={3}>
                      <defs>
                        <linearGradient id="barMasukGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#34D399" />
                          <stop offset="100%" stopColor="#059669" />
                        </linearGradient>
                        <linearGradient id="barKeluarGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#FB7185" />
                          <stop offset="100%" stopColor="#E11D48" />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="4 4" vertical={false} stroke={dark ? 'rgba(255,255,255,0.07)' : 'rgba(15,23,42,0.07)'} />
                      <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fontSize: 9, fill: dark ? '#94A3B8' : '#64748B' }} />
                      <YAxis
                        axisLine={false}
                        tickLine={false}
                        tick={{ fontSize: 9, fill: dark ? '#94A3B8' : '#64748B' }}
                        width={40}
                        tickFormatter={(v: number) => (v >= 1000000 ? `${(v / 1000000).toFixed(1)}jt` : v >= 1000 ? `${Math.round(v / 1000)}rb` : String(v))}
                      />
                      <Tooltip
                        cursor={{ fill: dark ? 'rgba(255,255,255,0.05)' : 'rgba(15,23,42,0.04)', radius: 8 }}
                        content={
                          <ModernChartTooltip
                            dark={dark}
                            showNet
                            labelPrefix={`Bulan `}
                            valueFormatter={(v) => formatRupiah(v)}
                          />
                        }
                      />
                      <Bar dataKey="masuk" name="Pemasukan" fill="url(#barMasukGrad)" radius={[6, 6, 0, 0]} maxBarSize={18} />
                      <Bar dataKey="keluar" name="Pengeluaran" fill="url(#barKeluarGrad)" radius={[6, 6, 0, 0]} maxBarSize={18} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </section>

              <section className={`rounded-3xl p-4 border space-y-2 ${cardCls}`}>
                <label className="text-xs font-bold block">Catatan Utama Tahun {selectedYear}</label>
                <textarea rows={3} value={noteDraft} onChange={(e) => setNoteDraft(e.target.value)} placeholder="Tulis refleksi & pencapaian terbesarmu..." className={`w-full px-3 py-2 rounded-2xl text-xs border ${inputCls}`} />
                <button onClick={() => { store.setYearlyNote(selectedYear, noteDraft); notify(`Catatan ${selectedYear} tersimpan!`); }} className={`px-4 py-2 rounded-xl text-xs font-bold ${dark ? 'bg-white text-slate-900' : 'bg-slate-900 text-white'}`}>
                  Simpan Catatan Tahunan
                </button>
              </section>

              <section className="space-y-2.5">
                <div className="flex items-center justify-between px-1">
                  <h3 className={`text-xs font-bold ${mutedCls}`}>Milestone {selectedYear}</h3>
                  <button onClick={() => setModal('milestone')} className={`text-xs font-bold ${accentTheme.text}`}>+ Tambah</button>
                </div>
                {store.milestones.filter((m) => m.year === selectedYear).map((m) => (
                  <div key={m.id} className={`rounded-2xl p-3.5 border flex items-start gap-3 ${cardCls}`}>
                    <span className="px-2 py-1 rounded-xl bg-amber-500/15 text-amber-500 text-[10px] font-extrabold shrink-0">{m.month}</span>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-bold leading-snug">{m.title}</p>
                      <p className={`text-[10px] font-semibold mt-0.5 ${accentTheme.text}`}>{m.category}</p>
                      {m.note && <p className={`text-xs mt-1 ${mutedCls}`}>{m.note}</p>}
                    </div>
                    <button onClick={() => { store.deleteMilestone(m.id); notify('Milestone dihapus', 'info'); }} className={`${mutedCls} hover:text-rose-500`}><Trash2 className="w-3.5 h-3.5" /></button>
                  </div>
                ))}
              </section>
            </>
          )}
        </main>

        {/* FAB Add Button */}
        {activeTab !== 'rating' && (
          <button onClick={handleOpenFab} aria-label="Tambah Data" className={`fixed bottom-20 right-4 md:right-[calc(50%-208px)] z-30 w-14 h-14 rounded-2xl bg-gradient-to-br ${accentTheme.grad} text-white shadow-xl flex items-center justify-center active:scale-90 transition`}>
            <Plus className="w-6 h-6" />
          </button>
        )}

        {/* Bottom Tab Bar */}
        <nav className={`fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-md z-30 border-t px-2 py-2 backdrop-blur-md ${dark ? 'bg-[#0E0E14]/92 border-white/10' : 'bg-white/92 border-slate-200'}`}>
          <div className="grid grid-cols-6 gap-0.5">
            {([
              ['today', 'Tugas', CheckSquare],
              ['finance', 'Uang', Wallet],
              ['notes', 'Catatan', BookOpen],
              ['rating', 'Rating', Star],
              ['projects', 'Project', FolderKanban],
              ['yearly', 'Tahun', Trophy],
            ] as const).map(([key, label, Icon]) => {
              const active = activeTab === key;
              return (
                <button key={key} onClick={() => setActiveTab(key)} className={`flex flex-col items-center justify-center py-1.5 rounded-2xl transition ${active ? `${accentTheme.soft} ${accentTheme.text}` : mutedCls}`}>
                  <Icon className="w-4 h-4" />
                  <span className="text-[9px] font-semibold mt-0.5">{label}</span>
                </button>
              );
            })}
          </div>
        </nav>

        {/* ================= IN-PAGE MODAL SHEET ================= */}
        {modal && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end justify-center" onClick={() => setModal(null)}>
            <div className={`w-full max-w-md max-h-[86vh] flex flex-col rounded-t-3xl border-t shadow-2xl ${dark ? 'bg-[#16161F] border-white/10' : 'bg-white border-slate-200'}`} onClick={(e) => e.stopPropagation()}>
              <div className="pt-2.5 pb-1 flex justify-center"><div className="w-10 h-1 rounded-full bg-slate-400/40" /></div>
              <div className={`px-5 py-2 flex items-center justify-between border-b ${dark ? 'border-white/10' : 'border-slate-100'}`}>
                <h3 className="text-sm font-extrabold">
                  {modal === 'task' ? (editingTask ? 'Edit Tugas' : 'Tambah Tugas Baru')
                    : modal === 'completeTask' ? 'Tugas Selesai! 🎉'
                    : modal === 'note' ? (editingNote ? 'Edit Catatan' : 'Tulis Catatan Baru')
                    : modal === 'habit' ? 'Tambah Habit Harian'
                    : modal === 'tx' ? 'Catat Keuangan'
                    : modal === 'budget' ? 'Atur Budget & Target Tabungan'
                    : modal === 'project' ? (editingProject ? 'Edit Project' : 'Rekam Project Baru')
                    : modal === 'milestone' ? 'Tambah Pencapaian Tahunan'
                    : modal === 'guide' ? 'Panduan Singkat LifeOS Max'
                    : 'Tema, Backup & Pengaturan'}
                </h3>
                <button onClick={() => setModal(null)} className={`w-8 h-8 rounded-full flex items-center justify-center ${dark ? 'bg-white/10' : 'bg-slate-100'}`}><X className="w-4 h-4" /></button>
              </div>
              <div className="p-5 overflow-y-auto space-y-3 pb-8">
                {modal === 'task' && (
                  <TaskForm
                    initial={editingTask}
                    inputCls={inputCls}
                    grad={accentTheme.grad}
                    onSubmit={(val) => {
                      store.upsertTask(val, editingTask?.id);
                      notify(editingTask ? 'Tugas diperbarui!' : 'Tugas ditambahkan!');
                      setModal(null);
                    }}
                  />
                )}
                {modal === 'completeTask' && completingTask && (
                  <CompleteTaskForm
                    task={completingTask}
                    inputCls={inputCls}
                    cardCls={cardCls}
                    grad={accentTheme.grad}
                    onSkip={() => {
                      store.completeTaskWithNote(completingTask.id, '');
                      setModal(null);
                      notify('Tugas selesai! +25 XP 🎉');
                    }}
                    onSave={(note) => {
                      store.completeTaskWithNote(completingTask.id, note);
                      setModal(null);
                      notify('Tugas selesai dengan catatan! +25 XP 🎉');
                    }}
                  />
                )}
                {modal === 'note' && (
                  <NoteForm
                    initial={editingNote}
                    inputCls={inputCls}
                    grad={accentTheme.grad}
                    onSubmit={(val) => {
                      store.upsertNote(val, editingNote?.id);
                      notify(editingNote ? 'Catatan diperbarui!' : 'Catatan tersimpan! ✨');
                      setModal(null);
                    }}
                  />
                )}
                {modal === 'habit' && (
                  <HabitForm
                    inputCls={inputCls}
                    grad={accentTheme.grad}
                    onSubmit={(title, icon) => {
                      store.addHabit(title, icon);
                      notify('Habit baru ditambahkan!');
                      setModal(null);
                    }}
                  />
                )}
                {modal === 'tx' && (
                  <TxForm
                    inputCls={inputCls}
                    grad={accentTheme.grad}
                    onSubmit={(val) => {
                      store.addTransaction(val);
                      notify('Transaksi tersimpan! +5 XP');
                      setModal(null);
                    }}
                  />
                )}
                {modal === 'budget' && (
                  <BudgetForm
                    budget={store.monthlyBudget}
                    goal={store.savingGoal}
                    inputCls={inputCls}
                    grad={accentTheme.grad}
                    onSubmit={(budget, goal) => {
                      store.setMonthlyBudget(budget);
                      store.updateSavingGoal(goal);
                      notify('Budget & target tabungan diperbarui!');
                      setModal(null);
                    }}
                  />
                )}
                {modal === 'project' && (
                  <ProjectForm
                    initial={editingProject}
                    defaultYear={selectedYear}
                    inputCls={inputCls}
                    grad={accentTheme.grad}
                    onSubmit={(val) => {
                      store.upsertProject(val, editingProject?.id);
                      notify(editingProject ? 'Project diperbarui!' : 'Project berhasil direkam!');
                      setModal(null);
                    }}
                  />
                )}
                {modal === 'milestone' && (
                  <MilestoneForm
                    defaultYear={selectedYear}
                    inputCls={inputCls}
                    grad={accentTheme.grad}
                    onSubmit={(val) => {
                      store.addMilestone(val);
                      setSelectedYear(val.year);
                      notify('Pencapaian tercatat! +50 XP 🏆');
                      setModal(null);
                    }}
                  />
                )}
                {modal === 'guide' && (
                  <div className="space-y-2.5 text-xs">
                    <div className={`rounded-2xl p-3 border ${cardCls}`}>
                      <p className={`font-extrabold ${accentTheme.text}`}>Selamat datang di LifeOS Max</p>
                      <p className={`mt-1 leading-relaxed ${mutedCls}`}>
                        Aplikasi ini dimulai dari <strong>kosong bersih</strong> seperti buku catatan baru. Semua data tersimpan otomatis di HP kamu — tekan tombol <strong>+</strong> di pojok kanan bawah untuk mulai mencatat.
                      </p>
                    </div>
                    {[
                      ['✅ Tugas (Hari Ini)', 'Tulis daftar kerjaan, isi jamnya agar notifikasi HP mengingatkan tepat waktu. Pakai tombol Fokus untuk timer belajar/kerja yang bebas diatur menit & detiknya.'],
                      ['💰 Uang (Keuangan)', 'Catat pemasukan & pengeluaran — titik ribuan muncul otomatis (mis. ketik 10000 jadi 10.000). Atur batas budget & nominal nabung cepat lewat tombol Atur.'],
                      ['📖 Catatan', 'Simpan ide, jurnal, atau cerita cepat supaya tidak lupa. Bisa disematkan (pin) dan dicari kapan saja.'],
                      ['⭐ Rating Harian', 'Nilai harimu dari 1–10, pilih mood, dan buat #tag kamu sendiri sesuai aktivitas yang ingin dipantau.'],
                      ['🗂️ Project', 'Catat karya, tugas kuliah, bisnis, atau hobi apa pun. Jenis project bisa kamu ketik bebas, lengkap dengan slider progress.'],
                      ['🏆 Tahun', 'Ringkasan otomatis pencapaian, grafik uang masuk-keluar, dan catatan tahunan. Tahun baru akan bertambah sendiri mengikuti kalender HP.'],
                      ['🔔 Tips Penting', 'Buka menu Pengaturan (ikon slider kanan atas) untuk mengganti nama/logo, mengaktifkan izin notifikasi & nada dering, serta Backup data ke JSON agar aman.'],
                    ].map(([t, d]) => (
                      <div key={t} className={`rounded-2xl p-3 border ${cardCls}`}>
                        <p className="font-extrabold">{t}</p>
                        <p className={`mt-1 leading-relaxed ${mutedCls}`}>{d}</p>
                      </div>
                    ))}
                  </div>
                )}
                {modal === 'settings' && (
                  <div className="space-y-3.5">
                    <div className={`rounded-2xl p-3.5 border space-y-2.5 ${cardCls}`}>
                      <p className={`text-[11px] font-extrabold ${accentTheme.text}`}>Kustomisasi Logo & Nama Aplikasi</p>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className={`text-[10px] font-semibold ${mutedCls}`}>Nama Utama</label>
                          <input
                            value={store.brand.name}
                            onChange={(e) => store.setBrand({ name: e.target.value })}
                            placeholder="LifeOS"
                            className={`mt-1 w-full px-3 py-2 rounded-xl text-xs font-bold border ${inputCls}`}
                          />
                        </div>
                        <div>
                          <label className={`text-[10px] font-semibold ${mutedCls}`}>Sub-Nama (Warna)</label>
                          <input
                            value={store.brand.suffix}
                            onChange={(e) => store.setBrand({ suffix: e.target.value })}
                            placeholder="Max"
                            className={`mt-1 w-full px-3 py-2 rounded-xl text-xs font-bold border ${inputCls}`}
                          />
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => logoInputRef.current?.click()}
                          className={`px-3 py-2 rounded-xl text-[11px] font-bold text-white flex items-center gap-1.5 ${accentTheme.solid}`}
                        >
                          <Upload className="w-3.5 h-3.5" /> Upload Logo
                        </button>
                        <button
                          type="button"
                          onClick={() => store.setBrand({ logoMode: 'default', logoImage: '' })}
                          className={`px-3 py-2 rounded-xl text-[11px] font-bold border ${cardCls}`}
                        >
                          Reset Ikon
                        </button>
                      </div>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className={`text-[10px] font-semibold mr-1 ${mutedCls}`}>Atau Emoji:</span>
                        {['🚀', '⚡', '🔥', '👑', '💎', '🎯', '🌟', '🧠'].map((em) => (
                          <button
                            key={em}
                            type="button"
                            onClick={() => store.setBrand({ logoMode: 'emoji', logoEmoji: em })}
                            className={`w-8 h-8 rounded-xl text-sm border transition ${store.brand.logoMode === 'emoji' && store.brand.logoEmoji === em ? 'ring-2 ring-indigo-500 border-indigo-500' : inputCls}`}
                          >
                            {em}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <p className={`text-[11px] font-bold mb-2 ${mutedCls}`}>Pilih Warna Aksen</p>
                      <div className="grid grid-cols-2 gap-2">
                        {(Object.keys(ACCENTS) as AccentKey[]).map((key) => (
                          <button
                            key={key}
                            onClick={() => store.setAccent(key)}
                            className={`p-2.5 rounded-2xl border text-xs font-bold flex items-center gap-2 ${store.accent === key ? `border-white ring-2 ring-indigo-500 ${cardCls}` : cardCls}`}
                          >
                            <span className={`w-4 h-4 rounded-full bg-gradient-to-br ${ACCENTS[key].grad}`} />
                            {ACCENTS[key].label}
                          </button>
                        ))}
                      </div>
                    </div>
                    <section className={`rounded-2xl p-3.5 border space-y-3 ${cardCls}`}>
                      <div>
                        <p className={`text-[11px] font-extrabold ${accentTheme.text}`}>Tampilan & Personalisasi</p>
                        <p className={`text-[10px] mt-1 ${mutedCls}`}>Preferensi ini disimpan lokal di perangkat.</p>
                      </div>
                      <div>
                        <p className={`text-[10px] font-semibold mb-2 ${mutedCls}`}>Mode tampilan</p>
                        <div className="grid grid-cols-2 gap-2">
                          {([{ value: 'dark', label: 'Gelap' }, { value: 'light', label: 'Terang' }] as { value: ThemeMode; label: string }[]).map((item) => (
                            <button key={item.value} type="button" onClick={() => store.setAppearance({ mode: item.value })} className={`px-3 py-2.5 rounded-xl border text-xs font-bold ${store.appearance.mode === item.value ? `${accentTheme.soft} ${accentTheme.text} border-current` : cardCls}`}>
                              {item.label}
                            </button>
                          ))}
                        </div>
                      </div>
                      <div>
                        <p className={`text-[10px] font-semibold mb-2 ${mutedCls}`}>Kepadatan layout</p>
                        <div className="grid grid-cols-2 gap-2">
                          {([{ value: 'comfortable', label: 'Nyaman' }, { value: 'compact', label: 'Ringkas' }] as { value: LayoutDensity; label: string }[]).map((item) => (
                            <button key={item.value} type="button" onClick={() => store.setAppearance({ density: item.value })} className={`px-3 py-2.5 rounded-xl border text-xs font-bold ${store.appearance.density === item.value ? `${accentTheme.soft} ${accentTheme.text} border-current` : cardCls}`}>
                              {item.label}
                            </button>
                          ))}
                        </div>
                      </div>
                      <div>
                        <p className={`text-[10px] font-semibold mb-2 ${mutedCls}`}>Bentuk sudut komponen</p>
                        <div className="grid grid-cols-3 gap-2">
                          {([{ value: 'soft', label: 'Lembut' }, { value: 'rounded', label: 'Bulat' }, { value: 'sharp', label: 'Tegas' }] as { value: CornerStyle; label: string }[]).map((item) => (
                            <button key={item.value} type="button" onClick={() => store.setAppearance({ corners: item.value })} className={`px-2 py-2.5 rounded-xl border text-[11px] font-bold ${store.appearance.corners === item.value ? `${accentTheme.soft} ${accentTheme.text} border-current` : cardCls}`}>
                              {item.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    </section>

                    <section className={`rounded-2xl p-3 border space-y-2 ${dark ? 'bg-white/[0.03] border-white/10' : 'bg-slate-50 border-slate-200'}`}>
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <p className="text-xs font-extrabold">Notifikasi & Nada Dering</p>
                          <p className={`text-[10px] ${mutedCls}`}>Channel v5 · Anti-bisu di semua Android</p>
                        </div>
                        <span className={`w-8 h-8 rounded-xl bg-gradient-to-br ${accentTheme.grad} text-white flex items-center justify-center shrink-0 shadow-md`}>
                          <LifeOSLogoMark className="w-4 h-4" />
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-1.5">
                        {([
                          ['system', 'Suara Bawaan HP'],
                          ['chime', 'LifeOS Chime'],
                        ] as const).map(([val, lbl]) => {
                          const active = notifSoundMode === val;
                          return (
                            <button
                              key={val}
                              type="button"
                              onClick={async () => {
                                setNotifSoundMode(val);
                                setNotificationSoundMode(val);
                                await syncAllTaskReminders(store.tasks);
                                notify(val === 'system' ? 'Mode Suara Bawaan HP aktif (paling stabil)!' : 'Mode Nada Kustom LifeOS Chime aktif!');
                              }}
                              className={`py-2 px-2 rounded-xl text-[10px] font-bold border transition ${
                                active
                                  ? `${accentTheme.solid} text-white border-transparent`
                                  : `${cardCls} opacity-80`
                              }`}
                            >
                              {lbl}
                            </button>
                          );
                        })}
                      </div>
                      <button
                        onClick={async () => {
                          const ok = await requestNotificationPermission();
                          if (ok) {
                            notify('Izin & channel notifikasi v5 aktif!');
                          } else {
                            notify('Aktif saat dipasang sebagai APK Android/iOS.', 'info');
                          }
                        }}
                        className={`w-full py-2.5 rounded-xl text-xs font-bold border ${cardCls}`}
                      >
                        🔔 Aktifkan Izin Notifikasi HP
                      </button>
                      <button
                        onClick={async () => {
                          const ok = await sendTestNotification(`${store.brand.name || 'LifeOS'} ${store.brand.suffix || ''}`.trim(), notifSoundMode);
                          if (ok) {
                            notify('Notifikasi tes dikirim dalam 3 detik!');
                          } else {
                            playChime();
                            notify('Chime web diputar (banner native aktif di APK).', 'info');
                          }
                        }}
                        className={`w-full py-2.5 rounded-xl text-xs font-bold text-white bg-gradient-to-r ${accentTheme.grad}`}
                      >
                        ⏱️ Tes Notifikasi & Nada Dering (3 Detik)
                      </button>
                      <button
                        onClick={async () => {
                          const count = await syncAllTaskReminders(store.tasks);
                          if (count > 0) {
                            notify(`${count} pengingat tugas aktif disinkronkan!`);
                          } else {
                            notify('Tidak ada tugas mendatang (atau sedang di browser).', 'info');
                          }
                        }}
                        className={`w-full py-2 rounded-xl text-[11px] font-bold border ${cardCls}`}
                      >
                        ↻ Sinkronkan Ulang Pengingat Tugas
                      </button>
                      <p className={`text-[10px] leading-relaxed ${mutedCls}`}>
                        Tips Android: pastikan volume Dering/Notifikasi tidak senyap dan Optimasi Baterai diset ke <strong>Tidak dibatasi</strong>.
                      </p>
                    </section>
                    <button onClick={handleExportJSON} className={`w-full py-3 rounded-2xl text-white text-xs font-bold flex items-center justify-center gap-2 ${accentTheme.solid}`}>
                      <Download className="w-4 h-4" /> Backup Data ke JSON
                    </button>
                    <button onClick={() => fileInputRef.current?.click()} className={`w-full py-3 rounded-2xl border text-xs font-bold flex items-center justify-center gap-2 ${cardCls}`}>
                      <Upload className="w-4 h-4" /> Pulihkan Backup (Import JSON)
                    </button>
                    <button onClick={handleExportCSV} className={`w-full py-3 rounded-2xl border text-xs font-bold flex items-center justify-center gap-2 ${cardCls}`}>
                      <Download className="w-4 h-4" /> Export Keuangan ke CSV
                    </button>
                    <button onClick={() => { store.clearAll(); setModal(null); notify('Semua data dikosongkan', 'info'); }} className="w-full py-3 rounded-2xl bg-rose-500/15 text-rose-500 text-xs font-bold flex items-center justify-center gap-2">
                      <Trash2 className="w-4 h-4" /> Kosongkan Semua Data
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/* =====================================================================
 * 5. SUB-KOMPONEN FORM (Modular & Clean)
 * ===================================================================== */
function TaskForm({ initial, inputCls, grad, onSubmit }: { initial?: Task; inputCls: string; grad: string; onSubmit: (t: Omit<Task, 'id' | 'done'>) => void }) {
  const [title, setTitle] = useState(initial?.title || '');
  const [category, setCategory] = useState<TaskCategory>(initial?.category || 'Belajar');
  const [priority, setPriority] = useState<Priority>(initial?.priority || 'Tinggi');
  const [date, setDate] = useState(initial?.date || getTodayISO());
  const [time, setTime] = useState(initial?.time || '09:00');
  const [note, setNote] = useState(initial?.note || '');
  return (
    <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); if (title.trim()) onSubmit({ title: title.trim(), category, priority, date, time, note: note.trim() }); }}>
      <input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Judul tugas..." className={`w-full px-3.5 py-2.5 rounded-2xl text-sm border ${inputCls}`} />
      <div className="grid grid-cols-2 gap-2.5">
        <select value={category} onChange={(e) => setCategory(e.target.value as TaskCategory)} className={`px-3 py-2.5 rounded-2xl text-xs border ${inputCls}`}>
          {(['Belajar', 'Project', 'Pribadi', 'Kesehatan', 'Kerja'] as const).map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <select value={priority} onChange={(e) => setPriority(e.target.value as Priority)} className={`px-3 py-2.5 rounded-2xl text-xs border ${inputCls}`}>
          {(['Tinggi', 'Sedang', 'Rendah'] as const).map((p) => <option key={p} value={p}>{p}</option>)}
        </select>
      </div>
      <div className="grid grid-cols-2 gap-2.5">
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={`px-3 py-2.5 rounded-2xl text-xs border ${inputCls}`} />
        <input type="time" value={time} onChange={(e) => setTime(e.target.value)} className={`px-3 py-2.5 rounded-2xl text-xs border ${inputCls}`} />
      </div>
      <textarea rows={2} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Catatan singkat..." className={`w-full px-3.5 py-2 rounded-2xl text-xs border ${inputCls}`} />
      <button type="submit" className={`w-full py-3 rounded-2xl bg-gradient-to-r ${grad} text-white text-sm font-bold`}>Simpan Tugas</button>
    </form>
  );
}

function HabitForm({ inputCls, grad, onSubmit }: { inputCls: string; grad: string; onSubmit: (title: string, icon: string) => void }) {
  const [title, setTitle] = useState('');
  const [icon, setIcon] = useState('🔥');
  return (
    <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); if (title.trim()) onSubmit(title.trim(), icon); }}>
      <input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Contoh: Sholat Tepat Waktu / Push-up" className={`w-full px-3.5 py-2.5 rounded-2xl text-sm border ${inputCls}`} />
      <div className="flex flex-wrap gap-2">
        {['🔥', '💧', '💻', '📚', '🏃', '🧘', '🎯', '✨'].map((em) => (
          <button type="button" key={em} onClick={() => setIcon(em)} className={`w-10 h-10 rounded-xl text-lg border ${icon === em ? 'ring-2 ring-indigo-500 border-indigo-500' : inputCls}`}>
            {em}
          </button>
        ))}
      </div>
      <button type="submit" className={`w-full py-3 rounded-2xl bg-gradient-to-r ${grad} text-white text-sm font-bold`}>Simpan Habit</button>
    </form>
  );
}

function formatDigitsWithDots(digits: string): string {
  const clean = digits.replace(/\D/g, '').replace(/^0+(?=\d)/, '');
  if (!clean) return '';
  return clean.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

function RupiahInput({
  value,
  onChange,
  placeholder = '0',
  inputCls,
  required = false,
  compact = false,
  showHint = true,
}: {
  value: string;
  onChange: (rawDigits: string) => void;
  placeholder?: string;
  inputCls: string;
  required?: boolean;
  compact?: boolean;
  showHint?: boolean;
}) {
  const cleanDigits = value.replace(/\D/g, '');
  const numericVal = Number(cleanDigits) || 0;
  const formatted = formatDigitsWithDots(cleanDigits);

  return (
    <div className="relative flex items-center">
      <span className="pointer-events-none absolute left-3.5 text-[11px] font-extrabold opacity-60 select-none">
        Rp
      </span>
      <input
        required={required}
        type="text"
        inputMode="numeric"
        autoComplete="off"
        value={formatted}
        onChange={(e) => {
          const next = e.target.value.replace(/\D/g, '');
          onChange(next);
        }}
        placeholder={placeholder}
        className={`w-full pl-9 ${showHint && numericVal >= 1000 ? 'pr-14' : 'pr-3.5'} ${
          compact ? 'py-2 text-xs' : 'py-2.5 text-sm'
        } rounded-2xl font-bold tabular-nums border ${inputCls}`}
      />
      {showHint && numericVal >= 1000 && (
        <span className="pointer-events-none absolute right-2.5 px-2 py-0.5 rounded-lg text-[9px] font-extrabold bg-emerald-500/15 text-emerald-500 select-none">
          {formatCompactStep(numericVal)}
        </span>
      )}
    </div>
  );
}

function TxForm({ inputCls, grad, onSubmit }: { inputCls: string; grad: string; onSubmit: (t: Omit<Transaction, 'id'>) => void }) {
  const [type, setType] = useState<TxType>('income');
  const [amount, setAmount] = useState('');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Gaji');
  const [date, setDate] = useState(getTodayISO());
  return (
    <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); const n = Number(amount.replace(/\D/g, '')); if (n > 0 && title.trim()) onSubmit({ type, amount: n, title: title.trim(), category, date }); }}>
      <div className="grid grid-cols-2 gap-2">
        <button type="button" onClick={() => setType('income')} className={`py-2 rounded-xl text-xs font-bold ${type === 'income' ? 'bg-emerald-500 text-white' : `border ${inputCls}`}`}>Pemasukan (+)</button>
        <button type="button" onClick={() => setType('expense')} className={`py-2 rounded-xl text-xs font-bold ${type === 'expense' ? 'bg-rose-500 text-white' : `border ${inputCls}`}`}>Pengeluaran (-)</button>
      </div>
      <RupiahInput required value={amount} onChange={setAmount} placeholder="500.000" inputCls={inputCls} />
      <input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Keterangan..." className={`w-full px-3.5 py-2.5 rounded-2xl text-sm border ${inputCls}`} />
      <div className="grid grid-cols-2 gap-2.5">
        <select value={category} onChange={(e) => setCategory(e.target.value)} className={`px-3 py-2.5 rounded-2xl text-xs border ${inputCls}`}>
          {['Gaji', 'Freelance', 'Makan', 'Transport', 'Belanja', 'Hiburan', 'Investasi', 'Lainnya'].map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={`px-3 py-2.5 rounded-2xl text-xs border ${inputCls}`} />
      </div>
      <button type="submit" className={`w-full py-3 rounded-2xl bg-gradient-to-r ${grad} text-white text-sm font-bold`}>Simpan Transaksi</button>
    </form>
  );
}

function BudgetForm({ budget, goal, inputCls, grad, onSubmit }: { budget: number; goal: SavingGoal; inputCls: string; grad: string; onSubmit: (b: number, g: SavingGoal) => void }) {
  const [b, setB] = useState(String(budget));
  const [title, setTitle] = useState(goal.title);
  const [target, setTarget] = useState(String(goal.target));
  const [current, setCurrent] = useState(String(goal.current));
  const [quickStep, setQuickStep] = useState(String(goal.quickStep || 25000));

  const parsedTarget = Math.max(0, Number(target.replace(/\D/g, '')) || 0);
  const parsedCurrent = Math.max(0, Number(current.replace(/\D/g, '')) || 0);
  const parsedStep = Math.max(1000, Number(quickStep.replace(/\D/g, '')) || 25000);
  const remaining = Math.max(0, parsedTarget - parsedCurrent);
  const estCount = remaining > 0 ? Math.ceil(remaining / parsedStep) : 0;

  return (
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit(Number(b.replace(/\D/g, '')) || 0, {
          title: title.trim() || 'Target Tabungan',
          target: parsedTarget,
          current: parsedCurrent,
          quickStep: parsedStep,
        });
      }}
    >
      <div className="space-y-1">
        <label className="text-[11px] font-bold block">Batas Budget Pengeluaran / Bulan (Rp)</label>
        <RupiahInput value={b} onChange={setB} placeholder="2.500.000" inputCls={inputCls} />
      </div>
      <div>
        <label className="text-[11px] font-bold">Nama Target Tabungan</label>
        <input value={title} onChange={(e) => setTitle(e.target.value)} className={`mt-1 w-full px-3.5 py-2.5 rounded-2xl text-sm border ${inputCls}`} />
      </div>
      <div className="grid grid-cols-2 gap-2.5">
        <div className="space-y-1">
          <label className="text-[11px] font-bold block">Terkumpul (Rp)</label>
          <RupiahInput value={current} onChange={setCurrent} placeholder="0" inputCls={inputCls} compact showHint={false} />
        </div>
        <div className="space-y-1">
          <label className="text-[11px] font-bold block">Target (Rp)</label>
          <RupiahInput value={target} onChange={setTarget} placeholder="5.000.000" inputCls={inputCls} compact showHint={false} />
        </div>
      </div>
      <div className="space-y-1.5">
        <label className="text-[11px] font-bold block">Nominal Tambah Cepat Tabungan (Rp)</label>
        <RupiahInput value={quickStep} onChange={setQuickStep} placeholder="25.000" inputCls={inputCls} compact />
        <div className="flex flex-wrap gap-1.5 pt-0.5">
          {[10000, 20000, 25000, 50000, 100000].map((val) => {
            const active = Number(quickStep) === val;
            return (
              <button
                key={val}
                type="button"
                onClick={() => setQuickStep(String(val))}
                className={`px-2.5 py-1 rounded-xl text-[10px] font-bold border transition ${
                  active
                    ? 'bg-emerald-500 text-white border-emerald-500'
                    : 'border-slate-500/30 opacity-80 hover:opacity-100'
                }`}
              >
                +{formatCompactStep(val)}
              </button>
            );
          })}
        </div>
        <p className="text-[10px] opacity-70 pt-0.5">
          {remaining === 0
            ? 'Target tabungan sudah tercapai!'
            : `Ritme +${formatRupiah(parsedStep)} · sisa ${formatRupiah(remaining)} (~${estCount}x nabung stabil)`}
        </p>
      </div>
      <button type="submit" className={`w-full py-3 rounded-2xl bg-gradient-to-r ${grad} text-white text-sm font-bold`}>Simpan Pengaturan Keuangan</button>
    </form>
  );
}

function ProjectForm({ initial, defaultYear, inputCls, grad, onSubmit }: { initial?: Project; defaultYear: number; inputCls: string; grad: string; onSubmit: (p: Omit<Project, 'id' | 'date'>) => void }) {
  const [title, setTitle] = useState(initial?.title || '');
  const [type, setType] = useState(initial?.type || '');
  const [status, setStatus] = useState<ProjectStatus>(initial?.status || 'Progress');
  const [progress, setProgress] = useState(initial?.progress ?? 20);
  const [year, setYear] = useState(initial?.year ?? defaultYear);
  const [tags, setTags] = useState(initial?.tags.join(', ') || '');
  const [note, setNote] = useState(initial?.note || '');
  return (
    <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); if (title.trim()) onSubmit({ title: title.trim(), type: type.trim() || 'Umum', status, progress, year, tags: tags.split(',').map((s) => s.trim()).filter(Boolean), note: note.trim() }); }}>
      <input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Nama project / karya..." className={`w-full px-3.5 py-2.5 rounded-2xl text-sm border ${inputCls}`} />
      <div className="grid grid-cols-2 gap-2.5">
        <input
          type="text"
          value={type}
          onChange={(e) => setType(e.target.value)}
          placeholder="Jenis (mis. Kuliah, Musik...)"
          className={`px-3 py-2.5 rounded-2xl text-xs border ${inputCls}`}
        />
        <select value={status} onChange={(e) => setStatus(e.target.value as ProjectStatus)} className={`px-3 py-2.5 rounded-2xl text-xs border ${inputCls}`}>
          {(['Ide', 'Progress', 'Review', 'Selesai'] as const).map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>
      <div className="grid grid-cols-2 gap-2.5 items-center">
        <div>
          <label className="text-[11px] font-semibold">Progress: {progress}%</label>
          <input type="range" min={0} max={100} value={progress} onChange={(e) => setProgress(Number(e.target.value))} className="w-full accent-indigo-600" />
        </div>
        <input type="number" value={year} onChange={(e) => setYear(Number(e.target.value))} className={`px-3 py-2 rounded-2xl text-xs border ${inputCls}`} />
      </div>
      <input value={tags} onChange={(e) => setTags(e.target.value)} placeholder="Tags (pisahkan koma): React, Expo, UI" className={`w-full px-3.5 py-2 rounded-2xl text-xs border ${inputCls}`} />
      <textarea rows={2} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Catatan / pembelajaran..." className={`w-full px-3.5 py-2 rounded-2xl text-xs border ${inputCls}`} />
      <button type="submit" className={`w-full py-3 rounded-2xl bg-gradient-to-r ${grad} text-white text-sm font-bold`}>Simpan Project</button>
    </form>
  );
}

function MilestoneForm({ defaultYear, inputCls, grad, onSubmit }: { defaultYear: number; inputCls: string; grad: string; onSubmit: (m: Omit<Milestone, 'id'>) => void }) {
  const [title, setTitle] = useState('');
  const [year, setYear] = useState(defaultYear);
  const [month, setMonth] = useState('Jan');
  const [category, setCategory] = useState('Karir');
  const [note, setNote] = useState('');
  return (
    <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); if (title.trim()) onSubmit({ title: title.trim(), year, month, category, note: note.trim() }); }}>
      <input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Judul pencapaian..." className={`w-full px-3.5 py-2.5 rounded-2xl text-sm border ${inputCls}`} />
      <div className="grid grid-cols-3 gap-2">
        <input type="number" value={year} onChange={(e) => setYear(Number(e.target.value))} className={`px-2.5 py-2 rounded-xl text-xs border ${inputCls}`} />
        <select value={month} onChange={(e) => setMonth(e.target.value)} className={`px-2 py-2 rounded-xl text-xs border ${inputCls}`}>
          {['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'].map((m) => <option key={m} value={m}>{m}</option>)}
        </select>
        <select value={category} onChange={(e) => setCategory(e.target.value)} className={`px-2 py-2 rounded-xl text-xs border ${inputCls}`}>
          {['Karir', 'Keuangan', 'Skill', 'Kesehatan', 'Pribadi'].map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>
      <textarea rows={2} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Cerita singkat..." className={`w-full px-3.5 py-2 rounded-2xl text-xs border ${inputCls}`} />
      <button type="submit" className={`w-full py-3 rounded-2xl bg-gradient-to-r ${grad} text-white text-sm font-bold`}>Simpan Pencapaian</button>
    </form>
  );
}

function CompleteTaskForm({ task, inputCls, cardCls, grad, onSkip, onSave }: { task: Task; inputCls: string; cardCls: string; grad: string; onSkip: () => void; onSave: (note: string) => void }) {
  const [note, setNote] = useState(task.completionNote || '');
  return (
    <div className="space-y-3">
      <p className="text-xs font-semibold">"{task.title}"</p>
      <p className="text-[11px] opacity-75">Mau tambahkan catatan singkat soal tugas ini? (Opsional — boleh dikosongkan)</p>
      <textarea
        rows={3}
        value={note}
        onChange={(e) => setNote(e.target.value)}
        placeholder="Misal: Hasilnya bagus, tinggal review besok..."
        className={`w-full px-3.5 py-2.5 rounded-2xl text-xs border ${inputCls}`}
      />
      <div className="grid grid-cols-2 gap-2">
        <button type="button" onClick={onSkip} className={`py-3 rounded-2xl border text-xs font-bold ${cardCls}`}>
          Lewati
        </button>
        <button type="button" onClick={() => onSave(note)} className={`py-3 rounded-2xl bg-gradient-to-r ${grad} text-white text-xs font-bold`}>
          Simpan & Selesai
        </button>
      </div>
    </div>
  );
}

function NoteForm({ initial, inputCls, grad, onSubmit }: { initial?: NoteItem; inputCls: string; grad: string; onSubmit: (n: Omit<NoteItem, 'id' | 'date'>) => void }) {
  const [title, setTitle] = useState(initial?.title || '');
  const [category, setCategory] = useState<NoteCategory>(initial?.category || 'Ide');
  const [content, setContent] = useState(initial?.content || '');
  const [pinned, setPinned] = useState(initial?.pinned || false);
  return (
    <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); if (title.trim() && content.trim()) onSubmit({ title: title.trim(), category, content: content.trim(), pinned }); }}>
      <input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Judul ide atau cerita..." className={`w-full px-3.5 py-2.5 rounded-2xl text-sm border ${inputCls}`} />
      <div className="flex gap-2 items-center">
        <select value={category} onChange={(e) => setCategory(e.target.value as NoteCategory)} className={`flex-1 px-3 py-2.5 rounded-2xl text-xs border ${inputCls}`}>
          {(['Ide', 'Cerita', 'Jurnal', 'Lainnya'] as const).map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <label className="flex items-center gap-1.5 text-xs font-semibold px-2">
          <input type="checkbox" checked={pinned} onChange={(e) => setPinned(e.target.checked)} />
          Pin
        </label>
      </div>
      <textarea required rows={5} value={content} onChange={(e) => setContent(e.target.value)} placeholder="Tulis isi ide, cerita, atau catatan bebasmu di sini..." className={`w-full px-3.5 py-2.5 rounded-2xl text-xs border leading-relaxed ${inputCls}`} />
      <button type="submit" className={`w-full py-3 rounded-2xl bg-gradient-to-r ${grad} text-white text-sm font-bold`}>Simpan Catatan</button>
    </form>
  );
}
