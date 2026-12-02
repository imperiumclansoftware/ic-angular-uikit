/** Couleur OKLCH : clarté 0–1, chroma ≥ 0, teinte en degrés. */
export interface UiOklch {
  l: number;
  c: number;
  h: number;
}

/** Couleur RVB 0–255. */
export interface UiRgb {
  r: number;
  g: number;
  b: number;
}

/** Lit `#rgb` ou `#rrggbb` ; `null` si invalide. */
export function parseHex(value: string | null | undefined): UiRgb | null {
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec((value ?? '').trim());
  if (!m) return null;
  const hex = m[1].length === 3 ? [...m[1]].map((c) => c + c).join('') : m[1];
  return { r: parseInt(hex.slice(0, 2), 16), g: parseInt(hex.slice(2, 4), 16), b: parseInt(hex.slice(4, 6), 16) };
}

/** Écrit `#rrggbb`. */
export function toHex({ r, g, b }: UiRgb): string {
  const h = (v: number) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, '0');
  return `#${h(r)}${h(g)}${h(b)}`;
}

/** Normalise une couleur hexadécimale (`#ABC` → `#aabbcc`) ; `null` si invalide. */
export function normalizeHex(value: string | null | undefined): string | null {
  const rgb = parseHex(value);
  return rgb ? toHex(rgb) : null;
}

const toLinear = (v: number) => {
  const c = v / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
};
const fromLinear = (v: number) => 255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055);

/** RVB → OKLCH. */
export function rgbToOklch({ r, g, b }: UiRgb): UiOklch {
  const [lr, lg, lb] = [toLinear(r), toLinear(g), toLinear(b)];
  const l = Math.cbrt(0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb);
  const m = Math.cbrt(0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb);
  const s = Math.cbrt(0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb);
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  const h = (Math.atan2(B, A) * 180) / Math.PI;
  return { l: L, c: Math.hypot(A, B), h: h < 0 ? h + 360 : h };
}

function oklchToLinear({ l, c, h }: UiOklch): [number, number, number] {
  const a = c * Math.cos((h * Math.PI) / 180);
  const b = c * Math.sin((h * Math.PI) / 180);
  const l_ = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m_ = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s_ = (l - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l_ - 3.3077115913 * m_ + 0.2309699292 * s_,
    -1.2684380046 * l_ + 2.6097574011 * m_ - 0.3413193965 * s_,
    -0.0041960863 * l_ - 0.7034186147 * m_ + 1.707614701 * s_,
  ];
}

/** OKLCH → RVB, chroma réduite jusqu'à rentrer dans l'espace sRGB (la teinte et la clarté sont conservées). */
export function oklchToRgb(color: UiOklch): UiRgb {
  const inGamut = (rgb: [number, number, number]) => rgb.every((v) => v >= -1e-4 && v <= 1 + 1e-4);
  let lin = oklchToLinear(color);
  if (!inGamut(lin)) {
    let lo = 0;
    let hi = color.c;
    for (let i = 0; i < 24; i++) {
      const mid = (lo + hi) / 2;
      if (inGamut(oklchToLinear({ ...color, c: mid }))) lo = mid;
      else hi = mid;
    }
    lin = oklchToLinear({ ...color, c: lo });
  }
  return { r: fromLinear(Math.min(1, Math.max(0, lin[0]))), g: fromLinear(Math.min(1, Math.max(0, lin[1]))), b: fromLinear(Math.min(1, Math.max(0, lin[2]))) };
}

/** Hex → OKLCH. */
export function hexToOklch(hex: string): UiOklch {
  return rgbToOklch(parseHex(hex) ?? { r: 0, g: 0, b: 0 });
}

/** OKLCH → hex. */
export function oklchToHex(color: UiOklch): string {
  return toHex(oklchToRgb({ l: Math.min(1, Math.max(0, color.l)), c: Math.max(0, color.c), h: color.h }));
}

/** Luminance relative WCAG. */
export function luminance(hex: string): number {
  const { r, g, b } = parseHex(hex) ?? { r: 0, g: 0, b: 0 };
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

/** Rapport de contraste WCAG (1 à 21). */
export function contrastRatio(a: string, b: string): number {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

/** Couleur `fg` posée avec l'opacité `alpha` sur `bg` (résultat opaque, pour mesurer un contraste). */
export function blend(fg: string, alpha: number, bg: string): string {
  const f = parseHex(fg) ?? { r: 0, g: 0, b: 0 };
  const k = parseHex(bg) ?? { r: 0, g: 0, b: 0 };
  return toHex({ r: f.r * alpha + k.r * (1 - alpha), g: f.g * alpha + k.g * (1 - alpha), b: f.b * alpha + k.b * (1 - alpha) });
}

/** `rgb(r g b / alpha)` d'une couleur hexadécimale. */
export function rgba(hex: string, alpha: number): string {
  const { r, g, b } = parseHex(hex) ?? { r: 0, g: 0, b: 0 };
  return `rgb(${r} ${g} ${b} / ${alpha})`;
}

/**
 * Ajuste la clarté (teinte et chroma conservées) jusqu'à un contraste d'au moins `target` avec chacun des fonds,
 * en assombrissant (`darker`) ou en éclaircissant (`lighter`). Renvoie la couleur la plus proche de l'originale.
 */
export function fitContrast(hex: string, backgrounds: readonly string[], target: number, direction: 'darker' | 'lighter'): string {
  const ok = (c: string) => backgrounds.every((bg) => contrastRatio(c, bg) >= target);
  if (ok(hex)) return hex;
  const base = hexToOklch(hex);
  for (let step = 1; step <= 200; step++) {
    const l = base.l + (direction === 'darker' ? -step : step) * 0.005;
    if (l < 0 || l > 1) break;
    const candidate = oklchToHex({ ...base, l });
    if (ok(candidate)) return candidate;
  }
  return direction === 'darker' ? '#000000' : '#ffffff';
}

/** Couleur avec une autre clarté (et éventuellement une chroma plafonnée). */
export function withLightness(hex: string, l: number, maxChroma = Infinity): string {
  const c = hexToOklch(hex);
  return oklchToHex({ l, c: Math.min(c.c, maxChroma), h: c.h });
}

/** Distance perceptive approximative (OKLab ×100) entre deux couleurs. */
export function colorDistance(a: string, b: string): number {
  const x = hexToOklch(a);
  const y = hexToOklch(b);
  const ax = x.c * Math.cos((x.h * Math.PI) / 180);
  const bx = x.c * Math.sin((x.h * Math.PI) / 180);
  const ay = y.c * Math.cos((y.h * Math.PI) / 180);
  const by = y.c * Math.sin((y.h * Math.PI) / 180);
  return Math.hypot(x.l - y.l, ax - ay, bx - by) * 100;
}
