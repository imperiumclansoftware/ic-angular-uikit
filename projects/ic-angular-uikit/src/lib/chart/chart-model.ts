/** Type de graphique. */
export type UiChartType = 'bar' | 'line' | 'area' | 'pie' | 'donut' | 'histogram';

/** Une série de valeurs (une couleur), alignée sur `labels`. */
export interface UiChartSeries {
  name: string;
  values: readonly (number | null)[];
}

/** Données d'un graphique : catégories (`labels`) et séries. Camembert / anneau : la première série. */
export interface UiChartData {
  labels: readonly string[];
  series: readonly UiChartSeries[];
}

/** Nombre de couleurs de la palette (`--ui-chart-1` à `--ui-chart-8`). */
export const UI_CHART_PALETTE_SIZE = 8;

/** Couleur CSS d'une série selon son rang (ordre fixe, jamais recyclé : au-delà, regroupez dans « Autres »). */
export function chartColor(index: number): string {
  return `var(--ui-chart-${(index % UI_CHART_PALETTE_SIZE) + 1})`;
}

/** Couleur du texte posé sur la couleur d'une série. */
export function chartOnColor(index: number): string {
  return `var(--ui-chart-on-${(index % UI_CHART_PALETTE_SIZE) + 1})`;
}

/**
 * Regroupe les plus petites parts dans « Autres » au-delà de `max` parts (camembert, anneau : au-delà de 6 parts,
 * les couleurs et les angles ne se distinguent plus). Les parts gardent leur ordre d'origine.
 */
export function foldSlices(labels: readonly string[], values: readonly (number | null)[], max = 6, otherLabel = 'Autres'): { labels: string[]; values: number[] } {
  const items = labels.map((label, i) => ({ label, value: Math.max(0, values[i] ?? 0), i })).filter((s) => s.value > 0);
  if (items.length <= max) return { labels: items.map((s) => s.label), values: items.map((s) => s.value) };
  const kept = new Set([...items].sort((a, b) => b.value - a.value).slice(0, max - 1).map((s) => s.i));
  const shown = items.filter((s) => kept.has(s.i));
  const other = items.filter((s) => !kept.has(s.i)).reduce((sum, s) => sum + s.value, 0);
  return { labels: [...shown.map((s) => s.label), otherLabel], values: [...shown.map((s) => s.value), other] };
}

/** Réglages de `histogramBins`. */
export interface UiHistogramOptions {
  /** Nombre de classes (défaut : règle de Sturges). */
  bins?: number;
  /** Largeur d'une classe (prioritaire sur `bins`). */
  binWidth?: number;
  /** Début de la première classe (défaut : minimum arrondi). */
  min?: number;
  /** Fin de la dernière classe (défaut : maximum). */
  max?: number;
  /** Nom de la série (défaut : « Effectif »). */
  name?: string;
  /** Format des bornes (défaut : nombre français). */
  format?: (value: number) => string;
}

/**
 * Données d'histogramme à partir de valeurs brutes : classes `[début ; fin[` (la dernière inclut sa fin) et
 * effectifs. Libellés « 10–20 ».
 *
 * ```ts
 * histogramBins([12, 15, 21, 34, 38], { binWidth: 10 }) // labels ['10–20', '20–30', '30–40'], counts [2, 1, 2]
 * ```
 */
export function histogramBins(values: readonly number[], options: UiHistogramOptions = {}): UiChartData & { edges: number[] } {
  const data = values.filter((v) => Number.isFinite(v));
  const format = options.format ?? ((v: number) => numberFr.format(v));
  if (!data.length) return { labels: [], series: [{ name: options.name ?? 'Effectif', values: [] }], edges: [] };
  const lo = options.min ?? Math.min(...data);
  const hi = options.max ?? Math.max(...data);
  let width = options.binWidth;
  if (!width || width <= 0) {
    const count = Math.max(1, Math.round(options.bins ?? Math.ceil(Math.log2(data.length) + 1)));
    width = niceStep((hi - lo || 1) / count);
  }
  const start = options.min ?? Math.floor(lo / width) * width;
  // La dernière classe inclut sa fin : un maximum pile sur une borne ne crée pas de classe vide.
  const count = Math.max(1, Math.ceil((hi - start) / width - 1e-9));
  const counts = new Array<number>(count).fill(0);
  for (const v of data) {
    if (v < start || v > start + count * width) continue;
    counts[Math.min(count - 1, Math.floor((v - start) / width + 1e-9))]++;
  }
  const edges = Array.from({ length: count + 1 }, (_, i) => round(start + i * width));
  return {
    labels: counts.map((_, i) => `${format(edges[i])}–${format(edges[i + 1])}`),
    series: [{ name: options.name ?? 'Effectif', values: counts }],
    edges,
  };
}

const numberFr = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2 });

function round(v: number): number {
  return Math.round(v * 1e9) / 1e9;
}

/** Pas « rond » (1, 2, 2,5 ou 5 × 10ⁿ) proche de `raw`. */
export function niceStep(raw: number): number {
  if (!Number.isFinite(raw) || raw <= 0) return 1;
  const power = 10 ** Math.floor(Math.log10(raw));
  const f = raw / power;
  return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * power;
}

/** Graduations rondes couvrant `[min ; max]` (environ `count` intervalles), zéro inclus. */
export function niceTicks(min: number, max: number, count = 5): number[] {
  const lo = Math.min(0, min);
  const hi = Math.max(0, max);
  if (lo === hi) return [0, 1];
  const step = niceStep((hi - lo) / count);
  const start = Math.floor(lo / step) * step;
  const end = Math.ceil(hi / step) * step;
  const ticks: number[] = [];
  for (let v = start; v <= end + step / 2; v += step) ticks.push(round(v));
  return ticks;
}
