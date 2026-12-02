import { UI_COUNTRY_CODES_BY_CONTINENT } from './countries-data';

/** Continent (découpage de flag-icons ; les terres australes sont rangées en Antarctique). */
export type UiContinent = keyof typeof UI_COUNTRY_CODES_BY_CONTINENT;

/** Pays ou territoire. */
export interface UiCountry {
  /** Code ISO 3166-1 alpha-2, en majuscules (`FR`). */
  code: string;
  /** Nom dans la langue demandée (`France`). */
  name: string;
  continent: UiContinent;
}

const CONTINENT_NAMES: Record<string, Record<UiContinent, string>> = {
  fr: {
    africa: 'Afrique',
    antarctica: 'Antarctique',
    asia: 'Asie',
    europe: 'Europe',
    'north-america': 'Amérique du Nord',
    oceania: 'Océanie',
    'south-america': 'Amérique du Sud',
  },
  en: {
    africa: 'Africa',
    antarctica: 'Antarctica',
    asia: 'Asia',
    europe: 'Europe',
    'north-america': 'North America',
    oceania: 'Oceania',
    'south-america': 'South America',
  },
};

/** Ordre d'affichage des continents. */
export const UI_CONTINENTS: readonly UiContinent[] = ['europe', 'africa', 'north-america', 'south-america', 'asia', 'oceania', 'antarctica'];

const continentOf = new Map<string, UiContinent>(
  (Object.entries(UI_COUNTRY_CODES_BY_CONTINENT) as [UiContinent, string][]).flatMap(([continent, codes]) => codes.split(' ').map((code) => [code, continent] as const)),
);

/** Tous les codes connus (250). */
export const UI_COUNTRY_CODES: readonly string[] = [...continentOf.keys()].sort();

const listCache = new Map<string, readonly UiCountry[]>();
const namesCache = new Map<string, Intl.DisplayNames | null>();

function displayNames(locale: string): Intl.DisplayNames | null {
  if (!namesCache.has(locale)) {
    try {
      namesCache.set(locale, new Intl.DisplayNames([locale, 'fr'], { type: 'region', fallback: 'code' }));
    } catch {
      namesCache.set(locale, null);
    }
  }
  return namesCache.get(locale) ?? null;
}

/** Normalise un code (`fr`, ` Fr ` → `FR`) ; `null` s'il n'est pas un code connu. */
export function normalizeCountryCode(code: string | null | undefined): string | null {
  const upper = (code ?? '').trim().toUpperCase();
  return continentOf.has(upper) ? upper : null;
}

/** Nom d'un pays dans la langue demandée (défaut : français) ; le code s'il est inconnu. */
export function countryName(code: string, locale = 'fr'): string {
  const upper = code.trim().toUpperCase();
  try {
    return displayNames(locale)?.of(upper) ?? upper;
  } catch {
    return upper;
  }
}

/** Nom d'un continent (français ou anglais). */
export function continentName(continent: UiContinent, locale = 'fr'): string {
  return (CONTINENT_NAMES[locale.slice(0, 2)] ?? CONTINENT_NAMES['fr'])[continent];
}

/** Continent d'un pays. */
export function countryContinent(code: string): UiContinent | null {
  return continentOf.get(code.trim().toUpperCase()) ?? null;
}

/**
 * Liste des pays et territoires (250 codes ISO 3166-1 alpha-2 + Kosovo `XK`), triée par nom dans la langue demandée.
 * Chaque pays : `{ code: 'FR', name: 'France', continent: 'europe' }`. Les noms viennent de `Intl.DisplayNames` (fourni
 * par le navigateur) : aucune liste de noms n'est embarquée, toutes les langues sont disponibles (`'fr'`, `'en'`,
 * `'de'`…). Le résultat est mis en cache par langue : appelez-la librement dans un `computed`.
 *
 * C'est la liste qu'utilise `ui-country-select` ; servez-vous-en pour vos propres affichages (tableau, `ui-select`
 * restreint, filtres, statistiques par continent…) :
 *
 * ```ts
 * import { uiCountries, searchCountries, countryName, normalizeCountryCode, continentName, UI_CONTINENTS } from 'ic-angular-uikit';
 *
 * const all = uiCountries();                                   // 250 pays, noms en français, triés
 * const europe = all.filter((c) => c.continent === 'europe');  // par continent
 * const found = searchCountries(all, 'cote');                  // [{ code: 'CI', name: 'Côte d’Ivoire', … }]
 * countryName('DE');            // 'Allemagne'
 * countryName('DE', 'en');      // 'Germany'
 * normalizeCountryCode(' be '); // 'BE' (null si le code est inconnu)
 * continentName('north-america'); // 'Amérique du Nord'
 * ```
 *
 * Constantes : `UI_COUNTRY_CODES` (tous les codes, triés), `UI_CONTINENTS` (ordre d'affichage des continents),
 * `UI_COUNTRY_CODES_BY_CONTINENT`. Côté serveur, validez les codes reçus avec la même liste (`normalizeCountryCode`
 * renvoie `null` pour un code inconnu) : le composant n'est qu'un confort de saisie.
 *
 * @pageTitle Pays (données)
 * @category Formulaires
 */
export function uiCountries(locale = 'fr'): readonly UiCountry[] {
  let list = listCache.get(locale);
  if (!list) {
    const collator = new Intl.Collator(locale, { sensitivity: 'base' });
    list = UI_COUNTRY_CODES.map((code) => ({ code, name: countryName(code, locale), continent: continentOf.get(code) as UiContinent })).sort((a, b) =>
      collator.compare(a.name, b.name),
    );
    listCache.set(locale, list);
  }
  return list;
}

/** Texte de recherche : minuscules, sans accents ni ponctuation (« Côte d’Ivoire » → « cote d ivoire »). */
export function normalizeSearch(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

/**
 * Filtre des pays : code exact (« de »), début du nom ou d'un de ses mots (« ivoire »), sans tenir compte des accents.
 * Les correspondances au début du nom passent en premier.
 */
export function searchCountries(countries: readonly UiCountry[], query: string): UiCountry[] {
  const q = normalizeSearch(query);
  if (!q) return [...countries];
  const scored: { country: UiCountry; score: number }[] = [];
  for (const country of countries) {
    const name = normalizeSearch(country.name);
    let score = -1;
    if (country.code.toLowerCase() === q) score = 0;
    else if (name.startsWith(q)) score = 1;
    else if (name.split(' ').some((word) => word.startsWith(q))) score = 2;
    else if (name.includes(q)) score = 3;
    if (score >= 0) scored.push({ country, score });
  }
  return scored.sort((a, b) => a.score - b.score).map((s) => s.country);
}
