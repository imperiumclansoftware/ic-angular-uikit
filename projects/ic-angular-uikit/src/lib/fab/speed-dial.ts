import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  booleanAttribute,
  contentChildren,
  inject,
  input,
  model,
  output,
} from '@angular/core';
import { warnIfUnlabelled } from '../core/a11y';
import { uniqueId } from '../core/id';
import { UiIcon } from '../icon/icon';
import { UiFabPosition, UiFabVariant } from './fab';

/**
 * Action d'un menu d'actions rapides (`ui-speed-dial`) : petit bouton rond avec son libellé toujours visible.
 *
 * ```html
 * <button uiSpeedDialAction icon="lucide:mail" label="Message" (click)="write()"></button>
 * ```
 */
@Component({
  // eslint-disable-next-line @angular-eslint/component-selector
  selector: 'button[uiSpeedDialAction]',
  imports: [UiIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'ui-speed-dial-action', role: 'menuitem', tabindex: '-1', type: 'button' },
  template: `
    <span class="ui-speed-dial-action__label">{{ label() }}</span>
    <span class="ui-speed-dial-action__icon" aria-hidden="true">
      @if (icon(); as name) {
        <ui-icon [name]="name" />
      }
      <ng-content />
    </span>
  `,
  styleUrl: './speed-dial-action.css',
})
export class UiSpeedDialAction {
  /** Libellé visible (nom accessible). */
  readonly label = input.required<string>();
  readonly icon = input<string>();
  /** @internal */
  readonly element = inject(ElementRef<HTMLButtonElement>).nativeElement as HTMLButtonElement;
}

/**
 * Menu d'actions rapides : un FAB qui déploie quelques actions secondaires (3 à 6), chacune avec un libellé
 * visible. Motif ARIA « bouton de menu » : `aria-haspopup="menu"`, `aria-expanded` ; à l'ouverture, le focus va sur
 * la première action ; flèches pour passer d'une action à l'autre, Échap ou Tab pour fermer (le focus revient au
 * bouton) ; un clic sur une action ou à côté ferme le menu.
 *
 * ```html
 * <ui-speed-dial label="Créer">
 *   <button uiSpeedDialAction icon="lucide:mail" label="Message" (click)="write()"></button>
 *   <button uiSpeedDialAction icon="lucide:calendar" label="Événement" (click)="plan()"></button>
 * </ui-speed-dial>
 * ```
 * @slot default - Actions `button[uiSpeedDialAction]`.
 * @cssprop --ui-fab-offset - Distance au bord (défaut : `1.5rem`).
 * @category Actions
 */
@Component({
  selector: 'ui-speed-dial',
  imports: [UiIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'ui-speed-dial',
    '[class]': '"ui-speed-dial--" + direction() + " ui-fab--" + position() + (position() === "static" ? "" : contained() ? " ui-fab--contained" : " ui-fab--fixed")',
    '[class.ui-speed-dial--open]': 'open()',
    '(document:click)': 'onDocumentClick($event)',
    '(keydown)': 'onKeydown($event)',
    '(focusout)': 'onFocusOut($event)',
  },
  template: `
    <!-- Clic délégué : chaque action est un vrai <button> (Entrée et Espace produisent ce clic). -->
    <!-- eslint-disable-next-line @angular-eslint/template/click-events-have-key-events, @angular-eslint/template/interactive-supports-focus -->
    <div class="ui-speed-dial__actions" role="menu" [id]="menuId" [attr.aria-label]="label()" [hidden]="!open()" (click)="onActionClick($event)">
      <ng-content />
    </div>
    <button
      type="button"
      [class]="'ui-speed-dial__trigger ui-speed-dial__trigger--' + variant()"
      aria-haspopup="menu"
      [attr.aria-expanded]="open()"
      [attr.aria-controls]="menuId"
      [attr.aria-label]="label()"
      [title]="open() ? 'Fermer' : label()"
      (click)="toggle()"
    >
      @if (icon(); as name) {
        <ui-icon [name]="name" />
      } @else {
        <svg class="ui-speed-dial__plus" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
      }
    </button>
  `,
  styleUrls: ['./fab-position.css', './speed-dial.css'],
})
export class UiSpeedDial {
  /** Libellé du bouton principal (nom accessible du bouton et du menu). */
  readonly label = input.required<string>();
  /** Icône du bouton principal (défaut : « + », qui pivote en « × » à l'ouverture). */
  readonly icon = input<string>();
  readonly variant = input<UiFabVariant>('primary');
  readonly position = input<UiFabPosition>('bottom-end');
  readonly contained = input(false, { transform: booleanAttribute });
  /** Sens du déploiement des actions. */
  readonly direction = input<'up' | 'down' | 'left' | 'right'>('up');
  /** Ouverture (liaison `[(open)]`). */
  readonly open = model(false);
  /** Une action a été choisie (son libellé). */
  readonly actionSelected = output<string>();

  protected readonly menuId = uniqueId('ui-speed-dial');
  private readonly actions = contentChildren(UiSpeedDialAction);
  private readonly host = inject(ElementRef<HTMLElement>).nativeElement as HTMLElement;
  private readonly injector = inject(Injector);

  constructor() {
    warnIfUnlabelled('ui-speed-dial', () => !!this.label()?.trim());
  }

  /** Ouvre (focus sur la première action) ou ferme. */
  toggle(): void {
    if (this.open()) this.close(true);
    else this.show(0);
  }

  private show(index: number): void {
    this.open.set(true);
    afterNextRender(() => this.focusAction(index), { injector: this.injector });
  }

  /** Ferme le menu ; `refocus` rend le focus au bouton principal. */
  close(refocus = false): void {
    if (!this.open()) return;
    this.open.set(false);
    if (refocus) this.trigger()?.focus();
  }

  private trigger(): HTMLButtonElement | null {
    return this.host.querySelector<HTMLButtonElement>('.ui-speed-dial__trigger');
  }

  private enabled(): HTMLButtonElement[] {
    return this.actions()
      .map((a) => a.element)
      .filter((el) => !el.disabled);
  }

  private focusAction(index: number): void {
    const items = this.enabled();
    if (!items.length) return;
    items[(index + items.length) % items.length].focus();
  }

  protected onKeydown(event: KeyboardEvent): void {
    const items = this.enabled();
    const current = items.indexOf(event.target as HTMLButtonElement);
    const onTrigger = event.target === this.trigger();
    // Touches « vers les actions » et « retour » selon le sens du déploiement.
    const forward = { up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight' }[this.direction()];
    const backward = { up: 'ArrowDown', down: 'ArrowUp', left: 'ArrowRight', right: 'ArrowLeft' }[this.direction()];
    if (event.key === 'Escape' && this.open()) {
      event.preventDefault();
      event.stopPropagation();
      this.close(true);
    } else if (onTrigger && (event.key === forward || (!this.open() && (event.key === 'ArrowUp' || event.key === 'ArrowDown')))) {
      event.preventDefault();
      this.show(0);
    } else if (current >= 0) {
      if (event.key === forward) {
        event.preventDefault();
        this.focusAction(current + 1);
      } else if (event.key === backward) {
        event.preventDefault();
        if (current === 0) this.trigger()?.focus();
        else this.focusAction(current - 1);
      } else if (event.key === 'Home') {
        event.preventDefault();
        this.focusAction(0);
      } else if (event.key === 'End') {
        event.preventDefault();
        this.focusAction(items.length - 1);
      } else if (event.key === 'Tab') {
        this.close(false);
      }
    }
  }

  protected onActionClick(event: MouseEvent): void {
    const action = this.actions().find((a) => a.element.contains(event.target as Node));
    if (!action) return;
    this.actionSelected.emit(action.label());
    this.close(true);
  }

  protected onDocumentClick(event: MouseEvent): void {
    if (this.open() && !this.host.contains(event.target as Node)) this.close(false);
  }

  protected onFocusOut(event: FocusEvent): void {
    if (this.open() && event.relatedTarget && !this.host.contains(event.relatedTarget as Node)) this.close(false);
  }
}
