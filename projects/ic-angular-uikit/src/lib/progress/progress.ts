import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, booleanAttribute, computed, effect, input, numberAttribute, signal, untracked } from '@angular/core';
import { warnIfUnlabelled } from '../core/a11y';
import { uniqueId } from '../core/id';
import { UiTone } from '../core/types';

/** Visualisation d'une progression. */
export type UiProgressType = 'bar' | 'circle' | 'gauge' | 'segments' | 'stacked';

/** Format de la valeur affichée et lue (`aria-valuetext`). */
export type UiProgressFormat = 'percent' | 'value' | 'fraction' | ((value: number, min: number, max: number) => string);

/** Seuil de couleur : à partir de `value` (inclus), le ton devient `tone`. */
export interface UiProgressThreshold {
  value: number;
  tone: UiTone;
}

/** Part d'une barre empilée (`type="stacked"`). */
export interface UiProgressPart {
  /** Valeur de la part (même échelle que `min` / `max`). */
  value: number;
  /** Nom de la part (légende et texte lu). */
  label: string;
  /** Ton de la part. */
  tone?: UiTone;
  /** Couleur CSS explicite (`#rrggbb`, `rgb()`, `hsl()`, `oklch()` ou `var(--…)`), prioritaire sur `tone`. */
  color?: string;
}

const SAFE_COLOR = /^(#[0-9a-f]{3,8}|(rgb|rgba|hsl|hsla|oklch|oklab)\([\d\s.,%/+-]+\)|var\(--[\w-]+\))$/i;
const PART_TONES: readonly UiTone[] = ['primary', 'success', 'warning', 'danger', 'neutral'];
const optionalNumber = (v: unknown) => (v === undefined || v === null || v === '' ? null : numberAttribute(v, 0));
const numberFormat = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 1 });

/**
 * Indicateur de progression, en plusieurs visualisations (`type`) :
 * - `bar` : barre horizontale ; rayures (`striped`, `animated`), tampon (`buffer`), indéterminée (`value` à `null`) ;
 * - `circle` : anneau, valeur au centre (ou contenu projeté) ; indéterminé possible ;
 * - `gauge` : jauge en demi-cercle avec bornes, pour une mesure (`role="meter"` par défaut) ;
 * - `segments` : blocs discrets (`segments`), pour des étapes ou une force de mot de passe ;
 * - `stacked` : barre de plusieurs parts (`parts`) avec légende.
 *
 * Couleur : `tone`, ou `thresholds` (le ton suit la valeur : rouge, orange, vert…). Valeur affichée et lue selon
 * `format` (`percent`, `value` avec `unit`, `fraction`, ou une fonction). Accessibilité : `role="progressbar"`
 * (ou `meter`), `aria-valuenow` / `min` / `max` / `valuetext`, nom donné par `label` (visible, ou `hideLabel`) ;
 * `announceStep` annonce l'avancement par paliers. Animations réduites si l'utilisateur le demande.
 *
 * ```html
 * <ui-progress label="Envoi" [value]="62" striped animated />
 * <ui-progress type="circle" label="Profil complété" [value]="4" [max]="5" format="fraction" />
 * <ui-progress type="gauge" label="Charge CPU" [value]="cpu" unit=" %" format="value" [thresholds]="cpuThresholds" />
 * ```
 * @slot default - Contenu au centre du cercle ou de la jauge (remplace la valeur).
 * @cssprop --ui-progress-color - Couleur de la progression (défaut : selon `tone`).
 * @cssprop --ui-progress-track - Couleur du fond (défaut : `--ui-color-neutral-subtle`).
 * @cssprop --ui-progress-height - Épaisseur de la barre.
 * @cssprop --ui-progress-size - Diamètre du cercle / largeur de la jauge.
 * @category Retours & superpositions
 */
@Component({
  selector: 'ui-progress',
  imports: [NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class]': '"ui-progress ui-progress--" + type() + " ui-progress--" + size() + " ui-progress--tone-" + currentTone()',
    '[class.ui-progress--indeterminate]': 'indeterminate()',
    '[class.ui-progress--striped]': 'striped()',
    '[class.ui-progress--animated]': 'animated()',
    '[class.ui-progress--complete]': 'ratio() >= 1',
  },
  templateUrl: './progress.html',
  styleUrl: './progress.css',
})
export class UiProgress {
  /** Visualisation. */
  readonly type = input<UiProgressType>('bar');
  /** Valeur courante ; `null` : progression indéterminée (`bar`, `circle`). */
  readonly value = input<number | null, unknown>(0, { transform: optionalNumber });
  readonly min = input(0, { transform: (v: unknown) => numberAttribute(v, 0) });
  readonly max = input(100, { transform: (v: unknown) => numberAttribute(v, 100) });
  /** Valeur du tampon (`bar`) : déjà chargé, pas encore traité (vidéo…). */
  readonly buffer = input<number | null, unknown>(null, { transform: optionalNumber });
  /** Parts de la barre empilée (`stacked`). */
  readonly parts = input<readonly UiProgressPart[]>([]);
  /** Nombre de blocs (`segments`). */
  readonly segments = input(5, { transform: (v: unknown) => Math.max(1, Math.round(numberAttribute(v, 5))) });
  /** Libellé : nom accessible, affiché au-dessus (barre) ou dessous (cercle, jauge). */
  readonly label = input<string>();
  /** Libellé réservé aux lecteurs d'écran. */
  readonly hideLabel = input(false, { transform: booleanAttribute });
  /** Précision sous la progression (« 12 fichiers sur 20 »). */
  readonly hint = input<string>();
  /** Affiche la valeur formatée. */
  readonly showValue = input(true, { transform: booleanAttribute });
  /** Valeur dans la barre (`bar`, taille `lg` conseillée) plutôt qu'à côté du libellé. */
  readonly valueInside = input(false, { transform: booleanAttribute });
  readonly format = input<UiProgressFormat>('percent');
  /** Unité ajoutée en format `value` / `fraction` (« Go », « fichiers »…). */
  readonly unit = input('');
  /** Ton de la progression. */
  readonly tone = input<UiTone>('primary');
  /** Seuils de couleur, prioritaires sur `tone`. */
  readonly thresholds = input<readonly UiProgressThreshold[]>([]);
  /** Rayures (`bar`). */
  readonly striped = input(false, { transform: booleanAttribute });
  /** Rayures animées (`bar`). */
  readonly animated = input(false, { transform: booleanAttribute });
  readonly size = input<'sm' | 'md' | 'lg'>('md');
  /** Légende des parts (`stacked`). */
  readonly legend = input(true, { transform: booleanAttribute });
  /** Rôle ARIA (défaut : `meter` pour une jauge, `progressbar` sinon). */
  readonly role = input<'progressbar' | 'meter'>();
  /** Annonce l'avancement tous les `announceStep` % (0 : jamais), et la fin. */
  readonly announceStep = input(0, { transform: (v: unknown) => Math.max(0, numberAttribute(v, 0)) });

  protected readonly labelId = uniqueId('ui-progress-label');
  protected readonly hintId = `${this.labelId}-hint`;
  protected readonly announcement = signal('');

  protected readonly indeterminate = computed(() => this.value() === null && (this.type() === 'bar' || this.type() === 'circle'));
  /** Valeur effective (somme des parts en `stacked`). */
  readonly current = computed(() => {
    if (this.type() === 'stacked') return this.min() + this.parts().reduce((sum, part) => sum + Math.max(0, part.value), 0);
    return this.value() ?? this.min();
  });
  /** Avancement entre 0 et 1. */
  readonly ratio = computed(() => this.toRatio(this.current()));
  protected readonly percent = computed(() => this.ratio() * 100);
  protected readonly bufferPercent = computed(() => {
    const buffer = this.buffer();
    return buffer === null ? null : Math.max(this.percent(), this.toRatio(buffer) * 100);
  });
  protected readonly currentTone = computed<UiTone>(() => {
    const thresholds = [...this.thresholds()].sort((a, b) => a.value - b.value);
    const value = this.current();
    return thresholds.filter((t) => value >= t.value).pop()?.tone ?? this.tone();
  });
  protected readonly text = computed(() => (this.indeterminate() ? '' : this.formatValue(this.current())));
  protected readonly ariaRole = computed(() => this.role() ?? (this.type() === 'gauge' ? 'meter' : 'progressbar'));
  protected readonly valueText = computed(() => {
    if (this.indeterminate()) return 'En cours';
    if (this.type() === 'stacked') {
      const details = this.partsView()
        .map((p) => `${p.label} ${p.text}`)
        .join(', ');
      return `${this.text()}${details ? ' (' + details + ')' : ''}`;
    }
    // Format personnalisé : le texte fourni fait foi (« Excellent »…).
    const done = this.ratio() >= 1 && this.ariaRole() === 'progressbar' && typeof this.format() !== 'function';
    return this.text() + (done ? ', terminé' : '');
  });

  /** Blocs de `segments` : remplis (entier) puis partiel. */
  protected readonly segmentView = computed(() => {
    const count = this.segments();
    const filled = this.ratio() * count;
    return Array.from({ length: count }, (_, i) => Math.min(1, Math.max(0, filled - i)));
  });
  /** Parts de `stacked` en pourcentage de l'échelle. */
  protected readonly partsView = computed(() =>
    this.parts().map((part, i) => {
      const color = part.color && SAFE_COLOR.test(part.color.trim()) ? part.color.trim() : null;
      return {
        label: part.label,
        percent: (Math.max(0, part.value) / Math.max(1e-9, this.max() - this.min())) * 100,
        tone: part.tone ?? PART_TONES[i % PART_TONES.length],
        color,
        text: this.formatPart(part.value),
      };
    }),
  );

  // Géométrie SVG (pathLength = 100 : les tirets se règlent en pourcentage).
  protected readonly circleDash = computed(() => `${this.percent()} 100`);
  protected readonly gaugeDash = computed(() => `${this.percent()} 100`);
  /** Aiguille de la jauge : angle de -90° (min) à 90° (max). */
  protected readonly needleAngle = computed(() => -90 + this.ratio() * 180);
  protected readonly minText = computed(() => this.formatScale(this.min()));
  protected readonly maxText = computed(() => this.formatScale(this.max()));

  constructor() {
    warnIfUnlabelled('ui-progress', () => !!this.label());
    // Annonces par paliers.
    let lastStep = -1;
    effect(() => {
      const step = this.announceStep();
      const percent = this.percent();
      const indeterminate = this.indeterminate();
      untracked(() => {
        if (!step || indeterminate) return;
        const reached = percent >= 100 ? Infinity : Math.floor(percent / step);
        if (lastStep === -1) {
          lastStep = reached;
          return;
        }
        if (reached !== lastStep) {
          lastStep = reached;
          this.announcement.set(percent >= 100 ? `${this.label() ?? 'Progression'} : terminé.` : `${this.label() ?? 'Progression'} : ${this.text()}.`);
        }
      });
    });
  }

  private toRatio(value: number): number {
    const span = this.max() - this.min();
    if (span <= 0) return 0;
    return Math.min(1, Math.max(0, (value - this.min()) / span));
  }

  private withUnit(text: string): string {
    const unit = this.unit();
    if (!unit) return text;
    return /^[\s%]/.test(unit) ? text + unit.replace(/^%/, '\u202f%') : `${text}\u202f${unit}`;
  }

  private formatValue(value: number): string {
    const format = this.format();
    if (typeof format === 'function') return format(value, this.min(), this.max());
    switch (format) {
      case 'value':
        return this.withUnit(numberFormat.format(value));
      case 'fraction':
        return this.withUnit(`${numberFormat.format(value)} / ${numberFormat.format(this.max())}`);
      default:
        return `${Math.round(this.toRatio(value) * 100)}\u202f%`;
    }
  }

  private formatPart(value: number): string {
    const format = this.format();
    if (format === 'percent' || typeof format === 'function') {
      return `${Math.round((Math.max(0, value) / Math.max(1e-9, this.max() - this.min())) * 100)}\u202f%`;
    }
    return this.withUnit(numberFormat.format(value));
  }

  private formatScale(value: number): string {
    return this.format() === 'percent' ? `${Math.round(this.toRatio(value) * 100)}\u202f%` : this.withUnit(numberFormat.format(value));
  }
}
