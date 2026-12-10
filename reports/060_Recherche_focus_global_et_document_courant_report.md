# Rapport 060 — Recherche globale et recherche dans le document courant

**Verdict technique GO** sur CODEX_VM, en 0.1.30, schéma 5.

## Symptôme et correction de Ctrl+F

Depuis l’éditeur, la première frappe déclenche l’affichage du catalogue. React démonte alors le champ qui avait le focus. Les deux vues partagent désormais une référence au champ global. Lorsque la saisie provoque la bascule, App restitue le focus au nouveau champ dès son montage et place le caret à la fin, sans sélectionner la requête. Ctrl+F dans les résultats redonne le focus au champ existant.

## Recherche dans le document

Le menu natif **Recherche → Rechercher dans le document…** possède l’accélérateur Ctrl+Shift+F. Son activation suit la présence de l’éditeur, y compris en Corbeille. Le catalogue et l’absence de document désactivent la commande.

La barre locale se trouve entre la barre principale et le texte. Elle compte les occurrences littérales non chevauchantes dans le contenu en mémoire, en ignorant la casse et en conservant les indices du textarea. Une sélection initiale d’une seule ligne de 120 unités UTF-16 au maximum préremplit le champ. La recherche part du caret ou du début de la sélection, puis boucle. Une nouvelle invocation sur la barre ouverte redonne le focus au champ.

Pendant la saisie, le champ garde le focus. Entrée, Maj+Entrée et les flèches sélectionnent l’occurrence suivante ou précédente et placent le focus dans le texte pour montrer la sélection native. Entrée et Maj+Entrée continuent alors de naviguer. Un texte de mesure invisible et temporaire permet de calculer le défilement en tenant compte des lignes repliées. Le compteur affiche 0 / 0 si le terme est absent.

Échap et × ferment la barre et restituent le focus au textarea en conservant sa sélection. Le changement de document démonte la barre. La requête reste en mémoire pendant son ouverture. La recherche locale utilise le textarea et son contenu actuels, sans appel SQLite ni nouvelle dépendance. En Corbeille, le textarea est en lecture seule et accepte la sélection native.

## Fichiers modifiés

- `src/App.tsx`, `src/components/EditorPane.tsx`, `src/components/DocumentCatalog.tsx` pour la transition de focus et la liaison avec l’éditeur.
- `src/components/DocumentFind.tsx` et `src/styles/app.css` pour la recherche locale et sa présentation.
- `electron/search-menu.ts`, `electron/main.ts` et `src/types/saved-search.ts` pour la commande et sa disponibilité.
- Tests Electron de navigation de recherche, de thèmes et assertions de lecture seule des garde-fous UI.

## Vérifications sur données fictives

| Commande | Résultat |
| --- | --- |
| `npm.cmd run build` | Compilation réussie. |
| `node scripts/electron-search-navigation-check.cjs --captures` | Réussi. Raccourcis natifs, saisie continue de « Alpha » pendant la bascule, caret final, reprise du focus, menu local, sélection initiale, casse, caractères littéraux, navigation circulaire, défilement sur 160 lignes, absence de résultat, deux fermetures, changement de document et lecture seule. Contenu et lignes documentaires comparés avant/après la recherche. Captures inspectées en clair et sombre. |
| `node scripts/electron-editor-position-check.cjs` | Réussi. Positions et sélection, relance, texte raccourci et préférence corrompue. |
| `node scripts/electron-theme-check.cjs` | Réussi sur les trois scénarios, dont Corbeille et restauration. |

Le premier essai sur une occurrence éloignée a révélé que Chromium sélectionnait le texte sans déplacer le défilement. La mesure des lignes affichées a corrigé ce point avant la recette finale. Suites DB et UI générales hors périmètre. Aucun Setup.

## Recette proposée à David

1. Depuis un texte, taper rapidement plusieurs lettres après Ctrl+F. Vérifier la requête complète, puis revenir avec Échap.
2. Sélectionner un mot répété et ouvrir Ctrl+Shift+F. Parcourir les occurrences avec Entrée, Maj+Entrée et les flèches, y compris une occurrence hors écran.
3. Rappeler Ctrl+Shift+F, saisir un terme absent, puis fermer avec Échap ou ×. Vérifier la reprise de saisie dans le texte.
4. Essayer la même recherche sur un texte en Corbeille, puis vérifier le confort de la barre dans les deux thèmes.
