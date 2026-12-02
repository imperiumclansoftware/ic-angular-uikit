import { Component } from '@angular/core';
import { UiFlag, emojiFlags, flagIconsCss, flagImages, provideUiFlags } from 'ic-angular-uikit';

/** Drapeaux en images servies par le site (assets copiés depuis flag-icons). */
@Component({
  selector: 'doc-flags-images',
  styles: `:host { display: flex; gap: 0.5rem; }`,
  imports: [UiFlag],
  providers: [provideUiFlags(flagImages((code, square) => `flags/${square ? '1x1' : '4x3'}/${code}.svg`, true))],
  template: `@for (c of codes; track c) { <ui-flag [code]="c" /> } <ui-flag code="IT" shape="round" />`,
})
class ImagesFlags {
  protected readonly codes = ['FR', 'DE', 'IT', 'SE'];
}

/** Drapeaux emoji (sans dépendance). */
@Component({
  selector: 'doc-flags-emoji',
  styles: `:host { display: flex; gap: 0.5rem; }`,
  imports: [UiFlag],
  providers: [provideUiFlags(emojiFlags())],
  template: `@for (c of codes; track c) { <ui-flag [code]="c" /> }`,
})
class EmojiFlags {
  protected readonly codes = ['FR', 'DE', 'IT', 'SE'];
}

/** flag-icons (classes CSS). */
@Component({
  selector: 'doc-flags-css',
  styles: `:host { display: flex; gap: 0.5rem; }`,
  imports: [UiFlag],
  providers: [provideUiFlags(flagIconsCss())],
  template: `@for (c of codes; track c) { <ui-flag [code]="c" /> } <ui-flag code="IT" shape="round" />`,
})
class CssFlags {
  protected readonly codes = ['FR', 'DE', 'IT', 'SE'];
}

/**
 * Sources de drapeaux
 * `provideUiFlags()` choisit la source, pour toute l'application ou pour un composant : **`flagIconsCss()`** (recommandé : installez `flag-icons` et ajoutez `node_modules/flag-icons/css/flag-icons.min.css` aux `styles` d'`angular.json` ; SVG servis par votre site, compatible CSP `img-src 'self'`), **`flagImages(url)`** (vos fichiers ou un CDN autorisé par votre CSP), ou **`emojiFlags()`** (défaut, aucune dépendance ; Windows affiche les lettres du code au lieu du drapeau).
 * @order 2
 */
@Component({
  selector: 'doc-flag-sources-example',
  imports: [CssFlags, ImagesFlags, EmojiFlags],
  template: `
    <dl class="sources">
      <dt><code>flagIconsCss()</code></dt>
      <dd><doc-flags-css /></dd>
      <dt><code>flagImages(url)</code></dt>
      <dd><doc-flags-images /></dd>
      <dt><code>emojiFlags()</code></dt>
      <dd><doc-flags-emoji /></dd>
    </dl>
  `,
  styles: `
    .sources { display: grid; grid-template-columns: max-content 1fr; align-items: center; gap: 0.75rem 1.5rem; margin: 0; font-size: 1.5rem; }
    dt { font-size: 0.8rem; }
    dd { display: flex; gap: 0.5rem; margin: 0; }
  `,
})
export class FlagSourcesExample {}
