import {
  ChangeDetectionStrategy,
  Component,
  DOCUMENT,
  DestroyRef,
  ElementRef,
  booleanAttribute,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
  untracked,
  viewChildren,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { ThemeService } from '../core/theme';
import { UiAlert } from '../alert/alert';
import { UiAvatar } from '../avatar/avatar';
import { UiBadge } from '../badge/badge';
import { UiButton } from '../button/button';
import { UiCountrySelect } from '../country-select/country-select';
import { countryName } from '../country/countries';
import { UiFlag } from '../flag/flag';
import { UiProgress } from '../progress/progress';
import { UiSegment, UiSegmentedControl } from '../segmented-control/segmented-control';
import { UiSwitch } from '../switch/switch';
import { downloadFile } from '../table/table-export';
import { UiTextField } from '../text-field/text-field';
import { normalizeHex } from './color';
import { UiGeneratedTheme, flagThemeColors, generateUiTheme, isValidThemeName, toThemeName, uiThemeToCss, uiThemeToJson } from './theme-generator';

/**
 * Générateur de thème : choisissez un pays (les couleurs de son drapeau deviennent couleur principale et
 * secondaire, interchangeables) ou vos propres couleurs ; toutes les variantes nécessaires sont dérivées (survol,
 * fonds teintés, textes, contours, gris teintés, variante sombre) avec des contrastes WCAG AA garantis. Aperçu
 * clair et sombre avec les composants du kit, rapport de contraste, téléchargement du fichier CSS du thème (ou des
 * jetons en JSON) et essai sur toute la page.
 *
 * Le fichier téléchargé s'ajoute aux `styles` d'`angular.json` ; le thème se déclare avec
 * `provideUiKit({ themes: ['mon-theme', 'mon-theme-dark'], defaultTheme: 'mon-theme' })` (voir la page
 * « Générateur de thème » de la documentation).
 *
 * ```html
 * <ui-theme-builder [preferredCountries]="['FR', 'BE', 'CH', 'CA']" (themeChange)="theme = $event" />
 * ```
 * @category Thèmes
 */
@Component({
  selector: 'ui-theme-builder',
  imports: [NgTemplateOutlet, UiAlert, UiAvatar, UiBadge, UiButton, UiCountrySelect, UiFlag, UiProgress, UiSegmentedControl, UiSegment, UiSwitch, UiTextField],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'ui-theme-builder' },
  templateUrl: './theme-builder.html',
  styleUrl: './theme-builder.css',
})
export class UiThemeBuilder {
  /** Pays proposés en tête de la liste. */
  readonly preferredCountries = input<readonly string[]>(['FR', 'BE', 'CH', 'CA', 'LU']);
  /** Pays choisi au départ. */
  readonly initialCountry = input('FR');
  /** Propose « Essayer sur cette page » (applique le thème au document entier). */
  readonly allowTryOnPage = input(true, { transform: booleanAttribute });

  /** Thème généré à chaque modification. */
  readonly themeChange = output<UiGeneratedTheme>();
  /** Fichier exporté. */
  readonly exported = output<'css' | 'json'>();

  private readonly doc = inject(DOCUMENT);
  private readonly themeService = inject(ThemeService);
  protected readonly source = signal<unknown>('flag');
  protected readonly country = signal<string | readonly string[] | null>(null);
  /** Couleurs choisies parmi celles du drapeau. */
  protected readonly flagPrimary = signal<unknown>(null);
  protected readonly flagSecondary = signal<unknown>(null);
  protected readonly customPrimary = signal('#2563eb');
  protected readonly customSecondary = signal('#db2777');
  protected readonly useSecondary = signal(true);
  protected readonly tint = signal(40);
  protected readonly modes = signal<unknown>('both');
  protected readonly name = signal('');
  private readonly nameEdited = signal(false);
  protected readonly tryOnPage = signal(false);
  protected readonly announcement = signal('');
  protected readonly copied = signal(false);

  private readonly previews = viewChildren<ElementRef<HTMLElement>>('preview');

  protected readonly countryCode = computed(() => {
    const c = this.country();
    return typeof c === 'string' ? c : null;
  });
  protected readonly flag = computed(() => {
    const code = this.countryCode();
    return code ? flagThemeColors(code) : null;
  });
  protected readonly primary = computed(() =>
    this.source() === 'flag' ? (normalizeHex(this.flagPrimary() as string) ?? this.flag()?.primary ?? '#2563eb') : (normalizeHex(this.customPrimary()) ?? '#2563eb'),
  );
  protected readonly secondary = computed(() => {
    if (this.source() === 'flag') {
      const value = this.flagSecondary();
      return value === 'none' ? null : (normalizeHex(value as string) ?? null);
    }
    return this.useSecondary() ? normalizeHex(this.customSecondary()) : null;
  });
  protected readonly nameError = computed(() =>
    isValidThemeName(this.name()) ? null : 'Nom invalide : minuscules, chiffres et tirets (2 à 32 caractères), sans « -dark » ni nom de thème intégré.',
  );
  /** Thème généré. */
  readonly theme = computed<UiGeneratedTheme>(() =>
    generateUiTheme({
      name: isValidThemeName(this.name()) ? this.name() : 'mon-theme',
      primary: this.primary(),
      secondary: this.secondary(),
      neutralTint: this.tint() / 100,
      modes: this.modes() as 'light' | 'dark' | 'both',
    }),
  );
  protected readonly css = computed(() => uiThemeToCss(this.theme()));
  protected readonly failures = computed(() => this.theme().checks.filter((c) => !c.pass).length);
  protected readonly checksByMode = computed(() => (['light', 'dark'] as const).map((mode) => ({ mode, checks: this.theme().checks.filter((c) => c.mode === mode) })).filter((g) => g.checks.length));

  constructor() {
    // Pays initial ; nom proposé depuis le pays tant que l'utilisateur ne l'a pas modifié.
    effect(() => {
      const initial = this.initialCountry();
      untracked(() => {
        if (this.country() === null) this.selectCountry(initial);
      });
    });
    // Aperçus : jetons appliqués sur les conteneurs (CSSOM, compatible CSP).
    effect(() => {
      const theme = this.theme();
      for (const ref of this.previews()) {
        const el = ref.nativeElement;
        this.apply(el, el.dataset['mode'] === 'dark' ? theme.dark : theme.light);
      }
      untracked(() => this.themeChange.emit(theme));
    });
    // Essai sur toute la page : variante claire ou sombre selon le thème affiché.
    let applied: string[] = [];
    const root = this.doc.documentElement;
    const clear = () => {
      for (const key of applied) root.style.removeProperty(key);
      applied = [];
    };
    effect(() => {
      const on = this.tryOnPage();
      const theme = this.theme();
      const dark = this.themeService.isDark();
      untracked(() => {
        clear();
        if (!on) return;
        const tokens = (dark ? theme.dark : theme.light) ?? theme.light ?? theme.dark;
        if (!tokens) return;
        for (const [key, value] of Object.entries(tokens)) root.style.setProperty(key, value);
        applied = Object.keys(tokens);
      });
    });
    inject(DestroyRef).onDestroy(clear);
  }

  private apply(el: HTMLElement | undefined, tokens: Record<string, string> | null): void {
    if (!el || !tokens) return;
    for (const [key, value] of Object.entries(tokens)) el.style.setProperty(key, value);
  }

  protected selectCountry(code: string | readonly string[] | null): void {
    this.country.set(code);
    const flag = typeof code === 'string' ? flagThemeColors(code) : null;
    this.flagPrimary.set(flag?.primary ?? null);
    this.flagSecondary.set(flag?.secondary ?? 'none');
    if (typeof code === 'string' && !this.nameEdited()) this.name.set(toThemeName(countryName(code)));
    if (flag && typeof code === 'string') this.announcement.set(`Couleurs du drapeau ${countryName(code)} : ${flag.colors.map((c) => c.hex).join(', ')}.`);
  }

  protected onName(value: string): void {
    this.nameEdited.set(true);
    this.name.set(value.trim().toLowerCase());
  }

  /** Échange couleur principale et secondaire. */
  protected swap(): void {
    if (this.source() === 'flag') {
      const p = this.flagPrimary();
      const s = this.flagSecondary();
      if (s === 'none' || !s) return;
      this.flagPrimary.set(s);
      this.flagSecondary.set(p);
    } else {
      const p = this.customPrimary();
      this.customPrimary.set(this.customSecondary());
      this.customSecondary.set(p);
      this.useSecondary.set(true);
    }
    this.announcement.set('Couleurs principale et secondaire échangées.');
  }

  protected onColorInput(which: 'primary' | 'secondary', value: string): void {
    const hex = normalizeHex(value);
    if (!hex) return;
    (which === 'primary' ? this.customPrimary : this.customSecondary).set(hex);
  }

  protected onTint(event: Event): void {
    this.tint.set(Number((event.target as HTMLInputElement).value));
  }

  /** Télécharge le thème (`css`) ou ses jetons (`json`). */
  download(format: 'css' | 'json'): void {
    const theme = this.theme();
    const content = format === 'css' ? this.css() : uiThemeToJson(theme);
    downloadFile(this.doc, content, format === 'css' ? 'text/css;charset=utf-8' : 'application/json;charset=utf-8', `ui-theme-${theme.name}.${format}`);
    this.announcement.set(`Fichier ui-theme-${theme.name}.${format} téléchargé.`);
    this.exported.emit(format);
  }

  protected async copy(): Promise<void> {
    try {
      await this.doc.defaultView?.navigator.clipboard.writeText(this.css());
      this.copied.set(true);
      this.announcement.set('CSS du thème copié.');
      this.doc.defaultView?.setTimeout(() => this.copied.set(false), 2000);
    } catch {
      this.announcement.set('Copie impossible : sélectionnez le code ci-dessous.');
    }
  }

  protected ratio(value: number): string {
    return `${value.toFixed(2).replace('.', ',')}:1`;
  }
}
