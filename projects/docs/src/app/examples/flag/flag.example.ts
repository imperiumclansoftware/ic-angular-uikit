import { Component } from '@angular/core';
import { UiFlag } from 'ic-angular-uikit';

/**
 * Formes, tailles et drapeaux particuliers
 * `code` : code ISO du pays (insensible à la casse), ou une entité gérée par flag-icons (`eu`, `un`, `gb-eng`, `gb-sct`, `es-ct`…). `shape` : `rect` (4:3), `square` ou `round` ; la hauteur suit la taille du texte, ou `size`. Le drapeau est une image nommée par le pays ; `decorative` le masque aux lecteurs d'écran quand le nom est écrit à côté, `tooltip` ajoute une infobulle.
 * @order 1
 */
@Component({
  selector: 'doc-flag-example',
  imports: [UiFlag],
  template: `
    <div class="row big">
      @for (code of codes; track code) {
        <ui-flag [code]="code" tooltip />
      }
    </div>
    <div class="row">
      <ui-flag code="FR" size="2.5rem" />
      <ui-flag code="FR" shape="square" size="2.5rem" />
      <ui-flag code="FR" shape="round" size="2.5rem" />
      <ui-flag code="BR" shape="round" size="2.5rem" />
      <ui-flag code="JP" shape="round" size="2.5rem" />
    </div>
    <div class="row">
      @for (code of special; track code.code) {
        <span class="named"><ui-flag [code]="code.code" decorative /> {{ code.label }}</span>
      }
    </div>
  `,
  styles: `
    .row { display: flex; flex-wrap: wrap; align-items: center; gap: 0.75rem; margin-bottom: 1.25rem; }
    .big { font-size: 1.75rem; }
    .named { display: inline-flex; align-items: center; gap: 0.4rem; font-size: 0.875rem; }
  `,
})
export class FlagExample {
  protected readonly codes = ['FR', 'BE', 'CH', 'CA', 'LU', 'DE', 'IT', 'ES', 'GB', 'US', 'JP', 'KR', 'BR', 'MA', 'SN', 'NP'];
  protected readonly special = [
    { code: 'eu', label: 'Union européenne' },
    { code: 'un', label: 'Nations unies' },
    { code: 'gb-eng', label: 'Angleterre' },
    { code: 'gb-sct', label: 'Écosse' },
    { code: 'es-ct', label: 'Catalogne' },
  ];
}
