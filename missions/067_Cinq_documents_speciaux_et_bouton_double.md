# Mission 067 — Cinq documents spéciaux et bouton à double action

**Textothèque · 22 décembre 2026 · CODEX_VM · Développement**

Coucou Codex ❤️

Le TODO de David est devenu un joyeux fourre-tout. Il veut pouvoir noter une idée, retrouver un rappel ou passer à ses urgences en un geste, puis reprendre son texte. **Le tri de son TODO lui appartient.** On lui donne quatre espaces supplémentaires, sans déplacer une seule ligne à sa place.

La [066](../reports/066_Fichier_Recents_et_Favoris_report.md) est validée par David pour les usages essayés. Il a notamment retrouvé la sélection, le focus et la branche dépliée, vérifié le renommage, l’étoile, la relance et constaté une annulation depuis Récents. Le changement de bibliothèque reste à essayer par David. Le banc de 066 l’a testé sur données fictives. Refaire cette vérification pour 067.

## 1. Départ et limites

Sur CODEX_VM, contrôler dépôt, distant, branche, `git status --short` et `git diff --stat`. Préserver le travail local et synchroniser `main` par `git pull --ff-only origin main` avant de travailler. En cas de divergence, ne rien écraser. Relire le brief synchronisé, [AGENTS.md](../AGENTS.md), [README.md](../README.md), [l’audit 015](../reports/015_project_state_audit.md), les rapports pertinents, [DB_ROADMAP.md](../docs/DB_ROADMAP.md) et [le guide du diagnostic](../docs/DIAGNOSTIC_LOCAL.md). Vérifier le code réel.

Base fonctionnelle [066](https://github.com/ugadavid/Textotheque/commit/65e8706995b4f0c774ac8cc4701f348e79d66259). Conserver la version applicative **0.1.31 du 10 décembre 2026**. Cette mission prévoit l’évolution ciblée du **schéma SQLite 5 vers 6**. Pour le développement et la recette, utiliser exclusivement des bibliothèques fictives et des profils, registres et journaux isolés, y compris au dernier lancement. Aucun accès aux données personnelles, au profil STABLE ou à Zenith Ice. Aucun installateur, changement de dépendances, service réseau ou envoi à My Tickets.

## 2. Cinq rôles par bibliothèque

| Ordre du menu et titre initial | Rôle SQLite | Usage indicatif |
| --- | --- | --- |
| Me rappeler | `reminder` | Ce que David garde aujourd’hui en haut du TODO |
| Envie | `wish` | Ce qui ferait plaisir, sans engagement |
| Idées | `ideas` | Pistes à explorer |
| TODO | `todo` | Le document actuel, pour ce qu’il faudra faire |
| TODO NOW! | `todo_now` | Ce qui mérite une action immédiate |

- Au plus un document de `documents` par rôle et par bibliothèque, créé **à la première demande d’ouverture**. Un rôle encore inutilisé apparaît déjà dans le menu. Le démarrage, la migration, l’affichage du menu ou sa fermeture ne créent rien. Première création atomique, y compris sur double clic.
- Préserver intégralement le TODO existant, même renommé. Son rôle et son identifiant font foi. Un texte ordinaire nommé « TODO » ou « Idées » reste ordinaire. Ne jamais identifier un rôle par le titre.
- Conserver les règles du TODO pour les cinq. Titre librement modifiable, texte brut, notes, statut, étoile, sauvegarde automatique, Ctrl+S, export et mémoire de position habituels. Présents dans Tous les textes, les compteurs généraux, la recherche et les sauvegardes. Récents et Favoris suivent exactement les critères de 066 avec le titre enregistré.
- Hors de l’arborescence ordinaire, y compris Non classés. Permanents, même vides. Protéger les cinq contre la Corbeille depuis chaque commande de l’interface et dans la couche SQLite applicative. Préserver l’exclusion du nettoyage des brouillons vides. Aucun format parallèle, aucune alarme ni gestion de tâches.

## 3. Un bouton à deux zones

Remplacer le bouton TODO **au même endroit** dans la barre de l’éditeur et du catalogue, recherche comprise. Conserver son style, sa hauteur, son contraste et l’espace disponible pour le titre et la recherche.

- **Zone principale** · Afficher le titre du dernier document spécial ouvert avec succès. Un clic le rouvre directement. Sans préférence, cibler le TODO historique et afficher son titre s’il existe, sinon TODO. Si son titre est long, le tronquer visuellement avec une infobulle complète. Si le titre est vide, utiliser le libellé du rôle. L’état actif correspond au document réellement affiché.
- **Petite flèche indépendante** · Ouvrir uniquement la liste des cinq choix dans l’ordre du tableau. Rendre le dernier choix reconnaissable. Garder les libellés de rôle stables et afficher le titre personnalisé lorsqu’il diffère, pour distinguer aussi deux documents renommés à l’identique. Un choix ouvre directement le texte. Éviter la propagation du clic vers la zone principale.
- **Clavier** · Deux zones accessibles et nommées, focus visible, Entrée ou Espace, flèches dans le menu, Échap et clic extérieur. Fermer sans choisir préserve le contexte d’écriture. Après choix, rendre le focus à l’éditeur. Respecter les dialogues et les raccourcis existants.
- **Compatibilité** · Fichier → Ouvrir le TODO et Ctrl+Shift+T ouvrent toujours le rôle historique `todo`, même si le bouton affiche Idées. Aucun nouveau raccourci global. Actualiser F1, notamment Présentation et Raccourcis. Garder les quatre rubriques et afficher le schéma réel dans Version.

**Mémoire par bibliothèque, conservée après relance.** Mémoriser le rôle après une ouverture effectivement affichée depuis le bouton, la liste, le TODO historique, Tous les textes, la recherche, Récents ou Favoris. Ouvrir un texte ordinaire ne change pas cette préférence. Un renommage enregistré actualise le libellé. Utiliser le mécanisme de préférences existant approprié, isolé par bibliothèque. Ne pas recopier le contenu, ni déduire le choix d’un titre ou d’un ID numérique partagé entre bases. Si la préférence manque ou est invalide, revenir au rôle TODO sans création.

## 4. Protéger les données et le parcours d’ouverture

Dans [electron/database.ts](../electron/database.ts), le schéma 5 impose un `CHECK` limité à `todo`. Étendre le domaine fermé aux cinq rôles et à NULL pour les textes ordinaires. Garder l’index unique partiel. Aligner base neuve, détection des schémas historiques, validation, types, service, preload, IPC et contrôles au runtime. Refuser un rôle inconnu sans mutation.

- Ajouter la migration ordonnée 5 → 6 au moteur existant, transactionnelle et rejouable sans perte. Conserver les règles de consentement et de sauvegarde préalable du projet. Ne pas réécrire les anciennes migrations. Valider avant de finaliser `user_version`. Actualiser [db/schema.sql](../db/schema.sql), la documentation du contrat et les tests qui vérifient la version courante. Garder de vrais témoins v5.
- Si la table doit être reconstruite, préserver les lignes, identifiants, compteur AUTOINCREMENT, dates, dossiers, index, déclencheurs, FTS5, recherches enregistrées et identité TEXO. Vérifier la recherche sur les textes antérieurs, puis après modification. Aucun changement de date d’ouverture pendant la migration. Décrire le retour à la sauvegarde v5 pour l’ancien exécutable. Ne jamais forcer un retour de schéma.
- Dans [App.tsx](../src/App.tsx), examiner les comparaisons spécifiques à `todo`, les vues et les commandes d’édition. Partager le parcours d’ouverture avec 066 autant que possible. Contrôler bibliothèque, rôle et cible avant écriture et avant application de la réponse. Écarter toute réponse tardive. Un clic sur le document déjà actif préserve le brouillon, le curseur, la sélection et le défilement, sans rechargement.
- Respecter les protections de 065 en cas de saisie, sauvegarde en cours ou refusée. Obtenir l’accord nécessaire avant toute création ou promotion. Annuler conserve le texte source, sa position, le rôle mémorisé et les dates de la cible. Reprise par Ctrl+S. Si la confirmation reste affichée après la sauvegarde, relever la chronologie. Cette observation de 066 et les accents du dialogue restent réservés au prochain correctif.
- Prolonger le diagnostic local de 065/066. Relier demande, cible et affichage par opération opaque. Vérifier en base l’identité et le rôle obtenus, puis l’éditeur visible, son contenu attendu, son focus et le bouton. Distinguer une panne de mémorisation d’une panne d’ouverture. Un seul verdict par opération, `success` vérifié, `cancelled` pour une annulation volontaire respectée, `error` pour un échec avéré. Si le résultat demeure inconnu, conserver la dernière étape attestée. Ni contenu, titre, chemin, identifiant métier ni exception brute dans les traces. Le journal indisponible ne doit pas bloquer l’écriture.

## 5. Recette ciblée sur CODEX_VM

Compiler avec `npm.cmd run build`. Étendre le banc `test:special-todo` et exercer le vrai parcours Electron. Comparer les attentes à la base relue indépendamment et à l’interface. Exécuter les contrôles pertinents du dépôt pour SQLite, migrations historiques, bibliothèques, preload, autosave, catalogue, recherche, recherches enregistrées, menus 066, position, diagnostic et aide. Documenter les commandes et les écarts.

| Essai | Preuve attendue |
| --- | --- |
| Bibliothèque neuve | Bouton TODO, cinq choix, zéro création à l’affichage. Ouvrir Idées en premier crée uniquement Idées. Après accès aux cinq, cinq rôles distincts et stables. Doubles clics, doublon SQL et rôle inconnu contrôlés. |
| Migration d’une v5 peuplée | Comparer les données avant et après, dont un TODO renommé, un homonyme ordinaire, un favori, un élément supprimé, une recherche enregistrée et une séquence avec un ID supprimé. Contrôler intégrité SQLite, FTS5, sauvegarde et seconde ouverture. Tester aussi une v5 sans TODO. |
| Incident de migration | Provoquer une erreur sur copie fictive. Vérifier retour transactionnel, version et contenu de la source, sauvegarde récupérable et bibliothèque active préservée. |
| Usage réel | Idées → texte ordinaire → bouton principal → Idées. Ouvrir TODO NOW! par Favoris puis relancer. Vérifier le bouton, le retour au curseur et Ctrl+Shift+T vers le TODO historique. Tester aussi recherche, catalogue, Récents et texte déjà actif. |
| Deux bibliothèques | A et B avec mêmes IDs, rôles mémorisés et contenus différents. Basculer, relancer et rejouer une réponse périmée. Aucun mélange ni écriture sur la mauvaise cible. |
| Brouillon et refus | Annuler avant la première ouverture d’un rôle, tester une sauvegarde refusée puis Ctrl+S. Simuler un éditeur invisible lors du passage à un **autre** texte. Aucun faux succès ni changement du dernier rôle sur échec. Contrôler les traces après relance. |
| Permanence et rendu | Vérifier les cinq protections contre la Corbeille, un texte spécial vide après relance, un texte ordinaire toujours supprimable, la réouverture d’une sauvegarde, les deux thèmes, fenêtre étroite, titres longs, clavier et F1. |

Fournir des captures lisibles en clair et sombre, dont le menu ouvert et le bouton après retour à un texte ordinaire. Contrôler aussi le catalogue. Le cas marginal des homonymes imitant les suffixes de 066 reste hors périmètre, comme les en-têtes, substitutions, boutons de dossiers, Noisette et la distribution.

## 6. Remise et arrêt

Retirer uniquement les résidus de test identifiés, restaurer les réglages temporaires et préserver les services préexistants. Vérifier le lancement DEV après nettoyage sur un profil isolé. Dans `reports/067_Cinq_documents_speciaux_et_bouton_double_report.md`, suivre les rubriques du dépôt, expliquer la migration, la compatibilité et les limites, joindre les preuves, le bilan du nettoyage et un parcours court de recette pour David. Signaler clairement qu’une base passée en v6 ne doit pas être ouverte avec la STABLE v5.

Contrôler le diff, indexer explicitement les seuls livrables de 067 et relire le diff indexé. **Rapport, commit et push sur `origin/main`, même pour un verdict PARTIEL, NO-GO ou BLOQUÉ.** Aucun push forcé. Vérifier les livrables distants, comparer `git rev-parse HEAD` et `git ls-remote origin refs/heads/main`, puis contrôler `git status --short --branch`. Transmettre le verdict, les liens du rapport et du commit et le SHA vérifié, ou le blocage précis.

**Arrêt pour la recette humaine de David. Ne pas lancer la 068.**

Bonne mission ! Et laissons à David le soin de décider si les 42 noisettes vont dans Me rappeler ou dans TODO NOW! 🐿️
