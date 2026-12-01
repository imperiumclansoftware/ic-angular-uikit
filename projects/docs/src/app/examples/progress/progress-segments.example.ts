import { Component, computed, signal } from '@angular/core';
import { UiProgress, UiProgressPart, UiProgressThreshold, UiTextField } from 'ic-angular-uikit';

/**
 * Segments et barre empilée
 * `type="segments"` découpe la progression en blocs (`segments`) : étapes d'une quête, force d'un mot de passe… `type="stacked"` additionne plusieurs parts (`parts` : valeur, libellé, `tone` ou `color`) avec une légende ; le détail est lu par les lecteurs d'écran. Les couleurs `color` acceptées : `#hex`, `rgb()`, `hsl()`, `oklch()` ou `var(--…)`.
 * @order 3
 */
@Component({
  selector: 'doc-progress-segments-example',
  imports: [UiProgress, UiTextField],
  template: `
    <div class="ex-stack">
      <ui-progress type="segments" label="Quête : la forteresse" [value]="3" [max]="5" format="fraction" unit="étapes" />
      <div>
        <ui-text-field label="Nouveau mot de passe" type="password" autocomplete="new-password" [(value)]="password" />
        <ui-progress
          type="segments"
          label="Force du mot de passe"
          [segments]="4"
          [max]="4"
          [value]="strength()"
          [format]="strengthLabel"
          [thresholds]="strengthTones"
          size="sm"
        />
      </div>
      <ui-progress type="stacked" label="Tâches du sprint" [parts]="sprint" [max]="48" format="value" unit="tâches" />
      <ui-progress type="stacked" label="Répartition des membres" [parts]="branches" [max]="66" format="value" />
    </div>
  `,
})
export class ProgressSegmentsExample {
  protected readonly password = signal('');
  protected readonly strength = computed(() => {
    const p = this.password();
    return [p.length >= 8, /[A-Z]/.test(p) && /[a-z]/.test(p), /\d/.test(p), /[^A-Za-z0-9]/.test(p) || p.length >= 14].filter(Boolean).length;
  });
  protected readonly strengthLabel = (v: number) => ['Très faible', 'Faible', 'Moyen', 'Bon', 'Excellent'][v];
  protected readonly strengthTones: UiProgressThreshold[] = [
    { value: 0, tone: 'danger' },
    { value: 2, tone: 'warning' },
    { value: 4, tone: 'success' },
  ];
  protected readonly sprint: UiProgressPart[] = [
    { value: 21, label: 'Terminées', tone: 'success' },
    { value: 9, label: 'En revue', tone: 'primary' },
    { value: 6, label: 'En cours', tone: 'warning' },
    { value: 2, label: 'Bloquées', tone: 'danger' },
  ];
  protected readonly branches: UiProgressPart[] = [
    { value: 42, label: 'Joueurs', color: '#DC2626' },
    { value: 12, label: 'Développeurs', color: '#10B981' },
    { value: 7, label: 'Communicants', color: '#F59E0B' },
    { value: 5, label: 'Ciné', color: '#A855F7' },
  ];
}
