# Mission 066 — Fichier → Récents et Favoris

**Textothèque · 22 décembre 2026 · CODEX_VM · Développement**

Coucou Codex ❤️

David a validé les **neuf étapes de la recette humaine de [065](../reports/065_Diagnostic_local_et_sauvegarde_verifiee_report.md)** sur la version DEV, y compris le collage réel dans le Bloc-notes, l’ouverture du dossier dans l’Explorateur Windows, la continuité après relance, les deux thèmes et la restitution de la sélection et du curseur. La 065 est close. Le diagnostic reste local.

David veut pouvoir reprendre le texte qu’il vient de quitter ou retrouver un texte étoilé directement depuis **Fichier**, même quand son dossier est replié. Un clic sur le titre doit ramener à l’écriture dans la bonne bibliothèque.

## 1. Avant de commencer

Sur CODEX_VM, contrôler le dépôt, le distant, la branche, `git status --short` et `git diff --stat`. Préserver le travail local et synchroniser `main` par avance rapide avec `git pull --ff-only origin main`. En cas de divergence, signaler le problème sans écraser de travail. Lire le brief synchronisé, [AGENTS.md](../AGENTS.md), [README.md](../README.md), les références obligatoires de reprise dont le [rapport 015](../reports/015_project_state_audit.md), les rapports directement pertinents et le [guide du diagnostic](../docs/DIAGNOSTIC_LOCAL.md). Si tu interviens côté SQLite, consulter [DB_ROADMAP.md](../docs/DB_ROADMAP.md). Vérifier le code à jour.

**Périmètre** — Deux sous-menus natifs, leur synchronisation, l’ouverture des documents et les ajustements directement nécessaires de l’aide, du diagnostic et des tests. Conserver **0.1.31**, la date de version du **10 décembre 2026**, le **schéma 5** et les dépendances existantes. Aucun Setup, aucune migration, aucun accès à Zenith Ice. Recette sur bibliothèques fictives et profils, registres et journaux temporaires isolés. Ne pas utiliser le profil STABLE ni les documents personnels.

## 2. Le menu attendu

Dans le menu natif **Fichier**, présenter dans cet ordre **Récents ▸**, **Favoris ▸**, un séparateur, **Ouvrir le TODO** avec Ctrl+Shift+T, puis le séparateur et **Exporter en texte (.txt)…** existants. Préserver les états d’activation, le clavier et les protections des dialogues ouverts. Ne pas ajouter de raccourci, de panneau ou de bouton.

| Sous-menu | Documents affichés | Ordre et état vide |
| --- | --- | --- |
| Récents | Les **15 derniers documents distincts** de la bibliothèque active ayant une date d’ouverture, hors Corbeille | `last_opened_at` décroissant, égalités départagées de façon stable. Ligne désactivée « Aucun document récent » si vide. |
| Favoris | **Tous** les documents étoilés de cette bibliothèque, hors Corbeille, y compris ceux absents des 15 récents | Tri français naturel par titre comme dans l’explorateur alphabétique, stable pour les ex æquo. Ligne désactivée « Aucun favori » si vide. |

- Les deux listes sont indépendantes. Un même texte peut figurer une fois dans chacune. Le TODO déjà créé suit les mêmes critères avec son titre courant. Construire le menu ne doit jamais créer le TODO.
- Utiliser le titre courant enregistré, avec « Sans titre » si nécessaire. Pour deux titres identiques, ajouter le dossier ou la branche utile. Si l’ambiguïté subsiste, ajouter un repère stable, par exemple le numéro du document. Préserver ce repère si le titre est très long. Afficher correctement accents, apostrophes, esperluettes et caractères Unicode. Éviter les retours à la ligne et les mnémoniques involontaires.
- La création suivie de l’ouverture et les ouvertures effectives alimentent Récents. Rouvrir depuis un autre texte un document déjà présent le remonte sans doublon. Une modification, une sauvegarde, un changement d’étoile, un survol, l’affichage du menu ou la consultation d’une liste ne valent pas ouverture. Consulter une fiche en Corbeille ne doit pas la promouvoir dans Récents à sa restauration.
- Après ouverture, création, sauvegarde vérifiée d’un renommage ou de l’étoile, changement de dossier, mise à la corbeille, restauration ou changement de bibliothèque, retrouver les bonnes entrées dès la prochaine consultation, sans relancer. En cas d’échec de sauvegarde, conserver le brouillon et ne pas présenter la modification comme acquise. Les deux menus se reconstruisent à la relance depuis la bibliothèque.

## 3. Une seule source et un seul parcours d’ouverture

Textothèque possède déjà les informations. Réutiliser `documents.last_opened_at`, `favorite`, `deleted_at`, les dossiers et les identifiants dans la bibliothèque active. Conserver l’étoile du panneau Info et le filtre Favoris de la recherche. Aucun historique parallèle, aucun accès récent Windows, aucune copie dans un autre outil. Ne pas lire tous les corps et notes pour construire les libellés, ni reconstruire le menu à chaque frappe.

Points d’attention relevés sur la base de départ :

- Dans [electron/main.ts](../electron/main.ts), partir de `refreshApplicationMenu` et du canal existant des commandes Fichier. Les sous-menus concernent des **documents**. L’entrée Bibliothèque → Bibliothèques connues conserve son fonctionnement. Préserver les autres commandes, notamment la recherche, l’aide et le diagnostic, y compris leurs états modaux.
- Dans [src/App.tsx](../src/App.tsx), `onFileMenuAction` traite actuellement les commandes autres que le TODO comme un export. Distinguer explicitement les actions typées de bout en bout, preload compris. Une commande inconnue ou périmée ne doit déclencher ni export ni ouverture de secours.
- Réutiliser le parcours normal de sélection et les mécanismes de restauration de la position d’édition. Depuis une recherche, le catalogue, un dossier ou la Corbeille, afficher le texte demandé dans l’éditeur, avec métadonnées et sélection de navigation cohérentes. Sortir de la vue qui masquait l’éditeur et lui rendre le focus. Retrouver la position mémorisée si elle existe. Si la cible est déjà active, retrouver le texte sans le recharger, sans perdre le brouillon, le curseur, la sélection ni le défilement.
- Respecter les protections de 065 pour les modifications en attente, en cours ou en erreur. En cas d’annulation du changement de texte, conserver la source, son contenu et sa position. Ne pas toucher à la date d’ouverture de la cible. Une réponse tardive ne doit pas remplacer le nouveau contexte.
- L’identité utile est **bibliothèque + document**. Capturer le contexte de la commande et le revérifier avant de marquer l’ouverture et d’appliquer la réponse. Le `markOpened` actuel écrit par identifiant seul. Protéger ce parcours contre les entrées périmées, même si deux bibliothèques ont le même identifiant numérique. Si la cible est supprimée, passée en Corbeille ou issue d’une autre bibliothèque, ne modifier aucune mauvaise cible, garder l’éditeur intact, actualiser la liste et expliquer sobrement le refus. Préserver l’accès normal en lecture seule à la Corbeille.
- Une ouverture seule ne change ni contenu, ni date de modification, ni statut, ni étoile. Refuser toute réussite fictive si la commande est acceptée mais que l’éditeur ne présente pas le document demandé.

## 4. Diagnostic et aide

S’appuyer sur [le diagnostic de 065](../docs/DIAGNOSTIC_LOCAL.md). Pour une ouverture depuis ces menus, distinguer la provenance, la demande, le contrôle de cible et l’état réellement obtenu. Relier les étapes utiles par un identifiant opaque. Un seul verdict par tentative. Vérifier la bonne bibliothèque, le bon document actif et l’éditeur visible avant de conclure au succès. Distinguer le cas où l’ouverture réussit mais le rafraîchissement du menu échoue.

- `success` pour l’effet vérifié, `cancelled` informatif pour une annulation volontaire respectée, `error` pour un échec avéré. Si le résultat demeure inconnu, garder la dernière étape certaine. Une annulation reste hors des alertes et compteurs de panne.
- Étendre au besoin les listes de champs et codes autorisés du journal. Exclure titres, noms de dossiers, chemins, identifiants métier, contenus, recherches et exceptions brutes. Vérifier les traces après relance et dans l’aperçu « Quelque chose n’a pas fonctionné ». Préserver la copie locale et le fonctionnement en mode dégradé. Aucun transport My Tickets.
- Conserver F1 et les quatre onglets **Présentation · Raccourcis · Version · Outils**. Expliquer succinctement l’accès aux deux menus, les 15 récents, la portée par bibliothèque et le rôle de l’étoile. Vérifier les gestes documentés sans inventer de raccourci. Contrôler les deux thèmes, la navigation clavier et la lisibilité des libellés natifs. Préserver le graphisme de l’éditeur.

## 5. Recette ciblée

Compiler avec `npm.cmd run build`. Ajouter ou adapter un contrôle reproductible des menus et du parcours Electron. Exercer les tests existants pertinents pour les frontières réellement modifiées, notamment autosave, preload, diagnostic, aide et SQLite si touché. Vérifier le vrai menu Electron et la base fictive, au-delà d’un tableau de libellés simulé.

| Essai | Résultat à constater |
| --- | --- |
| Bibliothèque vide, puis 17 documents ouverts dans un ordre connu | Deux états vides corrects, aucun TODO créé par le menu. Exactement 15 récents attendus. Rouvrir un ancien texte le place en tête et décale le dernier. |
| Favoris, titres et classement | Étoiler puis retirer via Info, enregistrer, renommer, déplacer. Vérifier le tri de « Note 2 » et « Note 10 », les accents, « R&D », les doublons y compris dans un même dossier et un favori hors des 15 récents. Vérifier la cohérence avec la recherche. |
| Sélection depuis le menu | L’éditeur affiche le contenu témoin et les bonnes métadonnées, le curseur revient à la position connue. Essayer aussi le texte déjà actif, le catalogue, la recherche et le TODO. Contrôler la ligne SQLite avant et après. |
| Corbeille, restauration et relance | Disparition des deux menus, retour selon les critères après restauration, listes correctes au redémarrage. Vérifier qu’afficher les sous-menus ne modifie aucune date. |
| Deux bibliothèques A et B avec le même ID et des contenus distincts | Après bascule, aucune entrée de A dans B. Rejouer une ancienne commande de A sur le banc. Ni ouverture erronée ni modification de B, y compris de sa date d’ouverture. |
| Brouillon en erreur, annulation et panne simulée | Sauvegarde refusée, abandon de la navigation puis reprise par Ctrl+S. Vérifier le brouillon, l’absence de promotion de la cible annulée, le journal et un échec silencieux simulé. |
| Non-régression | TODO et Ctrl+Shift+T, export explicite et son état désactivé, F1, diagnostic et menus modaux. Un clic produit une seule action. Aucun export parasite. |

Comparer les identités et valeurs attendues aux données relues et à ce que l’utilisateur retrouve à l’écran. Fournir une preuve du rendu réel des deux sous-menus sur données fictives. Si la capture native est inaccessible, distinguer ce qui est contrôlé via Electron de ce qui reste à voir sur la VM. Ne pas attribuer une validation visuelle à une simulation.

## 6. Remise

Retirer les seuls résidus et processus de test identifiés, préserver les services déjà présents, restaurer les réglages temporaires et vérifier le lancement DEV après nettoyage sur environnement isolé. Dans `reports/066_Fichier_Recents_et_Favoris_report.md`, reprendre les rubriques du dépôt, les commandes, les résultats vérifiés, les limites, une trace expurgée, le bilan du nettoyage et un parcours de recette humaine court.

Contrôler le diff, indexer explicitement les seuls fichiers de mission et relire le diff indexé. **Commit et push sur `origin/main`, rapport compris, même pour un verdict PARTIEL, NO-GO ou BLOQUÉ.** Aucun push forcé. Comparer `git rev-parse HEAD` à `git ls-remote origin refs/heads/main`, vérifier les livrables distants et `git status --short --branch`. Transmettre le verdict, les liens du rapport et du commit et le SHA vérifié, ou le blocage précis si la publication échoue.

**Arrêt pour la recette humaine de David.** Les cinq documents spéciaux, les substitutions, les boutons des dossiers et l’intégration graphique de Noisette viendront séparément. Ne pas lancer la 067.

Bonne mission ! ❤️
