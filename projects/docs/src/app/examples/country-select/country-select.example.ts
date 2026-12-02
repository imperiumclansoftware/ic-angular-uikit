import { JsonPipe } from '@angular/common';
import { Component } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { UiCountrySelect } from 'ic-angular-uikit';

/**
 * Choix d'un pays
 * Tapez pour filtrer (sans accents : « cote », « ivoire », ou le code « DE ») ; flèches pour parcourir, Entrée pour choisir, Échap pour annuler. `preferred` place des pays en tête (« Suggestions »). La valeur est le code ISO 3166-1 alpha-2 (`'FR'`) ; les noms viennent de `Intl.DisplayNames`, aucune liste de noms n'est embarquée. Drapeaux : flag-icons sur ce site (`provideUiFlags(flagIconsCss())`).
 * @order 1
 */
@Component({
  selector: 'doc-country-select-example',
  imports: [UiCountrySelect, ReactiveFormsModule, JsonPipe],
  template: `
    <div class="ex-stack">
      <ui-country-select label="Pays de résidence" [formControl]="country" [preferred]="['FR', 'BE', 'CH', 'LU', 'CA']" hint="Pays francophones proposés en premier." />
      <p>value = {{ value() | json }}</p>
    </div>
  `,
})
export class CountrySelectExample {
  protected readonly country = new FormControl<string | null>('FR', Validators.required);
  protected readonly value = toSignal(this.country.valueChanges, { initialValue: this.country.value });
}
