/** Mention d'attribution d'un fond de carte (texte, lien facultatif). */
export interface UiMapAttribution {
  text: string;
  href?: string;
}

/** Fond de carte : style MapLibre (adresse ou objet), attribution, variante sombre facultative. */
export interface UiMapBasemap {
  id: string;
  label: string;
  /** Adresse d'un style MapLibre, ou style complet. */
  style: string | Record<string, unknown>;
  /** Mentions obligatoires, affichées sous la carte (le contrôle de MapLibre écrit du HTML : désactivé). */
  attribution: readonly UiMapAttribution[];
  /** Variante utilisée quand le thème de l'application est sombre (`followTheme`). */
  dark?: UiMapBasemap;
}

const OSM_ATTRIBUTION: UiMapAttribution[] = [{ text: '© contributeurs OpenStreetMap', href: 'https://www.openstreetmap.org/copyright' }];

/**
 * Tuiles raster OpenStreetMap (`tile.openstreetmap.org` par défaut). Respectez la politique d'usage de la fondation
 * OpenStreetMap : attribution visible, pas d'usage intensif (au-delà, hébergez vos tuiles, par exemple avec Atlas).
 * CSP : `connect-src https://tile.openstreetmap.org` (ou votre serveur de tuiles).
 */
export function osmBasemap(options: { tiles?: readonly string[]; attribution?: readonly UiMapAttribution[]; maxzoom?: number } = {}): UiMapBasemap {
  return {
    id: 'osm',
    label: 'OpenStreetMap',
    attribution: options.attribution ?? OSM_ATTRIBUTION,
    style: {
      version: 8,
      sources: {
        osm: {
          type: 'raster',
          tiles: [...(options.tiles ?? ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'])],
          tileSize: 256,
          maxzoom: options.maxzoom ?? 19,
        },
      },
      layers: [{ id: 'osm', type: 'raster', source: 'osm' }],
    },
  };
}

/** Styles fournis par Atlas. */
export type UiAtlasStyle = 'bright' | 'positron' | 'dark-matter';

/** Réglages d'un fond Atlas. */
export interface UiAtlasBasemapOptions {
  /** Adresse publique du serveur Atlas (ex. `https://map.imperiumclan.fr`). */
  url: string;
  /** Jeu de tuiles (identifiant affiché dans la console Atlas). */
  tileset: string;
  /** Style clair (défaut : `bright`). */
  style?: UiAtlasStyle;
  /** Style sombre suivi avec le thème (défaut : `dark-matter` ; `null` : pas de variante sombre). */
  darkStyle?: UiAtlasStyle | null;
  /** Clé d'accès d'un jeu protégé. Restreignez-la à vos origines dans la console Atlas : elle est visible du navigateur. */
  key?: string;
  /** Langue des noms (défaut : `fr`). */
  lang?: string;
}

/**
 * Fond de carte vectoriel servi par un serveur [Atlas](https://map.imperiumclan.fr) (tuiles OpenMapTiles, styles
 * MapLibre `bright`, `positron`, `dark-matter`). CSP : `connect-src <adresse Atlas>`.
 */
export function atlasBasemap(options: UiAtlasBasemapOptions): UiMapBasemap {
  const base = options.url.replace(/\/+$/, '');
  const tileset = encodeURIComponent(options.tileset);
  const query = (style: UiAtlasStyle) => {
    const params = new URLSearchParams();
    params.set('lang', options.lang ?? 'fr');
    if (options.key) params.set('key', options.key);
    return `${base}/styles/${style}/${tileset}.json?${params.toString()}`;
  };
  const attribution: UiMapAttribution[] = [
    { text: '© OpenMapTiles', href: 'https://openmaptiles.org/' },
    { text: '© contributeurs OpenStreetMap', href: 'https://www.openstreetmap.org/copyright' },
  ];
  const style = options.style ?? 'bright';
  const darkStyle = options.darkStyle === undefined ? 'dark-matter' : options.darkStyle;
  return {
    id: `atlas-${options.tileset}-${style}`,
    label: `Atlas (${style})`,
    style: query(style),
    attribution,
    dark: darkStyle && darkStyle !== style ? { id: `atlas-${options.tileset}-${darkStyle}`, label: `Atlas (${darkStyle})`, style: query(darkStyle), attribution } : undefined,
  };
}

/** Fond de carte à partir de l'adresse d'un style MapLibre quelconque. */
export function styleUrlBasemap(url: string, attribution: readonly UiMapAttribution[], label = 'Carte'): UiMapBasemap {
  return { id: url, label, style: url, attribution };
}
