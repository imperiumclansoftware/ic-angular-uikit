import { Component, signal } from '@angular/core';
import { UiSegment, UiSegmentedControl } from 'ic-angular-uikit';
import { EventLog, EventLogView } from '../../shared/event-log';

/**
 * Choix unique : icônes seules, icônes et texte
 * `iconOnly` n'affiche que les icônes : `label` devient le nom accessible et l'infobulle (comme le sélecteur de thème
 * de ce site). Au clavier, Tab entre dans le groupe et les flèches changent d'option.
 * @order 1
 */
@Component({
  selector: 'doc-segmented-basic-example',
  imports: [UiSegmentedControl, UiSegment, EventLogView],
  template: `
    <div class="ex-stack">
      <ui-segmented-control ariaLabel="Thème" iconOnly [(value)]="theme" (selectionChange)="log.add('selectionChange', $event)">
        <ui-segment value="light" icon="lucide:sun" label="Clair" />
        <ui-segment value="dark" icon="lucide:moon" label="Sombre" />
        <ui-segment value="system" icon="lucide:monitor" label="Système" />
      </ui-segmented-control>
      <ui-segmented-control label="Affichage" [(value)]="view">
        <ui-segment value="grid" icon="lucide:layout-grid">Vignettes</ui-segment>
        <ui-segment value="list" icon="lucide:list">Liste</ui-segment>
        <ui-segment value="table" icon="lucide:table" disabled>Tableau</ui-segment>
      </ui-segmented-control>
      <p>theme = {{ theme() }} · view = {{ view() }}</p>
    </div>
    <doc-event-log [log]="log" />
  `,
})
export class SegmentedBasicExample {
  protected readonly theme = signal<unknown>('system');
  protected readonly view = signal<unknown>('grid');
  protected readonly log = new EventLog();
}
