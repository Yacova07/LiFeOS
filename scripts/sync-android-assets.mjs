import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const androidDir = path.join(root, 'android');
const androidRes = path.join(androidDir, 'app', 'src', 'main', 'res');
const assetsRoot = path.join(root, 'android-assets');

if (!fs.existsSync(androidDir)) {
  console.log('[LifeOS Assets] Folder android/ belum ada — dilewati (mode web/Vercel aman).');
  process.exit(0);
}

const copies = [
  {
    src: path.join(assetsRoot, 'drawable', 'ic_stat_lifeos.xml'),
    dst: path.join(androidRes, 'drawable', 'ic_stat_lifeos.xml'),
    label: 'Ikon Notifikasi (ic_stat_lifeos.xml)',
  },
  {
    src: path.join(assetsRoot, 'raw', 'lifeos_chime.wav'),
    dst: path.join(androidRes, 'raw', 'lifeos_chime.wav'),
    label: 'Nada Dering Kustom (lifeos_chime.wav)',
  },
  {
    src: path.join(assetsRoot, 'values', 'ic_launcher_background.xml'),
    dst: path.join(androidRes, 'values', 'ic_launcher_background.xml'),
    label: 'Warna Background Ikon Adaptive',
  },
  {
    src: path.join(assetsRoot, 'mipmap-anydpi-v26', 'ic_launcher.xml'),
    dst: path.join(androidRes, 'mipmap-anydpi-v26', 'ic_launcher.xml'),
    label: 'Adaptive Icon XML (ic_launcher.xml)',
  },
  {
    src: path.join(assetsRoot, 'mipmap-anydpi-v26', 'ic_launcher_round.xml'),
    dst: path.join(androidRes, 'mipmap-anydpi-v26', 'ic_launcher_round.xml'),
    label: 'Adaptive Round Icon XML (ic_launcher_round.xml)',
  },
];

const mipmaps = ['mipmap-mdpi', 'mipmap-hdpi', 'mipmap-xhdpi', 'mipmap-xxhdpi', 'mipmap-xxxhdpi'];
const iconFiles = ['ic_launcher.png', 'ic_launcher_round.png', 'ic_launcher_foreground.png'];
for (const folder of mipmaps) {
  for (const file of iconFiles) {
    copies.push({
      src: path.join(assetsRoot, folder, file),
      dst: path.join(androidRes, folder, file),
      label: `${folder}/${file}`,
    });
  }
}

let copiedCount = 0;
for (const item of copies) {
  if (!fs.existsSync(item.src)) {
    console.warn(`[LifeOS Assets] Sumber tidak ditemukan: ${item.src}`);
    continue;
  }
  fs.mkdirSync(path.dirname(item.dst), { recursive: true });
  fs.copyFileSync(item.src, item.dst);
  copiedCount++;
}
console.log(`[LifeOS Assets] Tersalin ${copiedCount}/${copies.length} file aset & ikon Android (.apk)!`);
