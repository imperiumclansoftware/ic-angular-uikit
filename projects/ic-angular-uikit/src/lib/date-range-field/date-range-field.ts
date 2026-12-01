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
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { AbstractControl, ControlValueAccessor, ValidationErrors, ValidatorFn } from '@angular/forms';
import { warnIfUnlabelled } from '../core/a11y';
import { uniqueId } from '../core/id';
import { UiDatePicker } from '../date-picker/date-picker';
import { UiDateInput, addDays, addMonths, diffDays, parseFrenchDate, startOfDay, startOfMonth, startOfWeek, toDate, toIsoDate, uiDateFormat } from '../date-picker/date-utils';
import { UiFieldMessage } from '../validation/field-message';
import { UiFieldValidation } from '../validation/field-validation';

/** Période : dates `AAAA-MM-JJ` incluses ; une borne peut manquer pendant la saisie. */
export interface UiDateRange {
  start: string | null;
  end: string | null;
}

/** Raccourci de période proposé dans le calendrier (« 7 derniers jours »…). */
export interface UiDateRangePreset {
  label: string;
  /** Calcule la période à partir d'aujourd'hui. */
  range: (today: Date) => { start: Date; end: Date };
}

/** Raccourcis par défaut de `ui-date-range-field`. */
export const UI_DATE_RANGE_PRESETS: readonly UiDateRangePreset[] = [
  { label: 'Aujourd’hui', range: (t) => ({ start: t, end: t }) },
  { label: '7 derniers jours', range: (t) => ({ start: addDays(t, -6), end: t }) },
  { label: '30 derniers jours', range: (t) => ({ start: addDays(t, -29), end: t }) },
  { label: 'Cette semaine', range: (t) => ({ start: startOfWeek(t), end: addDays(startOfWeek(t), 6) }) },
  { label: 'Ce mois-ci', range: (t) => ({ start: startOfMonth(t), end: addDays(startOfMonth(addMonths(t, 1)), -1) }) },
  { label: 'Mois dernier', range: (t) => ({ start: startOfMonth(addMonths(t, -1)), end: addDays(startOfMonth(t), -1) }) },
  { label: 'Cette année', range: (t) => ({ start: new Date(t.getFullYear(), 0, 1), end: new Date(t.getFullYear(), 11, 31) }) },
];

/** Nombre de jours d'une période, bornes incluses (« 1 jour », « 7 jours »). */
export function dateRangeDays(start: Date, end: Date): number {
  return Math.abs(diffDays(start, end)) + 1;
}

type Bound = 'start' | 'end';

/**
 * Champ de période : deux dates (début et fin incluses) saisies au clavier en français (« 01/12/2026 ») ou choisies
 * dans un calendrier (bouton, ou Alt + flèche bas) : un premier choix fixe le début, un second la fin, avec aperçu
 * de la période au survol ou au clavier. Des raccourcis (« 7 derniers jours », « Ce mois-ci »…) sont proposés à côté
 * du calendrier (`presets`, `[]` pour les masquer). La durée s'affiche sous le champ.
 *
 * Valeur : `{ start, end }` (`AAAA-MM-JJ`) ou `null` quand les deux dates sont vides. Validation :
 * `Validators.required`, erreurs `date` (saisie illisible), `dateRangeIncomplete` (une seule date),
 * `dateRangeOrder` (fin avant début), `minDate` / `maxDate`, `dateRangeMaxDays` (`maxDays`), en français.
 *
 * ```html
 * <ui-date-range-field label="Congés" [formControl]="leave" min="today" [maxDays]="30" />
 * ```
 * @category Formulaires
 */
@Component({
  selector: 'ui-date-range-field',
  imports: [UiFieldMessage, UiDatePicker],
  changeDetection: ChangeDetectionStrategy.OnPush,
  hostDirectives: [
    {
      directive: UiFieldValidation,
      inputs: ['error', 'errorMessages', 'showErrorsWhen', 'showSuccess', 'successMessage'],
    },
  ],
  host: {
    '[class]': '"ui-field ui-date-range-field ui-field--" + size()',
    '[class.ui-field--invalid]': 'validation.state().status === "invalid"',
    '[class.ui-field--valid]': 'validation.state().status === "valid"',
    '[class.ui-field--disabled]': 'isDisabled()',
    '[class.ui-field--focused]': 'focused()',
  },
  templateUrl: './date-range-field.html',
  styleUrls: ['../core/field.css', '../date-field/date-field.css', './date-range-field.css'],
})
export class UiDateRangeField implements ControlValueAccessor {
  /** Période `{ start, end }` (`AAAA-MM-JJ`), `null` si vide. Liaison `[(value)]`. */
  readonly value = model<UiDateRange | null>(null);
  readonly label = input<string>();
  readonly ariaLabel = input<string>();
  /** Aide (défaut : la durée de la période, ou le format attendu). */
  readonly hint = input<string>();
  /** Nom accessible de la date de début. */
  readonly startLabel = input('Date de début');
  /** Nom accessible de la date de fin. */
  readonly endLabel = input('Date de fin');
  /** Borne basse (date ou `'today'`). */
  readonly min = input<UiDateInput | 'today' | null>(null);
  /** Borne haute (date ou `'today'`). */
  readonly max = input<UiDateInput | 'today' | null>(null);
  /** Durée maximale en jours (bornes incluses). */
  readonly maxDays = input(undefined, { transform: (v: unknown) => (v === undefined || v === null || v === '' ? undefined : numberAttribute(v)) });
  /** Filtre : `false` rend une date non sélectionnable dans le calendrier. */
  readonly dateFilter = input<(date: Date) => boolean>();
  /** Raccourcis proposés à côté du calendrier (`[]` : aucun). */
  readonly presets = input<readonly UiDateRangePreset[]>(UI_DATE_RANGE_PRESETS);
  /** Numéros de semaine dans le calendrier. */
  readonly weekNumbers = input(false, { transform: booleanAttribute });
  /** Date de référence « aujourd'hui » (tests, démonstrations). */
  readonly today = input<UiDateInput | null>(null);
  readonly size = input<'sm' | 'md' | 'lg'>('md');
  readonly required = input(false, { transform: booleanAttribute });
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly readonly = input(false, { transform: booleanAttribute });

  /** Émis quand une période complète est choisie (calendrier, raccourci ou saisie). */
  readonly rangeSelected = output<{ start: Date; end: Date }>();

  /** @internal */
  protected readonly validation = inject(UiFieldValidation);
  protected readonly baseId = uniqueId('ui-date-range-field');
  protected readonly labelId = `${this.baseId}-label`;
  protected readonly startId = `${this.baseId}-start`;
  protected readonly endId = `${this.baseId}-end`;
  protected readonly messageId = `${this.baseId}-message`;
  protected readonly panelId = `${this.baseId}-panel`;
  protected readonly focused = signal(false);
  protected readonly open = signal(false);
  protected readonly startText = signal('');
  protected readonly endText = signal('');
  /** Saisies illisibles (erreur `date`). */
  protected readonly invalid = signal<{ start: boolean; end: boolean }>({ start: false, end: false });
  protected readonly announcement = signal('');
  /** Début choisi dans le calendrier, fin attendue. */
  protected readonly pickingEnd = signal(false);
  private readonly formDisabled = signal(false);
  private readonly host = inject(ElementRef<HTMLElement>).nativeElement as HTMLElement;
  private readonly injector = inject(Injector);
  private readonly panelRef = viewChild.required<ElementRef<HTMLElement>>('panel');
  private readonly controlRef = viewChild.required<ElementRef<HTMLElement>>('control');
  private readonly startRef = viewChild.required<ElementRef<HTMLInputElement>>('startInput');
  private readonly endRef = viewChild.required<ElementRef<HTMLInputElement>>('endInput');
  private readonly picker = viewChild(UiDatePicker);
  private onChange: (value: UiDateRange | null) => void = () => undefined;
  private onTouched: () => void = () => undefined;

  protected readonly isDisabled = computed(() => this.disabled() || this.formDisabled());
  protected readonly isRequired = computed(() => this.required() || this.validation.required());
  protected readonly startDate = computed(() => toDate(this.value()?.start));
  protected readonly endDate = computed(() => toDate(this.value()?.end));
  protected readonly todayDate = computed(() => startOfDay(toDate(this.today()) ?? new Date()));
  protected readonly minDate = computed(() => this.bound(this.min()));
  protected readonly maxDate = computed(() => this.bound(this.max()));
  protected readonly hasValue = computed(() => !!(this.value()?.start || this.value()?.end));
  /** Durée de la période complète et ordonnée. */
  protected readonly days = computed(() => {
    const start = this.startDate();
    const end = this.endDate();
    return start && end && end >= start ? dateRangeDays(start, end) : null;
  });
  protected readonly summary = computed(() => {
    const start = this.startDate();
    const end = this.endDate();
    const days = this.days();
    if (!start || !end || days === null) return '';
    return `Du ${uiDateFormat.long(start)} au ${uiDateFormat.long(end)} (${days} jour${days > 1 ? 's' : ''})`;
  });
  protected readonly defaultHint = computed(() => {
    const days = this.days();
    return days === null ? 'Format : jj/mm/aaaa' : `${days} jour${days > 1 ? 's' : ''}`;
  });
  protected readonly toggleLabel = computed(() => (this.summary() ? `Changer la période, actuellement ${this.summary().replace(/^Du/, 'du')}` : 'Choisir la période'));
  /** Filtre du calendrier : filtre fourni et durée maximale pendant le choix de la fin. */
  protected readonly pickerFilter = computed(() => {
    const filter = this.dateFilter();
    const max = this.maxDays();
    const start = this.pickingEnd() ? this.startDate() : null;
    if (!filter && (!max || !start)) return undefined;
    return (date: Date) => (!filter || filter(date)) && (!max || !start || date < start || dateRangeDays(start, date) <= max);
  });
  protected readonly visiblePresets = computed(() => {
    const today = this.todayDate();
    const min = this.minDate();
    const max = this.maxDate();
    const maxDays = this.maxDays();
    return this.presets()
      .map((preset) => ({ label: preset.label, ...preset.range(today) }))
      .filter((p) => (!min || p.start >= min) && (!max || p.end <= max) && (!maxDays || dateRangeDays(p.start, p.end) <= maxDays));
  });

  /** Validateur ajouté au contrôle du formulaire. */
  private readonly validator: ValidatorFn = (control: AbstractControl): ValidationErrors | null => {
    const bad = this.invalid();
    if (bad.start || bad.end) return { date: { text: bad.start ? this.startText() : this.endText() } };
    const value = control.value as UiDateRange | null;
    const start = toDate(value?.start);
    const end = toDate(value?.end);
    if (!start && !end) return null;
    if (!start || !end) return { dateRangeIncomplete: { missing: start ? 'fin' : 'début' } };
    if (end < start) return { dateRangeOrder: true };
    const min = this.minDate();
    const max = this.maxDate();
    if (min && start < min) return { minDate: { min: uiDateFormat.short(min) } };
    if (max && end > max) return { maxDate: { max: uiDateFormat.short(max) } };
    const maxDays = this.maxDays();
    if (maxDays && dateRangeDays(start, end) > maxDays) return { dateRangeMaxDays: { max: maxDays, actual: dateRangeDays(start, end) } };
    return null;
  };

  constructor() {
    this.validation.attach(this, {
      label: this.label,
      messages: {
        date: 'Date invalide : jj/mm/aaaa attendu.',
        dateRangeIncomplete: 'Renseignez la date de {missing}.',
        dateRangeOrder: 'La date de fin doit suivre la date de début.',
        minDate: 'La période doit commencer au plus tôt le {min}.',
        maxDate: 'La période doit finir au plus tard le {max}.',
        dateRangeMaxDays: 'La période ne peut dépasser {max} jours ({actual} choisis).',
      },
      priority: ['date', 'dateRangeIncomplete'],
    });
    warnIfUnlabelled('ui-date-range-field', () => !!(this.label() || this.ariaLabel()));
    // Textes affichés = valeur formatée (sauf pendant une saisie invalide).
    effect(() => {
      const start = this.startDate();
      const end = this.endDate();
      untracked(() => {
        const bad = this.invalid();
        if (!bad.start) this.startText.set(start ? uiDateFormat.short(start) : '');
        if (!bad.end) this.endText.set(end ? uiDateFormat.short(end) : '');
      });
    });
    afterNextRender(() => {
      const control = this.validation.control;
      if (control && !control.hasValidator(this.validator)) {
        control.addValidators(this.validator);
        control.updateValueAndValidity({ emitEvent: false });
      }
    });
    effect(() => {
      this.minDate();
      this.maxDate();
      this.maxDays();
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
    if (value === 'today') return this.todayDate();
    const date = toDate(value);
    return date ? startOfDay(date) : null;
  }

  /** Change la période (et prévient le formulaire) ; le texte d'une borne illisible est conservé. */
  private setRange(start: Date | null, end: Date | null): void {
    const bad = this.invalid();
    if (!bad.start) this.startText.set(start ? uiDateFormat.short(start) : '');
    if (!bad.end) this.endText.set(end ? uiDateFormat.short(end) : '');
    const next: UiDateRange | null = start || end ? { start: start ? toIsoDate(start) : null, end: end ? toIsoDate(end) : null } : null;
    const current = this.value();
    if (next?.start !== current?.start || next?.end !== current?.end) {
      this.value.set(next);
      this.onChange(next);
      if (start && end && end >= start) this.rangeSelected.emit({ start, end });
    } else this.validation.control?.updateValueAndValidity();
  }

  /** Remplace toute la période (calendrier, raccourci, effacement) : les erreurs de saisie disparaissent. */
  private replaceRange(start: Date | null, end: Date | null): void {
    this.invalid.set({ start: false, end: false });
    this.setRange(start, end);
  }

  // ---------------------------------------------------------------- Saisie

  protected onInput(bound: Bound, event: Event): void {
    (bound === 'start' ? this.startText : this.endText).set((event.target as HTMLInputElement).value);
  }

  /** Saisie validée (sortie du champ, Entrée) : lue et normalisée, ou signalée illisible (borne vidée). */
  protected commit(bound: Bound): void {
    const raw = (bound === 'start' ? this.startText() : this.endText()).trim();
    const date = raw ? parseFrenchDate(raw) : null;
    this.invalid.update((v) => ({ ...v, [bound]: !!raw && !date }));
    this.setRange(bound === 'start' ? date : this.startDate(), bound === 'end' ? date : this.endDate());
  }

  protected onBlur(bound: Bound): void {
    this.focused.set(false);
    this.commit(bound);
    this.onTouched();
  }

  protected onKeydown(bound: Bound, event: KeyboardEvent): void {
    if (event.key === 'Enter') {
      this.commit(bound);
    } else if (event.key === 'ArrowDown' && event.altKey) {
      event.preventDefault();
      this.openPanel();
    }
  }

  protected clear(): void {
    this.pickingEnd.set(false);
    this.replaceRange(null, null);
    this.announcement.set('Période effacée.');
    this.startRef().nativeElement.focus();
  }

  // ---------------------------------------------------------------- Calendrier

  /** Ouvre le calendrier, focus sur le début de la période (ou aujourd'hui). */
  openPanel(): void {
    if (this.isDisabled() || this.readonly()) return;
    if (!this.open()) this.panelRef().nativeElement.showPopover();
  }

  protected togglePanel(): void {
    if (this.open()) this.panelRef().nativeElement.hidePopover();
    else this.openPanel();
  }

  protected onToggle(event: Event): void {
    const opened = (event as ToggleEvent).newState === 'open';
    this.open.set(opened);
    if (opened) {
      this.pickingEnd.set(false);
      this.position();
      this.announcement.set('Choisissez la date de début.');
      // Contenu rendu : taille réelle connue, on replace le panneau avant de donner le focus.
      afterNextRender(
        () => {
          this.position();
          this.picker()?.focus();
        },
        { injector: this.injector },
      );
    } else {
      // Fermé au milieu d'un choix : la période incomplète est signalée par la validation.
      this.pickingEnd.set(false);
      this.onTouched();
      const active = this.host.ownerDocument.activeElement;
      if (!active || active === this.host.ownerDocument.body || this.panelRef().nativeElement.contains(active)) this.startRef().nativeElement.focus();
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

  /** Premier choix : début ; second : fin (un jour antérieur au début redevient le début). */
  protected onPick(date: Date): void {
    const start = this.startDate();
    if (!this.pickingEnd() || !start || date < start) {
      this.pickingEnd.set(true);
      this.replaceRange(date, null);
      this.announcement.set(`Début : ${uiDateFormat.long(date)}. Choisissez la date de fin.`);
      return;
    }
    this.pickingEnd.set(false);
    this.replaceRange(start, date);
    this.announcement.set(`Période choisie : ${this.summary()}.`);
    this.endRef().nativeElement.focus();
    this.panelRef().nativeElement.hidePopover();
  }

  protected applyPreset(preset: { label: string; start: Date; end: Date }): void {
    this.pickingEnd.set(false);
    this.replaceRange(preset.start, preset.end);
    this.announcement.set(`${preset.label} : ${this.summary()}.`);
    this.startRef().nativeElement.focus();
    this.panelRef().nativeElement.hidePopover();
  }

  protected isActivePreset(preset: { start: Date; end: Date }): boolean {
    const start = this.startDate();
    const end = this.endDate();
    return !!start && !!end && toIsoDate(start) === toIsoDate(preset.start) && toIsoDate(end) === toIsoDate(preset.end);
  }

  // ---------------------------------------------------------------- ControlValueAccessor

  writeValue(value: unknown): void {
    untracked(() => {
      this.invalid.set({ start: false, end: false });
      const range = value as { start?: UiDateInput | null; end?: UiDateInput | null } | null;
      const start = toDate(range?.start ?? null);
      const end = toDate(range?.end ?? null);
      this.value.set(start || end ? { start: start ? toIsoDate(start) : null, end: end ? toIsoDate(end) : null } : null);
      this.startText.set(start ? uiDateFormat.short(start) : '');
      this.endText.set(end ? uiDateFormat.short(end) : '');
    });
  }

  registerOnChange(fn: (value: UiDateRange | null) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.formDisabled.set(isDisabled);
  }
}
