import { UiCalendarEvent } from 'ic-angular-uikit';

/** Lundi de la semaine en cours (les exemples restent autour d'aujourd'hui). */
function monday(): Date {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return d;
}

/** `AAAA-MM-JJTHH:mm` du jour `offset` (0 = lundi) à l'heure donnée. */
export function at(offset: number, time = ''): string {
  const d = monday();
  d.setDate(d.getDate() + offset);
  const day = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  return time ? `${day}T${time}` : day;
}

export const EVENTS: UiCalendarEvent[] = [
  { id: '1', title: 'Point d’équipe', start: at(0, '09:00'), end: at(0, '09:30'), location: 'Salle Hopper' },
  { id: '2', title: 'Démo client', start: at(0, '10:00'), end: at(0, '11:30'), location: 'Visio', color: 'var(--ui-color-success)' },
  { id: '3', title: 'Revue de code', start: at(0, '10:30'), end: at(0, '11:15'), color: 'var(--ui-color-warning)' },
  { id: '4', title: 'Déjeuner avec Alan', start: at(1, '12:30'), end: at(1, '14:00'), location: 'Le Bistrot', color: 'var(--ui-color-neutral)' },
  { id: '5', title: 'Atelier accessibilité', start: at(2, '14:00'), end: at(2, '17:00'), location: 'Salle Lovelace' },
  { id: '6', title: 'Séminaire', start: at(3), end: at(5), allDay: true, color: 'var(--ui-color-danger)' },
  { id: '7', title: 'Mise en production', start: at(2, '18:00'), end: at(2, '20:30'), color: 'var(--ui-color-danger)' },
  { id: '8', title: 'Rétrospective', start: at(4, '16:00'), end: at(4, '17:00'), location: 'Salle Hopper' },
  { id: '9', title: 'Formation Angular', start: at(7, '09:00'), end: at(7, '12:00'), color: 'var(--ui-color-success)' },
  { id: '10', title: 'Comité', start: at(-3, '15:00'), end: at(-3, '16:30') },
  { id: '11', title: 'Point d’équipe', start: at(7, '09:00'), end: at(7, '09:30'), location: 'Salle Hopper' },
  { id: '12', title: 'Entretien', start: at(0, '15:00'), end: at(0, '16:00') },
  { id: '13', title: 'Appel fournisseur', start: at(0, '16:30'), end: at(0, '17:00') },
];
