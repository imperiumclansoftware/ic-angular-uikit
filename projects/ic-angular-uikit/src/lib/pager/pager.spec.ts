import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { UiPager } from './pager';
import { pagerItems } from './pager-items';

function must<T>(value: T | null | undefined): T {
  if (value === null || value === undefined) throw new Error('Élément attendu absent');
  return value;
}

@Component({
  imports: [UiPager],
  template: `
    <ui-pager id="a" [(page)]="page" [(pageSize)]="size" [total]="total()" [pageSizeOptions]="[10, 25, 50]" itemLabel="résultats" />
    <ui-pager id="b" mode="compact" jumpTo [pageCount]="12" [(page)]="other" />
  `,
})
class Host {
  page = signal(1);
  size = signal(10);
  total = signal(245);
  other = signal(3);
}

describe('pagerItems', () => {
  it('nombre constant d’éléments et ellipses', () => {
    expect(pagerItems(1, 5)).toEqual([1, 2, 3, 4, 5]);
    expect(pagerItems(1, 20)).toEqual([1, 2, 3, 4, 5, 'gap', 20]);
    expect(pagerItems(4, 20)).toEqual([1, 2, 3, 4, 5, 'gap', 20]);
    expect(pagerItems(6, 20)).toEqual([1, 'gap', 5, 6, 7, 'gap', 20]);
    expect(pagerItems(17, 20)).toEqual([1, 'gap', 16, 17, 18, 19, 20]);
    expect(pagerItems(20, 20)).toEqual([1, 'gap', 16, 17, 18, 19, 20]);
    expect(pagerItems(10, 20, 2, 2)).toEqual([1, 2, 'gap', 8, 9, 10, 11, 12, 'gap', 19, 20]);
    for (let p = 1; p <= 20; p++) expect(pagerItems(p, 20).length).toBe(7);
    expect(pagerItems(1, 0)).toEqual([]);
  });
});

describe('UiPager', () => {
  async function setup() {
    const fixture = TestBed.createComponent(Host);
    document.body.appendChild(fixture.nativeElement);
    const settle = async () => {
      fixture.detectChanges();
      await fixture.whenStable();
      fixture.detectChanges();
    };
    await settle();
    const el: HTMLElement = fixture.nativeElement;
    const q = (sel: string) => must(el.querySelector<HTMLElement>(sel));
    return { fixture, host: fixture.componentInstance, el, q, settle };
  }

  it('navigation nommée, page courante, position et boutons de bord', async () => {
    const { q, el, host, settle } = await setup();
    expect(q('#a nav').getAttribute('aria-label')).toBe('Pagination');
    expect(q('#a .ui-pager__range').textContent?.replace(/\s+/g, ' ').trim()).toBe('1–10 sur 245 résultats');
    expect(q('#a [aria-current="page"]').textContent?.trim()).toBe('1');
    expect((q('#a [data-pager="prev"]') as HTMLButtonElement).disabled).toBe(true);
    q('#a [data-page="25"]').click();
    await settle();
    expect(host.page()).toBe(25);
    expect(q('#a .ui-pager__range').textContent).toContain('241–245 sur 245');
    expect((q('#a [data-pager="next"]') as HTMLButtonElement).disabled).toBe(true);
    expect(Array.from(el.querySelectorAll('#a .ui-pager__num')).map((b) => b.textContent?.trim())).toEqual(['1', '21', '22', '23', '24', '25']);
    expect(q('#a > .ui-pager__sr').textContent).toContain('Page 25 sur 25');
  });

  it('le focus passe sur la page courante quand le bouton utilisé devient indisponible', async () => {
    const { q, host, settle } = await setup();
    host.page.set(24);
    await settle();
    const next = q('#a [data-pager="next"]');
    next.focus();
    next.click();
    await settle();
    await new Promise((r) => setTimeout(r));
    expect(host.page()).toBe(25);
    expect(document.activeElement?.getAttribute('aria-current')).toBe('page');
  });

  it('changer la taille garde le premier élément visible ; total réduit borne la page', async () => {
    const { host, settle, fixture } = await setup();
    host.page.set(4); // éléments 31–40
    await settle();
    const pager = fixture.debugElement.children[0].componentInstance as UiPager;
    (pager as unknown as { setPageSize: (n: number) => void }).setPageSize(25);
    await settle();
    expect(host.size()).toBe(25);
    expect(host.page()).toBe(2); // 26–50 contient 31
    host.total.set(20);
    await settle();
    expect(pager.current()).toBe(1);
  });

  it('mode compact : « Page x sur y » et saisie directe', async () => {
    const { q, host, settle, el } = await setup();
    expect(el.querySelector('#b .ui-pager__num')).toBeNull();
    const input = q('#b input[type="number"]') as HTMLInputElement;
    expect(input.value).toBe('3');
    input.value = '40';
    input.dispatchEvent(new Event('change'));
    await settle();
    expect(host.other()).toBe(12);
    expect(input.value).toBe('12');
  });
});
