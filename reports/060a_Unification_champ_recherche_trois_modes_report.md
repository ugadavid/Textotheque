# 060a — Unification du champ de recherche

**10 décembre 2026 · CODEX_VM · GO technique pour recette humaine**

## Comportement livré

Le champ de la barre du haut sert aux trois modes. Dans l’éditeur, `Ctrl+Shift+F` ou **Recherche → Rechercher dans le document…** réutilise le même élément HTML. Il affiche « Rechercher dans ce document… » et sélectionne la requête, préremplie depuis une courte sélection sur une ligne. Le compteur, les deux flèches et × occupent la place de **Recherche avancée**. Une nouvelle invocation du raccourci sélectionne le champ local.

`EditorPane` affiche le champ. Le contrôleur React `useDocumentFind` conserve sa propre requête et réutilise le moteur 060 pour chercher dans le corps affiché, sélectionner une occurrence et la rendre visible. Son état suit le document et la bibliothèque. Le catalogue garde son champ global et la transmission du focus introduite en 060.

Échap et × rendent le focus au texte avec sa dernière sélection. Le champ retrouve immédiatement la valeur globale conservée dans `App` et le bouton avancé reprend son état précédent. Cette restitution ne relance pas le catalogue. Depuis le mode local, `Ctrl+F` rend directement le focus au champ global. **Recherche avancée** utilise cette même requête et les critères existants. Un changement de document ferme la recherche locale. En Corbeille, la navigation parmi les occurrences fonctionne dans le texte en lecture seule.

## Vérifications sur données fictives

| Commande | Résultat |
| --- | --- |
| `npm.cmd run build` | Compilation TypeScript et Vite réussie, application 0.1.30. |
| `node scripts/electron-search-navigation-check.cjs --captures` | Réussi dans Electron. Saisie continue de « Alpha » pendant la bascule au catalogue, menu local désactivé dans les résultats, puis ouverture du document. Identité du champ vérifiée entre modes. Recherche locale littérale de « mot.* », navigation circulaire au clavier et par boutons, sélection de « MOT.* » à 160 lignes de distance, défilement et compteur vérifiés. Une requête absente affiche 0 / 0. Échap, × et Ctrl+F restituent « Alpha ». Contrôle du focus, des critères, du changement de document et du refus de saisie en Corbeille. Les lignes documentaires comparées avant et après le parcours local sont identiques. |
| `node scripts/electron-editor-position-check.cjs` | Réussi. Défilement Ctrl+flèches, sélection orientée, position après relance, document raccourci et préférence corrompue. |
| `git diff --check` | Réussi. |

La hauteur de la barre et la position verticale du textarea sont identiques en mode normal et local à la taille de recette. Les quatre captures montrent la même fenêtre. Un seul champ de recherche est visible, y compris avec le panneau de critères déployé. En clair et en sombre, le compteur et les trois commandes restent alignés avec le champ.

[Clair, global](060a/captures/clair-global.png) · [Clair, document](060a/captures/clair-local.png) · [Sombre, document](060a/captures/sombre-local.png) · [Clair, avancé après fermeture locale](060a/captures/clair-avance.png)

La campagne se limite à ces contrôles ciblés. Suite SQLite générale non exécutée, schéma 5 conservé, aucun Setup fabriqué.

## Recette humaine sur CODEX_VM

1. Chercher un titre avec Ctrl+F, ouvrir son résultat, sélectionner un mot dans le texte puis presser Ctrl+Shift+F.
2. Vérifier le confort de la barre et utiliser Entrée puis Maj+Entrée pour parcourir les occurrences.
3. Fermer par Échap, vérifier la sélection dans le texte, puis retrouver le titre recherché avec Ctrl+F. Ouvrir les critères avancés.
4. Essayer également ×, le thème sombre et un document en Corbeille.
