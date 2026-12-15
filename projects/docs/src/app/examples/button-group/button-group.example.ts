import { Component, signal } from '@angular/core';
import { UiButton, UiButtonGroup, UiIconButton } from 'ic-angular-uikit';

/**
 * Groupes de boutons
 * `ui-button-group` réunit des actions liées dans un groupe nommé (`role="group"`, `ariaLabel` obligatoire) : boutons accolés par défaut (coins et bordures partagés), en ligne ou en colonne (`orientation`), d'une même taille (`size`). Il accepte `uiButton` et `uiIconButton` (ces derniers deviennent carrés une fois accolés). Avec `[attached]="false"` les boutons sont simplement espacés ; `fill` leur donne la même largeur. Pour choisir une option parmi plusieurs, préférez `ui-segmented-control`.
 * @order 1
 */
@Component({
  selector: 'doc-button-group-example',
  imports: [UiButtonGroup, UiButton, UiIconButton],
  template: `
    <div class="col">
      <ui-button-group ariaLabel="Historique">
        <button uiButton variant="outline" icon="lucide:undo-2" (click)="log.set('Annuler')">Annuler</button>
        <button uiButton variant="outline" icon="lucide:redo-2" (click)="log.set('Rétablir')">Rétablir</button>
        <button uiButton variant="outline" icon="lucide:copy" (click)="log.set('Dupliquer')">Dupliquer</button>
      </ui-button-group>

      <ui-button-group ariaLabel="Publication">
        <button uiButton (click)="log.set('Publier')">Publier</button>
        <button uiIconButton variant="primary" icon="lucide:chevron-right" label="Autres options de publication" (click)="log.set('Options')"></button>
      </ui-button-group>

      <div class="row">
        <ui-button-group ariaLabel="Zoom" orientation="vertical" size="sm">
          <button uiIconButton variant="secondary" icon="lucide:plus" label="Zoom avant" (click)="log.set('Zoom avant')"></button>
          <button uiIconButton variant="secondary" icon="lucide:minus" label="Zoom arrière" (click)="log.set('Zoom arrière')"></button>
        </ui-button-group>
        <ui-button-group ariaLabel="Mise en forme" size="sm">
          <button uiIconButton variant="secondary" icon="lucide:bold" label="Gras" (click)="log.set('Gras')"></button>
          <button uiIconButton variant="secondary" icon="lucide:italic" label="Italique" (click)="log.set('Italique')"></button>
          <button uiIconButton variant="secondary" icon="lucide:underline" label="Souligné" (click)="log.set('Souligné')"></button>
        </ui-button-group>
      </div>

      <ui-button-group ariaLabel="Décision" [attached]="false" fill>
        <button uiButton variant="success" (click)="log.set('Accepter')">Accepter</button>
        <button uiButton variant="secondary" (click)="log.set('Plus tard')">Plus tard</button>
        <button uiButton variant="danger" (click)="log.set('Refuser')">Refuser</button>
      </ui-button-group>
      <p class="state" role="status">{{ log() ? 'Action : ' + log() : 'Aucune action.' }}</p>
    </div>
  `,
  styles: `
    .col { display: flex; flex-direction: column; align-items: flex-start; gap: 1rem; max-width: 28rem; }
    .row { display: flex; align-items: flex-start; gap: 1rem; }
    .state { margin: 0; color: var(--ui-color-text-muted); font-size: 0.85rem; }
  `,
})
export class ButtonGroupExample {
  protected readonly log = signal('');
}
