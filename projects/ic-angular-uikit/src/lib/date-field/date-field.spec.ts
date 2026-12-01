import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { UiDatePicker } from '../date-picker/date-picker';
import { UiDateField } from './date-field';

// jsdom n'implémente pas l'API Popover.
if (typeof HTMLElement.prototype.showPopover !== 'function') {
  const toggle = (el: HTMLElement, state: 'open' | 'closed') => {
    const event = new Event('toggle') as Event & { newState: string };
    Object.defineProperty(event, 'newState', { value: state });
    el.dispatchEvent(event);
  };
  HTMLElement.prototype.showPopover = function (this: HTMLElement) {
    this.setAttribute('data-open', '');
    toggle(this, 'open');
  };
  HTMLElement.prototype.hidePopover = function (this: HTMLElement) {
    this.removeAttribute('data-open');
    toggle(this, 'closed');
  };
}

/** Valeur présente, sinon échec explicite du test. */
function must<T>(value: T | null | undefined): T {
  if (value === null || value === undefined) throw new Error('Élément attendu absent');
  return value;
}

@Component({
  imports: [UiDateField, UiDatePicker, ReactiveFormsModule],
  template: `
    <ui-date-field id="d" label="Date de début" [formControl]="day" min="2026-12-01" max="2026-12-31" />
    <ui-date-field id="dt" label="Rendez-vous" type="datetime" [(value)]="meeting" [minuteStep]="15" />
    <ui-date-picker id="p" [(value)]="picked" today="2026-12-10" min="2026-12-05" [dateFilter]="noSunday" />
  `,
})
class Host {
  day = new FormControl<string | null>(null, Validators.required);
  meeting = signal<string | null>('2026-12-24T09:00');
  picked = signal<string | null>(null);
  noSunday = (d: Date) => d.getDay() !== 0;
}

describe('UiDateField et UiDatePicker', () => {
  async function setup() {
    const fixture = TestBed.createComponent(Host);
    document.body.appendChild(fixture.nativeElement);
    const el: HTMLElement = fixture.nativeElement;
    const settle = async () => {
      for (let i = 0; i < 3; i++) {
        fixture.detectChanges();
        await fixture.whenStable();
        await new Promise((r) => setTimeout(r));
      }
      fixture.detectChanges();
    };
    await settle();
    const field = (id: string) => must(el.querySelector<HTMLElement>(`#${id}`));
    const input = (id: string) => must(field(id).querySelector<HTMLInputElement>('.ui-df__input'));
    const type = async (id: string, text: string) => {
      const i = input(id);
      i.value = text;
      i.dispatchEvent(new Event('input'));
      i.dispatchEvent(new Event('blur'));
      await settle();
    };
    const message = (id: string) => field(id).querySelector('ui-field-message')?.textContent?.trim();
    return { fixture, el, host: fixture.componentInstance, settle, field, input, type, message };
  }

  afterEach(() => document.querySelectorAll('body > div[ng-version], body > [id^="root"]').forEach((n) => n.remove()));

  it('saisie française → valeur AAAA-MM-JJ, texte normalisé ; aide de format', async () => {
    const { host, type, input, message } = await setup();
    expect(message('d')).toContain('Format : jj/mm/aaaa');
    await type('d', '24.12.26');
    expect(host.day.value).toBe('2026-12-24');
    expect(input('d').value).toBe('24/12/2026');
    expect(host.day.valid).toBe(true);
  });

  it('erreurs : saisie illisible, bornes, obligatoire', async () => {
    const { host, type, message } = await setup();
    await type('d', '31/02/2026');
    expect(host.day.value).toBeNull();
    expect(host.day.hasError('date')).toBe(true);
    expect(message('d')).toContain('Date invalide : jj/mm/aaaa attendu.');
    await type('d', '15/11/2026');
    expect(host.day.hasError('minDate')).toBe(true);
    expect(message('d')).toContain('La date doit être au plus tôt le 01/12/2026.');
    await type('d', '02/01/2027');
    expect(message('d')).toContain('au plus tard le 31/12/2026');
    await type('d', '');
    expect(host.day.hasError('required')).toBe(true);
  });

  it('calendrier : ouverture, choix d’une date, fermeture et focus rendu au champ', async () => {
    const { field, settle, host, input } = await setup();
    const toggle = must(field('d').querySelector<HTMLButtonElement>('.ui-df__toggle'));
    expect(toggle.getAttribute('aria-label')).toBe('Choisir une date');
    toggle.click();
    await settle();
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    const panel = must(field('d').querySelector('[role="dialog"]'));
    const cell = must(panel.querySelector<HTMLElement>('[data-date="2026-12-18"]'));
    cell.click();
    await settle();
    expect(host.day.value).toBe('2026-12-18');
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(input('d'));
    expect(toggle.getAttribute('aria-label')).toBe('Changer une date, actuellement vendredi 18 décembre 2026');
  });

  it('date et heure : saisie, heure par défaut gardée, réglage de l’heure', async () => {
    const { host, type, input, field, settle } = await setup();
    expect(input('dt').value).toBe('24/12/2026 09:00');
    await type('dt', '25/12/2026 14h30');
    expect(host.meeting()).toBe('2026-12-25T14:30');
    await type('dt', '26/12/2026');
    expect(host.meeting()).toBe('2026-12-26T14:30'); // heure conservée
    must(field('dt').querySelector<HTMLButtonElement>('.ui-df__toggle')).click();
    await settle();
    const time = must(field('dt').querySelector<HTMLInputElement>('input[type="time"]'));
    expect(time.step).toBe('900');
    time.value = '08:15';
    time.dispatchEvent(new Event('change'));
    await settle();
    expect(host.meeting()).toBe('2026-12-26T08:15');
  });

  it('calendrier seul : clavier, aujourd’hui, bornes, filtre, sélection', async () => {
    const { field, settle, host } = await setup();
    const picker = field('p');
    expect(picker.querySelector('[aria-current="date"]')?.getAttribute('data-date')).toBe('2026-12-10');
    const focused = () => picker.querySelector('[role="gridcell"][tabindex="0"]')?.getAttribute('data-date');
    expect(focused()).toBe('2026-12-10');
    const key = async (k: string, shiftKey = false) => {
      must(picker.querySelector('[role="grid"]')).dispatchEvent(new KeyboardEvent('keydown', { key: k, shiftKey, bubbles: true }));
      await settle();
    };
    await key('ArrowDown');
    expect(focused()).toBe('2026-12-17');
    await key('End');
    expect(focused()).toBe('2026-12-20');
    await key('PageDown');
    expect(focused()).toBe('2027-01-20');
    expect(picker.querySelector('.ui-dp__title')?.textContent).toContain('janvier 2027');
    await key('PageUp', true);
    expect(focused()).toBe('2026-01-20'.replace('2026-01-20', '2026-12-05')); // borne min
    expect(must(picker.querySelector('[data-date="2026-12-04"]')).getAttribute('aria-disabled')).toBe('true');
    expect(must(picker.querySelector('[data-date="2026-12-06"]')).getAttribute('aria-disabled')).toBe('true'); // dimanche
    must(picker.querySelector<HTMLElement>('[data-date="2026-12-06"]')).click();
    await settle();
    expect(host.picked()).toBeNull();
    await key('Enter');
    expect(host.picked()).toBe('2026-12-05');
    expect(must(picker.querySelector('[data-date="2026-12-05"]')).getAttribute('aria-selected')).toBe('true');
  });
});
