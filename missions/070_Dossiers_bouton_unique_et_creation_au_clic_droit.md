# Mission 070 — Dossiers, bouton unique et création au clic droit

**Textothèque · 22 décembre 2026 · CODEX_VM · Développement**

Coucou Codex ❤️

**069a validée par David en recette humaine le 22 décembre 2026.** On passe aux quatre petits boutons de Dossiers. David veut un seul chevron à droite du titre. Pour créer un sous-dossier, il veut faire un clic droit là où il travaille, même si la sélection courante est ailleurs. Les libellés des menus contextuels de l’explorateur doivent enfin être alignés à gauche.

## Avant de commencer

Sur CODEX_VM, contrôler dépôt, distant, branche, `git status --short` et `git diff --stat`. Préserver le travail local. Synchroniser `main` par `git pull --ff-only origin main` avant intervention. Relire le brief synchronisé, [AGENTS.md](../AGENTS.md), [README.md](../README.md), [l’audit 015](../reports/015_project_state_audit.md), les rapports [050](../reports/050_Renommer_dossier_clic_droit_report.md), [057](../reports/057_Selection_actions_Edition_et_suppression_dossiers_vides_report.md) et [057a](../reports/057a_Suppression_dossier_avec_documents_deja_en_corbeille_report.md), puis le code actuel.

Base vérifiée avant le brief, `4cbe6ac`. Conserver **0.1.31 du 10 décembre 2026, schéma 6**, formats et dépendances inchangés. Aucun Setup ni migration. Profils, bibliothèques, préférences et journaux fictifs isolés dès le lancement. Ne toucher ni aux données personnelles, ni au profil STABLE, ni à Zenith Ice.

## 1. Un seul bouton en face de Dossiers

Dans [NavigationPane.tsx](../src/components/NavigationPane.tsx), remplacer les commandes globales `▸ ▾ + +/` par un seul petit bouton, à l’emplacement actuel à droite de « Dossiers ». Garder le style des chevrons individuels, la hauteur du bandeau et l’espace utile, même avec le volet étroit et sa barre de défilement. **Le grand + de Bibliothèque et Ctrl+N continuent de créer un document.** Conserver aussi les chevrons de chaque ligne.

| État visible des dossiers réels | Bouton | Action au clic |
| --- | --- | --- |
| Tout est replié | ▸ | Tout déplier, à tous les niveaux |
| Au moins une branche visible est ouverte, même en état mixte | ▾ | Tout replier en une fois |
| Aucun dossier | ▸ désactivé | Le clic droit sur le titre ou la zone vide permet de créer la première racine |

- Le bouton reflète l’état réel après chaque ouverture ou fermeture individuelle, après navigation et après relance. Ignorer les identifiants périmés et les enfants ouverts masqués par un parent fermé. Conserver le fonctionnement indépendant de **Non classés**.
- Infobulle et nom accessible annoncent la prochaine action, « Tout déplier » ou « Tout replier ». Bouton utilisable au clavier, focus visible. Une activation produit une seule action.
- Replier ne change ni document, ni sélection d’édition, ni brouillon. Une sauvegarde tardive ne doit pas rouvrir aussitôt la branche qu’on vient de fermer. Lors d’une véritable navigation vers un texte, y compris via Récents ou Favoris, révéler à nouveau son chemin. Préserver la mémorisation existante et les deux ordres de tri.

## 2. Clic droit, le lieu du clic fait foi

Dans la zone d’arborescence, réutiliser le menu contextuel existant. Proposer les commandes dans cet ordre. Séparer discrètement la création des actions existantes quand les deux groupes sont présents.

| Cible du clic droit | Commandes à afficher | Parent de « Nouveau dossier » |
| --- | --- | --- |
| Dossier réel, y compris chevron, icône, nom ou compteur | Nouveau dossier · Nouveau dossier racine · Renommer · Supprimer | Ce dossier, même fermé ou non sélectionné |
| Document classé dans l’arbre | Nouveau dossier · Nouveau dossier racine · Renommer · Mettre à la corbeille | Le dossier contenant ce document |
| Titre Dossiers, espace vide du volet d’arborescence ou message « Aucun dossier. » | Nouveau dossier racine | Aucun |
| Ligne Non classés ou espace vide de cette section | Nouveau dossier racine | Aucun |
| Document de Non classés dans l’arbre | Nouveau dossier racine · Renommer · Mettre à la corbeille | Aucun |

**Nouveau dossier racine** crée toujours au premier niveau, avec `parent_id = NULL`, quelle que soit la profondeur visée. Aucun parent fictif et aucune commande enfant ambiguë sans parent réel. Une ligne de document imbriquée dans celle d’un dossier ouvre un seul menu, celui du document. Ne détourner ni le menu d’édition d’un champ de saisie ni les gestes de défilement.

- Ouvrir ou fermer le menu préserve sélection, état des branches et brouillon. Capturer la cible du geste sans sélectionner d’abord le dossier. Ne jamais déduire le parent de la dernière sélection, du nom ou du document actif. Exemple de référence, A est sélectionné et B est fermé. Clic droit sur B puis « Nouveau dossier » crée exactement un enfant de B. « Nouveau dossier racine » au même endroit crée une racine.
- **Aligner toutes les entrées à gauche** avec une marge constante et une ligne entière cliquable, y compris Renommer, Supprimer, Mettre à la corbeille et Restaurer. Dans [app.css](../src/styles/app.css), limiter ce changement aux menus de l’explorateur. Préserver les menus de caractères et des documents spéciaux qui partagent des styles. Dans Tous les textes et Corbeille, conserver les commandes actuelles et leurs restrictions, sans ajouter les créations.
- Garder le menu entièrement visible près des bords et en bas de la fenêtre. Fermer au clic extérieur, à la perte de focus ou par Échap. Restaurer le focus au déclencheur avec Échap. Préserver l’ouverture clavier sur les lignes et rendre la création de la première racine accessible au clavier depuis le bandeau même sans dossier. Tester la touche Menu ou Maj+F10, les flèches et Entrée.
- Préserver le renommage en ligne, le double-clic, les protections des textes spéciaux, la restauration et les règles de suppression de 057a. Ne pas étendre cette mission aux menus natifs, au déplacement des dossiers ou aux substitutions.

## 3. Création et fiabilité

Réutiliser le parcours [handleCreateFolder](../src/App.tsx), [le service](../src/services/documents.ts) et [la création SQLite](../electron/database.ts). Conserver le nom initial « Nouveau dossier » et le comportement de création existant. Après succès, ouvrir les ancêtres nécessaires, sélectionner et rendre visible la nouvelle ligne dans l’ordre courant, sans déplier tout l’arbre. Vérifier le résultat par identifiant, bibliothèque et parent relus. Ne déplacer aucun texte.

Respecter la protection des modifications en cours et les corrections d’autosave de 067a. Une annulation laisse le brouillon intact et ne crée rien. Fermer les menus périmés. Si le parent disparaît ou si la bibliothèque change pendant une confirmation, refuser la cible obsolète, même avec des identifiants identiques. Aucun repli implicite vers la racine. Prévenir les doubles créations. Distinguer une écriture refusée d’une création déjà effectuée dont l’affichage échoue. Éviter toute nouvelle insertion automatique.

Suivre le [diagnostic local](../docs/DIAGNOSTIC_LOCAL.md) pour les incidents concernés. Distinguer annulation volontaire, échec et résultat vérifié. Ne consigner ni noms, ni contenu, ni chemins privés, ni identifiants métier. Aucune transmission. Actualiser [F1](../src/components/HelpDialog.tsx) pour les gestes et l’accès clavier, en conservant Présentation, Raccourcis, Version et Outils.

## 4. Recette ciblée

1. Compiler avec `npm.cmd run build`. Adapter [le banc explorateur](../scripts/electron-explorer-order-check.cjs) et les parcours concernés des [garde-fous UI](../scripts/electron-ui-safeguards-check.cjs) qui utilisent encore les quatre boutons. Rechercher les autres sélecteurs obsolètes. Tester les gestes visibles dans Electron sans maintenir de boutons cachés pour les tests.
2. Partir d’un arbre vide, créer une racine au clic droit puis essayer au clavier sur une autre base vide. Construire deux racines, des homonymes, trois niveaux, des textes classés et non classés. Exercer tous les contextes du tableau, dont le chevron d’un dossier fermé, le bas du volet et un document dont le parent diffère de la sélection. Après chaque création, vérifier le nombre de lignes ajoutées et le parent exact dans SQLite, la sélection et la visibilité. Recontrôler après relance.
3. Vérifier les états replié, mixte et déplié, les enfants masqués, Non classés, les deux tris et une navigation depuis Récents ou Favoris. Vérifier qu’ouvrir puis abandonner le menu ne change rien au document. Couvrir un brouillon, une annulation de confirmation, un refus de création et une cible devenue obsolète. Comparer les données, le message et le diagnostic. Rejouer les contrôles utiles de renommage, suppression, Corbeille, Ctrl+N et F1.
4. Comparer avant et après en clair et sombre, à contenu et largeur équivalents, notamment en fenêtre minimale de 980 × 640 et volet étroit. Fournir des captures lisibles du bouton dans les deux états, des menus dossier et document alignés à gauche et de l’accès racine sans dossier. Vérifier le focus, les barres de défilement et l’absence de rognage.

## 5. Remise

Retirer les seuls résidus d’essais identifiés, arrêter ses processus temporaires, préserver les services existants et rétablir les réglages temporaires. Vérifier le lancement DEV isolé après nettoyage.

Produire `reports/070_Dossiers_bouton_unique_et_creation_au_clic_droit_report.md` selon les rubriques du dépôt, avec commandes, résultats, preuves visuelles, limites, bilan du nettoyage et courte recette humaine. Contrôler le diff et l’index. **Rapport, commit et push sur `origin/main`, même pour un verdict PARTIEL, NO-GO ou BLOQUÉ.** Publier seulement les livrables de 070, sans push forcé. Comparer `git rev-parse HEAD` au SHA de `git ls-remote origin refs/heads/main`, vérifier les livrables distants et `git status --short --branch`. Transmettre verdict, liens et SHA vérifié, ou préciser le blocage.

**Arrêt pour la recette humaine de David, sans lancer la suite.** Bonne mission ! 🐿️
