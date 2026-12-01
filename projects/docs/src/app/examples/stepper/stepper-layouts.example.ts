import { Component, signal } from '@angular/core';
import { UiButton, UiStep, UiStepper, UiStepperNext, UiStepperPrevious } from 'ic-angular-uikit';

/**
 * Vertical, titres dessous et indicateur seul
 * `orientation="vertical"` place le contenu sous chaque titre (pratique sur mobile ou pour de longues étapes). `labelPosition="bottom"` centre les titres sous les pastilles ; `headerOnly` n'affiche que l'indicateur de progression (suivi de commande…), piloté par `[selectedIndex]`. Les étapes acceptent une `icon`, une `description`, et `error` (booléen ou message) ou `completed` pour forcer leur état.
 * @order 2
 */
@Component({
  selector: 'doc-stepper-layouts-example',
  imports: [UiStepper, UiStep, UiStepperNext, UiStepperPrevious, UiButton],
  template: `
    <h3 class="sub">Vertical</h3>
    <ui-stepper orientation="vertical" ariaLabel="Organiser un événement">
      <ui-step label="Date et lieu" description="Quand et où">
        <p>Choisissez la date et le serveur.</p>
        <button uiButton size="sm" uiStepperNext>Continuer</button>
      </ui-step>
      <ui-step label="Invitations" description="Membres et groupes">
        <p>Invitez les membres ou des branches entières.</p>
        <div class="actions">
          <button uiButton size="sm" variant="secondary" uiStepperPrevious>Retour</button>
          <button uiButton size="sm" uiStepperNext>Continuer</button>
        </div>
      </ui-step>
      <ui-step label="Publication" error="Bannière manquante">
        <p>Ajoutez une bannière avant de publier.</p>
        <button uiButton size="sm" variant="secondary" uiStepperPrevious>Retour</button>
      </ui-step>
    </ui-stepper>

    <h3 class="sub">Suivi de commande (indicateur seul, titres dessous)</h3>
    <ui-stepper headerOnly labelPosition="bottom" ariaLabel="Suivi de commande" [selectedIndex]="status()">
      <ui-step label="Commandée" icon="lucide:shopping-cart" description="28 nov." />
      <ui-step label="Préparée" icon="lucide:package" description="29 nov." />
      <ui-step label="Expédiée" icon="lucide:arrow-right" />
      <ui-step label="Livrée" icon="lucide:house" />
    </ui-stepper>
    <div class="actions">
      <button uiButton size="sm" variant="secondary" [disabled]="status() === 0" (click)="status.set(status() - 1)">Étape précédente</button>
      <button uiButton size="sm" variant="secondary" [disabled]="status() === 3" (click)="status.set(status() + 1)">Étape suivante</button>
    </div>
  `,
  styles: `
    .sub { margin: 0 0 0.75rem; font-size: 0.875rem; }
    .sub:not(:first-child) { margin-top: 2rem; }
    .actions { display: flex; gap: 0.5rem; margin-top: 1rem; }
    p { margin: 0 0 0.75rem; }
  `,
})
export class StepperLayoutsExample {
  protected readonly status = signal(1);
}
