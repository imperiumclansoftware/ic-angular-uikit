import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { UiFlag } from './flag';
import { flagEmoji, flagIconsCss, flagImages, normalizeFlagCode, provideUiFlags } from './flag-sets';

@Component({
  imports: [UiFlag],
  template: `
    <ui-flag id="fr" code="FR" />
    <ui-flag id="sq" code="ca" shape="round" size="2rem" />
    <ui-flag id="deco" code="de" decorative />
    <ui-flag id="bad" code="<x>" />
  `,
})
class Host {}

describe('UiFlag', () => {
  it('normalise les codes et produit les emoji', () => {
    expect(normalizeFlagCode(' FR ')).toBe('fr');
    expect(normalizeFlagCode('gb-eng')).toBe('gb-eng');
    expect(normalizeFlagCode('eu')).toBe('eu');
    expect(normalizeFlagCode('fr" onerror="x')).toBeNull();
    expect(flagEmoji('fr')).toBe('🇫🇷');
    expect(flagEmoji('gb-eng')).toBeNull();
  });

  it('emoji par défaut : image nommée par le pays, décoratif masqué', () => {
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;
    const fr = el.querySelector('#fr') as HTMLElement;
    expect(fr.getAttribute('role')).toBe('img');
    expect(fr.getAttribute('aria-label')).toBe('France');
    expect(fr.textContent?.trim()).toBe('🇫🇷');
    expect((el.querySelector('#sq') as HTMLElement).style.fontSize).toBe('2rem');
    expect(el.querySelector('#deco')?.getAttribute('aria-hidden')).toBe('true');
    expect(el.querySelector('#deco')?.getAttribute('role')).toBeNull();
    expect(el.querySelector('#bad')?.getAttribute('aria-label')).toBe('Drapeau inconnu');
  });

  it('flag-icons : classes fi / fis', () => {
    TestBed.configureTestingModule({ providers: [provideUiFlags(flagIconsCss())] });
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelector('#fr .ui-flag__img')?.className).toBe('ui-flag__img fi fi-fr');
    expect(el.querySelector('#sq .ui-flag__img')?.className).toBe('ui-flag__img fi fi-ca fis');
  });

  it('images : adresse construite depuis le code', () => {
    TestBed.configureTestingModule({ providers: [provideUiFlags(flagImages((code, square) => `/assets/flags/${square ? '1x1' : '4x3'}/${code}.svg`, true))] });
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    const el: HTMLElement = fixture.nativeElement;
    expect(el.querySelector('#fr img')?.getAttribute('src')).toBe('/assets/flags/4x3/fr.svg');
    expect(el.querySelector('#sq img')?.getAttribute('src')).toBe('/assets/flags/1x1/ca.svg');
    expect(el.querySelector('#fr img')?.getAttribute('alt')).toBe('');
  });
});
