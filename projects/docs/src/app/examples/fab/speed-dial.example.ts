import { Component, signal } from '@angular/core';
import { UiSpeedDial, UiSpeedDialAction } from 'ic-angular-uikit';

/**
 * Menu d'actions rapides
 * `ui-speed-dial` déploie 3 à 6 actions secondaires, chacune avec un libellé visible. Clavier : Entrée ouvre et place le focus sur la première action, les flèches parcourent les actions (sens du déploiement : `direction`), Échap ou Tab ferme et le focus revient au bouton ; un clic sur une action ou à côté ferme le menu.
 * @order 2
 */
@Component({
  selector: 'doc-speed-dial-example',
  imports: [UiSpeedDial, UiSpeedDialAction],
  template: `
    <div class="phone" role="region" aria-label="Écran simulé : actions rapides">
      <p class="state">Dernière action : <strong>{{ last() }}</strong></p>
      <ui-speed-dial label="Créer" contained (actionSelected)="last.set($event)">
        <button uiSpeedDialAction icon="lucide:mail" label="Message"></button>
        <button uiSpeedDialAction icon="lucide:calendar" label="Événement"></button>
        <button uiSpeedDialAction icon="lucide:upload" label="Importer un fichier"></button>
        <button uiSpeedDialAction icon="lucide:users" label="Inviter"></button>
      </ui-speed-dial>
      <ui-speed-dial label="Partager" icon="lucide:share-2" variant="surface" direction="right" position="bottom-start" contained (actionSelected)="last.set($event)">
        <button uiSpeedDialAction icon="lucide:link" label="Lien"></button>
        <button uiSpeedDialAction icon="lucide:mail" label="Courriel"></button>
      </ui-speed-dial>
    </div>
  `,
  styles: `.phone { position: relative; height: 26rem; max-width: 34rem; overflow: hidden; border: 1px solid var(--ui-color-border); border-radius: 1.5rem; background: var(--ui-color-bg); } .state { margin: 1.5rem; color: var(--ui-color-text-muted); }`,
})
export class SpeedDialExample {
  protected readonly last = signal('aucune');
}
