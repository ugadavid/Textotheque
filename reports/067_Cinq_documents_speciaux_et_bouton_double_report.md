# Rapport — 067 · Cinq documents spéciaux et bouton à double action

**GO pour recette humaine** sur CODEX_VM, le 22 décembre 2026. Compilation et 16 contrôles ciblés réussis. Application **0.1.31 du 10 décembre 2026**, schéma **6**.

**Ne pas ouvrir une bibliothèque passée en v6 avec la STABLE limitée à la v5.** Le numéro applicatif reste identique. Faire la recette avec des données fictives isolées. La base par défaut migre au démarrage.

## Objectif

Donner un accès direct à Me rappeler, Envie, Idées, TODO et TODO NOW! Chaque bibliothèque garde ses propres textes. David reste seul responsable du tri du TODO historique.

## Fichiers modifiés

- `electron/database.ts`, `electron/special-roles.ts`, `db/schema.sql`, `electron/main.ts`, `electron/preload.cts` et `electron/diagnostic.ts` pour les rôles, la migration et l’ouverture vérifiée.
- `src/App.tsx`, `src/components/{SpecialButton,EditorPane,DocumentCatalog,NavigationPane,HelpDialog}.tsx`, styles, service documents, types et `tsconfig.app.json` pour le bouton partagé et les commandes.
- [Témoin v5](../scripts/fixtures/schema-v5.sql), [banc SQLite](../scripts/electron-special-todo-check.cjs), [parcours Electron](../scripts/electron-special-documents-check.cjs) et adaptations des contrôles de version, du preload et du diagnostic.
- `AGENTS.md`, [contrat SQLite](../docs/DB_ROADMAP.md), [guide du diagnostic](../docs/DIAGNOSTIC_LOCAL.md), rapport et quatre captures.

## Fonctionnement ajouté ou correction apportée

La flèche présente les cinq rôles, leur éventuel titre personnalisé et une coche. Le clic principal rouvre le dernier choix. Un titre vide reprend le libellé du rôle. L’infobulle conserve le titre long. Fichier → Ouvrir le TODO et Ctrl+Shift+T visent toujours le TODO historique. F1 explique la différence.

Le rôle est absent de l’arborescence ordinaire et protégé contre la Corbeille. Le texte garde les mécanismes communs d’édition, de classement, de recherche, d’export et de sauvegarde. Le catalogue distingue les rôles même en cas d’homonymie.

## Choix techniques

La préférence `textotheque:last-special:v1:<chemin de la bibliothèque>` contient uniquement le rôle. Faute de choix valide, le bouton affiche le TODO, avec son titre enregistré s’il existe. La sélection d’un texte ordinaire ne remplace pas ce choix.

Le parcours d’ouverture de 066 contrôle le contexte, la demande en cours et le brouillon. Une opération opaque rattache la demande à la connexion, au rôle et à la cible. La création ou la promotion attend l’accord éventuel. Le texte déjà actif est vérifié sans rechargement. Une réponse périmée est écartée. La préférence est écrite après contrôle du textarea, de son contenu, du focus et du bouton.

Le diagnostic conserve les étapes de `special:open` ou de l’action Fichier d’origine. Un incident `special:memory` est indépendant. La vérification après relance contrôle l’unicité des verdicts et l’absence de marqueurs fictifs sensibles dans les traces.

## Migration SQLite

Le CHECK v5 ne permettait que `todo` et NULL. Le moteur ordonné reconstruit `documents` en transaction avec les cinq rôles et NULL, recopie explicitement les colonnes et préserve le compteur AUTOINCREMENT. Les index et déclencheurs sont rétablis. L’index externe FTS5 garde ses rowids. Le contrôle FTS5 avec comparaison au contenu, la reconnaissance du schéma et `integrity_check` précèdent `user_version = 6`. Le moteur ne crée aucun rôle pendant la migration.

### Inspection et sauvegarde

Sur une v5 fictive sélectionnée manuellement, sans accord le gestionnaire retourne `needs-migration`. Après accord, il crée et vérifie une sauvegarde voisine `*_pre-migration_v5-to-v6_*.sqlite`. Une exception injectée au contrôle final provoque `migration-failed`. Source et sauvegarde restent en v5, intègres et conformes aux relevés initiaux. La connexion précédente reste active.

### Compatibilité legacy et atomicité de la bascule

La nouvelle tentative réussit. La relecture indépendante retrouve le TODO renommé « Carnet » d’ID 1, son contenu, ses notes, son étoile, ses dates, le texte ordinaire « TODO », le texte supprimé, le dossier, la recherche enregistrée et ses relations. Après suppression préalable de l’ID 42, les nouvelles créations dépassent 42. La recherche retrouve « Noisettes », puis uniquement le nouveau terme « Châtaignes » après édition. Seconde ouverture, sauvegarde v6 rouverte et migration sans TODO réussies.

Pour revenir à l’ancien exécutable, fermer Textothèque, mettre la v6 de côté et ouvrir **une copie distincte de la sauvegarde v5 vérifiée** avec l’ancien programme. Les éditions postérieures restent dans la v6. Ne jamais modifier `user_version` à la main. Avant le premier démarrage sur une base par défaut existante, conserver une sauvegarde v5 vérifiée avec l’ancienne version.

## Vérifications effectuées

| Essai | Résultat observé |
| --- | --- |
| Bibliothèque neuve | Cinq choix et zéro création à l’affichage, après Échap et clic extérieur. Entrée et flèche ouvrent Idées en premier. Double activation, unicité SQL et rôle inconnu contrôlés. |
| Édition | Idées → ordinaire → bouton retrouve sélection arrière et défilement. Le clic sur le texte actif préserve le brouillon. Titre vide conservé après relance. Renommage, étoile, Ctrl+S et autosave vérifiés. |
| Navigation | Catalogue, recherche, Récents, Favoris et bouton vérifiés. TODO NOW! ouvert par Favoris reste le choix après passage à un ordinaire et relance. Sélection retrouvée. Ctrl+Shift+T retrouve le TODO historique. |
| Corbeille | Pour chaque rôle, commande Édition désactivée, clic droit limité au renommage et refus applicatif SQLite. Le texte ordinaire reste supprimable. Seul l’ordinaire figure dans Non classés. |
| A et B | Même ID 1 pour Idées dans A et Me rappeler dans B. Réponse réelle suspendue puis libérée après bascule, commande ancienne refusée, contenus et préférences distincts. Deuxième relance avec préférence invalide dans A, titre du TODO renommé retrouvé et choix de B intact. |
| Incidents | Sauvegarde refusée par déclencheur, annulation avant création, lignes et position inchangées, reprise Ctrl+S. Éditeur masqué sur une autre cible → OPEN_FAILED sans changement de préférence. Échec de stockage → MEMORY_FAILED distinct de l’ouverture. Journal indisponible sans blocage de l’écriture. |

### Captures sur données fictives

[Menu clair](067/menu-clair.png) · [Retour au texte ordinaire](067/ordinaire-clair.png) · [Catalogue sombre et homonymes](067/catalogue-sombre.png) · [Fenêtre étroite sombre](067/etroit-sombre.png)

## Commandes lancées

Après `git status --short`, `git diff --stat` et `git pull --ff-only origin main`, compilation et contrôles finaux avec codes de sortie 0.

```powershell
npm.cmd run build
foreach ($test in 'special-todo','db','legacy-migration','library','library-history','catalog','search','saved-searches','preload','autosave','text-export') {
  npm.cmd run "test:$test"
}
node scripts/electron-special-documents-check.cjs --captures
node scripts/electron-file-menu-check.cjs
node scripts/electron-diagnostic-check.cjs
node scripts/electron-editor-position-check.cjs
node scripts/electron-help-check.cjs
```

Le test des recherches enregistrées échouait avec un témoin d’août hors des 15 derniers jours. Le test fournit désormais le 16 août 2026 comme date de référence au moteur existant. Le contrôle du journal vide se fait avant la première ouverture du TODO, désormais tracée. Les erreurs provoquées de migration, de sauvegarde, de rôle, de cible et de journal sont attendues et contrôlées.

## Ressources temporaires

Bases, registres, profils du parcours réel et journaux de diagnostic isolés sous les racines temporaires de test. Fermeture des connexions, processus et serveurs, nettoyage des répertoires dédiés, retrait des logs de contrôle et des copies intermédiaires des captures. Les simulations sont limitées aux processus de test.

Après nettoyage, lancement DEV via Vite et Electron avec `--textotheque-check-concurrent-runtime` et chemins temporaires explicites pour userData, session, registre et base. Titre « Textothèque DEV · 0.1.31 », statut v0.1.31, schéma 6, catalogue chargé sur localhost:5173. Sortie 0, profil supprimé, aucun serveur laissé en écoute sur 5173.

## Versionnement

Départ propre de main, base 066 `65e8706`, avance rapide au brief `3502ec4`. Identité TEXO conservée. Aucun changement de version applicative, de date ou de dépendance.

## Points non traités

Aucun tri du TODO, aucune donnée personnelle, aucun accès STABLE ou Zenith Ice, aucun Setup ni envoi externe de diagnostic. Les bancs généraux UI et de distribution ne font pas partie de cette recette ciblée.

## Risques / limites

Observation de 066 reproduite sur Idées. Après une saisie, demander TODO ouvre la confirmation. L’autosave termine, la base contient le nouveau texte et le marqueur dirty disparaît. La confirmation reste affichée jusqu’à l’annulation. Le dialogue et ses accents restent inchangés. À largeur réduite, les volets peuvent nécessiter un défilement horizontal. Le menu reste lisible et accessible.

## Suite recommandée

Recette de David sur bibliothèques fictives isolées uniquement.

1. Déplier puis fermer la liste. Ouvrir Idées, renommer, saisir et sélectionner quelques mots.
2. Passer à un texte ordinaire puis cliquer sur le bouton principal. Vérifier la sélection et la reprise de saisie.
3. Étoiler TODO NOW!, le rouvrir par Favoris et relancer. Essayer Ctrl+Shift+T.
4. Choisir Me rappeler dans une deuxième bibliothèque, puis revenir à la première. Vérifier les deux boutons et le diagnostic.

Arrêt pour validation humaine.
