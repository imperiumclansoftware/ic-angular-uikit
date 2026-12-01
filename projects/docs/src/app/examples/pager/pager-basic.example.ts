import { Component, computed, signal } from '@angular/core';
import { UiPager } from 'ic-angular-uikit';

/**
 * Pagination d'une liste
 * `total` (nombre d'éléments) et `[(page)]` / `[(pageSize)]` suffisent ; `pageSizeOptions` ajoute le choix du nombre par page (le premier élément affiché reste visible quand on le change). Le nombre de boutons reste constant d'une page à l'autre, et la barre passe en « Page 3 sur 25 » quand elle manque de place. Le parent découpe ses données (ou les demande au serveur) à partir de `page` et `pageSize`.
 * @order 1
 */
@Component({
  selector: 'doc-pager-basic-example',
  imports: [UiPager],
  template: `
    <ol class="list" [start]="(page() - 1) * size() + 1">
      @for (item of visible(); track item) {
        <li>{{ item }}</li>
      }
    </ol>
    <ui-pager [(page)]="page" [(pageSize)]="size" [total]="items.length" [pageSizeOptions]="[5, 10, 25, 50]" itemLabel="membres" itemLabelSingular="membre" ariaLabel="Pagination des membres" />
  `,
  styles: `.list { columns: 2; margin: 0 0 1rem; padding-left: 2rem; font-size: 0.875rem; line-height: 1.8; }`,
})
export class PagerBasicExample {
  protected readonly items = Array.from({ length: 243 }, (_, i) => `Membre n° ${i + 1}`);
  protected readonly page = signal(1);
  protected readonly size = signal(10);
  protected readonly visible = computed(() => this.items.slice((this.page() - 1) * this.size(), this.page() * this.size()));
}
