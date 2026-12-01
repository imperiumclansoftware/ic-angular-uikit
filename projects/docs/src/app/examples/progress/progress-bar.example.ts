import { Component, DestroyRef, inject, signal } from '@angular/core';
import { UiButton, UiProgress } from 'ic-angular-uikit';

/**
 * Barres : simple, rayée, tampon, indéterminée
 * `value` de `min` (0) à `max` (100). `striped` / `animated` ajoutent des rayures ; `buffer` montre ce qui est déjà chargé (vidéo) ; `value` à `null` rend la barre indéterminée (durée inconnue). `valueInside` place la valeur dans la barre (taille `lg`). `announceStep` annonce l'avancement aux lecteurs d'écran par paliers (ici tous les 25 %) puis la fin. Avec « moins d'animations », les mouvements continus deviennent une pulsation douce.
 * @order 1
 */
@Component({
  selector: 'doc-progress-bar-example',
  imports: [UiProgress, UiButton],
  template: `
    <div class="ex-stack">
      <ui-progress label="Envoi de la vidéo" [value]="upload()" striped [animated]="running()" [announceStep]="25" [hint]="upload() >= 100 ? 'Terminé' : 'clip-tournoi.mp4 — 248 Mo'" />
      <div class="row">
        <button uiButton size="sm" (click)="start()" [disabled]="running()">{{ upload() >= 100 ? 'Recommencer' : 'Démarrer' }}</button>
      </div>
      <ui-progress label="Lecture" [value]="35" [buffer]="62" size="sm" />
      <ui-progress label="Synchronisation" [value]="null" hint="Durée inconnue" />
      <ui-progress label="Stockage utilisé" [value]="7.4" [max]="10" format="value" unit="Go" size="lg" valueInside />
      <ui-progress label="Quota" hideLabel [value]="92" tone="danger" />
    </div>
  `,
  styles: `.row { display: flex; gap: 0.5rem; }`,
})
export class ProgressBarExample {
  protected readonly upload = signal(0);
  protected readonly running = signal(false);
  private timer: ReturnType<typeof setInterval> | undefined;

  constructor() {
    inject(DestroyRef).onDestroy(() => clearInterval(this.timer));
  }

  protected start(): void {
    this.upload.set(0);
    this.running.set(true);
    clearInterval(this.timer);
    this.timer = setInterval(() => {
      const next = Math.min(100, this.upload() + 4);
      this.upload.set(next);
      if (next >= 100) {
        clearInterval(this.timer);
        this.running.set(false);
      }
    }, 150);
  }
}
