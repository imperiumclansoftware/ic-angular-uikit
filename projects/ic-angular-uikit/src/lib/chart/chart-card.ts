import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  booleanAttribute,
  computed,
  inject,
  input,
  model,
  numberAttribute,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { uniqueId } from '../core/id';
import { UiFlipCard, UiFlipCardBack, UiFlipCardFront, UiFlipCardToggle } from '../flip-card/flip-card';
import { UiChart } from './chart';
import { UI_CHART_EXPORT_FORMATS, UI_CHART_EXPORT_LABELS, UiChartExportFormat } from './chart-export';
import { UiChartData, UiChartType } from './chart-model';

const numberFr = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2 });

/**
 * Carte de graphique qui se retourne (`ui-flip-card`) : le graphique au recto, le tableau des données au verso
 * (bouton « Données », état `[(flipped)]`). Menu d'export : image PNG à fond transparent, image JPEG, Excel (.xlsx), XML, JSON
 * (`exportFormats` pour restreindre). Toutes les options de `ui-chart` sont reprises.
 *
 * Accessibilité : la face cachée est inerte ; le tableau (avec légende `caption`) est l'équivalent textuel du
 * graphique ; menu d'export au clavier (flèches, Origine / Fin, Échap) ; retournement instantané si l'utilisateur
 * demande moins d'animations.
 *
 * ```html
 * <ui-chart-card title="Ventes 2026" subtitle="en milliers d'euros" type="bar" [data]="ventes" unit="k€" />
 * ```
 * @slot [uiChartCardActions] - Actions supplémentaires dans l'en-tête.
 * @slot [uiChartCardFooter] - Pied de carte (source, note).
 * @category Affichage
 */
@Component({
  selector: 'ui-chart-card',
  imports: [UiChart, UiFlipCard, UiFlipCardFront, UiFlipCardBack, UiFlipCardToggle],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'ui-chart-card',
  },
  templateUrl: './chart-card.html',
  styleUrl: './chart-card.css',
})
export class UiChartCard {
  /** Titre (en-tête, légende du tableau, nom des fichiers exportés). */
  readonly title = input.required<string>();
  readonly subtitle = input<string>();
  /** Niveau du titre (2 à 6). */
  readonly headingLevel = input(3, { transform: (v: unknown) => Math.min(6, Math.max(2, numberAttribute(v, 3))) });
  readonly type = input<UiChartType>('bar');
  readonly data = input<UiChartData>({ labels: [], series: [] });
  readonly height = input(280, { transform: (v: unknown) => numberAttribute(v, 280) });
  readonly stacked = input(false, { transform: booleanAttribute });
  readonly horizontal = input(false, { transform: booleanAttribute });
  readonly showValues = input(false, { transform: booleanAttribute });
  readonly format = input<(value: number) => string>();
  readonly unit = input('');
  readonly maxSlices = input(6, { transform: (v: unknown) => numberAttribute(v, 6) });
  readonly otherLabel = input('Autres');
  readonly centerLabel = input('Total');
  readonly categoryLabel = input('Catégorie');
  /** Verso affiché (tableau des données). */
  readonly flipped = model(false);
  /** Formats proposés dans le menu d'export (`[]` : pas de menu). */
  readonly exportFormats = input<readonly UiChartExportFormat[]>(UI_CHART_EXPORT_FORMATS);
  /** Nom de base des fichiers (défaut : le titre). */
  readonly filename = input<string>();
  /** Couleurs des images exportées : thème clair (défaut) ou thème affiché. */
  readonly exportTheme = input<'light' | 'current'>('light');

  /** Émis après un export. */
  readonly exported = output<UiChartExportFormat>();

  protected readonly chart = viewChild.required(UiChart);
  protected readonly baseId = uniqueId('ui-chart-card');
  protected readonly menuOpen = signal(false);
  protected readonly busy = signal(false);
  protected readonly announcement = signal('');
  protected readonly labels = UI_CHART_EXPORT_LABELS;
  private readonly host = inject(ElementRef<HTMLElement>).nativeElement as HTMLElement;
  private readonly menuRef = viewChild<ElementRef<HTMLElement>>('menu');
  private readonly triggerRef = viewChild<ElementRef<HTMLButtonElement>>('trigger');

  protected readonly isPie = computed(() => this.type() === 'pie' || this.type() === 'donut');
  protected readonly table = computed(() => this.chart().table());
  protected readonly cellFormat = computed(() => {
    const custom = this.format();
    const unit = this.unit();
    return (v: unknown) => (typeof v === 'number' ? (custom ? custom(v) : numberFr.format(v) + (unit ? `\u202f${unit}` : '')) : v === null || v === undefined ? '—' : String(v));
  });
  /** Total des parts (secteurs). */
  protected readonly total = computed(() => (this.isPie() ? this.table().rows.reduce((sum, row) => sum + (Number(row[1]) || 0), 0) : null));

  protected percent(value: unknown): string {
    return `${numberFr.format(Number(value) || 0)}\u202f%`;
  }

  private readonly flipCardRef = viewChild.required(UiFlipCard);

  /** Retourne la carte (`true` : tableau des données). */
  flip(toBack?: boolean): void {
    this.flipCardRef().flip(toBack);
  }

  protected onFlip(back: boolean): void {
    this.announcement.set(back ? 'Tableau des données affiché.' : 'Graphique affiché.');
  }

  /** Exporte au format donné. */
  async export(format: UiChartExportFormat): Promise<void> {
    this.closeMenu(true);
    this.busy.set(true);
    try {
      await this.chart().exportAs(format, { filename: this.filename() ?? this.title(), title: this.title(), theme: this.exportTheme() });
      this.announcement.set(`Export ${this.labels[format]} prêt.`);
      this.exported.emit(format);
    } finally {
      this.busy.set(false);
    }
  }

  // ---------------------------------------------------------------- Menu d'export

  protected toggleMenu(): void {
    if (this.menuOpen()) this.closeMenu(true);
    else this.openMenu(0);
  }

  private openMenu(focus: number | 'last'): void {
    const menu = this.menuRef()?.nativeElement;
    const trigger = this.triggerRef()?.nativeElement;
    if (!menu || !trigger) return;
    menu.showPopover();
    this.menuOpen.set(true);
    // Sous le bouton, aligné à droite, dans la fenêtre.
    const rect = trigger.getBoundingClientRect();
    const view = this.host.ownerDocument.defaultView;
    const width = menu.offsetWidth;
    const height = menu.offsetHeight;
    if (view) {
      menu.style.left = `${Math.max(8, Math.min(rect.right - width, view.innerWidth - width - 8))}px`;
      menu.style.top = `${rect.bottom + height + 4 > view.innerHeight ? Math.max(8, rect.top - height - 4) : rect.bottom + 4}px`;
    }
    // Les entrées existent déjà (menu toujours rendu) : focus immédiat.
    const items = this.items();
    (focus === 'last' ? items[items.length - 1] : items[focus])?.focus();
  }

  protected closeMenu(restoreFocus: boolean): void {
    if (!this.menuOpen()) return;
    this.menuRef()?.nativeElement.hidePopover();
    this.menuOpen.set(false);
    if (restoreFocus) this.triggerRef()?.nativeElement.focus();
  }

  protected onMenuToggle(event: Event): void {
    // Fermeture par clic extérieur (popover « auto »).
    if ((event as ToggleEvent).newState === 'closed') this.menuOpen.set(false);
  }

  private items(): HTMLElement[] {
    return Array.from(this.menuRef()?.nativeElement.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? []);
  }

  protected onTriggerKeydown(event: KeyboardEvent): void {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      this.openMenu(event.key === 'ArrowDown' ? 0 : 'last');
    }
  }

  protected onMenuKeydown(event: KeyboardEvent): void {
    const items = this.items();
    const index = items.indexOf(this.host.ownerDocument.activeElement as HTMLElement);
    let next: number;
    switch (event.key) {
      case 'ArrowDown':
        next = (index + 1) % items.length;
        break;
      case 'ArrowUp':
        next = (index - 1 + items.length) % items.length;
        break;
      case 'Home':
        next = 0;
        break;
      case 'End':
        next = items.length - 1;
        break;
      case 'Escape':
        event.preventDefault();
        this.closeMenu(true);
        return;
      case 'Tab':
        this.closeMenu(false);
        return;
      default:
        return;
    }
    event.preventDefault();
    items[next]?.focus();
  }
}
