import { LocalNotifications } from '@capacitor/local-notifications';

export type NotificationSoundMode = 'system' | 'chime';

const SOUND_MODE_KEY = 'lifeos_notif_sound_mode_v1';

// Dua channel terpisah agar Android 8+ (yang mengunci setting suara tiap channel)
// selalu punya channel aktif yang 100% berbunyi di semua merek HP:
// - 'system': TANPA parameter sound -> memakai nada notifikasi bawaan HP (ANTI-BISU)
// - 'chime' : memakai file kustom res/raw/lifeos_chime.wav
export const SYSTEM_CHANNEL_ID = 'lifeos_reminders_sys_v5';
export const CHIME_CHANNEL_ID = 'lifeos_reminders_chime_v5';

const LEGACY_CHANNELS = [
  'lifeos_reminders_sound_v4',
  'lifeos_reminders_sound_v3',
  'nilote_reminders_custom_v2',
];
const SOUND_FILE = 'lifeos_chime.wav';
const SMALL_ICON = 'ic_stat_lifeos';

export function getNotificationSoundMode(): NotificationSoundMode {
  try {
    const saved = localStorage.getItem(SOUND_MODE_KEY);
    return saved === 'chime' ? 'chime' : 'system';
  } catch {
    return 'system';
  }
}

export function setNotificationSoundMode(mode: NotificationSoundMode): void {
  try {
    localStorage.setItem(SOUND_MODE_KEY, mode);
  } catch {
    // ignore storage errors
  }
}

export function getActiveChannelId(mode: NotificationSoundMode = getNotificationSoundMode()): string {
  return mode === 'chime' ? CHIME_CHANNEL_ID : SYSTEM_CHANNEL_ID;
}

// Helper mengubah string ID tugas menjadi integer positif 32-bit (wajib di Android)
export function taskIdToNotifId(taskId: string): number {
  let hash = 0;
  for (let i = 0; i < taskId.length; i++) {
    hash = (hash * 31 + taskId.charCodeAt(i)) | 0;
  }
  return Math.abs(hash % 2147483000) || 1;
}

function getCapacitorPlatform(): string {
  try {
    const cap = (window as unknown as {
      Capacitor?: { isNativePlatform?: () => boolean; getPlatform?: () => string };
    }).Capacitor;
    if (!cap || typeof cap.isNativePlatform !== 'function' || !cap.isNativePlatform()) return 'web';
    return typeof cap.getPlatform === 'function' ? cap.getPlatform() : 'android';
  } catch {
    return 'web';
  }
}

export function isNativeCapacitor(): boolean {
  return getCapacitorPlatform() !== 'web';
}

let channelsReady = false;

async function ensureReminderChannels(forceRecreate = false): Promise<void> {
  if (!isNativeCapacitor()) return;
  if (channelsReady && !forceRecreate) return;
  try {
    for (const oldId of LEGACY_CHANNELS) {
      try {
        await LocalNotifications.deleteChannel({ id: oldId });
      } catch {
        // Abaikan jika channel lama sudah tidak ada
      }
    }

    // Channel 1: Suara Notifikasi Bawaan HP (TANPA properti sound -> dijamin bunyi di semua Android)
    await LocalNotifications.createChannel({
      id: SYSTEM_CHANNEL_ID,
      name: 'Pengingat Tugas (Suara HP)',
      description: 'Notifikasi pengingat LifeOS Max memakai nada notifikasi bawaan HP',
      importance: 5, // HIGH: banner + suara + getar
      visibility: 1, // PUBLIC: tampil di layar kunci
      vibration: true,
      lights: true,
      lightColor: '#38BDF8',
    });

    // Channel 2: Nada Dering Kustom LifeOS Chime (res/raw/lifeos_chime.wav)
    await LocalNotifications.createChannel({
      id: CHIME_CHANNEL_ID,
      name: 'Pengingat Tugas (LifeOS Chime)',
      description: 'Notifikasi pengingat LifeOS Max memakai nada kustom lifeos_chime.wav',
      importance: 5,
      visibility: 1,
      vibration: true,
      lights: true,
      lightColor: '#38BDF8',
      sound: SOUND_FILE,
    });

    channelsReady = true;
  } catch {
    // Channel tidak diperlukan di iOS / web
  }
}

export async function requestNotificationPermission(): Promise<boolean> {
  if (!isNativeCapacitor()) return false;
  try {
    const perm = await LocalNotifications.requestPermissions();
    if (perm.display === 'granted') {
      await ensureReminderChannels(true);
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

export async function scheduleTaskReminder(task: {
  id: string;
  title: string;
  date: string;
  time: string;
  done: boolean;
}): Promise<boolean> {
  if (!isNativeCapacitor()) return false;
  const notifId = taskIdToNotifId(task.id);
  const platform = getCapacitorPlatform();
  const mode = getNotificationSoundMode();
  try {
    await LocalNotifications.cancel({ notifications: [{ id: notifId }] });
    if (task.done || !task.date || !task.time) return false;
    await ensureReminderChannels();
    const [year, month, day] = task.date.split('-').map(Number);
    const [hour, minute] = task.time.split(':').map(Number);
    const target = new Date(year, month - 1, day, hour, minute, 0);
    if (isNaN(target.getTime()) || target.getTime() <= Date.now()) return false;

    // Di Android 8+, suara dikontrol penuh oleh NotificationChannel.
    // Parameter `sound` pada objek notifikasi hanya dipakai di iOS.
    await LocalNotifications.schedule({
      notifications: [
        {
          id: notifId,
          title: 'Pengingat To-Do',
          body: task.title,
          channelId: getActiveChannelId(mode),
          smallIcon: SMALL_ICON,
          largeIcon: 'ic_launcher',
          ...(platform === 'ios' && mode === 'chime' ? { sound: SOUND_FILE } : {}),
          schedule: { at: target, allowWhileIdle: true },
        },
      ],
    });
    return true;
  } catch {
    return false;
  }
}

export async function syncAllTaskReminders(
  tasks: Array<{ id: string; title: string; date: string; time: string; done: boolean }>
): Promise<number> {
  if (!isNativeCapacitor()) return 0;
  try {
    const granted = await requestNotificationPermission();
    if (!granted) return 0;
    let scheduledCount = 0;
    for (const task of tasks) {
      const ok = await scheduleTaskReminder(task);
      if (ok) scheduledCount += 1;
    }
    return scheduledCount;
  } catch {
    return 0;
  }
}

export async function cancelTaskReminder(taskId: string): Promise<void> {
  if (!isNativeCapacitor()) return;
  try {
    await LocalNotifications.cancel({ notifications: [{ id: taskIdToNotifId(taskId) }] });
  } catch {
    // Silent fallback
  }
}

export async function sendTestNotification(
  appName: string,
  overrideMode?: NotificationSoundMode
): Promise<boolean> {
  if (!isNativeCapacitor()) return false;
  const platform = getCapacitorPlatform();
  const mode = overrideMode || getNotificationSoundMode();
  try {
    const granted = await requestNotificationPermission();
    if (!granted) return false;
    await ensureReminderChannels(true);
    await LocalNotifications.schedule({
      notifications: [
        {
          id: Math.floor(Date.now() % 2000000000) || 999999,
          title: appName || 'LifeOS Max',
          body:
            mode === 'system'
              ? 'Tes suara bawaan HP & getar aktif! Pengingat siap berbunyi.'
              : 'Tes nada kustom LifeOS Chime aktif! Pengingat siap berbunyi.',
          channelId: getActiveChannelId(mode),
          smallIcon: SMALL_ICON,
          largeIcon: 'ic_launcher',
          ...(platform === 'ios' && mode === 'chime' ? { sound: SOUND_FILE } : {}),
          schedule: { at: new Date(Date.now() + 3000), allowWhileIdle: true },
        },
      ],
    });
    return true;
  } catch {
    return false;
  }
}
