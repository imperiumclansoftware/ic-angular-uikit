import { Component, signal } from '@angular/core';
import { UiButton, UiChart, UiChartData, UiChartType, UiSegment, UiSegmentedControl, UiSwitch } from 'ic-angular-uikit';

/**
 * Graphique seul, options et export par programme
 * `ui-chart` s'utilise aussi sans carte. Changez le `type` sur les mêmes données ; `stacked`, `horizontal` et `showValues` règlent les barres ; `format` (ou `unit`) met en forme les valeurs. `exportAs(format)` exporte par programme : `'png'` (fond transparent), `'jpeg'`, `'xlsx'`, `'xml'`, `'json'` ; les images reprennent les couleurs du thème clair (option `theme: 'current'` pour le thème affiché).
 * @order 2
 */
@Component({
  selector: 'doc-chart-options-example',
  imports: [UiChart, UiSegmentedControl, UiSegment, UiSwitch, UiButton],
  template: `
    <div class="controls">
      <ui-segmented-control label="Type" [(value)]="type" size="sm">
        @for (t of types; track t.value) {
          <ui-segment [value]="t.value">{{ t.label }}</ui-segment>
        }
      </ui-segmented-control>
      <ui-switch [(checked)]="stacked">Empilé</ui-switch>
      <ui-switch [(checked)]="horizontal">Horizontal</ui-switch>
      <ui-switch [(checked)]="values">Valeurs</ui-switch>
    </div>
    <ui-chart
      #chart
      label="Budget du clan"
      [type]="$any(type())"
      [data]="budget"
      [stacked]="stacked()"
      [horizontal]="horizontal()"
      [showValues]="values()"
      [format]="euros"
      categoryLabel="Trimestre"
    />
    <div class="controls">
      <button uiButton size="sm" variant="secondary" (click)="chart.exportAs('png')">Exporter en PNG</button>
      <button uiButton size="sm" variant="secondary" (click)="chart.exportAs('png', { theme: 'current' })">PNG (thème affiché)</button>
      <button uiButton size="sm" variant="secondary" (click)="chart.exportAs('xlsx')">Exporter en Excel</button>
    </div>
  `,
  styles: `.controls { display: flex; flex-wrap: wrap; align-items: flex-end; gap: 0.75rem 1.25rem; margin: 0 0 1rem; } .controls:last-child { margin: 1rem 0 0; }`,
})
export class ChartOptionsExample {
  protected readonly types: { value: UiChartType; label: string }[] = [
    { value: 'bar', label: 'Barres' },
    { value: 'line', label: 'Courbes' },
    { value: 'area', label: 'Aires' },
    { value: 'pie', label: 'Secteurs' },
    { value: 'donut', label: 'Anneau' },
  ];
  protected readonly type = signal<unknown>('bar');
  protected readonly stacked = signal(false);
  protected readonly horizontal = signal(false);
  protected readonly values = signal(false);
  protected readonly euros = (v: number) => new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(v);
  protected readonly budget: UiChartData = {
    labels: ['T1', 'T2', 'T3', 'T4'],
    series: [
      { name: 'Serveurs', values: [420, 450, 480, 510] },
      { name: 'Événements', values: [150, 320, 90, 260] },
      { name: 'Licences', values: [120, 120, 140, 140] },
    ],
  };
}
