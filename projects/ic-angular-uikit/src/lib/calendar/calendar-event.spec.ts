import { assignLanes, eventLabel, isMultiDay, layoutDay, resolveEvents } from './calendar-event';

describe('calendar-event', () => {
  it('normalise : fin par défaut, journées entières, dates invalides ignorées, tri', () => {
    const [a, b, c] = resolveEvents([
      { id: 'b', title: 'Congé', start: '2026-12-21', allDay: true },
      { id: 'a', title: 'Point', start: '2026-12-21T09:00' },
      { id: 'x', title: 'Cassé', start: 'n’importe quoi' },
      { id: 'c', title: 'Séminaire', start: '2026-12-21T10:00', end: '2026-12-22T12:00' },
    ]);
    expect([a.event.id, b.event.id, c.event.id]).toEqual(['b', 'a', 'c']);
    expect(a.end.getDate()).toBe(22);
    expect(b.end.getHours()).toBe(10);
    expect(isMultiDay(a)).toBe(true);
    expect(isMultiDay(b)).toBe(false);
    expect(isMultiDay(c)).toBe(true);
    expect(eventLabel(b)).toBe('Point, lundi 21 décembre 2026, 09:00 – 10:00');
    expect(eventLabel(a)).toBe('Congé, lundi 21 décembre 2026, toute la journée');
  });

  it('jour : événements qui se chevauchent côte à côte, groupes indépendants', () => {
    const events = resolveEvents([
      { id: '1', title: 'A', start: '2026-12-21T09:00', end: '2026-12-21T11:00' },
      { id: '2', title: 'B', start: '2026-12-21T10:00', end: '2026-12-21T12:00' },
      { id: '3', title: 'C', start: '2026-12-21T10:30', end: '2026-12-21T10:45' },
      { id: '4', title: 'D', start: '2026-12-21T14:00', end: '2026-12-21T15:00' },
      { id: '5', title: 'Tôt', start: '2026-12-21T06:00', end: '2026-12-21T09:00' },
    ]);
    const placed = new Map(layoutDay(events, new Date(2026, 11, 21), 8, 18).map((p) => [p.item.event.id, p]));
    expect(placed.get('1')).toMatchObject({ column: 0, columns: 3, top: 10, height: 20 });
    expect(placed.get('2')).toMatchObject({ column: 1, columns: 3 });
    expect(placed.get('3')).toMatchObject({ column: 2, columns: 3 });
    expect(placed.get('4')).toMatchObject({ column: 0, columns: 1, top: 60 });
    expect(placed.get('5')).toMatchObject({ top: 0, clippedStart: true });
  });

  it('couloirs : jamais deux événements qui se chevauchent dans le même', () => {
    const lanes = assignLanes(
      resolveEvents([
        { id: '1', title: 'A', start: '2026-12-21T09:00', end: '2026-12-21T12:00' },
        { id: '2', title: 'B', start: '2026-12-21T10:00', end: '2026-12-21T11:00' },
        { id: '3', title: 'C', start: '2026-12-21T12:00', end: '2026-12-21T13:00' },
      ]),
    ).map((l) => `${l.item.event.id}:${l.lane}`);
    expect(lanes).toEqual(['1:0', '2:1', '3:0']);
  });
});
