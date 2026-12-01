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
  model,
  numberAttribute,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { AbstractControl, ControlValueAccessor, ValidationErrors, ValidatorFn } from '@angular/forms';
import { warnIfUnlabelled } from '../core/a11y';
import { uniqueId } from '../core/id';
import { UiDatePicker } from '../date-picker/date-picker';
import { UiDateInput, parseFrenchDate, startOfDay, toDate, toIsoDate, toIsoDateTime, uiDateFormat } from '../date-picker/date-utils';
import { UiFieldMessage } from '../validation/field-message';
import { UiFieldValidation } from '../validation/field-validation';

/**
 * Champ de date (`type="date"`, valeur `AAAA-MM-JJ`) ou de date et heure (`type="datetime"`, valeur
 * `AAAA-MM-JJTHH:mm`, heure locale). Saisie au clavier en français (« 24/12/2026 », « 24.12.26 14h30 ») ou choix
 * dans un calendrier (bouton, ou Alt + flèche bas) ; en `datetime`, l'heure se règle sous le calendrier.
 *
 * Validation : `Validators.required` ; erreurs `date` (saisie illisible), `minDate` / `maxDate` (hors bornes),
 * avec des messages en français ; dates refusées par `dateFilter` non sélectionnables dans le calendrier.
 *
 * ```html
 * <ui-date-field label="Date de naissance" [formControl]="birth" max="today" />
 * <ui-date-field label="Début" type="datetime" [(value)]="start" [minuteStep]="15" />
 * ```
 * @category Formulaires
 */
@Component({
  selector: 'ui-date-field',
  imports: [UiFieldMessage, UiDatePicker],
  changeDetection: ChangeDetectionStrategy.OnPush,
  hostDirectives: [
    {
      directive: UiFieldValidation,
      inputs: ['error', 'errorMessages', 'showErrorsWhen', 'showSuccess', 'successMessage'],
    },
  ],
  host: {
    '[class]': '"ui-field ui-date-field ui-field--" + size()',
    '[class.ui-field--invalid]': 'validation.state().status === "invalid"',
    '[class.ui-field--valid]': 'validation.state().status === "valid"',
    '[class.ui-field--disabled]': 'isDisabled()',
    '[class.ui-field--focused]': 'focused()',
  },
  templateUrl: './date-field.html',
  styleUrls: ['../core/field.css', './date-field.css'],
})
export class UiDateField implements ControlValueAccessor {
  /** `date` (jour) ou `datetime` (jour et heure). */
  readonly type = input<'date' | 'datetime'>('date');
  /** Valeur `AAAA-MM-JJ` (ou `AAAA-MM-JJTHH:mm`), `null` si vide. Liaison `[(value)]`. */
  readonly value = model<string | null>(null);
  readonly label = input<string>();
  readonly ariaLabel = input<string>();
  /** Aide (défaut : le format attendu). */
  readonly hint = input<string>();
  readonly placeholder = input<string>();
  /** Borne basse (date ou `'today'`). */
  readonly min = input<UiDateInput | 'today' | null>(null);
  /** Borne haute (date ou `'today'`). */
  readonly max = input<UiDateInput | 'today' | null>(null);
  /** Filtre : `false` rend une date non sélectionnable dans le calendrier. */
  readonly dateFilter = input<(date: Date) => boolean>();
  /** Pas des minutes (`datetime`). */
  readonly minuteStep = input(5, { transform: (v: unknown) => Math.max(1, numberAttribute(v, 5)) });
  /** Heure prise quand seule la date est saisie (`datetime`). */
  readonly defaultTime = input('09:00');
  /** Numéros de semaine dans le calendrier. */
  readonly weekNumbers = input(false, { transform: booleanAttribute });
  readonly size = input<'sm' | 'md' | 'lg'>('md');
  readonly required = input(false, { transform: booleanAttribute });
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly readonly = input(false, { transform: booleanAttribute });

  /** @internal */
  protected readonly validation = inject(UiFieldValidation);
  protected readonly inputId = uniqueId('ui-date-field');
  protected readonly messageId = `${this.inputId}-message`;
  protected readonly panelId = `${this.inputId}-panel`;
  protected readonly focused = signal(false);
  protected readonly open = signal(false);
  /** Texte saisi (affiché tel quel tant qu'il n'est pas validé). */
  protected readonly text = signal('');
  /** Saisie illisible (erreur `date`). */
  protected readonly invalidText = signal(false);
  protected readonly announcement = signal('');
  private readonly formDisabled = signal(false);
  private readonly host = inject(ElementRef<HTMLElement>).nativeElement as HTMLElement;
  private readonly injector = inject(Injector);
  private readonly panelRef = viewChild.required<ElementRef<HTMLElement>>('panel');
  private readonly controlRef = viewChild.required<ElementRef<HTMLElement>>('control');
  private readonly inputRef = viewChild.required<ElementRef<HTMLInputElement>>('input');
  private readonly picker = viewChild(UiDatePicker);
  private onChange: (value: string | null) => void = () => undefined;
  private onTouched: () => void = () => undefined;

  protected readonly isDisabled = computed(() => this.disabled() || this.formDisabled());
  protected readonly isRequired = computed(() => this.required() || this.validation.required());
  protected readonly withTime = computed(() => this.type() === 'datetime');
  protected readonly current = computed(() => toDate(this.value()));
  protected readonly minDate = computed(() => this.bound(this.min()));
  protected readonly maxDate = computed(() => this.bound(this.max()));
  protected readonly formatHint = computed(() => (this.withTime() ? 'Format : jj/mm/aaaa hh:mm' : 'Format : jj/mm/aaaa'));
  protected readonly pickerValue = computed(() => {
    const date = this.current();
    return date ? toIsoDate(date) : null;
  });
  protected readonly timeValue = computed(() => {
    const date = this.current();
    return date ? uiDateFormat.time(date) : this.defaultTime();
  });
  protected readonly toggleLabel = computed(() => {
    const date = this.current();
    const what = this.withTime() ? 'la date et l’heure' : 'une date';
    return date ? `Changer ${what}, actuellement ${uiDateFormat.long(date)}${this.withTime() ? ' à ' + uiDateFormat.time(date) : ''}` : `Choisir ${what}`;
  });

  /** Validateur ajouté au contrôle du formulaire : saisie lisible et bornes. */
  private readonly validator: ValidatorFn = (control: AbstractControl): ValidationErrors | null => {
    if (this.invalidText()) return { date: { text: this.text() } };
    const date = toDate(control.value as string | null);
    if (!date) return null;
    const min = this.minDate();
    const max = this.maxDate();
    const show = (d: Date) => (this.withTime() ? `${uiDateFormat.short(d)} ${uiDateFormat.time(d)}` : uiDateFormat.short(d));
    if (min && date < (this.withTime() ? min : startOfDay(min))) return { minDate: { min: show(min) } };
    if (max && date > max) return { maxDate: { max: show(max) } };
    return null;
  };

  constructor() {
    this.validation.attach(this, {
      label: this.label,
      messages: {
        date: () => `Date invalide : ${this.withTime() ? 'jj/mm/aaaa hh:mm' : 'jj/mm/aaaa'} attendu.`,
        minDate: 'La date doit être au plus tôt le {min}.',
        maxDate: 'La date doit être au plus tard le {max}.',
      },
      // Saisie illisible : la valeur devient null, mais c'est l'erreur de format qui renseigne l'utilisateur.
      priority: ['date'],
    });
    warnIfUnlabelled('ui-date-field', () => !!(this.label() || this.ariaLabel()));
    // Texte affiché = valeur formatée (sauf pendant une saisie invalide).
    effect(() => {
      const date = this.current();
      const withTime = this.withTime();
      untracked(() => {
        if (!this.invalidText()) this.text.set(date ? this.format(date, withTime) : '');
      });
    });
    afterNextRender(() => {
      const control = this.validation.control;
      if (control && !control.hasValidator(this.validator)) {
        control.addValidators(this.validator);
        control.updateValueAndValidity({ emitEvent: false });
      }
    });
    // Bornes modifiées : revalidation.
    effect(() => {
      this.minDate();
      this.maxDate();
      untracked(() => this.validation.control?.updateValueAndValidity({ emitEvent: false }));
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

  private bound(value: UiDateInput | 'today' | null): Date | null {
    if (value === 'today') return this.withTime() ? new Date() : startOfDay(new Date());
    return toDate(value);
  }

  private format(date: Date, withTime = this.withTime()): string {
    return withTime ? `${uiDateFormat.short(date)} ${uiDateFormat.time(date)}` : uiDateFormat.short(date);
  }

  private serialize(date: Date): string {
    return this.withTime() ? toIsoDateTime(date) : toIsoDate(date);
  }

  /** Change la valeur (et prévient le formulaire). */
  private setValue(date: Date | null): void {
    this.invalidText.set(false);
    const next = date ? this.serialize(date) : null;
    this.text.set(date ? this.format(date) : '');
    if (next !== this.value()) {
      this.value.set(next);
      this.onChange(next);
    } else this.validation.control?.updateValueAndValidity();
  }

  // ---------------------------------------------------------------- Saisie

  protected onInput(event: Event): void {
    this.text.set((event.target as HTMLInputElement).value);
  }

  /** Saisie validée (sortie du champ, Entrée) : lue, normalisée, ou signalée invalide. */
  protected commitText(): void {
    const raw = this.text().trim();
    if (!raw) return this.setValue(null);
    let date = parseFrenchDate(raw, this.withTime());
    if (date && this.withTime() && !/\d{1,2}[:h]\d{0,2}|\d{1,2}h/i.test(raw.replace(/^[\d/.-]+/, ''))) {
      // Date seule saisie : heure de la valeur courante, sinon heure par défaut.
      const [h, m] = (this.current() ? uiDateFormat.time(this.current() as Date) : this.defaultTime()).split(':').map(Number);
      date = new Date(date.getFullYear(), date.getMonth(), date.getDate(), h || 0, m || 0);
    }
    if (!date) {
      this.invalidText.set(true);
      if (this.value() !== null) {
        this.value.set(null);
        this.onChange(null);
      } else this.validation.control?.updateValueAndValidity();
      return;
    }
    this.setValue(date);
  }

  protected onBlur(): void {
    this.focused.set(false);
    this.commitText();
    this.onTouched();
  }

  protected onInputKeydown(event: KeyboardEvent): void {
    if (event.key === 'Enter') {
      this.commitText();
    } else if (event.key === 'ArrowDown' && event.altKey) {
      event.preventDefault();
      this.openPanel();
    }
  }

  protected clear(): void {
    this.setValue(null);
    this.announcement.set('Date effacée.');
    this.inputRef().nativeElement.focus();
  }

  // ---------------------------------------------------------------- Calendrier

  /** Ouvre le calendrier et donne le focus à la date courante. */
  openPanel(): void {
    if (this.isDisabled() || this.readonly()) return;
    this.commitText();
    const panel = this.panelRef().nativeElement;
    if (!this.open()) panel.showPopover();
  }

  protected togglePanel(): void {
    if (this.open()) this.panelRef().nativeElement.hidePopover();
    else this.openPanel();
  }

  protected onToggle(event: Event): void {
    const opened = (event as ToggleEvent).newState === 'open';
    this.open.set(opened);
    if (opened) {
      this.position();
      // Contenu rendu : taille réelle connue, on replace le panneau avant de donner le focus.
      afterNextRender(
        () => {
          this.position();
          this.picker()?.focus();
        },
        { injector: this.injector },
      );
    } else {
      this.onTouched();
      const active = this.host.ownerDocument.activeElement;
      if (!active || active === this.host.ownerDocument.body || this.panelRef().nativeElement.contains(active)) this.inputRef().nativeElement.focus();
    }
  }

  /** Place le panneau sous le champ (ou au-dessus s'il manque de place), dans la fenêtre. */
  private position(): void {
    const panel = this.panelRef().nativeElement;
    const rect = this.controlRef().nativeElement.getBoundingClientRect();
    const view = this.host.ownerDocument.defaultView;
    if (!view) return;
    const width = panel.offsetWidth;
    const height = panel.offsetHeight;
    const below = view.innerHeight - rect.bottom;
    const top = below >= height + 8 || rect.top < height + 8 ? rect.bottom + 4 : rect.top - height - 4;
    const left = Math.max(8, Math.min(rect.left, view.innerWidth - width - 8));
    panel.style.top = `${Math.max(8, Math.min(top, view.innerHeight - height - 8))}px`;
    panel.style.left = `${left}px`;
  }

  protected onPick(date: Date): void {
    if (this.withTime()) {
      const [h, m] = this.timeValue().split(':').map(Number);
      this.setValue(new Date(date.getFullYear(), date.getMonth(), date.getDate(), h || 0, m || 0));
      this.announcement.set(`${uiDateFormat.long(date)} : réglez l’heure puis validez.`);
    } else {
      this.setValue(date);
      this.panelRef().nativeElement.hidePopover();
      this.inputRef().nativeElement.focus();
      this.announcement.set(`${uiDateFormat.long(date)} choisi.`);
    }
  }

  protected onTime(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    if (!/^\d{2}:\d{2}$/.test(value)) return;
    const [h, m] = value.split(':').map(Number);
    const base = this.current() ?? startOfDay(new Date());
    this.setValue(new Date(base.getFullYear(), base.getMonth(), base.getDate(), h, m));
  }

  protected today(): void {
    const now = new Date();
    if (this.withTime()) {
      const step = this.minuteStep();
      const rounded = new Date(now.getFullYear(), now.getMonth(), now.getDate(), now.getHours(), Math.round(now.getMinutes() / step) * step);
      this.setValue(rounded);
    } else this.onPick(startOfDay(now));
  }

  protected confirm(): void {
    this.panelRef().nativeElement.hidePopover();
    this.inputRef().nativeElement.focus();
  }

  // ---------------------------------------------------------------- ControlValueAccessor

  writeValue(value: unknown): void {
    untracked(() => {
      this.invalidText.set(false);
      const date = toDate(value as UiDateInput | null);
      this.value.set(date ? this.serialize(date) : null);
      this.text.set(date ? this.format(date) : '');
    });
  }

  registerOnChange(fn: (value: string | null) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.formDisabled.set(isDisabled);
  }
}
