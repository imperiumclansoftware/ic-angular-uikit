import { blend, colorDistance, contrastRatio, fitContrast, hexToOklch, normalizeHex, oklchToHex, rgba } from './color';
import { UI_FLAG_COLORS } from './flag-colors';

/** Réglages d'un thème généré. */
export interface UiThemeInput {
  /** Nom du thème (`data-ui-theme`) ; la variante sombre s'appelle `<nom>-dark`. */
  name: string;
  /** Couleur principale (boutons, liens, focus, sélection). */
  primary: string;
  /** Couleur secondaire (variantes « secondary ») ; sinon la teinte neutre. */
  secondary?: string | null;
  /** Teinte des gris vers la couleur principale, de 0 (gris neutres) à 1 (gris colorés). Défaut : 0,4. */
  neutralTint?: number;
  /** Variantes produites. Défaut : `both`. */
  modes?: 'light' | 'dark' | 'both';
}

/** Vérification de contraste d'un thème généré. */
export interface UiContrastCheck {
  mode: 'light' | 'dark';
  label: string;
  foreground: string;
  background: string;
  ratio: number;
  /** Seuil WCAG : 4,5 (texte) ou 3 (contours, éléments graphiques). */
  min: number;
  pass: boolean;
}

/** Thème généré : jetons par variante, ajustements faits et contrôles de contraste. */
export interface UiGeneratedTheme {
  name: string;
  input: Required<Omit<UiThemeInput, 'secondary'>> & { secondary: string | null };
  light: Record<string, string> | null;
  dark: Record<string, string> | null;
  /** Ajustements faits pour respecter les contrastes (« Couleur principale assombrie… »). */
  notes: string[];
  checks: UiContrastCheck[];
}

/** Noms réservés (thèmes fournis par la librairie). */
export const UI_RESERVED_THEME_NAMES: readonly string[] = ['light', 'dark', 'system', 'season-light', 'season-dark', 'imperium-dark', 'season'];

/** Nom de thème valide : minuscules, chiffres et tirets, 2 à 32 caractères, ne finissant pas par `-dark`. */
export function isValidThemeName(name: string): boolean {
  return /^[a-z][a-z0-9-]{1,31}$/.test(name) && !name.endsWith('-') && !name.endsWith('-dark') && !UI_RESERVED_THEME_NAMES.includes(name);
}

/** Propose un nom de thème à partir d'un libellé (« Côte d’Ivoire » → `cote-d-ivoire`). */
export function toThemeName(label: string): string {
  const slug = label
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 32)
    .replace(/-+$/, '');
  const name = /^[a-z]/.test(slug) ? slug : `theme-${slug}`;
  return UI_RESERVED_THEME_NAMES.includes(name) ? `${name}-perso` : name || 'mon-theme';
}

// Couleurs reprises des thèmes intégrés (déjà validées) : états, graphiques, ombres.
const STATUS_LIGHT = {
  success: ['#15803d', '#166534', '#dcfce7', '#14532d', '#ffffff'],
  warning: ['#b45309', '#92400e', '#fef3c7', '#78350f', '#ffffff'],
  danger: ['#dc2626', '#b91c1c', '#fee2e2', '#991b1b', '#ffffff'],
} as const;
const STATUS_DARK = {
  success: ['#22c55e', '#4ade80', 'rgb(34 197 94 / 0.15)', '#86efac', '#052e16'],
  warning: ['#f59e0b', '#fbbf24', 'rgb(245 158 11 / 0.15)', '#fcd34d', '#1c1206'],
  danger: ['#dc2626', '#b91c1c', 'rgb(239 68 68 / 0.16)', '#fca5a5', '#ffffff'],
} as const;
const CHART_LIGHT = ['#257de0', '#f47230', '#00b894', '#f2a600', '#ee7fac', '#008a17', '#6a4ce2', '#ec4647'];
const CHART_DARK = ['#338ced', '#e76624', '#00a888', '#d28e05', '#e24d8b', '#0aac23', '#9887ef', '#eb6263'];
const INK = '#0b0b0b';
const WHITE = '#ffffff';

/** Texte posé sur une couleur pleine : blanc si possible, sinon encre sombre. */
function onColor(fill: string): string {
  return contrastRatio(fill, WHITE) >= 4.5 ? WHITE : contrastRatio(fill, INK) >= 4.5 ? INK : contrastRatio(fill, WHITE) >= contrastRatio(fill, INK) ? WHITE : INK;
}

/** Gris teinté (clarté donnée). */
function gray(hue: number, chroma: number, l: number): string {
  return oklchToHex({ l, c: chroma, h: hue });
}

interface Family {
  solid: string;
  hover: string;
  subtle: string;
  subtleHover: string;
  text: string;
  on: string;
}

/**
 * Génère un thème complet (tous les jetons `--ui-color-*`, `--ui-chart-*`, `--ui-shadow-*`) à partir d'une ou deux
 * couleurs, en clair et / ou en sombre. Les contrastes WCAG AA sont garantis : texte ≥ 4,5:1 sur tous les fonds,
 * contours et couleurs pleines ≥ 3:1 sur la surface ; une couleur trop claire ou trop sombre est ajustée (sa teinte
 * est conservée) et l'ajustement est noté dans `notes`.
 *
 * ```ts
 * const theme = generateUiTheme({ name: 'france', primary: '#000091', secondary: '#e1000f' });
 * const css = uiThemeToCss(theme); // [data-ui-theme='france'] { … } [data-ui-theme='france-dark'] { … }
 * ```
 */
export function generateUiTheme(input: UiThemeInput): UiGeneratedTheme {
  const primary = normalizeHex(input.primary) ?? '#2563eb';
  const secondary = normalizeHex(input.secondary ?? null);
  const tint = Math.min(1, Math.max(0, input.neutralTint ?? 0.4));
  const modes = input.modes ?? 'both';
  const notes: string[] = [];
  const checks: UiContrastCheck[] = [];
  const hue = hexToOklch(primary).h;
  const grayChroma = tint * 0.035;
  const check = (mode: 'light' | 'dark', label: string, fg: string, bg: string, min: number) => {
    const ratio = contrastRatio(fg, bg);
    checks.push({ mode, label, foreground: fg, background: bg, ratio: Math.round(ratio * 100) / 100, min, pass: ratio >= min - 1e-6 });
  };
  const note = (mode: string, what: string, from: string, to: string, why: string) => {
    if (from !== to) notes.push(`${what} (${mode}) : ${from} → ${to}, ${why}.`);
  };

  // ------------------------------------------------------------------ Clair
  const light = (): Record<string, string> => {
    const surface = WHITE;
    const bg = gray(hue, grayChroma * 0.6, 0.985);
    const sunken = gray(hue, grayChroma, 0.965);
    const backgrounds = [surface, bg, sunken];
    const text = gray(hue, grayChroma * 1.4, 0.21);
    const muted = fitContrast(gray(hue, grayChroma * 1.2, 0.47), backgrounds, 4.5, 'darker');
    const subtle = fitContrast(gray(hue, grayChroma * 1.2, 0.55), backgrounds, 4.5, 'darker');
    const borderControl = fitContrast(gray(hue, grayChroma, 0.65), backgrounds, 3, 'darker');
    const family = (color: string, label: string): Family => {
      // Couleur pleine : ≥ 3:1 sur les fonds (bouton, case cochée, focus) et texte posé dessus ≥ 4,5:1.
      let solid = fitContrast(color, backgrounds, 3, 'darker');
      note('clair', label, color, solid, 'pour un contraste de 3:1 avec les fonds');
      let on = onColor(solid);
      if (contrastRatio(solid, on) < 4.5) {
        const fixed = fitContrast(solid, [WHITE], 4.5, 'darker');
        note('clair', `${label}, sous le texte blanc`, solid, fixed, 'pour un texte lisible (4,5:1)');
        solid = fixed;
        on = WHITE;
      }
      const s = hexToOklch(solid);
      const hover = oklchToHex({ ...s, l: s.l + (on === WHITE ? -0.07 : -0.05) });
      const subtleBg = oklchToHex({ l: 0.95, c: Math.min(s.c, 0.05), h: s.h });
      const subtleHover = oklchToHex({ l: 0.91, c: Math.min(s.c, 0.065), h: s.h });
      const textColor = fitContrast(oklchToHex({ l: Math.min(s.l, 0.45), c: s.c, h: s.h }), [subtleBg, subtleHover, ...backgrounds], 4.5, 'darker');
      return { solid, hover: contrastRatio(hover, on) >= 4.5 ? hover : solid, subtle: subtleBg, subtleHover, text: textColor, on };
    };
    const p = family(primary, 'Couleur principale');
    const neutralSolid = gray(hue, grayChroma * 1.4, 0.45);
    const n: Family = {
      solid: neutralSolid,
      hover: gray(hue, grayChroma * 1.4, 0.37),
      subtle: gray(hue, grayChroma, 0.925),
      subtleHover: rgba(text, 0.09),
      text: fitContrast(gray(hue, grayChroma * 1.4, 0.3), [gray(hue, grayChroma, 0.925)], 4.5, 'darker'),
      on: onColor(neutralSolid),
    };
    const sec = secondary ? family(secondary, 'Couleur secondaire') : n;
    const focus = contrastRatio(p.solid, bg) >= 3 ? p.solid : p.text;

    check('light', 'Texte sur fond', text, bg, 4.5);
    check('light', 'Texte atténué sur fond creusé', muted, sunken, 4.5);
    check('light', 'Texte discret sur fond creusé', subtle, sunken, 4.5);
    check('light', 'Contour des champs sur la surface', borderControl, surface, 3);
    check('light', 'Contour des champs sur le fond creusé', borderControl, sunken, 3);
    check('light', 'Texte sur bouton principal', p.on, p.solid, 4.5);
    check('light', 'Bouton principal sur la surface', p.solid, surface, 3);
    check('light', 'Lien / texte principal sur la surface', p.text, surface, 4.5);
    check('light', 'Texte principal sur fond teinté', p.text, p.subtle, 4.5);
    check('light', 'Anneau de focus sur le fond', focus, bg, 3);
    if (secondary) {
      check('light', 'Texte sur bouton secondaire plein', sec.on, sec.solid, 4.5);
      check('light', 'Texte secondaire sur fond teinté', sec.text, sec.subtle, 4.5);
    }

    return {
      'color-scheme': 'light',
      ...surfaces(bg, surface, surface, sunken, rgba(text, 0.5)),
      ...texts(text, muted, subtle, gray(hue, grayChroma, 0.74)),
      '--ui-color-border': gray(hue, grayChroma, 0.925),
      '--ui-color-border-strong': gray(hue, grayChroma, 0.86),
      '--ui-color-border-control': borderControl,
      '--ui-color-focus-ring': focus,
      ...familyTokens('primary', p),
      ...familyTokens('neutral', n, false),
      ...familyTokens('secondary', sec),
      ...statusTokens(STATUS_LIGHT),
      '--ui-color-hover': rgba(text, 0.05),
      '--ui-color-active': rgba(text, 0.09),
      ...chartTokens(CHART_LIGHT, true),
      '--ui-shadow-sm': `0 1px 2px ${rgba(text, 0.06)}`,
      '--ui-shadow-md': `0 4px 12px ${rgba(text, 0.08)}, 0 1px 3px ${rgba(text, 0.06)}`,
      '--ui-shadow-lg': `0 20px 40px ${rgba(text, 0.16)}, 0 4px 12px ${rgba(text, 0.08)}`,
    };
  };

  // ------------------------------------------------------------------ Sombre
  const dark = (): Record<string, string> => {
    const bg = gray(hue, grayChroma * 1.2, 0.17);
    const surface = gray(hue, grayChroma * 1.2, 0.21);
    const raised = gray(hue, grayChroma * 1.2, 0.25);
    const sunken = gray(hue, grayChroma * 1.2, 0.15);
    const backgrounds = [bg, surface, raised, sunken];
    const text = gray(hue, grayChroma * 0.5, 0.93);
    const muted = fitContrast(gray(hue, grayChroma * 0.8, 0.77), backgrounds, 4.5, 'lighter');
    const subtle = fitContrast(gray(hue, grayChroma * 0.8, 0.7), backgrounds, 4.5, 'lighter');
    const borderControl = fitContrast(gray(hue, grayChroma, 0.5), backgrounds, 3, 'lighter');
    const family = (color: string, label: string): Family => {
      // Couleur pleine : ≥ 3:1 sur les fonds sombres, texte posé dessus ≥ 4,5:1.
      let solid = fitContrast(color, backgrounds, 3, 'lighter');
      note('sombre', label, color, solid, 'pour un contraste de 3:1 avec les fonds sombres');
      let on = onColor(solid);
      if (contrastRatio(solid, on) < 4.5) {
        const fixed = on === WHITE ? fitContrast(solid, [WHITE], 4.5, 'darker') : fitContrast(solid, [INK], 4.5, 'lighter');
        note('sombre', `${label}, sous le texte`, solid, fixed, 'pour un texte lisible (4,5:1)');
        solid = fixed;
        on = onColor(solid);
      }
      const s = hexToOklch(solid);
      const hover = oklchToHex({ ...s, l: s.l + (on === WHITE ? -0.05 : 0.05) });
      const subtleBg = rgba(solid, 0.16);
      const subtleHover = rgba(solid, 0.26);
      // Texte de la famille : clair, lisible sur le fond teinté posé sur chaque fond sombre.
      const tinted = [blend(solid, 0.26, raised), blend(solid, 0.16, surface), ...backgrounds];
      const textColor = fitContrast(oklchToHex({ l: Math.max(s.l, 0.8), c: Math.min(s.c, 0.12), h: s.h }), tinted, 4.5, 'lighter');
      return { solid, hover: contrastRatio(hover, on) >= 4.5 ? hover : solid, subtle: subtleBg, subtleHover, text: textColor, on };
    };
    const p = family(primary, 'Couleur principale');
    const neutralSolid = gray(hue, grayChroma * 1.4, 0.45);
    const n: Family = {
      solid: neutralSolid,
      hover: gray(hue, grayChroma * 1.4, 0.39),
      subtle: rgba(gray(hue, grayChroma, 0.72), 0.16),
      subtleHover: rgba(WHITE, 0.1),
      text: fitContrast(gray(hue, grayChroma, 0.86), backgrounds, 4.5, 'lighter'),
      on: onColor(neutralSolid),
    };
    const sec = secondary ? family(secondary, 'Couleur secondaire') : n;
    const focus = fitContrast(oklchToHex({ ...hexToOklch(p.solid), l: Math.max(hexToOklch(p.solid).l, 0.72) }), backgrounds, 3, 'lighter');

    check('dark', 'Texte sur fond', text, bg, 4.5);
    check('dark', 'Texte atténué sur surface surélevée', muted, raised, 4.5);
    check('dark', 'Texte discret sur surface surélevée', subtle, raised, 4.5);
    check('dark', 'Contour des champs sur la surface surélevée', borderControl, raised, 3);
    check('dark', 'Texte sur bouton principal', p.on, p.solid, 4.5);
    check('dark', 'Bouton principal sur la surface', p.solid, surface, 3);
    check('dark', 'Lien / texte principal sur la surface', p.text, surface, 4.5);
    check('dark', 'Texte principal sur fond teinté', p.text, blend(p.solid, 0.26, raised), 4.5);
    check('dark', 'Anneau de focus sur le fond', focus, bg, 3);
    if (secondary) {
      check('dark', 'Texte sur bouton secondaire plein', sec.on, sec.solid, 4.5);
      check('dark', 'Texte secondaire sur fond teinté', sec.text, blend(sec.solid, 0.26, raised), 4.5);
    }

    return {
      'color-scheme': 'dark',
      ...surfaces(bg, surface, raised, sunken, 'rgb(0 0 0 / 0.6)'),
      ...texts(text, muted, subtle, gray(hue, grayChroma, 0.5)),
      '--ui-color-border': gray(hue, grayChroma * 1.2, 0.31),
      '--ui-color-border-strong': gray(hue, grayChroma * 1.2, 0.38),
      '--ui-color-border-control': borderControl,
      '--ui-color-focus-ring': focus,
      ...familyTokens('primary', p),
      ...familyTokens('neutral', n, false),
      ...familyTokens('secondary', sec),
      ...statusTokens(STATUS_DARK),
      '--ui-color-hover': 'rgb(255 255 255 / 0.06)',
      '--ui-color-active': 'rgb(255 255 255 / 0.1)',
      ...chartTokens(CHART_DARK, false),
      '--ui-shadow-sm': '0 1px 2px rgb(0 0 0 / 0.4)',
      '--ui-shadow-md': '0 4px 12px rgb(0 0 0 / 0.45), 0 1px 3px rgb(0 0 0 / 0.3)',
      '--ui-shadow-lg': '0 20px 40px rgb(0 0 0 / 0.6), 0 4px 12px rgb(0 0 0 / 0.4)',
    };
  };

  return {
    name: input.name,
    input: { name: input.name, primary, secondary, neutralTint: tint, modes },
    light: modes === 'dark' ? null : light(),
    dark: modes === 'light' ? null : dark(),
    notes,
    checks,
  };
}

function surfaces(bg: string, surface: string, raised: string, sunken: string, overlay: string): Record<string, string> {
  return {
    '--ui-color-bg': bg,
    '--ui-color-surface': surface,
    '--ui-color-surface-raised': raised,
    '--ui-color-surface-sunken': sunken,
    '--ui-color-overlay': overlay,
  };
}

function texts(text: string, muted: string, subtle: string, disabled: string): Record<string, string> {
  return { '--ui-color-text': text, '--ui-color-text-muted': muted, '--ui-color-text-subtle': subtle, '--ui-color-text-disabled': disabled };
}

function familyTokens(name: string, f: Family, withSubtleHover = true): Record<string, string> {
  const tokens: Record<string, string> = {
    [`--ui-color-${name}`]: f.solid,
    [`--ui-color-${name}-hover`]: f.hover,
    [`--ui-color-${name}-subtle`]: f.subtle,
    [`--ui-color-${name}-text`]: f.text,
    [`--ui-color-on-${name}`]: f.on,
  };
  if (withSubtleHover) tokens[`--ui-color-${name}-subtle-hover`] = f.subtleHover;
  return tokens;
}

function statusTokens(set: Record<'success' | 'warning' | 'danger', readonly string[]>): Record<string, string> {
  const tokens: Record<string, string> = {};
  for (const [name, [solid, hover, subtle, text, on]] of Object.entries(set)) {
    tokens[`--ui-color-${name}`] = solid;
    tokens[`--ui-color-${name}-hover`] = hover;
    tokens[`--ui-color-${name}-subtle`] = subtle;
    tokens[`--ui-color-${name}-text`] = text;
    tokens[`--ui-color-on-${name}`] = on;
  }
  return tokens;
}

function chartTokens(colors: readonly string[], light: boolean): Record<string, string> {
  const tokens: Record<string, string> = {};
  colors.forEach((c, i) => (tokens[`--ui-chart-${i + 1}`] = c));
  colors.forEach((_, i) => (tokens[`--ui-chart-on-${i + 1}`] = light && i === 3 ? INK : WHITE));
  return tokens;
}

/** Feuille de style d'un thème généré (`[data-ui-theme='nom']` et `[data-ui-theme='nom-dark']`). */
export function uiThemeToCss(theme: UiGeneratedTheme, generatedAt = new Date()): string {
  const { input } = theme;
  const header = [
    '/*',
    ` * Thème « ${theme.name} » — généré par le générateur de thème d'IC Angular UiKit le ${generatedAt.toISOString().slice(0, 10)}.`,
    ` * Couleur principale ${input.primary}${input.secondary ? `, secondaire ${input.secondary}` : ''}, teinte des gris ${Math.round(input.neutralTint * 100)} %.`,
    ' * Contrastes WCAG AA vérifiés à la génération (texte ≥ 4,5:1, contours et couleurs pleines ≥ 3:1).',
    ` * Utilisation : ajoutez ce fichier aux « styles » d'angular.json après ic-angular-uikit.css, puis`,
    ` * provideUiKit({ themes: [${[theme.light ? `'${theme.name}'` : '', theme.dark ? `'${theme.name}-dark'` : ''].filter(Boolean).join(', ')}], defaultTheme: '${theme.light ? theme.name : `${theme.name}-dark`}' }).`,
    ' */',
  ].join('\n');
  const block = (selector: string, tokens: Record<string, string>) =>
    `${selector} {\n${Object.entries(tokens)
      .map(([k, v]) => `  ${k}: ${v};`)
      .join('\n')}\n}`;
  const parts = [header];
  if (theme.light) parts.push(block(`[data-ui-theme='${theme.name}']`, theme.light));
  if (theme.dark) parts.push(block(`[data-ui-theme='${theme.name}-dark']`, theme.dark));
  return parts.join('\n\n') + '\n';
}

/** Jetons d'un thème généré en JSON (outils de design, documentation). */
export function uiThemeToJson(theme: UiGeneratedTheme): string {
  return JSON.stringify({ name: theme.name, input: theme.input, light: theme.light, dark: theme.dark, checks: theme.checks }, null, 2) + '\n';
}

/** Couleurs proposées pour un drapeau : chromatiques d'abord (pondérées par surface et saturation). */
export interface UiFlagThemeColors {
  /** Toutes les couleurs du drapeau, de la plus étendue à la moins étendue. */
  colors: { hex: string; share: number }[];
  /** Couleur principale proposée. */
  primary: string;
  /** Couleur secondaire proposée (`null` si le drapeau n'a qu'une couleur vive). */
  secondary: string | null;
}

/**
 * Couleurs d'un drapeau et suggestion principale / secondaire : la couleur vive la plus présente devient la
 * principale, une couleur vive bien distincte la secondaire (blanc, noir et gris sont écartés).
 */
export function flagThemeColors(code: string): UiFlagThemeColors | null {
  const data = UI_FLAG_COLORS[code.trim().toUpperCase()];
  if (!data?.length) return null;
  const colors = data.map(([hex, share]) => ({ hex, share }));
  // Score : surface × saturation, en privilégiant les couleurs déjà lisibles sur fond clair (moins d'ajustement).
  const score = (c: { share: number; hex: string; lch: { c: number } }) => c.share * (0.4 + c.lch.c * 3) * (contrastRatio(c.hex, WHITE) >= 3 ? 1 : 0.55);
  const vivid = colors
    .map((c) => ({ ...c, lch: hexToOklch(c.hex) }))
    .filter((c) => c.lch.c >= 0.06 && c.lch.l > 0.18 && c.lch.l < 0.97)
    .sort((a, b) => score(b) - score(a));
  const primary = vivid[0]?.hex ?? colors.find((c) => hexToOklch(c.hex).l < 0.6)?.hex ?? colors[0].hex;
  const secondary = vivid.find((c) => c.hex !== primary && colorDistance(c.hex, primary) > 18)?.hex ?? null;
  return { colors, primary, secondary };
}
