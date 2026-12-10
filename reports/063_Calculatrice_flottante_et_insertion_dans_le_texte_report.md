# 063 — Calculatrice flottante et insertion dans le texte

**10 décembre 2026 · CODEX_VM · GO technique pour recette humaine**

## Utilisation

**Outils → Calculatrice…** et **Ctrl+Shift+C** ouvrent le panneau. Une nouvelle invocation remet le focus dans la même calculatrice et permet de poursuivre la saisie. Elle fonctionne dès le démarrage, dans le catalogue et en Corbeille. Échap ferme le panneau quand il a le focus. Le bouton × permet aussi de le masquer.

Avec le focus dans la calculatrice, le clavier accepte chiffres, virgule, point, parenthèses, pourcentage et opérateurs, dont `*` et `/`. Entrée valide le calcul, Retour arrière supprime le dernier caractère. Le raccourci d’ouverture figure dans **F1 → Raccourcis**.

## Calcul et mémoire de session

`calculator-engine.ts` évalue les expressions par descente récursive. Les priorités sont celles de l’arithmétique, avec parenthèses, signe unaire et pourcentage postfixé. `50%` vaut 0,5 et `200 × 10%` vaut 20. Le bouton √ ouvre `√(` ; fermer la parenthèse délimite son argument. Par exemple, `√(9 + 7)` vaut 4. Aucune exécution dynamique de code ni dépendance mathématique.

Les calculs utilisent les nombres JavaScript. Le résultat est formaté avec une virgule et arrondi à 15 chiffres significatifs pour l’affichage et l’enchaînement. Les expressions incomplètes, parenthèses manquantes, divisions par zéro, racines négatives et dépassements produisent un message court. ⌫ corrige le dernier caractère, CE efface l’entrée courante et C remet à zéro le calcul et l’historique.

`calculator-state.ts` gère l’expression, le résultat et les 50 derniers calculs validés par =, du plus ancien au plus récent. Après validation, un opérateur repart du résultat et un chiffre commence une nouvelle expression. Fermer puis rouvrir le panneau conserve ces données en mémoire. Seules les coordonnées du panneau sont écrites dans `textotheque:calculator:v1`. Le déplacement utilise la capture du pointeur par l’en-tête et le bornage partagé avec la palette de caractères.

## Insertion

**Insérer le résultat** utilise le dernier résultat validé de l’expression courante. **Insérer le déroulé** reprend l’historique, une opération par ligne. Les deux commandes appellent l’`insertTextRef` de la palette. Le textarea fournit la sélection au moment de l’insertion, reprend le focus et place le caret à la fin du texte inséré. L’édition passe par le dirty et l’autosave habituels. Les boutons sont désactivés hors éditeur et en lecture seule.

## Recette automatisée

| Commande | Résultat |
| --- | --- |
| `npm.cmd run build` | Compilation TypeScript, Vite et Electron réussie, version 0.1.30. |
| `node --import tsx scripts/calculator-engine-check.ts` | Opérations, priorités, expressions combinées, décimales, valeurs négatives, pourcentages, racines, erreurs, enchaînement, correction, limite de 50 lignes et remise à zéro vérifiés. |
| `node scripts/electron-calculator-check.cjs --captures` | Réussi sur profil et bibliothèque fictifs. Menu et clavier, singleton, glisser réel, coordonnées persistées, réouverture et remise à zéro après rechargement du renderer. Utilisation sans document et en Corbeille, insertion au nouveau caret, remplacement de sélection, déroulé multiligne, vérification du dirty et relecture après autosave. |
| `node scripts/electron-character-palette-check.cjs` | Trois phases réussies. L’ancien test attendait un textarea désactivé en Corbeille. L’attente vérifie désormais `readOnly`, conformément à la recherche et à la navigation dans les documents supprimés. |
| `node scripts/electron-help-check.cjs` | Réussi. La liste de raccourcis affichée inclut le nouvel accélérateur du menu natif. |

Les captures montrent les mêmes trois calculs et le résultat 179 dans les deux thèmes. [Clair](063/captures/light.png) · [Sombre](063/captures/dark.png)

Suite SQLite générale non exécutée. Schéma 5 conservé, aucun Setup fabriqué.

## Recette humaine sur CODEX_VM

1. Ouvrir la calculatrice au clavier, la déplacer et essayer `2 + 3 × 4`, `(2 + 3) × 4`, `200 × 10%` et `√(9)`.
2. Fermer et rouvrir le panneau, reprendre un résultat et corriger une entrée avec CE.
3. Déplacer le caret dans un texte, insérer un résultat puis remplacer une sélection par le déroulé. En Corbeille, vérifier que le pavé reste utilisable et que les deux commandes d’insertion sont grisées.
