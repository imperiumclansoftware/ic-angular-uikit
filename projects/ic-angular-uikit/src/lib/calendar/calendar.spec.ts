import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { UiCalendarEvent } from './calendar-event';
import { UiCalendar, UiCalendarRange, UiCalendarView } from './calendar';

/** Valeur présente, sinon échec explicite du test. */
function must<T>(value: T | null | undefined): T {
  if (value === null || value === undefined) throw new Error('Élément attendu absent');
  return value;
}

@Component({
  imports: [UiCalendar],
  template: `
    <ui-calendar [events]="events" [(view)]="view" [(date)]="date" now="2026-12-16T10:30" [maxPerDay]="2" (eventClick)="clicked.push($event.id)" (dateClick)="days.push($event)" (rangeChange)="ranges.push($event)" />
  `,
})
class Host {
  view = signal<UiCalendarView>('month');
  date = signal<string | null>('2026-12-16');
  clicked: string[] = [];
  days: { date: Date; allDay: boolean }[] = [];
  ranges: UiCalendarRange[] = [];
  events: UiCalendarEvent[] = [
    { id: 'a', title: 'Point équipe', start: '2026-12-16T09:00', end: '2026-12-16T09:30', location: 'Salle A' },
    { id: 'b', title: 'Démo client', start: '2026-12-16T10:00', end: '2026-12-16T11:30', color: 'var(--ui-color-success)' },
    { id: 'c', title: 'Revue', start: '2026-12-16T10:30', end: '2026-12-16T11:00' },
    { id: 'd', title: 'Congés', start: '2026-12-17', end: '2026-12-19', allDay: true },
  ];
}

describe('UiCalendar', () => {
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
    const button = (label: string) => must([...el.querySelectorAll<HTMLButtonElement>('button')].find((b) => b.textContent?.trim() === label || b.getAttribute('aria-label') === label));
    return { fixture, el, host: fixture.componentInstance, render, button };
  }

  afterEach(() => document.querySelectorAll('body > div[ng-version], body > [id^="root"]').forEach((n) => n.remove()));

  it('mois : titre, puces aux libellés complets, « + N autres », événement sur plusieurs jours', async () => {
    const { el, host } = await setup();
    expect(el.querySelector('.ui-cal__title')?.textContent?.trim()).toBe('décembre 2026');
    expect(host.ranges[0].start.getDate()).toBe(30); // lundi 30 novembre
    const cell16 = must([...el.querySelectorAll('td')].find((td) => td.querySelector('.ui-cal__daynum')?.getAttribute('aria-label')?.startsWith('mercredi 16 décembre')));
    expect(cell16.querySelector('.ui-cal__daynum')?.getAttribute('aria-label')).toBe('mercredi 16 décembre 2026, 3 événements');
    expect(cell16.querySelector('.ui-cal__daynum')?.getAttribute('aria-current')).toBe('date');
    expect([...cell16.querySelectorAll('.ui-cal__chip')].map((c) => c.getAttribute('aria-label'))).toEqual([
      'Point équipe, mercredi 16 décembre 2026, 09:00 – 09:30, Salle A',
      'Démo client, mercredi 16 décembre 2026, 10:00 – 11:30',
    ]);
    expect(cell16.querySelector('.ui-cal__more')?.textContent?.trim()).toBe('+ 1 autre');
    expect(el.querySelectorAll('.ui-cal__chip--block')).toHaveLength(2); // congés : 17 et 18
    (cell16.querySelector('.ui-cal__chip') as HTMLButtonElement).click();
    expect(host.clicked).toEqual(['a']);
  });

  it('navigation : suivant, aujourd’hui, choix de vue, « + N autres » ouvre la vue jour', async () => {
    const { el, host, render, button } = await setup();
    button('Période suivante').click();
    await render();
    expect(host.date()).toBe('2027-01-16');
    expect(el.querySelector('.ui-cal__title')?.textContent?.trim()).toBe('janvier 2027');
    button('Aujourd’hui').click();
    await render();
    expect(host.date()).toBe('2026-12-16');
    must(el.querySelector<HTMLButtonElement>('.ui-cal__more')).click();
    await render();
    expect(host.view()).toBe('day');
    expect(el.querySelector('.ui-cal__title')?.textContent?.trim()).toBe('mercredi 16 décembre 2026');
    expect(button('Jour').getAttribute('aria-pressed')).toBe('true');
  });

  it('semaine : colonnes de jours, événements placés et côte à côte, ligne de l’heure, journée entière', async () => {
    const { el, host, render } = await setup();
    host.view.set('week');
    await render();
    expect(el.querySelector('.ui-cal__title')?.textContent?.trim()).toBe('14 – 20 décembre 2026');
    expect(el.querySelectorAll('.ui-cal__col')).toHaveLength(7);
    const block = (title: string) => must([...el.querySelectorAll<HTMLElement>('.ui-cal__block')].find((b) => b.textContent?.includes(title)));
    // Plage 7 h → 21 h (14 h) : 10 h = 3/14.
    expect(parseFloat(block('Démo').style.top)).toBeCloseTo((3 / 14) * 100, 3);
    expect(block('Démo').style.width).toBe('50%');
    expect(block('Revue').style.left).toBe('50%');
    expect(el.querySelector('.ui-cal__col--today .ui-cal__now')).not.toBeNull();
    expect(el.querySelectorAll('.ui-cal__allday .ui-cal__chip')).toHaveLength(2);
    must(el.querySelector<HTMLButtonElement>('.ui-cal__dayhead .ui-cal__add')).click();
    expect(host.days[0]).toMatchObject({ allDay: true });
  });

  it('liste : jours groupés avec titres, vide annoncé', async () => {
    const { el, host, render, button } = await setup();
    host.view.set('list');
    await render();
    expect([...el.querySelectorAll('.ui-cal__group-title')].map((h) => h.textContent?.trim())).toEqual(['mercredi 16 décembre 2026', 'jeudi 17 décembre 2026', 'vendredi 18 décembre 2026']);
    expect(el.querySelector('.ui-cal__group-title')?.getAttribute('aria-level')).toBe('3');
    expect(el.querySelector('.ui-cal__row-time')?.textContent?.trim()).toBe('09:00 – 09:30');
    button('Période suivante').click();
    await render();
    expect(el.querySelector('.ui-cal__empty')?.textContent?.trim()).toBe('Aucun événement en janvier 2027.');
  });
});
