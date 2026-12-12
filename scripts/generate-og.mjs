/**
 * Renders the Open Graph cover (1200×630) from an inline SVG using sharp.
 * Run with `node scripts/generate-og.mjs` after changing brand copy.
 */
import sharp from 'sharp';
import { mkdir } from 'node:fs/promises';

const svg = `
<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#0a2266"/>
      <stop offset="0.55" stop-color="#16327c"/>
      <stop offset="1" stop-color="#1b3d93"/>
    </linearGradient>
    <radialGradient id="glow" cx="0.82" cy="0.18" r="0.55">
      <stop offset="0" stop-color="#fd6c19" stop-opacity="0.45"/>
      <stop offset="1" stop-color="#fd6c19" stop-opacity="0"/>
    </radialGradient>
    <pattern id="grid" width="56" height="56" patternUnits="userSpaceOnUse">
      <path d="M56 0H0V56" fill="none" stroke="#ffffff" stroke-opacity="0.06" stroke-width="1"/>
    </pattern>
  </defs>
  <rect width="1200" height="630" fill="url(#bg)"/>
  <rect width="1200" height="630" fill="url(#grid)"/>
  <rect width="1200" height="630" fill="url(#glow)"/>

  <g transform="translate(88 78)">
    <rect width="96" height="96" rx="20" fill="#ffffff"/>
    <g transform="translate(26 24)">
      <path d="M2 8h34l-4 9H22L14 46H4l8-20H0l2-9Z" fill="#16327C"/>
      <path d="M2 46l14-10-2 10H2Z" fill="#E65C00"/>
      <rect x="2" y="49" width="40" height="5" rx="1" fill="#111111"/>
    </g>
  </g>

  <text x="208" y="128" fill="#ffffff" font-family="Arial, Helvetica, sans-serif" font-size="40" font-weight="700">TLR Express</text>
  <text x="208" y="168" fill="#c9d4f7" font-family="Arial, Helvetica, sans-serif" font-size="24">Transporte de Carga Pesada</text>

  <text x="88" y="322" fill="#ffffff" font-family="Arial, Helvetica, sans-serif" font-size="64" font-weight="800">Transporte de carga en Perú</text>
  <text x="88" y="382" fill="#dbe3f8" font-family="Arial, Helvetica, sans-serif" font-size="32">Carga pesada, almacenaje y distribución desde</text>
  <text x="88" y="424" fill="#dbe3f8" font-family="Arial, Helvetica, sans-serif" font-size="32">Callao y La Victoria hacia todo el país.</text>

  <rect x="88" y="490" width="270" height="60" rx="10" fill="#fd6c19"/>
  <text x="223" y="529" fill="#ffffff" font-family="Arial, Helvetica, sans-serif" font-size="26" font-weight="700" text-anchor="middle">Entrega a tiempo</text>

  <text x="390" y="529" fill="#c9d4f7" font-family="Arial, Helvetica, sans-serif" font-size="26">tlrexpress.pe</text>
</svg>
`;

await mkdir('public/img', { recursive: true });
await sharp(Buffer.from(svg)).png({ compressionLevel: 9 }).toFile('public/img/og-default.png');
console.log('Wrote public/img/og-default.png');
