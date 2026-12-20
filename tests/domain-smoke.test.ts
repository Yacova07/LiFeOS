import { collectArchiveYears } from '../src/domain/yearArchive';
import { formatCompactStep, formatShortDate, getScoreLabel } from '../src/domain/formatters';

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

const years = collectArchiveYears({
  tasks: [{ date: '2025-03-10' }],
  ratings: [{ date: '2024-12-31' }],
  transactions: [{ date: '2026-01-02' }],
  habits: [{ completedDates: ['2023-05-01'], lastDoneDate: '2023-05-01' }],
  projects: [{ year: 2022 }],
  milestones: [{ year: 2021 }],
  yearlyNotes: { 2020: 'Reflection' },
}, 2027);
assert(years.includes(2025), '2025 task history must remain available');
assert(years.includes(2023), 'habit history year must remain available');
assert(years.includes(2020), 'yearly notes year must remain available');
assert(years.includes(2027), 'current year must be available');
assert(years.every((year, index) => index === 0 || years[index - 1] < year), 'years must be unique and sorted');
assert(formatCompactStep(1_500_000) === '1,5jt', 'compact currency step formatting');
assert(formatShortDate('2026-12-20') === '20 Des 2026', 'Indonesian date formatting');
assert(getScoreLabel(9).startsWith('Luar biasa'), 'rating label mapping');
console.log('LifeOS domain smoke tests: 7 assertions passed.');
