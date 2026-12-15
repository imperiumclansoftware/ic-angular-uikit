import { bootstrapApplication } from '@angular/platform-browser';
import { installUiMapWorkerPolicy } from 'ic-angular-uikit';
import { appConfig } from './app/app.config';
import { App } from './app/app';
import { MAPLIBRE_WORKER } from './app/map-config';

// Trusted Types : seul le worker MapLibre servi par le site peut être chargé par URL (CSP « trusted-types … default »).
installUiMapWorkerPolicy(MAPLIBRE_WORKER);

bootstrapApplication(App, appConfig).catch((err) => console.error(err));
