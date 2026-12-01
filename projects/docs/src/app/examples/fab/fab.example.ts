import { Component } from '@angular/core';
import { UiFab } from 'ic-angular-uikit';

/**
 * Bouton d'action flottant
 * L'action principale de l'écran, dans un coin : rond (`label` comme nom accessible et infobulle) ou étendu (`extended`, libellé visible). Ici, dans un écran simulé (`contained`) : faites défiler la liste, le FAB étendu se réduit à son icône (`collapseOnScroll`) puis revient en remontant. Dans une application, sans `contained`, il est fixé à la fenêtre (zones de sécurité des téléphones comprises). Tailles `sm`, `md`, `lg` ; styles `primary`, `secondary`, `surface`.
 * @order 1
 */
@Component({
  selector: 'doc-fab-example',
  imports: [UiFab],
  template: `
    <div class="screens">
      <div class="phone" role="region" aria-label="Écran simulé : boîte de réception">
        <div class="list" tabindex="0" role="region" aria-label="Messages">
          @for (i of messages; track i) {
            <p class="msg"><strong>Message {{ i }}</strong><br />Aperçu du contenu du message…</p>
          }
        </div>
        <button uiFab icon="lucide:pencil" label="Rédiger" extended collapseOnScroll contained></button>
      </div>
      <div class="phone phone--plain" role="region" aria-label="Écran simulé : tailles et styles">
        <div class="sizes">
          <button uiFab icon="lucide:plus" label="Ajouter (petit)" size="sm" position="static"></button>
          <button uiFab icon="lucide:plus" label="Ajouter" position="static"></button>
          <button uiFab icon="lucide:plus" label="Ajouter (grand)" size="lg" position="static"></button>
          <button uiFab icon="lucide:share-2" label="Partager" variant="secondary" position="static"></button>
          <button uiFab icon="lucide:heart" label="Aimer" variant="surface" position="static"></button>
        </div>
        <button uiFab icon="lucide:search" label="Rechercher" variant="surface" size="sm" position="top-end" contained></button>
        <button uiFab icon="lucide:plus" label="Nouvelle tâche" contained></button>
      </div>
    </div>
  `,
  styles: `
    .screens { display: flex; flex-wrap: wrap; gap: 1.5rem; }
    .phone { position: relative; width: 20rem; height: 26rem; overflow: hidden; border: 1px solid var(--ui-color-border); border-radius: 1.5rem; background: var(--ui-color-bg); }
    .list { height: 100%; overflow-y: auto; padding: 0.5rem 1rem 5rem; box-sizing: border-box; }
    .list:focus-visible { outline: 2px solid var(--ui-color-focus-ring); outline-offset: -2px; }
    .msg { margin: 0; padding: 0.75rem 0; border-bottom: 1px solid var(--ui-color-border); font-size: 0.875rem; }
    .sizes { display: flex; flex-wrap: wrap; align-items: center; gap: 1rem; padding: 4rem 1.5rem; }
  `,
})
export class FabExample {
  protected readonly messages = Array.from({ length: 20 }, (_, i) => i + 1);
}
