import { Component, signal } from '@angular/core';
import { UiButton, UiFlipCard, UiFlipCardBack, UiFlipCardFront, UiFlipCardToggle } from 'ic-angular-uikit';

/**
 * Cartes de révision : sens vertical, état piloté
 * `direction="vertical"` retourne la carte de haut en bas ; `sizing="max"` lui donne la hauteur de la plus grande face ; `appearance="elevated"` ajoute une ombre (`plain` retire tout habillage, pour l'intégrer à un autre composant). `[(flipped)]` lie l'état : ici « Tout retourner » pilote toutes les cartes.
 * @order 2
 */
@Component({
  selector: 'doc-flip-card-quiz-example',
  imports: [UiFlipCard, UiFlipCardFront, UiFlipCardBack, UiFlipCardToggle, UiButton],
  template: `
    <div class="toolbar">
      <button uiButton size="sm" variant="secondary" (click)="setAll(true)">Tout retourner</button>
      <button uiButton size="sm" variant="secondary" (click)="setAll(false)">Tout cacher</button>
      <span class="score">{{ revealed() }} / {{ cards.length }} réponses affichées</span>
    </div>
    <div class="grid">
      @for (card of cards; track card.q; let i = $index) {
        <ui-flip-card direction="vertical" sizing="max" appearance="elevated" [frontLabel]="'Question ' + (i + 1)" [backLabel]="'Réponse ' + (i + 1)" [(flipped)]="card.flipped">
          <div uiFlipCardFront class="face">
            <span class="tag">Question {{ i + 1 }}</span>
            <p class="text">{{ card.q }}</p>
            <button uiButton size="sm" variant="ghost" uiFlipCardToggle>Voir la réponse</button>
          </div>
          <div uiFlipCardBack class="face back">
            <span class="tag">Réponse</span>
            <p class="text">{{ card.a }}</p>
            <button uiButton size="sm" variant="ghost" uiFlipCardToggle>Revoir la question</button>
          </div>
        </ui-flip-card>
      }
    </div>
  `,
  styles: `
    .toolbar { display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem 0.75rem; margin-bottom: 1rem; }
    .score { color: var(--ui-color-text-muted); font-size: 0.8rem; }
    .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 14rem), 1fr)); gap: 1rem; }
    .grid ui-flip-card { --ui-flip-card-back-bg: var(--ui-color-primary-subtle); }
    .face { display: flex; flex-direction: column; align-items: flex-start; gap: 0.5rem; height: 100%; box-sizing: border-box; }
    .face button { margin-top: auto; }
    .tag { color: var(--ui-color-text-muted); font-size: 0.75rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.04em; }
    .text { margin: 0; font-size: 0.95rem; }
  `,
})
export class FlipCardQuizExample {
  protected readonly cards = [
    { q: 'En quelle année le clan Imperium a-t-il été fondé ?', a: 'En 2014, sur les serveurs de Star Citizen.', flipped: signal(false) },
    { q: 'Combien de branches compte le clan ?', a: 'Quatre : joueurs, développeurs, communicants et ciné.', flipped: signal(false) },
    { q: 'Quel jour a lieu la soirée escadrille ?', a: 'Le jeudi, à 21 h, sur le canal vocal « Hangar ».', flipped: signal(false) },
  ];
  protected revealed(): number {
    return this.cards.filter((c) => c.flipped()).length;
  }
  protected setAll(value: boolean): void {
    for (const card of this.cards) card.flipped.set(value);
  }
}
