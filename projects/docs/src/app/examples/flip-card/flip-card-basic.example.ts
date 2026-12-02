import { Component } from '@angular/core';
import { UiBadge, UiButton, UiFlipCard, UiFlipCardBack, UiFlipCardFront, UiFlipCardToggle, UiProgress } from 'ic-angular-uikit';

/**
 * Recto, verso et boutons de retournement
 * Posez le contenu dans `[uiFlipCardFront]` et `[uiFlipCardBack]`, et un `button[uiFlipCardToggle]` sur chaque face : il retourne la carte qui le contient, avec `aria-pressed`. La face cachée est inerte (ni focus, ni lecteur d'écran) ; si le focus était sur la face qui disparaît, il passe sur le bouton de la face visible, et le changement est annoncé. `frontLabel` / `backLabel` nomment les faces. Le retournement est instantané si l'utilisateur demande moins d'animations.
 * @order 1
 */
@Component({
  selector: 'doc-flip-card-basic-example',
  imports: [UiFlipCard, UiFlipCardFront, UiFlipCardBack, UiFlipCardToggle, UiButton, UiBadge, UiProgress],
  template: `
    <ui-flip-card class="member" frontLabel="Fiche de Maximus" backLabel="Statistiques de Maximus">
      <div uiFlipCardFront class="face">
        <div class="avatar" aria-hidden="true">M</div>
        <div class="name">Maximus</div>
        <ui-badge tone="danger">Joueurs</ui-badge>
        <p class="bio">Pilote de chasse, membre depuis 2019. Organise les soirées « escadrille » du jeudi.</p>
        <button uiButton size="sm" variant="secondary" uiFlipCardToggle>Voir les statistiques</button>
      </div>
      <div uiFlipCardBack class="face">
        <div class="name">Statistiques</div>
        <ui-progress label="Présence aux événements" [value]="82" size="sm" />
        <ui-progress label="Missions réussies" [value]="64" [max]="80" format="fraction" size="sm" />
        <ui-progress label="Réputation" [value]="4.6" [max]="5" format="value" unit="/ 5" size="sm" />
        <button uiButton size="sm" variant="secondary" uiFlipCardToggle>Retour à la fiche</button>
      </div>
    </ui-flip-card>
  `,
  styles: `
    .member { max-width: 20rem; }
    .face { display: flex; flex-direction: column; align-items: center; gap: 0.75rem; text-align: center; }
    .face ui-progress { align-self: stretch; text-align: start; }
    .avatar { display: grid; place-items: center; width: 4rem; height: 4rem; border-radius: 50%; background: var(--ui-color-primary-subtle); color: var(--ui-color-primary-text); font-size: 1.5rem; font-weight: 700; }
    .name { font-size: 1.1rem; font-weight: 700; }
    .bio { margin: 0; color: var(--ui-color-text-muted); font-size: 0.875rem; }
  `,
})
export class FlipCardBasicExample {}
