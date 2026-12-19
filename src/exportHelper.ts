import { Directory, Encoding, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';

function isNativeCapacitor(): boolean {
  try {
    const cap = (window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor;
    return Boolean(cap && typeof cap.isNativePlatform === 'function' && cap.isNativePlatform());
  } catch {
    return false;
  }
}

/**
 * Menyimpan & membagikan file JSON / CSV:
 * - Di HP (APK Android / iOS Capacitor): menyimpan ke Cache lalu membuka Share Sheet bawaan HP
 *   agar user bebas menyimpan ke Files/Downloads, Google Drive, atau WhatsApp.
 * - Di Browser (Chrome/Safari): langsung mengunduh ke folder Downloads.
 */
export async function exportFileSmart(
  content: string,
  filename: string,
  mime: string
): Promise<'shared' | 'downloaded' | 'failed'> {
  if (isNativeCapacitor()) {
    try {
      const saved = await Filesystem.writeFile({
        path: filename,
        data: content,
        directory: Directory.Cache,
        encoding: Encoding.UTF8,
      });
      await Share.share({
        title: filename,
        text: `File export dari aplikasi: ${filename}`,
        url: saved.uri,
        dialogTitle: 'Simpan atau Bagikan Backup',
      });
      return 'shared';
    } catch {
      return 'failed';
    }
  }

  try {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    return 'downloaded';
  } catch {
    return 'failed';
  }
}
