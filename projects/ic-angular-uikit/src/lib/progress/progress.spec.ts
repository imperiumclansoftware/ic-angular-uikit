import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { UiProgress, UiProgressPart } from './progress';

function must<T>(value: T | null | undefined): T {
  if (value === null || value === undefined) throw new Error('Élément attendu absent');
  return value;
}

@Component({
  imports: [UiProgress],
  template: `
    <ui-progress id="bar" label="Envoi" [value]="value()" [buffer]="70" hint="3 fichiers sur 5" [announceStep]="25" />
    <ui-progress id="ind" label="Chargement" [value]="null" />
    <ui-progress id="circle" type="circle" label="Profil" [value]="4" [max]="5" format="fraction" />
    <ui-progress id="custom" type="circle" label="Niveau" [value]="30"><strong>Niv. 7</strong></ui-progress>
    <ui-progress id="gauge" type="gauge" label="CPU" [value]="cpu()" format="value" unit="%" [thresholds]="thresholds" />
    <ui-progress id="seg" type="segments" label="Force du mot de passe" [value]="3" [max]="4" [segments]="4" format="fraction" />
    <ui-progress id="stack" type="stacked" label="Tâches" [parts]="parts" />
  `,
})
class Host {
  value = signal(20);
  cpu = signal(45);
  thresholds = [
    { value: 0, tone: 'success' as const },
    { value: 60, tone: 'warning' as const },
    { value: 85, tone: 'danger' as const },
  ];
  parts: UiProgressPart[] = [
    { value: 40, label: 'Terminées', tone: 'success' },
    { value: 25, label: 'En cours' },
    { value: 10, label: 'Bloquées', color: 'url(https://evil.example/x)' },
  ];
}

describe('UiProgress', () => {
  async function setup() {
    const fixture = TestBed.createComponent(Host);
    const settle = async () => {
      fixture.detectChanges();
      await fixture.whenStable();
      fixture.detectChanges();
    };
    await settle();
    const el: HTMLElement = fixture.nativeElement;
    const body = (id: string) => must(el.querySelector<HTMLElement>(`#${id} .ui-progress__body`));
    return { fixture, host: fixture.componentInstance, el, body, settle };
  }

  it('barre : rôle, nom, valeurs ARIA, texte lu, tampon, description', async () => {
    const { el, body } = await setup();
    const b = body('bar');
    expect(b.getAttribute('role')).toBe('progressbar');
    expect(must(el.querySelector('#' + b.getAttribute('aria-labelledby'))).textContent).toBe('Envoi');
    expect([b.getAttribute('aria-valuemin'), b.getAttribute('aria-valuemax'), b.getAttribute('aria-valuenow')]).toEqual(['0', '100', '20']);
    expect(b.getAttribute('aria-valuetext')).toBe('20 %');
    expect(must(el.querySelector<HTMLElement>('#bar .ui-progress__fill')).style.width).toBe('20%');
    expect(must(el.querySelector<HTMLElement>('#bar .ui-progress__buffer')).style.width).toBe('70%');
    expect(must(el.querySelector('#' + b.getAttribute('aria-describedby'))).textContent).toBe('3 fichiers sur 5');
  });

  it('indéterminée : pas de valeur, occupée', async () => {
    const { body } = await setup();
    expect(body('ind').getAttribute('aria-valuenow')).toBeNull();
    expect(body('ind').getAttribute('aria-busy')).toBe('true');
    expect(body('ind').getAttribute('aria-valuetext')).toBe('En cours');
  });

  it('annonces par paliers et à la fin', async () => {
    const { host, el, settle } = await setup();
    const live = () => el.querySelector('#bar .ui-progress__sr[aria-live]')?.textContent?.trim();
    host.value.set(24);
    await settle();
    expect(live()).toBe('');
    host.value.set(52);
    await settle();
    expect(live()).toBe('Envoi : 52 %.');
    host.value.set(100);
    await settle();
    expect(live()).toBe('Envoi : terminé.');
  });

  it('cercle : fraction, arc proportionnel, contenu projeté', async () => {
    const { el, body } = await setup();
    expect(body('circle').getAttribute('aria-valuetext')).toBe('4 / 5');
    expect(must(el.querySelector('#circle .ui-progress__fill-line')).getAttribute('stroke-dasharray')).toBe('80 100');
    expect(el.querySelector('#circle .ui-progress__auto')?.textContent?.trim()).toBe('4 / 5');
    expect(el.querySelector('#custom .ui-progress__custom')?.textContent).toBe('Niv. 7');
  });

  it('jauge : rôle meter, seuils de couleur, aiguille', async () => {
    const { host, el, body, settle } = await setup();
    expect(body('gauge').getAttribute('role')).toBe('meter');
    expect(body('gauge').getAttribute('aria-valuetext')).toBe('45 %');
    expect(el.querySelector('#gauge')?.classList).toContain('ui-progress--tone-success');
    host.cpu.set(90);
    await settle();
    expect(el.querySelector('#gauge')?.classList).toContain('ui-progress--tone-danger');
    expect(must(el.querySelector<HTMLElement>('#gauge .ui-progress__needle')).style.transform).toBe('rotate(72deg)');
  });

  it('segments : blocs remplis', async () => {
    const { el, body } = await setup();
    expect(body('seg').getAttribute('aria-valuetext')).toBe('3 / 4');
    expect(Array.from(el.querySelectorAll<HTMLElement>('#seg .ui-progress__segment-fill')).map((s) => s.style.width)).toEqual(['100%', '100%', '100%', '0%']);
  });

  it('empilée : somme, détail lu, légende, couleur dangereuse ignorée', async () => {
    const { el, body } = await setup();
    const b = body('stack');
    expect(b.getAttribute('aria-valuenow')).toBe('75');
    expect(b.getAttribute('aria-valuetext')).toBe('75 % (Terminées 40 %, En cours 25 %, Bloquées 10 %)');
    const parts = Array.from(el.querySelectorAll<HTMLElement>('#stack .ui-progress__part'));
    expect(parts.map((p) => p.style.width)).toEqual(['40%', '25%', '10%']);
    expect(parts[1].classList).toContain('ui-progress__part--success'); // ton par défaut selon le rang
    expect(parts[2].style.backgroundColor).toBe('');
    expect(el.querySelectorAll('#stack .ui-progress__legend li').length).toBe(3);
  });
});
