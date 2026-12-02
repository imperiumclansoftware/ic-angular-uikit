import { Component } from '@angular/core';
import { UiChartCard, UiChartData, histogramBins } from 'ic-angular-uikit';

/** Durées de sessions de jeu (minutes), données de démonstration déterministes. */
const SESSIONS = Array.from({ length: 180 }, (_, i) => Math.max(5, Math.round(50 + 28 * Math.sin(i * 1.7) + 18 * Math.cos(i * 0.31) + (i % 7) * 4)));

/**
 * Cartes de graphiques
 * `ui-chart-card` montre le graphique au recto et le tableau des données au verso (bouton « Données ») ; le menu « Exporter » propose une image PNG à fond transparent, une image JPEG, un classeur Excel, du XML ou du JSON. Survolez un graphique (ou donnez-lui le focus et utilisez les flèches) pour lire les valeurs ; cliquez une entrée de légende pour masquer la série. Au-delà de 6 parts, un anneau regroupe les plus petites dans « Autres ».
 * @order 1
 */
@Component({
  selector: 'doc-chart-cards-example',
  imports: [UiChartCard],
  template: `
    <div class="grid">
      <ui-chart-card title="Inscriptions et départs" subtitle="par mois, 2026" type="bar" [data]="members" unit="membres" />
      <ui-chart-card title="Membres par branche" type="donut" [data]="branches" unit="membres" [height]="240" />
      <ui-chart-card title="Joueurs connectés" subtitle="moyenne quotidienne par semaine" type="line" [data]="online" />
      <ui-chart-card title="Durée des sessions" subtitle="minutes, 180 sessions" type="histogram" [data]="sessions" categoryLabel="Durée (min)" />
      <ui-chart-card title="Temps de jeu par jeu" subtitle="heures, par branche" type="bar" stacked horizontal [data]="games" unit="h" />
      <ui-chart-card title="Trafic du site" subtitle="visites par jour" type="area" [data]="traffic" />
    </div>
  `,
  styles: `.grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 22rem), 1fr)); gap: 1rem; }`,
})
export class ChartCardsExample {
  protected readonly members: UiChartData = {
    labels: ['Jan', 'Fév', 'Mar', 'Avr', 'Mai', 'Juin', 'Juil', 'Août', 'Sep', 'Oct', 'Nov', 'Déc'],
    series: [
      { name: 'Inscriptions', values: [18, 22, 15, 27, 31, 24, 12, 9, 35, 29, 26, 33] },
      { name: 'Départs', values: [4, 6, 3, 8, 5, 7, 9, 11, 6, 4, 5, 3] },
    ],
  };
  protected readonly branches: UiChartData = {
    labels: ['Joueurs', 'Développeurs', 'Communicants', 'Ciné', 'Modération', 'Événements', 'Graphistes', 'Musique'],
    series: [{ name: 'Membres', values: [142, 38, 27, 19, 12, 9, 6, 4] }],
  };
  protected readonly online: UiChartData = {
    labels: Array.from({ length: 16 }, (_, i) => `S${i + 33}`),
    series: [
      { name: 'Semaine', values: [62, 58, 71, 69, 75, 80, 78, 84, 91, 88, 95, 102, 99, 108, 115, 112] },
      { name: 'Week-end', values: [95, 102, 98, 110, 118, 115, 124, 131, 128, 140, 145, 151, null, 160, 168, 172] },
    ],
  };
  protected readonly sessions = histogramBins(SESSIONS, { binWidth: 15, name: 'Sessions' });
  protected readonly games: UiChartData = {
    labels: ['Star Citizen', 'Elite Dangerous', 'Satisfactory', 'Valheim', 'Helldivers 2'],
    series: [
      { name: 'Joueurs', values: [320, 210, 140, 95, 180] },
      { name: 'Développeurs', values: [40, 25, 60, 10, 15] },
      { name: 'Communicants', values: [25, 15, 10, 20, 30] },
    ],
  };
  protected readonly traffic: UiChartData = {
    labels: Array.from({ length: 30 }, (_, i) => `${i + 1} nov.`),
    series: [{ name: 'Visites', values: Array.from({ length: 30 }, (_, i) => Math.round(1200 + 400 * Math.sin(i / 3) + i * 25 + (i % 7 === 5 || i % 7 === 6 ? 450 : 0))) }],
  };
}
