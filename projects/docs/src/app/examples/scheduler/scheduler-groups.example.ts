import { Component, signal } from '@angular/core';
import { UiButton, UiScheduler, UiSchedulerEventClick, UiSchedulerSlotClick } from 'ic-angular-uikit';
import { EventLog, EventLogView } from '../../shared/event-log';
import { GROUPS, STAFF, TEAM_EVENTS } from './teams';

/**
 * Groupes de personnes
 * `groups` range les personnes par équipe (`groupId`) : chaque groupe a un en-tête repliable (bouton `aria-expanded`, nombre de personnes). Un événement destiné au groupe lui-même (son id dans `resourceIds`, par exemple un atelier d'équipe) s'affiche sur l'en-tête ; un groupe **replié** montre sur une seule ligne tous les événements de ses membres, sans doublon — une vue d'ensemble de la charge. Les personnes sans groupe sont réunies sous « Sans groupe ». `[(collapsedGroups)]`, `expandAll()` et `collapseAll()` pilotent le repli ; `eventClick` et `slotClick` indiquent la personne **ou** le groupe concerné.
 * @order 2
 */
@Component({
  selector: 'doc-scheduler-groups-example',
  imports: [UiScheduler, UiButton, EventLogView],
  template: `
    <div class="actions">
      <button uiButton size="sm" variant="outline" (click)="scheduler.collapseAll()">Tout replier</button>
      <button uiButton size="sm" variant="outline" (click)="scheduler.expandAll()">Tout déplier</button>
      <span class="state">Repliés : {{ collapsed().length ? collapsed().join(', ') || 'Sans groupe' : 'aucun' }}</span>
    </div>
    <ui-scheduler
      #scheduler
      ariaLabel="Planning des équipes"
      [resources]="staff"
      [groups]="groups"
      [events]="events"
      [(collapsedGroups)]="collapsed"
      (eventClick)="clicked($event)"
      (slotClick)="slot($event)"
    />
    <doc-event-log [log]="log" />
  `,
  styles: `.actions { display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem; margin-bottom: 0.75rem; } .state { color: var(--ui-color-text-muted); font-size: 0.875rem; }`,
})
export class SchedulerGroupsExample {
  protected readonly groups = GROUPS;
  protected readonly staff = STAFF;
  protected readonly events = TEAM_EVENTS;
  protected readonly collapsed = signal<readonly string[]>(['qa']);
  protected readonly log = new EventLog();

  protected clicked(click: UiSchedulerEventClick): void {
    this.log.add('eventClick', { event: click.event.title, personne: click.resource?.name ?? null, groupe: click.group?.name ?? null });
  }

  protected slot(click: UiSchedulerSlotClick): void {
    this.log.add('slotClick', { personne: click.resource?.name ?? null, groupe: click.group?.name ?? null });
  }
}
