import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { UiButton } from '../button/button';
import { UiIconButton } from '../icon-button/icon-button';
import { UiButtonGroup } from './button-group';

@Component({
  imports: [UiButtonGroup, UiButton, UiIconButton],
  template: `
    <ui-button-group id="h" ariaLabel="Alignement" size="sm">
      <button uiButton variant="outline">Gauche</button>
      <button uiButton variant="outline" size="lg">Centre</button>
      <button uiButton variant="outline">Droite</button>
    </ui-button-group>
    <ui-button-group id="v" ariaLabel="Zoom" orientation="vertical">
      <button uiIconButton label="Zoom avant" shape="circle"></button>
      <button uiIconButton label="Zoom arrière"></button>
    </ui-button-group>
    <ui-button-group id="s" ariaLabel="Actions" [attached]="false" fill>
      <button uiButton>Valider</button>
      <button uiButton variant="secondary">Annuler</button>
    </ui-button-group>
    <button id="alone" uiButton>Seul</button>
  `,
})
class Host {}

describe('UiButtonGroup', () => {
  it('groupe nommé ; boutons accolés, taille du groupe, forme carrée des boutons icônes', () => {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;
    const h = el.querySelector('#h') as HTMLElement;
    expect(h.getAttribute('role')).toBe('group');
    expect(h.getAttribute('aria-label')).toBe('Alignement');
    const buttons = Array.from(h.querySelectorAll('button'));
    expect(buttons.every((b) => b.classList.contains('ui-button--grouped'))).toBe(true);
    expect(buttons[1].classList).toContain('ui-button--sm'); // taille du groupe prioritaire
    const v = el.querySelector('#v') as HTMLElement;
    expect(v.classList).toContain('ui-button-group--vertical');
    const icons = Array.from(v.querySelectorAll('button'));
    expect(icons[0].classList).toContain('ui-icon-button--square');
    expect(icons[0].classList).toContain('ui-icon-button--grouped-vertical');
  });

  it('espacé et pleine largeur ; bouton hors groupe inchangé', () => {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;
    const s = Array.from(el.querySelectorAll('#s button'));
    expect(s[0].classList).not.toContain('ui-button--grouped');
    expect(s[0].classList).toContain('ui-button--grouped-fill');
    expect(el.querySelector('#alone')?.className).not.toContain('grouped');
  });
});
