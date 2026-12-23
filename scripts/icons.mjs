// יצירת אייקוני PWA ללא תלויות – מקודד PNG ידנית דרך node:zlib.
// עיצוב: רקע כהה מעוגל, טבעת "דונאט" לבנה עם פלח Emerald (אחוזציה מצטברת).
// שימוש: node scripts/icons.mjs

import { deflateSync } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const outDir = join(dirname(fileURLToPath(import.meta.url)), '..', 'web', 'public', 'icons');
mkdirSync(outDir, { recursive: true });

// ---------- PNG encoder minimal ----------

const CRC_TABLE = new Uint32Array(256).map((_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

function crc32(buf) {
  let c = 0xffffffff;
  for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}

function encodePng(width, height, rgba) {
  const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // color type RGBA
  // 10..12: compression/filter/interlace = 0

  // scanlines עם filter byte 0
  const raw = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (width * 4 + 1)] = 0;
    rgba.copy(raw, y * (width * 4 + 1) + 1, y * width * 4, (y + 1) * width * 4);
  }

  return Buffer.concat([
    sig,
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

// ---------- ציור האייקון ----------

const BG = [15, 23, 42, 255]; // #0f172a
const RING = [248, 250, 252, 255]; // לבן-כסול
const SLICE = [16, 185, 129, 255]; // emerald

function inRoundedRect(x, y, size, radius) {
  const dx = Math.max(radius - x, x - (size - radius), 0);
  const dy = Math.max(radius - y, y - (size - radius), 0);
  return dx * dx + dy * dy <= radius * radius;
}

/**
 * @param size גודל בקובץ
 * @param opts.maskable אייקון maskable – רקע מלא ללא פינות מעוגלות
 * @param opts.ringScale גודל הטבעת ביחס לגודל הקובץ
 */
function drawIcon(size, { maskable = false, ringScale = 0.3 } = {}) {
  const buf = Buffer.alloc(size * size * 4);
  const cx = size / 2;
  const cy = size / 2;
  const outer = size * ringScale;
  const inner = size * (ringScale * 0.56);
  const corner = maskable ? 0 : size * 0.22;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 4;
      let [r, g, b, a] = BG;

      if (maskable || inRoundedRect(x, y, size, corner)) {
        const d = Math.hypot(x - cx + 0.5, y - cy + 0.5);
        if (d >= inner && d <= outer) {
          // זווית מלמעלה, עם כיוון השעון
          const ang = (Math.atan2(y - cy + 0.5, x - cx + 0.5) + Math.PI / 2 + Math.PI * 2) % (Math.PI * 2);
          const t = ang / (Math.PI * 2);
          [r, g, b] = t < 0.3 ? SLICE : RING;
          a = 255;
        }
      } else {
        a = 0;
      }
      buf[i] = r;
      buf[i + 1] = g;
      buf[i + 2] = b;
      buf[i + 3] = a;
    }
  }
  return encodePng(size, size, buf);
}

writeFileSync(join(outDir, 'icon-192.png'), drawIcon(192));
writeFileSync(join(outDir, 'icon-512.png'), drawIcon(512));
writeFileSync(join(outDir, 'icon-maskable-512.png'), drawIcon(512, { maskable: true }));
writeFileSync(join(outDir, 'apple-touch-icon.png'), drawIcon(180, { maskable: true }));

// SVG לאייקון דפדפן
writeFileSync(
  join(outDir, 'icon.svg'),
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <rect width="64" height="64" rx="14" fill="#0f172a"/>
  <circle cx="32" cy="32" r="17" fill="none" stroke="#f8fafc" stroke-width="9"/>
  <circle cx="32" cy="32" r="17" fill="none" stroke="#10b981" stroke-width="9" stroke-dasharray="32 75" transform="rotate(-90 32 32)"/>
</svg>
`,
);

console.log('✅ אייקונים נוצרו ב-web/public/icons/:');
console.log('   icon-192.png, icon-512.png, icon-maskable-512.png, apple-touch-icon.png, icon.svg');