import { UiCalendarEvent, UiSchedulerGroup, UiSchedulerResource } from 'ic-angular-uikit';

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

export const GROUPS: UiSchedulerGroup[] = [
  { id: 'dev', name: 'Développement', color: 'var(--ui-color-primary)' },
  { id: 'ops', name: 'Exploitation', subtitle: 'Astreintes 24 h / 24', color: 'var(--ui-color-neutral)' },
  { id: 'qa', name: 'Qualité', color: 'var(--ui-color-danger)' },
];

export const STAFF: UiSchedulerResource[] = [
  { id: 'ada', name: 'Ada Lovelace', subtitle: 'Développeuse', groupId: 'dev', color: 'var(--ui-color-primary)' },
  { id: 'grace', name: 'Grace Hopper', subtitle: 'Architecte', groupId: 'dev', color: 'var(--ui-color-warning)' },
  { id: 'dennis', name: 'Dennis Ritchie', subtitle: 'Développeur', groupId: 'dev', color: 'var(--ui-color-success)' },
  { id: 'linus', name: 'Linus Torvalds', subtitle: 'Ingénieur système', groupId: 'ops', color: 'var(--ui-color-neutral)' },
  { id: 'radia', name: 'Radia Perlman', subtitle: 'Réseau', groupId: 'ops', color: 'var(--ui-color-success)' },
  { id: 'margaret', name: 'Margaret Hamilton', subtitle: 'Responsable qualité', groupId: 'qa', color: 'var(--ui-color-danger)' },
  { id: 'katherine', name: 'Katherine Johnson', subtitle: 'Testeuse', groupId: 'qa', color: 'var(--ui-color-warning)' },
  { id: 'alan', name: 'Alan Turing', subtitle: 'Consultant' },
];

export const TEAM_EVENTS: UiCalendarEvent[] = [
  { id: 't1', title: 'Atelier d’architecture', start: at(1, '14:00'), end: at(1, '17:00'), resourceIds: ['dev'] },
  { id: 't2', title: 'Revue de sécurité', start: at(3, '10:00'), end: at(3, '12:00'), resourceIds: ['ops', 'qa'] },
  { id: 't3', title: 'Démo client', start: at(0, '10:00'), end: at(0, '11:30'), resourceIds: ['ada', 'grace'], location: 'Visio' },
  { id: 't4', title: 'Revue de code', start: at(0, '14:00'), end: at(0, '16:00'), resourceIds: ['dennis', 'ada'] },
  { id: 't5', title: 'Congés', start: at(2), end: at(5), allDay: true, resourceIds: ['grace'] },
  { id: 't6', title: 'Astreinte', start: at(0, '18:00'), end: at(2, '08:00'), resourceIds: ['linus'] },
  { id: 't7', title: 'Astreinte', start: at(2, '18:00'), end: at(4, '08:00'), resourceIds: ['radia'] },
  { id: 't8', title: 'Migration réseau', start: at(1, '09:00'), end: at(1, '13:00'), resourceIds: ['radia'] },
  { id: 't9', title: 'Campagne de tests', start: at(1, '09:00'), end: at(3, '17:00'), resourceIds: ['katherine'] },
  { id: 't10', title: 'Audit', start: at(4, '09:00'), end: at(4, '12:00'), resourceIds: ['margaret', 'alan'] },
  { id: 't11', title: 'Formation', start: at(2, '09:00'), end: at(2, '12:00'), resourceIds: ['dennis', 'katherine'] },
];
