import { Component, signal } from '@angular/core';
import { UiIconButton } from 'ic-angular-uikit';

/**
 * Bascules, compteurs et barre d'outils
 * `[(pressed)]` en fait un bouton bascule (`aria-pressed`) : fond et contour changent, pas seulement la couleur, et `iconPressed` peut changer l'icône (étoile pleine). `badge` affiche un compteur (« 99+ » au-delà) ou une pastille (`true`) ; il est ajouté au nom accessible (« Notifications, 4 »).
 * @order 2
 */
@Component({
  selector: 'doc-icon-button-toggles-example',
  imports: [UiIconButton],
  template: `
    <div class="bar" role="toolbar" aria-label="Mise en forme (démo)">
      <button uiIconButton icon="lucide:bold" label="Gras" shape="square" [(pressed)]="bold"></button>
      <button uiIconButton icon="lucide:italic" label="Italique" shape="square" [(pressed)]="italic"></button>
      <button uiIconButton icon="lucide:underline" label="Souligné" shape="square" [(pressed)]="underline"></button>
    </div>
    <div class="row">
      <button uiIconButton icon="far:star" iconPressed="fas:star" label="Favori" [(pressed)]="favorite"></button>
      <button uiIconButton icon="lucide:heart" label="J’aime" [(pressed)]="liked"></button>
      <button uiIconButton icon="lucide:bell" label="Notifications" [badge]="notifications()" (click)="notifications.set(0)"></button>
      <button uiIconButton icon="lucide:mail" label="Messages" [badge]="128"></button>
      <button uiIconButton icon="lucide:message-square" label="Discussion" [badge]="true"></button>
    </div>
    <p class="state">Favori : {{ favorite() ? 'oui' : 'non' }} · gras : {{ bold() ? 'oui' : 'non' }} · notifications : {{ notifications() }}</p>
  `,
  styles: `.bar { display: inline-flex; gap: 2px; padding: 2px; border: 1px solid var(--ui-color-border); border-radius: var(--ui-radius-md); } .row { display: flex; gap: 1rem; margin-top: 1rem; } .state { color: var(--ui-color-text-muted); font-size: 0.875rem; }`,
})
export class IconButtonTogglesExample {
  protected readonly bold = signal(true);
  protected readonly italic = signal(false);
  protected readonly underline = signal(false);
  protected readonly favorite = signal(false);
  protected readonly liked = signal(true);
  protected readonly notifications = signal(4);
}
