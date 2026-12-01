import { Component, signal } from '@angular/core';
import { UiCalendarEvent, UiScheduler, UiSchedulerEventClick, UiSchedulerSlotClick, UiSchedulerView, uiDateFormat } from 'ic-angular-uikit';
import { EventLog, EventLogView } from '../../shared/event-log';
import { PLANNING, TEAM } from './team';

/**
 * Planning d'équipe
 * Une ligne par personne, le temps à l'horizontale : vue **jour** (heures), **semaine** (jours, plage 8 h – 19 h) ou **mois**. Un événement partagé (`resourceIds`) apparaît sur chaque ligne concernée ; les chevauchements passent sur plusieurs couloirs ; les heures et jours non travaillés (`workHours`) sont grisés ; la ligne rouge marque l'heure actuelle. La colonne des personnes reste visible au défilement horizontal. Chaque ligne est un groupe nommé par la personne ; « + » ou un clic sur un créneau libre émet `slotClick` (ici : un nouvel événement d'une heure).
 * @order 1
 */
@Component({
  selector: 'doc-scheduler-example',
  imports: [UiScheduler, EventLogView],
  template: `
    <ui-scheduler [resources]="team" [events]="events()" [(view)]="view" (eventClick)="open($event)" (slotClick)="create($event)" />
    <doc-event-log [log]="log" />
  `,
})
export class SchedulerExample {
  protected readonly team = TEAM;
  protected readonly events = signal<UiCalendarEvent[]>(PLANNING);
  protected readonly view = signal<UiSchedulerView>('week');
  protected readonly log = new EventLog();
  private counter = 100;

  protected open(click: UiSchedulerEventClick): void {
    this.log.add('eventClick', { event: click.event.title, personne: click.resource?.name ?? null });
  }

  protected create(click: UiSchedulerSlotClick): void {
    const start = click.date;
    this.events.update((list) => [
      ...list,
      { id: String(++this.counter), title: 'Nouveau', start, end: new Date(start.getTime() + 3_600_000), resourceIds: [click.resource?.id ?? click.group?.id ?? ''] },
    ]);
    this.log.add('slotClick', { personne: click.resource?.name ?? null, date: `${uiDateFormat.short(start)} ${uiDateFormat.time(start)}` });
  }
}
