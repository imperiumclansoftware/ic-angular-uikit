import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  Directive,
  ElementRef,
  Injector,
  TemplateRef,
  afterNextRender,
  booleanAttribute,
  computed,
  contentChild,
  contentChildren,
  forwardRef,
  inject,
  input,
  model,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { AbstractControl, FormArray, FormGroup } from '@angular/forms';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { map, merge, of, switchMap } from 'rxjs';
import { uniqueId } from '../core/id';
import { UiIcon } from '../icon/icon';

/** État affiché d'une étape. */
export type UiStepState = 'todo' | 'current' | 'done' | 'error';

/**
 * Contenu chargé paresseusement : créé seulement quand l'étape est affichée, avant le reste du contenu de l'étape.
 *
 * ```html
 * <ui-step label="Récapitulatif">
 *   <ng-template uiStepContent><app-summary /></ng-template>
 *   <button uiButton uiStepperNext>Confirmer</button>
 * </ui-step>
 * ```
 */
@Directive({ selector: 'ng-template[uiStepContent]' })
export class UiStepContent {
  readonly template = inject(TemplateRef);
}

/**
 * Une étape de `ui-stepper`.
 *
 * Avec `stepControl` (un `FormGroup` en général), l'étape est terminée quand le contrôle est valide, et en erreur
 * quand il est invalide après avoir été quitté ou touché. Sans contrôle, elle est terminée une fois franchie
 * (`completed` force l'état).
 *
 * @slot default - Contenu de l'étape.
 * @slot ng-template[uiStepContent] - Contenu paresseux, créé à l'affichage de l'étape, placé avant le reste du contenu
 *   (les boutons de navigation restent en dehors du modèle).
 */
@Component({
  selector: 'ui-step',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<ng-template #body><ng-content /></ng-template>`,
})
export class UiStep {
  /** Titre de l'étape. */
  readonly label = input.required<string>();
  /** Précision sous le titre. */
  readonly description = input<string>();
  /** Icône à la place du numéro (`préfixe:nom`). */
  readonly icon = input<string>();
  /** Étape facultative (mention « Facultatif » ; franchissable même invalide en mode linéaire). */
  readonly optional = input(false, { transform: booleanAttribute });
  /** Force l'état terminé (sinon déduit de `stepControl` ou du passage). */
  readonly completed = input<boolean | undefined, unknown>(undefined, { transform: (v: unknown) => (v === undefined ? undefined : booleanAttribute(v)) });
  /** Force l'état en erreur, avec un message facultatif (texte : affiché sous le titre). */
  readonly error = input<boolean | string>(false);
  /** Une étape terminée peut être rouverte (défaut : oui). */
  readonly editable = input(true, { transform: booleanAttribute });
  /** Contrôle de formulaire de l'étape (validité = étape terminée). */
  readonly stepControl = input<AbstractControl | null>(null);

  /** @internal */
  readonly lazyContent = contentChild(UiStepContent);
  /** @internal */
  readonly bodyTemplate = viewChild.required<TemplateRef<unknown>>('body');
  /** @internal L'utilisateur a quitté l'étape (ou tenté de la quitter). */
  readonly interacted = signal(false);

  /** @internal Validité suivie (statusChanges du contrôle). */
  readonly controlValid = toSignal(
    toObservable(this.stepControl).pipe(switchMap((c) => (c ? merge(of(null), c.statusChanges).pipe(map(() => c.valid)) : of(true)))),
    { initialValue: true },
  );

  /** @internal Terminée (forcée, contrôle valide et franchie, ou franchie). */
  readonly isCompleted = computed(() => {
    const forced = this.completed();
    if (forced !== undefined) return forced;
    return this.interacted() && (this.stepControl() ? this.controlValid() : true);
  });
  /** @internal En erreur. */
  readonly hasError = computed(() => !!this.error() || (this.interacted() && !!this.stepControl() && !this.controlValid()));
  /** @internal Message d'erreur visible. */
  readonly errorText = computed(() => (typeof this.error() === 'string' ? (this.error() as string) : this.hasError() ? 'À corriger' : ''));
}

/** Payload de `selectionChange`. */
export interface UiStepperSelectionChange {
  index: number;
  previousIndex: number;
  step: UiStep;
}

/**
 * Assistant en étapes (« stepper ») : un en-tête numéroté indique la progression (à faire, en cours, terminée, en
 * erreur) et le contenu de l'étape courante s'affiche dessous (`orientation="horizontal"`) ou sous chaque titre
 * (`vertical`). Boutons de navigation : `button[uiStepperNext]`, `button[uiStepperPrevious]`, ou les méthodes
 * `next()`, `previous()`, `select(i)`, `reset()`.
 *
 * `linear` : on n'avance qu'une fois l'étape valide (`stepControl`) ; une tentative marque les champs comme touchés
 * pour afficher les erreurs et donne le focus au premier champ invalide. À chaque changement, le focus passe sur le
 * titre de l'étape et la progression est annoncée (« Étape 2 sur 4 : Livraison »). Quand il manque de place (moins de
 * 40rem), l'en-tête horizontal n'affiche que les pastilles ; le titre de l'étape reste au-dessus du contenu.
 *
 * ```html
 * <ui-stepper linear [(selectedIndex)]="step">
 *   <ui-step label="Compte" [stepControl]="account">… <button uiButton uiStepperNext>Suivant</button></ui-step>
 *   <ui-step label="Livraison" [stepControl]="shipping">…</ui-step>
 *   <ui-step label="Confirmation">…</ui-step>
 * </ui-stepper>
 * ```
 * @slot ui-step - Les étapes.
 * @cssprop --ui-stepper-color - Couleur des étapes terminées et courante (défaut : `--ui-color-primary`).
 * @category Navigation
 */
@Component({
  selector: 'ui-stepper',
  imports: [NgTemplateOutlet, UiIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class]': '"ui-stepper ui-stepper--" + orientation() + " ui-stepper--labels-" + labelPosition()',
  },
  templateUrl: './stepper.html',
  styleUrl: './stepper.css',
})
export class UiStepper {
  /** Étape affichée, à partir de 0 (liaison `[(selectedIndex)]`). */
  readonly selectedIndex = model(0);
  /** Étapes à valider dans l'ordre. */
  readonly linear = input(false, { transform: booleanAttribute });
  /** En-tête en ligne (`horizontal`) ou étapes empilées avec leur contenu (`vertical`). */
  readonly orientation = input<'horizontal' | 'vertical'>('horizontal');
  /** Titres à côté (`end`) ou sous (`bottom`) les pastilles (horizontal). */
  readonly labelPosition = input<'end' | 'bottom'>('end');
  /** En-tête seul (indicateur de progression, sans contenu ni navigation). */
  readonly headerOnly = input(false, { transform: booleanAttribute });
  /** Nom accessible de la liste des étapes. */
  readonly ariaLabel = input('Étapes');
  /** Niveau du titre d'étape affiché au-dessus du contenu (2 à 6). */
  readonly headingLevel = input(3);

  /** Émis quand l'étape change. */
  readonly selectionChange = output<UiStepperSelectionChange>();
  /** Émis par `next()` sur la dernière étape valide (fin de l'assistant). */
  readonly completedAll = output<void>();

  /** Les étapes. */
  readonly steps = contentChildren(UiStep);
  protected readonly baseId = uniqueId('ui-stepper');
  protected readonly announcement = signal('');
  private readonly host = inject(ElementRef<HTMLElement>).nativeElement as HTMLElement;
  private readonly injector = inject(Injector);

  /** Index réellement affiché (borné). */
  readonly current = computed(() => {
    const count = this.steps().length;
    return count === 0 ? -1 : Math.min(Math.max(this.selectedIndex(), 0), count - 1);
  });
  protected readonly currentStep = computed(() => this.steps()[this.current()]);

  /** État affiché d'une étape. */
  stateOf(index: number): UiStepState {
    const step = this.steps()[index];
    if (!step) return 'todo';
    if (step.hasError()) return 'error';
    if (index === this.current()) return 'current';
    return step.isCompleted() ? 'done' : 'todo';
  }

  /** Une étape peut être ouverte depuis l'en-tête. */
  canSelect(index: number): boolean {
    const steps = this.steps();
    const step = steps[index];
    if (!step || index === this.current() || this.headerOnly()) return false;
    if (step.isCompleted() && !step.editable() && step.interacted()) return false;
    if (!this.linear() || index < this.current()) return true;
    // Linéaire : toutes les étapes précédentes doivent être valides (ou facultatives).
    return steps.slice(0, index).every((s) => s.optional() || this.isValid(s));
  }

  /** Va à l'étape suivante (en linéaire, si l'étape courante est valide). Sur la dernière : `completedAll`. */
  next(): void {
    const index = this.current();
    const step = this.currentStep();
    if (!step) return;
    step.interacted.set(true);
    if (this.linear() && !step.optional() && !this.isValid(step)) {
      this.revealErrors(step);
      return;
    }
    if (index === this.steps().length - 1) {
      if (this.isValid(step)) this.completedAll.emit();
      return;
    }
    this.go(index + 1);
  }

  /** Revient à l'étape précédente. */
  previous(): void {
    if (this.current() > 0) this.go(this.current() - 1);
  }

  /** Ouvre l'étape d'index donné (si elle est accessible). */
  select(index: number): void {
    if (!this.canSelect(index)) return;
    if (index > this.current()) this.currentStep()?.interacted.set(true);
    this.go(index);
  }

  /** Revient à la première étape et efface la progression (les formulaires sont réinitialisés). */
  reset(): void {
    for (const step of this.steps()) {
      step.interacted.set(false);
      step.stepControl()?.reset();
    }
    this.go(0, true);
  }

  private isValid(step: UiStep): boolean {
    const control = step.stepControl();
    return control ? control.valid : step.completed() !== false;
  }

  private go(index: number, force = false): void {
    const previousIndex = this.current();
    if (index === previousIndex && !force) return;
    this.selectedIndex.set(index);
    const step = this.steps()[index];
    this.selectionChange.emit({ index, previousIndex, step });
    this.announcement.set(`Étape ${index + 1} sur ${this.steps().length} : ${step.label()}.`);
    afterNextRender(() => this.host.querySelector<HTMLElement>(`#${this.baseId}-title-${index}`)?.focus({ preventScroll: false }), { injector: this.injector });
  }

  /** Affiche les erreurs de l'étape et donne le focus au premier champ invalide. */
  private revealErrors(step: UiStep): void {
    const control = step.stepControl();
    control?.markAllAsTouched();
    if (control instanceof FormGroup || control instanceof FormArray) control.updateValueAndValidity();
    this.announcement.set(`Étape « ${step.label()} » incomplète : corrigez les champs signalés.`);
    afterNextRender(
      () => {
        const panel = this.host.querySelector<HTMLElement>(`#${this.baseId}-panel-${this.current()}`);
        panel?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
      },
      { injector: this.injector },
    );
  }

  protected srState(index: number): string {
    switch (this.stateOf(index)) {
      case 'done':
        return 'terminée';
      case 'error':
        return 'à corriger';
      case 'current':
        return 'en cours';
      default:
        return 'à faire';
    }
  }
}

/** Bouton « Suivant » d'un `ui-stepper` (appelle `next()`). */
@Directive({
  selector: 'button[uiStepperNext]',
  host: { type: 'button', '(click)': 'stepper.next()' },
})
export class UiStepperNext {
  protected readonly stepper = inject(forwardRef(() => UiStepper));
}

/** Bouton « Précédent » d'un `ui-stepper` (appelle `previous()`). */
@Directive({
  selector: 'button[uiStepperPrevious]',
  host: { type: 'button', '(click)': 'stepper.previous()', '[disabled]': 'stepper.current() <= 0' },
})
export class UiStepperPrevious {
  protected readonly stepper = inject(forwardRef(() => UiStepper));
}
