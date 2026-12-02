import { Component, computed, signal } from '@angular/core';
import { UiFlag, UiTextField, continentName, countryContinent, countryName, normalizeCountryCode } from 'ic-angular-uikit';

/**
 * Codes reçus d'une API
 * Un code venu d'ailleurs (API, URL, import CSV) se vérifie avec `normalizeCountryCode` : espaces et casse corrigés (`' be '` → `'BE'`), `null` pour un code inconnu. `countryName(code, locale)` donne le nom dans n'importe quelle langue et `countryContinent(code)` le continent. Faites la même vérification côté serveur : un code envoyé par le client n'est jamais sûr.
 * @order 3
 */
@Component({
  selector: 'doc-country-codes-example',
  imports: [UiTextField, UiFlag],
  template: `
    <div class="ex-stack">
      <ui-text-field label="Code reçu" hint="Essayez « fr », « ZZ », « xk », « gb »." [(value)]="raw" />
      @if (code(); as c) {
        <dl class="result">
          <dt>Code normalisé</dt>
          <dd><ui-flag [code]="c" decorative /> <code>{{ c }}</code></dd>
          @for (l of locales; track l.locale) {
            <dt>Nom ({{ l.label }})</dt>
            <dd>{{ name(c, l.locale) }}</dd>
          }
          <dt>Continent</dt>
          <dd>{{ continent(c) }}</dd>
        </dl>
      } @else {
        <p class="unknown" role="status">{{ raw().trim() ? 'Code inconnu : normalizeCountryCode renvoie null.' : 'Saisissez un code.' }}</p>
      }
    </div>
  `,
  styles: `
    .result { display: grid; grid-template-columns: max-content 1fr; gap: 0.35rem 1rem; margin: 0; font-size: 0.875rem; }
    dt { color: var(--ui-color-text-muted); }
    dd { display: flex; align-items: center; gap: 0.4rem; margin: 0; }
    .unknown { margin: 0; color: var(--ui-color-text-muted); font-size: 0.875rem; }
  `,
})
export class CountryCodesExample {
  protected readonly raw = signal(' be ');
  protected readonly code = computed(() => normalizeCountryCode(this.raw()));
  protected readonly locales = [
    { locale: 'fr', label: 'fr' },
    { locale: 'en', label: 'en' },
    { locale: 'es', label: 'es' },
    { locale: 'ja', label: 'ja' },
  ];
  protected name(code: string, locale: string): string {
    return countryName(code, locale);
  }
  protected continent(code: string): string {
    const c = countryContinent(code);
    return c ? continentName(c) : '—';
  }
}
