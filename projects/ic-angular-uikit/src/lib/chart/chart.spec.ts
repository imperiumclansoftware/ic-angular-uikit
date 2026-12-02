import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { UiChart } from './chart';
import { UiChartCard } from './chart-card';
import { UiChartData } from './chart-model';

function must<T>(value: T | null | undefined): T {
  if (value === null || value === undefined) throw new Error('Élément attendu absent');
  return value;
}

const sales: UiChartData = {
  labels: ['Jan', 'Fév', 'Mar'],
  series: [
    { name: 'Ventes', values: [120, 90, 150] },
    { name: 'Coûts', values: [80, 70, 95] },
  ],
};

@Component({
  imports: [UiChart, UiChartCard],
  template: `
    <ui-chart id="bar" type="bar" label="Ventes" [data]="data()" unit="k€" />
    <ui-chart-card id="card" title="Branches" type="donut" [data]="branches" />
  `,
})
class Host {
  data = signal(sales);
  branches: UiChartData = { labels: ['Joueurs', 'Dev'], series: [{ name: 'Membres', values: [42, 12] }] };
}

describe('UiChart et UiChartCard', () => {
  // jsdom expose showPopover sans ouvrir réellement le popover et masque les éléments [popover] (focus refusé) :
  // simulation qui retire l'attribut le temps de l'ouverture, limitée à ce fichier (l'environnement est partagé).
  const proto = HTMLElement.prototype;
  const original = { show: proto.showPopover, hide: proto.hidePopover };
  beforeAll(() => {
    proto.showPopover = function (this: HTMLElement) {
      this.dataset['popover'] = this.getAttribute('popover') ?? 'auto';
      this.removeAttribute('popover');
    };
    proto.hidePopover = function (this: HTMLElement) {
      if (this.dataset['popover']) this.setAttribute('popover', this.dataset['popover']);
    };
  });
  afterAll(() => {
    proto.showPopover = original.show;
    proto.hidePopover = original.hide;
  });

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
    return { fixture, el, settle, q: (s: string) => must(el.querySelector<HTMLElement>(s)) };
  }

  afterEach(() => document.querySelectorAll('body > div[ng-version], body > [id^="root"]').forEach((n) => n.remove()));

  it('graphique nommé, SVG masqué aux lecteurs d’écran, légende des séries', async () => {
    const { q, el } = await setup();
    const plot = q('#bar .ui-chart__plot');
    expect(plot.getAttribute('aria-roledescription')).toBe('graphique');
    expect(plot.getAttribute('aria-label')).toContain('Graphique en barres : Ventes. 3 catégories, séries : Ventes, Coûts.');
    expect(q('#bar svg').getAttribute('aria-hidden')).toBe('true');
    expect(Array.from(el.querySelectorAll('#bar .ui-chart__legend button')).map((b) => b.textContent?.trim())).toEqual(['Ventes', 'Coûts']);
  });

  it('clavier : flèches parcourent les catégories, infobulle et annonce', async () => {
    const { q, settle } = await setup();
    const plot = q('#bar .ui-chart__plot');
    plot.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    await settle();
    expect(q('#bar .ui-chart__tooltip-title').textContent).toBe('Jan');
    expect(q('#bar .ui-chart__sr').textContent).toContain('Jan : Ventes 120 k€, Coûts 80 k€.');
    plot.dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true }));
    await settle();
    expect(q('#bar .ui-chart__tooltip-title').textContent).toBe('Mar');
  });

  it('légende : masquer une série garde la couleur des autres ; la dernière reste visible', async () => {
    const { q, el, settle } = await setup();
    const [ventes, couts] = Array.from(el.querySelectorAll<HTMLButtonElement>('#bar .ui-chart__legend button'));
    ventes.click();
    await settle();
    expect(ventes.getAttribute('aria-pressed')).toBe('false');
    const fills = Array.from(el.querySelectorAll<SVGPathElement>('#bar svg path')).map((p) => p.style.fill);
    expect(fills).toContain('var(--ui-chart-2)');
    expect(fills).not.toContain('var(--ui-chart-1)');
    couts.click();
    await settle();
    expect(couts.getAttribute('aria-pressed')).toBe('true');
    expect(q('#bar .ui-chart__legend').getAttribute('aria-label')).toContain('masquer');
  });

  it('carte : verso inerte, retournement, tableau avec total et parts', async () => {
    const { q, el, settle } = await setup();
    const back = q('#card .ui-flip-card__face--back');
    expect(back.hasAttribute('inert')).toBe(true);
    const flip = must(Array.from(el.querySelectorAll<HTMLButtonElement>('#card .ui-chart-card__btn')).find((b) => b.textContent?.includes('Données')));
    flip.click();
    await settle();
    expect(back.hasAttribute('inert')).toBe(false);
    expect(q('#card .ui-flip-card__face--front').hasAttribute('inert')).toBe(true);
    expect(q('#card caption').textContent?.trim()).toBe('Branches');
    const rows = Array.from(el.querySelectorAll('#card tbody tr')).map((r) => Array.from(r.children).map((c) => c.textContent?.trim()));
    expect(rows).toEqual([
      ['Joueurs', '42', '77,8\u202f%'],
      ['Dev', '12', '22,2\u202f%'],
    ]);
    expect(q('#card tfoot').textContent).toContain('54');
  });

  it('menu d’export au clavier et export JSON / XML téléchargé', async () => {
    const { q, el, settle } = await setup();
    const created: Blob[] = [];
    const url = globalThis.URL as unknown as { createObjectURL: (b: Blob) => string; revokeObjectURL: (u: string) => void };
    const originalCreate = url.createObjectURL;
    const originalRevoke = url.revokeObjectURL;
    url.createObjectURL = (b: Blob) => {
      created.push(b);
      return 'blob:test';
    };
    url.revokeObjectURL = () => undefined;
    try {
      const trigger = q('#card [aria-haspopup="menu"]');
      trigger.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
      await settle();
      expect(trigger.getAttribute('aria-expanded')).toBe('true');
      const items = Array.from(el.querySelectorAll<HTMLElement>('#card [role="menuitem"]'));
      expect(items.map((i) => i.textContent?.trim())).toEqual(['PNG Image PNG (fond transparent)', 'JPG Image JPEG', 'XLSX Excel (.xlsx)', 'XML XML', 'JSON JSON']);
      expect(document.activeElement).toBe(items[0]);
      q('#card [role="menu"]').dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true }));
      expect(document.activeElement).toBe(items[4]);
      items[4].click();
      await settle();
      expect(created[0].type).toBe('application/json;charset=utf-8');
      expect(await created[0].text()).toContain('"Catégorie": "Joueurs"');
      expect(document.activeElement).toBe(trigger);
      items[3].click();
      await settle();
      expect(await created[1].text()).toContain('<valeur colonne="Membres" type="nombre">42</valeur>');
    } finally {
      url.createObjectURL = originalCreate;
      url.revokeObjectURL = originalRevoke;
    }
  });
});
