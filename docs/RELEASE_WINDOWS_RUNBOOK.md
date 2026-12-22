# Runbook de release Windows

Sur CODEX_VM, appliquer les étapes correspondant à la mission. Le point de remise est un dossier local qu’identifient ensemble la version, le commit source et le SHA-256 du Setup. David prend la suite sur Zenith Ice.

## 1. Fixer la version et le niveau de fabrication

**Codex conserve la version de `package.json`. Tout changement exige une décision explicite de David relayée par la mission.** La progression ordinaire actuelle est `0.1.x → 0.1.(x+1)`. Ainsi, `0.1.29 → 0.1.30` illustre la règle arithmétique et exige sa propre décision. Une correction, une icône, un rebuild, une candidate, un Setup ou un rapport ne déclenchent aucun incrément. David réserve `0.2.0` à un jalon produit exceptionnel. Ni le nombre de missions, ni le temps écoulé, ni l’ampleur technique ni SemVer ne déterminent ce jalon.

Une **release** est une version destinée à être distribuée. Un **rebuild** est une nouvelle fabrication, éventuellement au même numéro après un changement de source. Deux builds d’une même version peuvent avoir des SHA-256 différents.

| Niveau demandé | Résultat attendu |
| --- | --- |
| A — Build ou candidate de développement | Vérifier une évolution avec les tests ciblés correspondants. La version courante convient. Aucun dossier de remise à préparer. |
| B — Candidate de release | Tester un build précis. Une **release qualifiée** est une candidate qui a passé les contrôles prévus. Pour qualifier une mise à jour, comparer l’installation fictive avant et après sur CODEX_VM. |
| C — Artefact final de livraison | Fabriquer depuis un commit gelé et propre, contrôler le binaire explicitement choisi pour David et vérifier sa copie. Une qualification antérieure ne désigne pas automatiquement le Setup final. |

## 2. Vérifier la source et l’identité

- Synchroniser `main` avec `origin/main` selon la mission. Relever `git rev-parse HEAD`, vérifier `git status --short` et `git diff --check`. Pour la fabrication finale, attendre un arbre propre en préservant les modifications existantes.
- Lors d’un changement de version autorisé, mettre à jour ensemble `package.json`, les deux entrées du lockfile et la date de release dans `src/app-release.ts` (AAAA-MM-JJ). Un rebuild conserve cette date.
- Comparer la version autorisée à `package.json` et à la version du projet dans `package-lock.json` (racine et entrée `packages[""]`). Sur un environnement Node neuf, suivre la procédure d’installation verrouillée ciblant Electron. [Distribution Windows](DISTRIBUTION_WINDOWS.md)
- Si la chaîne a évolué, relire les derniers rapports de packaging. Vérifier les ressources d’identité modifiées avant la fabrication. Tout changement des identités suivantes relève d’une mission dédiée.

| Identité | Valeur à retrouver |
| --- | --- |
| Produit et EXE | Textotheque et Textotheque.exe |
| AppId Inno | McSkys.Textotheque.Windows |
| AppUserModelID STABLE et DEV | McSkys.Textotheque et McSkys.Textotheque.Dev |
| Installation STABLE | %LOCALAPPDATA%\Programs\Textotheque |
| Profils distincts | %APPDATA%\Textotheque et %APPDATA%\Textotheque-Dev |
| ICO canonique | assets/branding/textotheque.ico |

## 3. Fabriquer sur CODEX_VM

Utiliser Python 3, Node, les dépendances verrouillées et ISCC 7 avec le français. [Préparation et secours](DISTRIBUTION_WINDOWS.md).

- `npm.cmd run build` compile TypeScript et Vite. `npm.cmd run package:win` compile et assemble le runtime Forge x64 avec ASAR, preload, module natif et ICO.
- `npm.cmd run make:win` assemble puis compile l’assistant dans un dossier neuf `out/inno-<id>/`. Il contrôle les icônes de l’EXE et du Setup. Aucun lancement.
- `npm.cmd run release:win` suit la même chaîne et passe le chemin exact au staging. Celui-ci exige une source propre et crée `dist-release/Inno-<version>-<12 caractères SHA>/` avec le Setup, manifest.json et SHA256SUMS.txt. Un dossier déjà présent bloque la copie. Préserver la sortie précédente séparément avant une nouvelle fabrication. Ne jamais rechercher un Setup par simple nom ou date.

## 4. Qualifier le fichier exact

1. Vérifier commit, dirty false, moteur, architecture, version, date, taille et `Get-FileHash -Algorithm SHA256`. Inspecter l’ASAR, ses dépendances et les ressources externes pour exclure profils, bases, captures et sources du kit.
2. Exécuter les contrôles ciblés `test:app-identity`, `test:runtime-profile`, `test:startup-migration`, `test:packaged-smoke` et `test:concurrent-runtime -- --show` via npm.cmd run. Comparer les deux boutons et les profils. Contrôler titres, F1, date, version en barre d’état et schéma.
3. Uniquement sur installation fictive identifiée, inventorier le programme, les inscriptions, les liens, les processus, le profil et les chemins actifs. En cas de doute, arrêter. Tester le vrai Setup à neuf, en transition 064, en mise à jour Inno depuis un binaire distinct, puis en retrait et réinstallation. Vérifier les deux choix indépendants, annulation et mode silencieux. Pour la migration, suivre la [procédure](DISTRIBUTION_WINDOWS.md) et restaurer sur copies avant lancement. Comparer chaque base, les données, positions et préférences après relance.
4. `npm.cmd run test:installer-smoke` compare l’EXE installé, l’ASAR et l’ICO au package avant le démarrage isolé. Vérifier séparément les cibles des liens et leur identité. Comparer les icônes à l’écran et les ressources PE avec `python scripts/check-windows-icon.py` suivi des chemins du Setup, de l’EXE et de unins000.exe. Le script contrôle aussi les 29 empreintes du kit. Ne pas conclure sur l’installation à partir du seul package.
5. Répéter les contrôles affectés si le binaire change. Conserver les preuves, fermer les processus de test et supprimer uniquement les ressources temporaires créées pour le test.

## 5. Remise uniquement au niveau C

Copier le Setup Inno qualifié, son manifeste, ses empreintes et une notice de transfert dans un nouveau dossier identifié par la version. Recalculer le SHA-256 après copie. Garder les binaires hors Git. Une candidate B reste sur la VM.

## 6. Installation de production réservée à David

Après validation explicite, David assure le transfert manuel et vérifie le SHA-256. Sauvegarder, fermer, installer et contrôler en suivant la [procédure de mise à jour et de récupération](DISTRIBUTION_WINDOWS.md). Conserver le programme précédent et les sauvegardes jusqu’à la validation humaine.
