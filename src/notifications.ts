import { LocalNotifications } from '@capacitor/local-notifications';

// Bump channel ID agar Android 8+ (yang mengunci setting suara channel lama)
// membuat channel BARU yang benar-benar terikat ke file audio di res/raw/nilote_chime.wav
const CHANNEL_ID = 'lifeos_reminders_sound_v3';
const LEGACY_CHANNELS = ['nilote_reminders_custom_v2', 'default'];
const SOUND_FILE = 'nilote_chime.wav';

// Helper mengubah string ID tugas menjadi integer positif 32-bit (wajib di Android)
export function taskIdToNotifId(taskId: string): number {
  let hash = 0;
  for (let i = 0; i < taskId.length; i++) {
    hash = (hash * 31 + taskId.charCodeAt(i)) | 0;
  }
  return Math.abs(hash % 2147483000) || 1;
}

function isNativeCapacitor(): boolean {
  try {
    const cap = (window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor;
    return Boolean(cap && typeof cap.isNativePlatform === 'function' && cap.isNativePlatform());
  } catch {
    return false;
  }
}

let channelReady = false;

// Membuat channel notifikasi prioritas tinggi dengan suara nada dering kustom + getaran
async function ensureReminderChannel(): Promise<void> {
  if (!isNativeCapacitor() || channelReady) return;
  try {
    for (const oldId of LEGACY_CHANNELS) {
      if (oldId !== 'default') {
        try {
          await LocalNotifications.deleteChannel({ id: oldId });
        } catch {
          // Abaikan jika channel lama sudah tidak ada
        }
      }
    }
    await LocalNotifications.createChannel({
      id: CHANNEL_ID,
      name: 'Pengingat Tugas (Nada Dering)',
      description: 'Notifikasi pengingat to-do dengan nada dering kustom dan getaran',
      importance: 5, // HIGH: muncul banner, bunyi nada dering & getar mengikuti profil HP
      visibility: 1, // PUBLIC: tampil di layar kunci
      vibration: true,
      lights: true,
      lightColor: '#38BDF8',
      sound: SOUND_FILE,
    });
    channelReady = true;
  } catch {
    // Channel tidak diperlukan di iOS / web
  }
}

export async function requestNotificationPermission(): Promise<boolean> {
  if (!isNativeCapacitor()) return false;
  try {
    const perm = await LocalNotifications.requestPermissions();
    if (perm.display === 'granted') {
      await ensureReminderChannel();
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
  if (!isNativeCapacitor() || task.done || !task.date || !task.time) return false;
  try {
    await ensureReminderChannel();
    const [year, month, day] = task.date.split('-').map(Number);
    const [hour, minute] = task.time.split(':').map(Number);
    const target = new Date(year, month - 1, day, hour, minute, 0);
    if (isNaN(target.getTime()) || target.getTime() <= Date.now()) return false;

    const notifId = taskIdToNotifId(task.id);
    await LocalNotifications.cancel({ notifications: [{ id: notifId }] });
    await LocalNotifications.schedule({
      notifications: [
        {
          id: notifId,
          title: 'Pengingat To-Do',
          body: task.title,
          channelId: CHANNEL_ID,
          smallIcon: 'ic_stat_nilote',
          largeIcon: 'ic_launcher',
          sound: SOUND_FILE,
          schedule: { at: target, allowWhileIdle: true },
        },
      ],
    });
    return true;
  } catch {
    return false;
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

export async function sendTestNotification(appName: string): Promise<boolean> {
  if (!isNativeCapacitor()) return false;
  try {
    const granted = await requestNotificationPermission();
    if (!granted) return false;
    // Paksa cek ulang channel agar suara langsung aktif setelah update
    channelReady = false;
    await ensureReminderChannel();
    await LocalNotifications.schedule({
      notifications: [
        {
          id: 999999,
          title: appName || 'LifeOS Max',
          body: 'Tes nada dering & getar aktif! Pengingat tugasmu siap berbunyi.',
          channelId: CHANNEL_ID,
          smallIcon: 'ic_stat_nilote',
          largeIcon: 'ic_launcher',
          sound: SOUND_FILE,
          schedule: { at: new Date(Date.now() + 3000), allowWhileIdle: true },
        },
      ],
    });
    return true;
  } catch {
    return false;
  }
}
