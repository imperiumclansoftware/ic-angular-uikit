import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { UiStep, UiStepContent, UiStepper, UiStepperNext, UiStepperPrevious } from './stepper';

function must<T>(value: T | null | undefined): T {
  if (value === null || value === undefined) throw new Error('Élément attendu absent');
  return value;
}

@Component({
  imports: [UiStepper, UiStep, UiStepContent, UiStepperNext, UiStepperPrevious, ReactiveFormsModule],
  template: `
    <ui-stepper id="s" linear [(selectedIndex)]="index" (completedAll)="done = true">
      <ui-step label="Compte" [stepControl]="account">
        <input id="email" [formControl]="account.controls.email" [attr.aria-invalid]="account.controls.email.invalid && account.controls.email.touched" />
        <button id="next1" uiStepperNext>Suivant</button>
      </ui-step>
      <ui-step label="Options" optional description="Préférences">
        <button id="prev2" uiStepperPrevious>Retour</button>
        <button id="next2" uiStepperNext>Suivant</button>
      </ui-step>
      <ui-step label="Fin">
        <ng-template uiStepContent><p id="lazy">Récapitulatif</p></ng-template>
        <button id="next3" uiStepperNext>Terminer</button>
      </ui-step>
    </ui-stepper>
    <ui-stepper id="h" headerOnly [selectedIndex]="1">
      <ui-step label="A" /><ui-step label="B" /><ui-step label="C" />
    </ui-stepper>
  `,
})
class Host {
  index = signal(0);
  done = false;
  account = new FormGroup({ email: new FormControl('', [Validators.required, Validators.email]) });
}

describe('UiStepper', () => {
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
    const q = (sel: string) => must(el.querySelector<HTMLElement>(sel));
    const items = (id: string) => Array.from(el.querySelectorAll<HTMLElement>(`#${id} .ui-stepper__item`));
    return { fixture, host: fixture.componentInstance, el, q, items, settle };
  }

  it('en-tête ordonné : étape courante, états lus, étapes suivantes bloquées en linéaire', async () => {
    const { q, items } = await setup();
    expect(q('#s ol').getAttribute('aria-label')).toBe('Étapes');
    expect(items('s')[0].getAttribute('aria-current')).toBe('step');
    expect(items('s')[0].textContent).toContain('étape 1 sur 3, en cours');
    expect(items('s')[1].querySelector('button')?.getAttribute('aria-disabled')).toBe('true');
    expect(items('s')[1].textContent).toContain('Facultatif');
    expect(q('#s [role="region"]').getAttribute('aria-labelledby')).toBe(q('#s .ui-stepper__title').id);
  });

  it('linéaire : étape invalide → erreurs révélées, focus sur le champ ; valide → étape suivante et focus sur le titre', async () => {
    const { q, host, items, settle } = await setup();
    q('#next1').click();
    await settle();
    expect(host.index()).toBe(0);
    expect(host.account.touched).toBe(true);
    expect(items('s')[0].classList).toContain('ui-stepper__item--error');
    expect(items('s')[0].textContent).toContain('À corriger');
    expect(document.activeElement?.id).toBe('email');
    host.account.controls.email.setValue('a@b.fr');
    await settle();
    q('#next1').click();
    await settle();
    expect(host.index()).toBe(1);
    expect(items('s')[0].classList).toContain('ui-stepper__item--done');
    expect(document.activeElement?.classList).toContain('ui-stepper__title');
    expect(q('#s [aria-live]').textContent).toContain('Étape 2 sur 3 : Options.');
  });

  it('précédent, retour par l’en-tête, contenu paresseux, fin de l’assistant', async () => {
    const { q, host, el, items, settle } = await setup();
    host.account.controls.email.setValue('a@b.fr');
    await settle();
    q('#next1').click();
    await settle();
    expect((q('#prev2') as HTMLButtonElement).disabled).toBe(false);
    expect(el.querySelector('#lazy')).toBeNull();
    q('#next2').click();
    await settle();
    expect(q('#lazy').textContent).toBe('Récapitulatif');
    must(items('s')[0].querySelector('button')).click();
    await settle();
    expect(host.index()).toBe(0);
    // Étape 3 accessible : les précédentes sont valides (ou facultatives).
    expect(items('s')[2].querySelector('button')?.getAttribute('aria-disabled')).toBeNull();
    must(items('s')[2].querySelector('button')).click();
    await settle();
    q('#next3').click();
    expect(host.done).toBe(true);
  });

  it('en-tête seul : indicateur de progression sans boutons ni contenu', async () => {
    const { el, items } = await setup();
    expect(el.querySelector('#h button')).toBeNull();
    expect(el.querySelector('#h [role="region"]')).toBeNull();
    expect(items('h').map((i) => i.getAttribute('aria-current'))).toEqual([null, 'step', null]);
  });
});
