import { JsonPipe } from '@angular/common';
import { Component } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { UiSegment, UiSegmentedControl } from 'ic-angular-uikit';

/**
 * Choix multiple et formulaire
 * `multiple` transforme les options en cases à cocher (Espace coche ou décoche) ; la valeur est un tableau rangé dans
 * l'ordre des options. `maxSelected` limite le nombre d'options cochées ; `Validators.required` exige au moins une option.
 * @order 2
 */
@Component({
  selector: 'doc-segmented-multiple-example',
  imports: [UiSegmentedControl, UiSegment, ReactiveFormsModule, JsonPipe],
  template: `
    <div class="ex-stack">
      <ui-segmented-control label="Jours d'entraînement" hint="Trois jours au maximum." multiple maxSelected="3" [formControl]="days">
        @for (day of week; track day.value) {
          <ui-segment [value]="day.value" [label]="day.label" />
        }
      </ui-segmented-control>
      <ui-segmented-control label="Branches" multiple [formControl]="branches">
        <ui-segment value="joueurs" badge="42">Joueurs</ui-segment>
        <ui-segment value="dev" badge="12">Développeurs</ui-segment>
        <ui-segment value="com" badge="7">Communicants</ui-segment>
        <ui-segment value="cine" badge="5">Ciné</ui-segment>
      </ui-segmented-control>
      <p>days = {{ daysValue() | json }} ({{ daysStatus() === 'VALID' ? 'valide' : 'invalide' }}) · branches = {{ branchesValue() | json }}</p>
    </div>
  `,
})
export class SegmentedMultipleExample {
  protected readonly week = [
    { value: 'lun', label: 'Lun' },
    { value: 'mar', label: 'Mar' },
    { value: 'mer', label: 'Mer' },
    { value: 'jeu', label: 'Jeu' },
    { value: 'ven', label: 'Ven' },
    { value: 'sam', label: 'Sam' },
    { value: 'dim', label: 'Dim' },
  ];
  protected readonly days = new FormControl<string[]>(['mar', 'jeu'], { nonNullable: true, validators: Validators.required });
  protected readonly branches = new FormControl<string[]>(['joueurs', 'dev'], { nonNullable: true });
  protected readonly daysValue = toSignal(this.days.valueChanges, { initialValue: this.days.value });
  protected readonly daysStatus = toSignal(this.days.statusChanges, { initialValue: this.days.status });
  protected readonly branchesValue = toSignal(this.branches.valueChanges, { initialValue: this.branches.value });
}
