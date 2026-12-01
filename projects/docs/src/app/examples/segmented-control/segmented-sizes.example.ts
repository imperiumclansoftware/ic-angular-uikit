import { Component } from '@angular/core';
import { UiSegment, UiSegmentedControl } from 'ic-angular-uikit';

/**
 * Tailles et pleine largeur
 * `size` règle la hauteur (32, 40 ou 48 px) ; `fullWidth` répartit les options sur toute la largeur.
 * @order 3
 */
@Component({
  selector: 'doc-segmented-sizes-example',
  imports: [UiSegmentedControl, UiSegment],
  template: `
    <div class="ex-stack">
      @for (size of sizes; track size) {
        <ui-segmented-control [ariaLabel]="'Période (' + size + ')'" [size]="size" [value]="'week'">
          <ui-segment value="day">Jour</ui-segment>
          <ui-segment value="week">Semaine</ui-segment>
          <ui-segment value="month">Mois</ui-segment>
        </ui-segmented-control>
      }
      <ui-segmented-control ariaLabel="Période (pleine largeur)" fullWidth [value]="'month'">
        <ui-segment value="day">Jour</ui-segment>
        <ui-segment value="week">Semaine</ui-segment>
        <ui-segment value="month">Mois</ui-segment>
        <ui-segment value="year">Année</ui-segment>
      </ui-segmented-control>
    </div>
  `,
})
export class SegmentedSizesExample {
  protected readonly sizes = ['sm', 'md', 'lg'] as const;
}
