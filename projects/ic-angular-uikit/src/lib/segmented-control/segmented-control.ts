import {
  ChangeDetectionStrategy,
  Component,
  booleanAttribute,
  computed,
  contentChildren,
  forwardRef,
  inject,
  input,
  model,
  numberAttribute,
  output,
  signal,
} from '@angular/core';
import { ControlValueAccessor } from '@angular/forms';
import { warnIfUnlabelled } from '../core/a11y';
import { uniqueId } from '../core/id';
import { UiSize } from '../core/types';
import { UiIcon } from '../icon/icon';
import { UiFieldMessage } from '../validation/field-message';
import { UiFieldValidation } from '../validation/field-validation';

/**
 * Contrôle segmenté : options côte à côte dans une piste, l'option active mise en relief (comme un sélecteur de thème
 * clair / sombre / système). Choix **unique** par défaut (boutons radio natifs : Tab entre dans le groupe, les flèches
 * changent d'option) ou **multiple** avec `multiple` (cases à cocher natives : Espace coche ou décoche). La valeur est
 * celle de l'option choisie, ou un tableau dans l'ordre des options en mode multiple. Utilisable avec `[(value)]` ou
 * les formulaires Angular (`formControl`, `ngModel`, `Validators.required`).
 *
 * ```html
 * <ui-segmented-control ariaLabel="Thème" iconOnly [(value)]="theme">
 *   <ui-segment value="light" icon="lucide:sun" label="Clair" />
 *   <ui-segment value="dark" icon="lucide:moon" label="Sombre" />
 *   <ui-segment value="system" icon="lucide:monitor" label="Système" />
 * </ui-segmented-control>
 * ```
 * @slot ui-segment - Les options.
 * @cssprop --ui-segmented-radius - Rayon de la piste (défaut : `--ui-radius-full`).
 * @cssprop --ui-segmented-track - Fond de la piste (défaut : `--ui-color-neutral-subtle`).
 * @cssprop --ui-segmented-active-bg - Fond de l'option active (défaut : `--ui-color-primary-subtle`).
 * @cssprop --ui-segmented-active-color - Texte de l'option active (défaut : `--ui-color-primary-text`).
 * @category Formulaires
 */
@Component({
  selector: 'ui-segmented-control',
  imports: [UiFieldMessage],
  changeDetection: ChangeDetectionStrategy.OnPush,
  hostDirectives: [
    {
      directive: UiFieldValidation,
      inputs: ['error', 'errorMessages', 'showErrorsWhen', 'showSuccess', 'successMessage'],
    },
  ],
  host: {
    '[class]': '"ui-segmented ui-segmented--" + size()',
    '[class.ui-segmented--full]': 'fullWidth()',
    '[class.ui-segmented--icon-only]': 'iconOnly()',
    '[class.ui-segmented--invalid]': 'invalid()',
  },
  template: `
    <fieldset class="ui-segmented__fieldset" [disabled]="isDisabled()" [attr.aria-describedby]="messageId" [attr.aria-label]="label() ? null : (ariaLabel() ?? null)">
      @if (label()) {
        <legend class="ui-segmented__legend">
          {{ label() }}
          @if (isRequired()) {
            <span class="ui-segmented__required" aria-hidden="true">*</span>
          }
        </legend>
      }
      <div class="ui-segmented__track" role="presentation"><ng-content /></div>
    </fieldset>
    <ui-field-message class="ui-segmented__message" [messageId]="messageId" [state]="validation.state()" [hint]="hint()" />
  `,
  styleUrl: './segmented-control.css',
})
export class UiSegmentedControl<T = unknown> implements ControlValueAccessor {
  /** Option choisie (`null` si aucune), ou tableau des options cochées en mode `multiple` (`[(value)]`). */
  readonly value = model<T | readonly T[] | null>(null);
  /** Plusieurs options cochables (cases à cocher) ; la valeur devient un tableau. */
  readonly multiple = input(false, { transform: booleanAttribute });
  /** Nombre maximal d'options cochées en mode `multiple` (les autres sont alors désactivées). */
  readonly maxSelected = input(undefined, { transform: (v: unknown) => (v === undefined || v === null || v === '' ? undefined : numberAttribute(v)) });
  /** Légende visible du groupe (nom accessible). */
  readonly label = input<string>();
  /** Nom accessible quand aucune légende visible n'est affichée. */
  readonly ariaLabel = input<string>();
  /** Icônes seules : les libellés des options deviennent nom accessible et infobulle. */
  readonly iconOnly = input(false, { transform: booleanAttribute });
  /** Options de même largeur occupant toute la largeur disponible. */
  readonly fullWidth = input(false, { transform: booleanAttribute });
  /** Taille (hauteur de 32, 40 ou 48 px). */
  readonly size = input<UiSize>('md');
  /** Texte d'aide sous le contrôle. */
  readonly hint = input<string>();
  /** Choix obligatoire (astérisque ; attribut `required` en choix unique). */
  readonly required = input(false, { transform: booleanAttribute });
  /** Désactive tout le contrôle. */
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Attribut `name` partagé par les options (généré si absent). */
  readonly name = input<string>();
  /** Égalité entre deux valeurs (utile pour des objets venant d'une API). */
  readonly compareWith = input<(a: T, b: T) => boolean>(Object.is);

  /** Émis quand l'utilisateur change la sélection (valeur ou tableau). */
  readonly selectionChange = output<T | readonly T[]>();

  /** @internal */
  readonly segments = contentChildren<UiSegment<T>>(forwardRef(() => UiSegment), { descendants: true });
  /** @internal */
  readonly messageId = uniqueId('ui-segmented-message');
  /** @internal */
  protected readonly validation = inject(UiFieldValidation);
  /** @internal */
  readonly isRequired = computed(() => this.required() || this.validation.required());
  /** @internal */
  readonly invalid = computed(() => this.validation.state().status === 'invalid');
  private readonly generatedName = uniqueId('ui-segmented');
  private readonly formDisabled = signal(false);
  /** @internal */
  readonly isDisabled = computed(() => this.disabled() || this.formDisabled());
  /** @internal */
  readonly groupName = computed(() => this.name() ?? this.generatedName);
  /** Valeurs cochées (toujours un tableau). */
  readonly selectedValues = computed<readonly T[]>(() => {
    const value = this.value();
    if (value === null || value === undefined) {
      return [];
    }
    return this.multiple() ? (Array.isArray(value) ? (value as readonly T[]) : [value as T]) : [value as T];
  });
  /** @internal Limite `maxSelected` atteinte. */
  readonly limitReached = computed(() => {
    const max = this.maxSelected();
    return this.multiple() && max !== undefined && this.selectedValues().length >= max;
  });

  constructor() {
    this.validation.attach(this, { label: this.label, messages: { required: 'Choisissez au moins une option.' } });
    warnIfUnlabelled('ui-segmented-control', () => !!(this.label() || this.ariaLabel()));
  }

  private onChange: (value: T | readonly T[] | null) => void = () => undefined;
  /** @internal */
  onTouched: () => void = () => undefined;

  /** `true` si l'option de valeur `value` est choisie ou cochée. */
  isSelected(value: T): boolean {
    const equals = this.compareWith();
    return this.selectedValues().some((v) => equals(v, value));
  }

  /** Choisit une option (choix unique) ou la coche (multiple), comme si l'utilisateur l'avait fait. */
  select(value: T): void {
    if (!this.multiple()) {
      this.commit(value);
    } else if (!this.isSelected(value)) {
      this.setMultiple([...this.selectedValues(), value]);
    }
  }

  /** Coche ou décoche une option en mode `multiple` (en choix unique, équivaut à `select`). */
  toggle(value: T): void {
    if (!this.multiple()) {
      this.select(value);
      return;
    }
    const equals = this.compareWith();
    this.setMultiple(this.isSelected(value) ? this.selectedValues().filter((v) => !equals(v, value)) : [...this.selectedValues(), value]);
  }

  /** Range les valeurs dans l'ordre des options affichées (les valeurs inconnues restent à la fin). */
  private setMultiple(values: readonly T[]): void {
    const equals = this.compareWith();
    const order = this.segments().map((s) => s.value());
    const rank = (v: T): number => {
      const index = order.findIndex((o) => equals(o, v));
      return index === -1 ? order.length : index;
    };
    this.commit([...values].sort((a, b) => rank(a) - rank(b)));
  }

  private commit(value: T | readonly T[]): void {
    this.value.set(value);
    this.onChange(value);
    this.selectionChange.emit(value);
  }

  writeValue(value: unknown): void {
    this.value.set((value ?? (this.multiple() ? [] : null)) as T | readonly T[] | null);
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
 * Une option de `ui-segmented-control` : icône, libellé (`label` ou contenu projeté), ou les deux.
 *
 * @slot default - Libellé (remplace `label` à l'affichage ; `label` reste le nom accessible en mode `iconOnly`).
 */
@Component({
  selector: 'ui-segment',
  imports: [UiIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'ui-segment',
    '[class.ui-segment--checked]': 'checked()',
    '[class.ui-segment--disabled]': 'isDisabled()',
  },
  template: `
    <label class="ui-segment__row" [attr.title]="iconOnly() ? label() : null">
      <input
        class="ui-segment__input"
        [type]="group.multiple() ? 'checkbox' : 'radio'"
        [name]="group.groupName()"
        [checked]="checked()"
        [disabled]="isDisabled()"
        [required]="group.isRequired() && !group.multiple()"
        [attr.aria-label]="iconOnly() ? (label() ?? null) : null"
        [attr.aria-invalid]="group.invalid() || null"
        [attr.aria-describedby]="group.messageId"
        (change)="group.multiple() ? group.toggle(value()) : group.select(value())"
        (blur)="group.onTouched()"
      />
      @if (icon(); as name) {
        <ui-icon class="ui-segment__icon" [name]="name" />
      }
      <span class="ui-segment__label" [class.ui-segment__label--hidden]="iconOnly()"><ng-content>{{ label() }}</ng-content></span>
      @if (badge() !== undefined && badge() !== null && badge() !== '') {
        <span class="ui-segment__badge">{{ badge() }}</span>
      }
    </label>
  `,
  styleUrl: './segment.css',
})
export class UiSegment<T = unknown> {
  /** Valeur transmise au contrôle. */
  readonly value = input.required<T>();
  /** Libellé (affiché, ou nom accessible et infobulle en mode icônes seules). */
  readonly label = input<string>();
  /** Icône (`préfixe:nom`). */
  readonly icon = input<string>();
  /** Compteur affiché après le libellé (par exemple un nombre de résultats). */
  readonly badge = input<string | number>();
  /** Désactive cette option. */
  readonly disabled = input(false, { transform: booleanAttribute });

  protected readonly group = inject<UiSegmentedControl<T>>(UiSegmentedControl);
  protected readonly iconOnly = computed(() => this.group.iconOnly() && !!this.icon());
  protected readonly checked = computed(() => this.group.isSelected(this.value()));
  protected readonly isDisabled = computed(
    () => this.disabled() || this.group.isDisabled() || (this.group.limitReached() && !this.checked()),
  );

  constructor() {
    warnIfUnlabelled('ui-segment', () => !this.group.iconOnly() || !!this.label());
  }
}
