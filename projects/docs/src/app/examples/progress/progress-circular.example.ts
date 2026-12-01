import { Component, signal } from '@angular/core';
import { UiButton, UiProgress, UiProgressThreshold } from 'ic-angular-uikit';

/**
 * Cercles et jauges
 * `type="circle"` affiche un anneau avec la valeur au centre (ou votre contenu projeté) ; `type="gauge"` une jauge en demi-cercle avec aiguille et bornes, lue comme une mesure (`role="meter"`). `thresholds` change la couleur selon la valeur ; `format` : `percent` (défaut), `value` (+ `unit`), `fraction`, ou une fonction.
 * @order 2
 */
@Component({
  selector: 'doc-progress-circular-example',
  imports: [UiProgress, UiButton],
  template: `
    <div class="grid">
      <ui-progress type="circle" label="Profil complété" [value]="4" [max]="5" format="fraction" size="lg" />
      <ui-progress type="circle" label="Objectif hebdo" [value]="68" tone="success" size="lg" />
      <ui-progress type="circle" label="Niveau 7" [value]="30" size="lg"><span class="lvl">Niv.<br />7</span></ui-progress>
      <ui-progress type="circle" label="Import" [value]="null" />
      <ui-progress type="gauge" label="Charge CPU" [value]="cpu()" format="value" unit="%" [thresholds]="thresholds" size="lg" />
      <ui-progress type="gauge" label="Joueurs en ligne" [value]="42" [max]="64" format="value" />
    </div>
    <div class="row">
      <button uiButton size="sm" variant="secondary" (click)="cpu.set(Math.max(0, cpu() - 15))">CPU −15</button>
      <button uiButton size="sm" variant="secondary" (click)="cpu.set(Math.min(100, cpu() + 15))">CPU +15</button>
    </div>
  `,
  styles: `
    .grid { display: flex; flex-wrap: wrap; align-items: flex-end; gap: 2rem; }
    .row { display: flex; gap: 0.5rem; margin-top: 1rem; }
    .lvl { display: block; font-size: 0.8rem; line-height: 1.1; text-align: center; }
  `,
})
export class ProgressCircularExample {
  protected readonly Math = Math;
  protected readonly cpu = signal(48);
  protected readonly thresholds: UiProgressThreshold[] = [
    { value: 0, tone: 'success' },
    { value: 60, tone: 'warning' },
    { value: 85, tone: 'danger' },
  ];
}
