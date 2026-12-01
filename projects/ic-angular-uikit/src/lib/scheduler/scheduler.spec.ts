import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { UiCalendarEvent } from '../calendar/calendar-event';
import { UiScheduler, UiSchedulerGroup, UiSchedulerResource, UiSchedulerView } from './scheduler';

/** Valeur présente, sinon échec explicite du test. */
function must<T>(value: T | null | undefined): T {
  if (value === null || value === undefined) throw new Error('Élément attendu absent');
  return value;
}

@Component({
  imports: [UiScheduler],
  template: `
    <ui-scheduler [resources]="people" [events]="events" [(view)]="view" [(date)]="date" now="2026-12-16T10:00" (eventClick)="clicked.push($event.event.id + '@' + ($event.resource?.id ?? $event.group?.id))" (slotClick)="slots.push($event.resource?.id ?? 'g:' + $event.group?.id)" />
    <ui-scheduler id="grouped" [resources]="staff" [groups]="teams" [events]="events" [(collapsedGroups)]="collapsed" view="week" date="2026-12-16" now="2026-12-16T10:00" (eventClick)="clicked.push($event.event.id + '@' + ($event.resource?.id ?? 'g:' + $event.group?.id))" (slotClick)="slots.push($event.resource?.id ?? 'g:' + $event.group?.id)" />
  `,
})
class Host {
  view = signal<UiSchedulerView>('week');
  date = signal<string | null>('2026-12-16');
  clicked: string[] = [];
  slots: string[] = [];
  people: UiSchedulerResource[] = [
    { id: 'ada', name: 'Ada Lovelace', subtitle: 'Développement' },
    { id: 'alan', name: 'Alan Turing', subtitle: 'Recherche', color: 'var(--ui-color-success)' },
  ];
  collapsed = signal<readonly string[]>([]);
  teams: UiSchedulerGroup[] = [
    { id: 'dev', name: 'Développement' },
    { id: 'rd', name: 'Recherche', subtitle: 'Équipe d’Alan' },
  ];
  staff: UiSchedulerResource[] = [
    { id: 'ada', name: 'Ada Lovelace', groupId: 'dev' },
    { id: 'alan', name: 'Alan Turing', groupId: 'rd' },
    { id: 'grace', name: 'Grace Hopper', groupId: 'dev' },
    { id: 'linus', name: 'Linus Torvalds' },
  ];
  events: UiCalendarEvent[] = [
    { id: 'g1', title: 'Atelier équipe', start: '2026-12-15T14:00', end: '2026-12-15T16:00', resourceIds: ['dev'] },
    { id: 'e1', title: 'Réunion', start: '2026-12-14T09:30', end: '2026-12-14T11:00', resourceIds: ['ada', 'alan'] },
    { id: 'e2', title: 'Revue de code', start: '2026-12-14T10:00', end: '2026-12-14T12:00', resourceIds: ['ada'] },
    { id: 'e3', title: 'Congés', start: '2026-12-17', end: '2026-12-19', allDay: true, resourceIds: ['alan'] },
  ];
}

describe('UiScheduler', () => {
  async function setup() {
    const fixture = TestBed.createComponent(Host);
    document.body.appendChild(fixture.nativeElement);
    const el: HTMLElement = fixture.nativeElement;
    const render = async () => {
      fixture.detectChanges();
      await fixture.whenStable();
      fixture.detectChanges();
    };
    await render();
    const row = (name: string, root: ParentNode = must(el.querySelector('ui-scheduler'))) => must([...root.querySelectorAll<HTMLElement>('.ui-sch__row')].find((r) => r.querySelector('.ui-sch__res-name')?.textContent === name));
    return { fixture, el, host: fixture.componentInstance, render, row };
  }

  afterEach(() => document.querySelectorAll('body > div[ng-version], body > [id^="root"]').forEach((n) => n.remove()));

  it('une ligne nommée par personne ; événement partagé sur chaque ligne ; couloirs', async () => {
    const { el, row, host } = await setup();
    expect(el.querySelector('.ui-sch__title')?.textContent?.trim()).toBe('Semaine du 14 décembre au 20 décembre 2026');
    const ada = row('Ada Lovelace');
    expect(ada.getAttribute('role')).toBe('group');
    expect(must(el.querySelector(`#${ada.getAttribute('aria-labelledby')}`)).textContent).toBe('Ada Lovelace');
    expect([...ada.querySelectorAll('.ui-sch__event')].map((b) => b.getAttribute('aria-label'))).toEqual([
      'Réunion, lundi 14 décembre 2026, 09:30 – 11:00',
      'Revue de code, lundi 14 décembre 2026, 10:00 – 12:00',
    ]);
    expect((ada.querySelector('.ui-sch__track') as HTMLElement).style.getPropertyValue('--_lanes')).toBe('2');
    expect([...row('Alan Turing').querySelectorAll('.ui-sch__ev-title')].map((t) => t.textContent?.trim())).toEqual(['Réunion', 'Congés']);
    (row('Alan Turing').querySelector('.ui-sch__event') as HTMLButtonElement).click();
    expect(host.clicked).toEqual(['e1@alan']);
  });

  it('positions : plage 8 h → 19 h par jour ; journée entière jusqu’à minuit ; heures non travaillées', async () => {
    const { row } = await setup();
    const reunion = row('Ada Lovelace').querySelector<HTMLElement>('.ui-sch__event') as HTMLElement;
    // Lundi 9 h 30 : (0 + 1,5 / 11) / 7 jours.
    expect(parseFloat(reunion.style.left)).toBeCloseTo(((1.5 / 11) / 7) * 100, 4);
    const conges = [...row('Alan Turing').querySelectorAll<HTMLElement>('.ui-sch__event')][1];
    expect(parseFloat(conges.style.left)).toBeCloseTo((3 / 7) * 100, 4);
    expect(parseFloat(conges.style.width)).toBeCloseTo((2 / 7) * 100, 4);
    // 5 jours ouvrés × 2 zones (8–9 h, 18–19 h) + samedi et dimanche entiers.
    expect(row('Ada Lovelace').querySelectorAll('.ui-sch__off')).toHaveLength(12);
    expect(row('Ada Lovelace').querySelector('.ui-sch__now')).not.toBeNull();
  });

  it('vues jour et mois ; jour cliquable ; ajout par personne', async () => {
    const { el, host, render, row } = await setup();
    must([...must(el.querySelector('ui-scheduler')).querySelectorAll<HTMLButtonElement>('.ui-sch__tick--day')].find((b) => b.getAttribute('aria-label') === 'Afficher le lundi 14 décembre 2026')).click();
    await render();
    expect(host.view()).toBe('day');
    expect(must(el.querySelector('ui-scheduler')).querySelectorAll('.ui-sch__tick')).toHaveLength(11);
    expect(row('Ada Lovelace').querySelectorAll('.ui-sch__event')).toHaveLength(2);
    host.view.set('month');
    await render();
    expect(must(el.querySelector('ui-scheduler')).querySelectorAll('.ui-sch__tick--day')).toHaveLength(31);
    (row('Alan Turing').querySelector('.ui-sch__add') as HTMLButtonElement).click();
    expect(host.slots).toEqual(['alan']);
  });

  it('groupes : ordre, en-têtes nommant chaque groupe, « Sans groupe », événement du groupe', async () => {
    const { el, row } = await setup();
    const grouped = must(el.querySelector<HTMLElement>('#grouped'));
    expect([...grouped.querySelectorAll('.ui-sch__res-name')].map((n) => n.textContent)).toEqual([
      'Développement', 'Ada Lovelace', 'Grace Hopper', 'Recherche', 'Alan Turing', 'Sans groupe', 'Linus Torvalds',
    ]);
    const section = must(grouped.querySelector<HTMLElement>('.ui-sch__section'));
    expect(section.getAttribute('role')).toBe('group');
    expect(must(grouped.querySelector(`#${section.getAttribute('aria-labelledby')}`)).textContent).toBe('Développement');
    expect([...grouped.querySelectorAll('.ui-sch__res-sub')].map((n) => n.textContent?.trim()).slice(0, 1)).toEqual(['2 personnes']);
    const header = row('Développement', grouped);
    expect([...header.querySelectorAll('.ui-sch__ev-title')].map((t) => t.textContent)).toEqual(['Atelier équipe']);
    const toggle = must(header.querySelector<HTMLButtonElement>('.ui-sch__toggle'));
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    expect(toggle.getAttribute('aria-label')).toBe('Replier Développement');
    expect(must(grouped.querySelector(`#${toggle.getAttribute('aria-controls')}`)).textContent).toContain('Ada Lovelace');
  });

  it('repli : membres masqués, vue d’ensemble sans doublon, clics sur la ligne du groupe', async () => {
    const { el, host, render, fixture, row } = await setup();
    const grouped = must(el.querySelector<HTMLElement>('#grouped'));
    must(row('Développement', grouped).querySelector<HTMLButtonElement>('.ui-sch__toggle')).click();
    await render();
    expect(host.collapsed()).toEqual(['dev']);
    const header = row('Développement', grouped);
    expect(must(header.querySelector('.ui-sch__toggle')).getAttribute('aria-expanded')).toBe('false');
    expect(grouped.textContent).not.toContain('Ada Lovelace');
    // Réunion (Ada et Alan) une seule fois, revue de code d'Ada, atelier du groupe.
    expect([...header.querySelectorAll('.ui-sch__ev-title')].map((t) => t.textContent).sort()).toEqual(['Atelier équipe', 'Revue de code', 'Réunion']);
    expect(header.querySelector('.ui-sch__res-sub')?.textContent?.trim()).toBe('2 personnes · replié');
    (header.querySelector('.ui-sch__event') as HTMLButtonElement).click();
    expect(host.clicked.at(-1)).toMatch(/@g:dev$/);
    must(header.querySelector<HTMLButtonElement>('.ui-sch__add')).click();
    expect(host.slots.at(-1)).toBe('g:dev');
    const scheduler = fixture.debugElement.query(By.css('#grouped')).componentInstance as UiScheduler;
    scheduler.collapseAll();
    await render();
    expect(host.collapsed()).toEqual(['dev', 'rd', '']);
    expect(grouped.querySelectorAll('.ui-sch__row')).toHaveLength(3);
    scheduler.expandAll();
    await render();
    expect(grouped.querySelectorAll('.ui-sch__row')).toHaveLength(7);
  });
});

