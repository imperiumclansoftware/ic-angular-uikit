import {
  ChangeDetectionStrategy,
  Component,
  Directive,
  ElementRef,
  booleanAttribute,
  computed,
  contentChildren,
  forwardRef,
  inject,
  input,
  model,
  output,
  signal,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { uniqueId } from '../core/id';

/** Mode de la liste. */
export type UiListMode = 'static' | 'action' | 'single' | 'multiple';

/** Début de ligne (avatar, icône, image). */
@Directive({ selector: '[uiListStart]' })
export class UiListStart {}

/** Fin de ligne (badge, date, actions : boutons autorisés en mode `static` et `action`). */
@Directive({ selector: '[uiListEnd]' })
export class UiListEnd {}

/**
 * Liste d'éléments (`ui-list-item`) : titre, description, méta, début (avatar, icône) et fin (badges, actions).
 *
 * Modes (`mode`) :
 * - `static` (défaut) : simple affichage (`role="list"`) ; les boutons de fin de ligne restent utilisables ;
 * - `action` : chaque ligne est un bouton (`itemClick`) ou un lien (`href` sur l'élément), sur toute la ligne ; les
 *   actions de fin de ligne restent cliquables séparément ;
 * - `single` / `multiple` : liste de sélection (motif ARIA « listbox ») — flèches, Origine / Fin, saisie des
 *   premières lettres, Espace / Entrée, Ctrl + A (multiple) ; valeur `[(value)]` ou formulaires Angular. Pas
 *   d'élément interactif dans les lignes de ce mode.
 *
 * Aussi : `divided` (séparateurs), `density`, `loading` (lignes squelettes), état vide (`emptyText`).
 *
 * ```html
 * <ui-list mode="action" (itemClick)="open($event)">
 *   @for (m of members; track m.id) {
 *     <ui-list-item [value]="m" [title]="m.name" [description]="m.role" [meta]="m.lastSeen">
 *       <ui-avatar uiListStart decorative [name]="m.name" [src]="m.avatar" />
 *     </ui-list-item>
 *   }
 * </ui-list>
 * ```
 * @slot ui-list-item - Les éléments.
 * @cssprop --ui-list-gap - Espace entre début, texte et fin (défaut : `--ui-space-3`).
 * @category Affichage
 */
@Component({
  selector: 'ui-list',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => UiList), multi: true }],
  host: {
    '[class]': '"ui-list ui-list--" + mode() + " ui-list--" + density()',
    '[class.ui-list--divided]': 'divided()',
    '[class.ui-list--focused]': 'focused()',
    '[attr.role]': 'selectable() ? "listbox" : "list"',
    '[attr.aria-label]': 'ariaLabel() ?? null',
    '[attr.aria-multiselectable]': 'mode() === "multiple" || null',
    '[attr.aria-activedescendant]': 'selectable() && focused() ? activeId() : null',
    '[attr.aria-busy]': 'loading() || null',
    '[attr.aria-disabled]': 'selectable() && isDisabled() ? true : null',
    '[attr.tabindex]': 'selectable() && !isDisabled() && items().length ? 0 : null',
    '(keydown)': 'onKeydown($event)',
    '(focus)': 'onFocus()',
    '(blur)': 'onBlur()',
  },
  template: `
    <ng-content />
    @if (loading()) {
      @for (row of skeletonRows(); track row) {
        <div class="ui-list__skeleton" aria-hidden="true">
          <span class="ui-list__skeleton-start"></span>
          <span class="ui-list__skeleton-lines"><span></span><span></span></span>
        </div>
      }
      @if (!selectable()) {
        <span class="ui-list__sr" role="listitem">Chargement…</span>
      }
    } @else if (!items().length) {
      <div class="ui-list__empty" [attr.role]="selectable() ? 'presentation' : 'listitem'">{{ emptyText() }}</div>
    }
  `,
  styleUrl: './list.css',
})
export class UiList<T = unknown> implements ControlValueAccessor {
  readonly mode = input<UiListMode>('static');
  /** Valeur choisie (`single`) ou tableau des valeurs (`multiple`) ; liaison `[(value)]`. */
  readonly value = model<T | readonly T[] | null>(null);
  /** Nom accessible de la liste. */
  readonly ariaLabel = input<string>();
  /** Séparateurs entre les lignes. */
  readonly divided = input(false, { transform: booleanAttribute });
  /** Hauteur des lignes. */
  readonly density = input<'compact' | 'comfortable'>('comfortable');
  /** Chargement : lignes squelettes. */
  readonly loading = input(false, { transform: booleanAttribute });
  /** Nombre de lignes squelettes. */
  readonly skeletonCount = input(3);
  /** Texte quand la liste est vide. */
  readonly emptyText = input('Aucun élément.');
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Égalité entre valeurs (objets venant d'une API…). */
  readonly compareWith = input<(a: T, b: T) => boolean>(Object.is);

  /** Ligne activée (mode `action`, ligne sans `href`) : sa valeur. */
  readonly itemClick = output<T>();
  /** Sélection modifiée par l'utilisateur. */
  readonly selectionChange = output<T | readonly T[] | null>();

  /** @internal */
  readonly items = contentChildren<UiListItem<T>>(forwardRef(() => UiListItem));
  /** @internal */
  readonly baseId = uniqueId('ui-list');
  protected readonly focused = signal(false);
  /** Ligne active (clavier) en mode sélection. */
  protected readonly activeIndex = signal(-1);
  private readonly formDisabled = signal(false);
  private readonly host = inject(ElementRef<HTMLElement>).nativeElement as HTMLElement;
  private typed = '';
  private typedAt = 0;
  private anchor = -1;
  private onChange: (value: T | readonly T[] | null) => void = () => undefined;
  private onTouched: () => void = () => undefined;

  /** @internal */
  readonly selectable = computed(() => this.mode() === 'single' || this.mode() === 'multiple');
  /** @internal */
  readonly isDisabled = computed(() => this.disabled() || this.formDisabled());
  protected readonly skeletonRows = computed(() => Array.from({ length: this.skeletonCount() }, (_, i) => i));
  protected readonly activeId = computed(() => this.items()[this.activeIndex()]?.id ?? null);
  private readonly selectedValues = computed<readonly T[]>(() => {
    const v = this.value();
    if (v === null || v === undefined) return [];
    return this.mode() === 'multiple' && Array.isArray(v) ? (v as readonly T[]) : [v as T];
  });

  /** @internal */
  isActive(item: UiListItem<T>): boolean {
    return this.selectable() && this.focused() && this.items()[this.activeIndex()] === item;
  }

  /** @internal */
  isSelected(item: UiListItem<T>): boolean {
    const value = item.value();
    if (value === undefined) return false;
    const equals = this.compareWith();
    return this.selectedValues().some((v) => equals(v, value as T));
  }

  // ---------------------------------------------------------------- Sélection

  /** @internal Clic sur une ligne. */
  activate(item: UiListItem<T>, event?: MouseEvent): void {
    if (item.isDisabled()) return;
    const index = this.items().indexOf(item);
    if (this.selectable()) {
      this.activeIndex.set(index);
      if (this.mode() === 'multiple' && event?.shiftKey && this.anchor >= 0) this.selectRange(this.anchor, index);
      else this.toggle(item);
      this.anchor = index;
    } else if (this.mode() === 'action') {
      this.itemClick.emit(item.value() as T);
    }
  }

  private toggle(item: UiListItem<T>): void {
    const value = item.value() as T;
    if (this.mode() === 'single') {
      this.commit(value);
      return;
    }
    const equals = this.compareWith();
    const current = this.selectedValues();
    this.commit(this.isSelected(item) ? current.filter((v) => !equals(v, value)) : this.ordered([...current, value]));
  }

  private selectRange(from: number, to: number): void {
    const [a, b] = from < to ? [from, to] : [to, from];
    const range = this.items()
      .slice(a, b + 1)
      .filter((i) => !i.isDisabled())
      .map((i) => i.value() as T);
    const equals = this.compareWith();
    this.commit(this.ordered([...this.selectedValues(), ...range.filter((v) => !this.selectedValues().some((s) => equals(s, v)))]));
  }

  /** Valeurs rangées dans l'ordre des lignes. */
  private ordered(values: T[]): T[] {
    const equals = this.compareWith();
    const order = this.items().map((i) => i.value() as T);
    const rank = (v: T) => {
      const i = order.findIndex((o) => equals(o, v));
      return i === -1 ? order.length : i;
    };
    return values.sort((x, y) => rank(x) - rank(y));
  }

  private commit(value: T | readonly T[] | null): void {
    this.value.set(value);
    this.onChange(value);
    this.selectionChange.emit(value);
  }

  // ---------------------------------------------------------------- Clavier (mode sélection)

  protected onFocus(): void {
    if (!this.selectable()) return;
    this.focused.set(true);
    if (this.activeIndex() < 0 || !this.items()[this.activeIndex()]) {
      const items = this.items();
      const selected = items.findIndex((i) => this.isSelected(i) && !i.isDisabled());
      this.activeIndex.set(selected >= 0 ? selected : items.findIndex((i) => !i.isDisabled()));
    }
    this.scrollActive();
  }

  protected onBlur(): void {
    this.focused.set(false);
    this.onTouched();
  }

  private move(to: number, extend = false): void {
    const items = this.items();
    if (!items.length) return;
    const step = to > this.activeIndex() ? 1 : -1;
    let index = Math.min(items.length - 1, Math.max(0, to));
    while (items[index]?.isDisabled() && index + step >= 0 && index + step < items.length) index += step;
    if (items[index]?.isDisabled()) return;
    const previous = this.activeIndex();
    this.activeIndex.set(index);
    if (extend && this.mode() === 'multiple') {
      if (this.anchor < 0) this.anchor = previous >= 0 ? previous : index;
      this.selectRange(this.anchor, index);
    }
    this.scrollActive();
  }

  private scrollActive(): void {
    const id = this.activeId();
    if (id) this.host.ownerDocument.getElementById(id)?.scrollIntoView?.({ block: 'nearest' });
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (!this.selectable() || this.isDisabled()) return;
    const items = this.items();
    const index = this.activeIndex();
    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();
        this.move(index + 1, event.shiftKey);
        return;
      case 'ArrowUp':
        event.preventDefault();
        this.move(index - 1, event.shiftKey);
        return;
      case 'Home':
        event.preventDefault();
        this.move(0, event.shiftKey && event.ctrlKey);
        return;
      case 'End':
        event.preventDefault();
        this.move(items.length - 1, event.shiftKey && event.ctrlKey);
        return;
      case ' ':
      case 'Enter': {
        event.preventDefault();
        const item = items[index];
        if (item) this.activate(item);
        return;
      }
      case 'a':
      case 'A':
        if ((event.ctrlKey || event.metaKey) && this.mode() === 'multiple') {
          event.preventDefault();
          const all = items.filter((i) => !i.isDisabled()).map((i) => i.value() as T);
          this.commit(this.selectedValues().length === all.length ? [] : all);
          return;
        }
        break;
    }
    // Saisie des premières lettres : va à la ligne dont le titre commence par le texte tapé.
    if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
      const now = Date.now();
      this.typed = now - this.typedAt > 700 ? event.key : this.typed + event.key;
      this.typedAt = now;
      const query = this.typed.toLocaleLowerCase('fr-FR');
      const order = [...items.slice(index + 1), ...items.slice(0, index + 1)];
      const target = order.find((i) => !i.isDisabled() && (i.title() ?? i.text()).toLocaleLowerCase('fr-FR').startsWith(query));
      if (target) this.move(items.indexOf(target));
    }
  }

  // ---------------------------------------------------------------- ControlValueAccessor

  writeValue(value: unknown): void {
    this.value.set((value ?? (this.mode() === 'multiple' ? [] : null)) as T | readonly T[] | null);
  }
  registerOnChange(fn: (value: T | readonly T[] | null) => void): void {
    this.onChange = fn;
  }
  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }
  setDisabledState(isDisabled: boolean): void {
    this.formDisabled.set(isDisabled);
  }
}

/**
 * Ligne de `ui-list`.
 *
 * @slot [uiListStart] - Début (avatar, icône).
 * @slot default - Contenu supplémentaire sous la description.
 * @slot [uiListEnd] - Fin (badge, date, actions).
 */
@Component({
  selector: 'ui-list-item',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'ui-list-item',
    '[attr.id]': 'id',
    '[attr.role]': 'list.selectable() ? "option" : "listitem"',
    '[attr.aria-selected]': 'list.selectable() ? list.isSelected(this) : null',
    '[attr.aria-disabled]': 'list.selectable() && isDisabled() ? true : null',
    '[class.ui-list-item--active]': 'list.isActive(this)',
    '[class.ui-list-item--selected]': 'list.selectable() && list.isSelected(this)',
    '[class.ui-list-item--disabled]': 'isDisabled()',
    '[class.ui-list-item--interactive]': 'list.selectable() || list.mode() === "action"',
    '(click)': 'onHostClick($event)',
  },
  template: `
    <span class="ui-list-item__start"><ng-content select="[uiListStart]" /></span>
    <span class="ui-list-item__body">
      @if (list.mode() === 'action' && !isDisabled()) {
        @if (href(); as link) {
          <a class="ui-list-item__action" [href]="link" [attr.target]="target() ?? null" [attr.rel]="target() === '_blank' ? 'noopener noreferrer' : null">{{ title() }}</a>
        } @else {
          <button type="button" class="ui-list-item__action" (click)="list.activate(this, $event)">{{ title() }}</button>
        }
      } @else if (title()) {
        <span class="ui-list-item__title">{{ title() }}</span>
      }
      @if (description()) {
        <span class="ui-list-item__description">{{ description() }}</span>
      }
      <ng-content />
    </span>
    @if (meta()) {
      <span class="ui-list-item__meta">{{ meta() }}</span>
    }
    <span class="ui-list-item__end"><ng-content select="[uiListEnd]" /></span>
    @if (list.mode() === 'multiple') {
      <span class="ui-list-item__check" aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5" /></svg>
      </span>
    } @else if (list.mode() === 'single' && list.isSelected(this)) {
      <svg class="ui-list-item__tick" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5" /></svg>
    }
  `,
  styleUrl: './list-item.css',
})
export class UiListItem<T = unknown> {
  /** Valeur transmise par `itemClick` et la sélection. */
  readonly value = input<T>();
  /** Titre (nom accessible du bouton / lien en mode `action`). */
  readonly title = input<string>();
  readonly description = input<string>();
  /** Texte secondaire à droite (date, quantité…). */
  readonly meta = input<string>();
  /** Lien (mode `action`) : la ligne devient un lien. */
  readonly href = input<string>();
  readonly target = input<'_blank' | '_self'>();
  readonly disabled = input(false, { transform: booleanAttribute });

  /** @internal */
  readonly list = inject<UiList<T>>(UiList);
  /** @internal */
  readonly id = uniqueId('ui-list-item');
  private readonly host = inject(ElementRef<HTMLElement>).nativeElement as HTMLElement;
  /** @internal */
  readonly isDisabled = computed(() => this.disabled() || this.list.isDisabled());
  /** @internal Texte de la ligne (saisie des premières lettres sans `title`). */
  text(): string {
    return this.host.textContent?.trim() ?? '';
  }

  protected onHostClick(event: MouseEvent): void {
    if (this.list.selectable()) this.list.activate(this, event);
  }
}
