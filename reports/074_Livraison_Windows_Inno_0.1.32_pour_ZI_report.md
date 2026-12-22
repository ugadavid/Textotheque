# Rapport — 074 · Livraison Windows Inno 0.1.32 pour ZI

**GO-LIVRAISON** · CODEX_VM · 22 décembre 2026 · Usage privé de David. Remise locale vérifiée. Aucun accès à Zenith Ice, transfert ou dépôt de binaire sur GitHub.

## Objectif

Livrer exactement l’installateur validé en 073 après une transition réelle depuis Squirrel 0.1.31. Le test décisif utilise deux bibliothèques v5 de contenus différents avec les mêmes identifiants. Seule la bibliothèque externe choisie doit évoluer.

## Fichiers modifiés

Seul ce rapport entre dans Git. Dossier privé hors dépôt, préparé séparément sous `.preparation-074-54c1455`, contrôlé puis renommé sans écrasement et revérifié dans son emplacement définitif.

`C:\Users\codex\Documents\Livraisons\Textotheque-0.1.32-ZI\`

| Fichier | Octets | SHA-256 recalculé |
|---|---:|---|
| Textotheque-Inno-0.1.32-x64.exe | 116 168 043 | `28786db4f5d684e799af0ff8b3eb40f0769c5da29c539c562401313860a5a9b1` |
| manifest.json | 362 | `160523638a57b28e7c1dc1f27a43e705fd7fce287b1b900e2f9378980b8e7d16` |
| README_TRANSFERT_ZI.txt | 6 805 | `77f8e7affac5e10f3444ff2823bf08a950c86ae1193f5c3d6b8e302d2d2945a5` |
| SHA256SUMS.txt | 271 | `724ab00eb0061ff265bcfde58b58b85bce66c773247209f7c08f49e14020c5fa` |

La liste contient les trois premiers noms relatifs et leurs empreintes. Aucun autre élément, lien ou lanceur. Comparaison binaire du Setup et du manifeste au staging réussie, y compris après ouverture et annulation de l’assistant de la remise.

## Fonctionnement ajouté ou correction apportée

Aucune modification de l’application, de ses données métier, du script Inno ou du graphisme. La notice autonome accompagne la remise jusqu’à la relance et décrit les options de récupération.

## Versionnement et choix techniques

- Dépôt `ugadavid/Textotheque`, main propre, avance rapide de `7d79342` (rapport 073) à `19553c81df2fd45f70cb9ebf6bd0ef33b96d8b6a` (brief). Depuis le [gel source 54c1455](https://github.com/ugadavid/Textotheque/commit/54c145556d543747d86f8e5fca76fe0330ebf709), uniquement documentation et preuves. Aucun rebuild ni recours au Squirrel 072.
- Manifeste du build propre `dirty:false`, commit `54c145556d543747d86f8e5fca76fe0330ebf709`, 2026-12-22T20:29:31.052Z, Inno Setup 7.1.1 x64, 0.1.32 du 22 décembre 2026, schéma applicatif 6.
- Même taille et même empreinte du Setup ci-dessus dans `dist-release/Inno-0.1.32-54c145556d54/`, dans `C:\Users\codex\Documents\Recettes\Textotheque-073-Inno-0.1.32\` et dans la livraison. Manifestes et listes concordants. Signature Windows absente (NotSigned).

## Inspection et compatibilité legacy

Inventaire préalable du compte codex de CODEX_VM, des clés HKCU, liens, processus et répertoires. Installation de qualification Inno 073 identifiée, aucune instance à fermer, ancienne racine Squirrel absente. Profil de recette 073 conservé séparément. Retrait normal de l’installation de test. Installation silencieuse du véritable [Setup 064](064_Release_Windows_0.1.31_et_livraison_ZI_report.md) vérifié, SHA-256 `cd8597ef1aa51eaa16015dcee86aeb29fe650a58ab7e50d4d3fc25abb6652f83`. Paquet Squirrel 0.1.31 de SHA-256 `6f64fc559a3344a7c4c71ea465fd658af41bab06e73f8339aeaa689b7ddb4a92`.

Fixture issue de `scripts/fixtures/schema-v5.sql`. Session du binaire installé 0.1.31 avec profil, historique, SQLite, stockage Chromium et journaux de test sous une racine temporaire 074 dédiée. Surcharges limitées aux processus du banc via `TEXTOTHEQUE_TEST_USER_DATA_PATH`, `TEXTOTHEQUE_DB_PATH` et `TEXTOTHEQUE_LIBRARY_HISTORY_PATH`. Même compte pour les deux installateurs et les raccourcis. Aucun lancement sur les profils usuels.

## Backup / migration

| Étape | Défaut profil/textotheque.sqlite | Externe Chene074.sqlite | Constat |
|---|---|---|---|
| STABLE 0.1.31 | v5, Témoin par défaut | v5, Témoin externe | Externe active, sombre et alphabétique |
| Après Setup Inno, code 0 | v5 | v5 | Aucun lancement automatique en silencieux |
| Après retrait et réinstallation de reprise | v5 | v5 | Même chemin actif |
| Annuler au dialogue SQLite | v5 | v5 | Registre inchangé octet par octet |
| Accord à la tentative suivante | v5 | v6 | Externe active, préférences retrouvées |
| Autosave, fermeture, relance par Démarrer | v5 | v6 | Témoin externe · vérifié 074 |

Journal de transition du 22 décembre, sauvegarde vérifiée à 22:09:32.649, disparition de l’inscription et du lanceur Squirrel confirmée à 22:09:34.010, succès à 22:09:39.519. Dans `Textotheque-reprise-NTCGsY`, `reprise.json` associe les deux sources à leurs copies, avec historique identique et stockage local conservé. Dialogue natif contrôlé sur le chemin complet de Chene074.sqlite avec avertissement de sauvegarde. Deuxième protection de la cible via `Chene074_pre-migration_v5-to-v6_*`. Les trois snapshots SQLite ont été relus sur des copies séparées, comparés aux témoins et retrouvés intègres en v5 après migration. Aucune v6 confiée à 0.1.31.

## Atomicité de la bascule

Le refus conserve le choix externe et les deux v5. Après accord, le chemin du registre, le renderer et la lecture SQLite indépendante identifient la même bibliothèque. Les témoins distincts excluent un repli vers la base par défaut. La transition des programmes Windows comporte, elle, un intervalle sans application. Pour reproduire cet état sans coupure, retrait normal d’Inno avant le premier lancement après transition, contrôle de l’absence de programme enregistré et de lanceur, puis réinstallation du même Setup avec les deux v5 intactes et le résidu Squirrel marqué .dead. Reprise réussie.

## Vérifications effectuées

- SQLite en lecture seule, TEXO 1413830735, integrity_check OK. Comparaison des documents, dossiers, recherches et relations. Les réserves, Récolte favori ID 1, note Chêne, Ancien en corbeille ID 3 et recherche Pistes conservés. FTS « noisettes » retrouve le TODO renommé Carnet ID 2. Rôle todo conservé, puis création par l’API des rôles todo_now, wish, reminder et ideas (ID 5 à 8). FTS « verifie » retrouve le texte modifié ID 1 après relance.
- Ouverture par le vrai raccourci Démarrer, instrumentation locale sur port éphémère, sans lanceur de recette. F1 dans l’ordre Présentation (Écrire), Raccourcis (Ctrl+S, F1), Version (STABLE, 0.1.32, 22 décembre 2026, schéma 6), Outils (Inno Setup et Electron Forge). Diagnostic local 0.1.32, environnement TEST du banc, succès explicite. Les lignes intermédiaires unknown ne valent pas succès. Aucun texte témoin dans les traces contrôlées ni envoi à My Tickets.
- Une inscription `McSkys.Textotheque.Windows_is1` en 0.1.32. Un lien Bureau et un Démarrer vers `%LOCALAPPDATA%\Programs\Textotheque\Textotheque.exe`. Identité shell McSkys.Textotheque, DEV distincte McSkys.Textotheque.Dev. Versions Windows du Setup et de l’EXE cohérentes. Icônes de l’EXE, du Setup et du désinstalleur contrôlées. Ni purge de cache ni action sur les épingles.
- 75 fichiers du package identiques à l’installation, dont ASAR et better-sqlite3.node. Inspection des 639 entrées ASAR, noms et marqueurs ciblés sans bibliothèque, secret identifié, journal, kit source ou outil de recette. Ressource Noisette attendue. Notices LICENSE, LICENSES.chromium.html et 40 entrées de licence repérées. Conditions et crédits Inno relus dans installer/INNO-LICENSE.txt pour cet usage privé.

### Matrice de qualification

Les références à la [recette 073](073_Passage_a_Inno_Setup_et_migration_Squirrel_report.md) portent sur le même SHA-256. David a également validé l’assistant, le lancement, Noël, Noisette, F1 et la persistance.

| Parcours | Preuve 073 conservée | Rejeu 074 |
|---|---|---|
| Neuf | [Bureau coché](073/choix073.png), [fin](073/fin-neuf.png), Bureau oui et lancement non puis inverse, zéro puis une instance | Contrôle du script et de l’identité binaire |
| Mise à jour | [Squirrel](073/transition073.png) et [prédécesseur Inno](073/precedent073.png) 0.1.31 de banc, choix Bureau repris et [inversé](073/inverse073.png) dans les deux sens | Squirrel 064 réel puis Inno et réinstallation, aucun doublon |
| Lancer Textothèque | Coché à neuf et en mise à jour (aperçu local out/thumb-fin-upgrade.png), une ouverture au clic Terminer, [décoché](073/stop073.png) aucune | Ligne postinstall commune sans unchecked, skipifsilent, aucun démarrage en silencieux |
| Retrait et reprise | Disparition des liens et inscription, réinstallation et relecture | Reprise après intervalle sans programme, édition et relance vérifiées |
| Présentation | [Accueil](073/accueil073.png), [confirmation](073/pret-neuf.png), trois thèmes, boutons [DEV](073/bar-ensemble-Dev.png) et [STABLE](073/bar-ensemble-Textotheque.png) simultanés | Assistant français depuis la remise, ressources Windows, sombre et F1 |
| Échec et annulation | Code 7 sur registre illisible avant retrait | Application ouverte après autosave, code 7 et demande de fermeture sans arrêt forcé. Annulation volontaire depuis la remise confirmée à 22:13:21 dans le journal, sans installation. Inscription, liens et données contrôlés à nouveau. Refus SQLite testé séparément. |

## Commandes lancées

Principales commandes et options du banc, chemins de test abrégés. Les scripts ponctuels dans out utilisaient SQLite Python, Playwright et UI Automation, exclusivement sur les fixtures.

```powershell
git status --short --branch
git diff --stat
git pull --ff-only origin main
git diff --name-only 54c145556d543747d86f8e5fca76fe0330ebf709 HEAD
Get-FileHash -Algorithm SHA256 .\Textotheque-Inno-0.1.32-x64.exe
Get-AuthenticodeSignature $setup
Get-ItemProperty "$key\*"
Start-Process $origin064 -ArgumentList '-s' -WindowStyle Hidden -Wait
# Inno en qualification silencieuse avec /VERYSILENT /SUPPRESSMSGBOXES /NORESTART /LOG=...
python scripts/check-windows-icon.py
powershell.exe -NoProfile -File out/ui074.ps1 wizard
node out/test074.cjs reopen
python -X utf8 out/check074.py after
fc.exe /b $setup "$final\Textotheque-Inno-0.1.32-x64.exe"
git diff --check
git diff --cached --check
git ls-remote origin refs/heads/main
```

## Ressources temporaires

Résidus .dead, Update.exe et deux EXE Squirrel 074 retirés après identification par empreinte et contrôle des chemins. Dossiers vides retirés. Nouvelle ouverture par Démarrer après rangement, valeur éditée relue, fermeture normale et dernière vérification SQLite réussie. Racine temporaire 074 supprimée et disparition vérifiée, scripts éphémères retirés. Inno 0.1.32 conservé, application fermée. Empreintes du profil fictif 073 inchangées, deux bases et registre du témoin 064 conformes aux références. DEV, anciennes livraisons et recette de David préservées.

## Points non traités et limites

Pas de test de sélection à la fermeture conformément à la décision de David. Pas d’essai à 150 %, de disque plein, de coupure brutale ni de variante Squirrel inconnue. La simulation de reprise reproduit l’état intermédiaire, sans provoquer une panne. Aucun essai sur données personnelles ou sur ZI.

## Suite recommandée

David transfère les quatre fichiers et suit README_TRANSFERT_ZI.txt hors ligne. Recalculer le SHA-256 à destination et arrêter en cas d’écart. Enregistrer les brouillons, noter les chemins, sauvegarder et vérifier **chaque** bibliothèque utile en v5. La reprise automatique couvre au plus la base par défaut et la dernière active. Conserver le Setup 064, fermer complètement Textothèque et copier le profil fermé.

Sous le même compte, laisser Inno remplacer la 0.1.31 reconnue sans désinstallation préalable. Vérifier la cible avant accord, puis les données, préférences, liens, icônes, F1 et une sauvegarde après relance. La notice localise journaux et copies. Si le retrait est confirmé et Inno interrompu, relancer le même Setup vérifié. En cas de doute, arrêter sans rien supprimer. Pour revenir en v5, isoler la v6 et ses éditions, restaurer sur copies v5 vérifiées et récupérer séparément les changements récents. Ne jamais modifier le schéma à la main.
