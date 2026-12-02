import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ThemeService, provideUiKit } from '../core/theme';
import { UiGeneratedTheme } from './theme-generator';
import { UiThemeBuilder } from './theme-builder';

function must<T>(value: T | null | undefined): T {
  if (value === null || value === undefined) throw new Error('Élément attendu absent');
  return value;
}

@Component({
  imports: [UiThemeBuilder],
  template: `<ui-theme-builder initialCountry="UA" (themeChange)="last = $event" />`,
})
class Host {
  last: UiGeneratedTheme | null = null;
}

describe('UiThemeBuilder', () => {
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
    return { fixture, host: fixture.componentInstance, el: fixture.nativeElement as HTMLElement, settle };
  }

  afterEach(() => document.querySelectorAll('body > div[ng-version], body > [id^="root"]').forEach((n) => n.remove()));

  it('pays initial : couleurs du drapeau, nom proposé, aperçus thémés, contrastes réussis', async () => {
    const { host, el } = await setup();
    const theme = must(host.last);
    expect(theme.name).toBe('ukraine');
    expect(theme.input.primary).toBe('#0057b8');
    expect(theme.input.secondary).toBe('#ffd700');
    const preview = must(el.querySelector<HTMLElement>('.ui-tb__preview[data-mode="light"]'));
    expect(preview.style.getPropertyValue('--ui-color-primary')).toBe(theme.light?.['--ui-color-primary']);
    expect(must(el.querySelector<HTMLElement>('.ui-tb__preview[data-mode="dark"]')).style.getPropertyValue('color-scheme')).toBe('dark');
    expect(el.textContent).toContain('Tous les contrastes respectent le niveau WCAG AA.');
  });

  it('échange principale / secondaire, puis téléchargement du CSS', async () => {
    const { host, el, settle } = await setup();
    const swap = must(Array.from(el.querySelectorAll('button')).find((b) => b.textContent?.includes('Échanger')));
    swap.click();
    await settle();
    expect(host.last?.input.primary).toBe('#ffd700');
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
      must(Array.from(el.querySelectorAll('button')).find((b) => b.textContent?.includes('Télécharger le thème'))).click();
      expect(created[0].type).toBe('text/css;charset=utf-8');
      expect(await created[0].text()).toContain("[data-ui-theme='ukraine-dark']");
    } finally {
      url.createObjectURL = originalCreate;
      url.revokeObjectURL = originalRevoke;
    }
  });
});

describe('ThemeService et thèmes générés', () => {
  it('systemThemes et bascule x ↔ x-dark', () => {
    TestBed.configureTestingModule({
      providers: [provideUiKit({ themes: ['france', 'france-dark', 'light', 'dark'], defaultTheme: 'france', storageKey: null, systemThemes: { light: 'france', dark: 'france-dark' } })],
    });
    const service = TestBed.inject(ThemeService);
    expect(service.theme()).toBe('france');
    service.toggle();
    expect(service.theme()).toBe('france-dark');
    expect(service.isDark()).toBe(true);
    service.toggle();
    expect(service.theme()).toBe('france');
    service.setTheme('system');
    expect(['france', 'france-dark']).toContain(service.theme());
    service.setTheme('light');
    service.toggle();
    expect(service.theme()).toBe('dark');
  });
});
