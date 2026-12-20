import type { LifeOSData } from './types';

export type BackupValidationResult =
  | { ok: true; data: Partial<LifeOSData> }
  | { ok: false; reason: string };

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
const isArrayOfRecords = (value: unknown): value is Record<string, unknown>[] =>
  Array.isArray(value) && value.every(isRecord);

/** Validate backup structure before it reaches the application store. */
export function validateLifeOSBackup(input: unknown): BackupValidationResult {
  if (!isRecord(input)) return { ok: false, reason: 'Root backup harus berupa objek JSON.' };
  if (!isArrayOfRecords(input.tasks)) return { ok: false, reason: 'Bagian tasks tidak valid.' };
  if (!isArrayOfRecords(input.transactions)) return { ok: false, reason: 'Bagian transactions tidak valid.' };

  const optionalArrays = ['notes', 'habits', 'ratings', 'projects', 'milestones'] as const;
  for (const key of optionalArrays) {
    if (input[key] !== undefined && !isArrayOfRecords(input[key])) {
      return { ok: false, reason: `Bagian ${key} harus berupa array objek.` };
    }
  }

  for (const [index, task] of input.tasks.entries()) {
    if (typeof task.id !== 'string' || typeof task.title !== 'string' || typeof task.date !== 'string' || typeof task.done !== 'boolean') {
      return { ok: false, reason: `Data tugas pada urutan ${index + 1} tidak lengkap.` };
    }
  }
  for (const [index, tx] of input.transactions.entries()) {
    if (typeof tx.id !== 'string' || typeof tx.title !== 'string' || typeof tx.date !== 'string' ||
        (tx.type !== 'income' && tx.type !== 'expense') || typeof tx.amount !== 'number' ||
        !Number.isFinite(tx.amount) || tx.amount < 0) {
      return { ok: false, reason: `Transaksi pada urutan ${index + 1} tidak valid.` };
    }
  }

  if (input.monthlyBudget !== undefined &&
      (typeof input.monthlyBudget !== 'number' || !Number.isFinite(input.monthlyBudget) || input.monthlyBudget < 0)) {
    return { ok: false, reason: 'Nilai monthlyBudget tidak valid.' };
  }
  if (input.yearlyNotes !== undefined && !isRecord(input.yearlyNotes)) {
    return { ok: false, reason: 'yearlyNotes harus berupa objek.' };
  }

  return { ok: true, data: input as Partial<LifeOSData> };
}
