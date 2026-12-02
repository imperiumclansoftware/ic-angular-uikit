import { UI_COUNTRY_CODES, continentName, countryContinent, countryName, normalizeCountryCode, normalizeSearch, searchCountries, uiCountries } from './countries';

describe('Pays', () => {
  it('250 codes, continents, noms localisés', () => {
    expect(UI_COUNTRY_CODES.length).toBe(250);
    expect(countryContinent('fr')).toBe('europe');
    expect(countryContinent('BR')).toBe('south-america');
    expect(continentName('north-america')).toBe('Amérique du Nord');
    expect(countryName('DE')).toBe('Allemagne');
    expect(countryName('DE', 'en')).toBe('Germany');
    expect(normalizeCountryCode(' fr ')).toBe('FR');
    expect(normalizeCountryCode('ZZ')).toBeNull();
  });

  it('liste triée selon la langue (accents compris)', () => {
    const names = uiCountries().map((c) => c.name);
    expect(names.indexOf('Égypte')).toBeLessThan(names.indexOf('Équateur'));
    expect(names.indexOf('Égypte')).toBeGreaterThan(names.indexOf('Dominique'));
    expect(uiCountries()).toBe(uiCountries()); // cache
  });

  it('recherche sans accents : code, début du nom, début d’un mot', () => {
    const all = uiCountries();
    expect(normalizeSearch('Côte d’Ivoire')).toBe('cote d ivoire');
    expect(searchCountries(all, 'de')[0].code).toBe('DE');
    expect(searchCountries(all, 'ivoire').map((c) => c.code)).toEqual(['CI']);
    expect(searchCountries(all, 'equa')[0].code).toBe('EC');
    expect(searchCountries(all, 'royaume').map((c) => c.code)).toContain('GB');
    expect(searchCountries(all, 'zzz')).toEqual([]);
  });
});
