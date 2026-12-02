import { Component, signal } from '@angular/core';
import { UI_CONTINENTS, UiProgress, UiProgressPart, UiSelect, UiSelectOption, continentName, uiCountries } from 'ic-angular-uikit';

/**
 * Réutiliser la liste dans vos composants
 * La liste se transforme facilement : options d'un `ui-select` natif pour une petite liste fermée (ici les pays de la zone euro), ou statistiques par continent (ici une barre `ui-progress` empilée). Pour choisir parmi tous les pays, préférez `ui-country-select` (recherche et drapeaux).
 * @order 2
 */
@Component({
  selector: 'doc-country-reuse-example',
  imports: [UiSelect, UiProgress],
  template: `
    <div class="ex-stack">
      <ui-select label="Pays de la zone euro" [options]="euroOptions" [(value)]="euro" />
      <p>value = {{ euro() ?? 'null' }}</p>
    </div>
    <ui-progress class="stats" type="stacked" label="Pays et territoires par continent" format="value" [max]="total" [parts]="byContinent" />
  `,
  styles: `.stats { margin-top: 1.5rem; max-width: 40rem; }`,
})
export class CountryReuseExample {
  private readonly all = uiCountries();
  private readonly euroZone = new Set('AT BE CY DE EE ES FI FR GR HR IE IT LT LU LV MT NL PT SI SK'.split(' '));
  protected readonly euroOptions: UiSelectOption<string>[] = this.all.filter((c) => this.euroZone.has(c.code)).map((c) => ({ value: c.code, label: c.name }));
  protected readonly euro = signal<string | null>('FR');
  protected readonly total = this.all.length;
  /** Sept parts : couleurs explicites (les tons par défaut se répètent au-delà de cinq). */
  private readonly colors = ['#2563EB', '#D97706', '#DC2626', '#16A34A', '#9333EA', '#0891B2', '#64748B'];
  protected readonly byContinent: UiProgressPart[] = UI_CONTINENTS.map((continent, i) => ({
    label: continentName(continent),
    value: this.all.filter((c) => c.continent === continent).length,
    color: this.colors[i],
  }));
}
