import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  booleanAttribute,
  computed,
  inject,
  input,
  numberAttribute,
  output,
  signal,
} from '@angular/core';
import { uniqueId } from '../core/id';
import { UiTableExportData } from '../table/table-export';
import { UiChartData, UiChartType, chartColor } from './chart-model';
import { UiChartExportFormat, chartExportFilename, chartTable, exportChartData, exportChartImage } from './chart-export';
import { UiChartScene, buildChartScene } from './chart-scene';

const TYPE_NAMES: Record<UiChartType, string> = {
  bar: 'Graphique en barres',
  line: 'Graphique en courbes',
  area: 'Graphique en aires',
  pie: 'Graphique en secteurs',
  donut: 'Graphique en anneau',
  histogram: 'Histogramme',
};

const numberFr = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2 });

/**
 * Graphique SVG sans dépendance : barres (`bar`, groupées, empilées avec `stacked`, horizontales avec `horizontal`),
 * histogramme (`histogram`, avec `histogramBins()`), courbes (`line`), aires (`area`), secteurs (`pie`) et anneau
 * (`donut`). Palette `--ui-chart-1…8` validée pour le daltonisme en clair et en sombre ; la couleur suit la série,
 * jamais son rang. Secteurs : au-delà de `maxSlices` parts (6), les plus petites sont regroupées dans « Autres ».
 *
 * Interaction : infobulle au survol (zone de toute la catégorie), flèches au clavier pour parcourir les catégories
 * (annoncées aux lecteurs d'écran), légende cliquable pour masquer une série. Pour un tableau des données, une
 * carte qui se retourne et un menu d'export, utilisez `ui-chart-card`.
 *
 * Export (`exportAs(format)`) : PNG à fond transparent, JPEG, Excel (.xlsx), XML, JSON. Les images sont dessinées
 * sur un canvas à partir de la même géométrie que l'écran : aucune URL `blob:`/`data:` à autoriser dans la CSP.
 *
 * ```html
 * <ui-chart type="bar" label="Ventes 2026" [data]="{ labels: mois, series: [{ name: 'Ventes', values: ventes }] }" />
 * <ui-chart type="donut" label="Membres par branche" [data]="branches" unit="membres" />
 * ```
 * @cssprop --ui-chart-1 - Couleurs des séries, de `--ui-chart-1` à `--ui-chart-8` (définies par les thèmes).
 * @category Affichage
 */
@Component({
  selector: 'ui-chart',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'ui-chart' },
  templateUrl: './chart.html',
  styleUrl: './chart.css',
})
export class UiChart {
  readonly type = input<UiChartType>('bar');
  /** Catégories et séries. */
  readonly data = input<UiChartData>({ labels: [], series: [] });
  /** Nom du graphique (nom accessible, titre des exports). */
  readonly label = input<string>();
  /** Hauteur de la zone de tracé, en pixels. */
  readonly height = input(280, { transform: (v: unknown) => Math.max(120, numberAttribute(v, 280)) });
  /** Barres empilées. */
  readonly stacked = input(false, { transform: booleanAttribute });
  /** Barres horizontales. */
  readonly horizontal = input(false, { transform: booleanAttribute });
  /** Valeurs écrites au bout des barres (avec parcimonie). */
  readonly showValues = input(false, { transform: booleanAttribute });
  /** Format des valeurs (défaut : nombre français + `unit`). */
  readonly format = input<(value: number) => string>();
  /** Unité ajoutée aux valeurs (« € », « membres »). */
  readonly unit = input('');
  /** Parts au plus (secteurs, anneau) ; les plus petites forment « Autres ». */
  readonly maxSlices = input(6, { transform: (v: unknown) => Math.max(2, numberAttribute(v, 6)) });
  /** Libellé de la part regroupée. */
  readonly otherLabel = input('Autres');
  /** Texte sous le total, au centre de l'anneau. */
  readonly centerLabel = input('Total');
  /** En-tête de la colonne des catégories (tableau, exports). */
  readonly categoryLabel = input('Catégorie');
  /** Légende (défaut : dès deux séries, et toujours pour les secteurs). */
  readonly legend = input<boolean | undefined, unknown>(undefined, { transform: (v: unknown) => (v === undefined ? undefined : booleanAttribute(v)) });

  /** Catégorie survolée ou parcourue au clavier. */
  readonly activeChange = output<number | null>();

  protected readonly baseId = uniqueId('ui-chart');
  private readonly host = inject(ElementRef<HTMLElement>).nativeElement as HTMLElement;
  /** Largeur mesurée. */
  protected readonly width = signal(600);
  /** Séries masquées (rang d'origine). */
  protected readonly hidden = signal<ReadonlySet<number>>(new Set());
  /** Catégorie active. */
  protected readonly active = signal<number | null>(null);
  protected readonly announcement = signal('');

  protected readonly isPie = computed(() => this.type() === 'pie' || this.type() === 'donut');
  protected readonly plotHeight = computed(() => (this.isPie() ? Math.min(this.height(), Math.max(160, this.width())) : this.height()));
  protected readonly formatter = computed(() => {
    const custom = this.format();
    if (custom) return custom;
    const unit = this.unit();
    return (v: number) => numberFr.format(v) + (unit ? `\u202f${unit}` : '');
  });
  /** Séries tracées (rang d'origine conservé : la couleur suit la série). */
  protected readonly visibleSeries = computed(() =>
    this.data()
      .series.map((s, index) => ({ name: s.name, index, values: s.values }))
      .filter((s) => this.isPie() || !this.hidden().has(s.index)),
  );
  /** Géométrie du graphique (aussi utilisée par l'export image). */
  readonly scene = computed<UiChartScene>(() =>
    buildChartScene({
      type: this.type(),
      width: this.width(),
      height: this.plotHeight(),
      labels: this.data().labels,
      series: this.isPie() ? this.visibleSeries().slice(0, 1) : this.visibleSeries(),
      stacked: this.stacked(),
      horizontal: this.horizontal(),
      showValues: this.showValues(),
      format: this.formatter(),
      tickFormat: this.format() ?? ((v: number) => numberFr.format(v)),
      maxSlices: this.maxSlices(),
      otherLabel: this.otherLabel(),
      active: this.active(),
      centerLabel: this.centerLabel(),
    }),
  );
  /** Entrées de légende : séries (barres, courbes) ou parts (secteurs). */
  readonly legendItems = computed(() => {
    if (this.isPie()) {
      const scene = this.scene();
      const values = scene.series[0]?.values ?? [];
      const total = values.reduce<number>((a, b) => a + (b ?? 0), 0);
      return scene.labels.map((name, i) => ({ name, index: i, color: chartColor(i), hidden: false, value: values[i] ?? 0, share: total ? (values[i] ?? 0) / total : 0 }));
    }
    return this.data().series.map((s, index) => ({ name: s.name, index, color: chartColor(index), hidden: this.hidden().has(index), value: null, share: null }));
  });
  protected readonly showLegend = computed(() => this.legend() ?? (this.isPie() || this.data().series.length > 1));
  protected readonly multi = computed(() => !this.isPie() && this.data().series.length > 1);
  /** Tableau des données affichées (verso de `ui-chart-card`, exports Excel / XML / JSON). */
  readonly table = computed<UiTableExportData>(() => chartTable(this.scene(), this.categoryLabel(), this.isPie()));
  /** Résumé lu par les lecteurs d'écran. */
  protected readonly summary = computed(() => {
    const scene = this.scene();
    const names = scene.series.map((s) => s.name).join(', ');
    return `${TYPE_NAMES[this.type()]}${this.label() ? ' : ' + this.label() : ''}. ${scene.labels.length} catégories${names && !this.isPie() ? ', séries : ' + names : ''}. Flèches pour parcourir les valeurs.`;
  });
  protected readonly tooltip = computed(() => {
    const index = this.active();
    const scene = this.scene();
    if (index === null || index < 0 || index >= scene.labels.length) return null;
    const hit = scene.hits.find((h) => h.index === index);
    const format = this.formatter();
    const total = this.isPie() ? (scene.series[0]?.values ?? []).reduce<number>((a, b) => a + (b ?? 0), 0) : 0;
    const rows = scene.series.map((s) => {
      const v = s.values[index];
      const share = this.isPie() && total ? ` (${Math.round(((v ?? 0) / total) * 100)}\u202f%)` : '';
      return { name: this.isPie() ? scene.labels[index] : s.name, color: chartColor(this.isPie() ? index : s.index), value: v === null || v === undefined ? '—' : format(v) + share };
    });
    const anchor = hit?.anchor ?? { x: this.width() / 2, y: 0 };
    return {
      title: this.isPie() ? null : scene.labels[index],
      rows,
      x: Math.min(Math.max(anchor.x, 70), this.width() - 70),
      y: anchor.y,
      below: anchor.y < 70,
    };
  });

  constructor() {
    afterNextRender(() => {
      const measure = () => {
        const w = Math.round(this.host.querySelector('.ui-chart__plot')?.clientWidth ?? 0);
        if (w > 0 && w !== this.width()) this.width.set(w);
      };
      measure();
      const RO = this.host.ownerDocument.defaultView?.ResizeObserver;
      if (RO) {
        const observer = new RO(() => measure());
        observer.observe(this.host);
        this.destroyRef.onDestroy(() => observer.disconnect());
      }
    });
  }

  private readonly destroyRef = inject(DestroyRef);

  protected setActive(index: number | null): void {
    if (this.active() === index) return;
    this.active.set(index);
    this.activeChange.emit(index);
  }

  /** Clavier : ← → (ou ↑ ↓), Origine, Fin parcourent les catégories ; Échap quitte. */
  protected onKeydown(event: KeyboardEvent): void {
    const count = this.scene().labels.length;
    if (!count) return;
    const current = this.active();
    let next: number | null;
    switch (event.key) {
      case 'ArrowRight':
      case 'ArrowDown':
        next = current === null ? 0 : Math.min(count - 1, current + 1);
        break;
      case 'ArrowLeft':
      case 'ArrowUp':
        next = current === null ? count - 1 : Math.max(0, current - 1);
        break;
      case 'Home':
        next = 0;
        break;
      case 'End':
        next = count - 1;
        break;
      case 'Escape':
        next = null;
        break;
      default:
        return;
    }
    event.preventDefault();
    this.setActive(next);
    const tip = this.tooltip();
    if (tip) this.announcement.set(`${tip.title ? tip.title + ' : ' : ''}${tip.rows.map((r) => `${this.isPie() ? '' : r.name + ' '}${r.value}`).join(', ')}.`);
  }

  /** Masque ou affiche une série (une série reste toujours visible). */
  protected toggleSeries(index: number): void {
    const hidden = new Set(this.hidden());
    if (hidden.has(index)) hidden.delete(index);
    else if (this.data().series.length - hidden.size > 1) hidden.add(index);
    else return;
    this.hidden.set(hidden);
  }

  /**
   * Exporte le graphique : image (`png` transparent, `jpeg`) ou données (`xlsx`, `xml`, `json`).
   * @param options.filename Nom de base (défaut : `label`).
   * @param options.theme Couleurs de l'image : thème clair (défaut, lisible dans un document) ou thème affiché.
   */
  async exportAs(format: UiChartExportFormat, options: { filename?: string; title?: string; theme?: 'light' | 'current' } = {}): Promise<void> {
    const title = options.title ?? this.label();
    const filename = chartExportFilename(options.filename ?? title ?? 'graphique', format);
    const doc = this.host.ownerDocument;
    if (format === 'png' || format === 'jpeg') {
      await exportChartImage(
        format,
        {
          scene: this.scene(),
          width: this.width(),
          height: this.plotHeight(),
          title,
          legend: this.showLegend() ? this.legendItems().filter((l) => !l.hidden).map((l) => ({ name: l.name, color: l.color })) : [],
          host: this.host,
          theme: options.theme ?? 'light',
        },
        filename,
      );
    } else {
      exportChartData(doc, format, this.table(), filename, title);
    }
  }

  protected percent(share: number | null): string {
    return share === null ? '' : `${Math.round(share * 100)}\u202f%`;
  }
}
