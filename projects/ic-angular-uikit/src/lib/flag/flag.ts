import { ChangeDetectionStrategy, Component, booleanAttribute, computed, inject, input } from '@angular/core';
import { countryName } from '../country/countries';
import { UI_FLAG_SET, flagEmoji, normalizeFlagCode } from './flag-sets';

/**
 * Drapeau d'un pays (code ISO 3166-1 alpha-2 : `FR`, `ca`…) ou d'une entité gérée par la source (`eu`, `gb-eng`…).
 * La source se choisit avec `provideUiFlags()` : `flagIconsCss()` (flag-icons, recommandé), `flagImages(url)` ou
 * `emojiFlags()` (défaut, sans dépendance).
 *
 * Nom accessible : le nom du pays en français (`label` pour le remplacer) ; `decorative` le masque quand le nom
 * est déjà écrit à côté. La taille suit la police (`1em` de haut) ou `size`.
 *
 * ```html
 * <ui-flag code="FR" />
 * <ui-flag code="ca" shape="round" size="2rem" />
 * <ui-flag code="de" decorative /> Allemagne
 * ```
 * @cssprop --ui-flag-radius - Rayon des coins en forme `rect` (défaut : 2px).
 * @category Affichage
 */
@Component({
  selector: 'ui-flag',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class]': '"ui-flag ui-flag--" + shape() + " ui-flag--" + set.kind',
    '[class.ui-flag--bordered]': 'bordered()',
    '[style.font-size]': 'size() ?? null',
    '[attr.role]': 'decorative() ? null : "img"',
    '[attr.aria-label]': 'decorative() ? null : name()',
    '[attr.aria-hidden]': 'decorative() || null',
    '[attr.title]': 'tooltip() && !decorative() ? name() : null',
  },
  template: `
    @if (normalized(); as code) {
      @switch (set.kind) {
        @case ('css') {
          <span class="ui-flag__img" [class]="'ui-flag__img ' + cssClasses()"></span>
        }
        @case ('image') {
          <img class="ui-flag__img" [src]="imageUrl()" alt="" loading="lazy" decoding="async" />
        }
        @default {
          <span class="ui-flag__emoji">{{ emoji() ?? code.toUpperCase() }}</span>
        }
      }
    } @else {
      <span class="ui-flag__unknown">?</span>
    }
  `,
  styleUrl: './flag.css',
})
export class UiFlag {
  /** Code du pays (`FR`, `fr`) ou de l'entité (`eu`, `gb-eng`). */
  readonly code = input<string | null>();
  /** `rect` (4:3), `square` (1:1) ou `round` (cercle). */
  readonly shape = input<'rect' | 'square' | 'round'>('rect');
  /** Hauteur (`1.5rem`, `24px`…) ; défaut : la taille du texte. */
  readonly size = input<string>();
  /** Nom accessible (défaut : nom du pays en français). */
  readonly label = input<string>();
  /** Décoratif : ignoré par les lecteurs d'écran (nom écrit à côté). */
  readonly decorative = input(false, { transform: booleanAttribute });
  /** Infobulle avec le nom. */
  readonly tooltip = input(false, { transform: booleanAttribute });
  /** Liseré discret (drapeaux blancs sur fond blanc). */
  readonly bordered = input(true, { transform: booleanAttribute });

  protected readonly set = inject(UI_FLAG_SET);
  protected readonly normalized = computed(() => normalizeFlagCode(this.code()));
  protected readonly square = computed(() => this.shape() !== 'rect');
  protected readonly name = computed(() => {
    const code = this.normalized();
    return this.label() ?? (code ? (code.length === 2 ? countryName(code) : code.toUpperCase()) : 'Drapeau inconnu');
  });
  protected readonly cssClasses = computed(() => (this.set.kind === 'css' && this.normalized() ? this.set.classes(this.normalized() as string, this.square()) : ''));
  protected readonly imageUrl = computed(() => {
    const code = this.normalized();
    if (this.set.kind !== 'image' || !code) return '';
    return this.set.url(code, this.square() && !!this.set.squareAvailable);
  });
  protected readonly emoji = computed(() => flagEmoji(this.normalized() ?? ''));
}
