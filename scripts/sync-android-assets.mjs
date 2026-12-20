import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const androidRes = path.join(root, 'android', 'app', 'src', 'main', 'res');

if (!fs.existsSync(path.join(root, 'android'))) {
  console.log('[LifeOS Assets] Folder android/ belum ada — dilewati (mode web/Vercel aman).');
  process.exit(0);
}

const copies = [
  {
    src: path.join(root, 'android-assets', 'drawable', 'ic_stat_lifeos.xml'),
    dst: path.join(androidRes, 'drawable', 'ic_stat_lifeos.xml'),
    label: 'Ikon Notifikasi (ic_stat_lifeos.xml)',
  },
  {
    src: path.join(root, 'android-assets', 'raw', 'lifeos_chime.wav'),
    dst: path.join(androidRes, 'raw', 'lifeos_chime.wav'),
    label: 'Nada Dering Kustom (lifeos_chime.wav)',
  },
];

for (const item of copies) {
  if (!fs.existsSync(item.src)) {
    console.warn(`[LifeOS Assets] ⚠️ Sumber tidak ditemukan: ${item.src}`);
    continue;
  }
  fs.mkdirSync(path.dirname(item.dst), { recursive: true });
  fs.copyFileSync(item.src, item.dst);
  console.log(`[LifeOS Assets] ✅ Tersalin: ${item.label}`);
}
