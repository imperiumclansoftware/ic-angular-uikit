import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { UiFlipCard, UiFlipCardBack, UiFlipCardFront, UiFlipCardToggle } from './flip-card';

function must<T>(value: T | null | undefined): T {
  if (value === null || value === undefined) throw new Error('Élément attendu absent');
  return value;
}

@Component({
  imports: [UiFlipCard, UiFlipCardFront, UiFlipCardBack, UiFlipCardToggle],
  template: `
    <button id="outside" [uiFlipCardToggle]="card">Retourner</button>
    <ui-flip-card #card frontLabel="Personnage" backLabel="Statistiques" [(flipped)]="flipped" (flipChange)="events.push($event)">
      <div uiFlipCardFront><p>Maximus</p><button id="to-back" uiFlipCardToggle>Stats</button></div>
      <div uiFlipCardBack><p>Force 18</p><button id="to-front" uiFlipCardToggle>Retour</button></div>
    </ui-flip-card>
    <ui-flip-card id="vertical" direction="vertical" sizing="max" appearance="elevated">
      <div uiFlipCardFront>A</div>
      <div uiFlipCardBack>B</div>
    </ui-flip-card>
  `,
})
class Host {
  flipped = signal(false);
  events: boolean[] = [];
}

describe('UiFlipCard', () => {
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
    const q = (s: string) => must(el.querySelector<HTMLElement>(s));
    return { fixture, host: fixture.componentInstance, el, q, settle };
  }

  afterEach(() => document.querySelectorAll('body > div[ng-version], body > [id^="root"]').forEach((n) => n.remove()));

  it('faces nommées, face cachée inerte, classes de disposition', async () => {
    const { q } = await setup();
    const card = q('ui-flip-card');
    const [front, back] = Array.from(card.querySelectorAll<HTMLElement>('.ui-flip-card__face'));
    expect(front.getAttribute('aria-label')).toBe('Personnage');
    expect(back.getAttribute('aria-label')).toBe('Statistiques');
    expect(front.hasAttribute('inert')).toBe(false);
    expect(back.hasAttribute('inert')).toBe(true);
    expect(card.classList).toContain('ui-flip-card--outlined');
    expect(q('#vertical').classList).toContain('ui-flip-card--vertical');
    expect(q('#vertical').classList).toContain('ui-flip-card--size-max');
  });

  it('bouton dans la face : retourne, annonce, et le focus passe sur le bouton de la face visible', async () => {
    const { q, host, settle } = await setup();
    const toBack = q('#to-back');
    expect(toBack.getAttribute('aria-pressed')).toBe('false');
    expect(toBack.getAttribute('aria-controls')).toBe(q('ui-flip-card').id);
    toBack.focus();
    toBack.click();
    await settle();
    expect(host.flipped()).toBe(true);
    expect(host.events).toEqual([true]);
    expect(q('ui-flip-card .ui-flip-card__face--back').hasAttribute('inert')).toBe(false);
    expect(q('ui-flip-card .ui-flip-card__face--front').hasAttribute('inert')).toBe(true);
    expect(document.activeElement?.id).toBe('to-front');
    expect(q('ui-flip-card .ui-flip-card__sr').textContent).toBe('Statistiques affiché.');
  });

  it('bouton extérieur et liaison [(flipped)] ; le focus reste sur le bouton extérieur', async () => {
    const { q, host, settle } = await setup();
    const outside = q('#outside');
    outside.focus();
    outside.click();
    await settle();
    expect(host.flipped()).toBe(true);
    expect(outside.getAttribute('aria-pressed')).toBe('true');
    expect(document.activeElement).toBe(outside);
    host.flipped.set(false);
    await settle();
    expect(q('ui-flip-card').classList).not.toContain('ui-flip-card--flipped');
  });
});
