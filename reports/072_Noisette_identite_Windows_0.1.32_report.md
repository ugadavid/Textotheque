# Rapport 072 — Noisette et l’identité Windows de Textothèque 0.1.32

**22 décembre 2026 · CODEX_VM x64 · PARTIEL, prêt pour la recette humaine de l’application.** Noisette apparaît dans les deux fenêtres et dans F1. L’EXE et le Setup contiennent le bon portrait à chacune des dix tailles. Le bouton Windows conserve le cuivre dans les deux essais. Aucun Setup exécuté, aucune installation, aucune remise ni intervention sur Zenith Ice.

## Objectif et versionnement

Intégrer le [choix B](../installer/Noisette/Lisez-moi.md) sans modifier l’éditeur ni les thèmes. Départ propre sur main, avance rapide de 604c091 à 7833e41a60b62d99325331cddd585f8e2f89c00e. Présence de 071 et de 8c58e6f confirmée par git merge-base --is-ancestor. Passage autorisé de 0.1.31 à **0.1.32**. Date unique dans `src/app-release.ts`, affichée **22 décembre 2026**. Schéma **6**, dépendances, sauvegardes et mécanisme de mise à jour inchangés.

## Fichiers modifiés et fonctionnement ajouté

- `package.json`, les deux versions racines de `package-lock.json` et la date dans `src/app-release.ts`. Les titres et la barre d’état utilisent toujours les versions injectées.
- `assets/branding/textotheque-icon.png` reprend Sources/Noisette.png (361 × 361). `assets/branding/textotheque.ico` reprend Windows/Textotheque.ico. Copies binaires exactes. Seul le Lisez-moi change dans le kit.
- `forge.config.cjs` pointe sur [l’ICO immuable](https://raw.githubusercontent.com/ugadavid/Textotheque/8c58e6f07fe08fe00a3b0f0754061020c3bb96e7/installer/Noisette/Windows/Textotheque.ico). Chemins de fenêtre, extraResource, packagerConfig.icon et setupIcon conservés.
- `src/components/HelpDialog.tsx` charge directement le PNG 64 px du kit à 34 × 34. Aucun changement de style ou de dimensions. Documentation de distribution et runbook actualisés.
- `scripts/check-windows-icon.py` vérifie le kit, les copies et les images PE. `scripts/electron-help-check.cjs` vérifie le portrait et une deuxième session. `electron/main.ts` et `scripts/electron-concurrent-runtime-check.cjs` permettent de montrer les fenêtres pendant 15 secondes sur demande dans le seul contrôle simultané isolé. Le lancement ordinaire reste identique.

## Choix techniques et vérifications effectuées

### Ressources et affichage réel

29/29 empreintes vérifiées depuis le kit par Get-FileHash, puis par le contrôle Python. Les dix PNG RGBA 8 bits par canal de 16, 20, 24, 32, 40, 48, 64, 96, 128 et 256 px sont identiques aux entrées ICO. Alpha mesuré de 0 à 255 pour chaque taille. [Planche à taille réelle sur deux fonds](072/tailles.png) réalisée sans redimensionnement. Silhouette et écharpe reconnaissables dès les petites tailles, détails plus lisibles à 32 px. Réponse HTTP 200 sans authentification. Même SHA-256 pour le téléchargement, le kit, l’ICO canonique, resources/textotheque.ico et setupIcon.ico extrait en mémoire.

`cc8a096406880e7cdfc638e055d9636704980dc82294f60b2910e6c3f91cf8e9`

| Surface | Constat |
| --- | --- |
| [DEV](072/dev.png) et [package](072/package.png) | Noisette à gauche de Textothèque DEV · 0.1.32 et Textothèque · 0.1.32. Barre v0.1.32 dans les deux cas. |
| [Bouton DEV](072/bar-dev.png) et [bouton package](072/bar-package.png) | Cuivre encore visible après relance. Captures successives du bouton identifié par UI Automation, `Appid: com.squirrel.Textotheque.Textotheque`. |
| [F1](072/f1.png) et [Version](072/version.png) | Portrait chargé localement, Présentation, Raccourcis, Version et Outils dans une seule aide. Focus, sélection arrière et défilement retrouvés. Autosave du TODO fictif puis relecture de « Une ligne fictive », thème sombre, date, version et schéma après redémarrage. |
| [Clair](072/edition-light.png) · [Sombre](072/edition-dark.png) · [Noël](072/edition-noel.png) | Géométrie, sélection et contenu conservés. Décor saisonnier uniquement dans Noël. Préférences testées sur profils jetables. |

Le premier essai de visibilité par Win32 seul sur une fenêtre Electron masquée laissait une surface blanche. Les captures retenues proviennent du second build avec affichage par Electron. Les deux fenêtres ont été contrôlées séparément. La persistance de l’ancien bouton est compatible avec le cache ou l’association Windows de l’application existante, comme en [053a](053a_Icone_transparente_et_diagnostic_barre_des_taches_report.md). La cause reste à confirmer. Aucun changement d’identité, purge ou redémarrage du shell.

### Fabrication de contrôle

Deux fabrications techniques locales par Forge et Squirrel. Dernière sortie vérifiée après ajout de l’affichage optionnel. Pas de staging. Les fichiers ci-dessous sont des preuves locales de fabrication, hors Git.

| Fichier sous out/ | SHA-256 |
| --- | --- |
| Textotheque-win32-x64/Textotheque.exe | `5212f9761dfbc8a9e6e32f9f458f4a423e78d22f98cb1c7186bf4739cfa4577f` |
| make/squirrel.windows/x64/Textotheque Setup.exe (117 605 376 octets) | `7af0e5ddaa1c224b431ef246a3d7ce22c99351c8eaadc3166bcb227f60b01b16` |

ProductName et FileDescription Textotheque, ProductVersion et FileVersion 0.1.32. Les deux groupes PE contrôlés correspondent chacun aux dix images. Une copie de l’ancien EXE échoue bien avec code 1 malgré dix entrées. Lecture du ZIP embarqué du Setup sans exécution. NUPKG identique à la sortie Forge, taille et empreinte RELEASES conformes, URL du nuspec vérifiée. EXE, ASAR et ICO du NUPKG identiques au package testé. Listes NUPKG et ASAR inspectées avec zipfile et @electron/asar. Seul le PNG 64 du kit est présent dans le renderer, octets vérifiés. Aucune source du kit, maquette, planche, ressource assistant, manifeste de travail ou bibliothèque.

## Commandes lancées

Contrôles réussis, sorties 0 hors contre-épreuve volontaire.

~~~powershell
git status --short
git diff --stat
git pull --ff-only origin main
python scripts/check-windows-icon.py
npm.cmd run build
node scripts/electron-app-identity-check.cjs
node scripts/electron-runtime-profile-check.cjs
node scripts/electron-help-check.cjs --captures
node scripts/electron-theme-check.cjs --captures
node scripts/electron-diagnostic-check.cjs
npm.cmd run make:win
python scripts/check-windows-icon.py "out/Textotheque-win32-x64/Textotheque.exe" "out/make/squirrel.windows/x64/Textotheque Setup.exe"
npm.cmd run test:packaged-smoke
npm.cmd run test:concurrent-runtime
node scripts/electron-help-check.cjs
npm.cmd run test:concurrent-runtime -- --show
~~~

Les captures ont utilisé des dossiers temporaires distincts des anciennes captures. Test Aide rejoué avec relance. L’essai hors ligne file:// forcé en DEV produit le refus IPC substitutions:read déjà connu. Les assertions d’aide et d’absence d’accès HTTP passent. Le vrai package démarre en file:// avec preload, schéma 6, recherche, TODO et autosave. Diagnostic TEST avec version 0.1.32, erreurs provoquées (contrainte, divergence à la relecture, mauvaise bibliothèque, journal indisponible). Annulation explicite du dialogue, échecs et sauvegarde relue contrôlés séparément. Aucun marqueur de texte privé fictif dans les journaux. Copie simulée, aucune transmission.

## Nettoyage, risques et limites

Profils, sessions Chromium, bases, registres et journaux fictifs isolés sous %TEMP%/textotheque-test-*. Redirections vérifiées avant lancement du package. Profils temporaires, scripts de capture, copies d’essai et captures intermédiaires retirés. Anciennes sorties make et package préservées sous out/avant-072. Dossiers de remise et installations intacts. Après nettoyage, point d’entrée DEV réel et package revérifiés sur deux profils distincts. Processus fermés et port 5173 libre. Pour la recette de David sur CODEX_VM, lancer **START_TEXTOTHEQUE.bat** depuis le dépôt synchronisé, puis F1 → Version. Ne pas lancer le Setup technique.

## Points non traités et suite recommandée

La recette d’installation reste entièrement à faire sur mission séparée, y compris raccourcis, Applications installées, désinstallation et icône après installation. Pour le futur assistant Inno, réserver Cachette-*.png à l’accueil et à la fin, Noisette-*.png aux en-têtes intermédiaires et contrôler les variantes haute densité. Tester installation neuve, transition réelle depuis Squirrel 0.1.31 en schéma 5 avec sauvegarde vérifiée avant migration, mise à jour Inno vers Inno, retour arrière et retrait. Préserver bibliothèque, préférences et position, sans application ni raccourci en double.

Deux choix indépendants. « Créer un raccourci sur le Bureau » coché initialement, choix précédent repris et modifiable en mise à jour. « Lancer Textothèque » coché à la fin de chaque installation interactive réussie, une seule instance si demandé, aucune si décoché ou en mode silencieux. Attendre la validation de David.
