# 064 — Release Windows 0.1.31 et livraison pour Zenith Ice

**GO-LIVRAISON · CODEX_VM · 10 décembre 2026**

Le Setup final a mis à jour la STABLE fictive installée **0.1.30 → 0.1.31**. La relance par le raccourci Démarrer a retrouvé la bibliothèque et les préférences de qualification. Les quatre fichiers de remise sont prêts pour le transfert manuel par David.

## Remise vérifiée

Dossier local : `C:\Users\codex\Documents\Livraisons\Textotheque-0.1.31-ZI\`

| Fichier | Octets |
| --- | ---: |
| `Textotheque Setup.exe` | 117 261 824 |
| `manifest.json` | 626 |
| `SHA256SUMS.txt` | 261 |
| `README_TRANSFERT_ZI.txt` | 1 471 |

**SHA-256 du Setup recalculé dans le dossier de remise**
`cd8597ef1aa51eaa16015dcee86aeb29fe650a58ab7e50d4d3fc25abb6652f83`

La taille et le SHA-256 concordent avec le staging, le manifeste et SHA256SUMS. Les empreintes du manifeste et de la fiche ont également été relues depuis la remise. Le README donne les étapes de sauvegarde sur ZI, fermeture, vérification, installation par-dessus la 0.1.30 et recette manuelle.

## Source et fabrication

- Source gelée et publiée avant fabrication : [d46e349690480e9949a7c937527fec94dcf1d4d2](https://github.com/ugadavid/Textotheque/commit/d46e349690480e9949a7c937527fec94dcf1d4d2). Comparaison de HEAD avec `git ls-remote origin refs/heads/main`, worktree propre et `git diff --check` réussi.
- Version du package et des deux entrées du verrouillage : **0.1.31**. Date canonique : **2026-12-10**. Le test de l’aide lit désormais cette source de date. L’onglet Version du binaire final a affiché **Textothèque 0.1.31**, **10 décembre 2026**, **STABLE**. Schéma SQLite **5**.
- `npm.cmd run release:win` a fabriqué le package Electron Forge x64, puis les artefacts Squirrel.Windows. Staging : `C:\Users\codex\Documents\Projets\Textotheque\dist-release\Textotheque-0.1.31\`. Le manifeste donne le commit source ci-dessus et `dirty: false`. Le commit documentaire qui ajoute ce rapport est postérieur au build.
- SHA-256 et tailles recalculés pour les trois artefacts. Le NUPKG (116 312 015 octets, `6f64fc559a3344a7c4c71ea465fd658af41bab06e73f8339aeaa689b7ddb4a92`) et RELEASES (83 octets, `e66407a90dcdb3bdea438a01df1c0bcd0b7154ae69ed6673cc8ec9fa517635e2`) sont identiques aux entrées correspondantes du Setup.
- L’EXE, l’ASAR et l’ICO du NUPKG correspondent au package testé puis à l’installation. Inventaire NUPKG et ASAR (669 entrées ASAR) contrôlé pour les bases, profils, registres, rapports et captures privés. Les dix images ICO du Setup, de l’EXE packagé et de l’EXE installé correspondent à l’ICO canonique.

## Contrôles fonctionnels

| Étape | Résultat |
| --- | --- |
| Avant gel | `npm.cmd run build`, tests d’identité et de runtime, recettes Electron recherche/navigation, numéros de ligne, Aide/F1, calculatrice, palette, moteur de calcul et autosave réussis. Le port 5173 était occupé par le Vite de ce dépôt. Les fixtures ont réutilisé ce serveur dans des processus Electron distincts avec profils, bases et registres temporaires. |
| Autosave | Saisie, tabulations, sélections, instantanés, erreurs forcées, récupération et changement de contexte vérifiés. Le banc simulé signale aussi l’absence de handler de synchronisation de la coche des numéros de ligne. Ses assertions d’autosave aboutissent ; la coche et le changement de mode ont été testés dans l’application complète. |
| Après fabrication | `test:packaged-smoke`, `test:app-identity`, `test:runtime-profile` et contrôle des runtimes simultanés réussis. Titres après chargement : **Textothèque DEV · 0.1.31** et **Textothèque · 0.1.31**. Le package charge le renderer local en `file://`, utilise le preload et ouvre une base de schéma 5. |
| Package final et EXE installé | Même parcours Electron sur bibliothèques jetables indépendantes : Ctrl+F et saisie continue, Ctrl+Shift+F avec un seul champ, restitution de la requête, recherche avancée, Ctrl+Shift+L/G et offset du caret, F1 et quatre onglets Aide, raccourcis et date, TODO, palette, calculatrice déplaçable, historique, insertion du résultat et du déroulé, dirty et relecture après autosave, lecture seule et insertion désactivée en Corbeille. |
| Lanceur installé | `npm.cmd run test:installer-smoke` réussi sur profil temporaire. Relance séparée par le véritable raccourci sur la fixture 059, titre natif relevé à la fermeture normale : **Textothèque · 0.1.31**. |

## Mise à jour de la fixture historique

Avant l’installation, le marqueur 052 a été retrouvé ; les deux SQLite et le registre correspondaient **octet pour octet** au relevé de relance 059. L’inventaire Windows montrait une seule installation 0.1.30, un seul raccourci et aucun processus Textothèque actif. Le Setup qualifié a été exécuté sur CODEX_VM et a renvoyé le code 0.

| Contrôle | Avant | Après |
| --- | --- | --- |
| Installation Squirrel | `Textotheque`, 0.1.30 | `Textotheque`, 0.1.31, même racine `%LOCALAPPDATA%\Textotheque` |
| Menu Démarrer | Un raccourci `David\Textotheque.lnk` | Même raccourci et cible `Textotheque.exe`. Une seule inscription Windows, même AppUserModelID `com.squirrel.Textotheque.Textotheque`. |
| Profil STABLE | `%APPDATA%\Textotheque` | Même chemin et même date de création. Juste après le Setup : les deux SQLite, le registre, `Preferences` et les fichiers de Local Storage sont identiques aux copies avant installation. |
| Bibliothèques | Deux bibliothèques fictives connues ; `textotheque.sqlite` active | Même registre et même bibliothèque active après relance. Les deux bibliothèques passent le contrôle d’intégrité SQLite, avec identité TEXO et schéma 5. |
| Données et préférences | 4 documents dont TODO et Corbeille, 3 dossiers, 1 recherche enregistrée | Lignes métier et relations comparées après relance, hors horodatages d’ouverture. Thème sombre, ordre alphabétique, disposition des volets, dossiers dépliés et sélection/défilement du document sentinelle retrouvés. |

Les relevés restent locaux dans `out\qualification-064\avant`, `apres` et `relance`. Les essais d’écriture du parcours installé ont utilisé une bibliothèque jetable distincte des sentinelles historiques.

La suite DB générale n’a pas été rejouée. La qualification s’arrête sur CODEX_VM. Les binaires restent locaux ; David assure le transfert manuel, la sauvegarde de sa bibliothèque réelle et la recette sur Zenith Ice.
