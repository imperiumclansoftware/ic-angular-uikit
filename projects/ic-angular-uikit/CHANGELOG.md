# Journal des versions

Format inspiré de [Keep a Changelog](https://keepachangelog.com/fr/1.1.0/) ; numérotation [SemVer](https://semver.org/lang/fr/)
(en 0.x, une version mineure peut contenir des changements incompatibles).

## [Non publié]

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
