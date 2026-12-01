import { Component, signal } from '@angular/core';
import { UiPager } from 'ic-angular-uikit';

/**
 * Modes et réglages
 * `mode="compact"` affiche « Page 3 sur 40 » (avec `jumpTo`, le numéro se saisit) ; `mode="simple"` ne garde que « Précédente » / « Suivante » (fil d'articles…). `siblings` et `boundaries` règlent le nombre de pages autour de la courante et aux extrémités ; `pageCount` remplace `total` quand seul le nombre de pages est connu ; `showFirstLast` masque Première / Dernière.
 * @order 2
 */
@Component({
  selector: 'doc-pager-modes-example',
  imports: [UiPager],
  template: `
    <div class="ex-stack wide">
      <ui-pager ariaLabel="Pagination (siblings 2, boundaries 2)" [pageCount]="40" [siblings]="2" [boundaries]="2" [(page)]="a" />
      <ui-pager ariaLabel="Pagination compacte" mode="compact" jumpTo [pageCount]="40" [(page)]="b" size="sm" />
      <ui-pager ariaLabel="Pagination des articles" mode="simple" [showFirstLast]="false" [pageCount]="8" [(page)]="c" />
    </div>
  `,
  styles: `.wide { max-width: none; }`,
})
export class PagerModesExample {
  protected readonly a = signal(12);
  protected readonly b = signal(3);
  protected readonly c = signal(1);
}
