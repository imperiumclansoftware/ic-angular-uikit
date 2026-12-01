import { Component } from '@angular/core';
import { UiIconButton } from 'ic-angular-uikit';

/**
 * Variantes, tailles et formes
 * `uiIconButton` se pose sur un `<button>` (ou un `<a>`) : le `label` obligatoire devient le nom accessible et l'infobulle. Fantôme par défaut (barres d'outils, en-têtes de carte), ou `primary`, `secondary`, `outline`, `success`, `warning`, `danger` ; rond (`circle`) ou carré (`square`) ; `sm` (32 px), `md` (40 px), `lg` (48 px). `loading` remplace l'icône par le loader de l'application.
 * @order 1
 */
@Component({
  selector: 'doc-icon-buttons-example',
  imports: [UiIconButton],
  template: `
    <div class="row">
      @for (v of variants; track v) {
        <button uiIconButton icon="lucide:pencil" [label]="'Modifier (' + v + ')'" [variant]="v"></button>
      }
    </div>
    <div class="row">
      <button uiIconButton icon="lucide:settings" label="Réglages" size="sm" variant="outline"></button>
      <button uiIconButton icon="lucide:settings" label="Réglages" variant="outline"></button>
      <button uiIconButton icon="lucide:settings" label="Réglages" size="lg" variant="outline"></button>
      <span class="sep"></span>
      <button uiIconButton icon="lucide:copy" label="Copier" shape="square" variant="secondary"></button>
      <button uiIconButton icon="lucide:trash-2" label="Supprimer" shape="square" variant="danger"></button>
      <button uiIconButton icon="lucide:upload" label="Envoi en cours" variant="primary" loading></button>
      <button uiIconButton icon="lucide:lock" label="Verrouillé" disabled></button>
      <a uiIconButton icon="lucide:house" label="Accueil" href="#" variant="outline"></a>
    </div>
  `,
  styles: `.row { display: flex; flex-wrap: wrap; align-items: center; gap: 0.75rem; } .row + .row { margin-top: 1rem; } .sep { width: 1px; height: 2rem; background: var(--ui-color-border); }`,
})
export class IconButtonsExample {
  protected readonly variants = ['ghost', 'primary', 'secondary', 'outline', 'success', 'warning', 'danger'] as const;
}
