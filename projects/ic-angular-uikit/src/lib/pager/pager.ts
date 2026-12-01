import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  booleanAttribute,
  computed,
  inject,
  input,
  model,
  numberAttribute,
  signal,
} from '@angular/core';
import { uniqueId } from '../core/id';
import { UiSelect } from '../select/select';
import { UiPagerItem, pagerItems } from './pager-items';

const count = (v: unknown) => (v === undefined || v === null || v === '' ? undefined : Math.max(0, numberAttribute(v, 0)));

/**
 * Pagination : boutons Première / Précédente / numéros / Suivante / Dernière, position « 21–30 sur 245 » et choix
 * du nombre d'éléments par page. Donnez `total` (nombre d'éléments) ou `pageCount` (nombre de pages). Le nombre de
 * boutons reste constant d'une page à l'autre (ellipses), et la barre passe d'elle-même en mode compact
 * (« Page 3 sur 25 ») quand elle manque de place.
 *
 * Accessibilité : `<nav>` nommée, page courante `aria-current="page"`, position annoncée à chaque changement ; si le
 * bouton utilisé devient indisponible (dernière page atteinte…), le focus passe sur la page courante.
 *
 * ```html
 * <ui-pager [(page)]="page" [(pageSize)]="size" [total]="245" [pageSizeOptions]="[10, 25, 50]" />
 * ```
 * @cssprop --ui-pager-gap - Espace entre les boutons (défaut : 2px).
 * @category Navigation
 */
@Component({
  selector: 'ui-pager',
  imports: [UiSelect],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class]': '"ui-pager ui-pager--" + size() + " ui-pager--" + mode()',
    '[class.ui-pager--disabled]': 'disabled()',
  },
  template: `
    <nav class="ui-pager__nav" [attr.aria-label]="ariaLabel()">
      @if (showRange() && total() !== undefined) {
        <span class="ui-pager__range">
          @if (total()) {
            {{ rangeStart() }}–{{ rangeEnd() }} sur {{ total() }}<span class="ui-pager__sr"> {{ itemLabel() }}</span>
          } @else {
            Aucun {{ itemLabelSingular() }}
          }
        </span>
      }
      @if (pageSizeOptions().length) {
        <span class="ui-pager__size">
          <span aria-hidden="true">{{ pageSizeLabel() }}</span>
          <ui-select
            size="sm"
            required
            [ariaLabel]="pageSizeLabel()"
            [options]="sizeChoices()"
            [value]="pageSize()"
            [disabled]="disabled()"
            (valueChange)="setPageSize($event)"
          />
        </span>
      }
      <span class="ui-pager__pages">
        @if (showFirstLast()) {
          <button type="button" class="ui-pager__btn" data-pager="first" aria-label="Première page" title="Première page" [disabled]="disabled() || current() <= 1" (click)="go(1)">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m17 18-6-6 6-6M7 6v12" /></svg>
          </button>
        }
        <button type="button" class="ui-pager__btn ui-pager__btn--step" data-pager="prev" aria-label="Page précédente" title="Page précédente" [disabled]="disabled() || current() <= 1" (click)="go(current() - 1)">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6" /></svg>
          @if (mode() === 'simple') {
            <span aria-hidden="true">Précédente</span>
          }
        </button>
        @if (mode() === 'full') {
          <span class="ui-pager__numbers">
            @for (item of items(); track $index) {
              @if (item === 'gap') {
                <span class="ui-pager__gap" aria-hidden="true">…</span>
              } @else {
                <button
                  type="button"
                  class="ui-pager__btn ui-pager__num"
                  [class.ui-pager__num--current]="item === current()"
                  [attr.data-page]="item"
                  [attr.aria-current]="item === current() ? 'page' : null"
                  [attr.aria-label]="'Page ' + item"
                  [disabled]="disabled()"
                  (click)="go(item)"
                >{{ item }}</button>
              }
            }
          </span>
        }
        <span class="ui-pager__status" [class.ui-pager__status--compact-only]="mode() === 'full'">
          @if (jumpTo() && mode() !== 'simple') {
            <label class="ui-pager__jump">
              Page
              <input
                type="number"
                inputmode="numeric"
                min="1"
                [max]="pages()"
                [value]="current()"
                [disabled]="disabled()"
                [attr.aria-label]="'Page (1 à ' + pages() + ')'"
                (change)="jump($event)"
                (keydown.enter)="jump($event)"
              />
              sur {{ pages() }}
            </label>
          } @else {
            Page {{ current() }} sur {{ pages() }}
          }
        </span>
        <button type="button" class="ui-pager__btn ui-pager__btn--step" data-pager="next" aria-label="Page suivante" title="Page suivante" [disabled]="disabled() || current() >= pages()" (click)="go(current() + 1)">
          @if (mode() === 'simple') {
            <span aria-hidden="true">Suivante</span>
          }
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6" /></svg>
        </button>
        @if (showFirstLast()) {
          <button type="button" class="ui-pager__btn" data-pager="last" aria-label="Dernière page" title="Dernière page" [disabled]="disabled() || current() >= pages()" (click)="go(pages())">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m7 18 6-6-6-6M17 6v12" /></svg>
          </button>
        }
      </span>
    </nav>
    <span class="ui-pager__sr" aria-live="polite" [id]="liveId">{{ announcement() }}</span>
  `,
  styleUrl: './pager.css',
})
export class UiPager {
  /** Page courante, à partir de 1 (liaison `[(page)]`). */
  readonly page = model(1);
  /** Éléments par page (liaison `[(pageSize)]`). */
  readonly pageSize = model(10);
  /** Nombre total d'éléments (calcule le nombre de pages et la position « 21–30 sur 245 »). */
  readonly total = input(undefined, { transform: count });
  /** Nombre de pages, si `total` n'est pas connu. */
  readonly pageCount = input(undefined, { transform: count });
  /** Choix du nombre d'éléments par page (liste vide : pas de sélecteur). */
  readonly pageSizeOptions = input<readonly number[]>([]);
  /** Libellé du sélecteur de taille. */
  readonly pageSizeLabel = input('Par page');
  /** Pages de chaque côté de la page courante. */
  readonly siblings = input(1, { transform: (v: unknown) => Math.max(0, numberAttribute(v, 1)) });
  /** Pages toujours affichées au début et à la fin. */
  readonly boundaries = input(1, { transform: (v: unknown) => Math.max(1, numberAttribute(v, 1)) });
  /**
   * `full` : numéros de page (compact automatiquement si la place manque) ; `compact` : « Page 3 sur 25 » ;
   * `simple` : boutons « Précédente » / « Suivante » seuls.
   */
  readonly mode = input<'full' | 'compact' | 'simple'>('full');
  /** Boutons Première / Dernière page. */
  readonly showFirstLast = input(true, { transform: booleanAttribute });
  /** Position « 21–30 sur 245 » (nécessite `total`). */
  readonly showRange = input(true, { transform: booleanAttribute });
  /** Saisie directe du numéro de page en mode compact. */
  readonly jumpTo = input(false, { transform: booleanAttribute });
  /** Nom des éléments, au pluriel (lu après la position : « 21–30 sur 245 résultats »). */
  readonly itemLabel = input('éléments');
  /** Nom d'un élément (« Aucun élément »). */
  readonly itemLabelSingular = input('élément');
  /** Nom accessible de la navigation. */
  readonly ariaLabel = input('Pagination');
  readonly size = input<'sm' | 'md'>('md');
  readonly disabled = input(false, { transform: booleanAttribute });

  protected readonly liveId = uniqueId('ui-pager-live');
  protected readonly announcement = signal('');
  private readonly host = inject(ElementRef<HTMLElement>).nativeElement as HTMLElement;
  private readonly injector = inject(Injector);

  /** Nombre de pages (au moins 1). */
  readonly pages = computed(() => {
    const total = this.total();
    const explicit = this.pageCount();
    const pages = total !== undefined ? Math.ceil(total / Math.max(1, this.pageSize())) : (explicit ?? 1);
    return Math.max(1, pages);
  });
  /** Page affichée, bornée au nombre de pages. */
  readonly current = computed(() => Math.min(Math.max(1, Math.floor(this.page()) || 1), this.pages()));
  protected readonly items = computed<UiPagerItem[]>(() => pagerItems(this.current(), this.pages(), this.siblings(), this.boundaries()));
  protected readonly rangeStart = computed(() => (this.current() - 1) * this.pageSize() + 1);
  protected readonly rangeEnd = computed(() => Math.min(this.current() * this.pageSize(), this.total() ?? 0));
  protected readonly sizeChoices = computed(() => {
    const options = [...this.pageSizeOptions()];
    if (!options.includes(this.pageSize())) options.push(this.pageSize());
    return options.sort((a, b) => a - b).map((value) => ({ value, label: String(value) }));
  });

  /** Va à la page donnée (bornée). */
  go(page: number): void {
    const target = Math.min(Math.max(1, Math.floor(page)), this.pages());
    if (target === this.current() || this.disabled()) return;
    const doc = this.host.ownerDocument;
    const hadFocus = this.host.contains(doc.activeElement);
    this.page.set(target);
    this.announce();
    // Le bouton utilisé peut devenir indisponible (dernière page…) : le navigateur retire alors le focus ; il passe
    // sur la page courante.
    afterNextRender(
      () => {
        const active = doc.activeElement as HTMLButtonElement | null;
        if (hadFocus && (!active || !this.host.contains(active) || active.disabled)) {
          const fallback =
            this.host.querySelector<HTMLElement>('.ui-pager__num--current') ??
            this.host.querySelector<HTMLElement>('[data-pager="prev"]:not(:disabled), [data-pager="next"]:not(:disabled)');
          fallback?.focus();
        }
      },
      { injector: this.injector },
    );
  }

  protected jump(event: Event): void {
    const input = event.target as HTMLInputElement;
    const value = Number(input.value);
    if (Number.isFinite(value) && value >= 1) this.go(value);
    input.value = String(this.current());
  }

  protected setPageSize(size: unknown): void {
    const next = Number(size);
    if (!next || next === this.pageSize()) return;
    // Garde le premier élément affiché visible après le changement de taille.
    const first = (this.current() - 1) * this.pageSize();
    this.pageSize.set(next);
    this.page.set(Math.floor(first / next) + 1);
    this.announce();
  }

  private announce(): void {
    const total = this.total();
    this.announcement.set(
      total !== undefined && total > 0
        ? `Page ${this.current()} sur ${this.pages()}, ${this.itemLabel()} ${this.rangeStart()} à ${this.rangeEnd()} sur ${total}.`
        : `Page ${this.current()} sur ${this.pages()}.`,
    );
  }
}
