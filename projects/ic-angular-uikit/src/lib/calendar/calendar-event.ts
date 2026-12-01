import { UiDateInput, addDays, addMinutes, diffDays, isSameDay, minutesOfDay, startOfDay, toDate, uiDateFormat } from '../date-picker/date-utils';

/** Événement d'agenda ou de planning. */
export interface UiCalendarEvent {
  id: string;
  title: string;
  /** Début (Date, `AAAA-MM-JJ`, `AAAA-MM-JJTHH:mm`, ISO avec fuseau…). */
  start: UiDateInput;
  /** Fin (exclue) ; défaut : 1 h après le début, ou le lendemain pour une journée entière. */
  end?: UiDateInput;
  /** Journée(s) entière(s) : `start` / `end` sont des jours (fin exclue). */
  allDay?: boolean;
  /** Couleur (toute couleur CSS, par exemple `var(--ui-color-success)`) ; défaut : couleur principale. */
  color?: string;
  location?: string;
  description?: string;
  /** Personnes ou ressources concernées (`ui-scheduler`) : l'événement apparaît sur chacune de leurs lignes. */
  resourceIds?: readonly string[];
  /** Données libres (identifiants métier…). */
  data?: unknown;
}

/** Événement normalisé : dates converties, fin garantie après le début. */
export interface UiResolvedEvent {
  event: UiCalendarEvent;
  start: Date;
  end: Date;
  allDay: boolean;
}

/** Normalise les événements (dates invalides ignorées), triés par début puis par durée décroissante. */
export function resolveEvents(events: readonly UiCalendarEvent[]): UiResolvedEvent[] {
  const out: UiResolvedEvent[] = [];
  for (const event of events) {
    const rawStart = toDate(event.start);
    if (!rawStart) continue;
    const allDay = !!event.allDay;
    const start = allDay ? startOfDay(rawStart) : rawStart;
    let end = toDate(event.end ?? null);
    if (allDay) end = end ? startOfDay(end) : null;
    if (!end || end <= start) end = allDay ? addDays(start, 1) : addMinutes(start, 60);
    out.push({ event, start, end, allDay });
  }
  return out.sort((a, b) => a.start.getTime() - b.start.getTime() || b.end.getTime() - a.end.getTime());
}

/** Événements qui chevauchent l'intervalle `[from, to[`. */
export function eventsBetween(events: readonly UiResolvedEvent[], from: Date, to: Date): UiResolvedEvent[] {
  return events.filter((e) => e.start < to && e.end > from);
}

/** L'événement s'affiche dans la bande « journée » (journée entière, ou plusieurs jours). */
export function isMultiDay(e: UiResolvedEvent): boolean {
  return e.allDay || diffDays(e.start, addMinutes(e.end, -1)) > 0;
}

/** Placement d'un événement dans une colonne de jour (pourcentages de la plage horaire affichée). */
export interface UiTimedPlacement {
  item: UiResolvedEvent;
  /** Haut et hauteur, en % de la plage affichée. */
  top: number;
  height: number;
  /** Colonne et nombre de colonnes du groupe d'événements qui se chevauchent. */
  column: number;
  columns: number;
  /** Commence avant / finit après la plage affichée. */
  clippedStart: boolean;
  clippedEnd: boolean;
}

/**
 * Place les événements d'un jour dans la plage `[startHour, endHour]` : les événements qui se chevauchent sont
 * côte à côte (colonnes), chaque groupe prenant toute la largeur.
 */
export function layoutDay(events: readonly UiResolvedEvent[], day: Date, startHour: number, endHour: number): UiTimedPlacement[] {
  const dayStart = startOfDay(day);
  const from = addMinutes(dayStart, startHour * 60);
  const to = addMinutes(dayStart, endHour * 60);
  const span = (endHour - startHour) * 60;
  const items = events.filter((e) => !isMultiDay(e) && e.start < to && e.end > from && isSameDay(e.start, day));
  const placements: UiTimedPlacement[] = [];
  let group: UiTimedPlacement[] = [];
  let groupEnd = 0;
  const flush = () => {
    const columns = Math.max(1, ...group.map((p) => p.column + 1));
    group.forEach((p) => (p.columns = columns));
    placements.push(...group);
    group = [];
  };
  for (const item of items) {
    const s = Math.max(0, (item.start.getTime() - from.getTime()) / 60_000);
    const e = Math.min(span, (item.end.getTime() - from.getTime()) / 60_000);
    if (group.length && item.start.getTime() >= groupEnd) flush();
    // Première colonne libre du groupe.
    const used = group.filter((p) => p.item.end > item.start).map((p) => p.column);
    let column = 0;
    while (used.includes(column)) column++;
    group.push({
      item,
      top: (s / span) * 100,
      height: Math.max(((e - s) / span) * 100, (15 / span) * 100),
      column,
      columns: 1,
      clippedStart: item.start < from,
      clippedEnd: item.end > to,
    });
    groupEnd = Math.max(groupEnd, item.end.getTime());
  }
  if (group.length) flush();
  return placements;
}

/** Répartit des événements en couloirs : deux événements qui se chevauchent ne partagent jamais un couloir. */
export function assignLanes(events: readonly UiResolvedEvent[]): { item: UiResolvedEvent; lane: number }[] {
  const laneEnds: number[] = [];
  return events.map((item) => {
    let lane = laneEnds.findIndex((end) => end <= item.start.getTime());
    if (lane === -1) lane = laneEnds.length;
    laneEnds[lane] = item.end.getTime();
    return { item, lane };
  });
}

/** Libellé complet d'un événement, pour les lecteurs d'écran (« Réunion, mardi 3 décembre 2026, 10:00 – 11:00, Salle A »). */
export function eventLabel(e: UiResolvedEvent): string {
  const parts = [e.event.title];
  if (e.allDay) {
    const last = addDays(e.end, -1);
    parts.push(isSameDay(e.start, last) ? `${uiDateFormat.long(e.start)}, toute la journée` : `du ${uiDateFormat.long(e.start)} au ${uiDateFormat.long(last)}`);
  } else if (isSameDay(e.start, addMinutes(e.end, -1))) {
    parts.push(`${uiDateFormat.long(e.start)}, ${uiDateFormat.time(e.start)} – ${uiDateFormat.time(e.end)}`);
  } else {
    parts.push(`du ${uiDateFormat.long(e.start)} ${uiDateFormat.time(e.start)} au ${uiDateFormat.long(e.end)} ${uiDateFormat.time(e.end)}`);
  }
  if (e.event.location) parts.push(e.event.location);
  return parts.join(', ');
}

/** Heure de début affichée dans une puce (« 10:00 »), vide pour une journée entière. */
export function eventTime(e: UiResolvedEvent): string {
  return e.allDay ? '' : uiDateFormat.time(e.start);
}

/** Minutes depuis minuit, bornées à la plage `[startHour, endHour]`. */
export function clampMinutes(date: Date, startHour: number, endHour: number): number {
  return Math.min(endHour * 60, Math.max(startHour * 60, minutesOfDay(date)));
}
