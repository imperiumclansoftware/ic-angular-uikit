import { chartColor, foldSlices, histogramBins, niceStep, niceTicks } from './chart-model';
import { buildChartScene } from './chart-scene';
import { chartExportFilename, chartTable, escapeXml, tableToXml } from './chart-export';

const format = (v: number) => String(v);

describe('Graphiques : modèle', () => {
  it('couleurs en ordre fixe, graduations rondes', () => {
    expect(chartColor(0)).toBe('var(--ui-chart-1)');
    expect(chartColor(7)).toBe('var(--ui-chart-8)');
    expect(niceStep(0.37)).toBe(0.5);
    expect(niceStep(180)).toBe(200);
    expect(niceTicks(0, 87)).toEqual([0, 20, 40, 60, 80, 100]);
    expect(niceTicks(-12, 30)).toEqual([-20, -10, 0, 10, 20, 30]);
  });

  it('regroupe les petites parts dans « Autres » en gardant l’ordre', () => {
    const r = foldSlices(['A', 'B', 'C', 'D', 'E'], [50, 5, 30, 3, 12], 4);
    expect(r.labels).toEqual(['A', 'C', 'E', 'Autres']);
    expect(r.values).toEqual([50, 30, 12, 8]);
    expect(foldSlices(['A', 'B'], [1, 0]).labels).toEqual(['A']);
  });

  it('barres horizontales : les libellés des catégories ne sont pas tronqués quand la place suffit', () => {
    const scene = buildChartScene({
      type: 'bar', horizontal: true, stacked: true, width: 600, height: 300, format,
      labels: ['90+', '80–89', '70–79'], series: [{ name: 'Hommes', index: 0, values: [-1, -2, -3] }, { name: 'Femmes', index: 1, values: [1, 2, 3] }],
    });
    const texts = scene.shapes.filter((s) => s.kind === 'text').map((s) => (s as { text: string }).text);
    expect(texts).toContain('80–89');
    expect(texts.some((t) => t.endsWith('…'))).toBe(false);
  });

  it('histogramme : classes et effectifs', () => {
    const h = histogramBins([12, 15, 21, 34, 38, 40], { binWidth: 10 });
    expect(h.labels).toEqual(['10–20', '20–30', '30–40']);
    expect(h.series[0].values).toEqual([2, 1, 3]);
    expect(histogramBins([]).labels).toEqual([]);
  });
});

describe('Graphiques : géométrie', () => {
  const base = { width: 400, height: 240, format, labels: ['Jan', 'Fév', 'Mar'] };

  it('barres : 24 px au plus, couleur de la série, zones de survol par catégorie', () => {
    const scene = buildChartScene({ ...base, type: 'bar', series: [{ name: 'A', index: 0, values: [10, 20, 30] }] });
    const bars = scene.shapes.filter((s) => s.kind === 'path' && s.fill === 'var(--ui-chart-1)');
    expect(bars.length).toBe(3);
    const widths = bars.map((b) => {
      const xs = (b.kind === 'path' ? b.d : '').match(/[MH](-?[\d.]+)/g)?.map((m) => Number(m.slice(1))) ?? [];
      return Math.max(...xs) - Math.min(...xs);
    });
    expect(Math.max(...widths)).toBeLessThanOrEqual(24.01);
    expect(scene.hits.map((h) => h.index)).toEqual([0, 1, 2]);
  });

  it('la couleur suit la série, pas son rang (série 1 masquée)', () => {
    const scene = buildChartScene({ ...base, type: 'line', series: [{ name: 'B', index: 1, values: [1, 2, 3] }] });
    expect(scene.shapes.some((s) => s.kind === 'path' && s.stroke === 'var(--ui-chart-2)')).toBe(true);
    expect(scene.shapes.some((s) => s.kind === 'path' && s.stroke === 'var(--ui-chart-1)')).toBe(false);
  });

  it('anneau : parts regroupées, pourcentages, total au centre', () => {
    const scene = buildChartScene({
      ...base,
      type: 'donut',
      labels: ['A', 'B', 'C', 'D'],
      series: [{ name: 'Membres', index: 0, values: [50, 30, 15, 5] }],
      maxSlices: 3,
    });
    expect(scene.labels).toEqual(['A', 'B', 'Autres']);
    const texts = scene.shapes.filter((s) => s.kind === 'text').map((s) => (s.kind === 'text' ? s.text : ''));
    expect(texts).toContain('50 %');
    expect(texts).toContain('100');
    expect(texts).toContain('Total');
  });
});

describe('Graphiques : export des données', () => {
  it('tableau, XML échappé, nom de fichier', () => {
    const scene = buildChartScene({ type: 'pie', width: 300, height: 200, format, labels: ['Oui', 'Non'], series: [{ name: 'Votes', index: 0, values: [3, 1] }] });
    const table = chartTable(scene, 'Réponse', true);
    expect(table.headers).toEqual(['Réponse', 'Votes', 'Part (%)']);
    expect(table.rows).toEqual([
      ['Oui', 3, 75],
      ['Non', 1, 25],
    ]);
    expect(escapeXml('<a & "b">')).toBe('&lt;a &amp; &quot;b&quot;&gt;');
    const xml = tableToXml({ headers: ['Nom <x>', 'Valeur'], keys: ['n', 'v'], rows: [['A & B', 2]] }, 'Titre "1"');
    expect(xml).toContain('<donnees titre="Titre &quot;1&quot;">');
    expect(xml).toContain('<valeur colonne="Nom &lt;x&gt;">A &amp; B</valeur>');
    expect(xml).toContain('<valeur colonne="Valeur" type="nombre">2</valeur>');
    expect(chartExportFilename('Ventes / 2026', 'jpeg', new Date(2026, 11, 2))).toBe('Ventes-2026-2026-12-02.jpg');
  });
});
