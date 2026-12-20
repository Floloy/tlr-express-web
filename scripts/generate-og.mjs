/**
 * Renders the Open Graph cover (1200×630) from an inline SVG + official logo using sharp.
 * Run with `node scripts/generate-og.mjs` after changing brand copy.
 */
import sharp from 'sharp';
import { mkdir } from 'node:fs/promises';

const logoBuf = await sharp('public/img/LOGO-TLR-HORIZONTAL.png')
  .resize({ height: 68 })
  .png()
  .toBuffer();
const logoMeta = await sharp(logoBuf).metadata();
const plaqueWidth = (logoMeta.width ?? 156) + 48;
const plaqueHeight = (logoMeta.height ?? 68) + 32;

const svg = `
<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#0126b3"/>
      <stop offset="0.6" stop-color="#0a248c"/>
      <stop offset="1" stop-color="#0d1e63"/>
    </linearGradient>
    <radialGradient id="glow" cx="0.82" cy="0.18" r="0.52">
      <stop offset="0" stop-color="#ffb02e" stop-opacity="0.24"/>
      <stop offset="1" stop-color="#ffb02e" stop-opacity="0"/>
    </radialGradient>
    <pattern id="grid" width="56" height="56" patternUnits="userSpaceOnUse">
      <path d="M56 0H0V56" fill="none" stroke="#ffffff" stroke-opacity="0.06" stroke-width="1"/>
    </pattern>
  </defs>
  <rect width="1200" height="630" fill="url(#bg)"/>
  <rect width="1200" height="630" fill="url(#grid)"/>
  <rect width="1200" height="630" fill="url(#glow)"/>

  <rect x="88" y="74" width="${plaqueWidth}" height="${plaqueHeight}" rx="16" fill="#ffffff"/>

  <text x="88" y="302" fill="#ffffff" font-family="Arial, Helvetica, sans-serif" font-size="56" font-weight="800">Transporte de carga en Lima y Trujillo</text>
  <text x="88" y="366" fill="#dbe3f8" font-family="Arial, Helvetica, sans-serif" font-size="31">Carga general, paquetería, encomiendas, mudanzas</text>
  <text x="88" y="408" fill="#dbe3f8" font-family="Arial, Helvetica, sans-serif" font-size="31">y almacenaje en Lima y Trujillo.</text>

  <rect x="88" y="484" width="270" height="62" rx="10" fill="#ffb02e"/>
  <text x="223" y="524" fill="#102b67" font-family="Arial, Helvetica, sans-serif" font-size="25" font-weight="700" text-anchor="middle">Entrega a tiempo</text>

  <text x="392" y="524" fill="#b9ccff" font-family="Arial, Helvetica, sans-serif" font-size="26">tlrexpress.pe</text>
</svg>
`;

await mkdir('public/img', { recursive: true });
await sharp(Buffer.from(svg))
  .composite([{ input: logoBuf, left: 112, top: 90 }])
  .png({ compressionLevel: 9 })
  .toFile('public/img/og-default.png');
console.log('Wrote public/img/og-default.png');
