import { ChangeDetectionStrategy, Component, HostAttributeToken, booleanAttribute, computed, inject, input, model } from '@angular/core';
import { UI_BUTTON_GROUP } from '../button-group/button-group-context';
import { warnIfUnlabelled } from '../core/a11y';
import { UiIcon } from '../icon/icon';
import { UiLoader } from '../loader/loader';
import { UiLoaderDefaults, compactLoaderType } from '../loader/loader-config';
import { UiButtonVariant } from '../button/button';

/** Style d'un bouton icône (`ghost` par défaut). */
export type UiIconButtonVariant = UiButtonVariant;

/**
 * Bouton ne contenant qu'une icône. Le libellé est **obligatoire** : `label` (ou l'attribut natif `aria-label`) devient
 * le nom accessible et l'infobulle. Si la règle de lint `elements-content` signale un `<button>` vide, utilisez
 * `aria-label` ou ajoutez `label` à son `allowList`. Avec `[(pressed)]`, c'est un bouton bascule (`aria-pressed`, icône `iconPressed` facultative). `badge`
 * ajoute un compteur (lu après le libellé : « Notifications, 3 »). Cible d'au moins 32 px (`sm`), 40 px (`md`) ou
 * 48 px (`lg`).
 *
 * ```html
 * <button uiIconButton icon="lucide:trash-2" label="Supprimer" variant="danger"></button>
 * <button uiIconButton icon="lucide:star" iconPressed="fas:star" label="Favori" [(pressed)]="favorite"></button>
 * ```
 * @slot default - Icône sur mesure (SVG…) à la place de `icon`.
 * @cssprop --ui-icon-button-radius - Rayon des coins en forme `square`.
 * @category Actions
 */
@Component({
  // Sélecteur d'attribut volontaire : <button>/<a> natif (sémantique, focus, formulaires).
  // eslint-disable-next-line @angular-eslint/component-selector
  selector: 'button[uiIconButton], a[uiIconButton]',
  imports: [UiIcon, UiLoader],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'ui-icon-button',
    '[class]': '"ui-icon-button--" + variant() + " ui-icon-button--" + (group?.size() ?? size()) + " ui-icon-button--" + (group?.attached() ? "square" : shape())',
    '[class.ui-icon-button--grouped]': 'group?.attached() ?? false',
    '[class.ui-icon-button--grouped-vertical]': 'group?.orientation() === "vertical"',
    '[class.ui-icon-button--loading]': 'loading()',
    '[attr.aria-label]': 'accessibleName()',
    '[attr.title]': 'tooltip() && text() ? text() : null',
    '[attr.aria-pressed]': 'toggle() ? pressed() : null',
    '[attr.aria-busy]': 'loading() || null',
    '[attr.aria-disabled]': 'loading() || null',
    '(click)': 'onClick()',
  },
  template: `
    @if (loading()) {
      <ui-loader class="ui-icon-button__loader" decorative size="1.1em" [type]="loaderType()" />
    } @else if (currentIcon(); as name) {
      <ui-icon [name]="name" />
    }
    <ng-content />
    @if (badge() !== null && badge() !== undefined && badge() !== '') {
      <span class="ui-icon-button__badge" [class.ui-icon-button__badge--dot]="badge() === true" aria-hidden="true">{{ badge() === true ? '' : badgeText() }}</span>
    }
  `,
  styleUrl: './icon-button.css',
})
export class UiIconButton {
  /** Libellé : nom accessible et infobulle (ou l'attribut natif `aria-label`). */
  readonly label = input<string>();
  /** Attribut `aria-label` écrit dans le gabarit (lu une fois). */
  private readonly nativeLabel = inject(new HostAttributeToken('aria-label'), { optional: true });
  /** Libellé effectif. */
  protected readonly text = computed(() => this.label() ?? this.nativeLabel ?? '');
  /** Icône (`préfixe:nom`, voir `provideUiIcons`) ; ou projetez un SVG. */
  readonly icon = input<string>();
  /** Icône quand le bouton bascule est activé. */
  readonly iconPressed = input<string>();
  readonly variant = input<UiIconButtonVariant>('ghost');
  readonly size = input<'sm' | 'md' | 'lg'>('md');
  /** `circle` (défaut) ou `square` (coins arrondis). */
  readonly shape = input<'circle' | 'square'>('circle');
  /** Bouton bascule : état activé (liaison `[(pressed)]`, `aria-pressed`). */
  readonly pressed = model<boolean | undefined>(undefined);
  /** Compteur ou pastille (`true`) ; un nombre > 99 s'affiche « 99+ ». */
  readonly badge = input<number | string | boolean | null>(null);
  /** Infobulle native reprenant le libellé (défaut : oui). */
  readonly tooltip = input(true, { transform: booleanAttribute });
  /** Chargement : loader à la place de l'icône, clics bloqués. */
  readonly loading = input(false, { transform: booleanAttribute });

  private readonly loaderDefaults = inject(UiLoaderDefaults);
  /** @internal Groupe de boutons parent. */
  protected readonly group = inject(UI_BUTTON_GROUP, { optional: true });
  protected readonly loaderType = computed(() => compactLoaderType(undefined, this.loaderDefaults));
  /** Bouton bascule : `pressed` lié (même à `false`). */
  protected readonly toggle = computed(() => this.pressed() !== undefined);
  protected readonly currentIcon = computed(() => (this.pressed() && this.iconPressed() ? this.iconPressed() : this.icon()));
  protected readonly badgeText = computed(() => {
    const badge = this.badge();
    return typeof badge === 'number' && badge > 99 ? '99+' : String(badge ?? '');
  });
  /** Nom accessible : libellé, suivi du compteur. */
  protected readonly accessibleName = computed(() => {
    const badge = this.badge();
    if (badge === null || badge === undefined || badge === '' || badge === false) return this.text() || null;
    return badge === true ? `${this.text()}, nouveau` : `${this.text()}, ${badge}`;
  });

  constructor() {
    warnIfUnlabelled('uiIconButton', () => !!this.text().trim());
  }

  protected onClick(): void {
    if (this.toggle() && !this.loading()) this.pressed.set(!this.pressed());
  }
}
