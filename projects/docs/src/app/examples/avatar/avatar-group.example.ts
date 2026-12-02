import { Component } from '@angular/core';
import { UiAvatarGroup, UiAvatarUser } from 'ic-angular-uikit';

/**
 * Groupe d'avatars
 * `ui-avatar-group` superpose les avatars ; au-delà de `max`, un « +N » résume les autres (un seul dépassement est affiché plutôt qu'un « +1 »). Le groupe est lu en une phrase : « Participants (7) : Valkyrie, Orion, Nova et 4 autres » ; l'infobulle reprend la même phrase.
 * @order 2
 */
@Component({
  selector: 'doc-avatar-group-example',
  imports: [UiAvatarGroup],
  template: `
    <div class="col">
      <ui-avatar-group label="Participants" [users]="team" [max]="3" />
      <ui-avatar-group label="Auteurs" [users]="team.slice(0, 4)" [max]="3" size="sm" />
      <ui-avatar-group label="Escadrille" [users]="team" [max]="5" size="lg" />
    </div>
  `,
  styles: `.col { display: flex; flex-direction: column; align-items: flex-start; gap: 1rem; }`,
})
export class AvatarGroupExample {
  protected readonly team: UiAvatarUser[] = [
    { name: 'Valkyrie', src: 'demo/avatars/valkyrie.svg' },
    { name: 'Orion', src: 'demo/avatars/orion.svg' },
    { name: 'Nova', src: 'demo/avatars/nova.svg' },
    { name: 'Maximus' },
    { name: 'Ada Lovelace' },
    { name: 'Linus Torvalds' },
    { name: 'Grace Hopper' },
  ];
}
