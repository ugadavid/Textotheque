# Rapport 073 — Passage à Inno Setup et migration Squirrel

**CODEX_VM · 22 décembre 2026 · x64 · 0.1.32 · schéma 6 · niveau B**

| Verdict | Résultat |
| --- | --- |
| Installation | GO sur la configuration testée. Installation neuve, deux transitions 064, véritable remplacement Inno → Inno, retrait et réinstallation. |
| Continuité des données | GO sur les fixtures. Cible, contenu, intégrité, FTS, sauvegardes et récupération vérifiés indépendamment. |
| Identité graphique | GO à 100 %. Noisette sur les fenêtres et les boutons DEV/STABLE distincts. Rendu 150 % à confirmer. |
| Recette humaine | **GO sur CODEX_VM**. Pas de validation de livraison, aucun transfert ni accès à Zenith Ice. |

## Objectif et versionnement

Remplacer la distribution Squirrel par un assistant français autonome, sans perdre la bibliothèque active lors du passage v5 → v6. Départ propre sur main, origine https://github.com/ugadavid/Textotheque.git, avance rapide de 14083a14bb00fc665d90a09f98ea44fb0f03e3d7 (072) à 44324a43c7a3a806e2e0cbcf04fe5fa82ef09066. Aucun changement de version, date, identité TEXO ou schéma.

- [Source gelée](https://github.com/ugadavid/Textotheque/commit/54c145556d543747d86f8e5fca76fe0330ebf709), arbre propre. Node 24.22.2, npm 11.19.1, Electron 33.4.11, Forge 7.11.2, Vite 6.4.3, Python 3.13, ISCC 7.1.1.
- Dossier de recette distinct des livraisons **C:\Users\codex\Documents\Recettes\Textotheque-073-Inno-0.1.32\**. Utiliser **RECETTE_073.cmd** pour revoir l’assistant. Pour ouvrir l’application seule avec le même profil fictif, lancer `.\RECETTE_073.cmd appli`. Les liens Windows ordinaires ciblent le profil STABLE.
- `Textotheque-Inno-0.1.32-x64.exe` · **116 168 043 octets** · SHA-256 recalculé après copie et nettoyage **`28786db4f5d684e799af0ff8b3eb40f0769c5da29c539c562401313860a5a9b1`**.
- `manifest.json`, `SHA256SUMS.txt`, `NOTICE_RECETTE.txt` et lanceur local. Source de la copie testée sous `dist-release/Inno-0.1.32-54c145556d54/`. Aucun binaire dans Git.

## Fichiers modifiés et choix techniques

- [Script Inno](../installer/Textotheque.iss), package et verrouillage, Forge, vite.config.ts, scripts de fabrication, staging et smoke installé. Retrait du maker, du hook de démarrage Squirrel, de ses types et des références obsolètes dans F1. Verrouillage recalculé hors ligne sans changement de version des paquets conservés.
- `electron/main.ts`, `library-manager.ts`, `database.ts`, `transition.ts`. Un processus temporaire d’Electron protège les données avant le retrait. Le gestionnaire de bibliothèque demande l’accord et utilise le moteur SQLite existant au démarrage. Nouveau banc de migration et contrôle F1 adapté.
- README, AGENTS, contrat de bibliothèque, kit, [distribution](../docs/DISTRIBUTION_WINDOWS.md), [runbook](../docs/RELEASE_WINDOWS_RUNBOOK.md) et [notice Inno](../installer/INNO-LICENSE.txt). Licence locale examinée pour la recette interne, conservation des crédits. [Conditions de l’éditeur](https://jrsoftware.org/isinfo.php), droits des images, obligations des composants, notices, signature et conditions commerciales à revoir avant toute diffusion publique.
- Les sources et le manifeste du kit restent hors du programme. 29 empreintes conformes. 639 entrées ASAR, uniquement le portrait 64 px de F1 parmi les fichiers du kit, aucune base, registre, trace de test ou ancien hook. Les dix images ICO concordent pour Setup, EXE, retrait et ressource externe contrôlée par comparaison au package.

## Inspection avant mutation

Sur le compte codex de CODEX-VM, aucun processus Textothèque actif. Marqueur 052 retrouvé. Les deux SQLite et library-history.json correspondaient octet pour octet au relevé de relance 064. Deux chemins fictifs uniquement, textotheque.sqlite active et Qualification-052-B.sqlite. Entrée HKCU Textotheque 0.1.31, retrait déclaré via Update.exe, programme sous %LOCALAPPDATA%\Textotheque, propriétaire du compte vérifié. Démarrer sous David et Bureau pointaient sur le lanceur historique. Aucun lien épinglé Textothèque identifié dans le dossier inspecté. Lanceur DEV distinct conservé.

Copie du véritable Setup 064 de 117 261 824 octets, SHA-256 `cd8597ef1aa51eaa16015dcee86aeb29fe650a58ab7e50d4d3fc25abb6652f83`. NUPKG conforme à 064. EXE et ASAR de la copie de référence comparés aux octets du Setup. Le Setup Squirrel 072 est resté hors du circuit.

## Symptôme initial et diagnostic

Le code de 072 pouvait ignorer une externe v5, puis enregistrer le chemin par défaut et migrer cette base directement. Le nouveau chemin traite la cible migrable avant la première activation. Un refus ferme le programme sans enregistrer le repli. Aucun traitement en masse des bibliothèques connues. Une base absente, étrangère ou trop récente conserve le comportement de repli.

Le premier essai technique Inno a rendu 0 malgré une exception AfterInstall. Le lanceur Squirrel et son inscription avaient disparu, avec un Update.exe résiduel marqué .dead. Le correctif avant qualification finale introduit un contrôle bloquant dans PrepareToInstall, vérification des empreintes, de l’espace, de l’éditeur et des principaux verrous, sauvegarde relue, attente du retrait déclaré, contrôle de l’inscription et du lanceur. Aucun programme installé dans la racine du retrait différé. Les journaux du fichier définitif confirment la sauvegarde puis le retrait sans cette exception. Les essais suivants ont aussi supprimé les consignes doublées par la traduction française et rapproché la case du bouton Terminer.

## Fonctionnement ajouté et vérifications effectuées

| Essai sur le Setup définitif | Résultat relu |
| --- | --- |
| À neuf | Profil sans données, Bureau coché par défaut. Bureau oui / lancement non puis autre installation neuve Bureau non / lancement oui. Aucun processus dans le premier cas, une instance dans le second. Démarrer présent. |
| Squirrel → Inno | Deux réinstallations depuis le Setup 064 vérifié. Transition silencieuse avec externe active, puis interactive avec base par défaut. Le choix Bureau existant est repris puis modifiable. Au terme du second parcours, un seul processus principal, sous le compte de la VM. |
| Inno → Inno | Prédécesseur technique construit uniquement pour le banc avec le package livré 064 et le même AppId Inno. Inscription et EXE 0.1.31 observés avant mise à jour. 0.1.32 après, EXE, ASAR et ICO identiques à Forge. Choix Bureau décoché correctement repris puis coché, lancement décoché. Sens inverse également joué en réinstallation. |
| Échecs et choix | Registre de test illisible → code 7 avant retrait, ancienne installation présente. Nouvelle tentative réussie. Annulation de l’assistant confirmée dans le journal. Application ouverte → code 7, aucun arrêt forcé. Refus du dialogue SQLite → deux v5 et externe active conservées. |
| Installé | Titres et barre v0.1.32, F1 Présentation, Raccourcis, Version du 22 décembre 2026, schéma 6 et Outils Inno. Trois thèmes relus dans le renderer installé via préférences fictives. Recherche « noisettes » → un résultat. TODO renommé ID 4 préservé et cinq rôles vérifiés via preload. Diagnostic 0.1.32, édition, autosave, fermeture et relecture du suffixe « Edition073 ». |
| Retrait et réinstallation | Après retrait, disparition du programme, des liens gérés et de l’inscription. Réinstallation silencieuse sans lancement, Démarrer et Bureau uniques, texte édité et préférence sombre relus. |

### Migration SQLite, compatibilité legacy, sauvegardes et atomicité

Deux paires distinctes issues de copies de la fixture 064, contenus différenciés et mêmes ID. Session de l’ancien binaire sur les chemins temporaires. Position témoin préparée dans le stockage de ce renderer par automatisation. Contrôles SQLite indépendants avant installation, avant premier lancement et après accord, avec comparaison des lignes documents, dossiers, recherches et relations, notamment favori, corbeille et TODO. Identité TEXO, integrity_check et recherche FTS relus.

| Chemin actif avant et après | Défaut avant / après Setup / après démarrage | Externe avant / après Setup / après démarrage |
| --- | --- | --- |
| vexternal-externe.sqlite | 5 / 5 / 5 | 5 / 5 / 6 |
| textotheque.sqlite | 5 / 5 / 6 | 5 / 5 / 5 |

Sur les deux parcours, sélection arrière de 80 à 125 et scrollTop 301 retrouvés au retour au document 1. Le registre pointe bien vers la cible demandée. Snapshot de reprise dans un répertoire frère du profil, registre et préférences copiés. Seules la base par défaut et l’active sont protégées à cette étape. Deuxième sauvegarde vérifiée avant migration de la cible. Écritures WAL non consolidées éprouvées dans le banc Electron. Les erreurs simulées de 067 contrôlent aussi le rollback transactionnel.

Retour arrière testé après conservation séparée du profil et de la v6 éditée, suffixe relu dans son snapshot. Restauration des copies v5 du dossier de reprise, adaptation des chemins du registre de test, réouverture de la bonne externe en schéma 5 avec le programme 0.1.31 vérifié. Aucun downgrade. Les éditions v6 restent à récupérer séparément. Le test ouvre le runtime historique en mode de contrôle isolé, sans réinstaller l’ancien programme sur la v6.

### Identité graphique et preuves

L’AppId de retrait est `McSkys.Textotheque.Windows`. Les anciens liens et les deux fenêtres de 072 partageaient l’identité shell com.squirrel.Textotheque.Textotheque associée au lanceur cuivre. Une identité dédiée à chaque runtime élimine ce regroupement et distingue le nouvel EXE des liens de l’ancien moteur. Les deux raccourcis installés visent maintenant %LOCALAPPDATA%\Programs\Textotheque\Textotheque.exe, icône de la cible, AppUserModelID McSkys.Textotheque. DisplayIcon vise le même EXE. DEV utilise McSkys.Textotheque.Dev. Les deux boutons sont visibles simultanément avec Noisette. Pas de purge, de désépinglage ni de redémarrage du shell. L’action propre du cache n’est pas isolée de celle des liens historiques.

- [Accueil](073/accueil073.png) · [Bureau](073/choix073.png) · [Confirmation](073/pret-neuf.png) · [Fin](073/fin-neuf.png) · [Sans lancement](073/stop073.png)
- [Transition](073/transition073.png) · [Choix repris](073/bureau073.png) · [Bureau décoché](073/sansbureau073.png) · [Prédécesseur Inno](073/precedent073.png) · [Choix inversé](073/inverse073.png)
- [Profil neuf](073/neuve073.png) · [Accord de migration](073/migration073.png) · [Fenêtre installée](073/installe073.png) · [F1](073/help073.png)
- Boutons Windows réels recadrés par identifiant UI Automation. [Neuf](073/bar-neuf-Textotheque.png) · [Bureau après migration](073/bar-ext-Textotheque.png) · [Terminer](073/bar-fin-Textotheque.png) · [DEV](073/bar-ensemble-Dev.png) et [STABLE](073/bar-ensemble-Textotheque.png) simultanées.

## Commandes lancées

~~~powershell
git status --short --branch
git diff --stat
git pull --ff-only origin main
npm.cmd install --package-lock-only --offline --ignore-scripts --no-audit --no-fund
npm.cmd run build
node_modules/.bin/electron.cmd scripts/electron-startup-migration-check.cjs
node_modules/.bin/electron.cmd scripts/electron-library-history-check.cjs
node_modules/.bin/electron.cmd scripts/electron-special-todo-check.cjs
node scripts/electron-help-check.cjs
node scripts/electron-theme-check.cjs
node scripts/electron-diagnostic-check.cjs
npm.cmd run make:win
npm.cmd run release:win
node scripts/make-inno.cjs --stage
node scripts/electron-app-identity-check.cjs
node scripts/electron-runtime-profile-check.cjs
npm.cmd run test:packaged-smoke
npm.cmd run test:installer-smoke
~~~

Les captures 073 sont des fenêtres réelles. Après la première chaîne complète, les corrections exclusivement ISS ont été recompilées avec le même package Forge. Contrôles complémentaires ISCC /O-, Get-FileHash, comparaison PE avec scripts/check-windows-icon.py, inventaire ASAR et ZIP, SQLite en lecture seule, Win32, UI Automation et Playwright sur les seuls renderers de test. Adaptation temporaire du contrôle simultané pour viser l’EXE installé. Aucune dépendance de production ajoutée.

Les bancs ciblés passent. Le contrôle d’identité a été rejoué sans la variable de registre d’un essai précédent. Le premier script de contrôle a signalé à tort une cible courante sans son ID. Le garde-fou a refusé la demande. Après correction du script avec les ID relus, les cinq rôles sont accessibles. Le banc F1 force un chargement file:// en DEV, avec le refus substitutions:read déjà observé en 072. Les contraintes, écarts de relecture et erreurs de journal provoqués dans le diagnostic sont attendus. Aucun envoi à My Tickets.

## Ressources temporaires, points non traités et limites

L’installation de recette Inno reste en place, une inscription et un lien par emplacement. Racine temporaire 073, anciennes candidates de travail, copies de reprise d’essai, processus, scripts de capture et résidus identifiés de Squirrel nettoyés. Port 5173 libre. Les deux bases et le registre de référence 064 ont encore leurs empreintes initiales. Les redirections de test ont isolé userData, session, registre, journaux et SQLite. Les contrôles après rangement ont ouvert l’assistant puis le programme via le lanceur de recette. Le profil temporaire de cet ultime contrôle a été retiré.

Pas d’essai à 150 %, de coupure électrique, de saturation physique du disque, de verrou tiers indépendant ou de capture du panneau Applications installées. L’essai d’application ouverte a suivi l’autosave, sans maintien artificiel du dirty. La reprise a été éprouvée par abandon, refus, erreur contrôlée, réinstallation et restauration, sans interruption forcée de Windows. Le vrai programme a été lancé par EXE et liens, les captures de boutons couvrent les parcours indiqués. Pas de garantie pour une variante Squirrel non reconnue. Aucune diffusion publique, aucun essai sur données personnelles.

## Suite recommandée

David peut lancer **RECETTE_073.cmd** dans le dossier indiqué pour sa validation visuelle et fonctionnelle. Attendre une mission distincte avant tout passage au niveau C.
