import { STORAGE_URL } from './constants';
import defaultLogo from '../../assets/images/logo_supermapache.png';

/**
 * Identidad visual del negocio: paletas de color, caché local y logo para PDF.
 * Las paletas se aplican como variables CSS (--color-primary-500 = "168 85 247")
 * que Tailwind consume en tailwind.config.js, así todas las clases primary-* y
 * secondary-* cambian sin tocar los componentes.
 */

export const DEFAULT_LOGO = defaultLogo;
export const SHADES = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900];

export const DEFAULT_CONFIG = {
  nombreNegocio: 'SuperMapache',
  ruc: null,
  direccion: null,
  telefono: null,
  correo: null,
  logoUrl: null,
  colorPrimario: '#9333ea',
  colorSecundario: '#4f46e5',
};

// Gamas originales del sistema: se usan tal cual cuando el color es el predeterminado.
const DEFAULT_PALETTES = {
  '#9333ea': {
    50: '#faf5ff', 100: '#f3e8ff', 200: '#e9d5ff', 300: '#d8b4fe', 400: '#c084fc',
    500: '#a855f7', 600: '#9333ea', 700: '#7e22ce', 800: '#812dc6', 900: '#7833ae',
  },
  '#4f46e5': {
    50: '#eef2ff', 100: '#e0e7ff', 200: '#c7d2fe', 300: '#a5b4fc', 400: '#818cf8',
    500: '#6366f1', 600: '#4f46e5', 700: '#4338ca', 800: '#3730a3', 900: '#312e81',
  },
};

// Cuánto se mezcla el color base con blanco (tonos claros) o negro (tonos oscuros).
const TINTS = { 50: 0.95, 100: 0.9, 200: 0.75, 300: 0.6, 400: 0.4, 500: 0.2 };
const SHADOWS = { 700: 0.15, 800: 0.3, 900: 0.45 };

export const isHexColor = (value) => /^#[0-9a-fA-F]{6}$/.test(value || '');

export const hexToRgb = (hex) => {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};

const rgbToHex = (rgb) => '#' + rgb.map((c) => Math.round(c).toString(16).padStart(2, '0')).join('');
const mix = (rgb, target, weight) => rgb.map((c, i) => c + (target[i] - c) * weight);

/** Genera los tonos 50–900 tomando el color elegido como tono 600. */
export const generatePalette = (hex) => {
  const base = (isHexColor(hex) ? hex : DEFAULT_CONFIG.colorPrimario).toLowerCase();
  if (DEFAULT_PALETTES[base]) return DEFAULT_PALETTES[base];

  const rgb = hexToRgb(base);
  const palette = { 600: base };
  Object.entries(TINTS).forEach(([shade, w]) => { palette[shade] = rgbToHex(mix(rgb, [255, 255, 255], w)); });
  Object.entries(SHADOWS).forEach(([shade, w]) => { palette[shade] = rgbToHex(mix(rgb, [0, 0, 0], w)); });
  return palette;
};

const luminance = (hex) => {
  const [r, g, b] = hexToRgb(hex).map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

/** Contraste del color contra texto blanco (los botones usan texto blanco). */
export const contrastWithWhite = (hex) => (isHexColor(hex) ? 1.05 / (luminance(hex) + 0.05) : 21);

/**
 * Cuánto negro (0–0.6) hay que superponer al degradado de marca para que el texto blanco
 * se lea. Con los colores predeterminados es 0; solo actúa con colores muy claros.
 */
const shadeForWhiteText = (hexes) => {
  let shade = 0;
  const legible = (hex) => contrastWithWhite(rgbToHex(mix(hexToRgb(hex), [0, 0, 0], shade))) >= 3.7;
  while (shade < 0.6 && !hexes.every(legible)) shade += 0.05;
  return shade;
};

export const resolveLogoSrc = (logoUrl) => (logoUrl ? `${STORAGE_URL}${logoUrl}` : DEFAULT_LOGO);

/** Aplica colores, título de la pestaña y favicon al documento. */
export const applyBranding = (config) => {
  const root = document.documentElement;
  const palettes = {
    primary: generatePalette(config.colorPrimario),
    secondary: generatePalette(config.colorSecundario),
  };

  Object.entries(palettes).forEach(([name, palette]) => {
    SHADES.forEach((shade) => {
      root.style.setProperty(`--color-${name}-${shade}`, hexToRgb(palette[shade]).join(' '));
    });
  });

  root.style.setProperty('--brand-shade', shadeForWhiteText([palettes.primary[600], palettes.secondary[600]]).toFixed(2));

  if (config.nombreNegocio) document.title = config.nombreNegocio;

  const favicon = document.querySelector("link[rel='icon']");
  if (favicon) favicon.href = config.logoUrl ? resolveLogoSrc(config.logoUrl) : '/favicon.png';

  return palettes;
};

// ── Caché local: evita ver los colores por defecto un instante al recargar ──
const CACHE_KEY = 'configuracion';

export const readCachedConfig = () => {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    return raw ? { ...DEFAULT_CONFIG, ...JSON.parse(raw) } : null;
  } catch {
    return null;
  }
};

export const writeCachedConfig = (config) => {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(config));
  } catch {
    /* almacenamiento no disponible: solo se pierde la caché */
  }
};

// ── Logo para PDF ──
const pdfLogoCache = new Map();

/**
 * Convierte el logo a PNG (dataURL) para jsPDF, sin importar si es PNG, JPG o WebP.
 * Devuelve null si no se puede cargar, para que el PDF se genere igual sin logo.
 */
export const loadLogoForPdf = async (src) => {
  if (!src) return null;
  if (pdfLogoCache.has(src)) return pdfLogoCache.get(src);

  try {
    const blob = await (await fetch(src, { mode: 'cors' })).blob();
    const bitmap = await createImageBitmap(blob);
    const canvas = document.createElement('canvas');
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    canvas.getContext('2d').drawImage(bitmap, 0, 0);
    const result = { dataUrl: canvas.toDataURL('image/png'), width: bitmap.width, height: bitmap.height };
    pdfLogoCache.set(src, result);
    return result;
  } catch {
    return null;
  }
};

/** Dibuja el logo en el PDF ajustado a una caja de maxW × maxH mm. Devuelve el ancho usado. */
export const drawPdfLogo = (doc, logo, x, y, maxW, maxH) => {
  if (!logo) return 0;
  const scale = Math.min(maxW / logo.width, maxH / logo.height);
  const w = logo.width * scale;
  const h = logo.height * scale;
  doc.addImage(logo.dataUrl, 'PNG', x, y + (maxH - h) / 2, w, h);
  return w;
};

/** Color en formato [r, g, b] para jsPDF (setFillColor / setTextColor). */
export const pdfColor = (hex) => hexToRgb(isHexColor(hex) ? hex : DEFAULT_CONFIG.colorPrimario);
