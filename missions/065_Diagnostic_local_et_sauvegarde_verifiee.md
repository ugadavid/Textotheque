# Mission 065 — Diagnostic local et sauvegarde vérifiée

**22 décembre 2026 · Textothèque · CODEX_VM · Développement uniquement**

Coucou Codex ❤️

Quand Textothèque affiche « Sauvegardé », David doit pouvoir lui faire confiance. Et s’il remarque un problème que l’application n’a pas détecté, il doit pouvoir retrouver ce qui vient de se passer sans exposer ses écrits. C’est le premier usage de notre diagnostic commun dans Textothèque.

Le livrable attendu est un diagnostic hors ligne utilisable dans l’application, avec un parcours complet de sauvegarde vérifié sur la bonne bibliothèque et le bon document. Une panne du diagnostic lui-même doit laisser l’écriture possible. La recette humaine de David viendra après ton rapport.

## 1. Point de départ et limites

- Sur CODEX_VM, contrôler le dépôt, la branche, le distant, `git status --short` et `git diff --stat`. Synchroniser `main` par `git pull --ff-only origin main` en préservant le travail local. Relire le brief synchronisé, [AGENTS.md](../AGENTS.md), [README.md](../README.md), les références de reprise requises dont le rapport 015 et les rapports pertinents sur les erreurs IPC, l’autosave, l’aide et la [livraison 064](../reports/064_Release_Windows_0.1.31_et_livraison_ZI_report.md). Si tu interviens côté SQLite, consulter [DB_ROADMAP.md](../docs/DB_ROADMAP.md). Vérifier le code à jour avant de choisir l’implémentation.
- Conserver **0.1.31**, sa date du **10 décembre 2026**, le **schéma 5**, l’identité Windows et la séparation DEV/STABLE. Aucun Setup, changement de marque, migration, envoi réseau, service externe, modification d’un autre projet ou accès à Zenith Ice. Ni données personnelles ni vrai profil STABLE, même en lecture pour la recette. Utiliser uniquement des bibliothèques, profils, registres et journaux fictifs isolés.
- Se limiter au socle commun, aux erreurs déjà centralisées et au parcours sauvegarde. Ne pas instrumenter chaque clic. Ne pas ajouter les prochains menus, documents spéciaux, substitutions, changements de l’explorateur ou commande d’envoi d’une sélection. Aucun lancement de mission suivante.
- Comme dans Ma Dictée, l’application conserve le diagnostic technique. My Tickets pourra ultérieurement recevoir un signalement admissible. **En 065, aucun transport, aucun ticket et aucune file d’envoi.** Tout le nécessaire pour réaliser cette mission figure ici.

## 2. Un premier parcours que David peut vérifier

Dans **Outils → Diagnostic…**, proposer une fenêtre unique et réutilisable avec trois actions explicites.

1. **Ouvrir le dossier des logs** dans l’Explorateur. Racine Windows de référence `%LOCALAPPDATA%\McSkys\Logs\Textotheque\`. Distinguer DEV, STABLE et les tests, sans mélanger leurs journaux. Documenter le chemin effectif et l’accès application fermée. En cas d’indisponibilité, permettre de copier le chemin et expliquer la limite.
2. **Consulter le journal technique** avec heure locale, gravité, composant, opération, étape, résultat et détail copiable. Permettre de retrouver la session précédente après relance, y compris une opération interrompue dont l’issue est inconnue. Utiliser une lecture bornée qui tolère une dernière ligne incomplète.
3. **Quelque chose n’a pas fonctionné**. Rendre ce bouton disponible sans erreur préalable. Figer les deux minutes **qui précèdent le clic** avant d’ouvrir le formulaire. Laisser David décrire le résultat attendu et le résultat constaté à son rythme. Montrer exactement ce qui sera copié, permettre de retirer les traces, puis de copier ou d’annuler. Prévoir le cas sans trace. Mention visible « Copie locale uniquement · aucun envoi à My Tickets ». Ne conserver ni commentaire ni brouillon privé dans les logs. Ne signaler la copie qu’après vérification de l’action, sans journaliser le presse-papiers.

Rester cohérent avec l’aide et la calculatrice existantes. Soigner les deux thèmes, les marges, le contraste, le focus visible et la lisibilité à petite largeur. Tout doit être accessible au clavier, à la souris et utilisable d’une main. À la fermeture, restituer le focus, le curseur, la sélection et la position de lecture. Préserver toute modification en cours. Ne pas absorber les raccourcis de l’éditeur hors du panneau. Vérifier Échap, la croix, une seconde ouverture et la navigation au clavier.

Garder F1 et les quatre onglets dans l’ordre **Présentation · Raccourcis · Version · Outils**. Expliquer où retrouver le diagnostic, ses gestes réels, la portée locale et ses limites. Vérifier la version exécutée et les technologies présentées. Ne pas créer un cinquième onglet. La qualité graphique compte autant que le comportement. Fournir des vues claires et sombres sur données fictives et vérifier que l’éditeur autour du panneau reste intact.

## 3. Ce que le journal doit permettre de comprendre

Partir du traitement existant dans `electron/main.ts` (notamment `registerIpcHandler`), du preload et de `src/services/errors.ts` (`logRendererError`). Conserver les messages utilisateur compréhensibles et les frontières Electron. Un seul incident doit pouvoir être suivi de l’interface à la base sans être compté plusieurs fois.

- Journal JSONL UTF-8 hors SQLite métier, rotation quotidienne et par taille, durée et volume total bornés et configurables. Documenter les valeurs choisies. Ne purger que les fichiers gérés par ce journal dans l’environnement concerné. Les tests redirigent la racine vers un emplacement temporaire.
- Heure UTC, application, plateforme, version issue de la source existante, environnement, identifiants techniques opaques de session et d’opération, composant, action, étape, durée, attendu, constat, gravité, résultat, cause connue et code technique. Garder les éléments utiles d’une pile uniquement après filtrage. En l’absence de preuve, noter la dernière étape certaine et ce qui reste inconnu.
- Écriture hors du chemin critique de la frappe, tampon mémoire borné et indication du mode dégradé si le disque refuse le journal. Éviter les boucles et le blocage de l’autosave. Restreindre l’IPC aux opérations et champs attendus. Aucun accès libre au système de fichiers depuis le renderer.
- **Confidentialité dès la source.** Accepter uniquement des champs techniques autorisés et contrôlés. Exclure titres, textes, notes, frappes, sélections, recherches, presse-papiers, chemins privés, identifiants personnels, secrets, requêtes avec valeurs et messages d’exception bruts. Examiner les sorties console du parcours concerné. Aucun contenu ou condensat des écrits dans les traces. Une comparaison en mémoire suffit. Éviter toute donnée personnelle dans les preuves Git.

## 4. Quand peut-on afficher « Sauvegardé » ?

Suivre un instantané de sauvegarde depuis `persistCurrentDocument` dans `src/App.tsx` jusqu’à l’écriture et à la relecture dans `electron/database.ts`. Réutiliser la vérification de bibliothèque et la relecture déjà effectuée dans `updateDocument`. Examiner en particulier les réponses tardives et le changement de cible.

- Avant l’écriture, connaître la bibliothèque, le document et les valeurs attendues de cet instantané. Vérifier la cible au moment de l’écriture. Comparer à l’enregistrement effectivement relu, en respectant les normalisations existantes du titre, des notes, du texte, du statut, du favori et du dossier. Une sauvegarde de valeurs inchangées peut réussir.
- Un retour sans exception ou une réponse qui répète simplement la demande ne prouve rien. Vérifier le résultat en base sans relire toute la bibliothèque. Si la relecture établit un écart, ne pas annoncer un succès. Préserver le brouillon, protéger la dernière version fiable et proposer une reprise sans écrasement aveugle. Si une transaction est utile, vérifier la validation effective de l’écriture avant confirmation.
- Une sauvegarde correcte de l’instantané A n’autorise pas à afficher « Sauvegardé » pour un brouillon B plus récent. Une réponse tardive ne doit pas modifier l’autre document, même si deux bibliothèques ont le même identifiant numérique de document. Préserver le délai d’autosave, la fluidité de saisie et la gestion des modifications en attente.
- Distinguer **résultat** et **gravité**. `success` signifie effet vérifié sur la bonne cible. `cancelled` signifie choix volontaire respecté, informatif, hors compteurs d’échec et de succès, sans alerte. `error` signifie échec établi, y compris un mauvais résultat sans exception. Quand le résultat reste invérifiable, décrire la dernière étape confirmée sans verdict fictif. Une interruption technique ne vaut pas annulation. Ne pas ajouter de bouton Annuler à l’autosave pour fabriquer un scénario.

## 5. Recette ciblée sur CODEX_VM

Exécuter le build et les contrôles réellement utiles, dont `npm.cmd run test:autosave`, `npm.cmd run test:ipc-error`, le contrôle du preload si son contrat change et une recette Electron du panneau et de F1 dans l’application complète. Ajouter des tests reproductibles centrés sur les risques ci-dessous. Distinguer clairement ce qui est simulé de ce qui a été observé dans Electron et dans SQLite.

| Situation à provoquer | Preuve attendue |
| --- | --- |
| Sauvegarde correcte puis relance | Le texte fictif et les métadonnées sont relus dans la bonne bibliothèque. Le statut et le journal concordent. |
| Écriture refusée puis nouvel essai | Brouillon préservé, panne retrouvable après relance, cause technique exploitable, reprise vérifiée. |
| Commande acceptée sans effet ou contenu relu incorrect | Écart détecté sans exception initiale, aucun faux succès. Vérifier séparément l’état en base et le brouillon. |
| Frappe pendant une sauvegarde et réponse tardive | La nouvelle saisie reste à sauvegarder. Pas de contamination entre documents ou bibliothèques. |
| Annuler une action volontaire, par exemple le signalement | Aucun envoi, aucune copie nouvelle, texte intact, trace informative distincte d’une panne. |
| Signalement sans erreur, avec et sans traces | Borne temporelle testée avec des événements avant, dans et après la fenêtre. La saisie du commentaire ne décale pas la capture. L’aperçu correspond à la copie. |
| Marqueurs fictifs privés dans les champs et une exception | Vérifier leur absence dans les journaux, les sorties techniques concernées et la partie technique de l’aperçu. |
| Journal indisponible, rotation et relance | L’écriture documentaire fonctionne toujours, mémoire bornée, mode dégradé visible, plafonds respectés et fichiers étrangers intacts. |

Les injections de panne et l’horloge de test restent dans le banc isolé. Aucun interrupteur de corruption accessible à l’utilisateur. Conserver une trace expurgée d’un incident représentatif dans le rapport. Si un contrôle échoue, identifier le dernier point vérifié. Ne pas étendre cette mission à la qualification d’un installateur.

## 6. Remise et arrêt

Documenter le diagnostic local et son périmètre, le chemin réel, la consultation, la copie, les limites et l’absence de transport. Nettoyer uniquement les résidus et processus identifiés de cette mission. Restaurer les réglages temporaires et vérifier que le bon point d’entrée DEV fonctionne encore sur profil isolé. Préserver les services préexistants.

Créer le rapport `reports/065_Diagnostic_local_et_sauvegarde_verifiee_report.md` avec le bilan attendu par le dépôt, les commandes et résultats, les preuves réelles, les lacunes restantes, le nettoyage et un parcours court de recette humaine. Aucun log privé, profil, binaire ou base dans Git.

Relire le diff et le diff indexé, vérifier les fichiers autorisés et les contrôles Git du dépôt. **Commit et push sur `origin/main`, rapport compris, même en cas de résultat PARTIEL, NO-GO ou BLOQUÉ.** Préserver tout travail concurrent et ne jamais forcer. Comparer `git rev-parse HEAD` à `git ls-remote origin refs/heads/main`, vérifier le rapport distant et l’état local. Communiquer le verdict, les liens du rapport et du commit, le SHA vérifié ou le blocage précis. **Arrêt pour la recette de David.**

Merci et bonne mission ❤️
