# Mission 067a — Documents spéciaux, sauvegarde automatique et menus

**Textothèque · 22 décembre 2026 · CODEX_VM · Correctif de développement**

Coucou Codex ❤️

David a essayé la 067. Il aime le style du bouton et a précisé le comportement attendu après avoir renommé **TODO NOW!** en **Quick**. La fonction reste sur le bouton et dans la liste. Le titre reste à côté, à sa place habituelle. Cette décision **remplace les consignes de 067 sur l’affichage du titre personnalisé dans le bouton et le menu spécial**. Garder le reste du graphisme.

Nous profitons de ce correctif pour solder les écarts relevés pendant les recettes [066](../reports/066_Fichier_Recents_et_Favoris_report.md) et [067](../reports/067_Cinq_documents_speciaux_et_bouton_double_report.md). La recette humaine multi-bibliothèques de David reste reportée. La couvrir sur le banc avec deux bases fictives.

## 1. Point de départ et limites

Base vérifiée [642137b](https://github.com/ugadavid/Textotheque/commit/642137b0e4c7df606d2cb5884e79b6a232059f99). Sur CODEX_VM, contrôler dépôt, distant, branche, `git status --short` et `git diff --stat`. Préserver le travail local, synchroniser `main` par `git pull --ff-only origin main` et relire le brief synchronisé. En cas de divergence, ne rien écraser. Lire [AGENTS.md](../AGENTS.md), [README.md](../README.md), [l’audit 015](../reports/015_project_state_audit.md), les rapports ci-dessus et [le diagnostic local](../docs/DIAGNOSTIC_LOCAL.md). Vérifier le code à jour et consulter [DB_ROADMAP.md](../docs/DB_ROADMAP.md) pour le parcours SQLite.

- **0.1.31 du 10 décembre 2026, schéma 6**, dépendances inchangées. Aucun changement de schéma, migration supplémentaire, Setup, transfert ou accès à Zenith Ice.
- **Avant le premier démarrage**, isoler profil Electron, session, préférences, registre des bibliothèques, base et journaux. Même précaution pour le contrôle final. La base par défaut peut migrer au lancement. Ne jamais utiliser les bibliothèques personnelles de David, y compris sa copie DEV, ni le profil STABLE.
- Limiter les modifications à ces correctifs, aux contrôles et à la documentation concernée. Aucune intervention sur les données réelles, aucun tri du TODO, aucun envoi à My Tickets.

## 2. Fonction fixe, titre libre

| Emplacement | Après renommage de TODO NOW! en Quick |
| --- | --- |
| Bouton principal, y compris au retour sur un texte ordinaire | **TODO NOW!** avec sa flèche séparée |
| Liste des documents spéciaux | **Me rappeler**, **Envie**, **Idées**, **TODO**, **TODO NOW!**, dans cet ordre. Une coche devant le dernier rôle ouvert avec succès. |
| Titre de l’éditeur quand le document est actif | **Quick**, en blanc sur fond sombre avec le thème de David. Garder les couleurs du thème clair. |
| Tous les textes, recherche, Récents, Favoris | **Quick** selon les règles normales du document, y compris les repères utiles en cas d’homonymie. Conserver les badges de rôle du catalogue. |

Ce contrat vaut pour les cinq rôles, même après renommage, titre vide, titre très long, homonymie, changement de bibliothèque et relance. Un TODO renommé « Carnet » affiche toujours **TODO** dans ce sélecteur. Aucun titre personnalisé dans les deux zones, les cinq lignes, leurs infobulles ou leurs noms accessibles. Un fichier ordinaire appelé « TODO NOW! » reste ordinaire.

- Dans [SpecialButton.tsx](../src/components/SpecialButton.tsx), réutiliser les libellés de rôle, retirer la seconde colonne de titres personnalisés et l’espace devenu inutile. Conserver la coche, le survol, le focus, les couleurs, la flèche et l’ordre. Le simple déploiement ne crée aucun texte.
- Dans [App.tsx](../src/App.tsx), aligner la vérification après ouverture sur le **rôle attendu** et son libellé fixe. Vérifier séparément le véritable document, le titre et le contenu du brouillon. Une comparaison avec l’ancien titre personnalisé provoquerait un faux `OPEN_FAILED`. Adapter aussi les assertions du banc qui attendent encore « Ancien carnet », « Pense-bête » ou le titre long sur le bouton.
- Maintenir la mémoire du rôle par bibliothèque et les accès depuis le catalogue, la recherche, Récents et Favoris. Fichier → Ouvrir le TODO et Ctrl+Shift+T ouvrent toujours le TODO historique. Le clic principal rouvre le dernier rôle. Préserver la sélection, le curseur, le défilement, le brouillon et le focus, y compris sur la cible déjà active. Vérifier F1 et les quatre rubriques, sans ajouter de raccourci.

## 3. Hauteur et fenêtre étroite

Dans [app.css](../src/styles/app.css), ramener **les deux zones du bouton de 36 à 32 px CSS de hauteur totale**, bordures comprises, centrées sur les boutons de panneau voisins. Mesurer les deux rectangles dans le DOM. Cibler uniquement ce composant dans l’éditeur et le catalogue. Laisser intactes la hauteur des lignes du menu, la typographie et les dimensions des autres commandes.

Reprendre la [capture étroite de 067](../reports/067/etroit-sombre.png). Tester la largeur minimale Windows avec les volets ouverts, puis une fenêtre large, dans les deux thèmes. Comparer largeur réelle de la zone cliente et largeur CSS minimale. Corriger les débordements horizontaux parasites de la fenêtre et des volets par un ajustement local. Les cinq fonctions doivent rester lisibles, flèche, titre et recherche accessibles. Garder les défilements utiles aux contenus larges, notamment aux colonnes du catalogue. Ne pas masquer globalement le débordement ni augmenter la taille minimale pour contourner le problème.

## 4. Confirmation devenue obsolète après sauvegarde

**Reproduit en 066 et 067.** Saisir dans A, demander immédiatement B, laisser la confirmation ouverte. L’autosave termine et SQLite contient déjà la dernière saisie, mais le dialogue annonce toujours des modifications non sauvegardées.

- Corriger le titre « Modifications non sauvegardées » et le texte « Ce document contient des modifications non sauvegardées. Voulez-vous vraiment continuer sans sauvegarder ? ». Vérifier les accents des libellés associés à ce parcours.
- Conserver l’autosave. Tant que la dernière saisie reste à enregistrer, maintenir la protection. Si la sauvegarde vérifiée couvre exactement le dernier brouillon du même document dans la même bibliothèque, retirer immédiatement l’avertissement périmé et l’action « Continuer sans sauvegarder ».
- **Comportement proposé pour la navigation** · Quand cette sauvegarde aboutit pendant le dialogue, garder la main à David avec une confirmation neutre « Modifications sauvegardées. Continuer vers l’autre document ? » et les choix « Annuler » et « Continuer ». Préserver le focus et éviter qu’une touche ou un clic soit pris deux fois. Adapter le libellé à l’action demandée si le composant est partagé. Aucune validation implicite d’une fermeture, suppression ou bascule de bibliothèque.
- Annuler ou Échap laisse A actif avec sa saisie et sa position. B ne doit être ni créé, ni promu dans Récents, ni mémorisé. Continuer exécute la demande une seule fois. Une sauvegarde ancienne, en échec ou visant une autre cible ne peut lever la protection. Tester un refus réel, la reprise par Ctrl+S et un brouillon plus récent. Préserver le choix explicite de continuer sans sauvegarder lorsque des modifications restent réellement en attente.

## 5. Première création suivie d’une réponse tardive

**Reproduit sur fonctions isolées, à confirmer dans Electron.** Sur une bibliothèque dépourvue d’Idées, demander Idées depuis un texte ordinaire A. Suspendre la réponse après la création SQLite, modifier A, puis libérer la réponse. Le changement de texte est refusé pour protéger la saisie. La nouvelle ligne peut manquer dans la liste du renderer. Le nouvel essai envoie alors un identifiant attendu nul et la base répond `UNAVAILABLE` puisque le rôle existe déjà.

Réutiliser le mécanisme de réponse suspendue de [ce banc Electron](../scripts/electron-special-documents-check.cjs). Examiner `openSpecial`, `handleSelectDocument`, [le processus principal](../electron/main.ts) et [getOrCreateSpecialDocument](../electron/database.ts). Réconcilier la liste avec le rôle réellement créé dans la bibliothèque encore active, sans remplacer le brouillon, relancer toute la navigation ou sélectionner un autre document par défaut. Conserver les contrôles de cible et l’unicité SQL.

**Preuve attendue** · La saisie dans A survit, le dernier rôle mémorisé ne change pas sur échec. Après sauvegarde, le prochain clic ouvre immédiatement l’unique Idées avec l’identifiant créé, sans relance ni rafraîchissement manuel. Tester aussi le double clic, une autre demande plus récente et la bascule vers une bibliothèque B ayant le même ID numérique. Une réponse de A ne doit jamais alimenter B.

## 6. Homonymes et diagnostic des menus 066

Dans [file-menu.ts](../electron/file-menu.ts), contrôler l’unicité **des libellés finaux** de chaque sous-menu après normalisation, troncature, ajout du dossier et du numéro. Cas reproductible avec les documents 1 et 2 intitulés « Été » dans « Atelier » et un troisième dont le titre littéral est « Été — Atelier · #1 ». Actuellement le premier et le troisième peuvent sembler identiques.

Conserver les titres simples quand ils suffisent. Assurer une distinction stable même si un autre vrai titre imite le repère ajouté. Vérifier les deux menus, les titres longs, Unicode, les esperluettes et la bonne cible de chaque clic. Préserver les 15 récents, le tri français naturel des favoris et l’absence de changement de date à la consultation.

Compléter [le banc des menus](../scripts/electron-file-menu-check.cjs). Depuis A, choisir **un autre document B** par Récents puis par Favoris avec éditeur rendu invisible par le test. La 067 couvre déjà le parcours spécial. Vérifier ici le verdict d’échec pour chaque origine, l’absence de faux succès et la récupération après retour à la normale. Relever les effets réels sur la date d’ouverture, le classement et la préférence. Vérifier séparément qu’une annulation volontaire n’a aucun de ces effets.

## 7. Preuves, rapport et remise

- Compiler avec `npm.cmd run build`. Exécuter les bancs Electron des documents spéciaux, des menus, de la position d’édition, du diagnostic et de l’aide, ainsi que `test:autosave`, `test:special-todo` et les contrôles pertinents selon le diff. Privilégier des réponses suspendues et des conditions observables aux courses contre un chronomètre. Garder les simulations dans les tests.
- Relire SQLite et comparer au résultat demandé et au DOM réel. Vérifier la dernière saisie et la cible, pas seulement la présence d’un marqueur « Sauvegardé ». Un verdict par opération terminée, `success` vérifié, `cancelled` informatif pour l’annulation respectée, `error` pour l’échec avéré. Si l’issue reste inconnue, garder la dernière étape certaine. Aucune donnée documentaire, chemin ou identifiant métier dans le journal. Préserver la distinction entre échec d’ouverture, de mémoire et de rafraîchissement.
- Fournir des captures sur données fictives, dont **TODO NOW!** coché et **Quick** visible à droite, bouton fermé sur un texte ordinaire, fenêtre étroite et confirmation après autosave. Couvrir clair, sombre, éditeur et catalogue. Tester souris, clavier et Échap.
- Nettoyer les seuls résidus et processus de test identifiés, préserver les services existants, rétablir les réglages temporaires et vérifier le lancement DEV après nettoyage sur profil isolé.
- Rédiger `reports/067a_Documents_speciaux_autosave_et_menus_report.md` selon les rubriques du dépôt. Pour chaque anomalie, indiquer symptôme, reproduction avant correction, cause établie ou limite, correction et preuve après. Inclure commandes, résultats, captures, nettoyage et courte recette humaine. Distinguer ce qui reste à confirmer sur Windows.

Contrôler le diff et l’index, n’inclure que les livrables de 067a. **Rapport, commit et push sur `origin/main`, même pour un verdict PARTIEL, NO-GO ou BLOQUÉ.** Aucun push forcé. Comparer `git rev-parse HEAD` à `git ls-remote origin refs/heads/main`, vérifier les livrables distants et `git status --short --branch`. Transmettre verdict, liens du rapport et du commit et SHA vérifié, ou le blocage précis.

**Arrêt pour la recette humaine de David. Ne pas lancer la 068.** Les en-têtes, substitutions, commandes des dossiers, Noisette et l’installateur attendront leur tour.

Bonne mission ! ❤️
