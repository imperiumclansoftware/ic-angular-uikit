import { contrastRatio, fitContrast, hexToOklch, normalizeHex, oklchToHex } from './color';
import { UI_FLAG_COLORS } from './flag-colors';
import { flagThemeColors, generateUiTheme, isValidThemeName, toThemeName, uiThemeToCss } from './theme-generator';

describe('Couleurs', () => {
  it('conversions OKLCH aller-retour, normalisation, contraste WCAG', () => {
    for (const hex of ['#2563eb', '#e1000f', '#000091', '#ffd500', '#0b7226']) expect(oklchToHex(hexToOklch(hex))).toBe(hex);
    expect(normalizeHex('#ABC')).toBe('#aabbcc');
    expect(normalizeHex('bleu')).toBeNull();
    expect(Math.round(contrastRatio('#000000', '#ffffff'))).toBe(21);
    const fixed = fitContrast('#ffd500', ['#ffffff'], 3, 'darker');
    expect(contrastRatio(fixed, '#ffffff')).toBeGreaterThanOrEqual(3);
    expect(Math.abs(hexToOklch(fixed).h - hexToOklch('#ffd500').h)).toBeLessThan(4); // teinte conservée
  });
});

describe('Générateur de thème', () => {
  it('contrastes AA garantis pour les 250 drapeaux (clair et sombre)', () => {
    const failures: string[] = [];
    for (const code of Object.keys(UI_FLAG_COLORS)) {
      const flag = flagThemeColors(code);
      if (!flag) continue;
      const theme = generateUiTheme({ name: 'test', primary: flag.primary, secondary: flag.secondary });
      for (const c of theme.checks) if (!c.pass) failures.push(`${code} ${c.mode} ${c.label} ${c.ratio}`);
    }
    expect(failures).toEqual([]);
  });

  it('contrastes garantis pour des couleurs extrêmes, ajustements notés', () => {
    for (const [p, s] of [
      ['#ffff00', '#00ffff'],
      ['#000000', '#ffffff'],
      ['#7f7f7f', '#808080'],
      ['#ff00ff', null],
    ] as const) {
      const theme = generateUiTheme({ name: 'x', primary: p, secondary: s, neutralTint: 1 });
      expect(theme.checks.filter((c) => !c.pass)).toEqual([]);
    }
    const yellow = generateUiTheme({ name: 'x', primary: '#ffd500' });
    expect(yellow.notes.some((n) => n.startsWith('Couleur principale (clair) : #ffd500 →'))).toBe(true);
  });

  it('tous les jetons sont définis dans chaque variante ; secondaire neutre sans couleur secondaire', () => {
    const theme = generateUiTheme({ name: 'france', primary: '#000091', secondary: '#e1000f' });
    const light = theme.light ?? {};
    const dark = theme.dark ?? {};
    for (const key of ['--ui-color-bg', '--ui-color-primary', '--ui-color-on-primary', '--ui-color-secondary-subtle-hover', '--ui-color-danger-text', '--ui-chart-8', '--ui-shadow-lg']) {
      expect(light[key]).toBeTruthy();
      expect(dark[key]).toBeTruthy();
    }
    expect(Object.keys(light)).toEqual(Object.keys(dark));
    const single = generateUiTheme({ name: 'mono', primary: '#bc002d' });
    expect(single.light?.['--ui-color-secondary']).toBe(single.light?.['--ui-color-neutral']);
    expect(generateUiTheme({ name: 'c', primary: '#2563eb', modes: 'light' }).dark).toBeNull();
  });

  it('CSS : en-tête, sélecteurs clair et sombre', () => {
    const css = uiThemeToCss(generateUiTheme({ name: 'france', primary: '#000091', secondary: '#e1000f' }), new Date(2026, 11, 2));
    expect(css).toContain("[data-ui-theme='france'] {\n  color-scheme: light;");
    expect(css).toContain("[data-ui-theme='france-dark'] {\n  color-scheme: dark;");
    expect(css).toContain("provideUiKit({ themes: ['france', 'france-dark'], defaultTheme: 'france' })");
    expect(css).not.toMatch(/[<>]/);
  });

  it('suggestion de couleurs d’un drapeau, noms de thème', () => {
    expect(flagThemeColors('UA')).toMatchObject({ primary: '#0057b8', secondary: '#ffd700' });
    expect(flagThemeColors('JP')?.secondary).toBeNull();
    expect(flagThemeColors('ZZ')).toBeNull();
    expect(toThemeName('Côte d’Ivoire')).toBe('cote-d-ivoire');
    expect(toThemeName('dark')).toBe('dark-perso');
    expect(isValidThemeName('france')).toBe(true);
    expect(isValidThemeName('france-dark')).toBe(false);
    expect(isValidThemeName('Light')).toBe(false);
    expect(isValidThemeName('light')).toBe(false);
  });
});
