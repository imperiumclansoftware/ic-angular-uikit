import { ChangeDetectionStrategy, Component, DestroyRef, ElementRef, booleanAttribute, computed, inject, input, signal } from '@angular/core';
import { warnIfUnlabelled } from '../core/a11y';
import { UiIcon } from '../icon/icon';

/** Emplacement d'un FAB : un coin de la fenêtre (ou du conteneur avec `contained`), ou `static` (dans le flux). */
export type UiFabPosition = 'bottom-end' | 'bottom-start' | 'top-end' | 'top-start' | 'bottom-center' | 'static';

/** Style d'un FAB. */
export type UiFabVariant = 'primary' | 'secondary' | 'surface';

/**
 * Bouton d'action flottant (FAB) : l'action principale d'un écran, posée dans un coin. Rond (icône seule, `label`
 * comme nom accessible et infobulle) ou étendu (`extended` : icône + libellé visible). `collapseOnScroll` réduit le
 * FAB étendu à son icône quand on fait défiler la page vers le bas, et le rétablit en remontant. Position fixe dans
 * la fenêtre (zones de sécurité des téléphones respectées), dans un conteneur positionné (`contained`) ou dans le
 * flux (`position="static"`).
 *
 * ```html
 * <button uiFab icon="lucide:plus" label="Nouveau message"></button>
 * <button uiFab icon="lucide:pencil" label="Rédiger" extended collapseOnScroll></button>
 * ```
 * Un seul FAB par écran : c'est l'action la plus importante. Plusieurs actions : `ui-speed-dial`.
 * @slot default - Icône sur mesure (SVG…) à la place de `icon`.
 * @cssprop --ui-fab-offset - Distance au bord (défaut : `1.5rem`).
 * @cssprop --ui-fab-z - Ordre d'empilement en position fixe (défaut : `900`).
 * @category Actions
 */
@Component({
  // Sélecteur d'attribut volontaire : <button>/<a> natif.
  // eslint-disable-next-line @angular-eslint/component-selector
  selector: 'button[uiFab], a[uiFab]',
  imports: [UiIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'ui-fab',
    '[class]': '"ui-fab--" + variant() + " ui-fab--" + size() + " ui-fab--" + position() + (position() === "static" ? "" : contained() ? " ui-fab--contained" : " ui-fab--fixed")',
    '[class.ui-fab--extended]': 'showLabel()',
    '[attr.aria-label]': 'showLabel() ? null : label()',
    '[attr.title]': 'showLabel() ? null : label()',
  },
  template: `
    @if (icon(); as name) {
      <ui-icon [name]="name" />
    }
    <ng-content />
    @if (extended()) {
      <span class="ui-fab__label" [class.ui-fab__label--hidden]="!showLabel()">{{ label() }}</span>
    }
  `,
  styleUrls: ['./fab-position.css', './fab.css'],
})
export class UiFab {
  /** Libellé (obligatoire) : visible en mode `extended`, sinon nom accessible et infobulle. */
  readonly label = input.required<string>();
  readonly icon = input<string>();
  /** Libellé visible à côté de l'icône. */
  readonly extended = input(false, { transform: booleanAttribute });
  /** Réduit le FAB étendu à son icône quand la page défile vers le bas. */
  readonly collapseOnScroll = input(false, { transform: booleanAttribute });
  readonly variant = input<UiFabVariant>('primary');
  /** `sm` (40 px), `md` (56 px), `lg` (72 px). */
  readonly size = input<'sm' | 'md' | 'lg'>('md');
  readonly position = input<UiFabPosition>('bottom-end');
  /** Positionné dans le conteneur le plus proche (`position: relative`) plutôt que dans la fenêtre. */
  readonly contained = input(false, { transform: booleanAttribute });

  /** Réduit par le défilement. */
  protected readonly collapsed = signal(false);
  protected readonly showLabel = computed(() => this.extended() && !this.collapsed());

  constructor() {
    warnIfUnlabelled('uiFab', () => !!this.label()?.trim());
    const host = inject(ElementRef<HTMLElement>).nativeElement as HTMLElement;
    const view = host.ownerDocument.defaultView;
    let last = view?.scrollY ?? 0;
    const onScroll = (event: Event) => {
      if (!this.collapseOnScroll() || !this.extended()) return;
      const target = event.target;
      const y = target instanceof HTMLElement ? target.scrollTop : (view?.scrollY ?? 0);
      if (Math.abs(y - last) < 8) return;
      this.collapsed.set(y > last && y > 24);
      last = y;
    };
    // Défilement de la page ou d'un conteneur défilant (phase de capture).
    view?.addEventListener('scroll', onScroll, { capture: true, passive: true });
    inject(DestroyRef).onDestroy(() => view?.removeEventListener('scroll', onScroll, { capture: true }));
  }
}
