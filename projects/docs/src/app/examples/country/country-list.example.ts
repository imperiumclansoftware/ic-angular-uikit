import { Component, computed, signal } from '@angular/core';
import { UI_CONTINENTS, UiContinent, UiFlag, UiSegment, UiSegmentedControl, UiTextField, continentName, searchCountries, uiCountries } from 'ic-angular-uikit';

/**
 * Parcourir et filtrer la liste
 * `uiCountries(locale)` renvoie les 250 pays triés par nom dans la langue choisie (cache par langue : utilisable dans un `computed`). Filtrez par `continent`, et cherchez avec `searchCountries(liste, texte)` : sans accents, sur le nom, le début d'un mot ou le code exact, les meilleures correspondances d'abord.
 * @order 1
 */
@Component({
  selector: 'doc-country-list-example',
  imports: [UiFlag, UiTextField, UiSegmentedControl, UiSegment],
  template: `
    <div class="filters">
      <ui-text-field label="Rechercher" placeholder="cote, ivoire, DE…" [(value)]="query" />
      <ui-segmented-control label="Langue des noms" [(value)]="locale" size="sm">
        <ui-segment value="fr">Français</ui-segment>
        <ui-segment value="en">English</ui-segment>
        <ui-segment value="de">Deutsch</ui-segment>
      </ui-segmented-control>
    </div>
    <ui-segmented-control label="Continent" [(value)]="continent" size="sm">
      <ui-segment value="all">Tous</ui-segment>
      @for (c of continents; track c) {
        <ui-segment [value]="c">{{ continentLabel(c) }}</ui-segment>
      }
    </ui-segmented-control>
    <p class="count" aria-live="polite">{{ shown().length }} pays</p>
    <!-- Liste défilante : focalisable pour défiler au clavier. -->
    <ul class="list" tabindex="0" [attr.aria-label]="'Pays affichés (' + shown().length + ')'">
      @for (country of shown(); track country.code) {
        <li><ui-flag [code]="country.code" decorative /> <span class="name">{{ country.name }}</span> <code>{{ country.code }}</code></li>
      }
    </ul>
  `,
  styles: `
    .filters { display: flex; flex-wrap: wrap; align-items: flex-end; gap: 1rem; margin-bottom: 1rem; }
    .filters ui-text-field { flex: 1 1 14rem; }
    .count { margin: 0.75rem 0 0.5rem; color: var(--ui-color-text-muted); font-size: 0.8rem; }
    .list { display: grid; grid-template-columns: repeat(auto-fill, minmax(13rem, 1fr)); gap: 0.25rem 1rem; max-height: 18rem; overflow: auto; margin: 0; padding: 0; list-style: none; font-size: 0.875rem; }
    .list:focus-visible { outline: 2px solid var(--ui-color-focus-ring); outline-offset: 2px; }
    .list li { display: flex; align-items: center; gap: 0.5rem; min-width: 0; }
    .name { flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    code { color: var(--ui-color-text-muted); font-size: 0.75rem; }
  `,
})
export class CountryListExample {
  protected readonly continents = UI_CONTINENTS;
  protected readonly query = signal('');
  protected readonly locale = signal<unknown>('fr');
  protected readonly continent = signal<unknown>('all');
  protected readonly shown = computed(() => {
    const locale = String(this.locale());
    const continent = this.continent();
    const list = uiCountries(locale).filter((c) => continent === 'all' || c.continent === continent);
    return searchCountries(list, this.query());
  });
  protected continentLabel(continent: UiContinent): string {
    return continentName(continent, String(this.locale()));
  }
}
