import { Component, computed, signal } from '@angular/core';
import { UiAlert, UiAtlasStyle, UiMap, UiSegment, UiSegmentedControl, atlasBasemap } from 'ic-angular-uikit';
import { ATLAS } from '../../map-config';
import { CLAN_PLACES } from './places';

/**
 * Fond Atlas (tuiles vectorielles)
 * `atlasBasemap({ url, tileset, style, key })` utilise un serveur Atlas : tuiles vectorielles OpenMapTiles, styles `bright`, `positron` et `dark-matter`, noms en français (`lang`). La variante sombre (`darkStyle`, `dark-matter` par défaut) suit le thème de l'application (`followTheme`). La clé d'un jeu protégé est visible du navigateur : restreignez-la aux origines de votre site dans la console Atlas. CSP : `connect-src` vers le serveur Atlas.
 * @order 3
 */
@Component({
  selector: 'doc-map-atlas-example',
  imports: [UiMap, UiSegmentedControl, UiSegment, UiAlert],
  template: `
    @if (configured) {
      <ui-segmented-control label="Style Atlas" size="sm" [(value)]="style">
        <ui-segment value="bright">Bright</ui-segment>
        <ui-segment value="positron">Positron</ui-segment>
        <ui-segment value="dark-matter">Dark Matter</ui-segment>
      </ui-segmented-control>
      <ui-map class="map" ariaLabel="Lieux du clan sur Atlas" height="24rem" [basemap]="basemap()" [followTheme]="false" [markers]="places" fitMarkers />
    } @else {
      <ui-alert tone="info" title="Atlas n'est pas encore configuré sur ce site">
        Renseignez le jeu de tuiles et la clé dans <code>projects/docs/src/app/map-config.ts</code>, et autorisez l'origine du site dans la console Atlas.
        En attendant, les autres cartes de cette page utilisent OpenStreetMap.
      </ui-alert>
    }
  `,
  styles: `.map { display: block; margin-top: 0.75rem; }`,
})
export class MapAtlasExample {
  protected readonly configured = !!ATLAS.tileset;
  protected readonly places = CLAN_PLACES;
  protected readonly style = signal<unknown>('bright');
  protected readonly basemap = computed(() => atlasBasemap({ url: ATLAS.url, tileset: ATLAS.tileset, key: ATLAS.key || undefined, style: this.style() as UiAtlasStyle, darkStyle: null }));
}
