import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { UiCountrySelect } from './country-select';

if (typeof HTMLElement.prototype.showPopover !== 'function') {
  HTMLElement.prototype.showPopover = function (this: HTMLElement) {
    this.setAttribute('data-open', '');
  };
  HTMLElement.prototype.hidePopover = function (this: HTMLElement) {
    this.removeAttribute('data-open');
  };
}

function must<T>(value: T | null | undefined): T {
  if (value === null || value === undefined) throw new Error('Élément attendu absent');
  return value;
}

@Component({
  imports: [UiCountrySelect, ReactiveFormsModule],
  template: `
    <ui-country-select id="one" label="Pays" [formControl]="country" [preferred]="['FR', 'BE']" />
    <ui-country-select id="many" label="Pays visités" multiple [maxSelected]="2" groupByContinent [(value)]="visited" />
  `,
})
class Host {
  country = new FormControl<string | null>(null, Validators.required);
  visited = signal<readonly string[] | string | null>(['JP']);
}

describe('UiCountrySelect', () => {
  async function setup() {
    const fixture = TestBed.createComponent(Host);
    document.body.appendChild(fixture.nativeElement);
    const settle = async () => {
      for (let i = 0; i < 2; i++) {
        fixture.detectChanges();
        await fixture.whenStable();
        await new Promise((r) => setTimeout(r));
      }
      fixture.detectChanges();
    };
    await settle();
    const el: HTMLElement = fixture.nativeElement;
    const input = (id: string) => must(el.querySelector<HTMLInputElement>(`#${id} input[role="combobox"]`));
    const options = (id: string) => Array.from(el.querySelectorAll<HTMLElement>(`#${id} [role="option"]`));
    const key = async (id: string, k: string) => {
      input(id).dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true }));
      await settle();
    };
    const type = async (id: string, text: string) => {
      const i = input(id);
      i.value = text;
      i.dispatchEvent(new Event('input'));
      await settle();
    };
    return { fixture, host: fixture.componentInstance, el, input, options, key, type, settle };
  }

  afterEach(() => document.querySelectorAll('body > div[ng-version], body > [id^="root"]').forEach((n) => n.remove()));

  it('combobox ARIA : ouverture au clavier, suggestions en tête, option active', async () => {
    const { input, options, key, el } = await setup();
    expect(input('one').getAttribute('aria-expanded')).toBe('false');
    await key('one', 'ArrowDown');
    expect(input('one').getAttribute('aria-expanded')).toBe('true');
    expect(el.querySelector('#one [role="group"]')?.textContent).toContain('Suggestions');
    expect(options('one')[0].textContent).toContain('France');
    expect(options('one')[1].textContent).toContain('Belgique');
    const active = input('one').getAttribute('aria-activedescendant');
    expect(must(el.querySelector('#' + active)).textContent).toContain('France');
    await key('one', 'ArrowDown');
    expect(must(el.querySelector('#' + input('one').getAttribute('aria-activedescendant'))).textContent).toContain('Belgique');
  });

  it('recherche sans accents, Entrée choisit, nom et drapeau affichés', async () => {
    const { input, options, key, type, host, el } = await setup();
    await type('one', 'cote');
    expect(options('one').map((o) => o.querySelector('.ui-cs__option-name')?.textContent)).toEqual(['Côte d’Ivoire']);
    expect(el.querySelector('#one .ui-cs__sr')?.textContent).toContain('1 pays trouvé.');
    await key('one', 'Enter');
    expect(host.country.value).toBe('CI');
    expect(input('one').value).toBe('Côte d’Ivoire');
    expect(input('one').getAttribute('aria-expanded')).toBe('false');
    expect(el.querySelector('#one .ui-cs__lead')?.getAttribute('aria-hidden')).toBe('true');
  });

  it('Échap annule la recherche ; valeur écrite par le formulaire ; obligatoire', async () => {
    const { input, key, type, host, settle } = await setup();
    expect(host.country.hasError('required')).toBe(true);
    host.country.setValue('ca');
    await settle();
    expect(input('one').value).toBe('Canada');
    await type('one', 'xyz');
    await key('one', 'Escape');
    await key('one', 'Escape');
    expect(input('one').value).toBe('Canada');
    expect(host.country.value).toBe('ca'); // valeur du formulaire inchangée (codes insensibles à la casse)
  });

  it('multiple : puces, groupes par continent, limite, retour arrière', async () => {
    const { el, options, key, type, host, settle } = await setup();
    expect(el.querySelector('#many .ui-cs__chip')?.textContent).toContain('Japon');
    await key('many', 'ArrowDown');
    expect(el.querySelector('#many [role="listbox"]')?.getAttribute('aria-multiselectable')).toBe('true');
    expect(Array.from(el.querySelectorAll('#many .ui-cs__group-label')).map((g) => g.textContent)).toContain('Amérique du Sud');
    await type('many', 'bres');
    await key('many', 'Enter');
    expect(host.visited()).toEqual(['JP', 'BR']);
    await key('many', 'ArrowDown');
    expect(options('many').find((o) => o.textContent?.includes('France'))?.getAttribute('aria-disabled')).toBe('true');
    must(el.querySelector<HTMLButtonElement>('#many [aria-label="Retirer Japon"]')).click();
    await settle();
    expect(host.visited()).toEqual(['BR']);
    await key('many', 'Backspace');
    expect(host.visited()).toEqual([]);
  });
});
