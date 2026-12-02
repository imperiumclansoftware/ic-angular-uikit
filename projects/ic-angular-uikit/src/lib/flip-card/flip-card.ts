import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  Directive,
  ElementRef,
  Injector,
  afterNextRender,
  booleanAttribute,
  computed,
  effect,
  inject,
  input,
  model,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { uniqueId } from '../core/id';

/** Contenu du recto. */
@Directive({ selector: '[uiFlipCardFront]' })
export class UiFlipCardFront {}

/** Contenu du verso. */
@Directive({ selector: '[uiFlipCardBack]' })
export class UiFlipCardBack {}

/**
 * Carte à deux faces qui se retourne (recto `[uiFlipCardFront]`, verso `[uiFlipCardBack]`) : verso d'informations,
 * tableau de données derrière un graphique, carte de révision, réglages d'un widget…
 *
 * - `[(flipped)]` : face affichée ; méthodes `flip()`, `showFront()`, `showBack()` ;
 * - `button[uiFlipCardToggle]` : bouton de retournement, dans la carte (sur chaque face) ou ailleurs
 *   (`[uiFlipCardToggle]="carte"`), avec `aria-pressed` et `aria-controls` ;
 * - `direction` : rotation autour de l'axe vertical (`horizontal`, défaut) ou horizontal (`vertical`) ;
 * - `sizing` : la carte prend la hauteur du recto et le verso défile (`front`, défaut), celle de la plus grande
 *   face (`max`), ou toute la hauteur de son conteneur, chaque face défilant (`fill` : cadre de widget…).
 *
 * Le retournement suit l'état, d'où qu'il vienne (bouton, `flip()`, liaison `[flipped]`) : annonce, événement et
 * déplacement du focus s'appliquent à chaque fois.
 *
 * Accessibilité : faces nommées (`frontLabel`, `backLabel`), face cachée inerte (ni focus ni lecteur d'écran),
 * changement annoncé ; si le focus était sur la face qui disparaît, il passe sur le bouton de retournement de la
 * face visible, sinon sur cette face. Sans animation si l'utilisateur le demande.
 *
 * ```html
 * <ui-flip-card #card>
 *   <div uiFlipCardFront>… <button uiButton uiFlipCardToggle>Détails</button></div>
 *   <div uiFlipCardBack>… <button uiButton uiFlipCardToggle>Retour</button></div>
 * </ui-flip-card>
 * ```
 * @slot [uiFlipCardFront] - Recto.
 * @slot [uiFlipCardBack] - Verso.
 * @cssprop --ui-flip-card-bg - Fond du recto (défaut : `--ui-color-surface`).
 * @cssprop --ui-flip-card-back-bg - Fond du verso (défaut : `--ui-flip-card-bg`).
 * @cssprop --ui-flip-card-padding - Marge intérieure des faces (défaut : 0 en `plain`, `--ui-space-4` sinon).
 * @cssprop --ui-flip-card-radius - Rayon des coins (défaut : `--ui-radius-lg`).
 * @cssprop --ui-flip-card-duration - Durée du retournement (défaut : 0,5 s).
 * @category Affichage
 */
@Component({
  selector: 'ui-flip-card',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class]': '"ui-flip-card ui-flip-card--" + appearance() + " ui-flip-card--" + direction() + " ui-flip-card--size-" + sizing()',
    '[class.ui-flip-card--flipped]': 'flipped()',
  },
  template: `
    <div
      #front
      class="ui-flip-card__face ui-flip-card__face--front"
      role="group"
      [attr.tabindex]="scrolls().front ? 0 : -1"
      [attr.aria-label]="frontLabel()"
      [attr.inert]="flipped() ? '' : null"
    >
      <ng-content select="[uiFlipCardFront]" />
    </div>
    <div
      #back
      class="ui-flip-card__face ui-flip-card__face--back"
      role="group"
      [attr.tabindex]="scrolls().back ? 0 : -1"
      [attr.aria-label]="backLabel()"
      [attr.inert]="flipped() ? null : ''"
    >
      <ng-content select="[uiFlipCardBack]" />
    </div>
    <span class="ui-flip-card__sr" aria-live="polite">{{ announcement() }}</span>
  `,
  styleUrl: './flip-card.css',
})
export class UiFlipCard {
  /** Verso affiché (liaison `[(flipped)]`). */
  readonly flipped = model(false);
  /** Axe de rotation : `horizontal` (gauche ↔ droite) ou `vertical` (haut ↔ bas). */
  readonly direction = input<'horizontal' | 'vertical'>('horizontal');
  /**
   * Hauteur : celle du recto, le verso défile (`front`) ; celle de la plus grande face (`max`) ; ou celle du
   * conteneur, chaque face défilant (`fill`).
   */
  readonly sizing = input<'front' | 'max' | 'fill'>('front');
  /** `outlined` (bordure), `elevated` (ombre) ou `plain` (aucun habillage, pour l'intégrer à un autre composant). */
  readonly appearance = input<'outlined' | 'elevated' | 'plain'>('outlined');
  /** Nom accessible du recto. */
  readonly frontLabel = input('Recto');
  /** Nom accessible du verso. */
  readonly backLabel = input('Verso');
  /** Annonce le changement de face (« Verso affiché. »). */
  readonly announce = input(true, { transform: booleanAttribute });

  /** Émis après chaque retournement (`true` : verso). */
  readonly flipChange = output<boolean>();

  protected readonly announcement = signal('');
  /** Faces dont le contenu déborde et défile : elles deviennent focalisables au clavier. */
  protected readonly scrolls = signal({ front: false, back: false });
  private readonly host = inject(ElementRef<HTMLElement>).nativeElement as HTMLElement;
  private readonly injector = inject(Injector);
  /** Identifiant de la carte (cible des `aria-controls`) : celui de l'application, sinon généré. */
  readonly id = this.host.id || (this.host.id = uniqueId('ui-flip-card'));
  private readonly frontRef = viewChild.required<ElementRef<HTMLElement>>('front');
  private readonly backRef = viewChild.required<ElementRef<HTMLElement>>('back');
  /** Libellé de la face visible. */
  readonly visibleLabel = computed(() => (this.flipped() ? this.backLabel() : this.frontLabel()));

  constructor() {
    afterNextRender(() => {
      const front = this.frontRef().nativeElement;
      const back = this.backRef().nativeElement;
      const overflows = (face: HTMLElement) => this.sizing() !== 'max' && face.scrollHeight > face.clientHeight + 1;
      const measure = () => {
        const next = { front: this.sizing() === 'fill' && overflows(front), back: overflows(back) };
        const current = this.scrolls();
        if (next.front !== current.front || next.back !== current.back) this.scrolls.set(next);
      };
      measure();
      const view = this.host.ownerDocument.defaultView;
      if (!view?.ResizeObserver) return;
      // Taille des faces ou de leur contenu modifiée → nouveau calcul (le contenu peut changer sans que la face bouge).
      const resize = new view.ResizeObserver(measure);
      const observe = () => [front, back, ...Array.from(front.children), ...Array.from(back.children)].forEach((el) => resize.observe(el));
      observe();
      const mutations = new view.MutationObserver(() => {
        observe();
        measure();
      });
      mutations.observe(front, { childList: true, subtree: true });
      mutations.observe(back, { childList: true, subtree: true });
      this.destroyRef.onDestroy(() => {
        resize.disconnect();
        mutations.disconnect();
      });
    });

    // Chaque changement de face (bouton, flip(), liaison [flipped]) : événement, annonce, focus.
    let previous: boolean | null = null;
    effect(() => {
      const next = this.flipped();
      untracked(() => {
        if (previous === null || previous === next) {
          previous = next;
          return;
        }
        previous = next;
        // L'effet passe avant la mise à jour du DOM : la face qui part n'est pas encore inerte.
        const leaving = (next ? this.frontRef() : this.backRef()).nativeElement;
        const hadFocus = leaving.contains(this.host.ownerDocument.activeElement);
        this.flipChange.emit(next);
        if (this.announce()) this.announcement.set(`${this.visibleLabel()} affiché.`);
        if (hadFocus) {
          afterNextRender(
            () => {
              const visible = (next ? this.backRef() : this.frontRef()).nativeElement;
              (visible.querySelector<HTMLElement>('[uiflipcardtoggle], .ui-flip-card__toggle') ?? visible).focus();
            },
            { injector: this.injector },
          );
        }
      });
    });
  }

  private readonly destroyRef = inject(DestroyRef);

  /** Retourne la carte (ou affiche la face demandée : `true` verso, `false` recto). */
  flip(toBack?: boolean): void {
    this.flipped.set(toBack ?? !this.flipped());
  }

  /** Affiche le recto. */
  showFront(): void {
    this.flip(false);
  }

  /** Affiche le verso. */
  showBack(): void {
    this.flip(true);
  }
}

/**
 * Bouton qui retourne une `ui-flip-card` : la carte parente, ou celle passée en valeur
 * (`[uiFlipCardToggle]="carte"`) quand le bouton est ailleurs (en-tête…). Pose `aria-pressed` (verso affiché) et
 * `aria-controls`.
 */
@Directive({
  selector: 'button[uiFlipCardToggle]',
  host: {
    type: 'button',
    class: 'ui-flip-card__toggle',
    '[attr.aria-pressed]': 'card()?.flipped() ?? null',
    '[attr.aria-controls]': 'card()?.id ?? null',
    '(click)': 'card()?.flip()',
  },
})
export class UiFlipCardToggle {
  /** Carte à retourner (défaut : la carte qui contient le bouton). */
  readonly uiFlipCardToggle = input<UiFlipCard | ''>('');
  private readonly parent = inject(UiFlipCard, { optional: true });
  protected readonly card = computed(() => this.uiFlipCardToggle() || this.parent);
}
