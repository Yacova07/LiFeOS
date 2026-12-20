/** Local-only persistence helpers. Keep the existing key for backward compatibility. */
export const LIFEOS_STORAGE_KEY = 'lifeos_26_modern_ts_v1';

export type StorageStatusDetail = { ok: boolean; reason?: 'unavailable' | 'quota' | 'unknown' };

function publishStorageStatus(detail: StorageStatusDetail): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent<StorageStatusDetail>('lifeos:storage-status', { detail }));
  }
}

export type StorageWriteResult =
  | { ok: true }
  | { ok: false; reason: 'unavailable' | 'quota' | 'unknown'; error?: unknown };

export function readLocalJSON<T>(key: string): T | null {
  try {
    if (typeof window === 'undefined') return null;
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

export function writeLocalJSON(key: string, value: unknown): StorageWriteResult {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      publishStorageStatus({ ok: false, reason: 'unavailable' });
      return { ok: false, reason: 'unavailable' };
    }
    window.localStorage.setItem(key, JSON.stringify(value));
    publishStorageStatus({ ok: true });
    return { ok: true };
  } catch (error) {
    const name = error instanceof Error ? error.name : '';
    const reason = name === 'QuotaExceededError' ? 'quota' : 'unknown';
    publishStorageStatus({ ok: false, reason });
    return {
      ok: false,
      reason,
      error,
    };
  }
}
