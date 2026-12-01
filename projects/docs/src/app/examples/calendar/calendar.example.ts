import { Component, signal } from '@angular/core';
import { UiCalendar, UiCalendarDateClick, UiCalendarEvent, UiCalendarView, uiDateFormat } from 'ic-angular-uikit';
import { EventLog, EventLogView } from '../../shared/event-log';
import { EVENTS } from './events';

/**
 * Agenda
 * Vues **mois** (« + N autres » ouvre le jour), **semaine** et **jour** (grille horaire, événements qui se chevauchent côte à côte, journées entières en haut, ligne rouge de l'heure actuelle) et **liste**. Chaque événement est un bouton au libellé complet (titre, jour, horaire, lieu) ; le numéro d'un jour mène à sa vue jour ; le bouton « + » d'un jour, ou un clic sur un créneau libre, émet `dateClick` pour créer un événement (ici ajouté directement). `rangeChange` donne la période affichée, pour charger les événements depuis une API.
 * @order 1
 */
@Component({
  selector: 'doc-calendar-example',
  imports: [UiCalendar, EventLogView],
  template: `
    <ui-calendar [events]="events()" [(view)]="view" [(date)]="date" (eventClick)="selected.set($event)" (dateClick)="create($event)" (rangeChange)="log.add('rangeChange', { view: $event.view, start: short($event.start), end: short($event.end) })" />
    @if (selected(); as event) {
      <p class="detail" role="status"><strong>{{ event.title }}</strong> — {{ event.location ?? 'sans lieu' }}</p>
    }
    <doc-event-log [log]="log" />
  `,
  styles: `.detail { margin: 0.75rem 0 0; }`,
})
export class CalendarExample {
  protected readonly events = signal<UiCalendarEvent[]>(EVENTS);
  protected readonly view = signal<UiCalendarView>('week');
  protected readonly date = signal<string | null>(null);
  protected readonly selected = signal<UiCalendarEvent | null>(null);
  protected readonly log = new EventLog();
  protected readonly short = uiDateFormat.short;
  private counter = 100;

  protected create(click: UiCalendarDateClick): void {
    const id = String(++this.counter);
    const start = click.date;
    const event: UiCalendarEvent = click.allDay
      ? { id, title: 'Nouvel événement', start, allDay: true }
      : { id, title: 'Nouvel événement', start, end: new Date(start.getTime() + 3_600_000) };
    this.events.update((list) => [...list, event]);
    this.log.add('dateClick', { date: uiDateFormat.short(start) + (click.allDay ? '' : ' ' + uiDateFormat.time(start)), allDay: click.allDay });
  }
}
