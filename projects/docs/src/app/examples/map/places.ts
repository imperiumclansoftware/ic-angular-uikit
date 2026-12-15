import { UiMapMarker } from 'ic-angular-uikit';

/** Lieux de démonstration (coordonnées de lieux publics connus). */
export const CLAN_PLACES: UiMapMarker[] = [
  { id: 'paris', lng: 2.2945, lat: 48.8584, title: 'Rencontre annuelle — Paris', description: 'Pique-nique au Champ-de-Mars, premier samedi de juin.' },
  { id: 'lyon', lng: 4.8357, lat: 45.764, title: 'LAN de Lyon', description: 'Tournoi du clan, 120 joueurs.', tone: 'danger' },
  { id: 'lille', lng: 3.0573, lat: 50.6292, title: 'Studio ciné — Lille', description: 'Tournage des bandes-annonces.', tone: 'warning' },
  { id: 'bordeaux', lng: -0.5792, lat: 44.8378, title: 'Atelier dev — Bordeaux', description: 'Hackathon des outils du clan.', tone: 'success' },
  { id: 'bruxelles', lng: 4.3517, lat: 50.8503, title: 'Antenne de Bruxelles', description: 'Membres belges.', tone: 'neutral' },
];
