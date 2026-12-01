import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  effect,
  inject,
  input,
  model,
  numberAttribute,
  output,
  signal,
  untracked,
} from '@angular/core';
import { UiCalendarEvent, UiResolvedEvent, eventLabel, eventsBetween, resolveEvents } from '../calendar/calendar-event';
import { uniqueId } from '../core/id';
import {
  UiDateInput,
  addDays,
  addMinutes,
  addMonths,
  daysInMonth,
  diffDays,
  isSameDay,
  minutesOfDay,
  startOfDay,
  startOfMonth,
  startOfWeek,
  toDate,
  toIsoDate,
  uiDateFormat,
  weekdayNames,
} from '../date-picker/date-utils';

/** Personne ou ressource (salle, véhicule…) d'un planning. */
export interface UiSchedulerResource {
  id: string;
  name: string;
  /** Rôle, équipe… */
  subtitle?: string;
  /** Image (sinon les initiales). */
  avatar?: string;
  /** Couleur par défaut de ses événements. */
  color?: string;
  /** Groupe (équipe, service…) : voir l'entrée `groups`. */
  groupId?: string;
}

/** Groupe de personnes (équipe, service, site…). */
export interface UiSchedulerGroup {
  id: string;
  name: string;
  /** Description courte (responsable, lieu…). */
  subtitle?: string;
  /** Couleur par défaut des événements du groupe. */
  color?: string;
}

/** Vue du planning. */
export type UiSchedulerView = 'day' | 'week' | 'month';

/** Heures et jours travaillés (le reste est grisé). */
export interface UiWorkHours {
  /** Heure de début et de fin (décimales acceptées : 8.5 = 8 h 30). */
  start: number;
  end: number;
  /** Jours travaillés (0 = dimanche … 6 = samedi). */
  days: readonly number[];
}

/** Clic sur un créneau libre : ligne d'une personne (`resource`) ou d'un groupe (`group`). */
export interface UiSchedulerSlotClick {
  date: Date;
  resource: UiSchedulerResource | null;
  group: UiSchedulerGroup | null;
}

/** Clic sur un événement, avec la ligne d'où il a été choisi (personne, ou groupe). */
export interface UiSchedulerEventClick {
  event: UiCalendarEvent;
  resource: UiSchedulerResource | null;
  group: UiSchedulerGroup | null;
}

/** Ligne affichée : personne, ou en-tête de groupe. */
interface SchedulerRow {
  key: string;
  name: string;
  subtitle?: string;
  avatar?: string;
  color?: string;
  resource: UiSchedulerResource | null;
  group: UiSchedulerGroup | null;
  placements: Placement[];
  lanes: number;
  count: number;
}

/** Groupe affiché avec ses membres. */
interface SchedulerSection {
  key: string;
  /** `null` : planning sans groupes. */
  header: SchedulerRow | null;
  members: SchedulerRow[];
  collapsed: boolean;
}

/** Clé du pseudo-groupe des personnes sans groupe. */
const UNGROUPED = '';

const VIEW_LABELS: Record<UiSchedulerView, string> = { day: 'Jour', week: 'Semaine', month: 'Mois' };

interface Placement {
  item: UiResolvedEvent;
  left: number;
  width: number;
  lane: number;
  clippedStart: boolean;
  clippedEnd: boolean;
}

/**
 * Planning de plusieurs personnes (ou ressources) : une ligne par personne, le temps à l'horizontale, en vues jour
 * (heures), semaine ou mois. Un événement partagé (`resourceIds`) apparaît sur chaque ligne concernée ; les
 * événements qui se chevauchent passent sur plusieurs couloirs ; les heures non travaillées sont grisées ; une ligne
 * marque l'heure actuelle. Chaque ligne est un groupe nommé par la personne, chaque événement un bouton au libellé
 * complet ; `slotClick` (clic sur un créneau libre, ou bouton « + » de la ligne) sert à créer. Avec `groups`, les
 * personnes sont rangées par groupe (en-têtes repliables ; groupe replié = vue d'ensemble de ses événements).
 *
 * ```html
 * <ui-scheduler [resources]="team" [events]="events" [(view)]="view" [(date)]="day" (eventClick)="open($event)" />
 * ```
 * @cssprop --ui-scheduler-resource-width - Largeur de la colonne des personnes (défaut : `13rem`).
 * @cssprop --ui-scheduler-unit - Largeur d'une heure (vue jour) ou d'un jour (semaine : `12rem`, mois : `2.75rem`).
 * @category Affichage
 */
@Component({
  selector: 'ui-scheduler',
  imports: [NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'ui-scheduler', '[class]': "'ui-scheduler--' + view()" },
  templateUrl: './scheduler.html',
  styleUrl: './scheduler.css',
})
export class UiScheduler {
  /** Personnes ou ressources, dans l'ordre d'affichage. */
  readonly resources = input<readonly UiSchedulerResource[]>([]);
  /**
   * Groupes de personnes, dans l'ordre d'affichage (`groupId` des personnes). Chaque groupe a un en-tête repliable ;
   * un événement dont `resourceIds` contient l'id du groupe s'affiche sur cet en-tête. Personnes sans groupe : en fin,
   * sous « Sans groupe ».
   */
  readonly groups = input<readonly UiSchedulerGroup[]>([]);
  /** Groupes repliés (ids ; `''` pour « Sans groupe »), liaison `[(collapsedGroups)]`. */
  readonly collapsedGroups = model<readonly string[]>([]);
  /** Événements (`resourceIds` : lignes concernées). */
  readonly events = input<readonly UiCalendarEvent[]>([]);
  /** Vue (liaison `[(view)]`). */
  readonly view = model<UiSchedulerView>('week');
  /** Jour de référence (`AAAA-MM-JJ`, liaison `[(date)]`). */
  readonly date = model<string | null>(null);
  /** Vues proposées. */
  readonly views = input<readonly UiSchedulerView[]>(['day', 'week', 'month']);
  /** Plage horaire affichée en vues jour et semaine. */
  readonly startHour = input(8, { transform: (v: unknown) => Math.max(0, Math.min(23, numberAttribute(v, 8))) });
  readonly endHour = input(19, { transform: (v: unknown) => Math.max(1, Math.min(24, numberAttribute(v, 19))) });
  /** Heures et jours travaillés (le reste est grisé) ; `null` : aucun grisé. */
  readonly workHours = input<UiWorkHours | null>({ start: 9, end: 18, days: [1, 2, 3, 4, 5] });
  /** Pas d'un créneau cliqué, en minutes (vues jour et semaine). */
  readonly slotMinutes = input(30, { transform: (v: unknown) => Math.max(5, numberAttribute(v, 30)) });
  /** Nom accessible du planning. */
  readonly ariaLabel = input('Planning');
  /** Date et heure de référence « maintenant » (tests, démonstrations). */
  readonly now = input<UiDateInput | null>(null);

  readonly eventClick = output<UiSchedulerEventClick>();
  readonly slotClick = output<UiSchedulerSlotClick>();
  readonly rangeChange = output<{ start: Date; end: Date; view: UiSchedulerView }>();

  protected readonly baseId = uniqueId('ui-scheduler');
  protected readonly viewLabels = VIEW_LABELS;
  private readonly host = inject(ElementRef<HTMLElement>).nativeElement as HTMLElement;
  private readonly injector = inject(Injector);
  private readonly destroyRef = inject(DestroyRef);
  private readonly tick = signal(Date.now());
  /** Largeur de l'axe du temps en pixels (mesurée) : largeur minimale des événements en %. */
  private readonly axisWidth = signal(0);

  protected readonly nowDate = computed(() => {
    this.tick();
    return toDate(this.now()) ?? new Date();
  });
  readonly anchor = computed(() => startOfDay(toDate(this.date()) ?? this.nowDate()));
  /** Heures couvertes par chaque jour affiché. */
  protected readonly hoursRange = computed<[number, number]>(() => (this.view() === 'month' ? [0, 24] : [this.startHour(), Math.max(this.startHour() + 1, this.endHour())]));

  readonly range = computed(() => {
    const view = this.view();
    const day = this.anchor();
    if (view === 'day') return { view, start: day, end: addDays(day, 1) };
    if (view === 'week') {
      const start = startOfWeek(day);
      return { view, start, end: addDays(start, 7) };
    }
    const start = startOfMonth(day);
    return { view, start, end: addDays(start, daysInMonth(start)) };
  });
  protected readonly days = computed(() => {
    const { start, end } = this.range();
    const days: Date[] = [];
    for (let d = start; d < end; d = addDays(d, 1)) days.push(d);
    return days;
  });
  /** Graduations de l'en-tête : heures (vue jour) ou jours. */
  protected readonly ticks = computed(() => {
    if (this.view() !== 'day') return [];
    const [h0, h1] = this.hoursRange();
    return Array.from({ length: h1 - h0 }, (_, i) => h0 + i);
  });
  protected readonly units = computed(() => (this.view() === 'day' ? this.ticks().length : this.days().length));
  protected readonly title = computed(() => {
    const { view, start, end } = this.range();
    if (view === 'day') return uiDateFormat.long(start);
    if (view === 'month') return uiDateFormat.month(start);
    const last = addDays(end, -1);
    return `Semaine du ${new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long' }).format(start)} au ${new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }).format(last)}`;
  });
  protected readonly weekdaysShort = computed(() => weekdayNames('short').map((d) => d.replace('.', '')));

  protected readonly resolved = computed(() => resolveEvents(this.events()));
  /** Événements visibles dans la période. */
  private readonly visible = computed(() => {
    const { start, end } = this.range();
    return eventsBetween(this.resolved(), start, end);
  });

  /** Place des événements sur une ligne : couloirs calculés sur la largeur AFFICHÉE (24 px au moins). */
  private place(items: readonly UiResolvedEvent[]): { placements: Placement[]; lanes: number } {
    const { start, end } = this.range();
    const minWidth = this.axisWidth() ? (24 / this.axisWidth()) * 100 : 0.6;
    const laneEnds: number[] = [];
    const placements = items.map((item) => {
      const left = this.position(item.start);
      const width = Math.max(this.position(item.end, true) - left, minWidth);
      let lane = laneEnds.findIndex((laneEnd) => laneEnd <= left + 1e-6);
      if (lane === -1) lane = laneEnds.length;
      laneEnds[lane] = left + width;
      return { item, lane, left, width, clippedStart: item.start < start, clippedEnd: item.end > end };
    });
    return { placements, lanes: Math.max(1, ...placements.map((p) => p.lane + 1)) };
  }

  private resourceRow(resource: UiSchedulerResource): SchedulerRow {
    const own = this.visible().filter((e) => e.event.resourceIds?.includes(resource.id));
    return { key: 'r:' + resource.id, name: resource.name, subtitle: resource.subtitle, avatar: resource.avatar, color: resource.color, resource, group: null, ...this.place(own), count: own.length };
  }

  /** Groupes (ou liste simple) avec leurs lignes. Groupe replié : ses événements et ceux de ses membres, sur une ligne. */
  protected readonly sections = computed<SchedulerSection[]>(() => {
    const groups = this.groups();
    const resources = this.resources();
    if (!groups.length) return [{ key: 'all', header: null, members: resources.map((r) => this.resourceRow(r)), collapsed: false }];
    const known = new Set(groups.map((g) => g.id));
    const collapsed = new Set(this.collapsedGroups());
    const ungrouped = resources.filter((r) => !r.groupId || !known.has(r.groupId));
    const all: { group: UiSchedulerGroup; members: UiSchedulerResource[] }[] = groups.map((group) => ({ group, members: resources.filter((r) => r.groupId === group.id) }));
    if (ungrouped.length) all.push({ group: { id: UNGROUPED, name: 'Sans groupe' }, members: ungrouped });
    return all.map(({ group, members }) => {
      const isCollapsed = collapsed.has(group.id);
      const memberIds = new Set(members.map((m) => m.id));
      const own = group.id === UNGROUPED ? [] : this.visible().filter((e) => e.event.resourceIds?.includes(group.id));
      const shown = isCollapsed ? this.visible().filter((e) => own.includes(e) || e.event.resourceIds?.some((id) => memberIds.has(id))) : own;
      const header: SchedulerRow = {
        key: 'g:' + group.id,
        name: group.name,
        subtitle: group.subtitle ?? `${members.length} personne${members.length > 1 ? 's' : ''}`,
        color: group.color,
        resource: null,
        group,
        ...this.place(shown),
        count: shown.length,
      };
      return { key: 'g:' + group.id, header, members: isCollapsed ? [] : members.map((r) => this.resourceRow(r)), collapsed: isCollapsed };
    });
  });

  /** Zones non travaillées (en % de la largeur). */
  protected readonly offHours = computed(() => {
    const work = this.workHours();
    if (!work) return [];
    const [h0, h1] = this.hoursRange();
    const span = h1 - h0;
    const total = this.days().length;
    const zones: { left: number; width: number }[] = [];
    this.days().forEach((day, i) => {
      const unit = 100 / total;
      if (!work.days.includes(day.getDay())) {
        zones.push({ left: i * unit, width: unit });
        return;
      }
      const ws = Math.min(Math.max(work.start, h0), h1);
      const we = Math.min(Math.max(work.end, h0), h1);
      if (ws > h0) zones.push({ left: i * unit, width: ((ws - h0) / span) * unit });
      if (we < h1) zones.push({ left: i * unit + ((we - h0) / span) * unit, width: ((h1 - we) / span) * unit });
    });
    return zones;
  });

  protected readonly nowLeft = computed(() => {
    const now = this.nowDate();
    const { start, end } = this.range();
    if (now < start || now >= end) return null;
    const [h0, h1] = this.hoursRange();
    const minutes = minutesOfDay(now);
    if (minutes < h0 * 60 || minutes > h1 * 60) return null;
    return this.position(now);
  });

  constructor() {
    let last = '';
    effect(() => {
      const range = this.range();
      const key = `${range.view}|${range.start.getTime()}`;
      if (key === last) return;
      last = key;
      untracked(() => this.rangeChange.emit(range));
    });
    const view = this.host.ownerDocument.defaultView;
    const timer = view?.setInterval(() => this.tick.set(Date.now()), 60_000);
    this.destroyRef.onDestroy(() => view?.clearInterval(timer));
    afterNextRender(() => {
      const axis = this.host.querySelector<HTMLElement>('.ui-sch__axis');
      const View = this.host.ownerDocument.defaultView;
      if (!axis || !View || !('ResizeObserver' in View)) return;
      const observer = new View.ResizeObserver(() => this.axisWidth.set(axis.offsetWidth));
      observer.observe(axis);
      this.axisWidth.set(axis.offsetWidth);
      this.destroyRef.onDestroy(() => observer.disconnect());
    });
    // Défilement horizontal jusqu'à « maintenant » (ou au début).
    effect(() => {
      this.range();
      untracked(() => afterNextRender(() => this.scrollToNow(), { injector: this.injector }));
    });
  }

  /** Position (0 → 100 %) d'un instant sur l'axe du temps. */
  private position(date: Date, isEnd = false): number {
    const { start } = this.range();
    const [h0, h1] = this.hoursRange();
    const total = this.days().length;
    let dayIndex = diffDays(start, date);
    let minutes = minutesOfDay(date);
    // Fin à minuit pile : fin du jour précédent.
    if (isEnd && minutes === 0 && dayIndex > 0) {
      dayIndex -= 1;
      minutes = 24 * 60;
    }
    if (dayIndex < 0) return 0;
    if (dayIndex >= total) return 100;
    const fraction = Math.min(1, Math.max(0, (minutes - h0 * 60) / ((h1 - h0) * 60)));
    return ((dayIndex + fraction) / total) * 100;
  }

  private scrollToNow(): void {
    const scroller = this.host.querySelector<HTMLElement>('.ui-sch__scroll');
    if (!scroller) return;
    const left = this.nowLeft();
    const track = this.host.querySelector<HTMLElement>('.ui-sch__axis');
    if (left === null || !track) {
      scroller.scrollLeft = 0;
      return;
    }
    scroller.scrollLeft = Math.max(0, (left / 100) * track.offsetWidth - scroller.clientWidth / 3);
  }

  // ---------------------------------------------------------------- Navigation

  move(delta: number): void {
    const view = this.view();
    const day = this.anchor();
    const next = view === 'month' ? addMonths(day, delta) : addDays(day, view === 'week' ? 7 * delta : delta);
    this.date.set(toIsoDate(next));
  }

  goToday(): void {
    this.date.set(toIsoDate(this.nowDate()));
  }

  protected openDay(day: Date): void {
    this.date.set(toIsoDate(day));
    if (this.views().includes('day')) this.view.set('day');
  }

  // ---------------------------------------------------------------- Interaction

  /** Clic sur la piste d'une personne : créneau correspondant (arrondi à `slotMinutes`, ou au jour en vue mois). */
  protected onTrackClick(event: MouseEvent, row: SchedulerRow): void {
    const { resource, group } = row;
    if ((event.target as HTMLElement).closest('.ui-sch__event')) return;
    const track = event.currentTarget as HTMLElement;
    const rect = track.getBoundingClientRect();
    const ratio = Math.min(0.9999, Math.max(0, (event.clientX - rect.left) / rect.width));
    const total = this.days().length;
    const dayIndex = Math.floor(ratio * total);
    const day = this.days()[dayIndex];
    if (this.view() === 'month') {
      this.slotClick.emit({ resource, group, date: day });
      return;
    }
    const [h0, h1] = this.hoursRange();
    const minutes = h0 * 60 + (ratio * total - dayIndex) * (h1 - h0) * 60;
    const step = this.slotMinutes();
    this.slotClick.emit({ resource, group, date: addMinutes(day, Math.floor(minutes / step) * step) });
  }

  protected addFor(row: SchedulerRow): void {
    const { resource, group } = row;
    const [h0] = this.hoursRange();
    const base = this.view() === 'day' || isSameDay(this.anchor(), this.nowDate()) ? this.anchor() : this.range().start;
    this.slotClick.emit({ resource, group, date: this.view() === 'month' ? base : addMinutes(base, Math.max(h0, this.workHours()?.start ?? h0) * 60) });
  }

  // ---------------------------------------------------------------- Affichage

  protected initials(name: string): string {
    return name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('');
  }
  protected label(p: Placement): string {
    return eventLabel(p.item);
  }
  protected color(p: Placement, row: SchedulerRow): string | null {
    return p.item.event.color ?? row.color ?? null;
  }

  /** Replie ou déplie un groupe. */
  toggleGroup(id: string): void {
    const collapsed = this.collapsedGroups();
    this.collapsedGroups.set(collapsed.includes(id) ? collapsed.filter((g) => g !== id) : [...collapsed, id]);
  }

  /** Déplie tous les groupes. */
  expandAll(): void {
    this.collapsedGroups.set([]);
  }

  /** Replie tous les groupes. */
  collapseAll(): void {
    const ids = this.groups().map((g) => g.id);
    if (this.resources().some((r) => !r.groupId || !ids.includes(r.groupId))) ids.push(UNGROUPED);
    this.collapsedGroups.set(ids);
  }

  protected rowId(row: SchedulerRow): string {
    return `${this.baseId}-${row.key.replace(/[^\w-]/g, '_')}`;
  }

  protected eventClicked(p: Placement, row: SchedulerRow): void {
    this.eventClick.emit({ event: p.item.event, resource: row.resource, group: row.group });
  }
  protected timeText(p: Placement): string {
    if (p.item.allDay || this.view() === 'month') return '';
    const { start, end } = p.item;
    if (isSameDay(start, addMinutes(end, -1))) return `${uiDateFormat.time(start)} – ${uiDateFormat.time(end)}`;
    const day = new Intl.DateTimeFormat('fr-FR', { weekday: 'short' }).format(end);
    return `${uiDateFormat.time(start)} → ${day} ${uiDateFormat.time(end)}`;
  }
  protected isToday(day: Date): boolean {
    return isSameDay(day, this.nowDate());
  }
  protected isWeekend(day: Date): boolean {
    const work = this.workHours();
    return work ? !work.days.includes(day.getDay()) : false;
  }
  protected key(day: Date): string {
    return toIsoDate(day);
  }
  protected dayLabel(day: Date): string {
    return uiDateFormat.long(day);
  }
  protected hourLabel(hour: number): string {
    return `${String(hour).padStart(2, '0')}:00`;
  }
}
