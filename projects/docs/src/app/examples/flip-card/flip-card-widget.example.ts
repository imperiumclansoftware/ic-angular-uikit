import { Component } from '@angular/core';
import { UiFlipCard, UiFlipCardBack, UiFlipCardFront, UiFlipCardToggle, UiSwitch } from 'ic-angular-uikit';

/**
 * Bouton à l'extérieur, verso qui défile
 * Le bouton peut être ailleurs que dans la carte (en-tête d'un widget…) : `[uiFlipCardToggle]="carte"` vise la carte par sa référence. Avec `sizing="front"` (défaut), la carte garde la hauteur du recto et un verso plus long défile ; il devient alors focalisable pour défiler au clavier. C'est ainsi que `ui-chart-card` montre ses données. Dans un cadre de hauteur imposée, `sizing="fill"` fait remplir le cadre aux deux faces, chacune défilant : c'est le mode des widgets de `ui-dashboard`.
 * @order 3
 */
@Component({
  selector: 'doc-flip-card-widget-example',
  imports: [UiFlipCard, UiFlipCardFront, UiFlipCardBack, UiFlipCardToggle, UiSwitch],
  template: `
    <section class="widget" aria-labelledby="widget-title">
      <header>
        <h3 id="widget-title">Serveur « Hangar »</h3>
        <button class="gear" [uiFlipCardToggle]="card" [attr.aria-label]="card.flipped() ? 'Fermer les réglages' : 'Réglages du serveur'">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="3" /><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1" /></svg>
        </button>
      </header>
      <ui-flip-card #card appearance="plain" frontLabel="État du serveur" backLabel="Réglages du serveur">
        <div uiFlipCardFront class="state">
          <span class="dot" aria-hidden="true"></span>
          <div><strong>En ligne</strong><br /><span class="muted">42 joueurs · latence 18 ms</span></div>
        </div>
        <div uiFlipCardBack class="settings">
          @for (s of settings; track s) {
            <ui-switch>{{ s }}</ui-switch>
          }
        </div>
      </ui-flip-card>
    </section>
  `,
  styles: `
    .widget { max-width: 22rem; padding: 1rem; border: 1px solid var(--ui-color-border); border-radius: var(--ui-radius-lg); background: var(--ui-color-surface); }
    header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 0.75rem; }
    h3 { margin: 0; font-size: 1rem; }
    .gear { display: grid; place-items: center; width: 2.25rem; height: 2.25rem; border: 0; border-radius: var(--ui-radius-md); background: none; color: var(--ui-color-text-muted); cursor: pointer; }
    .gear:hover { background: var(--ui-color-hover); color: var(--ui-color-text); }
    .gear:focus-visible { outline: 2px solid var(--ui-color-focus-ring); }
    .gear[aria-pressed='true'] { background: var(--ui-color-primary-subtle); color: var(--ui-color-primary-text); }
    .gear svg { width: 1.2rem; height: 1.2rem; }
    .state { display: flex; align-items: center; gap: 0.75rem; min-height: 6rem; }
    .dot { width: 0.75rem; height: 0.75rem; border-radius: 50%; background: var(--ui-color-success); }
    .muted { color: var(--ui-color-text-muted); font-size: 0.85rem; }
    .settings { display: grid; gap: 0.25rem; }
  `,
})
export class FlipCardWidgetExample {
  protected readonly settings = ['Liste blanche', 'Sauvegarde nocturne', 'Mode tournoi', 'Mods autorisés', 'Chat vocal intégré', 'Annonces Discord'];
}
