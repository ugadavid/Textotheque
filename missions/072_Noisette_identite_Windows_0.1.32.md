# Mission 072 — Noisette prend ses quartiers dans Textothèque 0.1.32

**22 décembre 2026 · CODEX_VM · Windows x64 · Recette technique, puis découverte par David**

Coucou Codex ! ❤️ David a choisi B. Noisette, l’écureuil à l’écharpe verte, devient le visage permanent de Textothèque. Elle vient de faire une apparition très appréciée dans le thème Noël. Gardons-lui son bonnet et son cadeau pour les fêtes. Pour l’icône de tous les jours, reprends fidèlement le portrait du kit validé.

**Décision explicite de David pour cette mission** — passer de **0.1.31 à 0.1.32**. Date de référence du brief et de la version proposée par GPTouille, **22 décembre 2026**. Schéma SQLite **6** inchangé.

## Avant de commencer

- Lire [AGENTS.md](../AGENTS.md), le README, [le kit B et les maquettes](../installer/Noisette/Lisez-moi.md), la [distribution Windows](../docs/DISTRIBUTION_WINDOWS.md), le [runbook](../docs/RELEASE_WINDOWS_RUNBOOK.md) et les rapports [053a](../reports/053a_Icone_transparente_et_diagnostic_barre_des_taches_report.md), [064](../reports/064_Release_Windows_0.1.31_et_livraison_ZI_report.md), [067](../reports/067_Cinq_documents_speciaux_et_bouton_double_report.md) et [071](../reports/071_Theme_Noel_report.md). Vérifier le code et l’état réellement présents.
- Vérifier le dépôt, la branche, les modifications locales et le distant. Sur main, synchroniser par avance rapide avec origin/main, préserver tout travail existant. Relever le SHA de départ et la présence de 071 (`604c091`) et du kit (`8c58e6f`).
- Travailler sur CODEX_VM avec profils, journaux et bibliothèques fictifs isolés. Aucun accès à Zenith Ice. Préserver les données de David, les installations et dossiers de remise existants. Un exécutable packagé utilise normalement le profil STABLE. Vérifier les redirections avant de le lancer.

## 1. Une seule Noisette, partout où l’application porte son nom

1. Vérifier les 29 empreintes du [manifeste](../installer/Noisette/SHA256SUMS.txt) depuis son dossier. L’ICO de référence est [Windows/Textotheque.ico](../installer/Noisette/Windows/Textotheque.ico). Son SHA-256 est `cc8a096406880e7cdfc638e055d9636704980dc82294f60b2910e6c3f91cf8e9`. Vérifier les dix tailles de 16 à 256 px, la transparence et les rendus à taille réelle sur fonds clair et sombre.
2. Intégrer le portrait validé dans les ressources de marque utilisées par le projet. Conserver les chemins canoniques `assets/branding/textotheque.ico` et `textotheque-icon.png` en utilisant les originaux correspondants du kit. Garder les sources du kit intactes. Aucune réinterprétation, déformation ou simplification. Éviter les copies divergentes par un contrôle reproductible.
3. Vérifier l’icône de fenêtre DEV, la fenêtre packagée, la barre des tâches Windows, l’EXE, l’en-tête F1 et les autres références réellement actives. Employer un PNG du kit adapté au petit affichage si nécessaire. Conserver les dimensions de l’en-tête et les quatre rubriques **Présentation · Raccourcis · Version · Outils**. Vérifier le retour du focus et de la sélection à la fermeture.
4. Garder l’éditeur et les trois thèmes intacts. En particulier, conserver la surprise de 071 dans Noël, sans imposer de décoration saisonnière à Clair ou Sombre. Aucun changement de thème à l’insu de David. Ne pas ajouter de panneau ni d’écran au démarrage.

## 2. Version, identité et fabrication

- Reporter **0.1.32** dans `package.json` et dans les deux champs de version du projet de `package-lock.json`. Mettre `2026-12-22` dans `src/app-release.ts`. Conserver une seule source de date, l’injection existante de la version et les versions de dépendances. Garder intact l’historique des anciennes livraisons.
- Contrôler le titre, la barre d’état, **Aide → Version** (0.1.32 · 22 décembre 2026 · schéma 6), le diagnostic local et les métadonnées de l’exécutable. Vérifier les valeurs réellement lues après relance. Actualiser les documents courants concernés, notamment les indications sur l’icône et le statut du kit.
- Préserver `Textotheque.exe`, l’AppUserModelID `com.squirrel.Textotheque.Textotheque`, les noms de produit, chemins, profils et la séparation DEV/STABLE. Aucun changement de schéma, de format, de stratégie de sauvegarde ou de mécanisme de mise à jour.
- Suivre le runbook pour une **fabrication technique locale de contrôle**. Le changement d’ICO exige de reconstruire les exécutables et le Setup de la chaîne actuelle. Vérifier dans `forge.config.cjs` les ressources Forge et Squirrel, y compris l’URL immuable. Le fichier du kit au commit complet `8c58e6f07fe08fe00a3b0f0754061020c3bb96e7` permet de viser une ressource déjà versionnée. Contrôler les octets réellement servis. Signaler toute impossibilité de contrôle sans rendre le dépôt public ni intégrer de secret.
- Faire une fabrication propre via `npm.cmd run make:win` ou l’équivalent documenté. Contrôler séparément le package, l’EXE et le Setup avec les outils du dépôt, dont `scripts/check-windows-icon.py`. Vérifier que les sources, planches, maquettes et le manifeste de travail du kit ne sont pas embarqués. Aucun binaire de distribution dans Git.
- Limiter cette fabrication à la vérification des ressources. **Ne pas exécuter le Setup, installer, désinstaller, écraser une STABLE, lancer une remise ZI ou publier une release.** Conserver les travaux d’intégration de l’assistant pour la mission dédiée à la transition Squirrel → Inno Setup. Aucun moteur saisonnier dans cette mission.

## 3. Recette ciblée et preuves

| Cible | Résultat à constater |
| --- | --- |
| Build et contrôles du dépôt | Compilation, identité, profils DEV/STABLE, démarrage du package isolé et bancs directement concernés par F1 et les thèmes. Consigner commandes et résultats. |
| Ressources Windows | Comparer les images extraites des binaires avec le kit, contrôler les tailles et inspecter la fenêtre et la barre des tâches réellement affichées. Vérifier sur une copie de test qu’une ancienne icône ou une ressource absente fait échouer le contrôle. |
| Rendu | Captures réelles sur données fictives de la fenêtre, de F1 et des trois thèmes. Comparer à taille d’usage. Distinguer une ressource correcte d’un ancien affichage mis en cache par Windows. Ne pas purger les caches globaux ni redémarrer le shell de David. |
| Travail en cours | Sur texte fictif, ouvrir F1, revenir au texte, vérifier sélection et focus. Relancer, retrouver la préférence et contrôler le contenu sauvegardé. Vérifier le diagnostic sur une opération témoin et sa version, sans texte privé ni transmission. |
| Résultat vérifiable | Conserver la distinction entre succès relu, annulation volontaire et échec. Indiquer l’étape atteinte pour toute limite. Aucune preuve d’installation ne peut être déduite d’un contrôle du package ou du Setup seul. |

## 4. Clôture et passage de relais

- Nettoyer les profils, serveurs, fichiers d’essai, processus et réglages provisoires identifiés. Ne toucher à aucune ressource étrangère. Après rangement, revérifier le point d’entrée DEV sur profil de test et indiquer à David comment retrouver sa version de recette.
- Rédiger [le rapport 072](../reports/072_Noisette_identite_Windows_0.1.32_report.md) avec diff, sources, version et date constatées, ressources réellement contrôlées, captures utiles sous `reports/072/`, commandes, résultats, limites et bilan du nettoyage. Donner un verdict de recette pour **l’identité de l’application**. Expliciter les contrôles réservés à l’installation future.
- Dans le rapport, rappeler pour la prochaine mission les ressources Cachette et Noisette de l’assistant, l’installation neuve, la transition réelle depuis la 0.1.31 Squirrel en schéma 5 avec sauvegarde vérifiée avant migration, la mise à jour Inno vers Inno, le retour arrière, le retrait et les deux cases indépendantes décrites dans le kit. Préserver bibliothèque, préférences et position, sans doublons. Ces essais attendent un lancement séparé.
- Vérifier les diffs, indexer explicitement les livrables et le rapport, contrôler le diff indexé. **Commit et push sur origin/main même en résultat partiel, bloqué ou négatif.** Vérifier les SHA local et distant, le rapport et les fichiers sur GitHub. Si le push échoue, préciser le blocage et le dernier SHA vérifié.
- Transmettre verdict, liens et SHA puis s’arrêter pour la recette de David. Merci de prendre soin de notre petite bibliothécaire ! 🐿️
