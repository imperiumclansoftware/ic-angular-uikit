import { ChangeDetectionStrategy, Component, booleanAttribute, computed, effect, input, numberAttribute, signal } from '@angular/core';

/** Statut de présence affiché en pastille. */
export type UiAvatarStatus = 'online' | 'away' | 'busy' | 'offline';

/** Utilisateur affiché par `ui-avatar-group`. */
export interface UiAvatarUser {
  name: string;
  src?: string | null;
  status?: UiAvatarStatus;
}

/** Taille d'avatar : 24, 32, 40, 56 ou 80 px. */
export type UiAvatarSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

const STATUS_LABELS: Record<UiAvatarStatus, string> = { online: 'en ligne', away: 'absent', busy: 'occupé', offline: 'hors ligne' };

/** Initiales d'un nom (« Ada Lovelace » → « AL », « maximus » → « M »), `?` si vide. */
export function avatarInitials(name: string | null | undefined): string {
  const words = (name ?? '')
    .trim()
    .split(/[\s_.-]+/)
    .filter((w) => /\p{L}|\p{N}/u.test(w));
  if (!words.length) return '?';
  const first = [...words[0]].find((c) => /\p{L}|\p{N}/u.test(c)) ?? '';
  const last = words.length > 1 ? ([...words[words.length - 1]].find((c) => /\p{L}|\p{N}/u.test(c)) ?? '') : '';
  return (first + last).toLocaleUpperCase('fr-FR');
}

/** Rang de couleur stable (0 à 7) dérivé d'un nom : un même utilisateur garde toujours la même couleur. */
export function avatarColorIndex(name: string | null | undefined): number {
  let hash = 0;
  for (const ch of (name ?? '').trim().toLowerCase()) hash = (hash * 31 + (ch.codePointAt(0) ?? 0)) >>> 0;
  return hash % 8;
}

/**
 * Avatar d'utilisateur : photo, ou initiales sur une teinte stable dérivée du nom (8 teintes de la palette
 * `--ui-chart-*`, texte au contraste AA), ou icône si le nom manque. Si l'image ne se charge pas, les initiales
 * prennent le relais. Pastille de statut (`status`) lue par les lecteurs d'écran (« Ada Lovelace, en ligne »).
 *
 * Accessibilité : nom accessible = `name` (+ statut) ; `decorative` le masque quand le nom est écrit à côté (listes,
 * cartes). Images chargées paresseusement, sans référent (`referrerpolicy="no-referrer"`) : l'adresse de la page
 * n'est pas transmise à un hébergeur d'avatars externe. L'adresse doit être autorisée par la CSP (`img-src`).
 *
 * ```html
 * <ui-avatar name="Ada Lovelace" src="/avatars/ada.webp" status="online" />
 * <ui-avatar name="Maximus" size="lg" shape="rounded" />
 * ```
 * @cssprop --ui-avatar-size - Diamètre (défaut selon `size`).
 * @cssprop --ui-avatar-bg - Fond des initiales (défaut : teinte dérivée du nom).
 * @category Affichage
 */
@Component({
  selector: 'ui-avatar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class]': '"ui-avatar ui-avatar--" + size() + " ui-avatar--" + shape() + " ui-avatar--tone-" + tone()',
    '[class.ui-avatar--image]': 'showImage()',
    '[attr.role]': 'decorative() ? null : "img"',
    '[attr.aria-label]': 'decorative() ? null : accessibleName()',
    '[attr.aria-hidden]': 'decorative() || null',
    '[attr.title]': 'tooltip() ? accessibleName() : null',
  },
  template: `
    @if (showImage()) {
      <img class="ui-avatar__img" [src]="src()" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" (error)="failed.set(true)" />
    } @else if (name()) {
      <span class="ui-avatar__initials">{{ initials() }}</span>
    } @else {
      <svg class="ui-avatar__icon" viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="9" r="4" /><path d="M4 21a8 8 0 0 1 16 0z" /></svg>
    }
    @if (status(); as s) {
      <span class="ui-avatar__status" [class]="'ui-avatar__status ui-avatar__status--' + s"></span>
    }
  `,
  styleUrl: './avatar.css',
})
export class UiAvatar {
  /** Nom de l'utilisateur (initiales, nom accessible, couleur). */
  readonly name = input<string | null>();
  /** Photo (sinon les initiales). */
  readonly src = input<string | null>();
  readonly size = input<UiAvatarSize>('md');
  /** `circle` (défaut), `rounded` (coins arrondis) ou `square`. */
  readonly shape = input<'circle' | 'rounded' | 'square'>('circle');
  /** Pastille de présence. */
  readonly status = input<UiAvatarStatus | null>();
  /** Décoratif : le nom est écrit à côté (masqué aux lecteurs d'écran). */
  readonly decorative = input(false, { transform: booleanAttribute });
  /** Infobulle avec le nom. */
  readonly tooltip = input(false, { transform: booleanAttribute });
  /** Teinte imposée (0 à 7) au lieu de celle dérivée du nom. */
  readonly colorIndex = input<number | undefined, unknown>(undefined, { transform: (v: unknown) => (v === undefined || v === null || v === '' ? undefined : numberAttribute(v)) });

  protected readonly failed = signal(false);
  protected readonly showImage = computed(() => !!this.src() && !this.failed());
  protected readonly initials = computed(() => avatarInitials(this.name()));
  protected readonly tone = computed(() => ((this.colorIndex() ?? avatarColorIndex(this.name())) % 8) + 1);
  protected readonly accessibleName = computed(() => {
    const name = this.name()?.trim() || 'Utilisateur';
    const status = this.status();
    return status ? `${name}, ${STATUS_LABELS[status]}` : name;
  });

  constructor() {
    // Nouvelle image : nouvel essai de chargement.
    effect(() => {
      this.src();
      this.failed.set(false);
    });
  }
}

/**
 * Groupe d'avatars qui se chevauchent (participants, auteurs…) ; au-delà de `max`, un « +N » résume les autres.
 * Nom accessible : « 7 participants : Ada, Linus, Grace et 4 autres ».
 *
 * ```html
 * <ui-avatar-group label="Participants" [users]="participants" [max]="4" />
 * ```
 * @category Affichage
 */
@Component({
  selector: 'ui-avatar-group',
  imports: [UiAvatar],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class]': '"ui-avatar-group ui-avatar-group--" + size()',
    role: 'img',
    '[attr.aria-label]': 'summary()',
    '[attr.title]': 'tooltip() ? summary() : null',
  },
  template: `
    @for (user of shown(); track $index) {
      <ui-avatar class="ui-avatar-group__item" decorative [name]="user.name" [src]="user.src" [status]="user.status" [size]="size()" [title]="user.name" />
    }
    @if (rest() > 0) {
      <span class="ui-avatar-group__more" aria-hidden="true">+{{ rest() }}</span>
    }
  `,
  styleUrl: './avatar-group.css',
})
export class UiAvatarGroup {
  readonly users = input<readonly UiAvatarUser[]>([]);
  /** Avatars affichés au plus (le reste devient « +N »). */
  readonly max = input(4, { transform: (v: unknown) => Math.max(1, numberAttribute(v, 4)) });
  readonly size = input<UiAvatarSize>('md');
  /** Nature du groupe (« Participants », « Auteurs »…). */
  readonly label = input('Utilisateurs');
  /** Infobulle avec la liste. */
  readonly tooltip = input(true, { transform: booleanAttribute });

  /** Avatars affichés : si un seul dépasse, il est affiché plutôt qu'un « +1 ». */
  protected readonly shown = computed(() => {
    const users = this.users();
    return users.length <= this.max() + 1 ? users : users.slice(0, this.max());
  });
  protected readonly rest = computed(() => this.users().length - this.shown().length);
  protected readonly summary = computed(() => {
    const users = this.users();
    if (!users.length) return `${this.label()} : aucun`;
    const names = this.shown().map((u) => u.name);
    const list = this.rest() ? `${names.join(', ')} et ${this.rest()} autre${this.rest() > 1 ? 's' : ''}` : names.length > 1 ? `${names.slice(0, -1).join(', ')} et ${names[names.length - 1]}` : names[0];
    return `${this.label()} (${users.length}) : ${list}`;
  });
}
