# Mission 073 — Noisette accueille Textothèque dans Inno Setup

**22 décembre 2026 · CODEX_VM · Windows x64 · Textothèque 0.1.32 · Schéma 6**

Coucou Codex ! ❤️ David a retrouvé Noisette dans sa fenêtre et dans F1. C’est maintenant à elle de l’accueillir dès le premier écran de l’installation. Et au premier lancement, il doit retrouver sa bibliothèque, ses textes et son endroit dans la page.

## Résultat attendu

Remplacer Squirrel.Windows par **Inno Setup** pour la distribution Windows. Produire et éprouver sur CODEX_VM un **véritable Setup candidat**, en français, par utilisateur, autonome et utilisable hors ligne. Conserver Electron Forge pour assembler l’application. Reprendre le kit B validé sans simplification. Réussir l’installation neuve, la transition depuis la STABLE Squirrel **0.1.31** réellement livrée, la mise à jour Inno vers Inno, la récupération après échec et le retrait.

Sur CODEX_VM, limiter les installations, mises à jour et désinstallations de qualification aux environnements fictifs identifiés. Aucune intervention sur Zenith Ice, aucune manipulation des bibliothèques personnelles, aucune publication de binaires, aucune diffusion publique. Rester au niveau **B — candidate de release** jusqu’à la recette de David. Ne pas remplacer un dossier de remise.

Garder **0.1.32 du 22 décembre 2026**, schéma **6**, y compris après reconstruction. Le Setup Squirrel 0.1.32 fabriqué en 072 n’a jamais été livré. Ne pas le confondre avec la STABLE d’origine ni avec le candidat Inno. Aucun nouveau thème ou mécanisme de mise à jour en ligne.

## 1. Partir de l’existant

- Sur le dépôt Textothèque de CODEX_VM, relever branche, distant, SHA et état local. Préserver les travaux en cours et synchroniser main par avance rapide. Vérifier la présence de [072](../reports/072_Noisette_identite_Windows_0.1.32_report.md) au commit `14083a14bb00fc665d90a09f98ea44fb0f03e3d7` dans l’historique.
- Lire [README](../README.md), [AGENTS](../AGENTS.md), [audit initial](../reports/015_project_state_audit.md), [contrat des bibliothèques](../docs/DB_ROADMAP.md), [distribution](../docs/DISTRIBUTION_WINDOWS.md), [runbook](../docs/RELEASE_WINDOWS_RUNBOOK.md), [053a](../reports/053a_Icone_transparente_et_diagnostic_barre_des_taches_report.md), [064](../reports/064_Release_Windows_0.1.31_et_livraison_ZI_report.md), [067](../reports/067_Cinq_documents_speciaux_et_bouton_double_report.md) et [kit Noisette](../installer/Noisette/Lisez-moi.md). Vérifier le code. Cette mission remplace les étapes propres à Squirrel dans la procédure courante. Garder les rapports historiques.
- Relever les versions du compilateur Inno disponible, d’Electron et des outils utilisés. Vérifier les conditions applicables à cet usage interne et conserver les notices utiles. Documenter les contrôles de licences restant à faire avant toute diffusion publique.
- Isoler les essais dans un compte Windows de test ou une installation dont le caractère jetable est établi. Inventorier installation, entrée de retrait, raccourcis, processus, profil, registre des bibliothèques et chemins actifs **avant toute mutation**. Les seules redirections de base de données ne suffisent pas à isoler les raccourcis et l’installation. Si l’origine reste incertaine, laisser cet environnement intact et continuer les travaux indépendants.

## 2. Un seul circuit de fabrication

Conserver le package Windows x64 de Forge, le chargement local en `file://`, le preload, ASAR, les modules natifs et les ressources externes nécessaires. Ajouter les sources Inno et une commande reproductible. Les chemins de fabrication et de remise doivent distinguer un Setup Inno d’un ancien Setup homonyme.

- Examiner `package.json`, le verrouillage, `forge.config.cjs`, `electron/main.ts`, les scripts de fabrication, de vérification et de staging. Retirer du parcours courant le maker Squirrel et les traitements de démarrage devenus inutiles après vérification. Préserver ce qui sert réellement à la transition et au retour arrière. Aucun téléchargement requis à l’exécution.
- Faire aboutir `make:win` et `release:win` à Inno. Adapter notamment `scripts/stage-windows-release.cjs` et `scripts/electron-installer-smoke-check.cjs`. Éliminer les hypothèses actives sur NUPKG, RELEASES, Update.exe et les anciens chemins. Un vieux binaire laissé dans out ne doit jamais pouvoir valider la fabrication courante. Ne pas embarquer les sources, maquettes, profils, journaux de test ou SQLite.
- Garder `Textotheque.exe`, le profil STABLE `%APPDATA%\Textotheque` et la séparation avec `%APPDATA%\Textotheque-Dev`. Installer les binaires dans un répertoire dédié, distinct des données et protégé contre le retrait différé de Squirrel. Fixer un AppId Inno pérenne, indépendant de la version. Distinguer cet identifiant de l’AppUserModelID du shell. Documenter les choix et la correspondance des chemins.
- Actualiser les documents courants, tests et commandes, dont les instructions de mise à jour, de diagnostic et de secours. Préparer un manifeste de candidat indiquant version, date, architecture, moteur, commit source propre, nom, taille et SHA-256 du Setup. Fabriquer depuis une source gelée puis tester **ce fichier exact**. Si le binaire change, reprendre les vérifications affectées. Laisser le candidat et son empreinte sur la VM, hors Git.

## 3. L’assistant de Noisette

Les maquettes [Accueil](../installer/Noisette/Textotheque-Accueil.png) et [Fin et Bureau](../installer/Noisette/Textotheque-Fin.png) font référence. Contrôler les 29 empreintes du kit. Garder les textes en français dans les contrôles de l’assistant, lisibles au clavier et à l’échelle réelle.

| Surface | Rendu attendu |
| --- | --- |
| Bienvenue et fin visibles | Grande scène verticale `Cachette-*.png`. Garder l’écharpe, le parchemin et les niches du chêne visibles, sans étirement. |
| Étapes intermédiaires | Portrait transparent `Noisette-*.png` avec les variantes adaptées au DPI. |
| Setup, EXE, raccourcis, fenêtre, barre des tâches et retrait | ICO multirésolution du kit B. Vérifier les ressources puis le rendu Windows. |
| Pendant l’installation | **Créer un raccourci sur le Bureau**, cochée à neuf. En mise à jour, reprendre le choix précédent et permettre de le modifier. Pour la première transition, relever avant retrait la présence d’un raccourci Bureau appartenant à Textothèque si aucune préférence explicite n’existe. |
| Dernière page | **Lancer Textothèque**, cochée par défaut à chaque installation interactive réussie, juste au-dessus de **Terminer**. Cochée, ouvrir une seule instance du nouvel EXE sous le bon compte. Décochée, fermer seulement l’assistant. Aucun lancement en mode silencieux, après annulation ou échec. |

Les deux cases sont indépendantes. Toujours vérifier le raccourci Démarrer. Ne retirer que les raccourcis attribués à l’installation concernée. Préserver l’aide F1 et les thèmes Clair, Sombre et Noël. Le calendrier automatique reste une piste ultérieure.

## 4. Sécuriser le premier passage Squirrel → Inno

**Deux changements se rencontrent ici.** Le programme d’installation change et le premier démarrage de l’application peut faire passer SQLite de 5 à 6. Tester et tracer ces deux étapes séparément.

1. Repartir du vrai Setup 064 en copie de travail. Référence SHA-256 `cd8597ef1aa51eaa16015dcee86aeb29fe650a58ab7e50d4d3fc25abb6652f83`, taille 117 261 824 octets. Vérifier la provenance du 0.1.31 et son schéma 5. Si l’original est indisponible, distinguer toute reconstruction de l’original et indiquer la limite de qualification.
2. Préparer deux bibliothèques v5 fictives aux contenus distincts, dont une externe active avec des ID communs à celle par défaut. Relever les chemins, l’historique, les données témoins, un TODO renommé, favoris, recherches enregistrées, corbeille, préférences et une sélection avec défilement. Fermer proprement. Vérifier les sauvegardes du profil et des deux bases hors des répertoires d’installation, y compris les écritures WAL. Éprouver leur restauration sur des copies avant le premier démarrage en v6.
3. Détecter précisément l’installation Squirrel du compte, son lanceur et son retrait déclaré. Contrôler cible et propriétaire avant d’agir. Gérer l’application ouverte, l’annulation, les fichiers verrouillés et l’espace disponible avant de retirer l’ancien programme. Aucun arrêt brutal d’un éditeur, aucune suppression globale. En cas d’ambiguïté ou de sauvegarde impossible, interrompre la transition sans toucher à la source. Rendre l’essai relançable après interruption.
4. Mettre en place une transition reproductible pour David depuis le Setup. Expliquer le changement avant le point de bascule. Traiter le retrait de Squirrel par le mécanisme approprié, vérifier son résultat et attendre sa fin. Ne jamais superposer les deux moteurs dans un répertoire susceptible d’être supprimé. Garantir soit une installation utilisable, soit une récupération testée et intelligible si l’opération échoue.
5. **Avant tout lancement**, y compris par la case finale, garantir une sauvegarde v5 vérifiée des bases qui vont être migrées. Le parcours de distribution doit protéger le futur utilisateur même hors du banc de test. Conserver la responsabilité SQLite dans l’application. Réutiliser les contrôles et sauvegardes de 067, sans SQL de migration dans l’installateur. Protéger aussi le démarrage direct par raccourci après installation silencieuse ou case décochée.
6. **Piège à reproduire dans le code de 072.** `openStartupDatabase()` dans `electron/library-manager.ts` peut écarter une dernière bibliothèque externe encore en v5, puis enregistrer la bibliothèque par défaut à sa place. L’ouverture de cette dernière peut déclencher une migration dès le constructeur. Conserver le chemin initial avant toute réécriture. Prévoir le parcours minimal permettant de retrouver la bonne bibliothèque, avec l’accord et la sauvegarde nécessaires. Respecter un refus de migration. Ne jamais convertir en masse les bibliothèques connues. Maintenir le traitement sûr des chemins absents et des bases étrangères ou trop récentes.
7. Comparer le résultat à l’état initial indépendamment de l’interface. Vérifier le chemin réellement ouvert, les lignes métier, la recherche FTS, l’intégrité SQLite et la version de chaque base effectivement ouverte. Retrouver la position d’édition témoin. Une bibliothèque par défaut qui s’ouvre avec succès à la place de l’externe constitue un échec.
8. **Retour arrière.** Tester une interruption avant migration et une récupération après passage en v6. Préserver séparément la v6 et ses nouvelles éditions. Pour relancer 0.1.31, restaurer le profil cohérent et une copie de la v5 vérifiée dans un environnement isolé. Ne jamais ouvrir la v6 avec l’ancien programme, écraser les travaux récents ou diminuer manuellement `user_version`. Expliquer à David les limites de cette récupération.

## 5. Le cuivre résiste encore

**Constat de David du 22 décembre** — sur CODEX_VM après redémarrage de la VM, Noisette est visible dans la fenêtre DEV et F1, tandis que le bouton de la barre des tâches garde le cuivre. Le rapport 072 l’a aussi observé avec le package. La cause reste ouverte. Ne pas publier la capture personnelle.

- Distinguer une icône épinglée, un raccourci Squirrel, l’icône de la fenêtre et le bouton du processus réellement actif. Relever le chemin et la version de l’EXE, la cible et l’icône des liens, les associations Windows et l’AppUserModelID. La DEV et la STABLE utilisent actuellement `com.squirrel.Textotheque.Textotheque`.
- Comparer sur profil vierge puis sur profil migré. Tester séparément la DEV, le lancement final par Inno, l’EXE installé et les raccourcis Démarrer et Bureau. Refaire le contrôle après fermeture et relance. Tester aussi la coexistence DEV/STABLE et repérer un groupement trompeur.
- Corriger la cause démontrée dans le périmètre de l’intégration Windows. Justifier tout changement d’identité par les observations et vérifier son effet sur les raccourcis et les doublons. Ne pas maquiller le résultat par une purge globale, une suppression d’épingles, un redémarrage forcé du shell ou un changement arbitraire d’identifiant. Si le cuivre subsiste, identifier les surfaces concernées et rendre un verdict distinct pour chacune.

## 6. Recette sur le vrai Setup

| Scénario | Preuve à fournir |
| --- | --- |
| Installation neuve | Choix par défaut, variantes des deux cases, chemins réels et une seule inscription Windows. Aucun besoin de Vite ou de réseau. |
| Squirrel 0.1.31 → Inno 0.1.32 | Exécuter avec la bibliothèque par défaut active puis avec l’externe active. Comparatif avant/après, aucune perte ni doublon, ancien lanceur retiré, relance par le véritable raccourci. |
| Inno → Inno | Fabriquer un prédécesseur de test isolé et identifiable à partir d’une source antérieure si nécessaire. Démontrer que le candidat remplace réellement ses fichiers et conserve les préférences et le même AppId. Une simple réinstallation identique ne prouve pas une montée de version. Aucun incrément produit supplémentaire. |
| Choix de l’utilisateur | À neuf et en mise à jour, tester les deux états de chaque case, y compris les choix croisés. Reprendre puis inverser un choix Bureau antérieur. Contrôler le nombre d’instances et les cibles après Terminer. Mode silencieux sans ouverture. |
| Échecs et reprise | Tester application ouverte avec brouillon, annulation avant modification, refus ou échec de sauvegarde, interruption contrôlée et nouvelle tentative. Vérifier les états relus et les journaux locaux expurgés. Distinguer succès, annulation et erreur. Aucun envoi à My Tickets. |
| Programme installé | Vérifier version, date, schéma, F1 et ses quatre rubriques, icônes, thèmes, diagnostic, TODO historique et cinq rôles, recherche, édition, autosave puis relecture après relance. Confirmer l’indépendance du profil DEV. |
| Retrait et réinstallation | Vérifier la disparition du programme, des liens gérés et de l’entrée de retrait, la conservation des données et réglages, puis leur réouverture après réinstallation. Vérifier un seul raccourci par emplacement demandé. |

Recueillir des captures réelles de l’accueil, des étapes intermédiaires, des deux cases, de la fin, de la fenêtre et des surfaces Windows. Comparer aux maquettes, si possible à 100 % et 150 %. Identifier les simulations et limites. Contrôler les binaires installés et leurs ressources face au package de référence. Un code de sortie nul, un test sur package seul ou un contrôle d’une ancienne installation ne suffit pas.

## 7. Remise de la candidate et clôture

- Préparer sur CODEX_VM un emplacement de **recette 073** distinct des anciennes sorties et livraisons. Donner le chemin exact, la taille et le SHA-256 recalculé du Setup testé, le manifeste et une notice de recette, sauvegarde et retour arrière. Indiquer l’état final de la VM et ce que David peut ouvrir sans toucher à ses données. Ne pas engager la livraison ZI.
- Nettoyer uniquement les résidus d’essais identifiés, arrêter ses processus, restaurer les réglages temporaires et conserver les preuves utiles. Recontrôler le point d’entrée prévu après nettoyage. Documenter ce qui reste.
- Publier `reports/073_Passage_a_Inno_Setup_et_migration_Squirrel_report.md` et les captures fictives utiles sous `reports/073/`. Inclure les modifications, commandes, versions, SHA source et artefact, résultats comparés aux attendus, diagnostic du cuivre et limites. Distinguer les verdicts **installation**, **continuité des données**, **identité graphique** et **prêt pour la recette humaine**. Toute perte, migration non protégée ou confusion de bibliothèque bloque le GO. Un point visuel non résolu reste explicite.
- Examiner le diff et le diff indexé. **Commit et push sur origin/main même en résultat partiel, négatif ou bloqué**, rapport compris. Vérifier le SHA distant et l’accès aux livrables GitHub. Préserver les travaux concurrents. Aucun binaire, profil, secret ou donnée réelle dans Git. Si la publication échoue, donner le blocage et le dernier SHA vérifié.
- Rendre les liens du rapport et du commit, le chemin du candidat et le verdict, puis s’arrêter pour David. Merci de veiller sur la bibliothèque de Noisette ! 🐿️
