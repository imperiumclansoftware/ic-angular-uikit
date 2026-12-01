import { UiCalendarEvent, UiSchedulerResource } from 'ic-angular-uikit';

function monday(): Date {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return d;
}

/** `AAAA-MM-JJTHH:mm` du jour `offset` (0 = lundi) à l'heure donnée. */
function at(offset: number, time = ''): string {
  const d = monday();
  d.setDate(d.getDate() + offset);
  const day = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  return time ? `${day}T${time}` : day;
}

export const TEAM: UiSchedulerResource[] = [
  { id: 'ada', name: 'Ada Lovelace', subtitle: 'Développement', color: 'var(--ui-color-primary)' },
  { id: 'alan', name: 'Alan Turing', subtitle: 'Recherche', color: 'var(--ui-color-success)' },
  { id: 'grace', name: 'Grace Hopper', subtitle: 'Architecture', color: 'var(--ui-color-warning)' },
  { id: 'linus', name: 'Linus Torvalds', subtitle: 'Infrastructure', color: 'var(--ui-color-neutral)' },
  { id: 'margaret', name: 'Margaret Hamilton', subtitle: 'Qualité', color: 'var(--ui-color-danger)' },
];

export const PLANNING: UiCalendarEvent[] = [
  { id: 'p1', title: 'Point d’équipe', start: at(0, '09:00'), end: at(0, '09:30'), resourceIds: ['ada', 'alan', 'grace', 'linus', 'margaret'], color: 'var(--ui-color-neutral)' },
  { id: 'p2', title: 'Démo client', start: at(0, '10:00'), end: at(0, '11:30'), resourceIds: ['ada', 'grace'], location: 'Visio' },
  { id: 'p3', title: 'Revue de code', start: at(0, '10:30'), end: at(0, '12:00'), resourceIds: ['ada'] },
  { id: 'p4', title: 'Prototype', start: at(0, '13:30'), end: at(1, '12:00'), resourceIds: ['alan'] },
  { id: 'p5', title: 'Congés', start: at(2), end: at(5), allDay: true, resourceIds: ['grace'] },
  { id: 'p6', title: 'Astreinte', start: at(3, '18:00'), end: at(4, '08:00'), resourceIds: ['linus'] },
  { id: 'p7', title: 'Migration serveurs', start: at(1, '14:00'), end: at(1, '18:00'), resourceIds: ['linus'] },
  { id: 'p8', title: 'Campagne de tests', start: at(1, '09:00'), end: at(3, '17:00'), resourceIds: ['margaret'] },
  { id: 'p9', title: 'Formation', start: at(4, '09:00'), end: at(4, '12:00'), resourceIds: ['ada', 'margaret'], location: 'Salle Lovelace' },
  { id: 'p10', title: 'Rétrospective', start: at(4, '16:00'), end: at(4, '17:00'), resourceIds: ['ada', 'alan', 'linus', 'margaret'] },
];
