import { InjectionToken, Provider } from '@angular/core';

/**
 * Source des drapeaux :
 * - `css` : classes d'une feuille de style (flag-icons : `fi fi-fr`) ;
 * - `image` : une image par code (fichiers SVG de vos assets, CDN…) ;
 * - `emoji` : emoji drapeau (sans dépendance ; Windows affiche les lettres du code à la place).
 */
export type UiFlagSet =
  | { kind: 'css'; classes: (code: string, square: boolean) => string }
  | { kind: 'image'; url: (code: string, square: boolean) => string; squareAvailable?: boolean }
  | { kind: 'emoji' };

/** Source de drapeaux utilisée par `ui-flag` (défaut : emoji). */
export const UI_FLAG_SET = new InjectionToken<UiFlagSet>('UI_FLAG_SET', { providedIn: 'root', factory: () => emojiFlags() });

/** Déclare la source des drapeaux (application ou composant). */
export function provideUiFlags(set: UiFlagSet): Provider {
  return { provide: UI_FLAG_SET, useValue: set };
}

/**
 * Drapeaux de [flag-icons](https://github.com/lipis/flag-icons) (MIT, SVG 4:3 et 1:1, pays ISO, UE, ONU,
 * Angleterre `gb-eng`, Écosse `gb-sct`…). Installez `flag-icons` et ajoutez sa feuille de style :
 *
 * ```json
 * "styles": ["node_modules/flag-icons/css/flag-icons.min.css", "src/styles.css"]
 * ```
 * Les SVG sont servis par votre application (pas de domaine tiers à autoriser dans la CSP : `img-src 'self'`).
 */
export function flagIconsCss(): UiFlagSet {
  return { kind: 'css', classes: (code, square) => `fi fi-${code}${square ? ' fis' : ''}` };
}

/**
 * Drapeaux en images : `url(code, square)` renvoie l'adresse du fichier (code en minuscules : `fr`, `gb-eng`).
 *
 * ```ts
 * provideUiFlags(flagImages((code) => `/assets/flags/${code}.svg`))
 * ```
 * @param squareAvailable Des versions carrées existent (sinon l'image 4:3 est recadrée).
 */
export function flagImages(url: (code: string, square: boolean) => string, squareAvailable = false): UiFlagSet {
  return { kind: 'image', url, squareAvailable };
}

/** Drapeaux emoji (aucune dépendance). */
export function emojiFlags(): UiFlagSet {
  return { kind: 'emoji' };
}

/** Code de drapeau accepté : deux lettres, ou subdivision (`gb-eng`), ou groupes de flag-icons (`eu`, `un`, `arab`…). */
export function normalizeFlagCode(code: string | null | undefined): string | null {
  const lower = (code ?? '').trim().toLowerCase();
  return /^[a-z]{2}(-[a-z]{2,4})?$|^(eu|un|arab|asean|cefta|eac)$/.test(lower) ? lower : null;
}

/** Emoji drapeau d'un code à deux lettres (indicateurs régionaux) ; `null` sinon. */
export function flagEmoji(code: string): string | null {
  if (!/^[a-z]{2}$/i.test(code)) return null;
  return String.fromCodePoint(...[...code.toUpperCase()].map((c) => 0x1f1e6 + c.charCodeAt(0) - 65));
}
