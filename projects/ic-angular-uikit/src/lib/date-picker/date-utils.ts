/**
 * Outils de dates en heure locale (semaine du lundi au dimanche, numéros de semaine ISO, français).
 * Les valeurs échangées avec les formulaires suivent les champs natifs : `AAAA-MM-JJ` (date) et
 * `AAAA-MM-JJTHH:mm` (date et heure, heure locale sans fuseau).
 */

/** Date acceptée par les composants : objet `Date`, chaîne ISO (`2026-12-24`, `2026-12-24T14:30`, avec ou sans fuseau) ou horodatage. */
export type UiDateInput = Date | string | number;

const pad = (n: number, size = 2) => String(n).padStart(size, '0');

/** Convertit en `Date` (heure locale pour `AAAA-MM-JJ` et `AAAA-MM-JJTHH:mm`) ; `null` si invalide. */
export function toDate(value: UiDateInput | null | undefined): Date | null {
  if (value === null || value === undefined || value === '') return null;
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : new Date(value.getTime());
  if (typeof value === 'number') return Number.isFinite(value) ? new Date(value) : null;
  const local = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2}))?)?$/.exec(value.trim());
  if (local) {
    const [, y, m, d, h = '0', min = '0', s = '0'] = local;
    const date = new Date(Number(y), Number(m) - 1, Number(d), Number(h), Number(min), Number(s));
    // 2026-02-31 n'existe pas : refusé plutôt que glissé au 3 mars.
    return date.getFullYear() === Number(y) && date.getMonth() === Number(m) - 1 && date.getDate() === Number(d) ? date : null;
  }
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** `AAAA-MM-JJ` (date locale). */
export function toIsoDate(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** `AAAA-MM-JJTHH:mm` (date et heure locales). */
export function toIsoDateTime(date: Date): string {
  return `${toIsoDate(date)}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

/** Ajoute des jours de calendrier (sûr aux changements d'heure). */
export function addDays(date: Date, days: number): Date {
  const result = new Date(date.getTime());
  result.setDate(result.getDate() + days);
  return result;
}

/** Ajoute des mois ; le jour est ramené au dernier jour du mois si besoin (31 janvier + 1 mois → 28 ou 29 février). */
export function addMonths(date: Date, months: number): Date {
  const result = new Date(date.getFullYear(), date.getMonth() + months, 1, date.getHours(), date.getMinutes());
  result.setDate(Math.min(date.getDate(), daysInMonth(result)));
  return result;
}

export function addMinutes(date: Date, minutes: number): Date {
  return new Date(date.getTime() + minutes * 60_000);
}

export function daysInMonth(date: Date): number {
  return new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
}

export function startOfMonth(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

/** Lundi de la semaine (ou `weekStart` : 0 = dimanche, 1 = lundi). */
export function startOfWeek(date: Date, weekStart = 1): Date {
  const day = startOfDay(date);
  return addDays(day, -((day.getDay() - weekStart + 7) % 7));
}

export function isSameDay(a: Date | null | undefined, b: Date | null | undefined): boolean {
  return !!a && !!b && a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

export function isSameMonth(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth();
}

/** Différence en jours de calendrier (`b - a`). */
export function diffDays(a: Date, b: Date): number {
  return Math.round((startOfDay(b).getTime() - startOfDay(a).getTime()) / 86_400_000);
}

/** Minutes depuis minuit. */
export function minutesOfDay(date: Date): number {
  return date.getHours() * 60 + date.getMinutes();
}

/** Numéro de semaine ISO 8601. */
export function isoWeek(date: Date): number {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const day = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  return Math.ceil(((d.getTime() - yearStart.getTime()) / 86_400_000 + 1) / 7);
}

/** Semaines (6 × 7 jours) affichées pour un mois, du lundi au dimanche. */
export function monthMatrix(month: Date, weekStart = 1): Date[][] {
  const first = startOfWeek(startOfMonth(month), weekStart);
  return Array.from({ length: 6 }, (_, w) => Array.from({ length: 7 }, (_, d) => addDays(first, w * 7 + d)));
}

/** Noms des jours (« lundi »…), à partir de `weekStart`. */
export function weekdayNames(format: 'long' | 'short' | 'narrow' = 'long', weekStart = 1, locale = 'fr-FR'): string[] {
  const monday = new Date(2024, 0, 1); // un lundi
  const formatter = new Intl.DateTimeFormat(locale, { weekday: format });
  return Array.from({ length: 7 }, (_, i) => formatter.format(addDays(monday, (i + weekStart - 1 + 7) % 7)));
}

/** Formats français usuels. */
export const uiDateFormat = {
  /** « 24/12/2026 » */
  short: (d: Date) => `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`,
  /** « 14:30 » */
  time: (d: Date) => `${pad(d.getHours())}:${pad(d.getMinutes())}`,
  /** « jeudi 24 décembre 2026 » */
  long: (d: Date) => new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(d),
  /** « décembre 2026 » */
  month: (d: Date) => new Intl.DateTimeFormat('fr-FR', { month: 'long', year: 'numeric' }).format(d),
  /** « jeu. 24 déc. » */
  dayShort: (d: Date) => new Intl.DateTimeFormat('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' }).format(d),
};

/**
 * Lit une date saisie en français : « 24/12/2026 », « 24-12-2026 », « 24.12.26 », « 2026-12-24 », avec une heure
 * facultative (« 14:30 », « 14h30 », « 14h »). `null` si invalide.
 */
export function parseFrenchDate(text: string, withTime = false): Date | null {
  const value = text.trim().replace(/\s+/g, ' ');
  if (!value) return null;
  const iso = toDate(value.replace(' ', 'T'));
  if (iso && /^\d{4}-/.test(value)) return withTime ? iso : startOfDay(iso);
  const m = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2}|\d{4})(?:[ T,à]+(\d{1,2})(?:[:h](\d{2})?)?h?)?$/i.exec(value);
  if (!m) return null;
  const [, d, mo, y, h, min] = m;
  const year = y.length === 2 ? 2000 + Number(y) : Number(y);
  const hours = withTime && h !== undefined ? Number(h) : 0;
  const minutes = withTime && min !== undefined ? Number(min) : 0;
  if (hours > 23 || minutes > 59) return null;
  const date = new Date(year, Number(mo) - 1, Number(d), hours, minutes);
  return date.getFullYear() === year && date.getMonth() === Number(mo) - 1 && date.getDate() === Number(d) ? date : null;
}
