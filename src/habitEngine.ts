/** Pure habit calculations. Dates use local calendar days in YYYY-MM-DD format. */
export function calculateCurrentStreak(completedDates: string[], today: string): number {
  if (!isValidISODate(today)) return 0;
  const completed = new Set(completedDates.filter(isValidISODate));
  const cursor = new Date(`${today}T12:00:00`);

  // A streak remains active if the latest completion was today or yesterday.
  if (!completed.has(today)) cursor.setDate(cursor.getDate() - 1);
  let streak = 0;
  while (true) {
    const key = `${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, '0')}-${String(cursor.getDate()).padStart(2, '0')}`;
    if (!completed.has(key)) break;
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

export function isValidISODate(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T12:00:00`);
  return !Number.isNaN(date.getTime()) &&
    date.getFullYear() === Number(value.slice(0, 4)) &&
    date.getMonth() + 1 === Number(value.slice(5, 7)) &&
    date.getDate() === Number(value.slice(8, 10));
}

export function toggleHabitCompletion<T extends { lastDoneDate: string | null; streak: number; completedDates?: string[] }>(
  habit: T,
  today: string,
): T & { completedDates: string[] } {
  const history = new Set(habit.completedDates ?? (habit.lastDoneDate ? [habit.lastDoneDate] : []));
  if (history.has(today)) history.delete(today);
  else history.add(today);
  const completedDates = [...history].sort();
  const lastDoneDate = completedDates.length ? completedDates[completedDates.length - 1] : null;
  return {
    ...habit,
    completedDates,
    lastDoneDate,
    streak: calculateCurrentStreak(completedDates, today),
  };
}
