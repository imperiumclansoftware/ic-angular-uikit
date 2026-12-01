import { JsonPipe } from '@angular/common';
import { Component, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { UiButton, UiCheckbox, UiStep, UiStepContent, UiStepper, UiStepperNext, UiStepperPrevious, UiTextField } from 'ic-angular-uikit';

/**
 * Assistant avec formulaire (linéaire)
 * Chaque étape reçoit son `FormGroup` (`stepControl`) ; avec `linear`, « Suivant » n'avance que si l'étape est valide, sinon les erreurs s'affichent et le focus va au premier champ invalide. L'en-tête montre les étapes terminées (coche) ou à corriger ; une étape terminée se rouvre d'un clic. À chaque changement, le focus passe sur le titre de l'étape et la progression est annoncée. `optional` marque une étape facultative ; `ng-template uiStepContent` crée un contenu seulement quand l'étape s'affiche.
 * @order 1
 */
@Component({
  selector: 'doc-stepper-form-example',
  imports: [ReactiveFormsModule, JsonPipe, UiStepper, UiStep, UiStepContent, UiStepperNext, UiStepperPrevious, UiButton, UiTextField, UiCheckbox],
  template: `
    @if (!sent()) {
      <ui-stepper #stepper linear ariaLabel="Inscription au clan" (completedAll)="sent.set(true)">
        <ui-step label="Compte" description="Identifiants" [stepControl]="account">
          <div class="fields" [formGroup]="account">
            <ui-text-field formControlName="pseudo" label="Pseudo" />
            <ui-text-field formControlName="email" label="E-mail" type="email" autocomplete="email" />
          </div>
          <div class="actions">
            <button uiButton uiStepperNext>Suivant</button>
          </div>
        </ui-step>
        <ui-step label="Branche" [stepControl]="branch">
          <div class="fields" [formGroup]="branch">
            <ui-text-field formControlName="game" label="Jeu principal" />
          </div>
          <div class="actions">
            <button uiButton variant="secondary" uiStepperPrevious>Précédent</button>
            <button uiButton uiStepperNext>Suivant</button>
          </div>
        </ui-step>
        <ui-step label="Présentation" optional>
          <div class="fields" [formGroup]="about">
            <ui-text-field formControlName="bio" label="Quelques mots sur vous" />
          </div>
          <div class="actions">
            <button uiButton variant="secondary" uiStepperPrevious>Précédent</button>
            <button uiButton uiStepperNext>Suivant</button>
          </div>
        </ui-step>
        <ui-step label="Confirmation" [stepControl]="terms">
          <ng-template uiStepContent>
            <pre>{{ summary() | json }}</pre>
          </ng-template>
          <div class="fields" [formGroup]="terms">
            <ui-checkbox formControlName="accepted">J'accepte la charte du clan</ui-checkbox>
          </div>
          <div class="actions">
            <button uiButton variant="secondary" uiStepperPrevious>Précédent</button>
            <button uiButton uiStepperNext>Envoyer</button>
          </div>
        </ui-step>
      </ui-stepper>
    } @else {
      <p>Demande envoyée. <button uiButton variant="ghost" (click)="restart()">Recommencer</button></p>
    }
  `,
  styles: `
    .fields { display: grid; gap: 1rem; max-width: 22rem; }
    .actions { display: flex; gap: 0.5rem; margin-top: 1.25rem; }
    pre { font-size: 0.8rem; }
  `,
})
export class StepperFormExample {
  protected readonly sent = signal(false);
  protected readonly account = new FormGroup({
    pseudo: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.minLength(3)] }),
    email: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.email] }),
  });
  protected readonly branch = new FormGroup({ game: new FormControl('', { nonNullable: true, validators: Validators.required }) });
  protected readonly about = new FormGroup({ bio: new FormControl('', { nonNullable: true }) });
  protected readonly terms = new FormGroup({ accepted: new FormControl(false, { nonNullable: true, validators: Validators.requiredTrue }) });

  protected summary() {
    return { ...this.account.getRawValue(), ...this.branch.getRawValue(), ...this.about.getRawValue() };
  }

  protected restart(): void {
    for (const form of [this.account, this.branch, this.about, this.terms]) form.reset();
    this.sent.set(false);
  }
}
