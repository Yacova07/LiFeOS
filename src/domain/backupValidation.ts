import type { LifeOSData, Task, Transaction } from './types';

/**
 * A validated backup always contains the two core collections required by the
 * import flow. Other fields remain optional for backward compatibility.
 */
export type ValidatedBackupData =
  Pick<LifeOSData, 'tasks' | 'transactions'> &
  Partial<Omit<LifeOSData, 'tasks' | 'transactions'>>;

export type BackupValidationResult =
  | { ok: true; data: ValidatedBackupData }
  | { ok: false; reason: string };

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const isTask = (value: unknown): value is Task => {
  if (!isRecord(value)) return false;
  return (
    typeof value.id === 'string' &&
    typeof value.title === 'string' &&
    ['Belajar', 'Project', 'Pribadi', 'Kesehatan', 'Kerja'].includes(String(value.category)) &&
    ['Tinggi', 'Sedang', 'Rendah'].includes(String(value.priority)) &&
    typeof value.date === 'string' &&
    typeof value.time === 'string' &&
    typeof value.note === 'string' &&
    typeof value.done === 'boolean' &&
    (value.completionNote === undefined || typeof value.completionNote === 'string')
  );
};

const isTransaction = (value: unknown): value is Transaction => {
  if (!isRecord(value)) return false;
  return (
    typeof value.id === 'string' &&
    typeof value.title === 'string' &&
    typeof value.date === 'string' &&
    typeof value.category === 'string' &&
    (value.type === 'income' || value.type === 'expense') &&
    typeof value.amount === 'number' &&
    Number.isFinite(value.amount) &&
    value.amount >= 0
  );
};

const isArrayOfRecords = (value: unknown): value is Record<string, unknown>[] =>
  Array.isArray(value) && value.every(isRecord);

/** Validate backup structure before it reaches the application store. */
export function validateLifeOSBackup(input: unknown): BackupValidationResult {
  if (!isRecord(input)) return { ok: false, reason: 'Root backup harus berupa objek JSON.' };
  if (!Array.isArray(input.tasks) || !input.tasks.every(isTask)) {
    return { ok: false, reason: 'Bagian tasks tidak valid atau memiliki data wajib yang hilang.' };
  }
  if (!Array.isArray(input.transactions) || !input.transactions.every(isTransaction)) {
    return { ok: false, reason: 'Bagian transactions tidak valid atau memiliki data wajib yang hilang.' };
  }

  const optionalArrays = ['notes', 'habits', 'ratings', 'projects', 'milestones'] as const;
  for (const key of optionalArrays) {
    if (input[key] !== undefined && !isArrayOfRecords(input[key])) {
      return { ok: false, reason: `Bagian ${key} harus berupa array objek.` };
    }
  }

  if (input.monthlyBudget !== undefined &&
      (typeof input.monthlyBudget !== 'number' || !Number.isFinite(input.monthlyBudget) || input.monthlyBudget < 0)) {
    return { ok: false, reason: 'Nilai monthlyBudget tidak valid.' };
  }
  if (input.yearlyNotes !== undefined) {
    if (!isRecord(input.yearlyNotes)) {
      return { ok: false, reason: 'yearlyNotes harus berupa objek.' };
    }
    const blockedKeys = ['__proto__', 'constructor', 'prototype'];
    for (const k of Object.keys(input.yearlyNotes)) {
      if (blockedKeys.includes(k)) {
        return { ok: false, reason: 'yearlyNotes mengandung kunci yang tidak aman.' };
      }
    }
  }

  // The required collections have been structurally validated above. Optional
  // legacy fields are deliberately preserved and receive defaults in App.tsx.
  return { ok: true, data: input as unknown as ValidatedBackupData };
}
