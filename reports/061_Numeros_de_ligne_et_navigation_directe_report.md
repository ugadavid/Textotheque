# 061 — Numéros de ligne et navigation directe

**10 décembre 2026 · CODEX_VM · GO technique pour recette humaine**

## Utilisation

Dans **Affichage**, **Numéros de ligne** (`Ctrl+Shift+L`) affiche ou masque la colonne de numéros. Le choix, masqué sur un profil neuf, est enregistré dans `textotheque:line-numbers:v1` et resynchronisé avec la coche native à la relance.

**Aller à la ligne…** (`Ctrl+Shift+G`) ouvre une saisie au-dessus du texte et indique la plage disponible. Une seconde invocation sélectionne la saisie existante. Seuls les chiffres ASCII sont conservés, y compris lors d’une insertion de plusieurs caractères. Le bouton de validation reste désactivé pour une valeur vide, zéro ou une ligne inexistante. Entrée place le caret au début de la ligne et la rend visible. Échap rend à l’éditeur sa sélection orientée et son défilement précédents.

Les deux commandes s’appliquent aussi au TODO et à un texte en Corbeille. Ce dernier garde son textarea en lecture seule. La navigation directe fonctionne avec les numéros masqués. Sans document ouvert, la commande de navigation est désactivée.

## Alignement et données

Une ligne logique correspond à une portion de texte délimitée par un retour à la ligne. Le document vide compte une ligne et un retour final ouvre une dernière ligne vide. La découpe traite LF, CRLF et CR conformément à la normalisation du textarea. Le début de la ligne N se calcule en additionnant les longueurs UTF-16 des N−1 lignes précédentes et un séparateur par ligne.

Le textarea d’origine reste monté. La colonne utilise un bloc de mesure par ligne logique, avec la même police, la même hauteur de ligne et la largeur intérieure du textarea. Chromium replie le texte de mesure et positionne le numéro sur la première rangée. Un `ResizeObserver` suit les variations de largeur, y compris celles dues aux volets et à la barre de défilement. Le scroll translate la colonne entière, sans recalcul JavaScript des hauteurs par ligne. La largeur réservée suit le nombre de chiffres du dernier numéro. Masquer la colonne la retire du DOM.

Le texte de mesure est masqué, exclu de l’arbre d’accessibilité et de la sélection. Les numéros sont produits par CSS. L’export, les compteurs, l’autosave et la mémoire des positions continuent à utiliser le texte du document. La navigation et la recherche 060a partagent la mesure temporaire qui révèle une position dans le textarea.

## Vérifications

| Commande sur CODEX_VM | Résultat |
| --- | --- |
| `npm.cmd run build` | Compilation TypeScript, Vite et Electron réussie en 0.1.30. |
| `node scripts/electron-editor-lines-check.cjs` | Réussi sur profil et bibliothèque fictifs. Raccourcis natifs, coche et préférence après arrêt puis redémarrage d’Electron. Largeurs à 1, 9, 10, 99, 100 et 1 000 lignes. Repli après réduction de la fenêtre, hauteur comparée au textarea natif et alignement de la dernière ligne vide après défilement. Largeur complète retrouvée au masquage. Contrôle en clair et sombre. |
| Même recette, navigation et données | Focus, resélection du champ, filtrage d’une insertion mixte, bornes invalides, offset exact, annulation avec sélection arrière et scroll, navigation avec ou sans numéros. TODO et Corbeille vérifiés. Comparaison des lignes documentaires, des compteurs et du contenu. Export .txt fictif relu et comparé au texte source avec la numérotation activée. |
| `node scripts/electron-editor-position-check.cjs` | Réussi pour le défilement clavier, la sélection, la relance, le texte raccourci et la préférence corrompue. |
| `node scripts/electron-search-navigation-check.cjs` | Réussi pour les raccourcis de recherche, le focus, les occurrences éloignées, la sélection et la navigation dans les résultats. |

La validation automatisée couvre l’insertion de texte mixte dans le contrôle. Le geste de collage depuis le presse-papiers Windows et l’appréciation visuelle du contraste restent à la recette humaine. La suite SQLite générale n’a pas été exécutée. Schéma 5, aucun Setup fabriqué.

## Recette humaine proposée

1. Dans un texte mêlant lignes vides, courtes et longues, activer les numéros et redimensionner le volet central. Vérifier la première rangée de chaque ligne en faisant défiler.
2. Masquer les numéros, ouvrir **Aller à la ligne…**, coller une valeur mixte, essayer zéro puis une ligne éloignée. Vérifier la position du caret et reprendre la saisie.
3. Sélectionner du texte, rouvrir le champ et annuler avec Échap. Essayer aussi le TODO et la Corbeille, puis relancer DEV pour retrouver la préférence.
