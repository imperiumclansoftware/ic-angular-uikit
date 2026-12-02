import { JsonPipe } from '@angular/common';
import { Component, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { UiAvatar, UiButton, UiList, UiListItem, UiListStart } from 'ic-angular-uikit';

/**
 * Sélection, chargement et liste vide
 * `mode="single"` ou `mode="multiple"` font de la liste une liste de sélection (motif ARIA « listbox ») : flèches, Origine / Fin, premières lettres du titre, Espace ou Entrée pour choisir ; en multiple, Maj + flèches étend la sélection et Ctrl + A sélectionne tout (ou rien). La valeur se lie par `[(value)]` ou un formulaire. `loading` affiche des lignes squelettes, `emptyText` le message d'une liste vide.
 * @order 2
 */
@Component({
  selector: 'doc-list-selection-example',
  imports: [UiList, UiListItem, UiListStart, UiAvatar, UiButton, ReactiveFormsModule, JsonPipe],
  template: `
    <div class="cols">
      <section>
        <ui-list mode="single" ariaLabel="Chef d’escadrille" [(value)]="leader" density="compact">
          @for (name of pilots; track name) {
            <ui-list-item [value]="name" [title]="name" [disabled]="name === 'Nova'" [description]="name === 'Nova' ? 'Indisponible' : ''">
              <ui-avatar uiListStart decorative size="sm" [name]="name" />
            </ui-list-item>
          }
        </ui-list>
        <p class="state">leader = {{ leader() | json }}</p>
      </section>
      <section>
        <ui-list mode="multiple" ariaLabel="Jeux suivis" [formControl]="games" divided>
          @for (game of allGames; track game) {
            <ui-list-item [value]="game" [title]="game" />
          }
        </ui-list>
        <p class="state">games = {{ gamesValue() | json }}</p>
      </section>
      <section>
        <div class="actions">
          <button uiButton size="sm" variant="secondary" (click)="loading.set(!loading())">{{ loading() ? 'Terminer le chargement' : 'Charger' }}</button>
        </div>
        <ui-list ariaLabel="Invitations" [loading]="loading()" emptyText="Aucune invitation en attente." />
      </section>
    </div>
  `,
  styles: `
    .cols { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 15rem), 1fr)); gap: 1.5rem; align-items: start; }
    .state { margin: 0.5rem 0 0; color: var(--ui-color-text-muted); font-size: 0.8rem; }
    .actions { margin-bottom: 0.5rem; }
  `,
})
export class ListSelectionExample {
  protected readonly pilots = ['Valkyrie', 'Orion', 'Nova', 'Maximus', 'Ada Lovelace'];
  protected readonly leader = signal<unknown>('Orion');
  protected readonly allGames = ['Star Citizen', 'Elite Dangerous', 'Satisfactory', 'Valheim', 'Helldivers 2'];
  protected readonly games = new FormControl<string[]>(['Star Citizen'], { nonNullable: true });
  protected readonly gamesValue = toSignal(this.games.valueChanges, { initialValue: this.games.value });
  protected readonly loading = signal(true);
}
