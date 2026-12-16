# Journal des versions

Format inspiré de [Keep a Changelog](https://keepachangelog.com/fr/1.1.0/) ; numérotation [SemVer](https://semver.org/lang/fr/)
(en 0.x, une version mineure peut contenir des changements incompatibles).

## [0.6.1] — 2026-12-16

### Corrigé

- `ui-tabs` (variante `line`) : la liste des onglets n'affiche plus de barre de défilement verticale à droite
  (l'indicateur de l'onglet actif dépassait d'un pixel sous la liste, défilable en hauteur à cause de
  `overflow-x: auto`) ; le trait de base est une ombre interne et la liste ne défile plus qu'en largeur.
- `ui-chart` (barres horizontales) : le plus long libellé de catégorie n'est plus tronqué quand la place suffit
  (la gouttière gardait 2 px de moins que la largeur demandée par la troncature).

## [0.6.0] — 2026-12-15

### Ajouté

- `ui-map` : carte interactive (MapLibre GL JS, fourni par l'application et chargé à la demande) compatible
  OpenStreetMap (`osmBasemap()`, tuiles raster) et Atlas (`atlasBasemap()`, tuiles vectorielles, styles `bright`,
  `positron`, `dark-matter`, clé, langue ; variante sombre suivant le thème) ou tout style MapLibre
  (`styleUrlBasemap()`). Points d'intérêt (`markers`) : boutons focalisables, panneau (titre, description,
  coordonnées, `ng-template uiMapPopup`), `[(selected)]`, `fitMarkers`, liste accessible (`showList`) ; `mapClick`
  pour en ajouter. Position courante (« Ma position », suivi `trackLocation`) : point et cercle de précision, sans
  envoi de la position. Commandes de zoom dans un `ui-button-group`, gestes coopératifs, textes en français,
  attribution affichée par Angular, erreurs explicites (MapLibre absent, WebGL, clé ou origine refusée).
  `provideUiMap()`, `installUiMapWorkerPolicy()` (Trusted Types limitée au worker).
- `ui-button-group` : groupe de boutons (`role="group"`) accolés ou espacés, en ligne ou en colonne, taille commune,
  pleine largeur ; `uiButton` et `uiIconButton` s'y adaptent (coins partagés, boutons icônes carrés).

### Modifié

- Site de documentation : CSP `worker-src 'self'`, `img-src … blob:`, `connect-src` vers OpenStreetMap et Atlas,
  Trusted Types `default` (worker MapLibre seulement) ; `Permissions-Policy: geolocation=(self)` ; fichiers `.mjs`
  servis en `text/javascript` (nginx et serveur de développement).

## [0.5.0] — 2026-12-02

### Ajouté

- `ui-theme-builder` : générateur de thème — couleurs du drapeau d'un pays (couleurs mesurées sur flag-icons, part
  de surface, suggestion principale / secondaire, échange) ou couleurs libres ; teinte des gris ; variantes claire
  et / ou sombre ; aperçu avec les composants ; rapport de contraste WCAG AA et liste des ajustements ;
  téléchargement du thème (`ui-theme-<nom>.css`) ou des jetons (JSON), copie du CSS, essai sur toute la page.
- Génération par programme : `generateUiTheme()`, `uiThemeToCss()`, `uiThemeToJson()`, `flagThemeColors()`,
  `UI_FLAG_COLORS`, outils de couleur (`hexToOklch`, `contrastRatio`, `fitContrast`…). Contrastes AA garantis :
  texte ≥ 4,5:1 sur tous les fonds, contours et couleurs pleines ≥ 3:1 (vérifié sur les 250 drapeaux).
- Thèmes : jetons `--ui-color-secondary`, `-hover`, `-subtle`, `-subtle-hover`, `-text`, `--ui-color-on-secondary`
  (valeurs neutres par défaut, aspect inchangé) ; `provideUiKit({ systemThemes: { light, dark } })` : paire de thèmes
  suivie en mode `system` ; `ThemeService.toggle()` passe de `x` à `x-dark` quand les deux sont déclarés.
- `ui-avatar` : photo, initiales sur une teinte stable dérivée du nom (`avatarInitials()`, `avatarColorIndex()`),
  ou icône ; repli sur les initiales si l'image ne se charge pas, image sans référent ; pastille de statut
  (`online`, `away`, `busy`, `offline`, formes distinctes) lue avec le nom ; tailles `xs` à `xl`, formes `circle`,
  `rounded`, `square`, `decorative`.
- `ui-avatar-group` : avatars superposés, « +N » au-delà de `max`, nom accessible en une phrase.
- `ui-list` + `ui-list-item` (`[uiListStart]`, `[uiListEnd]`) : listview — titre, description, méta ; modes
  `static` (liste), `action` (ligne entière bouton ou lien, actions de fin cliquables à part) et `single` /
  `multiple` (motif ARIA « listbox » : flèches, Origine / Fin, premières lettres, Maj + flèches, Ctrl + A ;
  `[(value)]` ou formulaires) ; `divided`, `density`, `loading` (squelettes), `emptyText`.
- `ui-flip-card` : carte à deux faces réutilisable (`[uiFlipCardFront]`, `[uiFlipCardBack]`), `[(flipped)]`,
  `flip()` / `showFront()` / `showBack()`, `flipChange` ; bouton `button[uiFlipCardToggle]` dans la carte ou
  ailleurs (`[uiFlipCardToggle]="carte"`, `aria-pressed`, `aria-controls`) ; retournement `horizontal` ou
  `vertical`, hauteur du recto (verso qui défile, focalisable), de la plus grande face ou du conteneur, chaque face
  défilant (`sizing` : `front`, `max`, `fill`), habillage
  `outlined` / `elevated` / `plain` ; faces nommées, face cachée inerte, changement annoncé, focus déplacé vers la
  face visible, que le retournement vienne d'un bouton, de `flip()` ou de la liaison `[flipped]` ; sans animation si
  l'utilisateur le demande.
- `ui-chart` : graphiques SVG sans dépendance — barres (groupées, empilées, horizontales), histogramme
  (`histogramBins()`), courbes, aires, secteurs et anneau (au-delà de `maxSlices` parts, regroupement « Autres »).
  Palette `--ui-chart-1…8` validée pour le daltonisme en clair et en sombre (la couleur suit la série) ; infobulle au
  survol, parcours au clavier annoncé, légende pour masquer une série ; `exportAs()` : PNG à fond transparent, JPEG,
  Excel (.xlsx), XML, JSON. Les images sont dessinées sur un canvas depuis la même géométrie que l'écran (aucune URL
  `blob:`/`data:` à autoriser dans la CSP `img-src`), dans les couleurs du thème clair par défaut.
- `ui-chart-card` : carte qui se retourne (construite sur `ui-flip-card`) — graphique au recto, tableau des données au verso (`[(flipped)]`), menu
  d'export au clavier (`exportFormats`), face cachée inerte, sans animation si l'utilisateur le demande.
- Export : `tableToXml()` (XML échappé, colonnes en attributs), `chartTable()`, `exportChartData()`,
  `renderChartImage()`.
- `ui-country-select` : sélecteur de pays (motif ARIA « combobox » + « listbox ») avec drapeaux ; recherche sans accents
  sur le nom ou le code, noms dans la langue de `locale` (`Intl.DisplayNames`, aucune liste de noms embarquée) ;
  choix unique (`'FR'`) ou multiple (puces, `maxSelected`) ; `preferred` (« Suggestions »), `groupByContinent`,
  `countries` / `exclude`, `showCode` ; compatible `formControl` / `ngModel` / `[(value)]` et `Validators.required`.
- `ui-flag` : drapeau d'un pays ou d'une entité (`eu`, `un`, `gb-eng`…), formes `rect` / `square` / `round`, nom
  accessible en français ou `decorative`. Source au choix avec `provideUiFlags()` : `flagIconsCss()`
  ([flag-icons](https://github.com/lipis/flag-icons), MIT — dépendance facultative à installer), `flagImages(url)` ou
  `emojiFlags()` (défaut, sans dépendance).
- Thèmes : jetons `--ui-chart-1…8` et `--ui-chart-on-1…8` (texte posé sur une couleur de série).
- Données pays : `uiCountries(locale)`, `countryName`, `countryContinent`, `continentName`, `searchCountries`,
  `normalizeCountryCode` (250 codes ISO 3166-1 alpha-2 + Kosovo, répartis par continent).

### Modifié

- Site de documentation : la CSP autorise les images et vidéos `https:` (`img-src 'self' data: https:`,
  `media-src 'self' https:`), pour essayer le champ « Adresse » du sélecteur de médias avec des médias externes.
- Variantes `secondary` de `uiButton`, `uiIconButton`, `uiFab` et `ui-speed-dial` : couleurs `--ui-color-secondary*`
  (identiques aux précédentes dans les thèmes fournis).
- `ui-dashboard` : les widgets à deux faces reposent sur `ui-flip-card` (mode `fill`). Comportement inchangé
  (bouton de l'en-tête, faces qui défilent et deviennent focalisables), avec en plus l'annonce du changement de face
  et le déplacement du focus quand il était sur la face qui disparaît. Les classes internes `.ui-widget__face*`
  deviennent `.ui-flip-card__face*` ; les variables `--ui-widget-bg` et `--ui-widget-back-bg` restent valables.

### Corrigé

- `ui-dialog` : impossible de placer le curseur dans un champ (ou de sélectionner du texte) à la souris dans un
  dialogue — tous les dialogues, dont le sélecteur de médias (champ « Adresse »). L'expression
  `(mousedown)="pressedOnBackdrop = …"` valait `false` pour un clic dans le contenu, et Angular annulait alors
  l'événement.
- `ui-media-picker` : l'aperçu d'une adresse se charge après une pause de frappe (plus de requête vers un site tiers
  à chaque caractère) ; une image refusée par la politique de sécurité du site (CSP) est signalée avec son domaine
  et la directive à compléter (`img-src` / `media-src`), une adresse injoignable avec un conseil de vérification.
- `ui-image` : une image refusée par la CSP est reconnue (événement `securitypolicyviolation`) : message dédié
  (`blockedText`), pas de bouton Réessayer inutile ; `failed` indique la raison (`blocked` ou `error`).

## [0.4.0] — 2026-12-01

### Ajouté

- `ui-date-field` : champ date (`AAAA-MM-JJ`) ou date et heure (`type="datetime"`, `AAAA-MM-JJTHH:mm`) ; saisie
  en français (« 24/12/2026 », « 24.12.26 14h30 ») ou calendrier (Alt + ↓) avec réglage de l'heure ; `min` / `max`
  (ou `'today'`), `dateFilter`, `minuteStep`, numéros de semaine ; erreurs `date`, `minDate`, `maxDate` en français ;
  compatible `formControl` / `ngModel` / `[(value)]`.
- `ui-date-range-field` : champ de période (début et fin incluses), saisie en français ou calendrier — premier choix
  pour le début, second pour la fin, aperçu au survol et au clavier ; raccourcis (« 7 derniers jours », « Ce mois-ci »…,
  `presets` personnalisables, masqués hors bornes) ; durée affichée ; `min` / `max`, `maxDays`, `dateFilter` ; valeur
  `{ start, end }` ou `null` ; erreurs `date`, `dateRangeIncomplete`, `dateRangeOrder`, `minDate`, `maxDate`,
  `dateRangeMaxDays` en français ; `rangeSelected`.
- `ui-date-picker` : calendrier mensuel accessible (motif ARIA « date picker », clavier complet), utilisable seul ;
  mode période (`rangeStart` / `rangeEnd`).
- `ui-calendar` : agenda en vues mois, semaine, jour et liste ; journées entières et événements sur plusieurs jours,
  chevauchements côte à côte, ligne de l'heure actuelle, « + N autres », `eventClick`, `dateClick` (création),
  `rangeChange` (chargement), template `uiCalendarEvent`.
- `ui-scheduler` : planning de plusieurs personnes (une ligne chacune) en vues jour, semaine et mois ; événements
  partagés (`resourceIds`), couloirs sans recouvrement, heures non travaillées grisées (`workHours`), colonne des
  personnes fixe au défilement, `eventClick`, `slotClick`. **Groupes de personnes** (`groups`, `groupId`) : en-têtes
  repliables (`[(collapsedGroups)]`, `expandAll()`, `collapseAll()`), événements destinés à un groupe, vue d'ensemble
  des événements des membres quand le groupe est replié, « Sans groupe » ; `eventClick` / `slotClick` indiquent la
  personne ou le groupe.
- Outils de dates (`toDate`, `toIsoDate`, `parseFrenchDate`, `monthMatrix`, `isoWeek`, `uiDateFormat`…) et modèle
  d'événement commun (`UiCalendarEvent`, `resolveEvents`, `layoutDay`, `assignLanes`, `eventLabel`).
- Validation : option `priority` de `UiFieldValidation.attach()` (erreur affichée en premier).
- `ui-segmented-control` + `ui-segment` : contrôle segmenté (options côte à côte dans une piste, comme un sélecteur de
  thème) en choix unique (radios natifs, flèches) ou multiple (`multiple`, cases à cocher, valeur en tableau rangé dans
  l'ordre des options, `maxSelected`) ; icônes seules (`iconOnly`, libellé en nom accessible et infobulle), compteurs
  (`badge`), tailles, `fullWidth`, options désactivées ; compatible `formControl` / `ngModel` / `[(value)]` et
  `Validators.required`.
- `ui-stepper` + `ui-step` : assistant en étapes, en-tête numéroté (à faire, en cours, terminée, à corriger) en ligne
  (`labelPosition` `end` / `bottom`) ou vertical ; mode `linear` avec `stepControl` (erreurs révélées et focus sur le
  premier champ invalide), étapes `optional`, `editable`, `error`, `completed`, `icon`, contenu paresseux
  (`ng-template uiStepContent`) ; boutons `uiStepperNext` / `uiStepperPrevious`, méthodes `next()`, `previous()`,
  `select()`, `reset()`, sorties `selectionChange` et `completedAll` ; focus sur le titre de l'étape et progression
  annoncée ; `headerOnly` pour un simple indicateur de progression ; pastilles seules quand la place manque.
- `ui-pager` : pagination autonome — Première / Précédente / numéros / Suivante / Dernière, position « 21–30 sur 245 »,
  choix du nombre par page (premier élément gardé visible), `total` ou `pageCount`, `siblings` / `boundaries`, nombre
  de boutons constant (`pagerItems()`), modes `full` (compact automatique quand la place manque), `compact` (avec
  saisie `jumpTo`) et `simple` ; focus conservé quand le bouton utilisé devient indisponible ; position annoncée.
- `ui-progress` : indicateur de progression en cinq visualisations (`type`) — `bar` (rayures animées, tampon,
  indéterminée, valeur dans la barre), `circle` (anneau, contenu projeté au centre, indéterminé), `gauge` (demi-cercle
  avec aiguille et bornes, `role="meter"`), `segments` (blocs discrets) et `stacked` (parts avec légende, couleurs
  `tone` ou CSS filtrées) ; `min` / `max`, `format` (`percent`, `value` + `unit`, `fraction`, fonction), `tone` ou
  `thresholds` ; `aria-valuenow` / `valuetext`, annonces par paliers (`announceStep`), animations réduites sur demande.
- `uiIconButton` (`button` ou `a`) : bouton icône seule avec libellé obligatoire (`label` ou `aria-label`) repris en
  info-bulle, variantes, tailles `sm` / `md` / `lg`, formes ronde ou carrée, pastille (`badge`, « 99+ ») annoncée dans
  le nom accessible, chargement, bouton bascule (`[(pressed)]`, `aria-pressed`, `iconPressed`).
- `uiFab` : bouton d'action flottant, simple ou étendu (icône + libellé), repli automatique au défilement
  (`collapseOnScroll`), positions `bottom-end`, `bottom-start`, `top-end`, `top-start`, `bottom-center` ou `static`,
  `contained` (positionné dans un conteneur), marges de sécurité des écrans à encoche.
- `ui-speed-dial` + `uiSpeedDialAction` : FAB ouvrant un menu d'actions (motif ARIA « menu button ») — focus sur la
  première action, flèches, Début / Fin, Échap et retour du focus, fermeture au clic extérieur, directions
  haut / bas / gauche / droite, `[(open)]`, `actionSelected`.

### Corrigé

- `ui-date-field` : le calendrier est replacé une fois son contenu affiché et reste dans la fenêtre (hauteur limitée,
  défilement interne) au lieu de toucher le bord de l'écran sur mobile.

## [0.3.0] — 2026-11-24

### Ajouté

- `ui-file-manager` : gestionnaire de fichiers — dossiers et fil d'Ariane, vignettes ou liste détaillée, recherche
  et tri, sélection simple ou multiple (souris et clavier, motif ARIA « listbox »), nouveau dossier, renommage,
  suppression confirmée, couper / coller et glisser-déposer, envoi par bouton ou dépôt avec progression et
  annulation, menu contextuel, filtre `accept`, lecture seule.
- `ui-file-picker` : champ de formulaire pour choisir un ou plusieurs fichiers ou médias dans une bibliothèque
  (dialogue `ui-file-manager`, envoi compris) ; éléments affichés en liste ou en vignettes, retrait, ordre
  modifiable (`reorderable`), `maxFiles`, `accept` ; valeur `UiFileEntry | null` ou tableau (`multiple`),
  compatible `formControl` / `ngModel` / `[(value)]` et `Validators.required`.
- `UiFileSource` : source de fichiers commune (`list` obligatoire, autres opérations facultatives) ;
  `uiHttpFileSource()` (API REST) et `uiMemoryFileSource()` (démonstrations, tests) ; `ui-file-icon`,
  `fileFamily()`, `entryMatchesAccept()`, `validateFileName()`.
- `ui-media-gallery` : galerie d'images et de vidéos (grille ou mosaïque, légendes) et visionneuse plein écran
  (précédent / suivant au clavier ou par balayage, préchargement des voisines, vidéos par `ui-media-player`, y
  compris YouTube / Vimeo, miniatures, retour du focus).
- `ui-media-picker` : choix d'une image ou d'une vidéo (bibliothèque ou adresse), texte alternatif obligatoire
  pour une image (sauf image décorative cochée), légende ; `pick()` renvoie une promesse.
- `ui-rich-text-editor` : bouton « Image ou vidéo » avec `[mediaSource]` (ou `[media]`), figures insérées après le
  paragraphe courant, retirées par leur bouton ou Retour arrière ; `insertMedia()`.
- Liste blanche HTML : option `media` (désactivée par défaut) de `parseRichText()`, `sanitizeRichText()`,
  `serializeRichText()` et `ui-rich-text` (`[media]`) — `figure > img | video` (+ `figcaption`), adresses http(s) ou
  relatives seulement, filtre `allowUrl` ; `createRichTextFigure()`, `safeRichTextMediaUrl()`.

### Modifié

- `ui-file-manager` : à l'ouverture d'un dossier au clavier, le focus passe au premier élément une fois le contenu
  chargé (il était perdu quand la source répondait de façon asynchrone).
- La valeur de l'éditeur ne se termine plus par un paragraphe vide (`<p><br></p>` après une ligne ou une figure).

### Documentation

- Onglet « Côté serveur » du gestionnaire de fichiers : API Symfony et Node.js (propriétaire vérifié, UUID v7,
  type réel des fichiers, SVG / HTML refusés, quota, `nosniff` + CSP `sandbox`, requêtes partielles), validées par
  un banc de 44 contrôles. Éditeur : variantes « médias » des nettoyeurs Symfony HtmlSanitizer et sanitize-html.

## [0.2.0] — 2026-11-23

### Ajouté

- `ui-context-menu` et `[uiContextMenuTrigger]` : menu contextuel (clic droit, appui long, clavier), sous-menus,
  éléments cochables, raccourcis, actions destructrices ; `openAt()` / `openFor()` pour un bouton « ⋯ ».
- `uiMenuItem` : `checked`, `checkMode`, `shortcut`, `keyshortcuts`, `tone` ; `ui-menu-separator`.
- `ui-rich-text-editor` : éditeur WYSIWYG (titres, citation, code, gras, italique, souligné, barré, listes, liens,
  ligne horizontale, historique), compatible formulaires et validation (`richTextMaxLength`).
- `ui-media-player` : musique et vidéos (fichiers avec sous-titres, vitesse, image dans l'image, plein écran ;
  YouTube / Vimeo chargés au clic et pilotés par messages), liste de lecture, répétition, formats alternatifs,
  clavier, Media Session.
- `ui-audio-visualizer` : 5 visualisations prédéfinies (barres, miroir, onde, cercle, égaliseur).
- `ui-mini-player` : lecteur miniature (barre d'application) suivant le lecteur actif (`UiMediaHub`).
- `ui-rich-text` et `sanitizeRichText()` / `parseRichText()` / `richTextToPlainText()` : affichage et nettoyage de HTML
  riche par liste blanche, sans `innerHTML`.
- `ui-chat` : conversation avec une IA. Réponse en flux rendue en Markdown sans `innerHTML` (titres, listes,
  tableaux, blocs de code avec bouton Copier, liens filtrés, images jamais chargées) ; Arrêter (Échap), régénérer,
  réessayer, copier, avis 👍 / 👎, suggestions, horodatage, emplacements d'en-tête et de saisie ; réponse complète
  annoncée aux lecteurs d'écran.
- Thème **`imperium-dark`** (Imperium Clan, néo-héroïque) : obsidienne `#0C0E14`, ardoise forgée `#151924`,
  or antique `#D4AF37`, saphir arcanique ; titres en Cinzel capitales, nom du clan en UnifrakturCook, interface en
  Inter, code en JetBrains Mono (polices à charger par l'application, par exemple avec @fontsource). Boutons, onglets,
  menus, cartes et dialogues habillés sans changer d'API ; champs, tableaux et listes restent sobres. Contrastes
  vérifiés (variantes « texte » pour le cramoisi et l'améthyste). Jetons `--ui-branch-*`, `--ui-ornament-color`,
  `--ui-font-family-display`, `--ui-font-family-blackletter`.
- Composants Imperium : `ui-ornament` (coin à volutes, nœud, fleuron, losange), `ui-arabesque-frame` (variantes
  `standard`, `imperial` et une par branche ; ornements `full`, `corners`, `none`), `ui-banner-header`,
  `ui-section-divider`, `ui-branch-badge` (Joueurs, Développeurs, Communicants, Ciné & séries),
  `ui-framed-avatar`, `ui-member-card` (plusieurs branches, présence), `ui-event-card` (statut calculé),
  `ui-feed-post` (annonce, épinglage, date relative), `ui-stat-block` (tendance accessible).
- `ui-loader` : 9 loaders prédéfinis en CSS (`spinner`, `ring`, `dots`, `pulse`, `bars`, `orbit`, `grid`, `line`,
  `skeleton`), annoncés aux lecteurs d'écran, adoucis si les animations sont réduites ; taille, couleur, vitesse,
  délai d'apparition. Choix **global** (`provideUiLoader()` dans la configuration de l'application), **par zone**
  (`providers` d'un composant), **local** (`type`), modifiable à l'exécution (`UiLoaderDefaults.set()`) ; loaders
  personnalisés enregistrés par nom (`loaders`). Le bouton `loading` (nouvelle entrée `loader`) et le lecteur
  multimédia utilisent ce loader.
- `ui-image` : emplacement réservé (`ratio`, `width` / `height`), téléchargement à l'approche de la fenêtre
  (`preloadMargin`) ou immédiat (`priority`), loader puis fondu après décodage, `srcset` / `sizes`, aperçu flou
  (`placeholderSrc`), image de secours, message et bouton Réessayer, calque `[uiImageOverlay]`, `src` à `null` en
  attente. Service `UiImagePreloader` pour précharger les images à venir.
- `ui-table` : export des données affichées, activable avec `exportable` (bouton « Exporter ») : CSV (séparateur `;`,
  UTF-8 avec BOM pour Excel, injection de formules neutralisée), Excel `.xlsx` (généré sans dépendance : en-tête figé,
  filtre automatique, nombres et dates typés) et JSON. Respecte recherche, filtres, tri, colonnes visibles et leur
  ordre ; avec la pagination, toutes les lignes ou la page affichée. `exportFormats`, `exportFilename`,
  `exportOptions`, événement annulable `exportRequest` (export côté serveur), méthodes `exportData()` /
  `exportTable()`, colonnes `exportable: false` et `exportValue`. Fonctions `tableToCsv()`, `tableToXlsx()`,
  `tableToJson()`.
- `uiChatHttpTransport()` : transport `HttpClient` (`POST { messages }`, flux NDJSON) ; un transport peut aussi
  renvoyer un `Observable`, un `AsyncIterable` ou une `Promise`. `renderChatMarkdown()` / `chatMarkdownToText()`.

### Documentation

- Onglet « Côté serveur » du chat : Angular, Symfony et Node.js avec le SDK officiel d'Anthropic (clé côté serveur,
  limite de débit, validation de l'historique, annulation à la déconnexion).
- Le menu de la documentation charge un index léger : bundle initial ramené de 758 à 575 ko.

## [0.1.1] — 2026-11-23

Aucun changement de code : mise à jour de la page npm.

### Documentation

- Site de documentation officiel : <https://angular.uikit.imperiumclan.fr/> (lien « Homepage » de la page npm et
  README du paquet).
- README : consultation hors ligne avec l'image Docker `iemperor/ic-angular-uikit-docs`.

## [0.1.0] — 2026-11-23

Première version publiée.

### Ajouté

- **Mise en page** : `ui-layout` + `ui-sidebar` (colonnes gauche / droite, rail d'icônes, redimensionnement, tiroir
  mobile), `ui-app-bar` (navigation repliable), `ui-jumbotron`.
- **Actions** : `uiButton` (primary, secondary, outline, ghost, success, warning, danger ; icônes ; boutons bascule),
  `ui-toolbar` (motif ARIA toolbar).
- **Formulaires** : `ui-text-field`, `ui-textarea`, `ui-select`, `ui-checkbox`, `ui-radio-group`, `ui-switch`,
  `ui-file-upload`, avec validation graphique et messages personnalisables (`provideUiValidation`).
- **Navigation** : `ui-menu` + `ui-submenu` (vertical / horizontal, multi-niveaux), `ui-tabs` (horizontaux / verticaux).
- **Affichage** : `ui-badge`, `ui-card` (horizontale), `ui-carousel`, `ui-dashboard` (widgets déplaçables,
  redimensionnables, à deux faces, catalogue par catégories), `ui-icon` (Font Awesome, Material, Bootstrap Icons,
  Lucide, SVG), `ui-org-chart`, `ui-ribbon`, `ui-table` (tri, recherche, filtres, colonnes, pagination),
  `ui-season-effects`.
- **Retours & superpositions** : `ui-alert`, `ui-dialog`.
- **Thèmes** : `light`, `dark`, `season-light`, `season-dark`, jetons CSS `--ui-*`, `ThemeService`.
