import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { UiDateRange, UiDateRangeField, dateRangeDays } from './date-range-field';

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
  imports: [UiDateRangeField, ReactiveFormsModule],
  template: `
    <ui-date-range-field id="r" label="Séjour" [formControl]="stay" min="2026-12-01" max="2027-03-31" maxDays="14" today="2026-12-10" />
    <ui-date-range-field id="v" label="Rapport" [(value)]="report" today="2026-12-10" (rangeSelected)="selected.push($event)" />
  `,
})
class Host {
  stay = new FormControl<UiDateRange | null>(null, Validators.required);
  report = signal<UiDateRange | null>(null);
  selected: { start: Date; end: Date }[] = [];
}

describe('UiDateRangeField', () => {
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
    const inputs = (id: string) => Array.from(field(id).querySelectorAll<HTMLInputElement>('.ui-drf__input'));
    const type = async (id: string, index: number, text: string) => {
      const i = inputs(id)[index];
      i.value = text;
      i.dispatchEvent(new Event('input'));
      i.dispatchEvent(new Event('blur'));
      await settle();
    };
    const message = (id: string) => field(id).querySelector('ui-field-message')?.textContent?.trim();
    const cell = (id: string, date: string) => must(field(id).querySelector<HTMLElement>(`[data-date="${date}"]`));
    return { fixture, el, host: fixture.componentInstance, settle, field, inputs, type, message, cell };
  }

  afterEach(() => document.querySelectorAll('body > div[ng-version], body > [id^="root"]').forEach((n) => n.remove()));

  it('compte les jours bornes incluses', () => {
    expect(dateRangeDays(new Date(2026, 11, 1), new Date(2026, 11, 1))).toBe(1);
    expect(dateRangeDays(new Date(2026, 11, 1), new Date(2026, 11, 7))).toBe(7);
  });

  it('groupe nommé, deux saisies nommées ; saisie française → { start, end } et durée', async () => {
    const { field, inputs, type, host, message } = await setup();
    const group = must(field('r').querySelector('[role="group"]'));
    expect(must(field('r').querySelector('#' + group.getAttribute('aria-labelledby'))).textContent).toContain('Séjour');
    expect(inputs('r').map((i) => i.getAttribute('aria-label'))).toEqual(['Date de début', 'Date de fin']);
    await type('r', 0, '20.12.26');
    expect(host.stay.value).toEqual({ start: '2026-12-20', end: null });
    expect(host.stay.hasError('dateRangeIncomplete')).toBe(true);
    expect(message('r')).toContain('Renseignez la date de fin.');
    await type('r', 1, '27/12/2026');
    expect(host.stay.value).toEqual({ start: '2026-12-20', end: '2026-12-27' });
    expect(inputs('r')[0].value).toBe('20/12/2026');
    expect(host.stay.valid).toBe(true);
    expect(message('r')).toContain('8 jours');
  });

  it('erreurs : saisie illisible, ordre, bornes, durée maximale, obligatoire', async () => {
    const { type, host, message, inputs } = await setup();
    await type('r', 0, '31/02/2026');
    expect(host.stay.hasError('date')).toBe(true);
    expect(inputs('r')[0].value).toBe('31/02/2026');
    expect(message('r')).toContain('Date invalide');
    await type('r', 0, '20/12/2026');
    await type('r', 1, '10/12/2026');
    expect(message('r')).toContain('La date de fin doit suivre la date de début.');
    await type('r', 0, '20/11/2026');
    await type('r', 1, '22/11/2026');
    expect(message('r')).toContain('au plus tôt le 01/12/2026');
    await type('r', 0, '01/01/2027');
    await type('r', 1, '31/01/2027');
    expect(message('r')).toContain('ne peut dépasser 14 jours (31 choisis)');
    await type('r', 0, '');
    await type('r', 1, '');
    expect(host.stay.value).toBeNull();
    expect(host.stay.hasError('required')).toBe(true);
  });

  it('calendrier : début puis fin, aperçu, période sélectionnée, fermeture', async () => {
    const { field, settle, host, cell } = await setup();
    const toggle = must(field('v').querySelector<HTMLButtonElement>('.ui-df__toggle'));
    toggle.click();
    await settle();
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    expect(must(field('v').querySelector('[role="grid"]')).getAttribute('aria-multiselectable')).toBeNull();
    cell('v', '2026-12-08').click();
    await settle();
    expect(host.report()).toEqual({ start: '2026-12-08', end: null });
    expect(field('v').querySelector('.ui-drf__step')?.textContent).toContain('date de fin');
    // Aperçu jusqu'au jour survolé.
    cell('v', '2026-12-11').dispatchEvent(new MouseEvent('mouseenter'));
    await settle();
    expect(cell('v', '2026-12-10').classList).toContain('ui-dp__day--in-range');
    cell('v', '2026-12-11').click();
    await settle();
    expect(host.report()).toEqual({ start: '2026-12-08', end: '2026-12-11' });
    expect(host.selected.length).toBe(1);
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(toggle.getAttribute('aria-label')).toContain('du mardi 8 décembre 2026 au vendredi 11 décembre 2026 (4 jours)');
    // Réouverture : la période est sélectionnée (bornes incluses).
    toggle.click();
    await settle();
    expect(must(field('v').querySelector('[role="grid"]')).getAttribute('aria-multiselectable')).toBe('true');
    expect(['2026-12-07', '2026-12-08', '2026-12-10', '2026-12-11', '2026-12-12'].map((d) => cell('v', d).getAttribute('aria-selected'))).toEqual([
      'false',
      'true',
      'true',
      'true',
      'false',
    ]);
  });

  it('un jour antérieur au début redevient le début ; durée maximale filtrée dans le calendrier', async () => {
    const { field, settle, host, cell } = await setup();
    must(field('r').querySelector<HTMLButtonElement>('.ui-df__toggle')).click();
    await settle();
    cell('r', '2026-12-15').click();
    await settle();
    expect(cell('r', '2026-12-29').getAttribute('aria-disabled')).toBe('true'); // 15 jours > 14
    expect(cell('r', '2026-12-29').classList).toContain('ui-dp__day--disabled');
    expect(cell('r', '2026-12-28').getAttribute('aria-disabled')).toBeNull(); // 14 jours
    cell('r', '2026-12-12').click();
    await settle();
    expect(host.stay.value).toEqual({ start: '2026-12-12', end: null });
    cell('r', '2026-12-14').click();
    await settle();
    expect(host.stay.value).toEqual({ start: '2026-12-12', end: '2026-12-14' });
  });

  it('raccourcis : appliqués, actifs, et filtrés par les bornes', async () => {
    const { field, settle, host } = await setup();
    must(field('v').querySelector<HTMLButtonElement>('.ui-df__toggle')).click();
    await settle();
    const presets = () => Array.from(field('v').querySelectorAll<HTMLButtonElement>('.ui-drf__preset'));
    presets()
      .find((b) => b.textContent?.trim() === '7 derniers jours')
      ?.click();
    await settle();
    expect(host.report()).toEqual({ start: '2026-12-04', end: '2026-12-10' });
    must(field('v').querySelector<HTMLButtonElement>('.ui-df__toggle')).click();
    await settle();
    expect(presets().find((b) => b.getAttribute('aria-pressed') === 'true')?.textContent?.trim()).toBe('7 derniers jours');
    // Champ borné (début ≥ 01/12, 14 jours max) : « 30 derniers jours », « Mois dernier »… masqués.
    must(field('r').querySelector<HTMLButtonElement>('.ui-df__toggle')).click();
    await settle();
    const labels = Array.from(field('r').querySelectorAll('.ui-drf__preset')).map((b) => b.textContent?.trim());
    expect(labels).toEqual(['Aujourd’hui', '7 derniers jours', 'Cette semaine']);
  });
});
