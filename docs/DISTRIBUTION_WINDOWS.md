# Distribution Windows de Textothèque

Pour choisir le niveau de qualification, fabriquer une candidate ou préparer le dossier de remise à David, suivre le [runbook de release Windows](RELEASE_WINDOWS_RUNBOOK.md).

## DEV et STABLE

Textothèque possède deux runtimes indépendants, choisis avec `app.isPackaged` :

| Runtime | Lancement | Titre de fenêtre | Profil | Renderer |
|---|---|---|---|---|
| DEV | `npm.cmd run dev` ou `START_TEXTOTHEQUE.bat` | Textothèque DEV · `<version>` | `%APPDATA%\Textotheque-Dev` | Vite, port strict 5173 |
| STABLE | installation Windows | Textothèque · `<version>` | `%APPDATA%\Textotheque` | build local avec `file://` |

La STABLE conserve donc l’emplacement historique de la bibliothèque réelle. DEV crée ses propres `textotheque.sqlite`, `library-history.json`, session Chromium, caches et Local Storage. Aucune donnée STABLE n’est copiée vers DEV.

Les overrides `TEXTOTHEQUE_DB_PATH` et `TEXTOTHEQUE_LIBRARY_HISTORY_PATH` restent prioritaires. Les diagnostics automatisés redirigent aussi `userData` vers un répertoire `%TEMP%\textotheque-test-*` et ne doivent jamais ouvrir `%APPDATA%\Textotheque\textotheque.sqlite`.

## Produire la distribution

Sur Windows x64, partir d’un commit validé et d’un arbre propre. Sur une installation neuve de CODEX_VM, utiliser le verrouillage et cibler Electron dès l’installation du module natif.

```powershell
$env:npm_config_runtime = 'electron'
$env:npm_config_target = node -p "require('./package-lock.json').packages['node_modules/electron'].version"
npm.cmd ci --no-audit --no-fund
```

Après réussite, depuis la racine du dépôt, lancer la fabrication.

```powershell
npm.cmd run release:win
```

Forge assemble le package x64, puis ISCC compile [l’assistant](../installer/Textotheque.iss). Installer Inno Setup 7 (7.1.1 éprouvé), avec le français, dans `%LOCALAPPDATA%\Programs\InnoSetup7` ou définir `ISCC` avec le chemin absolu du compilateur. Python 3 vérifie les ressources Windows. L’utilisateur final n’a besoin ni de ces outils ni du réseau. Voir le [runbook](RELEASE_WINDOWS_RUNBOOK.md) pour le gel et le manifeste.

## Contrat Windows

- Installation par utilisateur sous `%LOCALAPPDATA%\Programs\Textotheque`. L’AppId Inno `McSkys.Textotheque.Windows` reste constant. L’inscription de retrait HKCU se termine par `McSkys.Textotheque.Windows_is1`. Le profil et les bases restent en dehors du programme.
- Le menu Démarrer et, selon le choix mémorisé, le Bureau visent directement `Textotheque.exe`. Le shell associe les deux liens et la fenêtre à `McSkys.Textotheque`. La DEV utilise `McSkys.Textotheque.Dev` pour séparer son bouton. L’ancienne association `com.squirrel.Textotheque.Textotheque` désignait aussi les liens cuivre. Ne jamais purger les caches ou supprimer des épingles automatiquement.
- Le [kit de Noisette](../installer/Noisette/Lisez-moi.md) alimente l’ICO externe, l’EXE, le Setup, le retrait, F1 et les illustrations de l’assistant. Le dossier du kit reste hors du package. La case de lancement est indépendante du choix Bureau. Le mode silencieux ne lance pas l’éditeur.

## Première transition et mises à jour

1. Depuis 0.1.31, enregistrer les brouillons, noter les chemins et créer des sauvegardes manuelles vérifiées de la base par défaut et de l’externe éventuelle. Revenir à la bibliothèque souhaitée. Fermer Textothèque et conserver une copie du profil fermé ainsi que l’ancien Setup.
2. Exécuter le nouvel assistant sous le même compte. Le retrait automatique est limité à la 0.1.31 Squirrel livrée en 064. Il vérifie la déclaration HKCU, les chemins, les empreintes des trois exécutables, les liens, l’absence d’éditeur et les verrous principaux. Toute variante inconnue impose un diagnostic. Ne pas contourner ces contrôles.
3. Avant le retrait, le programme extrait en zone temporaire crée sous `%APPDATA%\Textotheque-reprise-*` les snapshots SQLite v5 vérifiés de la base par défaut et de la dernière active ainsi qu’une copie des préférences utiles et du registre. Seul un dossier avec `reprise.json` indique une opération terminée. Ne jamais publier ces fichiers. Aucun SQL dans l’assistant.
4. Le désinstalleur historique retire le programme sous `%LOCALAPPDATA%\Textotheque`. Attendre la disparition de son inscription et du lanceur. Un reliquat marqué `.dead` peut attendre le nettoyage Windows. Ne jamais y installer Inno. Une mise à jour Inno réutilise le même AppId et le chemin Programs.
5. Au lancement, y compris différé, le chemin initial est examiné avant activation. Vérifier la cible du dialogue. Annuler ferme l’application sans changer le registre. Accepter produit une nouvelle sauvegarde vérifiée à côté du fichier, puis migre uniquement la cible. Une entrée absente, étrangère ou trop récente garde le repli sûr. Vérifier F1, le chemin actif, le TODO renommé, les recherches et les préférences.

## Diagnostic, secours et retrait

- En cas d’échec, fermer l’application et conserver les sauvegardes. Examiner le journal Inno dans %TEMP% et le [diagnostic local](DIAGNOSTIC_LOCAL.md). Vérifier l’espace libre, les verrous, le chemin et la version réellement inscrite. Ne pas envoyer de journal brut. Si Squirrel reste intact, corriger la cause et relancer. Si le retrait est déjà confirmé, relancer le même Setup vérifié. En présence d’un état ambigu, arrêter et inventorier.
- Pour revenir à 0.1.31, isoler d’abord une copie cohérente de la v6 avec ses éditions. Dans un environnement séparé, restaurer le profil fermé et des **copies** v5 du dossier de reprise, en rétablissant les chemins du registre vers ces copies. Contrôler identité TEXO, intégrité, version et sentinelles avant lancement du programme historique. Une copie de secours ne comprend pas les éditions ultérieures. Les récupérer séparément depuis la v6. Aucun downgrade de user_version, aucune ouverture de la v6 par 0.1.31.
- Retirer par Applications installées, éditeur fermé. Les liens gérés et le programme disparaissent. Les données, préférences et sauvegardes restent. Contrôler le chemin à la réinstallation.

## Licences

Production locale non signée. Inno Setup © Jordan Russell et Martijn Laan, [licence conservée](../installer/INNO-LICENSE.txt). Conserver le crédit, les liens et les notices du compilateur. La licence locale autorise l’usage interne sous ces conditions. [L’éditeur](https://jrsoftware.org/isinfo.php) demande aux utilisateurs commerciaux d’acquérir une licence commerciale. Avant toute diffusion publique, vérifier les conditions commerciales et les éventuelles clés nécessaires, les droits du kit, les licences des dépendances natives et npm, les obligations de redistribution et de mise à disposition de sources, les notices Electron/Chromium et la signature Windows. Aucune diffusion publique ni mise à jour en ligne configurée.
