import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { UiList, UiListEnd, UiListItem } from './list';

function must<T>(value: T | null | undefined): T {
  if (value === null || value === undefined) throw new Error('Élément attendu absent');
  return value;
}

@Component({
  imports: [UiList, UiListItem, UiListEnd, ReactiveFormsModule],
  template: `
    <ui-list id="static" ariaLabel="Membres">
      <ui-list-item title="Ada" description="Développeuse"><button uiListEnd id="msg">Message</button></ui-list-item>
    </ui-list>
    <ui-list id="action" mode="action" (itemClick)="clicked.push($event)">
      <ui-list-item value="ada" title="Ada" />
      <ui-list-item value="doc" title="Documentation" href="/docs" />
      <ui-list-item value="off" title="Désactivé" disabled />
    </ui-list>
    <ui-list id="single" mode="single" ariaLabel="Branche" [(value)]="branch">
      <ui-list-item value="j" title="Joueurs" />
      <ui-list-item value="d" title="Développeurs" />
      <ui-list-item value="c" title="Communicants" disabled />
      <ui-list-item value="k" title="Ciné" />
    </ui-list>
    <ui-list id="multi" mode="multiple" ariaLabel="Jeux" [formControl]="games">
      <ui-list-item value="sc" title="Star Citizen" />
      <ui-list-item value="ed" title="Elite Dangerous" />
      <ui-list-item value="va" title="Valheim" />
    </ui-list>
    <ui-list id="empty" emptyText="Personne." />
    <ui-list id="loading" loading />
  `,
})
class Host {
  clicked: string[] = [];
  branch = signal<unknown>('d');
  games = new FormControl<string[]>([], { nonNullable: true });
}

describe('UiList', () => {
  function setup() {
    const fixture = TestBed.createComponent(Host);
    document.body.appendChild(fixture.nativeElement);
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;
    const q = (s: string) => must(el.querySelector<HTMLElement>(s));
    const key = (id: string, k: string, extra: KeyboardEventInit = {}) => {
      q(id).dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, ...extra }));
      fixture.detectChanges();
    };
    return { fixture, host: fixture.componentInstance, el, q, key };
  }

  afterEach(() => document.querySelectorAll('body > div[ng-version], body > [id^="root"]').forEach((n) => n.remove()));

  it('statique : list / listitem, actions de fin utilisables, pas de tabulation sur la liste', () => {
    const { q } = setup();
    expect(q('#static').getAttribute('role')).toBe('list');
    expect(q('#static').getAttribute('tabindex')).toBeNull();
    expect(q('#static ui-list-item').getAttribute('role')).toBe('listitem');
    expect(q('#static .ui-list-item__description').textContent).toBe('Développeuse');
    expect(q('#msg').closest('.ui-list-item__end')).not.toBeNull();
  });

  it('action : bouton ou lien sur toute la ligne, itemClick, élément désactivé sans action', () => {
    const { q, el, host, fixture } = setup();
    const button = q('#action ui-list-item button.ui-list-item__action');
    expect(button.textContent?.trim()).toBe('Ada');
    button.click();
    fixture.detectChanges();
    expect(host.clicked).toEqual(['ada']);
    expect(q('#action a.ui-list-item__action').getAttribute('href')).toBe('/docs');
    const items = el.querySelectorAll('#action ui-list-item');
    expect(items[2].querySelector('.ui-list-item__action')).toBeNull();
  });

  it('sélection unique : listbox, option active au clavier, désactivée sautée, saisie des lettres', () => {
    const { q, el, host, key } = setup();
    const list = q('#single');
    expect(list.getAttribute('role')).toBe('listbox');
    expect(list.getAttribute('tabindex')).toBe('0');
    const options = Array.from(el.querySelectorAll<HTMLElement>('#single ui-list-item'));
    expect(options.map((o) => o.getAttribute('aria-selected'))).toEqual(['false', 'true', 'false', 'false']);
    list.dispatchEvent(new FocusEvent('focus'));
    key('#single', 'ArrowDown'); // focus → actif sur la sélection (Développeurs), puis bas → saute Communicants
    expect(list.getAttribute('aria-activedescendant')).toBe(options[3].id);
    key('#single', ' ');
    expect(host.branch()).toBe('k');
    key('#single', 'j');
    expect(list.getAttribute('aria-activedescendant')).toBe(options[0].id);
    key('#single', 'Enter');
    expect(host.branch()).toBe('j');
    options[1].click();
    expect(host.branch()).toBe('d');
  });

  it('sélection multiple : formulaire, Maj + flèche étend, Ctrl + A tout / rien', () => {
    const { q, host, key } = setup();
    const list = q('#multi');
    expect(list.getAttribute('aria-multiselectable')).toBe('true');
    list.dispatchEvent(new FocusEvent('focus'));
    key('#multi', ' ');
    expect(host.games.value).toEqual(['sc']);
    key('#multi', 'ArrowDown', { shiftKey: true });
    expect(host.games.value).toEqual(['sc', 'ed']);
    key('#multi', 'a', { ctrlKey: true });
    expect(host.games.value).toEqual(['sc', 'ed', 'va']);
    key('#multi', 'a', { ctrlKey: true });
    expect(host.games.value).toEqual([]);
  });

  it('vide et chargement', () => {
    const { q } = setup();
    expect(q('#empty .ui-list__empty').textContent?.trim()).toBe('Personne.');
    expect(q('#loading').getAttribute('aria-busy')).toBe('true');
    expect(q('#loading').querySelectorAll('.ui-list__skeleton').length).toBe(3);
  });
});
