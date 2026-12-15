import { InjectionToken, Signal } from '@angular/core';
import { UiSize } from '../core/types';

/** Réglages qu'un `ui-button-group` transmet à ses boutons. */
export interface UiButtonGroupContext {
  /** Boutons accolés (coins et bordures partagés). */
  attached: Signal<boolean>;
  orientation: Signal<'horizontal' | 'vertical'>;
  /** Taille imposée aux boutons (sinon la leur). */
  size: Signal<UiSize | undefined>;
  /** Boutons de même largeur, sur toute la largeur du groupe. */
  fill: Signal<boolean>;
}

/** Contexte du groupe de boutons parent (injecté par `uiButton` et `uiIconButton`). */
export const UI_BUTTON_GROUP = new InjectionToken<UiButtonGroupContext>('UI_BUTTON_GROUP');
