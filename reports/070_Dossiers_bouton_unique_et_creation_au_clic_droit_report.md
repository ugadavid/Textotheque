# Rapport — 070 · Dossiers, bouton unique et création au clic droit

**GO pour recette humaine** sur CODEX_VM le 22 décembre 2026. Compilation, dix bancs ciblés et lancement DEV isolé réussis.

## Objectif

Remplacer les quatre commandes de Dossiers par un chevron et créer un dossier à l’endroit du clic droit. Garder les gestes d’édition, les protections du brouillon et les deux ordres de tri.

## Symptôme initial et diagnostic

À 980 × 640, les quatre commandes du bandeau empiétaient sur la zone réservée au défilement. La création d’un enfant dépendait du dossier sélectionné. Une sauvegarde remplaçait la liste des textes et pouvait réactiver l’ouverture du chemin courant sans navigation.

## Fonctionnement ajouté

- ▸ déplie tous les niveaux. ▾ replie tout dès qu’une branche visible est ouverte. Un enfant masqué, un identifiant périmé ou Non classés ne suffit pas à faire basculer le bouton. Sans dossier, le bouton est désactivé.
- Le clic droit sur un dossier, y compris son chevron, propose un enfant de ce dossier. Sur un texte classé, il propose un enfant du dossier contenant le texte. « Nouveau dossier racine » crée toujours au premier niveau. C’est la seule création proposée dans les autres zones de l’arbre. Tous les textes et Corbeille gardent leurs propres actions.
- Les commandes de création précèdent un séparateur et les actions existantes. Les entrées de l’explorateur sont alignées à gauche sur toute la largeur. Le menu est repositionné selon ses dimensions réelles.
- Maj+F10 sur Dossiers ou une ligne ouvre le menu. Les flèches parcourent les commandes, Entrée active le choix et Échap rend le focus au déclencheur. Le grand + et Ctrl+N créent toujours un texte. F1 décrit les gestes.

## Choix techniques

Le menu conserve la cible de l’événement. Les documents interceptent le geste avant leur ligne parente. Le champ de renommage garde son menu d’édition. Le calcul du chevron utilise les lignes visibles et la préférence d’expansion existante. Une demande explicite de navigation révèle le chemin, y compris pour le document déjà courant via Récents.

La création reste dans le parcours existant. Une garde couvre la confirmation et la création en cours. Le renderer compare le contexte d’édition et la génération de bibliothèque. Le processus principal vérifie la bibliothèque attendue. Une transaction SQLite immédiate vérifie le parent, insère, contrôle le nombre de lignes et relit l’identifiant et le parent avant validation.

Le renderer relit les dossiers et la bibliothèque, vérifie que le brouillon n’a pas changé entre-temps puis applique la nouvelle sélection. Les ancêtres nécessaires sont dépliés. Le contrôle final examine la ligne sélectionnée et sa visibilité. Le diagnostic distingue annulation, refus, succès et création déjà effectuée dont l’affichage échoue. Aucune répétition automatique. Les événements ne contiennent ni chemin ni identifiant métier ni texte.

## Fichiers modifiés

- [NavigationPane](../src/components/NavigationPane.tsx), [App](../src/App.tsx), [styles](../src/styles/app.css) et [F1](../src/components/HelpDialog.tsx).
- `src/services/documents.ts`, `src/types/electron.d.ts`, `electron/preload.cts`, `electron/main.ts`, `electron/database.ts`, `electron/diagnostic.ts` et [guide du diagnostic](../docs/DIAGNOSTIC_LOCAL.md).
- [Nouveau banc de création](../scripts/electron-folder-creation-check.cjs) et adaptations des bancs explorateur, garde-fous UI, thème, preload, menu Fichier et aide. Neuf captures et ce rapport.

## Vérifications effectuées

| Parcours | Résultat observé |
| --- | --- |
| Départ vide | Première racine au clic droit sur « Aucun dossier. » et, dans une autre base vide, par Maj+F10 et Entrée depuis le bandeau. |
| Cible | A sélectionné, B fermé, même nom. Clic droit sur le chevron de B puis création sous B. Icône, compteur, nom, trois niveaux, création racine depuis la profondeur et document dont le parent diffère de la sélection. Contrôle du nombre de lignes, du parent exact, de la sélection et de la visibilité. Hiérarchie SQLite relue après relance. |
| Menus | Une seule liste par cible. Ordre, largeur des entrées, alignement, bords, Non classés, espace vide, texte non classé, Échap, clic extérieur et restitution du focus contrôlés. Navigation par flèches et Entrée. |
| Arbre | États replié, mixte et déplié, descendants masqués, Non classés indépendant, activation clavier avec focus visible. Tris Manuel et Alphabétique vérifiés sans réécriture des positions. |
| Brouillon | Échap après ouverture du menu conserve texte, sélection arrière et branches. Annuler la confirmation conserve le brouillon et ne crée rien. Replier avant l’autosave garde la branche fermée après sauvegarde. Récents révèle ensuite le chemin du même texte. Aucun déplacement de document. |
| Incidents provoqués | Refus SQLite, parent réécrit par un trigger, parent retiré pendant la confirmation, bascule forcée vers une autre bibliothèque ayant les mêmes IDs. Aucune création indue. L’écart de parent provoque un rollback. |
| Affichage | Double activation avec ligne volontairement masquée. Une seule création, message « Dossier créé, mais affichage impossible » et verdict FOLDER_HIDDEN. Les autres contrôles retrouvent FOLDER_VISIBLE, FOLDER_CANCELLED, FOLDER_MISSING, WRONG_LIBRARY, MISMATCH et le refus de contrainte. Contrôle des marqueurs privés fictifs dans le diagnostic. |
| Régression | Renommage par menu et double-clic, Édition, suppression de dossier, détachement et restauration en Non classés, Corbeille, TODO protégé, grand +, Ctrl+N, aides et thèmes réussis. |

### Comparaison visuelle

Même bibliothèque fictive de treize racines, Atelier sélectionné, fenêtre Windows de 980 × 640, volet de 212 px et barre de défilement verticale.

| Thème | Avant | Après |
| --- | --- | --- |
| Clair | [Quatre commandes](070/before-clair.png) | [Chevron unique](070/after-clair.png) |
| Sombre | [Quatre commandes](070/before-sombre.png) | [Chevron unique](070/after-sombre.png) |

Le bandeau reste à y = 161 px avec une hauteur de 25 px. Première ligne à y = 194 px, hauteur 30 px. La grille utilisait 171 px pour 154 px disponibles. Elle tient maintenant dans les 154 px, compteurs visibles, sans défilement horizontal mesuré.

[Arbre replié](070/replie.png) · [Première racine](070/racine.png) · [Dossier fermé](070/dossier.png) · [Document classé](070/document.png) · [Menu au bas du volet sombre](070/bas-sombre.png)

### Mise au point

La première vérification de visibilité arrivait avant le rendu de la liste relue. La liste et la sélection sont désormais appliquées ensemble avant contrôle. Le banc général utilisait également une ancienne attente « Sauvegarde » pour l’état final « Sauvegardé » et tentait d’agir sur un document après sélection exclusive d’un dossier. Ces attentes ont été mises en cohérence avec l’interface. Les sélecteurs des anciens boutons ont été retirés des parcours concernés.

## Commandes lancées

Contrôles Git initiaux et `git pull --ff-only origin main`. Captures de référence avec le build de 069a avant intervention via `node scripts/electron-folder-creation-check.cjs --before --captures`. Pour reproduire la comparaison, utiliser le build précédent pour cette seule étape. Contrôles sur profils de test, codes de sortie finaux 0.

```powershell
npm.cmd run build
node scripts/electron-folder-creation-check.cjs --captures
npm.cmd run test:ui-safeguards
npm.cmd run test:db
npm.cmd run test:preload
node scripts/electron-explorer-order-check.cjs
node scripts/electron-theme-check.cjs
node scripts/electron-file-menu-check.cjs
node scripts/electron-help-check.cjs
node scripts/electron-diagnostic-check.cjs
npm.cmd run test:autosave
```

Les erreurs d’écriture, de bibliothèque et de diagnostic provoquées sont attendues. Le banc Aide charge aussi le fichier local hors ligne en DEV, avec le refus de lecture des substitutions déjà documenté en 069. Les doubles de test des garde-fous ne reproduisent pas tous les handlers natifs. Le contrôle de création utilise le vrai processus principal et SQLite.

## Ressources temporaires

Profils, sessions, bases, registres et journaux fictifs isolés avant lancement. Fermeture des processus et serveurs, nettoyage des racines dédiées et retrait des copies intermédiaires après comparaison SHA-256 des neuf images. Aucun service existant arrêté.

Après nettoyage, lancement Vite et Electron avec `--textotheque-check-concurrent-runtime`. Chemins de profil, session, registre et base contrôlés. Textothèque DEV · 0.1.31, statut v0.1.31, schéma 6, localhost:5173. Sortie 0, profil supprimé et port libre.

## Versionnement

Main propre, avance rapide de `4cbe6ac` à `cdf338e` pour le brief. Application **0.1.31 du 10 décembre 2026**, schéma **6**, formats et dépendances inchangés.

## Points non traités

Aucune migration, aucune modification des menus natifs, des substitutions ou du déplacement des dossiers. Aucun Setup et aucun accès aux données personnelles, au profil STABLE ou à Zenith Ice.

## Risques / limites

Les gestes sont envoyés par Electron sur CODEX_VM. Maj+F10 a été exercé, la touche Menu physique et les autres échelles Windows restent à apprécier. La disparition du parent, le changement de bibliothèque sous confirmation et la ligne masquée ont été provoqués par le banc isolé. Le contrôle visuel porte sur les dimensions et thèmes indiqués.

## Suite recommandée

1. Sélectionner A et créer un enfant de B fermé par clic droit sur son chevron. Refaire le geste sur un document classé puis choisir une racine.
2. Modifier un texte, demander une création et annuler. Tout replier, attendre la sauvegarde et retrouver le texte par Récents.
3. Essayer Maj+F10 sur Dossiers, les flèches sur une ligne et Échap. Apprécier le confort du chevron et des menus dans le volet étroit.

Arrêt pour la recette humaine de David.
