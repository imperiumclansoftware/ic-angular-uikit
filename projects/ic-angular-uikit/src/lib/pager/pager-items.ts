/** Élément de la barre de pagination : un numéro de page, ou une ellipse (`'gap'`). */
export type UiPagerItem = number | 'gap';

/**
 * Numéros de page à afficher, avec ellipses. Le nombre d'éléments reste constant (`2 × boundaries + 2 × siblings + 3`
 * au plus) : les boutons ne sautent pas sous le pointeur quand on change de page.
 *
 * ```ts
 * pagerItems(6, 20); // [1, 'gap', 5, 6, 7, 'gap', 20]
 * ```
 * @param page Page courante (à partir de 1).
 * @param count Nombre de pages.
 * @param siblings Pages affichées de chaque côté de la page courante.
 * @param boundaries Pages toujours affichées au début et à la fin.
 */
export function pagerItems(page: number, count: number, siblings = 1, boundaries = 1): UiPagerItem[] {
  if (count <= 0) return [];
  const range = (from: number, to: number) => (to < from ? [] : Array.from({ length: to - from + 1 }, (_, i) => from + i));
  const total = 2 * boundaries + 2 * siblings + 3;
  if (count <= total) return range(1, count);
  const current = Math.min(Math.max(1, page), count);
  const start = range(1, boundaries);
  const end = range(count - boundaries + 1, count);
  const siblingsStart = Math.max(Math.min(current - siblings, count - boundaries - siblings * 2 - 1), boundaries + 2);
  const siblingsEnd = Math.min(Math.max(current + siblings, boundaries + siblings * 2 + 2), count - boundaries - 1);
  return [
    ...start,
    siblingsStart > boundaries + 2 ? 'gap' : boundaries + 1,
    ...range(siblingsStart, siblingsEnd),
    siblingsEnd < count - boundaries - 1 ? 'gap' : count - boundaries,
    ...end,
  ];
}
