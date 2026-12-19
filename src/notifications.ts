import { LocalNotifications } from '@capacitor/local-notifications';

const CHANNEL_ID = 'nilote_reminders_custom_v2';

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

// Membuat channel notifikasi prioritas tinggi (suara nada dering + getar otomatis mengikuti mode HP)
async function ensureReminderChannel(): Promise<void> {
  if (!isNativeCapacitor()) return;
  try {
    await LocalNotifications.createChannel({
      id: CHANNEL_ID,
      name: 'Pengingat Tugas',
      description: 'Notifikasi pengingat to-do dengan suara dan getaran sesuai mode HP',
      importance: 5, // HIGH: muncul banner, suara & getaran mengikuti profil dering/getar/diam HP
      visibility: 1, // PUBLIC: tampil di layar kunci
      vibration: true,
      lights: true,
      lightColor: '#38BDF8',
      sound: 'nilote_chime.wav',
    });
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
          sound: 'nilote_chime.wav',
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
    await ensureReminderChannel();
    await LocalNotifications.schedule({
      notifications: [
        {
          id: 999999,
          title: appName || 'Nilote Max',
          body: 'Notifikasi suara, getar & ikon kustom aktif! Siap mengingatkan tugasmu.',
          channelId: CHANNEL_ID,
          smallIcon: 'ic_stat_nilote',
          largeIcon: 'ic_launcher',
          sound: 'nilote_chime.wav',
          schedule: { at: new Date(Date.now() + 3000), allowWhileIdle: true },
        },
      ],
    });
    return true;
  } catch {
    return false;
  }
}
