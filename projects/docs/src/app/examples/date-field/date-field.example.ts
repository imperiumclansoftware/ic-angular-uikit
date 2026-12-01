import { JsonPipe } from '@angular/common';
import { Component } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { UiButton, UiDateField } from 'ic-angular-uikit';

/**
 * Date, date et heure
 * Saisie au clavier en français (« 24/12/2026 », « 24.12.26 », « 25/12/2026 14h30 ») ou calendrier (bouton, ou Alt + ↓) ; en `type="datetime"`, l'heure se règle sous le calendrier (pas de `minuteStep` minutes). Valeur au format des champs natifs : `AAAA-MM-JJ` ou `AAAA-MM-JJTHH:mm` (heure locale). Validation : `Validators.required`, erreurs `date` (saisie illisible), `minDate` / `maxDate` (bornes `min`, `max`, ou `'today'`) avec messages en français ; `dateFilter` rend des jours non sélectionnables (ici les week-ends pour la livraison) ; `weekNumbers` affiche les semaines ISO.
 * @order 1
 */
@Component({
  selector: 'doc-date-field-example',
  imports: [ReactiveFormsModule, UiDateField, UiButton, JsonPipe],
  template: `
    <form class="form" [formGroup]="form" (ngSubmit)="form.markAllAsTouched()">
      <ui-date-field formControlName="birth" label="Date de naissance" max="today" />
      <ui-date-field formControlName="meeting" label="Rendez-vous" type="datetime" min="today" [minuteStep]="15" />
      <ui-date-field formControlName="delivery" label="Livraison (jours ouvrés)" [dateFilter]="weekdays" weekNumbers hint="Du lundi au vendredi." />
      <button uiButton type="submit">Valider</button>
    </form>
    <pre>{{ form.getRawValue() | json }}</pre>
  `,
  styles: `.form { display: grid; gap: 1rem; max-width: 22rem; } .form button { justify-self: start; } pre { font-size: 0.8rem; }`,
})
export class DateFieldExample {
  protected readonly weekdays = (date: Date) => date.getDay() !== 0 && date.getDay() !== 6;
  protected readonly form = new FormGroup({
    birth: new FormControl<string | null>(null, Validators.required),
    meeting: new FormControl<string | null>(null, Validators.required),
    delivery: new FormControl<string | null>(null),
  });
}
