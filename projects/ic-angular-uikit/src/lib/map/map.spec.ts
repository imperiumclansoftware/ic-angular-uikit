import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ThemeService, provideUiKit } from '../core/theme';
import { UiMap, UiMapMarker, circlePolygon, formatCoordinates } from './map';
import { atlasBasemap, osmBasemap } from './map-basemaps';
import { UiMapLibreModule, installUiMapWorkerPolicy, provideUiMap } from './map-config';

function must<T>(value: T | null | undefined): T {
  if (value === null || value === undefined) throw new Error('Élément attendu absent');
  return value;
}

type Handler = (event?: unknown) => void;

/** Faux MapLibre (jsdom n'a pas WebGL) : enregistre les appels utiles. */
class FakeMap {
  static last: FakeMap | null = null;
  handlers = new Map<string, Handler[]>();
  calls: string[] = [];
  style: unknown;
  zoom: number;
  sources = new Map<string, { setData: (d: unknown) => void }>();
  constructor(public options: { container: HTMLElement; style: unknown; zoom: number; center: [number, number] }) {
    this.style = options.style;
    this.zoom = options.zoom;
    FakeMap.last = this;
  }
  on(type: string, handler: Handler): void {
    this.handlers.set(type, [...(this.handlers.get(type) ?? []), handler]);
  }
  fire(type: string, event?: unknown): void {
    for (const h of this.handlers.get(type) ?? []) h(event);
  }
  setStyle(style: unknown): void {
    this.style = style;
    this.calls.push('setStyle');
  }
  flyTo(o: unknown): void {
    this.calls.push('flyTo ' + JSON.stringify(o));
  }
  easeTo(o: unknown): void {
    this.calls.push('easeTo ' + JSON.stringify(o));
  }
  jumpTo(o: unknown): void {
    this.calls.push('jumpTo ' + JSON.stringify(o));
  }
  fitBounds(b: FakeBounds): void {
    this.calls.push('fitBounds ' + b.points.length);
  }
  zoomIn(): void {
    this.calls.push('zoomIn');
  }
  zoomOut(): void {
    this.calls.push('zoomOut');
  }
  getZoom(): number {
    return this.zoom;
  }
  getCenter() {
    return { lng: 2, lat: 46 };
  }
  getBounds() {
    return { getWest: () => 0, getSouth: () => 44, getEast: () => 4, getNorth: () => 48 };
  }
  project([lng, lat]: [number, number]) {
    return { x: lng * 10, y: lat * 10 };
  }
  isStyleLoaded(): boolean {
    return true;
  }
  getSource(id: string) {
    return this.sources.get(id);
  }
  addSource(id: string): void {
    this.sources.set(id, { setData: () => this.calls.push('setData') });
    this.calls.push('addSource ' + id);
  }
  addLayer(layer: { id: string }): void {
    this.calls.push('addLayer ' + layer.id);
  }
  remove(): void {
    this.calls.push('remove');
  }
}
class FakeMarker {
  static all: FakeMarker[] = [];
  lngLat: [number, number] = [0, 0];
  removed = false;
  constructor(public options: { element: HTMLElement }) {
    FakeMarker.all.push(this);
  }
  setLngLat(p: [number, number]) {
    this.lngLat = p;
    return this;
  }
  addTo(map: FakeMap) {
    map.options.container.appendChild(this.options.element);
    return this;
  }
  getElement() {
    return this.options.element;
  }
  remove() {
    this.removed = true;
    this.options.element.remove();
  }
}
class FakeBounds {
  points: unknown[] = [];
  extend(p: unknown) {
    this.points.push(p);
    return this;
  }
}
const fakeModule: UiMapLibreModule = { Map: FakeMap, Marker: FakeMarker, LngLatBounds: FakeBounds, setWorkerUrl: (url) => (workerUrl = url) };
let workerUrl = '';

@Component({
  imports: [UiMap],
  template: `<ui-map ariaLabel="Lieux du clan" [markers]="markers()" [(selected)]="selected" showList fitMarkers (mapClick)="clicks.push($event)" (locationError)="errors.push($event)" />`,
})
class Host {
  markers = signal<UiMapMarker[]>([
    { id: 'qg', lng: 2.35, lat: 48.85, title: 'QG', description: 'Quartier général' },
    { id: 'lan', lng: 4.83, lat: 45.76, title: 'LAN de Lyon', tone: 'danger' },
  ]);
  selected = signal<string | null>(null);
  clicks: { lng: number; lat: number }[] = [];
  errors: string[] = [];
}

describe('Fonds de carte et utilitaires', () => {
  it('OpenStreetMap : style raster et attribution', () => {
    const osm = osmBasemap();
    expect(JSON.stringify(osm.style)).toContain('https://tile.openstreetmap.org/{z}/{x}/{y}.png');
    expect(osm.attribution[0].text).toBe('© contributeurs OpenStreetMap');
  });

  it('Atlas : URL du style, clé, langue, variante sombre', () => {
    const atlas = atlasBasemap({ url: 'https://map.imperiumclan.fr/', tileset: 'france', key: 'cle_de_test_0123456789' });
    expect(atlas.style).toBe('https://map.imperiumclan.fr/styles/bright/france.json?lang=fr&key=cle_de_test_0123456789');
    expect(atlas.dark?.style).toBe('https://map.imperiumclan.fr/styles/dark-matter/france.json?lang=fr&key=cle_de_test_0123456789');
    expect(atlasBasemap({ url: 'https://a.b', tileset: 't', darkStyle: null }).dark).toBeUndefined();
  });

  it('cercle de précision, coordonnées lisibles, politique Trusted Types limitée au worker', () => {
    const ring = circlePolygon(2, 48, 100, 8);
    expect(ring.length).toBe(9);
    expect(ring[0]).toEqual(ring[8]);
    expect(formatCoordinates(2.3522, 48.8566)).toBe('48,8566° N, 2,3522° E');
    expect(formatCoordinates(-73.9857, 40.7484)).toBe('40,7484° N, 73,9857° O');
    let rule: ((input: string) => string | null) | undefined;
    const fakeDoc = {
      baseURI: 'https://site.fr/app/',
      defaultView: { trustedTypes: { createPolicy: (_: string, r: { createScriptURL: (i: string) => string | null }) => (rule = r.createScriptURL) } },
    } as unknown as Document;
    expect(installUiMapWorkerPolicy('maplibre/maplibre-gl-worker.mjs', fakeDoc)).toBe(true);
    expect(must(rule)('https://site.fr/app/maplibre/maplibre-gl-worker.mjs?v=6')).toBe('https://site.fr/app/maplibre/maplibre-gl-worker.mjs?v=6');
    expect(must(rule)('https://evil.example/x.js')).toBeNull();
  });
});

describe('UiMap', () => {
  async function setup(loader: () => Promise<UiMapLibreModule> = () => Promise.resolve(fakeModule)) {
    FakeMarker.all = [];
    TestBed.configureTestingModule({
      providers: [
        provideUiKit({ storageKey: null, defaultTheme: 'light' }),
        provideUiMap({ loader, workerUrl: 'maplibre/maplibre-gl-worker.mjs', basemap: atlasBasemap({ url: 'https://atlas.test', tileset: 'fr' }) }),
      ],
    });
    const fixture = TestBed.createComponent(Host);
    document.body.appendChild(fixture.nativeElement);
    const settle = async () => {
      for (let i = 0; i < 3; i++) {
        fixture.detectChanges();
        await fixture.whenStable();
        await new Promise((r) => setTimeout(r));
      }
      fixture.detectChanges();
    };
    await settle();
    return { fixture, host: fixture.componentInstance, el: fixture.nativeElement as HTMLElement, settle };
  }

  afterEach(() => document.querySelectorAll('body > div[ng-version], body > [id^="root"]').forEach((n) => n.remove()));

  it('chargement : worker, style Atlas, carte nommée, attribution ; marqueurs boutons après « load »', async () => {
    const { el, settle } = await setup();
    const map = must(FakeMap.last);
    expect(workerUrl).toMatch(/maplibre\/maplibre-gl-worker\.mjs$/);
    expect(map.style).toBe('https://atlas.test/styles/bright/fr.json?lang=fr');
    expect((map.options as unknown as { attributionControl: boolean }).attributionControl).toBe(false);
    expect((map.options as unknown as { locale: Record<string, string> }).locale['Map.Title']).toBe('Lieux du clan');
    expect(el.querySelector('.ui-map__attribution')?.textContent).toContain('© contributeurs OpenStreetMap');
    map.fire('load');
    await settle();
    const markers = Array.from(el.querySelectorAll<HTMLButtonElement>('button.ui-map__marker'));
    expect(markers.map((m) => m.getAttribute('aria-label'))).toEqual(['QG', 'LAN de Lyon']);
    expect(markers[1].dataset['tone']).toBe('danger');
    expect(map.calls).toContain('fitBounds 2');
  });

  it('clic sur un marqueur : panneau, sélection ; Échap ferme et rend le focus ; clic carte → coordonnées', async () => {
    const { el, host, settle } = await setup();
    const map = must(FakeMap.last);
    map.fire('load');
    await settle();
    const qg = must(el.querySelector<HTMLButtonElement>('button.ui-map__marker'));
    qg.click();
    await settle();
    expect(host.selected()).toBe('qg');
    expect(qg.getAttribute('aria-expanded')).toBe('true');
    const popup = must(el.querySelector<HTMLElement>('.ui-map__popup'));
    expect(popup.textContent).toContain('Quartier général');
    expect(popup.textContent).toContain('48,8500° N, 2,3500° E');
    expect(popup.style.left).toBe('23.5px');
    el.querySelector('ui-map')?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await settle();
    expect(host.selected()).toBeNull();
    expect(document.activeElement).toBe(qg);
    map.fire('click', { lngLat: { lng: 3, lat: 47 } });
    expect(host.clicks).toEqual([{ lng: 3, lat: 47 }]);
  });

  it('liste des points : sélection et vol vers le point ; point retiré → marqueur supprimé', async () => {
    const { el, host, settle } = await setup();
    const map = must(FakeMap.last);
    map.fire('load');
    await settle();
    must(Array.from(el.querySelectorAll<HTMLButtonElement>('.ui-map__list button')).find((b) => b.textContent?.includes('LAN'))).click();
    await settle();
    expect(host.selected()).toBe('lan');
    expect(map.calls.some((c) => c.startsWith('flyTo'))).toBe(true);
    host.markers.set(host.markers().slice(0, 1));
    await settle();
    expect(el.querySelectorAll('button.ui-map__marker').length).toBe(1);
  });

  it('commandes : zoom ; thème sombre → style sombre d’Atlas', async () => {
    const { el, settle } = await setup();
    const map = must(FakeMap.last);
    map.fire('load');
    await settle();
    must(el.querySelector<HTMLButtonElement>('[aria-label="Zoom avant"]')).click();
    expect(map.calls).toContain('zoomIn');
    TestBed.inject(ThemeService).setTheme('dark');
    await settle();
    expect(map.style).toBe('https://atlas.test/styles/dark-matter/fr.json?lang=fr');
  });

  it('ma position : point, cercle de précision ; refus → message en français', async () => {
    const { el, host, settle } = await setup();
    const map = must(FakeMap.last);
    map.fire('load');
    await settle();
    const geo = navigator as unknown as { geolocation?: unknown };
    const original = geo.geolocation;
    Object.defineProperty(navigator, 'geolocation', {
      configurable: true,
      value: { getCurrentPosition: (ok: (p: unknown) => void) => ok({ coords: { longitude: 2.3, latitude: 48.8, accuracy: 35 }, timestamp: 1 }) },
    });
    must(el.querySelector<HTMLButtonElement>('[aria-label="Ma position"]')).click();
    await settle();
    expect(el.querySelector('.ui-map__me')?.getAttribute('aria-label')).toBe('Votre position, précision ± 35 m');
    expect(map.calls).toContain('addLayer ui-map-accuracy-fill');
    expect(el.querySelector('.ui-map__position')?.textContent).toContain('48,8000° N, 2,3000° E');
    Object.defineProperty(navigator, 'geolocation', {
      configurable: true,
      value: { getCurrentPosition: (_: unknown, ko: (e: unknown) => void) => ko({ code: 1 }) },
    });
    must(el.querySelector<HTMLButtonElement>('[aria-label="Ma position"]')).click();
    await settle();
    expect(host.errors[0]).toContain('Accès à votre position refusé');
    expect(el.querySelector('.ui-map__warning')?.textContent).toContain('Accès à votre position refusé');
    Object.defineProperty(navigator, 'geolocation', { configurable: true, value: original });
  });

  it('MapLibre absent : message explicite', async () => {
    const { el } = await setup(() => Promise.reject(new Error('MapLibre non fourni : ajoutez provideUiMap(...)')));
    expect(el.querySelector('.ui-map__overlay--error')?.textContent).toContain('MapLibre non fourni');
  });
});
