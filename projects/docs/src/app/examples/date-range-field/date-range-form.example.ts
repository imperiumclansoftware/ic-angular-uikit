import { JsonPipe } from '@angular/common';
import { Component } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { UiButton, UiDateRange, UiDateRangeField, UiDateRangePreset, addDays } from 'ic-angular-uikit';

/**
 * Formulaire, bornes et durée maximale
 * `min` / `max` (dates ou `'today'`) bornent la période ; `maxDays` limite sa durée (bornes incluses) : pendant le choix de la fin, les jours trop lointains ne sont plus sélectionnables. Erreurs en français : `date` (saisie illisible), `dateRangeIncomplete` (une seule date), `dateRangeOrder` (fin avant début), `minDate` / `maxDate`, `dateRangeMaxDays` ; `Validators.required` exige une période. Les raccourcis hors bornes sont masqués ; ici des raccourcis sur mesure.
 * @order 2
 */
@Component({
  selector: 'doc-date-range-form-example',
  imports: [ReactiveFormsModule, UiDateRangeField, UiButton, JsonPipe],
  template: `
    <form class="form" [formGroup]="form" (ngSubmit)="form.markAllAsTouched()">
      <ui-date-range-field formControlName="stay" label="Séjour" min="today" [maxDays]="21" [presets]="stayPresets" hint="21 nuits au maximum, à partir d’aujourd’hui." />
      <ui-date-range-field formControlName="leave" label="Congés (jours ouvrés)" [dateFilter]="weekdays" [presets]="[]" />
      <button uiButton type="submit">Réserver</button>
    </form>
    <pre>{{ value() | json }}</pre>
  `,
  styles: `.form { display: grid; gap: 1rem; max-width: 24rem; } .form button { justify-self: start; } pre { font-size: 0.8rem; }`,
})
export class DateRangeFormExample {
  protected readonly weekdays = (date: Date) => date.getDay() !== 0 && date.getDay() !== 6;
  protected readonly stayPresets: UiDateRangePreset[] = [
    { label: 'Ce week-end', range: (t) => ({ start: addDays(t, (6 - t.getDay() + 7) % 7), end: addDays(t, ((6 - t.getDay() + 7) % 7) + 1) }) },
    { label: 'Une semaine', range: (t) => ({ start: t, end: addDays(t, 6) }) },
    { label: 'Deux semaines', range: (t) => ({ start: t, end: addDays(t, 13) }) },
  ];
  protected readonly form = new FormGroup({
    stay: new FormControl<UiDateRange | null>(null, Validators.required),
    leave: new FormControl<UiDateRange | null>(null),
  });
  protected readonly value = toSignal(this.form.valueChanges, { initialValue: this.form.getRawValue() });
}
