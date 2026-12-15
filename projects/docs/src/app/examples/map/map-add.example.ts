import { Component, signal } from '@angular/core';
import { UiButton, UiMap, UiMapMarker, UiMapPosition, formatCoordinates } from 'ic-angular-uikit';

/**
 * Ajouter des points d'intérêt
 * `mapClick` donne les coordonnées d'un clic sur la carte : ici, chaque clic ajoute un point, aussitôt sélectionné. `locationFound` donne votre position (ici, le bouton « Ajouter ma position » l'enregistre comme point). La liste des points se met à jour avec la carte.
 * @order 2
 */
@Component({
  selector: 'doc-map-add-example',
  imports: [UiMap, UiButton],
  template: `
    <ui-map
      ariaLabel="Carte des points ajoutés"
      height="22rem"
      [center]="[2.35, 48.86]"
      [zoom]="11"
      [markers]="points()"
      [(selected)]="selected"
      showList
      listLabel="Points ajoutés"
      (mapClick)="add($event.lng, $event.lat, 'Point ' + (points().length + 1))"
      (locationFound)="position.set($event)"
    />
    <div class="actions">
      <button uiButton size="sm" variant="secondary" [disabled]="!position()" (click)="addPosition()">Ajouter ma position</button>
      <button uiButton size="sm" variant="ghost" [disabled]="!points().length" (click)="points.set([]); selected.set(null)">Tout effacer</button>
    </div>
  `,
  styles: `.actions { display: flex; flex-wrap: wrap; gap: 0.5rem; margin-top: 0.75rem; }`,
})
export class MapAddExample {
  protected readonly points = signal<UiMapMarker[]>([]);
  protected readonly selected = signal<string | null>(null);
  protected readonly position = signal<UiMapPosition | null>(null);
  private counter = 0;

  protected add(lng: number, lat: number, title: string, tone: UiMapMarker['tone'] = 'primary'): void {
    const id = `p${++this.counter}`;
    this.points.update((list) => [...list, { id, lng, lat, title, description: `Ajouté au clic — ${formatCoordinates(lng, lat)}`, tone }]);
    this.selected.set(id);
  }

  protected addPosition(): void {
    const p = this.position();
    if (p) this.add(p.lng, p.lat, 'Ma position', 'success');
  }
}
