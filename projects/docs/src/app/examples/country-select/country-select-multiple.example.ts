import { JsonPipe } from '@angular/common';
import { Component, signal } from '@angular/core';
import { UiCountrySelect } from 'ic-angular-uikit';

/**
 * Plusieurs pays, continents, autre langue
 * `multiple` : les pays choisis deviennent des puces (Retour arrière retire le dernier), la liste reste ouverte ; `maxSelected` limite le nombre. `groupByContinent` range la liste par continent. `locale` change la langue des noms ; `countries` restreint la liste (ici l'Union européenne) et `showCode` affiche les codes.
 * @order 2
 */
@Component({
  selector: 'doc-country-select-multiple-example',
  imports: [UiCountrySelect, JsonPipe],
  template: `
    <div class="ex-stack">
      <ui-country-select label="Serveurs de jeu (5 régions max.)" multiple [maxSelected]="5" groupByContinent [(value)]="servers" />
      <ui-country-select label="EU country (English names)" locale="en" showCode [countries]="eu" [(value)]="euCountry" />
      <p>servers = {{ servers() | json }} · euCountry = {{ euCountry() | json }}</p>
    </div>
  `,
})
export class CountrySelectMultipleExample {
  protected readonly servers = signal<string | readonly string[] | null>(['FR', 'DE', 'US']);
  protected readonly euCountry = signal<string | readonly string[] | null>(null);
  protected readonly eu = 'AT BE BG CY CZ DE DK EE ES FI FR GR HR HU IE IT LT LU LV MT NL PL PT RO SE SI SK'.split(' ');
}
