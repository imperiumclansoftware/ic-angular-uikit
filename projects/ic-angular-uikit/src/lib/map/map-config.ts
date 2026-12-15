import { InjectionToken, Provider } from '@angular/core';
import { UiMapBasemap, osmBasemap } from './map-basemaps';

/**
 * Module MapLibre GL JS tel que `ui-map` l'utilise (sous-ensemble de `import('maplibre-gl')`) : la librairie ne
 * dépend pas de MapLibre, c'est l'application qui le fournit (`provideUiMap({ loader: () => import('maplibre-gl') })`).
 */
export interface UiMapLibreModule {
  // Constructeurs de MapLibre : signatures volontairement souples (pas de dépendance aux types de maplibre-gl).
  /* eslint-disable @typescript-eslint/no-explicit-any */
  Map: new (options: any) => any;
  Marker: new (options?: any) => any;
  LngLatBounds: new (sw?: any, ne?: any) => any;
  /* eslint-enable @typescript-eslint/no-explicit-any */
  setWorkerUrl?: (url: string) => void;
}

/** Configuration des cartes. */
export interface UiMapConfig {
  /** Charge MapLibre à la demande (~1 Mo, chargé seulement quand une carte s'affiche). */
  loader: () => Promise<UiMapLibreModule>;
  /** Adresse du worker MapLibre servi par l'application (copie de `maplibre-gl-worker.mjs`), relative à `<base href>`. */
  workerUrl?: string;
  /** Fond de carte par défaut (défaut : OpenStreetMap). */
  basemap?: UiMapBasemap;
}

/** Configuration effective des cartes. */
export const UI_MAP_CONFIG = new InjectionToken<UiMapConfig>('UI_MAP_CONFIG', {
  providedIn: 'root',
  factory: () => ({
    loader: () => Promise.reject(new Error('MapLibre non fourni : ajoutez provideUiMap({ loader: () => import(\'maplibre-gl\') }).')),
    basemap: osmBasemap(),
  }),
});

/**
 * Déclare MapLibre et le fond de carte par défaut.
 *
 * ```ts
 * provideUiMap({
 *   loader: () => import('maplibre-gl'),
 *   workerUrl: 'maplibre/maplibre-gl-worker.mjs',
 *   basemap: atlasBasemap({ url: 'https://map.example.org', tileset: 'france', key: environment.atlasKey }),
 * })
 * ```
 */
export function provideUiMap(config: UiMapConfig): Provider {
  return { provide: UI_MAP_CONFIG, useValue: { basemap: osmBasemap(), ...config } };
}

interface TrustedTypePolicyFactoryLike {
  createPolicy(name: string, rules: { createScriptURL?: (input: string) => string | null }): unknown;
  defaultPolicy?: unknown;
}

/**
 * Trusted Types (`require-trusted-types-for 'script'`) : MapLibre démarre son worker avec `new Worker(url)` sur une
 * chaîne. Cette fonction crée une politique `default` qui n'accepte QUE l'adresse du worker (même origine, paramètres
 * ignorés) et refuse tout le reste ; HTML et scripts restent interdits. À appeler avant le démarrage de l'application,
 * avec la CSP `trusted-types angular angular#bundler default` et `worker-src 'self'`.
 */
export function installUiMapWorkerPolicy(workerUrl: string, doc: Document = document): boolean {
  const factory = (doc.defaultView as unknown as { trustedTypes?: TrustedTypePolicyFactoryLike } | null)?.trustedTypes;
  if (!factory || factory.defaultPolicy) return false;
  const allowed = new URL(workerUrl, doc.baseURI);
  allowed.search = '';
  factory.createPolicy('default', {
    createScriptURL: (input: string) => {
      const url = new URL(input, doc.baseURI);
      url.search = '';
      return url.href === allowed.href ? input : null;
    },
  });
  return true;
}
