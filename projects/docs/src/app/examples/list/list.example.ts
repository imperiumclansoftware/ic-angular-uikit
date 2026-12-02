import { Component, signal } from '@angular/core';
import { UiAvatar, UiAvatarStatus, UiBadge, UiIconButton, UiList, UiListEnd, UiListItem, UiListStart } from 'ic-angular-uikit';

interface Member {
  id: number;
  name: string;
  role: string;
  avatar?: string;
  status: UiAvatarStatus;
  lastSeen: string;
  branch: string;
}

/**
 * Liste de membres et liste d'actions
 * `ui-list-item` affiche `title`, `description` et `meta` ; `[uiListStart]` reçoit un avatar ou une icône, `[uiListEnd]` des badges ou des boutons. En mode `static`, les boutons de fin de ligne restent utilisables. En mode `action`, chaque ligne est un bouton (`itemClick`) ou un lien (`href`) sur toute sa surface, les actions de fin restant cliquables à part. `divided` ajoute des séparateurs, `density="compact"` resserre les lignes.
 * @order 1
 */
@Component({
  selector: 'doc-list-example',
  imports: [UiList, UiListItem, UiListStart, UiListEnd, UiAvatar, UiBadge, UiIconButton],
  template: `
    <div class="cols">
      <section>
        <h3 class="sub">Membres (statique)</h3>
        <ui-list ariaLabel="Membres" divided>
          @for (m of members; track m.id) {
            <ui-list-item [title]="m.name" [description]="m.role" [meta]="m.lastSeen">
              <ui-avatar uiListStart decorative [name]="m.name" [src]="m.avatar" [status]="m.status" />
              <button uiListEnd uiIconButton icon="lucide:mail" size="sm" [label]="'Écrire à ' + m.name"></button>
            </ui-list-item>
          }
        </ui-list>
      </section>
      <section>
        <h3 class="sub">Ouvrir un profil (action)</h3>
        <ui-list mode="action" ariaLabel="Profils" (itemClick)="opened.set($event)">
          @for (m of members; track m.id) {
            <ui-list-item [value]="m.name" [title]="m.name" [description]="m.branch">
              <ui-avatar uiListStart decorative size="sm" [name]="m.name" [src]="m.avatar" />
              <ui-badge uiListEnd>{{ m.branch }}</ui-badge>
            </ui-list-item>
          }
          <ui-list-item title="Documentation du clan" description="Lien (href)" href="#">
            <svg uiListStart class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5z" /><path d="M4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5" /></svg>
          </ui-list-item>
        </ui-list>
        <p class="state" role="status">{{ opened() ? 'Profil ouvert : ' + opened() : 'Aucun profil ouvert.' }}</p>
      </section>
    </div>
  `,
  styles: `
    .cols { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 20rem), 1fr)); gap: 1.5rem; }
    .sub { margin: 0 0 0.5rem; font-size: 0.875rem; }
    .icon { width: 1.5rem; height: 1.5rem; color: var(--ui-color-text-muted); }
    .state { margin: 0.5rem 0 0; color: var(--ui-color-text-muted); font-size: 0.8rem; }
  `,
})
export class ListExample {
  protected readonly opened = signal<unknown>(null);
  protected readonly members: Member[] = [
    { id: 1, name: 'Valkyrie', role: 'Cheffe d’escadrille', avatar: 'demo/avatars/valkyrie.svg', status: 'online', lastSeen: 'en ligne', branch: 'Joueurs' },
    { id: 2, name: 'Orion', role: 'Développeur', avatar: 'demo/avatars/orion.svg', status: 'away', lastSeen: 'il y a 5 min', branch: 'Dev' },
    { id: 3, name: 'Nova', role: 'Communication', avatar: 'demo/avatars/nova.svg', status: 'busy', lastSeen: 'en réunion', branch: 'Com' },
    { id: 4, name: 'Maximus Decimus', role: 'Réalisateur', status: 'offline', lastSeen: 'hier', branch: 'Ciné' },
  ];
}
