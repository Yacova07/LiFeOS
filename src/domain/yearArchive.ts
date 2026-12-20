import type { DailyRating, Habit, Milestone, Project, Task, Transaction } from './types';

export interface ArchiveYearSource {
  tasks: Pick<Task, 'date'>[];
  ratings: Pick<DailyRating, 'date'>[];
  transactions: Pick<Transaction, 'date'>[];
  habits: Pick<Habit, 'completedDates' | 'lastDoneDate'>[];
  projects: Pick<Project, 'year'>[];
  milestones: Pick<Milestone, 'year'>[];
  yearlyNotes: Record<number, string>;
}

function addISOYear(years: Set<number>, value: unknown): void {
  if (typeof value !== 'string') return;
  const match = /^(\d{4})-\d{2}-\d{2}$/.exec(value);
  if (!match) return;
  const year = Number(match[1]);
  if (year >= 1900 && year <= 9999) years.add(year);
}

/** Returns every year represented by persisted data plus a small navigation window. */
export function collectArchiveYears(source: ArchiveYearSource, currentYear: number): number[] {
  const years = new Set<number>([currentYear - 1, currentYear, currentYear + 1]);
  source.tasks.forEach((item) => addISOYear(years, item.date));
  source.ratings.forEach((item) => addISOYear(years, item.date));
  source.transactions.forEach((item) => addISOYear(years, item.date));
  source.habits.forEach((habit) => {
    (habit.completedDates ?? []).forEach((date) => addISOYear(years, date));
    addISOYear(years, habit.lastDoneDate);
  });
  source.projects.forEach(({ year }) => {
    if (Number.isInteger(year) && year >= 1900 && year <= 9999) years.add(year);
  });
  source.milestones.forEach(({ year }) => {
    if (Number.isInteger(year) && year >= 1900 && year <= 9999) years.add(year);
  });
  Object.keys(source.yearlyNotes ?? {}).forEach((key) => {
    const year = Number(key);
    if (Number.isInteger(year) && year >= 1900 && year <= 9999) years.add(year);
  });
  return [...years].sort((a, b) => a - b);
}
