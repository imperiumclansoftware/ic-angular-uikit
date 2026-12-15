import { UiMapBasemap, atlasBasemap, osmBasemap } from 'ic-angular-uikit';

/** Worker MapLibre copié par le build (angular.json → assets), relatif à <base href>. */
export const MAPLIBRE_WORKER = 'maplibre/maplibre-gl-worker.mjs';

/**
 * Serveur Atlas d'Imperium Clan. La clé n'est pas un secret : elle est visible du navigateur. Elle doit être
 * restreinte, dans la console Atlas, aux origines du site de documentation. Vide : exemples Atlas désactivés.
 */
export const ATLAS = {
  url: 'https://map.imperiumclan.fr',
  tileset: 'europe',
  key: 'atl_a5qdA9AJN64v6smz9zL88GX1g-XQ9VT4IZWcdyXx_DU',
};

/** Fond Atlas (s'il est configuré). */
export const ATLAS_BASEMAP: UiMapBasemap | null = ATLAS.tileset ? atlasBasemap({ url: ATLAS.url, tileset: ATLAS.tileset, key: ATLAS.key || undefined }) : null;

/** Fond par défaut du site : Atlas s'il est configuré, sinon OpenStreetMap. */
export const DOC_BASEMAP: UiMapBasemap = ATLAS_BASEMAP ?? osmBasemap();
