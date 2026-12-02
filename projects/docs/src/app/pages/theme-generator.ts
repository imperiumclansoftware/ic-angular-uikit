import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { UiAlert, UiThemeBuilder } from 'ic-angular-uikit';
import { CodeBlock } from '../shared/code-block';

@Component({
  selector: 'doc-theme-generator',
  imports: [UiThemeBuilder, UiAlert, CodeBlock, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <article class="doc-page">
      <p class="doc-page__eyebrow">Guide</p>
      <h1 class="doc-page__title">Générateur de thème</h1>
      <p class="doc-page__lead">
        Créez un thème aux couleurs d'un pays (son drapeau fournit la couleur principale et la secondaire) ou à vos propres couleurs. Le générateur
        dérive toutes les variantes nécessaires — survol, fonds teintés, textes, contours, gris légèrement teintés, variante sombre — en garantissant
        les contrastes WCAG AA, puis vous téléchargez un fichier CSS prêt à l'emploi.
      </p>

      <h2 id="generateur">Générer un thème</h2>
      <ui-theme-builder class="builder" />

      <h2 id="installer">Utiliser le fichier téléchargé</h2>
      <p>Le fichier <code class="doc-inline-code">ui-theme-&lt;nom&gt;.css</code> contient un bloc par variante, sous un sélecteur d'attribut :
        <code class="doc-inline-code">[data-ui-theme='france']</code> (clair) et <code class="doc-inline-code">[data-ui-theme='france-dark']</code> (sombre).
        Chaque bloc définit <strong>tous</strong> les jetons du kit : le thème s'applique seul, sans dépendre des thèmes intégrés.</p>

      <h3 class="step">1. Copier le fichier dans le projet</h3>
      <p>Placez-le par exemple dans <code class="doc-inline-code">src/styles/ui-theme-france.css</code>.</p>

      <h3 class="step">2. L'ajouter aux styles, après la feuille du kit</h3>
      <doc-code language="text" filename="angular.json" [code]="stylesSnippet" />

      <h3 class="step">3. Le déclarer et l'appliquer</h3>
      <p>
        Déclarez les noms dans <code class="doc-inline-code">provideUiKit</code> (liste des thèmes proposés et mémorisés) et choisissez le thème par défaut.
        Avec <code class="doc-inline-code">systemThemes</code>, la préférence <code class="doc-inline-code">system</code> suit le réglage clair / sombre
        du système avec votre paire de thèmes.
      </p>
      <doc-code filename="app.config.ts" [code]="configSnippet" />

      <h3 class="step">4. Changer de thème</h3>
      <p>
        <code class="doc-inline-code">ThemeService.setTheme('france-dark')</code> applique un thème ;
        <code class="doc-inline-code">toggle()</code> passe de <code class="doc-inline-code">france</code> à <code class="doc-inline-code">france-dark</code> et inversement,
        et <code class="doc-inline-code">isDark()</code> reconnaît la variante sombre grâce au suffixe <code class="doc-inline-code">-dark</code>.
      </p>
      <doc-code filename="theme-toggle.ts" [code]="toggleSnippet" />

      <h3 class="step">Thémer seulement une zone</h3>
      <p>Comme tout thème, il s'applique aussi à un sous-arbre :</p>
      <doc-code language="html" [code]="subtreeSnippet" />

      <h2 id="contenu">Ce que contient le thème</h2>
      <ul class="list">
        <li><strong>Couleur principale</strong> (<code class="doc-inline-code">--ui-color-primary</code>, <code class="doc-inline-code">-hover</code>, <code class="doc-inline-code">-subtle</code>, <code class="doc-inline-code">-text</code>, <code class="doc-inline-code">--ui-color-on-primary</code>) : boutons, liens, sélection, focus.</li>
        <li><strong>Couleur secondaire</strong> (<code class="doc-inline-code">--ui-color-secondary*</code>) : variantes <code class="doc-inline-code">secondary</code> des boutons, boutons icônes et FAB. Sans secondaire, ces variantes restent neutres.</li>
        <li><strong>Gris</strong> (fonds, surfaces, textes, contours), légèrement teintés de la couleur principale selon le réglage « Teinte des gris ».</li>
        <li><strong>États</strong> (succès, avertissement, danger), <strong>palette des graphiques</strong> et <strong>ombres</strong> : reprises des thèmes intégrés, déjà validées (contraste, daltonisme) ; elles ne changent pas avec vos couleurs pour garder leur sens.</li>
      </ul>
      <ui-alert tone="info" title="Couleurs ajustées">
        Une couleur trop claire (jaune, cyan) ou trop sombre pour l'usage est éclaircie ou assombrie <em>sans changer sa teinte</em> : par exemple le
        jaune d'un drapeau devient un ocre lisible sur fond blanc. Chaque ajustement est listé sous l'aperçu, et le rapport de contraste indique le
        rapport obtenu pour chaque paire de couleurs (texte ≥ 4,5:1, contours et couleurs pleines ≥ 3:1).
      </ui-alert>

      <h2 id="code">Générer un thème par programme</h2>
      <p>Le générateur est aussi une fonction, utilisable dans un script de build ou une interface d'administration :</p>
      <doc-code [code]="apiSnippet" />

      <h2 id="ajuster">Ajuster le thème à la main</h2>
      <p>
        Le fichier est du CSS ordinaire : vous pouvez retoucher une valeur, ou ajouter les jetons communs (rayons, polices) au même sélecteur. Pour
        garder les contrastes, regénérez plutôt le thème et vérifiez le rapport. La liste complète des jetons est dans <a routerLink="/theming" fragment="tokens">Thèmes</a>.
      </p>
      <doc-code language="css" filename="src/styles/ui-theme-france.css" [code]="overrideSnippet" />

      <h2 id="csp">Sécurité (CSP)</h2>
      <p>
        Le thème est une feuille de style statique servie par votre application : il fonctionne avec une CSP stricte (<code class="doc-inline-code">style-src 'self'</code>),
        sans style en ligne. Les drapeaux du générateur viennent de flag-icons (MIT) ; leurs couleurs sont mesurées une fois pour toutes et intégrées
        à la librairie (aucune requête externe).
      </p>
    </article>
  `,
  styles: `
    .builder { margin: 1rem 0 2.5rem; padding: 1.25rem; border: 1px solid var(--ui-color-border); border-radius: var(--ui-radius-lg); background: var(--ui-color-surface); }
    .step { margin: 1.5rem 0 0.5rem; font-size: 1rem; }
    .list { display: grid; gap: 0.5rem; padding-inline-start: 1.25rem; }
  `,
})
export default class ThemeGeneratorPage {
  protected readonly stylesSnippet = `"styles": [
  "node_modules/ic-angular-uikit/styles/ic-angular-uikit.css",
  "src/styles/ui-theme-france.css",
  "src/styles.css"
]`;

  protected readonly configSnippet = `import { ApplicationConfig } from '@angular/core';
import { provideUiKit } from 'ic-angular-uikit';

export const appConfig: ApplicationConfig = {
  providers: [
    provideUiKit({
      // Thèmes proposés (et acceptés dans la préférence mémorisée).
      themes: ['france', 'france-dark', 'light', 'dark'],
      // Préférence par défaut : suivre le système…
      defaultTheme: 'system',
      // …avec votre paire de thèmes.
      systemThemes: { light: 'france', dark: 'france-dark' },
    }),
  ],
};`;

  protected readonly toggleSnippet = `import { Component, inject } from '@angular/core';
import { ThemeService, UiButton } from 'ic-angular-uikit';

@Component({
  selector: 'app-theme-toggle',
  imports: [UiButton],
  template: \`
    <button uiButton variant="outline" (click)="theme.toggle()">
      {{ theme.isDark() ? 'Thème clair' : 'Thème sombre' }}
    </button>
  \`,
})
export class ThemeToggle {
  protected readonly theme = inject(ThemeService);
}`;

  protected readonly subtreeSnippet = `<!-- Page dans le thème par défaut, encart aux couleurs du Brésil -->
<section data-ui-theme="bresil">
  <ui-card>…</ui-card>
</section>`;

  protected readonly apiSnippet = `import { flagThemeColors, generateUiTheme, uiThemeToCss } from 'ic-angular-uikit';

// Couleurs d'un drapeau, avec une suggestion principale / secondaire.
const colors = flagThemeColors('FR'); // { colors: [{ hex: '#000091', share: 34 }, …], primary, secondary }

// Thème complet, clair et sombre, contrastes vérifiés.
const theme = generateUiTheme({ name: 'france', primary: '#000091', secondary: '#e1000f', neutralTint: 0.4 });
theme.checks.every((c) => c.pass); // true
theme.notes;                        // ajustements faits pour l'accessibilité

const css = uiThemeToCss(theme);    // contenu du fichier ui-theme-france.css`;

  protected readonly overrideSnippet = `[data-ui-theme='france'],
[data-ui-theme='france-dark'] {
  /* Coins plus marqués pour ce thème */
  --ui-radius-md: 10px;
  --ui-radius-lg: 16px;
}`;
}
