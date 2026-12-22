# Rapport 066 — Fichier → Récents et Favoris

**GO technique pour recette humaine** · CODEX_VM · 22 décembre 2026

## Objectif et état initial

Reprendre un document de la bibliothèque active depuis Fichier, y compris dans une branche repliée, en protégeant les modifications en cours. Départ sur `main` propre, distant `ugadavid/Textotheque`. Après contrôle du statut et du diff, `git pull --ff-only origin main` a avancé de `df8867c` à `eb6af7b`. Les ressources Noisette arrivées avec la mission restent intactes.

## Fonctionnement ajouté

- **Récents** présente les 15 dernières ouvertures distinctes hors Corbeille. **Favoris** reprend tous les documents étoilés dans Info, même les plus anciens. Un TODO existant suit les mêmes règles. La construction du menu ne le crée jamais.
- Les entrées reprennent les titres enregistrés. Les homonymes reçoivent le nom du dossier puis, si nécessaire, un numéro stable. Les titres sont limités à 52 caractères Unicode et les noms de dossier à 24 avant ajout du repère. Espaces normalisés, esperluettes échappées, repli « Sans titre ».
- Un clic rend le focus à l’éditeur. Une nouvelle cible suit la sélection existante et sa mémoire de position. La cible déjà active est contrôlée sans relire son corps ni remplacer le brouillon. Une entrée périmée provoque un refus et une actualisation.
- L’aide F1 conserve quatre onglets. La Présentation explique les deux accès, la portée par bibliothèque et l’étoile. Aucun nouveau raccourci.

## Choix techniques

SQLite fournit uniquement identifiant, titre et dossier pour les listes. Tri des récents par date décroissante puis identifiant décroissant. Favoris selon le même comparateur français naturel que l’explorateur, puis par identifiant croissant. Les dossiers ne sont consultés pour les libellés qu’en cas de doublon. Aucune persistance supplémentaire.

Le menu est reconstruit après les opérations utiles, notamment après validation d’une sauvegarde. La commande capture la connexion, la bibliothèque et la cible. Une seconde vérification suit la confirmation éventuelle. La mise à jour de la date contrôle la ligne et sa relecture en transaction. Une consultation en Corbeille utilise la lecture simple. Les réponses périmées sont écartées avant application. Le parcours de sélection met à jour la ligne concernée sans recharger tous les corps ni sélectionner un autre document par défaut.

Le [diagnostic local](../docs/DIAGNOSTIC_LOCAL.md) relie demande, cible et affichage avec un identifiant opaque. La confirmation vérifie le contexte React, le textarea monté et visible, son identité et sa valeur. Une erreur de menu est tracée séparément de l’ouverture. Aucun titre ni identifiant métier dans le journal.

## Rendu natif vérifié sous Windows

Captures des fenêtres de sous-menu Electron sur les 17 documents fictifs. Ouverture de Fichier à la souris puis parcours avec les flèches et Échap. Les repères des deux titres longs, les trois « Été », « R&D — l’été 🚀 » et l’ordre Note 2 avant Note 10 sont lisibles dans les deux thèmes. Le mot SECRET aperçu derrière les menus appartient au texte témoin.

| Thème | Récents | Favoris |
| --- | --- | --- |
| Clair | ![15 récents](066/recents.jpg) | ![10 favoris](066/favoris.jpg) |
| Sombre | ![Récents en sombre](066/recents-sombre.jpg) | ![Favoris en sombre](066/favoris-sombre.jpg) |

## Vérifications effectuées

| Essai | Résultat observé |
| --- | --- |
| Démarrage vide | Deux lignes désactivées, aucun document créé, export désactivé. Ordre des commandes et séparateurs vérifiés. |
| 17 créations et ouvertures | 15 récents, 10 favoris dont Note 10 hors des 15. Consultation des menus sans changement des dates. Note 10 ouverte depuis Favoris remonte en tête. L’entrée évincée est refusée. Comparaison de la ligne complète avant et après, seule la date d’ouverture change. |
| Info et recherche | Ajout et retrait de l’étoile, renommage et déplacement enregistrés. Date d’ouverture stable. Nombre de favoris conforme au filtre de recherche et document témoin présent. Ancienne entrée désétoilée refusée. |
| Éditeur | Contenu et notes témoins relus, focus, sélection arrière et scroll retrouvés. Branche Atelier dépliée, bonne sélection. Sortie du catalogue, de la recherche et de la Corbeille. TODO créé par Ctrl+Shift+T et rouvert par Récents. |
| Brouillon | Déclencheur SQLite de refus. Le menu garde le titre enregistré. Clic sur le texte actif sans rechargement. Annulation vers un favori avec brouillon, position et date de la cible intacts. Reprise par Ctrl+S après retrait de la panne. |
| Corbeille et relance | Refus d’une commande conservée avant suppression logique. Consultation en lecture seule et restauration sans promotion. Relance dans un deuxième processus, listes et traces retrouvées. |
| Deux bibliothèques | Après bascule vers B, les deux listes contiennent uniquement Autre. Rejeu du clic de A sur le même ID numérique 1 refusé. Ligne de B inchangée, date comprise, éditeur intact. |
| Pannes silencieuses | Un déclencheur avec RAISE(IGNORE) bloque la date sans exception SQLite initiale. Un textarea rendu invisible par le banc interdit aussi la réussite. Un échec injecté dans Menu.setApplicationMenu produit MENU_FAILED tandis que l’ouverture aboutit. |
| Confidentialité et commandes | Un verdict par opération terminée après relance. Aperçu local contrôlé sans marqueurs du corps, des notes, de la recherche, des titres, du dossier ou du chemin testés. Commande inconnue sans effet, aucun export parasite, un seul appel pour l’export explicite. Menus protégés pendant F1 et Diagnostic. |

Extrait réel expurgé de l’annulation de navigation. Le brouillon a été conservé.

```json
{"utc":"2026-12-22T11:16:31.601Z","environment":"TEST","component":"Interface","action":"file:favorite","step":"affichage","durationMs":9,"observed":"Changement de texte annulé","severity":"info","result":"cancelled","code":"DISCARDED"}
```

## Commandes lancées

Toutes les commandes de contrôle ci-dessous ont abouti avec le code 0. Les rejets SQLite et IPC volontairement provoqués sont attendus. Le banc d’export a été complété pour les canaux de démarrage manquants.

```powershell
npm.cmd run build
node scripts/electron-file-menu-check.cjs
node scripts/electron-file-menu-check.cjs --visual
node scripts/electron-file-menu-check.cjs --visual --dark
npm.cmd run test:db
npm.cmd run test:special-todo
npm.cmd run test:preload
npm.cmd run test:autosave
npm.cmd run test:text-export
node scripts/diagnostic-check.cjs
node scripts/electron-diagnostic-check.cjs
node scripts/electron-help-check.cjs
node scripts/electron-editor-position-check.cjs
```

Les variantes visuelles laissent le temps d’ouvrir et de refermer les menus sans sélectionner de texte pendant la pause. La recette automatisée appelle les vrais MenuItem Electron et compare le DOM à SQLite via une seconde connexion. Le dialogue de destination d’export est simulé dans ce banc. Les injections de panne sont limitées aux tests.

## Fichiers modifiés

- `electron/` — database, file-menu (nouveau), main, preload, diagnostic et text-export.
- `src/` — App, EditorPane, HelpDialog, service documents, types electron et text-export.
- `scripts/` — nouveau contrôle electron-file-menu, contrôles preload et text-export.
- Guide du diagnostic, présent rapport et quatre captures natives sous `reports/066/`.

## Versionnement, nettoyage et limites

**0.1.31 · 10 décembre 2026 · schéma 5**. Dépendances inchangées. Aucun installateur, aucune migration, aucun accès à Zenith Ice ni à la bibliothèque personnelle. Bases, profils, historiques et journaux fictifs isolés. Connexions et processus fermés, répertoires temporaires des bancs et cinq sorties de contrôle retirés.

Le banc lancé par script affiche la version du moteur Electron dans son titre de fenêtre. Le lancement DEV séparé après nettoyage avec Vite et `electron . --textotheque-check-concurrent-runtime` sur profil isolé a confirmé **Textothèque DEV · 0.1.31**, le preload, la version du renderer et le schéma 5 sur localhost:5173. Port libéré ensuite. Aucun service préexistant arrêté.

La recette couvre les opérations de l’application. Une modification externe de SQLite ne déclenche pas de surveillance en continu. Le rendu des menus dépend de Windows et de l’échelle de l’écran. Aucun test de distribution.

## Suite recommandée — recette de David

1. Étoiler deux textes, en renommer un et attendre « Sauvegardé ». Vérifier Favoris, puis replier leur dossier.
2. Sélectionner un passage et changer de texte. Revenir par Récents, puis par Favoris depuis une recherche. Vérifier la position, le focus et le dossier.
3. Modifier un texte puis demander immédiatement un autre favori. Annuler et reprendre la saisie. Examiner l’annulation dans Outils → Diagnostic….
4. Changer de bibliothèque et revenir. Vérifier la portée des deux listes et leur lisibilité.

Arrêt pour validation humaine.
