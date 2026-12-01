import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { UiIconButton } from '../icon-button/icon-button';
import { UiFab } from './fab';
import { UiSpeedDial, UiSpeedDialAction } from './speed-dial';

/** Valeur présente, sinon échec explicite du test. */
function must<T>(value: T | null | undefined): T {
  if (value === null || value === undefined) throw new Error('Élément attendu absent');
  return value;
}

@Component({
  imports: [UiIconButton, UiFab, UiSpeedDial, UiSpeedDialAction],
  template: `
    <button id="del" uiIconButton label="Supprimer" variant="danger" shape="square"><svg viewBox="0 0 24 24"></svg></button>
    <button id="fav" uiIconButton label="Favori" [(pressed)]="favorite"></button>
    <button id="bell" uiIconButton label="Notifications" [badge]="count()"></button>
    <button id="native" uiIconButton aria-label="Fermer"></button>
    <button id="fab" uiFab label="Nouveau message"></button>
    <button id="ext" uiFab label="Rédiger" extended collapseOnScroll position="bottom-start" contained></button>
    <ui-speed-dial id="dial" label="Créer" (actionSelected)="chosen.push($event)">
      <button uiSpeedDialAction label="Message" (click)="clicked.push('message')"></button>
      <button uiSpeedDialAction label="Événement"></button>
      <button uiSpeedDialAction label="Tâche" disabled></button>
    </ui-speed-dial>
    <p id="outside">ailleurs</p>
  `,
})
class Host {
  favorite = signal(false);
  count = signal<number | null>(3);
  chosen: string[] = [];
  clicked: string[] = [];
}

describe('Boutons icônes, FAB, menu d’actions rapides', () => {
  async function setup() {
    const fixture = TestBed.createComponent(Host);
    document.body.appendChild(fixture.nativeElement);
    const el: HTMLElement = fixture.nativeElement;
    const render = async () => {
      fixture.detectChanges();
      await fixture.whenStable();
      await new Promise((r) => setTimeout(r));
      fixture.detectChanges();
    };
    await render();
    const q = (sel: string) => must(el.querySelector<HTMLElement>(sel));
    return { fixture, el, host: fixture.componentInstance, render, q };
  }

  afterEach(() => document.querySelectorAll('body > div[ng-version], body > [id^="root"]').forEach((n) => n.remove()));

  it('bouton icône : nom accessible, infobulle, compteur, variantes', async () => {
    const { q, host, render } = await setup();
    expect(q('#del').getAttribute('aria-label')).toBe('Supprimer');
    expect(q('#del').getAttribute('title')).toBe('Supprimer');
    expect(q('#del').className).toContain('ui-icon-button--danger');
    expect(q('#del').className).toContain('ui-icon-button--square');
    expect(q('#del').getAttribute('aria-pressed')).toBeNull();
    expect(q('#bell').getAttribute('aria-label')).toBe('Notifications, 3');
    expect(q('#bell .ui-icon-button__badge').textContent?.trim()).toBe('3');
    host.count.set(240);
    await render();
    expect(q('#bell .ui-icon-button__badge').textContent?.trim()).toBe('99+');
    host.count.set(null);
    await render();
    expect(q('#bell').querySelector('.ui-icon-button__badge')).toBeNull();
    expect(q('#bell').getAttribute('aria-label')).toBe('Notifications');
    // Attribut natif aria-label accepté comme libellé (règle de lint elements-content).
    expect(q('#native').getAttribute('aria-label')).toBe('Fermer');
    expect(q('#native').getAttribute('title')).toBe('Fermer');
  });

  it('bouton bascule : aria-pressed et liaison [(pressed)]', async () => {
    const { q, host, render } = await setup();
    expect(q('#fav').getAttribute('aria-pressed')).toBe('false');
    q('#fav').click();
    await render();
    expect(host.favorite()).toBe(true);
    expect(q('#fav').getAttribute('aria-pressed')).toBe('true');
  });

  it('FAB : rond (nom accessible) ou étendu (libellé visible), positions', async () => {
    const { q } = await setup();
    expect(q('#fab').getAttribute('aria-label')).toBe('Nouveau message');
    expect(q('#fab').className).toContain('ui-fab--fixed');
    expect(q('#fab').className).toContain('ui-fab--bottom-end');
    expect(q('#ext').getAttribute('aria-label')).toBeNull();
    expect(q('#ext .ui-fab__label').textContent).toBe('Rédiger');
    expect(q('#ext').className).toContain('ui-fab--contained');
    expect(q('#ext').className).toContain('ui-fab--bottom-start');
  });

  it('FAB étendu réduit au défilement vers le bas, rétabli en remontant', async () => {
    const { q, render } = await setup();
    const scroller = document.createElement('div');
    document.body.appendChild(scroller);
    Object.defineProperty(scroller, 'scrollTop', { value: 300, configurable: true });
    scroller.dispatchEvent(new Event('scroll'));
    await render();
    expect(q('#ext').getAttribute('aria-label')).toBe('Rédiger');
    expect(q('#ext .ui-fab__label').classList).toContain('ui-fab__label--hidden');
    Object.defineProperty(scroller, 'scrollTop', { value: 0, configurable: true });
    scroller.dispatchEvent(new Event('scroll'));
    await render();
    expect(q('#ext').getAttribute('aria-label')).toBeNull();
    scroller.remove();
  });

  it('menu : ouverture, focus, flèches, Échap, choix d’une action, clic à côté', async () => {
    const { q, host, render } = await setup();
    const trigger = q('#dial .ui-speed-dial__trigger') as HTMLButtonElement;
    const menu = q('#dial [role="menu"]');
    expect(trigger.getAttribute('aria-haspopup')).toBe('menu');
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    expect(menu.hidden).toBe(true);
    trigger.click();
    await render();
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    const items = [...menu.querySelectorAll<HTMLButtonElement>('[role="menuitem"]')];
    expect(items.map((i) => i.textContent?.trim())).toEqual(['Message', 'Événement', 'Tâche']);
    expect(document.activeElement).toBe(items[0]);
    const key = async (k: string) => {
      (document.activeElement as HTMLElement).dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }));
      await render();
    };
    await key('ArrowUp');
    expect(document.activeElement).toBe(items[1]);
    await key('ArrowUp'); // « Tâche » désactivée : on revient au début
    expect(document.activeElement).toBe(items[0]);
    await key('Escape');
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(trigger);
    trigger.click();
    await render();
    items[0].click();
    await render();
    expect(host.clicked).toEqual(['message']);
    expect(host.chosen).toEqual(['Message']);
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    trigger.click();
    await render();
    q('#outside').click();
    await render();
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
  });
});
