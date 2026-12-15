import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  Directive,
  ElementRef,
  TemplateRef,
  ViewEncapsulation,
  afterNextRender,
  booleanAttribute,
  computed,
  contentChild,
  effect,
  inject,
  input,
  model,
  numberAttribute,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { UiButtonGroup } from '../button-group/button-group';
import { warnIfUnlabelled } from '../core/a11y';
import { uniqueId } from '../core/id';
import { ThemeService } from '../core/theme';
import { UiTone } from '../core/types';
import { UiIconButton } from '../icon-button/icon-button';
import { UiList, UiListItem } from '../list/list';
import { UiLoader } from '../loader/loader';
import { UiMapBasemap } from './map-basemaps';
import { UI_MAP_CONFIG, UiMapLibreModule } from './map-config';

/** Point d'intérêt. */
export interface UiMapMarker {
  id: string;
  /** Longitude (−180 à 180). */
  lng: number;
  /** Latitude (−90 à 90). */
  lat: number;
  /** Nom (nom accessible du marqueur, titre du panneau). */
  title: string;
  description?: string;
  /** Couleur du marqueur (défaut : `primary`). */
  tone?: UiTone;
}

/** Position de l'utilisateur. */
export interface UiMapPosition {
  lng: number;
  lat: number;
  /** Précision, en mètres. */
  accuracy: number;
  timestamp: number;
}

/** Vue courante. */
export interface UiMapView {
  center: [number, number];
  zoom: number;
  /** `[[ouest, sud], [est, nord]]`. */
  bounds: [[number, number], [number, number]];
}

/**
 * Contenu du panneau d'un point d'intérêt (sous le titre et la description).
 *
 * ```html
 * <ng-template uiMapPopup let-marker><a [href]="'/lieux/' + marker.id">Voir la fiche</a></ng-template>
 * ```
 */
@Directive({ selector: 'ng-template[uiMapPopup]' })
export class UiMapPopup {
  readonly template = inject<TemplateRef<{ $implicit: UiMapMarker }>>(TemplateRef);
}

const GEO_ERRORS: Record<number, string> = {
  1: 'Accès à votre position refusé : autorisez la localisation pour ce site dans votre navigateur.',
  2: 'Position introuvable : vérifiez que la localisation de l’appareil est activée.',
  3: 'Position non obtenue à temps : réessayez.',
};

/** Polygone (64 côtés) approchant un cercle de `radius` mètres autour d'un point (cercle de précision). */
export function circlePolygon(lng: number, lat: number, radius: number, steps = 64): [number, number][] {
  const coords: [number, number][] = [];
  const earth = 6378137;
  const dLat = (radius / earth) * (180 / Math.PI);
  const dLng = dLat / Math.max(0.01, Math.cos((lat * Math.PI) / 180));
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    coords.push([lng + dLng * Math.cos(a), lat + dLat * Math.sin(a)]);
  }
  return coords;
}

/** Distance lisible (« 12 m », « 1,4 km »). */
function distanceText(meters: number): string {
  return meters < 1000 ? `${Math.round(meters)} m` : `${new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 1 }).format(meters / 1000)} km`;
}

/** Coordonnées lisibles (« 48,8566° N, 2,3522° E »). */
export function formatCoordinates(lng: number, lat: number): string {
  const f = new Intl.NumberFormat('fr-FR', { minimumFractionDigits: 4, maximumFractionDigits: 4 });
  return `${f.format(Math.abs(lat))}° ${lat >= 0 ? 'N' : 'S'}, ${f.format(Math.abs(lng))}° ${lng >= 0 ? 'E' : 'O'}`;
}

/**
 * Carte interactive (MapLibre GL JS) compatible OpenStreetMap (tuiles raster) et [Atlas](https://map.imperiumclan.fr)
 * (tuiles vectorielles, styles clair et sombre suivant le thème) : points d'intérêt, position courante, commandes de
 * zoom.
 *
 * - **Points d'intérêt** (`markers`) : boutons focalisables, panneau au clic (titre, description, coordonnées,
 *   contenu `ng-template uiMapPopup`), sélection `[(selected)]`, cadrage automatique (`fitMarkers`) ; `mapClick`
 *   donne les coordonnées d'un clic pour en ajouter.
 * - **Position courante** (`locate`) : bouton « Ma position » (et suivi continu avec `trackLocation`) : point et
 *   cercle de précision. La position reste dans le navigateur (aucun envoi) ; elle exige HTTPS et la permission
 *   `geolocation`.
 * - **Accessibilité** : carte nommée (`ariaLabel`), déplacement aux flèches et zoom avec + / − une fois la carte
 *   focalisée, liste des points (`showList`) comme alternative, textes de MapLibre en français.
 *
 * MapLibre est fourni par l'application et chargé à la demande : `provideUiMap({ loader: () => import('maplibre-gl') })`.
 * CSP : `worker-src 'self'`, `img-src … blob:`, `connect-src` vers les serveurs de tuiles ; avec Trusted Types,
 * `installUiMapWorkerPolicy()` (voir la page de la documentation).
 *
 * ```html
 * <ui-map ariaLabel="Lieux du clan" [markers]="lieux" fitMarkers showList (mapClick)="ajouter($event)" />
 * ```
 * @slot ng-template[uiMapPopup] - Contenu supplémentaire du panneau d'un point (contexte `let-marker`).
 * @cssprop --ui-map-height - Hauteur de la carte (défaut : `height`, 24rem).
 * @category Affichage
 */
@Component({
  selector: 'ui-map',
  imports: [NgTemplateOutlet, UiButtonGroup, UiIconButton, UiList, UiListItem, UiLoader],
  changeDetection: ChangeDetectionStrategy.OnPush,
  // Les marqueurs sont créés hors du gabarit (éléments confiés à MapLibre) : styles préfixés « ui-map » non encapsulés.
  encapsulation: ViewEncapsulation.None,
  host: { class: 'ui-map', '(keydown.escape)': 'closePopup(true)' },
  templateUrl: './map.html',
  styleUrl: './map.css',
})
export class UiMap {
  /** Nom accessible de la carte (obligatoire). */
  readonly ariaLabel = input.required<string>();
  /** Fond de carte (défaut : celui de `provideUiMap`, OpenStreetMap sinon). */
  readonly basemap = input<UiMapBasemap>();
  /** Centre initial `[longitude, latitude]`. */
  readonly center = input<[number, number]>([2.45, 46.6]);
  readonly zoom = input(5, { transform: (v: unknown) => numberAttribute(v, 5) });
  readonly minZoom = input(0, { transform: (v: unknown) => numberAttribute(v, 0) });
  readonly maxZoom = input(19, { transform: (v: unknown) => numberAttribute(v, 19) });
  /** Hauteur (CSS). */
  readonly height = input('24rem');
  /** Points d'intérêt. */
  readonly markers = input<readonly UiMapMarker[]>([]);
  /** Point sélectionné (panneau ouvert), par identifiant. */
  readonly selected = model<string | null>(null);
  /** Cadre la carte sur les points d'intérêt (au chargement et quand ils changent). */
  readonly fitMarkers = input(false, { transform: booleanAttribute });
  /** Bouton « Ma position ». */
  readonly locate = input(true, { transform: booleanAttribute });
  /** Suit la position en continu une fois localisé. */
  readonly trackLocation = input(false, { transform: booleanAttribute });
  /** Variante sombre du fond de carte quand le thème est sombre. */
  readonly followTheme = input(true, { transform: booleanAttribute });
  /** Molette sans Ctrl et glisser à un doigt ignorés (évite de piéger le défilement de la page). */
  readonly cooperativeGestures = input(true, { transform: booleanAttribute });
  /** Liste des points sous la carte (alternative accessible, navigation au clic). */
  readonly showList = input(false, { transform: booleanAttribute });
  /** Titre de la liste des points. */
  readonly listLabel = input('Points d’intérêt');

  /** Clic sur la carte (hors marqueur) : coordonnées. */
  readonly mapClick = output<{ lng: number; lat: number }>();
  /** Point d'intérêt activé. */
  readonly markerClick = output<UiMapMarker>();
  /** Vue modifiée (fin de déplacement ou de zoom). */
  readonly viewChange = output<UiMapView>();
  /** Position de l'utilisateur obtenue (ou mise à jour en suivi). */
  readonly locationFound = output<UiMapPosition>();
  /** Échec de la localisation (message en français). */
  readonly locationError = output<string>();
  /** Carte prête (instance MapLibre). */
  readonly ready = output<unknown>();

  private readonly config = inject(UI_MAP_CONFIG);
  private readonly theme = inject(ThemeService);
  private readonly host = inject(ElementRef<HTMLElement>).nativeElement as HTMLElement;
  private readonly containerRef = viewChild.required<ElementRef<HTMLElement>>('container');
  protected readonly popupTemplate = contentChild(UiMapPopup);
  protected readonly baseId = uniqueId('ui-map');
  protected readonly status = signal<'loading' | 'ready' | 'error'>('loading');
  protected readonly errorMessage = signal('');
  /** Avertissement non bloquant (fond de carte refusé…). */
  protected readonly warning = signal('');
  protected readonly locating = signal(false);
  protected readonly position = signal<UiMapPosition | null>(null);
  protected readonly announcement = signal('');
  /** Position à l'écran du point sélectionné (panneau). */
  protected readonly popupAt = signal<{ x: number; y: number } | null>(null);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private map: any = null;
  private lib: UiMapLibreModule | null = null;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private readonly markerViews = new Map<string, { marker: any; element: HTMLButtonElement; data: UiMapMarker }>();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private meMarker: any = null;
  private watchId: number | null = null;
  private appliedStyle: unknown = null;

  /** Fond effectif (variante sombre selon le thème). */
  protected readonly activeBasemap = computed<UiMapBasemap>(() => {
    const base: UiMapBasemap = this.basemap() ?? this.config.basemap ?? { id: 'none', label: '', style: { version: 8, sources: {}, layers: [] }, attribution: [] };
    return this.followTheme() && this.theme.isDark() && base.dark ? base.dark : base;
  });
  protected readonly selectedMarker = computed(() => this.markers().find((m) => m.id === this.selected()) ?? null);
  protected readonly positionText = computed(() => {
    const p = this.position();
    return p ? `${formatCoordinates(p.lng, p.lat)} (précision ± ${distanceText(p.accuracy)})` : '';
  });
  protected readonly helpId = `${this.baseId}-help`;
  protected readonly popupId = `${this.baseId}-popup`;
  protected readonly formatCoordinates = formatCoordinates;

  constructor() {
    warnIfUnlabelled('ui-map', () => !!this.ariaLabel());
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => void this.init());
    destroyRef.onDestroy(() => {
      if (this.watchId !== null) this.host.ownerDocument.defaultView?.navigator.geolocation?.clearWatch(this.watchId);
      this.map?.remove();
      this.map = null;
    });

    // Points d'intérêt : création / mise à jour / suppression des marqueurs.
    effect(() => {
      const markers = this.markers();
      const ready = this.status() === 'ready';
      const selected = this.selected();
      untracked(() => {
        if (!ready) return;
        this.syncMarkers(markers, selected);
        this.updatePopup();
      });
    });
    // Cadrage sur les points.
    effect(() => {
      const markers = this.markers();
      if (this.status() !== 'ready' || !this.fitMarkers()) return;
      untracked(() => this.fitToMarkers(markers, false));
    });
    // Fond de carte (thème clair / sombre, changement de fond).
    effect(() => {
      const style = this.activeBasemap().style;
      if (this.status() !== 'ready' || style === this.appliedStyle) return;
      untracked(() => {
        this.appliedStyle = style;
        this.map?.setStyle(style);
      });
    });
    // Centre / zoom modifiés par l'application après le chargement.
    let first = true;
    effect(() => {
      const center = this.center();
      const zoom = this.zoom();
      if (this.status() !== 'ready') return;
      if (first) {
        first = false;
        return;
      }
      untracked(() => this.map?.easeTo({ center, zoom }));
    });
  }

  private async init(): Promise<void> {
    try {
      const lib = await this.config.loader();
      if (this.config.workerUrl && lib.setWorkerUrl) lib.setWorkerUrl(new URL(this.config.workerUrl, this.host.ownerDocument.baseURI).href);
      this.lib = lib;
      const basemap = this.activeBasemap();
      this.appliedStyle = basemap.style;
      this.map = new lib.Map({
        container: this.containerRef().nativeElement,
        style: basemap.style,
        center: this.center(),
        zoom: this.zoom(),
        minZoom: this.minZoom(),
        maxZoom: this.maxZoom(),
        // Le contrôle d'attribution écrit du HTML (refusé par Trusted Types) : attribution affichée par Angular.
        attributionControl: false,
        cooperativeGestures: this.cooperativeGestures(),
        keyboard: true,
        locale: {
          'Map.Title': this.ariaLabel(),
          'CooperativeGesturesHandler.WindowsHelpText': 'Ctrl + molette pour zoomer la carte',
          'CooperativeGesturesHandler.MacHelpText': '⌘ + molette pour zoomer la carte',
          'CooperativeGesturesHandler.MobileHelpText': 'Deux doigts pour déplacer la carte',
        },
      });
    } catch (error) {
      this.fail(error);
      return;
    }
    const map = this.map;
    // Canevas : région nommée et focalisable créée par MapLibre ; on y rattache l'aide clavier.
    const canvas: HTMLElement | undefined = map.getCanvas?.();
    canvas?.setAttribute('aria-describedby', this.helpId);
    map.on('load', () => {
      this.status.set('ready');
      this.restoreAccuracyLayer();
      if (this.fitMarkers()) this.fitToMarkers(this.markers(), true);
      this.ready.emit(map);
    });
    map.on('style.load', () => this.restoreAccuracyLayer());
    map.on('move', () => this.updatePopup());
    map.on('moveend', () => {
      const c = map.getCenter();
      const b = map.getBounds();
      this.viewChange.emit({
        center: [c.lng, c.lat],
        zoom: map.getZoom(),
        bounds: [
          [b.getWest(), b.getSouth()],
          [b.getEast(), b.getNorth()],
        ],
      });
    });
    map.on('click', (event: { lngLat: { lng: number; lat: number } }) => {
      if (this.selected()) this.closePopup(false);
      this.mapClick.emit({ lng: event.lngLat.lng, lat: event.lngLat.lat });
    });
    map.on('error', (event: { error?: { status?: number; message?: string } }) => {
      const status = event.error?.status;
      if (status === 401 || status === 403) {
        this.warning.set('Fond de carte refusé par le serveur de tuiles : vérifiez la clé d’accès et les origines autorisées.');
      } else if (status && status >= 500) {
        this.warning.set('Serveur de tuiles indisponible.');
      }
    });
  }

  private fail(error: unknown): void {
    const message = error instanceof Error ? error.message : String(error);
    this.errorMessage.set(
      /webgl|gpu|context/i.test(message)
        ? 'Carte indisponible : ce navigateur ne permet pas l’affichage WebGL.'
        : /MapLibre non fourni/.test(message)
          ? message
          : 'Carte indisponible : chargement impossible.',
    );
    this.status.set('error');
  }

  // ---------------------------------------------------------------- Points d'intérêt

  private markerElement(data: UiMapMarker): HTMLButtonElement {
    const doc = this.host.ownerDocument;
    const button = doc.createElement('button');
    button.type = 'button';
    button.className = 'ui-map__marker';
    button.setAttribute('aria-controls', this.popupId);
    const svg = doc.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 24 32');
    svg.setAttribute('aria-hidden', 'true');
    const pin = doc.createElementNS('http://www.w3.org/2000/svg', 'path');
    pin.setAttribute('d', 'M12 0C5.4 0 0 5.3 0 11.9 0 20.8 12 32 12 32s12-11.2 12-20.1C24 5.3 18.6 0 12 0z');
    pin.setAttribute('class', 'ui-map__marker-pin');
    const dot = doc.createElementNS('http://www.w3.org/2000/svg', 'circle');
    dot.setAttribute('cx', '12');
    dot.setAttribute('cy', '12');
    dot.setAttribute('r', '4.5');
    dot.setAttribute('class', 'ui-map__marker-dot');
    svg.append(pin, dot);
    button.append(svg);
    button.addEventListener('click', (event) => {
      event.stopPropagation();
      // MapLibre empêche le focus au clic de souris : on le donne, pour qu'Échap le rende ensuite au marqueur.
      button.focus();
      const current = this.markerViews.get(data.id)?.data ?? data;
      this.select(current, false);
    });
    return button;
  }

  private syncMarkers(markers: readonly UiMapMarker[], selected: string | null): void {
    const lib = this.lib;
    if (!lib || !this.map) return;
    const ids = new Set(markers.map((m) => m.id));
    for (const [id, view] of this.markerViews) {
      if (!ids.has(id)) {
        view.marker.remove();
        this.markerViews.delete(id);
      }
    }
    for (const data of markers) {
      if (!Number.isFinite(data.lng) || !Number.isFinite(data.lat)) continue;
      let view = this.markerViews.get(data.id);
      if (!view) {
        const element = this.markerElement(data);
        const marker = new lib.Marker({ element, anchor: 'bottom' }).setLngLat([data.lng, data.lat]).addTo(this.map);
        view = { marker, element, data };
        this.markerViews.set(data.id, view);
      } else {
        view.marker.setLngLat([data.lng, data.lat]);
        view.data = data;
      }
      view.element.setAttribute('aria-label', data.title);
      view.element.setAttribute('title', data.title);
      view.element.setAttribute('aria-expanded', String(data.id === selected));
      view.element.dataset['tone'] = data.tone ?? 'primary';
      view.element.classList.toggle('ui-map__marker--selected', data.id === selected);
    }
  }

  /** Sélectionne un point : panneau ouvert, carte recentrée si demandé. */
  select(marker: UiMapMarker, fly = true): void {
    this.selected.set(marker.id);
    this.markerClick.emit(marker);
    this.announcement.set(`${marker.title} : ${marker.description ?? formatCoordinates(marker.lng, marker.lat)}.`);
    if (fly) this.map?.flyTo({ center: [marker.lng, marker.lat], zoom: Math.max(this.map.getZoom(), 13) });
    this.updatePopup();
  }

  /** Ferme le panneau ; le focus revient au marqueur. */
  closePopup(restoreFocus = true): void {
    const id = this.selected();
    if (!id) return;
    this.selected.set(null);
    this.popupAt.set(null);
    if (restoreFocus) this.markerViews.get(id)?.element.focus();
  }

  private updatePopup(): void {
    const marker = this.selectedMarker();
    if (!marker || !this.map) {
      this.popupAt.set(null);
      return;
    }
    const p = this.map.project([marker.lng, marker.lat]);
    this.popupAt.set({ x: p.x, y: p.y });
  }

  private fitToMarkers(markers: readonly UiMapMarker[], instant: boolean): void {
    const lib = this.lib;
    const valid = markers.filter((m) => Number.isFinite(m.lng) && Number.isFinite(m.lat));
    if (!lib || !this.map || !valid.length) return;
    if (valid.length === 1) {
      this.map[instant ? 'jumpTo' : 'easeTo']({ center: [valid[0].lng, valid[0].lat], zoom: Math.max(this.zoom(), 12) });
      return;
    }
    const bounds = new lib.LngLatBounds();
    for (const m of valid) bounds.extend([m.lng, m.lat]);
    this.map.fitBounds(bounds, { padding: 56, maxZoom: 14, duration: instant ? 0 : 600 });
  }

  /** Recadre sur tous les points d'intérêt. */
  showAll(): void {
    this.fitToMarkers(this.markers(), false);
  }

  zoomIn(): void {
    this.map?.zoomIn();
  }

  zoomOut(): void {
    this.map?.zoomOut();
  }

  // ---------------------------------------------------------------- Position courante

  /** Demande la position de l'utilisateur (permission du navigateur), puis la montre sur la carte. */
  locateMe(): void {
    const geo = this.host.ownerDocument.defaultView?.navigator.geolocation;
    if (!geo) {
      this.locationFailed('Géolocalisation indisponible dans ce navigateur.');
      return;
    }
    this.locating.set(true);
    this.announcement.set('Recherche de votre position…');
    const options: PositionOptions = { enableHighAccuracy: true, timeout: 15000, maximumAge: 30000 };
    let first = true;
    const onSuccess = (pos: GeolocationPosition) => {
      this.locating.set(false);
      const position: UiMapPosition = { lng: pos.coords.longitude, lat: pos.coords.latitude, accuracy: pos.coords.accuracy, timestamp: pos.timestamp };
      this.position.set(position);
      this.showPosition(position, first);
      if (first) this.announcement.set(`Votre position : ${this.positionText()}.`);
      first = false;
      this.locationFound.emit(position);
    };
    const onError = (err: GeolocationPositionError) => {
      this.locating.set(false);
      this.locationFailed(GEO_ERRORS[err.code] ?? 'Position indisponible.');
    };
    if (this.trackLocation()) {
      if (this.watchId !== null) geo.clearWatch(this.watchId);
      this.watchId = geo.watchPosition(onSuccess, onError, options);
    } else {
      geo.getCurrentPosition(onSuccess, onError, options);
    }
  }

  private locationFailed(message: string): void {
    this.warning.set(message);
    this.announcement.set(message);
    this.locationError.emit(message);
  }

  private showPosition(position: UiMapPosition, fly: boolean): void {
    const lib = this.lib;
    if (!lib || !this.map) return;
    if (!this.meMarker) {
      const el = this.host.ownerDocument.createElement('div');
      el.className = 'ui-map__me';
      el.setAttribute('role', 'img');
      this.meMarker = new lib.Marker({ element: el, anchor: 'center' }).setLngLat([position.lng, position.lat]).addTo(this.map);
    }
    this.meMarker.setLngLat([position.lng, position.lat]);
    this.meMarker.getElement?.().setAttribute('aria-label', `Votre position, précision ± ${distanceText(position.accuracy)}`);
    this.restoreAccuracyLayer();
    if (fly) this.map.flyTo({ center: [position.lng, position.lat], zoom: Math.max(this.map.getZoom(), position.accuracy > 2000 ? 11 : 15) });
  }

  /** Cercle de précision (source GeoJSON) ; recréé après un changement de style. */
  private restoreAccuracyLayer(): void {
    const map = this.map;
    const position = this.position();
    if (!map || !position || !map.isStyleLoaded?.()) return;
    const data = { type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates: [circlePolygon(position.lng, position.lat, position.accuracy)] } };
    const source = map.getSource('ui-map-accuracy');
    if (source) {
      source.setData(data);
      return;
    }
    const color = getComputedStyle(this.host).getPropertyValue('--ui-color-primary').trim() || '#2563eb';
    map.addSource('ui-map-accuracy', { type: 'geojson', data });
    map.addLayer({ id: 'ui-map-accuracy-fill', type: 'fill', source: 'ui-map-accuracy', paint: { 'fill-color': color, 'fill-opacity': 0.12 } });
    map.addLayer({ id: 'ui-map-accuracy-line', type: 'line', source: 'ui-map-accuracy', paint: { 'line-color': color, 'line-width': 1.5, 'line-opacity': 0.6 } });
  }

  protected onListClick(value: unknown): void {
    const marker = this.markers().find((m) => m.id === value);
    if (marker) this.select(marker, true);
  }
}
