import { ChangeDetectionStrategy, Component, booleanAttribute, input } from '@angular/core';
import { warnIfUnlabelled } from '../core/a11y';
import { UiSize } from '../core/types';
import { UI_BUTTON_GROUP, UiButtonGroupContext } from './button-group-context';

/**
 * Groupe de boutons liés (`role="group"`) : actions d'un même ensemble (zoom avant / arrière, alignement, bouton
 * principal + menu…). Boutons accolés par défaut (`attached`), ou simplement espacés ; en ligne ou en colonne ;
 * taille commune (`size`) et largeur pleine (`fill`). Fonctionne avec `uiButton` et `uiIconButton`.
 *
 * Nom accessible obligatoire (`ariaLabel`). Pour un choix entre options, préférez `ui-segmented-control` ; pour une
 * barre d'outils navigable aux flèches, `ui-toolbar`.
 *
 * ```html
 * <ui-button-group ariaLabel="Zoom">
 *   <button uiIconButton icon="lucide:plus" label="Zoom avant"></button>
 *   <button uiIconButton icon="lucide:minus" label="Zoom arrière"></button>
 * </ui-button-group>
 * ```
 * @slot default - Les boutons.
 * @category Actions
 */
@Component({
  selector: 'ui-button-group',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: UI_BUTTON_GROUP, useExisting: UiButtonGroup }],
  host: {
    role: 'group',
    '[class]': '"ui-button-group ui-button-group--" + orientation()',
    '[class.ui-button-group--attached]': 'attached()',
    '[class.ui-button-group--fill]': 'fill()',
    '[attr.aria-label]': 'ariaLabel() ?? null',
  },
  template: `<ng-content />`,
  styleUrl: './button-group.css',
})
export class UiButtonGroup implements UiButtonGroupContext {
  /** Nom accessible du groupe (« Mise en forme », « Zoom »…). */
  readonly ariaLabel = input<string>();
  /** Boutons accolés (défaut) ou espacés. */
  readonly attached = input(true, { transform: booleanAttribute });
  readonly orientation = input<'horizontal' | 'vertical'>('horizontal');
  /** Taille imposée à tous les boutons du groupe. */
  readonly size = input<UiSize>();
  /** Boutons de même largeur sur toute la largeur du groupe. */
  readonly fill = input(false, { transform: booleanAttribute });

  constructor() {
    warnIfUnlabelled('ui-button-group', () => !!this.ariaLabel());
  }
}
