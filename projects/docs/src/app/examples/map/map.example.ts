import { Component, signal } from '@angular/core';
import { UiButton, UiMap, UiMapPopup } from 'ic-angular-uikit';
import { CLAN_PLACES } from './places';

/**
 * Points d'intérêt et position courante
 * Les points (`markers` : `lng`, `lat`, `title`, `description`, `tone`) sont des boutons : au clic (ou Entrée), un panneau donne le titre, la description, les coordonnées et votre contenu (`ng-template uiMapPopup`) ; Échap le ferme. `fitMarkers` cadre la carte sur les points, `showList` ajoute leur liste (alternative accessible). « Ma position » demande l'autorisation du navigateur, puis affiche votre position et son cercle de précision — elle reste dans votre navigateur. La molette n'agit qu'avec Ctrl (⌘ sur Mac) pour ne pas piéger le défilement de la page. Fond : celui de `provideUiMap` (ici OpenStreetMap, ou Atlas une fois configuré).
 * @order 1
 */
@Component({
  selector: 'doc-map-example',
  imports: [UiMap, UiMapPopup, UiButton],
  template: `
    <ui-map ariaLabel="Lieux du clan Imperium" height="26rem" [markers]="places" [(selected)]="selected" fitMarkers showList listLabel="Lieux du clan">
      <ng-template uiMapPopup let-place>
        <button uiButton size="sm" variant="secondary" (click)="joined.set(place.title)">Je participe</button>
      </ng-template>
    </ui-map>
    <p class="state" role="status">
      {{ joined() ? 'Inscription : ' + joined() : selected() ? 'Lieu sélectionné : ' + selected() : 'Aucun lieu sélectionné.' }}
    </p>
  `,
  styles: `.state { margin: 0.75rem 0 0; color: var(--ui-color-text-muted); font-size: 0.85rem; }`,
})
export class MapExample {
  protected readonly places = CLAN_PLACES;
  protected readonly selected = signal<string | null>(null);
  protected readonly joined = signal('');
}
