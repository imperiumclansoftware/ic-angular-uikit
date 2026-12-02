import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  Injector,
  afterNextRender,
  booleanAttribute,
  computed,
  effect,
  inject,
  input,
  numberAttribute,
  output,
  signal,
  untracked,
  viewChild,
  model,
} from '@angular/core';
import { ControlValueAccessor } from '@angular/forms';
import { warnIfUnlabelled } from '../core/a11y';
import { uniqueId } from '../core/id';
import { UI_CONTINENTS, UiContinent, UiCountry, continentName, normalizeCountryCode, searchCountries, uiCountries } from '../country/countries';
import { NgTemplateOutlet } from '@angular/common';
import { UiFlag } from '../flag/flag';
import { UiFieldMessage } from '../validation/field-message';
import { UiFieldValidation } from '../validation/field-validation';

/** Groupe d'options affiché dans la liste. */
interface OptionGroup {
  id: string;
  label: string | null;
  options: UiCountry[];
}

/**
 * Sélecteur de pays : champ de recherche avec liste de suggestions (motif ARIA « combobox » + « listbox ») et
 * drapeaux (`ui-flag`, source au choix via `provideUiFlags()`). Recherche sans accents sur le nom ou le code
 * (« cote », « ivoire », « DE ») ; noms dans la langue de `locale` (`Intl.DisplayNames`, rien à embarquer).
 *
 * Choix unique (valeur `'FR'` ou `null`) ou multiple (`multiple`, valeur `['FR', 'BE']`, pays affichés en puces ;
 * Retour arrière retire le dernier). `preferred` place des pays en tête (« Suggestions »), `groupByContinent` range
 * la liste par continent, `countries` / `exclude` restreignent la liste. Compatible `formControl` / `ngModel` /
 * `[(value)]` et `Validators.required`.
 *
 * Clavier : flèches (ouvre et parcourt), Entrée (choisit), Échap (ferme, puis efface la recherche), Origine / Fin
 * dans la liste ouverte, Alt + ↓ (ouvre).
 *
 * ```html
 * <ui-country-select label="Pays" [formControl]="country" [preferred]="['FR', 'BE', 'CH', 'CA']" />
 * <ui-country-select label="Pays visités" multiple groupByContinent [(value)]="visited" />
 * ```
 * @category Formulaires
 */
@Component({
  selector: 'ui-country-select',
  imports: [UiFieldMessage, UiFlag, NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  hostDirectives: [
    {
      directive: UiFieldValidation,
      inputs: ['error', 'errorMessages', 'showErrorsWhen', 'showSuccess', 'successMessage'],
    },
  ],
  host: {
    '[class]': '"ui-field ui-country-select ui-field--" + size()',
    '[class.ui-field--invalid]': 'validation.state().status === "invalid"',
    '[class.ui-field--valid]': 'validation.state().status === "valid"',
    '[class.ui-field--disabled]': 'isDisabled()',
    '[class.ui-field--focused]': 'focused()',
    '[class.ui-country-select--multiple]': 'multiple()',
    '(focusout)': 'onFocusOut($event)',
  },
  templateUrl: './country-select.html',
  styleUrls: ['../core/field.css', './country-select.css'],
})
export class UiCountrySelect implements ControlValueAccessor {
  /** Code choisi (`'FR'`), ou tableau de codes en mode `multiple`. Liaison `[(value)]`. */
  readonly value = model<string | readonly string[] | null>(null);
  /** Plusieurs pays (puces). */
  readonly multiple = input(false, { transform: booleanAttribute });
  /** Nombre maximal de pays en mode `multiple`. */
  readonly maxSelected = input(undefined, { transform: (v: unknown) => (v === undefined || v === null || v === '' ? undefined : numberAttribute(v)) });
  readonly label = input<string>();
  readonly ariaLabel = input<string>();
  readonly hint = input<string>();
  readonly placeholder = input<string>();
  /** Pays proposés en tête de liste (« Suggestions »). */
  readonly preferred = input<readonly string[]>([]);
  /** Restreint la liste à ces pays. */
  readonly countries = input<readonly string[] | null>(null);
  /** Retire ces pays de la liste. */
  readonly exclude = input<readonly string[]>([]);
  /** Range la liste par continent. */
  readonly groupByContinent = input(false, { transform: booleanAttribute });
  /** Langue des noms de pays (`fr`, `en`, `de`…). */
  readonly locale = input('fr');
  /** Affiche le code ISO à droite des noms. */
  readonly showCode = input(false, { transform: booleanAttribute });
  /** Bouton pour vider le champ. */
  readonly clearable = input(true, { transform: booleanAttribute });
  readonly size = input<'sm' | 'md' | 'lg'>('md');
  readonly required = input(false, { transform: booleanAttribute });
  readonly disabled = input(false, { transform: booleanAttribute });

  /** Pays choisis (objet complet), émis à chaque changement par l'utilisateur. */
  readonly countryChange = output<UiCountry | UiCountry[] | null>();

  /** @internal */
  protected readonly validation = inject(UiFieldValidation);
  protected readonly baseId = uniqueId('ui-country-select');
  protected readonly inputId = `${this.baseId}-input`;
  protected readonly listId = `${this.baseId}-list`;
  protected readonly messageId = `${this.baseId}-message`;
  protected readonly focused = signal(false);
  protected readonly open = signal(false);
  protected readonly query = signal('');
  /** Recherche en cours (le texte n'est plus le nom du pays choisi). */
  protected readonly searching = signal(false);
  protected readonly activeCode = signal<string | null>(null);
  protected readonly announcement = signal('');
  private readonly formDisabled = signal(false);
  private readonly host = inject(ElementRef<HTMLElement>).nativeElement as HTMLElement;
  private readonly injector = inject(Injector);
  protected readonly inputRef = viewChild.required<ElementRef<HTMLInputElement>>('input');
  private readonly controlRef = viewChild.required<ElementRef<HTMLElement>>('control');
  private readonly listRef = viewChild.required<ElementRef<HTMLElement>>('list');
  private onChange: (value: string | readonly string[] | null) => void = () => undefined;
  private onTouched: () => void = () => undefined;

  protected readonly isDisabled = computed(() => this.disabled() || this.formDisabled());
  protected readonly isRequired = computed(() => this.required() || this.validation.required());
  /** Codes choisis (toujours un tableau). */
  protected readonly selectedCodes = computed<readonly string[]>(() => {
    const value = this.value();
    if (value === null || value === undefined) return [];
    return (Array.isArray(value) ? value : [value]).map((c) => normalizeCountryCode(c as string)).filter((c): c is string => !!c);
  });
  protected readonly limitReached = computed(() => {
    const max = this.maxSelected();
    return this.multiple() && max !== undefined && this.selectedCodes().length >= max;
  });
  /** Pays disponibles (langue, restrictions). */
  private readonly available = computed(() => {
    const only = this.countries()?.map((c) => c.toUpperCase());
    const excluded = new Set(this.exclude().map((c) => c.toUpperCase()));
    return uiCountries(this.locale()).filter((c) => (!only || only.includes(c.code)) && !excluded.has(c.code));
  });
  private readonly byCode = computed(() => new Map(uiCountries(this.locale()).map((c) => [c.code, c])));
  protected readonly selectedCountries = computed(() => this.selectedCodes().map((code) => this.byCode().get(code)).filter((c): c is UiCountry => !!c));
  protected readonly single = computed(() => (this.multiple() ? null : (this.selectedCountries()[0] ?? null)));

  /** Groupes affichés : suggestions puis tous les pays (ou par continent) ; résultats triés pendant une recherche. */
  protected readonly groups = computed<OptionGroup[]>(() => {
    const query = this.searching() ? this.query() : '';
    const available = this.available();
    if (query.trim()) return [{ id: 'results', label: null, options: searchCountries(available, query) }];
    const groups: OptionGroup[] = [];
    const preferred = this.preferred()
      .map((code) => available.find((c) => c.code === code.toUpperCase()))
      .filter((c): c is UiCountry => !!c);
    if (preferred.length) groups.push({ id: 'preferred', label: 'Suggestions', options: preferred });
    if (this.groupByContinent()) {
      for (const continent of UI_CONTINENTS) {
        const options = available.filter((c) => c.continent === continent);
        if (options.length) groups.push({ id: continent, label: continentName(continent as UiContinent, this.locale()), options });
      }
    } else {
      groups.push({ id: 'all', label: preferred.length ? 'Tous les pays' : null, options: available });
    }
    return groups;
  });
  /** Options dans l'ordre de navigation (un pays présent dans deux groupes compte deux fois). */
  protected readonly flat = computed(() => this.groups().flatMap((g) => g.options.map((country) => ({ group: g.id, country }))));
  protected readonly resultCount = computed(() => new Set(this.flat().map((o) => o.country.code)).size);
  protected readonly activeId = computed(() => {
    const code = this.activeCode();
    if (!code || !this.open()) return null;
    const option = this.flat().find((o) => o.country.code === code);
    return option ? this.optionId(option.group, code) : null;
  });
  protected readonly inputText = computed(() => (this.searching() || this.multiple() ? this.query() : (this.single()?.name ?? '')));

  constructor() {
    this.validation.attach(this, { label: this.label, messages: { required: () => (this.multiple() ? 'Choisissez au moins un pays.' : 'Choisissez un pays.') } });
    warnIfUnlabelled('ui-country-select', () => !!(this.label() || this.ariaLabel()));
    // Nombre de résultats annoncé pendant la recherche.
    effect(() => {
      const count = this.resultCount();
      const searching = this.searching() && !!this.query().trim();
      untracked(() => {
        if (searching) this.announcement.set(count ? `${count} pays trouvé${count > 1 ? 's' : ''}.` : 'Aucun pays trouvé.');
      });
    });
    const destroyRef = inject(DestroyRef);
    const reposition = () => this.open() && this.position();
    const view = this.host.ownerDocument.defaultView;
    view?.addEventListener('resize', reposition);
    view?.addEventListener('scroll', reposition, true);
    destroyRef.onDestroy(() => {
      view?.removeEventListener('resize', reposition);
      view?.removeEventListener('scroll', reposition, true);
    });
  }

  protected optionId(group: string, code: string): string {
    return `${this.baseId}-${group}-${code}`;
  }

  protected isSelected(code: string): boolean {
    return this.selectedCodes().includes(code);
  }

  // ---------------------------------------------------------------- Liste

  /** Ouvre la liste. */
  openList(): void {
    if (this.isDisabled() || this.open()) return;
    const list = this.listRef().nativeElement;
    list.showPopover();
    this.open.set(true);
    if (!this.activeCode()) this.activeCode.set(this.selectedCodes()[0] ?? this.flat()[0]?.country.code ?? null);
    afterNextRender(
      () => {
        this.position();
        this.scrollActive();
      },
      { injector: this.injector },
    );
  }

  /** Ferme la liste. */
  closeList(): void {
    if (!this.open()) return;
    this.listRef().nativeElement.hidePopover();
    this.open.set(false);
  }

  private position(): void {
    const list = this.listRef().nativeElement;
    const rect = this.controlRef().nativeElement.getBoundingClientRect();
    const view = this.host.ownerDocument.defaultView;
    if (!view) return;
    list.style.width = `${rect.width}px`;
    list.style.left = `${Math.max(8, Math.min(rect.left, view.innerWidth - rect.width - 8))}px`;
    const height = list.offsetHeight;
    const below = view.innerHeight - rect.bottom;
    const top = below >= height + 8 || rect.top < height + 8 ? rect.bottom + 4 : rect.top - height - 4;
    list.style.top = `${Math.max(8, top)}px`;
  }

  private scrollActive(): void {
    const id = this.activeId();
    if (id) this.host.ownerDocument.getElementById(id)?.scrollIntoView?.({ block: 'nearest' });
  }

  private move(delta: number | 'first' | 'last'): void {
    const flat = this.flat();
    if (!flat.length) return;
    const current = flat.findIndex((o) => o.country.code === this.activeCode());
    let index: number;
    if (delta === 'first') index = 0;
    else if (delta === 'last') index = flat.length - 1;
    else index = current === -1 ? (delta > 0 ? 0 : flat.length - 1) : Math.min(flat.length - 1, Math.max(0, current + delta));
    this.activeCode.set(flat[index].country.code);
    afterNextRender(() => this.scrollActive(), { injector: this.injector });
  }

  // ---------------------------------------------------------------- Saisie

  protected onInput(event: Event): void {
    this.query.set((event.target as HTMLInputElement).value);
    this.searching.set(true);
    this.openList();
    this.activeCode.set(this.flat()[0]?.country.code ?? null);
  }

  protected onKeydown(event: KeyboardEvent): void {
    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();
        if (!this.open()) this.openList();
        else if (!event.altKey) this.move(1);
        break;
      case 'ArrowUp':
        event.preventDefault();
        if (!this.open()) this.openList();
        else this.move(-1);
        break;
      case 'Home':
      case 'End':
        if (this.open()) {
          event.preventDefault();
          this.move(event.key === 'Home' ? 'first' : 'last');
        }
        break;
      case 'PageDown':
      case 'PageUp':
        if (this.open()) {
          event.preventDefault();
          this.move(event.key === 'PageDown' ? 10 : -10);
        }
        break;
      case 'Enter':
        if (this.open() && this.activeCode()) {
          event.preventDefault();
          this.choose(this.activeCode() as string);
        }
        break;
      case 'Escape':
        if (this.open()) {
          event.preventDefault();
          this.closeList();
          this.resetSearch();
        } else if (this.query()) {
          event.preventDefault();
          this.resetSearch();
        }
        break;
      case 'Backspace':
        if (this.multiple() && !this.query() && this.selectedCodes().length) {
          const last = this.selectedCodes()[this.selectedCodes().length - 1];
          this.remove(last);
        }
        break;
      case 'Tab':
        this.closeList();
        break;
    }
  }

  protected onFocusIn(): void {
    this.focused.set(true);
    // Choix unique : le nom affiché est sélectionné, la frappe le remplace par une recherche.
    if (!this.multiple() && this.single()) this.inputRef().nativeElement.select();
  }

  /** Sortie du composant (focus hors de l'hôte et de la liste) : fermeture, recherche abandonnée. */
  protected onFocusOut(event: FocusEvent): void {
    const next = event.relatedTarget as Node | null;
    if (next && this.host.contains(next)) return;
    this.focused.set(false);
    this.closeList();
    // Choix unique : texte effacé puis champ quitté → plus de pays.
    if (!this.multiple() && this.searching() && !this.query().trim() && this.selectedCodes().length) this.commit(null);
    this.resetSearch();
    this.onTouched();
  }

  private resetSearch(): void {
    this.query.set('');
    this.searching.set(false);
  }

  /** Choisit (ou coche / décoche en multiple) un pays. */
  protected choose(code: string): void {
    const country = this.byCode().get(code);
    if (!country) return;
    if (this.multiple()) {
      if (this.isSelected(code)) {
        this.remove(code);
        return;
      }
      if (this.limitReached()) {
        this.announcement.set(`Limite de ${this.maxSelected()} pays atteinte.`);
        return;
      }
      this.commit([...this.selectedCodes(), code]);
      this.announcement.set(`${country.name} ajouté.`);
      this.resetSearch();
      this.activeCode.set(code);
    } else {
      this.commit(code);
      this.announcement.set(`${country.name} choisi.`);
      this.closeList();
      this.resetSearch();
    }
    this.inputRef().nativeElement.focus();
  }

  /** Retire un pays (mode multiple). */
  protected remove(code: string): void {
    const name = this.byCode().get(code)?.name ?? code;
    this.commit(this.selectedCodes().filter((c) => c !== code));
    this.announcement.set(`${name} retiré.`);
    this.inputRef().nativeElement.focus();
  }

  protected clear(): void {
    this.commit(this.multiple() ? [] : null);
    this.resetSearch();
    this.announcement.set('Sélection effacée.');
    this.inputRef().nativeElement.focus();
  }

  protected toggleList(): void {
    if (this.open()) this.closeList();
    else {
      this.inputRef().nativeElement.focus();
      this.openList();
    }
  }

  private commit(value: string | readonly string[] | null): void {
    this.value.set(value);
    this.onChange(value);
    const byCode = this.byCode();
    this.countryChange.emit(
      Array.isArray(value) ? value.map((c) => byCode.get(c)).filter((c): c is UiCountry => !!c) : value ? (byCode.get(value as string) ?? null) : null,
    );
  }

  // ---------------------------------------------------------------- ControlValueAccessor

  writeValue(value: unknown): void {
    if (Array.isArray(value)) this.value.set(value.map((c) => normalizeCountryCode(String(c))).filter((c): c is string => !!c));
    else this.value.set(normalizeCountryCode(value as string | null) ?? (this.multiple() ? [] : null));
  }

  registerOnChange(fn: (value: string | readonly string[] | null) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.formDisabled.set(isDisabled);
  }
}
