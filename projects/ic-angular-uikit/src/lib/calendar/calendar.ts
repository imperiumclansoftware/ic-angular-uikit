import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  Directive,
  ElementRef,
  TemplateRef,
  afterNextRender,
  booleanAttribute,
  computed,
  contentChild,
  effect,
  inject,
  input,
  model,
  numberAttribute,
  output,
  signal,
  untracked,
  Injector,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { uniqueId } from '../core/id';
import {
  UiDateInput,
  addDays,
  addMinutes,
  addMonths,
  isSameDay,
  isSameMonth,
  minutesOfDay,
  monthMatrix,
  startOfDay,
  startOfMonth,
  startOfWeek,
  toDate,
  toIsoDate,
  uiDateFormat,
  weekdayNames,
} from '../date-picker/date-utils';
import { UiCalendarEvent, UiResolvedEvent, eventLabel, eventTime, eventsBetween, isMultiDay, layoutDay, resolveEvents } from './calendar-event';

/** Vue de l'agenda. */
export type UiCalendarView = 'month' | 'week' | 'day' | 'list';

/** Période affichée (événement `rangeChange`) : charger les événements de `[start, end[`. */
export interface UiCalendarRange {
  start: Date;
  end: Date;
  view: UiCalendarView;
}

/** Clic sur un jour ou un créneau (création d'événement). */
export interface UiCalendarDateClick {
  date: Date;
  /** Jour entier (vue mois, en-tête de jour) ou créneau horaire. */
  allDay: boolean;
}

/** Contexte du template `uiCalendarEvent`. */
export interface UiCalendarEventContext {
  $implicit: UiCalendarEvent;
  start: Date;
  end: Date;
  allDay: boolean;
}

/**
 * Contenu sur mesure d'un événement (le bouton et son libellé accessible restent fournis par le composant).
 *
 * ```html
 * <ng-template uiCalendarEvent let-event let-start="start">{{ event.title }}</ng-template>
 * ```
 */
@Directive({ selector: 'ng-template[uiCalendarEvent]' })
export class UiCalendarEventTemplate {
  readonly template = inject<TemplateRef<UiCalendarEventContext>>(TemplateRef);
}

const VIEW_LABELS: Record<UiCalendarView, string> = { month: 'Mois', week: 'Semaine', day: 'Jour', list: 'Liste' };

/**
 * Agenda : vues mois, semaine, jour et liste ; barre de navigation (Aujourd'hui, précédent, suivant, choix de la
 * vue), événements sur plusieurs jours et journées entières, événements qui se chevauchent côte à côte, ligne de
 * l'heure actuelle. Chaque événement est un bouton au libellé complet (titre, date, horaire, lieu) ; un jour ou un
 * créneau cliqué émet `dateClick` (création), le numéro du jour mène à la vue jour.
 *
 * Les événements sont fournis par `events` ; `rangeChange` indique la période affichée pour les charger depuis
 * une API.
 *
 * ```html
 * <ui-calendar [events]="events" [(view)]="view" [(date)]="day" (eventClick)="open($event)" (dateClick)="create($event)" />
 * ```
 * @cssprop --ui-calendar-hour-height - Hauteur d'une heure en vues semaine et jour (défaut : `3rem`).
 * @cssprop --ui-calendar-height - Hauteur de la zone horaire défilante (défaut : `32rem`).
 * @category Affichage
 */
@Component({
  selector: 'ui-calendar',
  imports: [NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'ui-calendar', '[class]': "'ui-calendar--' + view()" },
  templateUrl: './calendar.html',
  styleUrl: './calendar.css',
})
export class UiCalendar {
  /** Événements. */
  readonly events = input<readonly UiCalendarEvent[]>([]);
  /** Vue affichée (liaison `[(view)]`). */
  readonly view = model<UiCalendarView>('month');
  /** Jour de référence (`AAAA-MM-JJ`, liaison `[(date)]`) ; défaut : aujourd'hui. */
  readonly date = model<string | null>(null);
  /** Vues proposées dans la barre. */
  readonly views = input<readonly UiCalendarView[]>(['month', 'week', 'day', 'list']);
  /** Première et dernière heure affichées (vues semaine et jour). */
  readonly startHour = input(7, { transform: (v: unknown) => Math.max(0, Math.min(23, numberAttribute(v, 7))) });
  readonly endHour = input(21, { transform: (v: unknown) => Math.max(1, Math.min(24, numberAttribute(v, 21))) });
  /** Durée d'un créneau cliquable, en minutes. */
  readonly slotMinutes = input(30, { transform: (v: unknown) => Math.max(5, numberAttribute(v, 30)) });
  /** Semaine de travail (lundi → vendredi) en vue semaine. */
  readonly workWeek = input(false, { transform: booleanAttribute });
  /** Événements visibles par jour en vue mois (les autres : « + N autres »). */
  readonly maxPerDay = input(3, { transform: (v: unknown) => Math.max(1, numberAttribute(v, 3)) });
  /** Nom accessible de l'agenda. */
  readonly ariaLabel = input('Agenda');
  /** Niveau des titres de jour (vue liste). */
  readonly headingLevel = input(3, { transform: numberAttribute });
  /** Date et heure de référence « maintenant » (tests, démonstrations). */
  readonly now = input<UiDateInput | null>(null);

  /** Clic sur un événement. */
  readonly eventClick = output<UiCalendarEvent>();
  /** Clic sur un jour ou un créneau libre. */
  readonly dateClick = output<UiCalendarDateClick>();
  /** Période affichée (au démarrage puis à chaque navigation). */
  readonly rangeChange = output<UiCalendarRange>();

  protected readonly custom = contentChild(UiCalendarEventTemplate);
  protected readonly baseId = uniqueId('ui-calendar');
  protected readonly viewLabels = VIEW_LABELS;
  private readonly host = inject(ElementRef<HTMLElement>).nativeElement as HTMLElement;
  private readonly injector = inject(Injector);
  private readonly tick = signal(Date.now());

  protected readonly nowDate = computed(() => {
    this.tick();
    return toDate(this.now()) ?? new Date();
  });
  /** Jour de référence. */
  readonly anchor = computed(() => startOfDay(toDate(this.date()) ?? this.nowDate()));
  protected readonly resolved = computed(() => resolveEvents(this.events()));
  protected readonly weekdays = computed(() => weekdayNames('long'));
  protected readonly weekdaysShort = computed(() => weekdayNames('short').map((d) => d.replace('.', '')));

  /** Période affichée. */
  readonly range = computed<UiCalendarRange>(() => {
    const view = this.view();
    const day = this.anchor();
    if (view === 'month') {
      const weeks = monthMatrix(day);
      return { view, start: weeks[0][0], end: addDays(weeks[5][6], 1) };
    }
    if (view === 'week') {
      const start = startOfWeek(day);
      return { view, start, end: addDays(start, this.workWeek() ? 5 : 7) };
    }
    if (view === 'day') return { view, start: day, end: addDays(day, 1) };
    const start = startOfMonth(day);
    return { view, start, end: addMonths(start, 1) };
  });

  protected readonly title = computed(() => {
    const { view, start, end } = this.range();
    if (view === 'month' || view === 'list') return uiDateFormat.month(this.anchor());
    if (view === 'day') return uiDateFormat.long(start);
    const last = addDays(end, -1);
    const sameMonth = isSameMonth(start, last);
    const fmt = new Intl.DateTimeFormat('fr-FR', sameMonth ? { day: 'numeric' } : { day: 'numeric', month: 'long' });
    return `${fmt.format(start)} – ${new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }).format(last)}`;
  });

  // ---------------------------------------------------------------- Vue mois

  protected readonly weeks = computed(() => monthMatrix(this.anchor()));
  /** Événements par jour (clé AAAA-MM-JJ) dans la période. */
  protected readonly byDay = computed(() => {
    const map = new Map<string, UiResolvedEvent[]>();
    const { start, end } = this.range();
    for (const item of eventsBetween(this.resolved(), start, end)) {
      for (let d = startOfDay(item.start); d < item.end && d < end; d = addDays(d, 1)) {
        if (d < start) continue;
        const key = toIsoDate(d);
        const list = map.get(key) ?? [];
        list.push(item);
        map.set(key, list);
      }
    }
    // Journées entières et événements longs d'abord.
    map.forEach((list) => list.sort((a, b) => Number(isMultiDay(b)) - Number(isMultiDay(a)) || a.start.getTime() - b.start.getTime()));
    return map;
  });

  // ---------------------------------------------------------------- Vues semaine et jour

  protected readonly days = computed(() => {
    const { start, end } = this.range();
    const days: Date[] = [];
    for (let d = start; d < end; d = addDays(d, 1)) days.push(d);
    return days;
  });
  protected readonly hours = computed(() => Array.from({ length: Math.max(1, this.endHour() - this.startHour()) }, (_, i) => this.startHour() + i));
  protected readonly timed = computed(() => {
    const resolved = this.resolved();
    return new Map(this.days().map((day) => [toIsoDate(day), layoutDay(resolved, day, this.startHour(), this.endHour())]));
  });
  protected readonly nowTop = computed(() => {
    const now = this.nowDate();
    const minutes = minutesOfDay(now) - this.startHour() * 60;
    const span = (this.endHour() - this.startHour()) * 60;
    return minutes >= 0 && minutes <= span ? (minutes / span) * 100 : null;
  });

  // ---------------------------------------------------------------- Vue liste

  protected readonly agenda = computed(() =>
    this.days()
      .map((day) => ({ day, items: (this.byDay().get(toIsoDate(day)) ?? []).slice().sort((a, b) => a.start.getTime() - b.start.getTime()) }))
      .filter((d) => d.items.length),
  );

  constructor() {
    let last = '';
    effect(() => {
      const range = this.range();
      const key = `${range.view}|${range.start.getTime()}|${range.end.getTime()}`;
      if (key === last) return;
      last = key;
      untracked(() => this.rangeChange.emit(range));
    });
    // La ligne « maintenant » avance toutes les minutes.
    const view = this.host.ownerDocument.defaultView;
    const timer = view?.setInterval(() => this.tick.set(Date.now()), 60_000);
    inject(DestroyRef).onDestroy(() => view?.clearInterval(timer));
    // Vues horaires : la zone défile jusqu'à l'heure courante (ou au premier événement).
    effect(() => {
      const view = this.view();
      this.anchor();
      if (view !== 'week' && view !== 'day') return;
      untracked(() => afterNextRender(() => this.scrollToNow(), { injector: this.injector }));
    });
  }

  // ---------------------------------------------------------------- Navigation

  /** Période précédente / suivante. */
  move(delta: number): void {
    const view = this.view();
    const day = this.anchor();
    const next = view === 'month' || view === 'list' ? addMonths(day, delta) : addDays(day, view === 'week' ? 7 * delta : delta);
    this.date.set(toIsoDate(next));
  }

  /** Revient à aujourd'hui. */
  goToday(): void {
    this.date.set(toIsoDate(this.nowDate()));
  }

  /** Ouvre un jour en vue jour. */
  openDay(day: Date): void {
    this.date.set(toIsoDate(day));
    if (this.views().includes('day')) this.view.set('day');
  }

  private scrollToNow(): void {
    const scroller = this.host.querySelector<HTMLElement>('.ui-cal__scroll');
    if (!scroller) return;
    const top = this.nowTop();
    const target = top !== null ? (top / 100) * scroller.scrollHeight - scroller.clientHeight / 3 : 0;
    scroller.scrollTop = Math.max(0, target);
  }

  // ---------------------------------------------------------------- Affichage

  protected key(day: Date): string {
    return toIsoDate(day);
  }
  protected isToday(day: Date): boolean {
    return isSameDay(day, this.nowDate());
  }
  protected inMonth(day: Date): boolean {
    return isSameMonth(day, this.anchor());
  }
  protected label(item: UiResolvedEvent): string {
    return eventLabel(item);
  }
  protected time(item: UiResolvedEvent): string {
    return eventTime(item);
  }
  protected endTime(item: UiResolvedEvent): string {
    return uiDateFormat.time(item.end);
  }
  protected dayLabel(day: Date): string {
    const count = this.byDay().get(toIsoDate(day))?.length ?? 0;
    return `${uiDateFormat.long(day)}${count ? `, ${count} événement${count > 1 ? 's' : ''}` : ''}`;
  }
  protected long(day: Date): string {
    return uiDateFormat.long(day);
  }
  protected short(day: Date): string {
    return uiDateFormat.dayShort(day);
  }
  protected hourLabel(hour: number): string {
    return `${String(hour).padStart(2, '0')}:00`;
  }
  protected allDayItems(day: Date): UiResolvedEvent[] {
    return (this.byDay().get(toIsoDate(day)) ?? []).filter(isMultiDay);
  }
  protected context(item: UiResolvedEvent): UiCalendarEventContext {
    return { $implicit: item.event, start: item.start, end: item.end, allDay: item.allDay };
  }
  /** L'événement continue depuis la veille / jusqu'au lendemain (puces de la vue mois). */
  protected continues(item: UiResolvedEvent, day: Date): { before: boolean; after: boolean } {
    return { before: item.start < startOfDay(day), after: item.end > addDays(startOfDay(day), 1) };
  }

  /** Clic dans une colonne horaire : créneau correspondant (arrondi à `slotMinutes`). */
  protected onSlotClick(event: MouseEvent, day: Date): void {
    if ((event.target as HTMLElement).closest('.ui-cal__event')) return;
    const column = event.currentTarget as HTMLElement;
    const rect = column.getBoundingClientRect();
    const ratio = Math.min(0.999, Math.max(0, (event.clientY - rect.top) / rect.height));
    const span = (this.endHour() - this.startHour()) * 60;
    const step = this.slotMinutes();
    const minutes = this.startHour() * 60 + Math.floor((ratio * span) / step) * step;
    this.dateClick.emit({ date: addMinutes(startOfDay(day), minutes), allDay: false });
  }
}
