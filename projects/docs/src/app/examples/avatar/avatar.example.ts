import { Component } from '@angular/core';
import { UiAvatar, UiAvatarSize } from 'ic-angular-uikit';

/**
 * Photo, initiales, statut
 * Avec `src`, la photo ; sinon (ou si elle ne se charge pas : dernier exemple) les initiales sur une teinte dérivée du nom — un même utilisateur garde toujours la même couleur. Sans nom, une icône. `status` ajoute une pastille de présence, de forme différente selon le statut et lue par les lecteurs d'écran (« Valkyrie, en ligne »). Tailles `xs` à `xl` (24 à 80 px), formes `circle`, `rounded`, `square`.
 * @order 1
 */
@Component({
  selector: 'doc-avatar-example',
  imports: [UiAvatar],
  template: `
    <div class="row">
      @for (size of sizes; track size) {
        <ui-avatar name="Valkyrie" src="demo/avatars/valkyrie.svg" [size]="size" tooltip />
      }
    </div>
    <div class="row">
      @for (name of names; track name) {
        <ui-avatar [name]="name" size="lg" tooltip />
      }
      <ui-avatar size="lg" />
      <ui-avatar name="Image introuvable" src="demo/avatars/absent.svg" size="lg" tooltip />
    </div>
    <div class="row">
      <ui-avatar name="Valkyrie" src="demo/avatars/valkyrie.svg" size="lg" status="online" />
      <ui-avatar name="Orion" src="demo/avatars/orion.svg" size="lg" status="away" />
      <ui-avatar name="Nova" src="demo/avatars/nova.svg" size="lg" status="busy" />
      <ui-avatar name="Maximus Decimus" size="lg" status="offline" />
      <ui-avatar name="Orion" src="demo/avatars/orion.svg" size="lg" shape="rounded" />
      <ui-avatar name="Clan Imperium" size="lg" shape="square" />
    </div>
  `,
  styles: `.row { display: flex; flex-wrap: wrap; align-items: center; gap: 0.75rem; margin-bottom: 1.25rem; }`,
})
export class AvatarExample {
  protected readonly sizes: UiAvatarSize[] = ['xs', 'sm', 'md', 'lg', 'xl'];
  protected readonly names = ['Ada Lovelace', 'Linus Torvalds', 'Grace Hopper', 'Alan Turing', 'Margaret Hamilton', 'Élodie Martin'];
}
