import { UiTableExportData, downloadFile, tableToJson, tableToXlsx } from '../table/table-export';
import { UiChartScene, UiChartShape } from './chart-scene';

/** Format d'export d'un graphique. */
export type UiChartExportFormat = 'png' | 'jpeg' | 'xlsx' | 'xml' | 'json';

/** Tous les formats, dans l'ordre du menu. */
export const UI_CHART_EXPORT_FORMATS: readonly UiChartExportFormat[] = ['png', 'jpeg', 'xlsx', 'xml', 'json'];

/** Libellés des formats (menu d'export). */
export const UI_CHART_EXPORT_LABELS: Record<UiChartExportFormat, string> = {
  png: 'Image PNG (fond transparent)',
  jpeg: 'Image JPEG',
  xlsx: 'Excel (.xlsx)',
  xml: 'XML',
  json: 'JSON',
};

const MIME: Record<UiChartExportFormat, string> = {
  png: 'image/png',
  jpeg: 'image/jpeg',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  xml: 'application/xml;charset=utf-8',
  json: 'application/json;charset=utf-8',
};

/** Échappement XML (texte et attributs) ; caractères de contrôle interdits retirés. */
export function escapeXml(value: string): string {
  // Caractères de contrôle interdits en XML 1.0 (sauf tabulation et retours à la ligne).
  const allowed = [...value].filter((ch) => {
    const code = ch.charCodeAt(0);
    return code >= 0x20 || code === 0x09 || code === 0x0a || code === 0x0d;
  });
  return allowed
    .join('')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/**
 * Tableau en XML : `<donnees titre="…"><ligne><valeur colonne="Mois">Janvier</valeur>…</ligne></donnees>`.
 * Les noms de colonnes vont dans un attribut (ils ne sont pas toujours des noms d'éléments XML valides).
 */
export function tableToXml(data: UiTableExportData, title?: string): string {
  const head = `<?xml version="1.0" encoding="UTF-8"?>\n<donnees${title ? ` titre="${escapeXml(title)}"` : ''}>\n`;
  const rows = data.rows
    .map(
      (row) =>
        `  <ligne>\n${row
          .map((value, i) => {
            const text = value === null || value === undefined ? '' : String(value);
            const type = typeof value === 'number' ? ' type="nombre"' : '';
            return `    <valeur colonne="${escapeXml(data.headers[i] ?? data.keys[i] ?? '')}"${type}>${escapeXml(text)}</valeur>`;
          })
          .join('\n')}\n  </ligne>\n`,
    )
    .join('');
  return `${head}${rows}</donnees>\n`;
}

/** Données exportées d'une scène : une ligne par catégorie, une colonne par série (+ part en % pour les parts). */
export function chartTable(scene: UiChartScene, categoryHeader: string, withShare: boolean): UiTableExportData {
  const headers = [categoryHeader, ...scene.series.map((s) => s.name)];
  const total = withShare ? (scene.series[0]?.values ?? []).reduce<number>((a, b) => a + (b ?? 0), 0) : 0;
  if (withShare) headers.push('Part (%)');
  // Clés JSON = noms des colonnes (rendus uniques : « Ventes », « Ventes (2) »).
  const seen = new Map<string, number>();
  const keys = headers.map((h) => {
    const count = (seen.get(h) ?? 0) + 1;
    seen.set(h, count);
    return count > 1 ? `${h} (${count})` : h;
  });
  const rows = scene.labels.map((label, i) => {
    const row: unknown[] = [label, ...scene.series.map((s) => s.values[i] ?? null)];
    if (withShare) row.push(total ? Math.round(((scene.series[0].values[i] ?? 0) / total) * 1000) / 10 : 0);
    return row;
  });
  return { headers, keys, rows };
}

/** Nom de fichier sûr : `base-AAAA-MM-JJ.ext`. */
export function chartExportFilename(base: string, format: UiChartExportFormat, date = new Date()): string {
  const clean =
    base
      .normalize('NFC')
      .replace(/[\\/:*?"<>|\p{Cc}]+/gu, ' ')
      .replace(/\s+/g, '-')
      .replace(/^[-.]+|[-.]+$/g, '')
      .slice(0, 80) || 'graphique';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${clean}-${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}.${format === 'jpeg' ? 'jpg' : format}`;
}

/** Exporte des données (Excel, XML, JSON) : téléchargement direct. */
export function exportChartData(doc: Document, format: 'xlsx' | 'xml' | 'json', data: UiTableExportData, filename: string, title?: string): void {
  const content = format === 'xlsx' ? tableToXlsx(data, { sheetName: (title ?? 'Données').slice(0, 31) }) : format === 'xml' ? tableToXml(data, title) : tableToJson(data);
  downloadFile(doc, content, MIME[format], filename);
}

/** Réglages du rendu image. */
export interface UiChartImageOptions {
  scene: UiChartScene;
  width: number;
  height: number;
  title?: string;
  legend: readonly { name: string; color: string }[];
  /** Élément dont on lit les jetons CSS (polices, couleurs). */
  host: HTMLElement;
  /** `light` (défaut) : couleurs du thème clair, lisibles dans un document ; `current` : thème affiché. */
  theme: 'light' | 'current';
  /** `transparent` (PNG) ou fond de surface (JPEG). */
  background: 'transparent' | 'surface';
  /** Densité (2 : image nette sur écran haute densité et à l'impression). */
  scale?: number;
}

/** Lit les jetons CSS dans le thème demandé (sonde `data-ui-theme="light"` posée puis retirée). */
function tokenReader(host: HTMLElement, theme: 'light' | 'current'): { color: (paint: string) => string; font: string; cleanup: () => void } {
  const doc = host.ownerDocument;
  let probe: HTMLElement = host;
  if (theme === 'light') {
    probe = doc.createElement('span');
    probe.setAttribute('data-ui-theme', 'light');
    probe.setAttribute('aria-hidden', 'true');
    probe.style.display = 'none';
    host.appendChild(probe);
  }
  const style = doc.defaultView?.getComputedStyle(probe);
  const font = doc.defaultView?.getComputedStyle(host).fontFamily || 'system-ui, sans-serif';
  const color = (paint: string): string => {
    const m = /^var\((--[\w-]+)\)$/.exec(paint.trim());
    if (!m) return paint;
    return style?.getPropertyValue(m[1]).trim() || '#888888';
  };
  return { color, font, cleanup: () => probe !== host && probe.remove() };
}

function drawShape(ctx: CanvasRenderingContext2D, shape: UiChartShape, color: (p: string) => string, font: string): void {
  ctx.save();
  switch (shape.kind) {
    case 'path': {
      const path = new Path2D(shape.d);
      ctx.globalAlpha = shape.opacity ?? 1;
      if (shape.fill) {
        ctx.fillStyle = color(shape.fill);
        ctx.fill(path, 'evenodd');
      }
      if (shape.stroke) {
        ctx.globalAlpha = 1;
        ctx.strokeStyle = color(shape.stroke);
        ctx.lineWidth = shape.strokeWidth ?? 1;
        ctx.lineCap = shape.cap ?? 'butt';
        ctx.lineJoin = 'round';
        ctx.stroke(path);
      }
      break;
    }
    case 'line': {
      ctx.strokeStyle = color(shape.stroke);
      ctx.lineWidth = shape.strokeWidth;
      ctx.beginPath();
      // Filets de 1 px alignés sur la grille de pixels.
      const o = shape.strokeWidth % 2 ? 0.5 : 0;
      ctx.moveTo(Math.round(shape.x1) + (shape.x1 === shape.x2 ? o : 0), Math.round(shape.y1) + (shape.y1 === shape.y2 ? o : 0));
      ctx.lineTo(Math.round(shape.x2) + (shape.x1 === shape.x2 ? o : 0), Math.round(shape.y2) + (shape.y1 === shape.y2 ? o : 0));
      ctx.stroke();
      break;
    }
    case 'circle':
      ctx.beginPath();
      ctx.arc(shape.cx, shape.cy, shape.r, 0, Math.PI * 2);
      ctx.fillStyle = color(shape.fill);
      ctx.fill();
      if (shape.stroke) {
        ctx.strokeStyle = color(shape.stroke);
        ctx.lineWidth = shape.strokeWidth ?? 1;
        ctx.stroke();
      }
      break;
    case 'text':
      ctx.fillStyle = color(shape.fill);
      ctx.font = `${shape.weight ?? 400} ${shape.size}px ${font}`;
      ctx.textAlign = shape.anchor === 'middle' ? 'center' : shape.anchor === 'end' ? 'right' : 'left';
      ctx.textBaseline = shape.middle ? 'middle' : 'alphabetic';
      ctx.fillText(shape.text, shape.x, shape.y);
      break;
  }
  ctx.restore();
}

/**
 * Dessine le graphique (titre, scène, légende) sur un canvas, sans passer par une image SVG : pas d'URL `blob:` ou
 * `data:` à autoriser dans la CSP, pas de canvas « contaminé ».
 */
export function renderChartImage(options: UiChartImageOptions): HTMLCanvasElement | null {
  const doc = options.host.ownerDocument;
  const canvas = doc.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx || typeof Path2D === 'undefined') return null;
  const tokens = tokenReader(options.host, options.theme);
  try {
    const scale = options.scale ?? 2;
    const pad = 16;
    const titleHeight = options.title ? 30 : 0;
    // Légende : lignes de pastilles + noms, retour à la ligne selon la largeur.
    ctx.font = `400 12px ${tokens.font}`;
    const rows: { name: string; color: string; x: number; y: number }[] = [];
    let lx = 0;
    let ly = 0;
    for (const item of options.legend) {
      const w = 12 + 6 + ctx.measureText(item.name).width + 16;
      if (lx && lx + w > options.width) {
        lx = 0;
        ly += 20;
      }
      rows.push({ ...item, x: lx, y: ly });
      lx += w;
    }
    const legendHeight = rows.length ? ly + 20 + 8 : 0;
    const width = options.width + pad * 2;
    const height = titleHeight + options.height + legendHeight + pad * 2;
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    ctx.scale(scale, scale);
    if (options.background === 'surface') {
      ctx.fillStyle = tokens.color('var(--ui-color-surface)');
      ctx.fillRect(0, 0, width, height);
    }
    if (options.title) {
      ctx.fillStyle = tokens.color('var(--ui-color-text)');
      ctx.font = `600 15px ${tokens.font}`;
      ctx.textBaseline = 'alphabetic';
      ctx.fillText(options.title, pad, pad + 16);
    }
    ctx.save();
    ctx.translate(pad, pad + titleHeight);
    for (const shape of options.scene.shapes) drawShape(ctx, shape, tokens.color, tokens.font);
    ctx.restore();
    ctx.font = `400 12px ${tokens.font}`;
    ctx.textBaseline = 'middle';
    for (const row of rows) {
      const x = pad + row.x;
      const y = pad + titleHeight + options.height + 8 + row.y + 8;
      ctx.fillStyle = tokens.color(row.color);
      ctx.beginPath();
      ctx.roundRect(x, y - 6, 12, 12, 3);
      ctx.fill();
      ctx.fillStyle = tokens.color('var(--ui-color-text)');
      ctx.fillText(row.name, x + 18, y);
    }
  } finally {
    tokens.cleanup();
  }
  return canvas;
}

/** Exporte l'image (PNG transparent ou JPEG sur fond de surface) : téléchargement direct. */
export async function exportChartImage(format: 'png' | 'jpeg', options: Omit<UiChartImageOptions, 'background'>, filename: string): Promise<boolean> {
  const canvas = renderChartImage({ ...options, background: format === 'png' ? 'transparent' : 'surface' });
  if (!canvas) return false;
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, MIME[format], 0.92));
  if (!blob) return false;
  downloadFile(options.host.ownerDocument, new Uint8Array(await blob.arrayBuffer()), MIME[format], filename);
  return true;
}
