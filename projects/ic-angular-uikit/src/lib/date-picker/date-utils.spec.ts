import { addMonths, isoWeek, monthMatrix, parseFrenchDate, startOfWeek, toDate, toIsoDate, toIsoDateTime, weekdayNames } from './date-utils';

describe('date-utils', () => {
  it('toDate : heure locale, dates impossibles refusées', () => {
    expect(toIsoDateTime(toDate('2026-12-24T14:30') as Date)).toBe('2026-12-24T14:30');
    expect(toIsoDate(toDate('2026-12-24') as Date)).toBe('2026-12-24');
    expect(toDate('2026-02-31')).toBeNull();
    expect(toDate('pas une date')).toBeNull();
    expect(toDate('')).toBeNull();
  });

  it('saisie française', () => {
    expect(toIsoDate(parseFrenchDate('24/12/2026') as Date)).toBe('2026-12-24');
    expect(toIsoDate(parseFrenchDate('1.2.26') as Date)).toBe('2026-02-01');
    expect(toIsoDate(parseFrenchDate('2026-12-24') as Date)).toBe('2026-12-24');
    expect(toIsoDateTime(parseFrenchDate('24/12/2026 14h30', true) as Date)).toBe('2026-12-24T14:30');
    expect(toIsoDateTime(parseFrenchDate('24-12-2026 9h', true) as Date)).toBe('2026-12-24T09:00');
    expect(toIsoDateTime(parseFrenchDate('24/12/2026 14:30') as Date)).toBe('2026-12-24T00:00'); // heure ignorée en mode date
    expect(parseFrenchDate('31/02/2026')).toBeNull();
    expect(parseFrenchDate('24/12/2026 25:00', true)).toBeNull();
    expect(parseFrenchDate('demain')).toBeNull();
  });

  it('semaines du lundi, numéros ISO, fins de mois', () => {
    expect(toIsoDate(startOfWeek(new Date(2026, 11, 6)))).toBe('2026-11-30'); // dimanche 6 décembre → lundi 30 novembre
    const weeks = monthMatrix(new Date(2026, 11, 15));
    expect(weeks).toHaveLength(6);
    expect(toIsoDate(weeks[0][0])).toBe('2026-11-30');
    expect(weekdayNames('long')[0]).toBe('lundi');
    expect(isoWeek(new Date(2026, 0, 1))).toBe(1);
    expect(isoWeek(new Date(2021, 0, 3))).toBe(53);
    expect(toIsoDate(addMonths(new Date(2026, 0, 31), 1))).toBe('2026-02-28');
  });
});
