# Architecture Frontend — Angular 18 Mobile-First

> **Statut** : Architecture alignée sur la vision consolidée.
> **Principe absolu** : **ce site a pour but d'exister essentiellement sur téléphone** (`360px–430px` en portrait). Chaque écran — y compris la recherche Tinder, la liste catalogue/administration, l'édition de fiche et la gestion des utilisateurs — doit être pensé d'abord pour le pouce sur smartphone, puis s'adapter proprement sur tablette/desktop.

---

## 1. Découpage par Features (Architecture modulaire)

```text
src/app
├── core/                      # Transversal : config, intercepteurs HTTP, auth (identifiant/mot de passe + rôles USER/REVIEWER/ADMIN), bottom nav
├── shared/                    # Composants UI mobiles réutilisables (tinder-card, confirm-dialog, horizontal-bar-chart, donut-chart)
└── features/
    ├── discover/              # Accueil : barre de recherche libre (exemples guidés) + pile de fiches Tinder swipables + bouton ↩ Retour + sauvegarde match
    │   ├── domain/            # Modèles TypeScript (EquipmentCardMatch, MatchInfo, TinderSearchQuery)
    │   ├── infrastructure/    # Adapters HTTP vers DiscoveryController
    │   └── ui/                # Barre libre + exemples cliquables + deck de cartes swipables
    ├── equipment-admin/       # Liste paginée Bois / Revêtements : lecture seule pour tous, mise en Match rapide, édition complète si droit REVIEWER
    │   ├── domain/            # Blade, Rubber, ExpertReview, AdminPaginationState
    │   ├── infrastructure/    # Adapters HTTP vers /api/admin/blades & /api/admin/rubbers
    │   └── ui/                # Liste mobile (image, nom, marque couleur distincte, filtres sobres), fiche éditable, enregistrement unique & modale dirty
    ├── stats/                 # Statistiques mobile-first (lazy-loaded /stats) : presets 1-tap, bottom-sheet de filtres, graphiques SVG/CSS + drill-down
    │   └── ui/                # Sélecteur Bois/Revêtements, ruban de vues rapides, mini-KPI, switch métrique, barres/donut interactifs & liste drill-down
    ├── favorites/             # Historique des matchs sauvegardés par l'utilisateur connecté (+ filtre Tous/Bois/Revêtements + requête associée + suppression)
    │   ├── domain/
    │   ├── infrastructure/
    │   └── ui/
    ├── auth/                  # Connexion / inscription (identifiant + mot de passe ; rôle USER par défaut)
    │   ├── domain/
    │   ├── infrastructure/
    │   └── ui/
    └── user-admin/            # Page réservée au droit ADMIN (lazy-loaded) : liste utilisateurs filtrable par identifiant + gestion des rôles
        ├── domain/
        ├── infrastructure/
        └── ui/
```

---

## 2. Règles UX Mobile-First & Composants Clés

1. **Smartphone-first strict (`360px–430px`)** :
   - Navigation par **barre inférieure (`bottom-nav`)** accessible au pouce (4 entrées visiteur, 5 connecté max).
   - **Jamais de tableaux horizontaux lourds** : les listes (bois, revêtements, utilisateurs, historique de matchs) utilisent des **cartes compactes empilées**.
   - Les fiches détaillées et formulaires s'ouvrent en **vue plein écran / slide-over** avec barre d'action sticky (`Fermer` + `Enregistrer`).
   - Zones tactiles d'au moins `44×44px`, champs lisibles sans zoom involontaire (`font-size >= 16px` sur les inputs iOS).
2. **Affichage de la liste Bois / Revêtements (`equipment-admin`)** :
   - Chaque carte affiche clairement : **l'image** du bois ou revêtement, le **nom**, et **la marque dans une couleur différente** (accent visuel distinct du nom).
   - **Filtres sobres (« différents filtres mais pas trop »)** : recherche texte + 2 à 3 filtres essentiels compacts (marque, catégorie `DEF`→`OFF+`, et type de revêtement ou construction/poids).
   - **Pagination configurable** : choix du nombre d'éléments visibles par page (`10`, `20`, `50`, `100`).
   - **Lecture seule automatique** pour les visiteurs non connectés et les utilisateurs sans droit `REVIEWER` ; édition complète + bouton d'enregistrement unique + pop-up de confirmation si non enregistré (`isDirty`) activés pour les **`REVIEWER`**.
3. **Recherche exclusive & Gabarit rigide des fiches Tinder (`EquipmentCardMatch`)** :
   - **Choix exclusif `Bois` ou `Revêtements`** (jamais les deux simultanément dans une même recherche) : basculer d'un type à l'autre réinitialise la recherche et adapte automatiquement le placeholder ainsi que les **suggestions de recherche dédiées** (groupées par thème).
   - **Aucun résultat avant recherche** : à l'ouverture (ou après réinitialisation), seules la barre de recherche, le sélecteur `Bois / Revêtements` et les suggestions guidées sont affichés ; la pile de fiches Tinder n'apparaît qu'après soumission d'une requête ou clic sur une suggestion.
   - Un composant partagé `EquipmentTinderCardComponent` affiche toujours les 3 mêmes blocs complets :
     1. **Le matériel dans son entièreté** (`Blade` ou `Rubber` complet : photo HD, nom, marque de couleur distincte, catégorie, toutes les specs et métadonnées).
     2. **Les informations de correspondance (`matchInfo`)** : `% match` par rapport à la recherche + badges des critères matchés.
     3. **La liste complète des avis** (experts + constructeur en bullet points).
     4. **Raccourcis « Trouver des équivalents » (`🔁 Modèles similaires`)** : lance une recherche par similarité vectorielle (`pgvector`) + plis/specs avec 3 raccourcis rapides (`🎯 + Contrôle`, `⚡ + Rapide`, `🪶 + Léger`), également accessible par un bouton icône rapide sur chaque ligne du **Catalogue** et depuis la fiche détail.
     5. **Partage d'une fiche en 1 tap (`📤 Partager` + URLs dédiées `/blade/:slug`, `/rubber/:slug`)** : déclenche le partage natif smartphone (`navigator.share` → WhatsApp, SMS, club) avec repli automatique en copie presse-papiers sur desktop, et balises OpenGraph (`og:title`, `og:description`, `og:image`) injectées côté serveur pour un aperçu riche dans WhatsApp/SMS.
4. **Statistiques mobile-first (`stats` — route `/stats`, voir `table-tennis-backend/docs/06-statistiques.md`)** :
   - **Principe symétrique « Filtres d'entrée (N) → Sortie sélectionnable (1) »** sur 3 périmètres : **`🏆 Pros`** *(circuit pro WTT & `playStyleTags`)*, **`🏓 Bois`** et **`🔴 Revêt.`** *(catalogue)*.
   - **Exemples bidirectionnels directs** : saisir/choisir le tag *« rotation coup droit »* en entrée → sortir la répartition des *Marques jouées* ; ou inversement filtrer le bois *« Butterfly Viscaria »* en entrée → sortir la proportion des *Tags de jeu (`playStyleTags`)* caractérisant ses joueurs.
   - **Graphique visible immédiatement** sans mur de filtres au-dessus : sélecteur de sortie rapide en ruban horizontal + tiroir mobile (`bottom-sheet`) `🎛 Filtres (N)` regroupant tous les filtres d'entrée (tags, modèles de bois/CD/RV avec recherche, marques, classement WTT, pays, genre, prise, main, tranches poids/dureté) et puces actives supprimables en 1 tap.
   - **Visualisations adaptées au format portrait, sans dépendance lourde** (composants SVG/CSS natifs `HorizontalBarChartComponent` et `DonutChartComponent` dans `shared/components/`) :
     - **Barres horizontales tactiles** (`min-height: 44px`) par défaut pour les dimensions multi-valeurs (`PLAY_STYLE_TAG`, `ALL_BRANDS` : % calculé sur les joueurs correspondants) et à > 6 valeurs (regroupement automatique `"Autres"` au-delà du Top 8).
     - **Donut SVG** pour les répartitions exclusives courtes (≤ 6 catégories) avec **légende en grille 2 colonnes en dessous** (jamais sur le côté droit).
   - **Drill-down au tap** : toucher une barre ou une part affiche dessous les joueurs pros (raquette complète Bois/CD/RV cliquable vers le catalogue) ou les fiches matériels (+ bouton `♡/♥ Match`).
5. **Historique des matchs (`favorites`)** :
   - Réservé aux utilisateurs connectés (`USER`+) : hors connexion, l'onglet `Matchs` est masqué dans la barre inférieure (et l'accès direct à `/favorites` ou le clic sur le bouton `Match` d'une fiche invite explicitement à se connecter). Une fois connecté, affiche les matchs enregistrés filtrables par **`Tous / Bois / Revêtements`** avec la **requête de recherche associée** et permet de supprimer chaque match en un geste.
6. **Gestion des utilisateurs (`user-admin`)** :
   - Visible et accessible uniquement si le compte possède le droit **`ADMIN`** : champ de filtre par **identifiant (`username`)** + cartes utilisateurs avec toggles pour attribuer/retirer `REVIEWER` et `ADMIN`.
7. **Architecture technique Angular** :
   - **Standalone Components & Signals** (`signal`, `computed`), séparation stricte `ui/` ↔ `infrastructure/` ↔ `domain/`, et **Lazy Loading** par feature dans `app.routes.ts`.

---

## 3. Navigation mobile inférieure (`bottom-nav`)

- **Découvrir** *(Accueil : sélecteur exclusif Bois / Revêtements + recherche libre + suggestions adaptées → fiches Tinder swipables avec bouton `↩ Retour`)*
- **Catalogue / Admin** *(Liste paginée Bois / Revêtements : lecture seule pour tous, mise en Match rapide, édition si `REVIEWER`)*
- **Stats** *(Public : vues rapides 1-tap, tiroir de filtres mobile, graphiques SVG/CSS adaptatifs & drill-down vers les fiches)*
- **Matchs (N)** *(Visible uniquement une fois connecté — historique filtrable `Tous / Bois / Revêtements` + requête associée)*
- **Compte** *(Connexion / déconnexion — et accès rapide à **Gestion utilisateurs** si le compte a le droit `ADMIN`)*

<!-- TODO: préciser la palette de couleurs exacte (notamment la couleur d'accent dédiée à la marque) et le thème clair/sombre -->
