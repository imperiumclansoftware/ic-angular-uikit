import {
  ChangeDetectionStrategy,
  Component,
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
} from '@angular/core';
import { uniqueId } from '../core/id';
import {
  UiDateInput,
  addDays,
  addMonths,
  isSameDay,
  isSameMonth,
  isoWeek,
  monthMatrix,
  startOfDay,
  startOfWeek,
  toDate,
  toIsoDate,
  uiDateFormat,
  weekdayNames,
} from './date-utils';

/**
 * Calendrier mensuel pour choisir une date (motif ARIA « date picker » : grille, tabindex itinérant). Clavier :
 * flèches (jour, semaine), Origine / Fin (début / fin de semaine), Page préc. / suiv. (mois), Maj + Page (année),
 * Entrée ou Espace pour choisir. Dates hors `min` / `max` ou refusées par `dateFilter` : non sélectionnables.
 * Aujourd'hui est marqué (`aria-current="date"`).
 *
 * ```html
 * <ui-date-picker [(value)]="day" min="2026-01-01" />
 * ```
 * Valeur : `AAAA-MM-JJ` ou `null`. Utilisé par `ui-date-field` ; utilisable seul (calendrier affiché en permanence).
 *
 * Mode période (`rangeStart` / `rangeEnd`, utilisé par `ui-date-range-field`) : les jours de la période sont
 * sélectionnés (`aria-multiselectable`) ; tant que la fin manque, la période se prévisualise jusqu'au jour survolé ou
 * ayant le focus. `value` est alors ignorée.
 * @category Formulaires
 */
@Component({
  selector: 'ui-date-picker',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'ui-date-picker' },
  templateUrl: './date-picker.html',
  styleUrl: './date-picker.css',
})
export class UiDatePicker {
  /** Date choisie (`AAAA-MM-JJ`), liaison `[(value)]`. */
  readonly value = model<string | null>(null);
  /** Date la plus ancienne autorisée. */
  readonly min = input<UiDateInput | null>(null);
  /** Date la plus récente autorisée. */
  readonly max = input<UiDateInput | null>(null);
  /** Filtre : `false` rend la date non sélectionnable (jours fériés, week-ends…). */
  readonly dateFilter = input<(date: Date) => boolean>();
  /** Affiche les numéros de semaine ISO. */
  readonly weekNumbers = input(false, { transform: booleanAttribute });
  /** Mois affiché au départ quand aucune date n'est choisie (défaut : aujourd'hui). */
  readonly startAt = input<UiDateInput | null>(null);
  /** Nom accessible du calendrier. */
  readonly ariaLabel = input('Calendrier');
  /** Date de référence « aujourd'hui » (tests, démonstrations). */
  readonly today = input<UiDateInput | null>(null);

  /** Début de période (mode période). */
  readonly rangeStart = input<UiDateInput | null>(null);
  /** Fin de période (mode période). */
  readonly rangeEnd = input<UiDateInput | null>(null);

  /** Une date a été choisie (clic, Entrée, Espace). */
  readonly dateSelected = output<Date>();

  protected readonly baseId = uniqueId('ui-date-picker');
  private readonly host = inject(ElementRef<HTMLElement>).nativeElement as HTMLElement;
  private readonly injector = inject(Injector);
  /** Date qui a le focus (tabindex 0) ; son mois est affiché. */
  readonly focused = signal<Date>(startOfDay(new Date()));

  protected readonly todayDate = computed(() => startOfDay(toDate(this.today()) ?? new Date()));
  protected readonly selectedDate = computed(() => toDate(this.value()));
  /** Jour survolé (aperçu de période). */
  protected readonly hovered = signal<Date | null>(null);
  private readonly startDay = computed(() => {
    const d = toDate(this.rangeStart());
    return d ? startOfDay(d) : null;
  });
  private readonly endDay = computed(() => {
    const d = toDate(this.rangeEnd());
    return d ? startOfDay(d) : null;
  });
  /** Mode période actif (un début est connu). */
  protected readonly rangeMode = computed(() => !!this.startDay());
  /** Période affichée : choisie, ou prévisualisée jusqu'au jour survolé / ayant le focus. */
  protected readonly shownRange = computed<{ start: Date; end: Date; preview: boolean } | null>(() => {
    const start = this.startDay();
    if (!start) return null;
    const end = this.endDay();
    if (end) return end < start ? { start: end, end: start, preview: false } : { start, end, preview: false };
    const target = this.hovered() ?? this.focused();
    return target < start ? { start, end: start, preview: true } : { start, end: target, preview: true };
  });
  protected readonly minDate = computed(() => {
    const d = toDate(this.min());
    return d ? startOfDay(d) : null;
  });
  protected readonly maxDate = computed(() => {
    const d = toDate(this.max());
    return d ? startOfDay(d) : null;
  });
  protected readonly weeks = computed(() => monthMatrix(this.focused()));
  protected readonly dayNames = computed(() => {
    const long = weekdayNames('long');
    return weekdayNames('short').map((short, i) => ({ short: short.replace('.', ''), long: long[i] }));
  });
  protected readonly title = computed(() => uiDateFormat.month(this.focused()));
  protected readonly prevDisabled = computed(() => {
    const min = this.minDate();
    return !!min && startOfDay(addDays(new Date(this.focused().getFullYear(), this.focused().getMonth(), 1), -1)) < min;
  });
  protected readonly nextDisabled = computed(() => {
    const max = this.maxDate();
    return !!max && new Date(this.focused().getFullYear(), this.focused().getMonth() + 1, 1) > max;
  });

  constructor() {
    // Le mois affiché suit la valeur (ou startAt) quand elle change de l'extérieur.
    effect(() => {
      const target = this.selectedDate() ?? toDate(this.startAt()) ?? this.todayDate();
      untracked(() => this.focused.set(startOfDay(target)));
    });
  }

  /** Une date est sélectionnable (bornes et filtre). */
  isEnabled(date: Date): boolean {
    const min = this.minDate();
    const max = this.maxDate();
    if (min && date < min) return false;
    if (max && date > max) return false;
    const filter = this.dateFilter();
    return !filter || filter(date);
  }

  /** Donne le focus à la date active de la grille. */
  focus(): void {
    this.host.querySelector<HTMLElement>('[role="gridcell"][tabindex="0"]')?.focus();
  }

  protected isSelected(date: Date): boolean {
    if (this.rangeMode()) {
      const range = this.shownRange();
      if (!range) return false;
      return range.preview ? isSameDay(date, range.start) : date >= range.start && date <= range.end;
    }
    return isSameDay(date, this.selectedDate());
  }
  /** Jour dans la période (choisie ou prévisualisée), hors bornes. */
  protected inRange(date: Date): boolean {
    const range = this.shownRange();
    return !!range && date > range.start && date < range.end;
  }
  protected isRangeStart(date: Date): boolean {
    return isSameDay(date, this.shownRange()?.start);
  }
  protected isRangeEnd(date: Date): boolean {
    const range = this.shownRange();
    return !!range && isSameDay(date, range.end) && !(range.preview && isSameDay(range.start, range.end));
  }
  protected isPreview(): boolean {
    return !!this.shownRange()?.preview;
  }
  protected isToday(date: Date): boolean {
    return isSameDay(date, this.todayDate());
  }
  protected isFocused(date: Date): boolean {
    return isSameDay(date, this.focused());
  }
  protected inMonth(date: Date): boolean {
    return isSameMonth(date, this.focused());
  }
  protected label(date: Date): string {
    return uiDateFormat.long(date);
  }
  protected week(row: Date[]): number {
    return isoWeek(row[0]);
  }
  protected iso(date: Date): string {
    return toIsoDate(date);
  }

  protected select(date: Date): void {
    if (!this.isEnabled(date)) return;
    this.focused.set(date);
    this.value.set(toIsoDate(date));
    this.dateSelected.emit(date);
  }

  protected moveMonth(delta: number): void {
    this.focused.set(addMonths(this.focused(), delta));
  }

  protected onKeydown(event: KeyboardEvent): void {
    const current = this.focused();
    let next: Date;
    switch (event.key) {
      case 'ArrowLeft':
        next = addDays(current, -1);
        break;
      case 'ArrowRight':
        next = addDays(current, 1);
        break;
      case 'ArrowUp':
        next = addDays(current, -7);
        break;
      case 'ArrowDown':
        next = addDays(current, 7);
        break;
      case 'Home':
        next = startOfWeek(current);
        break;
      case 'End':
        next = addDays(startOfWeek(current), 6);
        break;
      case 'PageUp':
        next = addMonths(current, event.shiftKey ? -12 : -1);
        break;
      case 'PageDown':
        next = addMonths(current, event.shiftKey ? 12 : 1);
        break;
      case 'Enter':
      case ' ':
        event.preventDefault();
        this.select(current);
        return;
      default:
        return;
    }
    event.preventDefault();
    const min = this.minDate();
    const max = this.maxDate();
    if (min && next < min) next = min;
    if (max && next > max) next = max;
    this.focused.set(next);
    afterNextRender(() => this.focus(), { injector: this.injector });
  }
}
