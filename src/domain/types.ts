/** Domain types shared by LifeOS Max features. Keep persisted field names backward-compatible. */
export type TabKey = 'today' | 'finance' | 'notes' | 'rating' | 'projects' | 'yearly';
export type NoteCategory = 'Ide' | 'Cerita' | 'Jurnal' | 'Lainnya';
export type Priority = 'Tinggi' | 'Sedang' | 'Rendah';
export type TaskCategory = 'Belajar' | 'Project' | 'Pribadi' | 'Kesehatan' | 'Kerja';
export type TxType = 'income' | 'expense';
export type ProjectStatus = 'Ide' | 'Progress' | 'Review' | 'Selesai';
export type AccentKey = 'indigo' | 'emerald' | 'coral' | 'ocean';
export type ThemeMode = 'dark' | 'light';
export type LayoutDensity = 'comfortable' | 'compact';
export type CornerStyle = 'soft' | 'rounded' | 'sharp';

export interface AppearancePreferences {
  mode: ThemeMode;
  density: LayoutDensity;
  corners: CornerStyle;
}

export interface Task {
  id: string;
  title: string;
  category: TaskCategory;
  priority: Priority;
  date: string;
  time: string;
  note: string;
  completionNote?: string;
  done: boolean;
}

export interface NoteItem {
  id: string;
  title: string;
  category: NoteCategory;
  content: string;
  pinned: boolean;
  date: string;
}

export interface Habit {
  id: string;
  title: string;
  icon: string;
  streak: number;
  lastDoneDate: string | null;
  /** Local completion history; optional for backward-compatible imports. */
  completedDates?: string[];
}

export interface Transaction {
  id: string;
  type: TxType;
  amount: number;
  title: string;
  category: string;
  date: string;
}

export interface SavingGoal {
  title: string;
  target: number;
  current: number;
  quickStep?: number;
}

export interface AppBrand {
  name: string;
  suffix: string;
  logoMode: 'default' | 'emoji' | 'image';
  logoEmoji: string;
  logoImage: string; // base64 Data URL (resized kecil agar ringan di localStorage)
}

export interface DailyRating {
  id: string;
  date: string;
  score: number;
  mood: string;
  tags: string[];
  note: string;
}

export interface Project {
  id: string;
  title: string;
  type: string;
  status: ProjectStatus;
  progress: number;
  tags: string[];
  year: number;
  date: string;
  note: string;
}

export interface Milestone {
  id: string;
  year: number;
  month: string;
  title: string;
  category: string;
  note: string;
}

export interface LifeOSData {
  tasks: Task[];
  notes: NoteItem[];
  habits: Habit[];
  transactions: Transaction[];
  monthlyBudget: number;
  savingGoal: SavingGoal;
  ratings: DailyRating[];
  projects: Project[];
  milestones: Milestone[];
  yearlyNotes: Record<number, string>;
  accent: AccentKey;
  appearance: AppearancePreferences;
  brand: AppBrand;
}

