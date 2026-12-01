import { Component, signal } from '@angular/core';
import { UiDatePicker } from 'ic-angular-uikit';

/**
 * Calendrier seul
 * `ui-date-picker` affiche le calendrier en permanence (panneau latéral, réservation…). Grille au clavier : flèches, Origine / Fin, Page préc. / suiv. (mois), Maj + Page (année), Entrée pour choisir. Aujourd'hui est entouré ; les dates hors bornes ou filtrées sont barrées et non sélectionnables.
 * @order 1
 */
@Component({
  selector: 'doc-date-picker-example',
  imports: [UiDatePicker],
  template: `
    <div class="row">
      <ui-date-picker [(value)]="day" min="today" [dateFilter]="noSunday" weekNumbers />
      <p>Date choisie : <strong>{{ day() ?? 'aucune' }}</strong><br /><small>Dimanches et jours passés indisponibles.</small></p>
    </div>
  `,
  styles: `.row { display: flex; flex-wrap: wrap; gap: 1.5rem; align-items: flex-start; } ui-date-picker { border: 1px solid var(--ui-color-border); border-radius: var(--ui-radius-lg); }`,
})
export class DatePickerExample {
  protected readonly day = signal<string | null>(null);
  protected readonly noSunday = (date: Date) => date.getDay() !== 0;
}
