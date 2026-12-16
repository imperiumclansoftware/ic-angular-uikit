import { UiChartType, chartColor, chartOnColor, foldSlices, niceTicks } from './chart-model';

/** Couleur CSS (`#hex`, `var(--…)`…). */
type Paint = string;

/** Forme élémentaire : dessinée en SVG à l'écran et sur un canvas à l'export (une seule géométrie). */
export type UiChartShape =
  | { kind: 'path'; d: string; fill?: Paint; stroke?: Paint; strokeWidth?: number; opacity?: number; cap?: 'round' | 'butt' }
  | { kind: 'line'; x1: number; y1: number; x2: number; y2: number; stroke: Paint; strokeWidth: number }
  | { kind: 'circle'; cx: number; cy: number; r: number; fill: Paint; stroke?: Paint; strokeWidth?: number }
  | { kind: 'text'; x: number; y: number; text: string; fill: Paint; anchor: 'start' | 'middle' | 'end'; size: number; weight?: number; middle?: boolean };

/** Zone de survol d'une catégorie / part (plus grande que la forme). */
export interface UiChartHit {
  index: number;
  /** Rectangle (barres, lignes) ou chemin (parts). */
  rect?: { x: number; y: number; w: number; h: number };
  d?: string;
  /** Point d'ancrage de l'infobulle. */
  anchor: { x: number; y: number };
}

/** Résultat du calcul : formes, zones de survol, catégories effectivement affichées. */
export interface UiChartScene {
  shapes: UiChartShape[];
  hits: UiChartHit[];
  /** Catégories affichées (après regroupement « Autres » pour les parts). */
  labels: string[];
  /** Valeurs par série affichée (après regroupement). */
  series: { name: string; index: number; values: (number | null)[] }[];
}

/** Entrée du calcul de scène. */
export interface UiChartSceneInput {
  type: UiChartType;
  width: number;
  height: number;
  labels: readonly string[];
  /** Séries visibles, avec leur rang d'origine (la couleur suit la série, pas sa position). */
  series: readonly { name: string; index: number; values: readonly (number | null)[] }[];
  stacked?: boolean;
  horizontal?: boolean;
  /** Valeurs écrites sur les barres. */
  showValues?: boolean;
  format: (value: number) => string;
  /** Format des graduations (défaut : `format`) ; sans unité pour alléger l'axe. */
  tickFormat?: (value: number) => string;
  /** Parts au plus (camembert, anneau). */
  maxSlices?: number;
  otherLabel?: string;
  /** Catégorie survolée / active. */
  active?: number | null;
  /** Texte au centre de l'anneau (défaut : total). */
  centerLabel?: string;
}

const GRID: Paint = 'var(--ui-color-border)';
const AXIS: Paint = 'var(--ui-color-border-strong)';
const INK: Paint = 'var(--ui-color-text)';
const MUTED: Paint = 'var(--ui-color-text-muted)';
const SURFACE: Paint = 'var(--ui-color-surface)';
const HOVER: Paint = 'var(--ui-color-hover)';
const FONT = 12;

/** Largeur approximative d'un texte (pas de mesure DOM : même résultat à l'écran et à l'export). */
export function textWidth(text: string, size = FONT): number {
  return text.length * size * 0.56;
}

function truncate(text: string, max: number, size = FONT): string {
  if (textWidth(text, size) <= max) return text;
  const chars = Math.max(1, Math.floor(max / (size * 0.56)) - 1);
  return text.slice(0, chars) + '…';
}

const f = (n: number) => Math.round(n * 100) / 100;

/** Barre verticale : bout arrondi (4 px) côté valeur, carré côté base. */
function vBar(x: number, w: number, base: number, end: number, round: boolean): string {
  const up = end <= base;
  const h = Math.abs(base - end);
  const r = round ? Math.min(4, w / 2, h) : 0;
  if (up) return `M${f(x)},${f(base)}V${f(end + r)}Q${f(x)},${f(end)} ${f(x + r)},${f(end)}H${f(x + w - r)}Q${f(x + w)},${f(end)} ${f(x + w)},${f(end + r)}V${f(base)}Z`;
  return `M${f(x)},${f(base)}V${f(end - r)}Q${f(x)},${f(end)} ${f(x + r)},${f(end)}H${f(x + w - r)}Q${f(x + w)},${f(end)} ${f(x + w)},${f(end - r)}V${f(base)}Z`;
}

/** Barre horizontale : bout arrondi côté valeur. */
function hBar(y: number, h: number, base: number, end: number, round: boolean): string {
  const right = end >= base;
  const w = Math.abs(end - base);
  const r = round ? Math.min(4, h / 2, w) : 0;
  if (right) return `M${f(base)},${f(y)}H${f(end - r)}Q${f(end)},${f(y)} ${f(end)},${f(y + r)}V${f(y + h - r)}Q${f(end)},${f(y + h)} ${f(end - r)},${f(y + h)}H${f(base)}Z`;
  return `M${f(base)},${f(y)}H${f(end + r)}Q${f(end)},${f(y)} ${f(end)},${f(y + r)}V${f(y + h - r)}Q${f(end)},${f(y + h)} ${f(end + r)},${f(y + h)}H${f(base)}Z`;
}

/** Calcule la scène d'un graphique. */
export function buildChartScene(input: UiChartSceneInput): UiChartScene {
  if (input.type === 'pie' || input.type === 'donut') return pieScene(input);
  return cartesianScene(input);
}

// ---------------------------------------------------------------------------------------------------------------
// Parts

function arc(cx: number, cy: number, r: number, r0: number, a0: number, a1: number): string {
  const large = a1 - a0 > Math.PI ? 1 : 0;
  const p = (rad: number, a: number) => `${f(cx + rad * Math.cos(a))},${f(cy + rad * Math.sin(a))}`;
  if (a1 - a0 >= Math.PI * 2 - 1e-6) {
    // Cercle complet : deux demi-arcs.
    const mid = a0 + Math.PI;
    const outer = `M${p(r, a0)}A${f(r)},${f(r)} 0 1 1 ${p(r, mid)}A${f(r)},${f(r)} 0 1 1 ${p(r, a0)}Z`;
    return r0 > 0 ? `${outer}M${p(r0, a0)}A${f(r0)},${f(r0)} 0 1 0 ${p(r0, mid)}A${f(r0)},${f(r0)} 0 1 0 ${p(r0, a0)}Z` : outer;
  }
  if (r0 > 0) return `M${p(r, a0)}A${f(r)},${f(r)} 0 ${large} 1 ${p(r, a1)}L${p(r0, a1)}A${f(r0)},${f(r0)} 0 ${large} 0 ${p(r0, a0)}Z`;
  return `M${f(cx)},${f(cy)}L${p(r, a0)}A${f(r)},${f(r)} 0 ${large} 1 ${p(r, a1)}Z`;
}

function pieScene(input: UiChartSceneInput): UiChartScene {
  const source = input.series[0];
  const folded = foldSlices(input.labels, source?.values ?? [], input.maxSlices ?? 6, input.otherLabel ?? 'Autres');
  const total = folded.values.reduce((a, b) => a + b, 0);
  const shapes: UiChartShape[] = [];
  const hits: UiChartHit[] = [];
  const cx = input.width / 2;
  const cy = input.height / 2;
  const r = Math.max(10, Math.min(input.width, input.height) / 2 - 8);
  const r0 = input.type === 'donut' ? r * 0.62 : 0;
  let a = -Math.PI / 2;
  folded.values.forEach((value, i) => {
    const sweep = total ? (value / total) * Math.PI * 2 : 0;
    const a1 = a + sweep;
    const mid = a + sweep / 2;
    const pull = input.active === i && folded.values.length > 1 ? 5 : 0;
    const ox = Math.cos(mid) * pull;
    const oy = Math.sin(mid) * pull;
    const d = arc(cx + ox, cy + oy, r, r0, a, a1);
    // Liseré de 2 px couleur de surface entre les parts (pas de bordure).
    shapes.push({ kind: 'path', d, fill: chartColor(i), stroke: folded.values.length > 1 ? SURFACE : undefined, strokeWidth: 2 });
    const labelR = r0 ? (r + r0) / 2 : r * 0.64;
    const share = total ? value / total : 0;
    if (share >= 0.06) {
      shapes.push({
        kind: 'text',
        x: cx + ox + Math.cos(mid) * labelR,
        y: cy + oy + Math.sin(mid) * labelR,
        text: `${Math.round(share * 100)} %`,
        fill: chartOnColor(i),
        anchor: 'middle',
        size: 12,
        weight: 600,
        middle: true,
      });
    }
    hits.push({ index: i, d: arc(cx, cy, r + 6, Math.max(0, r0 - 6), a, a1), anchor: { x: cx + Math.cos(mid) * (r * 0.8), y: cy + Math.sin(mid) * (r * 0.8) } });
    a = a1;
  });
  if (input.type === 'donut') {
    // Le total tient dans le trou de l'anneau (80 % du diamètre intérieur).
    const totalText = input.format(total);
    const big = Math.max(11, Math.min(26, r0 / 2.6, (r0 * 2 * 0.8) / Math.max(1, totalText.length * 0.6)));
    shapes.push({ kind: 'text', x: cx, y: cy - big * 0.3, text: totalText, fill: INK, anchor: 'middle', size: big, weight: 700, middle: true });
    shapes.push({ kind: 'text', x: cx, y: cy + big * 0.55 + 6, text: input.centerLabel ?? 'Total', fill: MUTED, anchor: 'middle', size: 12, middle: true });
  }
  return { shapes, hits, labels: folded.labels, series: [{ name: source?.name ?? '', index: source?.index ?? 0, values: folded.values }] };
}

// ---------------------------------------------------------------------------------------------------------------
// Axes (barres, histogramme, lignes, aires)

function cartesianScene(input: UiChartSceneInput): UiChartScene {
  const { width, height, labels, series, format } = input;
  const n = labels.length;
  const horizontal = input.type === 'bar' && !!input.horizontal;
  const stacked = input.type === 'bar' && !!input.stacked;
  const shapes: UiChartShape[] = [];
  const hits: UiChartHit[] = [];
  const result: UiChartScene = { shapes, hits, labels: [...labels], series: series.map((s) => ({ name: s.name, index: s.index, values: [...s.values] })) };
  if (!n || !series.length) return result;

  // Domaine des valeurs (empilé : sommes positives / négatives par catégorie).
  let min = 0;
  let max = 0;
  for (let i = 0; i < n; i++) {
    if (stacked) {
      let pos = 0;
      let neg = 0;
      for (const s of series) {
        const v = s.values[i] ?? 0;
        if (v >= 0) pos += v;
        else neg += v;
      }
      max = Math.max(max, pos);
      min = Math.min(min, neg);
    } else {
      for (const s of series) {
        const v = s.values[i];
        if (v === null || v === undefined) continue;
        max = Math.max(max, v);
        min = Math.min(min, v);
      }
    }
  }
  const valueLength = horizontal ? width : height;
  const ticks = niceTicks(min, max, Math.max(2, Math.min(6, Math.floor(valueLength / (horizontal ? 90 : 44)))));
  const lo = ticks[0];
  const hi = ticks[ticks.length - 1];
  const tickLabels = ticks.map(input.tickFormat ?? format);

  // Marges : libellés d'axe.
  const catLabelWidth = Math.max(...labels.map((l) => textWidth(l)));
  // Libellés tronqués à `left - 12` (8 px d'écart à l'axe + 4 de marge) : la gouttière leur laisse toute leur largeur.
  const left = horizontal ? Math.min(width * 0.38, catLabelWidth + 14) : Math.max(...tickLabels.map((t) => textWidth(t))) + 10;
  const right = horizontal ? Math.max(8, textWidth(tickLabels[tickLabels.length - 1]) / 2) : 8;
  const top = 8;
  const bottom = 24;
  const plot = { x: left, y: top, w: Math.max(10, width - left - right), h: Math.max(10, height - top - bottom) };
  const scale = (v: number) => (horizontal ? plot.x + ((v - lo) / (hi - lo)) * plot.w : plot.y + plot.h - ((v - lo) / (hi - lo)) * plot.h);
  const base = scale(0);
  const band = (horizontal ? plot.h : plot.w) / n;

  // Survol : bande de la catégorie active (lavis).
  if (input.active !== null && input.active !== undefined && input.active >= 0 && input.active < n && input.type !== 'line' && input.type !== 'area') {
    const a = input.active;
    shapes.push(
      horizontal
        ? { kind: 'path', d: `M${f(plot.x)},${f(plot.y + a * band)}h${f(plot.w)}v${f(band)}h${f(-plot.w)}Z`, fill: HOVER }
        : { kind: 'path', d: `M${f(plot.x + a * band)},${f(plot.y)}h${f(band)}v${f(plot.h)}h${f(-band)}Z`, fill: HOVER },
    );
  }

  // Grille (filets fins, discrets) et graduations.
  ticks.forEach((t, i) => {
    const p = scale(t);
    if (t !== 0) {
      shapes.push(horizontal ? { kind: 'line', x1: p, y1: plot.y, x2: p, y2: plot.y + plot.h, stroke: GRID, strokeWidth: 1 } : { kind: 'line', x1: plot.x, y1: p, x2: plot.x + plot.w, y2: p, stroke: GRID, strokeWidth: 1 });
    }
    shapes.push(
      horizontal
        ? { kind: 'text', x: p, y: plot.y + plot.h + 16, text: tickLabels[i], fill: MUTED, anchor: 'middle', size: 11 }
        : { kind: 'text', x: plot.x - 8, y: p + 4, text: tickLabels[i], fill: MUTED, anchor: 'end', size: 11 },
    );
  });

  // Libellés des catégories (un sur k quand la place manque).
  const room = horizontal ? 14 : textWidth(labels.reduce((a, b) => (b.length > a.length ? b : a), '')) + 8;
  const every = horizontal ? Math.max(1, Math.ceil(16 / band)) : Math.max(1, Math.ceil(room / band));
  labels.forEach((label, i) => {
    if (i % every) return;
    const c = (horizontal ? plot.y : plot.x) + band * (i + 0.5);
    shapes.push(
      horizontal
        ? { kind: 'text', x: plot.x - 8, y: c + 4, text: truncate(label, left - 12), fill: MUTED, anchor: 'end', size: 11 }
        : { kind: 'text', x: c, y: plot.y + plot.h + 16, text: truncate(label, band * every - 6), fill: MUTED, anchor: 'middle', size: 11 },
    );
  });

  if (input.type === 'line' || input.type === 'area') lineMarks(input, shapes, plot, band, scale, base);
  else barMarks(input, shapes, plot, band, scale, base, horizontal, stacked);

  // Ligne de base (zéro), par-dessus la grille.
  shapes.push(horizontal ? { kind: 'line', x1: base, y1: plot.y, x2: base, y2: plot.y + plot.h, stroke: AXIS, strokeWidth: 1 } : { kind: 'line', x1: plot.x, y1: base, x2: plot.x + plot.w, y2: base, stroke: AXIS, strokeWidth: 1 });

  // Zones de survol : la bande entière de chaque catégorie.
  for (let i = 0; i < n; i++) {
    const values = series.map((s) => s.values[i] ?? 0);
    const peak = stacked ? values.filter((v) => v > 0).reduce((a, b) => a + b, 0) : Math.max(0, ...values);
    if (horizontal) hits.push({ index: i, rect: { x: plot.x, y: plot.y + i * band, w: plot.w, h: band }, anchor: { x: scale(peak), y: plot.y + (i + 0.5) * band } });
    else hits.push({ index: i, rect: { x: plot.x + i * band, y: plot.y, w: band, h: plot.h }, anchor: { x: plot.x + (i + 0.5) * band, y: scale(peak) } });
  }
  return result;
}

interface Plot {
  x: number;
  y: number;
  w: number;
  h: number;
}

function barMarks(input: UiChartSceneInput, shapes: UiChartShape[], plot: Plot, band: number, scale: (v: number) => number, base: number, horizontal: boolean, stacked: boolean): void {
  const { series, labels } = input;
  const histogram = input.type === 'histogram';
  const k = stacked || histogram ? 1 : series.length;
  const gap = 2;
  // Barres : 24 px au plus, le reste de la bande reste vide ; histogramme : classes jointives (2 px d'écart).
  const thickness = histogram ? Math.max(1, band - gap) : Math.max(2, Math.min(24, (band * 0.72 - gap * (k - 1)) / k));
  const groupWidth = thickness * k + gap * (k - 1);
  labels.forEach((_, i) => {
    const start = (horizontal ? plot.y : plot.x) + band * i + (band - groupWidth) / 2;
    if (stacked) {
      let pos = 0;
      let neg = 0;
      const visible = series.map((s) => s.values[i] ?? 0);
      const lastPos = visible.map((v, j) => (v > 0 ? j : -1)).filter((j) => j >= 0).pop();
      const lastNeg = visible.map((v, j) => (v < 0 ? j : -1)).filter((j) => j >= 0).pop();
      series.forEach((s, j) => {
        const v = visible[j];
        if (!v) return;
        const from = v > 0 ? pos : neg;
        const to = from + v;
        if (v > 0) pos = to;
        else neg = to;
        // Écart de 2 px couleur de surface entre segments empilés.
        let a = scale(from);
        const b = scale(to);
        if (from !== 0) a += (b > a ? 1 : -1) * Math.min(gap, Math.abs(b - a) / 2);
        const round = j === (v > 0 ? lastPos : lastNeg);
        shapes.push({ kind: 'path', d: horizontal ? hBar(start, thickness, a, b, round) : vBar(start, thickness, a, b, round), fill: chartColor(s.index) });
      });
      return;
    }
    series.forEach((s, j) => {
      const v = s.values[i];
      if (v === null || v === undefined) return;
      const offset = start + j * (thickness + gap);
      const end = scale(v);
      shapes.push({ kind: 'path', d: horizontal ? hBar(offset, thickness, base, end, true) : vBar(offset, thickness, base, end, true), fill: chartColor(s.index) });
      if (input.showValues && v !== 0) {
        const text = input.format(v);
        shapes.push(
          horizontal
            ? { kind: 'text', x: end + (v >= 0 ? 6 : -6), y: offset + thickness / 2 + 4, text, fill: INK, anchor: v >= 0 ? 'start' : 'end', size: 11 }
            : { kind: 'text', x: offset + thickness / 2, y: end + (v >= 0 ? -6 : 14), text, fill: INK, anchor: 'middle', size: 11 },
        );
      }
    });
  });
}

function lineMarks(input: UiChartSceneInput, shapes: UiChartShape[], plot: Plot, band: number, scale: (v: number) => number, base: number): void {
  const n = input.labels.length;
  const x = (i: number) => plot.x + band * (i + 0.5);
  const active = input.active;
  // Repère vertical sur la catégorie active.
  if (active !== null && active !== undefined && active >= 0 && active < n) {
    shapes.push({ kind: 'line', x1: x(active), y1: plot.y, x2: x(active), y2: plot.y + plot.h, stroke: AXIS, strokeWidth: 1 });
  }
  for (const s of input.series) {
    // Segments continus (une valeur manquante coupe la ligne).
    const runs: { i: number; v: number }[][] = [];
    let run: { i: number; v: number }[] = [];
    s.values.forEach((v, i) => {
      if (v === null || v === undefined) {
        if (run.length) runs.push(run);
        run = [];
      } else run.push({ i, v });
    });
    if (run.length) runs.push(run);
    for (const r of runs) {
      const line = r.map((p, j) => `${j ? 'L' : 'M'}${f(x(p.i))},${f(scale(p.v))}`).join('');
      if (input.type === 'area' && r.length > 1) {
        // Aire : lavis à 10 % de la couleur de la série.
        shapes.push({ kind: 'path', d: `${line}L${f(x(r[r.length - 1].i))},${f(base)}L${f(x(r[0].i))},${f(base)}Z`, fill: chartColor(s.index), opacity: 0.1 });
      }
      shapes.push({ kind: 'path', d: line, stroke: chartColor(s.index), strokeWidth: 2, cap: 'round' });
    }
    // Points : 8 px, anneau de 2 px couleur de surface ; tous si peu nombreux, sinon seulement l'actif.
    s.values.forEach((v, i) => {
      if (v === null || v === undefined) return;
      if (n <= 24 || i === active) {
        shapes.push({ kind: 'circle', cx: x(i), cy: scale(v), r: i === active ? 5 : 4, fill: chartColor(s.index), stroke: SURFACE, strokeWidth: 2 });
      }
    });
  }
}
