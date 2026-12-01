import { JsonPipe } from '@angular/common';
import { Component, signal } from '@angular/core';
import { UiDateRange, UiDateRangeField } from 'ic-angular-uikit';
import { EventLog, EventLogView } from '../../shared/event-log';

/**
 * Période et raccourcis
 * Deux dates saisies au clavier (« 01/12/2026 ») ou choisies dans le calendrier (bouton, ou Alt + ↓) : un premier clic fixe le début, un second la fin, avec aperçu de la période au survol ou au clavier. Les raccourcis (« 7 derniers jours », « Ce mois-ci »…) remplissent la période d'un coup ; `[presets]="[]"` les masque, et vous pouvez fournir les vôtres (`UiDateRangePreset`). La durée s'affiche sous le champ. Valeur : `{ start, end }` au format `AAAA-MM-JJ`, ou `null`.
 * @order 1
 */
@Component({
  selector: 'doc-date-range-basic-example',
  imports: [UiDateRangeField, JsonPipe, EventLogView],
  template: `
    <div class="ex-stack">
      <ui-date-range-field label="Période du rapport" [(value)]="period" (rangeSelected)="log.add('rangeSelected', label($event))" />
      <ui-date-range-field label="Sans raccourcis, numéros de semaine" [presets]="[]" weekNumbers />
      <p>value = {{ period() | json }}</p>
    </div>
    <doc-event-log [log]="log" />
  `,
})
export class DateRangeBasicExample {
  protected readonly period = signal<UiDateRange | null>(null);
  protected readonly log = new EventLog();
  protected label(range: { start: Date; end: Date }): string {
    return `${range.start.toLocaleDateString('fr-FR')} → ${range.end.toLocaleDateString('fr-FR')}`;
  }
}
