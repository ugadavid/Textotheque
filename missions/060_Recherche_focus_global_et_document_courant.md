# Mission 060 — Recherche : focus global et document courant

**Date :** 10 décembre 2026  
**Nature :** correction ergonomique + petite fonctionnalité locale.  
**Version :** conserver **0.1.30**.  
**Schéma SQLite :** conserver **5**.  
**Distribution :** aucun Setup.

## Intention

David reprend Textothèque après plusieurs semaines d’usage quotidien et signale deux besoins concrets :

1. **Ctrl+F perd le focus après la première lettre** dans la recherche globale ;
2. ajouter une **recherche dans le document courant**, avec le raccourci **Ctrl+Shift+F**.

Cette mission doit rester légère, visuellement propre et fidèle au graphisme actuel.  
Aucune refonte de la recherche globale, aucun nouveau moteur de recherche, aucune dépendance.

---

# 1 — Bug Ctrl+F : cause observée

Le comportement actuel est reproductible :

1. Ctrl+F donne le focus au champ de recherche globale ;
2. David tape une première lettre ;
3. `handleSearchChange()` active `searchResultsVisible` ;
4. React remplace `EditorPane` par `DocumentCatalog` ;
5. le champ de recherche initial est démonté puis recréé dans la nouvelle vue ;
6. le nouveau champ ne récupère pas le focus.

Résultat : une seule lettre est saisie, puis le focus disparaît.

## Correction attendue

Après la transition éditeur → résultats :

- le nouveau champ de recherche globale récupère immédiatement le focus ;
- le caret reste à la fin de la saisie en cours ;
- David peut continuer à taper sans interruption ;
- aucune sélection automatique du texte déjà saisi après la première transition ;
- les frappes suivantes ne doivent plus provoquer de perte de focus.

Ctrl+F déclenché lorsque la recherche est déjà affichée doit simplement redonner le focus au champ global.

Conserver le comportement actuel de la recherche globale, de la recherche avancée et des résultats.

---

# 2 — Recherche locale dans le document courant

Ajouter une recherche **dans le corps du document courant uniquement**.

Raccourci :

`Ctrl+Shift+F`

Dans Electron, utiliser le pattern natif :

`CommandOrControl+Shift+F`

Ce raccourci est actuellement libre dans Textothèque.

## Périmètre

Chercher uniquement dans :

`content`

Ne pas chercher dans :

- titre ;
- notes internes ;
- métadonnées ;
- autres documents.

L’objectif est le geste classique :

> retrouver rapidement un mot ou une expression dans le texte actuellement ouvert.

---

# 3 — Accès par menu Recherche

Dans le menu natif **Recherche**, ajouter une entrée distincte :

`Rechercher dans le document…`

avec l’accélérateur :

`CommandOrControl+Shift+F`

Conserver :

- `Rechercher…` = Ctrl+F = recherche globale Textothèque ;
- `Recherche avancée…` = comportement actuel.

Ne pas renommer ou réinterpréter la recherche globale.

---

# 4 — Interface de recherche locale

Afficher une petite barre de recherche propre au document, directement dans la zone éditeur, **juste au-dessus du textarea**, sous la barre principale.

Elle doit être compacte et visuellement cohérente avec l’interface actuelle.

Contenu minimal :

- champ de saisie ;
- compteur des occurrences, par exemple `3 / 12` ;
- bouton précédent ;
- bouton suivant ;
- bouton fermer `×`.

Exemple conceptuel :

`[ rechercher dans ce document… ]   3 / 12   ↑   ↓   ×`

Ne pas copier une barre navigateur générique disgracieuse.  
Respecter les variables CSS, thèmes clair/sombre, rayons, bordures et rythme visuel existants.

Aucune simplification graphique improvisée.

---

# 5 — Ouverture et focus

Quand David déclenche Ctrl+Shift+F ou le menu :

- la barre locale s’ouvre ;
- le focus arrive immédiatement dans son champ ;
- si elle est déjà ouverte, le raccourci redonne simplement le focus au champ ;
- si une requête locale existe déjà, sélectionner son texte à la réouverture est acceptable pour permettre de la remplacer rapidement.

La recherche locale ne doit pas activer la recherche globale ni basculer vers DocumentCatalog.

---

# 6 — Recherche et sélection dans le textarea

À partir du texte courant chargé en mémoire :

- rechercher la chaîne saisie ;
- recherche insensible à la casse ;
- correspondance littérale simple ;
- pas de regex ;
- pas de FTS ;
- pas de SQLite.

Quand une occurrence est active :

- sélectionner exactement cette occurrence dans le textarea ;
- amener l’occurrence dans la zone visible ;
- rendre la sélection réellement native dans le textarea ;
- ne modifier aucun contenu ;
- ne déclencher ni dirty state ni autosave.

Le textarea peut recevoir temporairement la sélection trouvée tout en gardant la barre locale utilisable.

---

# 7 — Navigation entre occurrences

Comportement attendu :

- saisie / modification de la requête → sélectionner la première occurrence pertinente ;
- `Entrée` → occurrence suivante ;
- `Shift+Entrée` → occurrence précédente ;
- bouton suivant → occurrence suivante ;
- bouton précédent → occurrence précédente ;
- après la dernière → revenir à la première ;
- avant la première → revenir à la dernière.

Le compteur doit refléter l’occurrence courante et le total :

`1 / 7`, `2 / 7`, etc.

Si aucune occurrence :

`0 / 0`

ou libellé équivalent très compact.

---

# 8 — Point de départ de la recherche

À l’ouverture de la recherche locale :

- si le textarea possède une sélection non vide, utiliser cette sélection comme requête initiale **si elle tient sur une seule ligne et reste raisonnablement courte** ;
- sinon laisser le champ vide.

Si Codex juge cette initialisation trop intrusive ou fragile, il peut laisser le champ vide, mais doit le signaler dans le rapport.

Pour la première occurrence, préférer une logique naturelle :

- si une sélection/caret existe dans le document, chercher à partir de cette position ;
- sinon partir du début.

La navigation boucle ensuite.

---

# 9 — Fermeture par Échap

Lorsque la recherche locale est ouverte :

- Échap ferme d’abord la recherche locale ;
- le focus revient au textarea ;
- conserver la dernière occurrence sélectionnée / le caret correspondant ;
- ne pas fermer la recherche globale ;
- ne pas quitter une autre vue par effet de bord.

La priorité Échap doit donc être ajoutée proprement dans le gestionnaire actuel.

Le bouton `×` doit produire le même comportement.

---

# 10 — Changement de document

Si David change de document pendant que la recherche locale est ouverte :

- fermer la barre locale ;
- ne pas conserver artificiellement la requête sur le nouveau document ;
- ne pas perturber le mécanisme existant de position/caret par document.

Ne pas persister cette recherche dans localStorage ou SQLite.

---

# 11 — Document en Corbeille

La recherche locale reste autorisée sur un document en Corbeille :

- le contenu est en lecture seule, mais peut être recherché ;
- sélection d’occurrences autorisée ;
- aucune modification du texte.

Si l’éditeur readonly actuel empêche une partie du mécanisme, adapter uniquement ce qui est nécessaire sans rendre le document modifiable.

---

# 12 — Aucun document sélectionné

Si aucun document n’est ouvert :

- `Rechercher dans le document…` doit être désactivé dans le menu natif, ou l’action doit rester neutre ;
- aucun panneau vide ne doit apparaître.

Préférer une entrée de menu désactivée si le menu peut suivre proprement l’état courant.

---

# 13 — Interaction avec la recherche globale

Les deux recherches doivent être clairement indépendantes.

## Recherche globale

`Ctrl+F`

- recherche toute Textothèque ;
- utilise le champ existant dans la barre principale ;
- peut afficher DocumentCatalog ;
- conserve recherche avancée / recherches enregistrées.

## Recherche locale

`Ctrl+Shift+F`

- reste dans le document courant ;
- n’utilise pas SQLite ;
- n’affiche pas DocumentCatalog ;
- ne modifie aucun critère de recherche globale.

Passer de l’une à l’autre ne doit pas mélanger leurs requêtes.

---

# 14 — Architecture souhaitée

Réutiliser le textarea réel de `ContentEditor` et ses refs.

Éviter :

- `document.querySelector` dispersés ;
- duplication d’un second éditeur ;
- surcouche HTML de faux highlights au-dessus du textarea ;
- dépendance externe de recherche ;
- réécriture du moteur de position/caret 046–047.

Une petite API impérative dédiée au textarea est acceptable si elle clarifie :

- obtenir sélection/caret ;
- sélectionner une plage ;
- focus + scroll vers occurrence.

Rester minimal.

---

# 15 — Graphisme

Le graphisme vaut autant que la fonctionnalité.

La barre locale doit :

- être clairement identifiable sans surcharger l’éditeur ;
- respecter clair/sombre ;
- conserver l’esthétique actuelle de Textothèque ;
- rester compacte ;
- ne pas réduire fortement la zone de texte ;
- éviter les majuscules décoratives ;
- utiliser les contrôles et variables CSS existants quand ils conviennent.

Pas de redesign de la barre principale.

---

# 16 — Tests ciblés

Adapter ou créer un contrôle Electron ciblé de recherche.

## Ctrl+F global

Vérifier :

1. Ctrl+F depuis l’éditeur → focus dans la recherche globale ;
2. taper une première lettre → passage aux résultats ;
3. le champ recréé garde le focus ;
4. taper plusieurs lettres d’affilée → requête complète reçue sans interruption ;
5. caret reste à la fin ;
6. Ctrl+F depuis la vue résultats → focus redonné au champ sans reset.

## Recherche locale

Vérifier :

7. Ctrl+Shift+F ouvre la barre locale ;
8. menu Recherche ouvre la même barre ;
9. focus immédiat dans le champ local ;
10. recherche insensible à la casse ;
11. première occurrence sélectionnée dans textarea ;
12. compteur exact ;
13. Entrée = suivant ;
14. Shift+Entrée = précédent ;
15. boutons précédent/suivant identiques ;
16. boucle dernière → première et première → dernière ;
17. aucune occurrence → état `0 / 0` ;
18. fermeture Échap → retour focus textarea + sélection conservée ;
19. fermeture × → même résultat ;
20. recherche locale ne modifie ni contenu, ni dirty, ni autosave ;
21. changement de document ferme la recherche locale ;
22. document en Corbeille : recherche locale possible, édition toujours interdite ;
23. aucun document : action locale indisponible/neutre ;
24. recherche globale et locale gardent des requêtes indépendantes.

Rejouer le test de positions éditeur uniquement si l’API du textarea est modifiée de manière significative.

Pas de suite DB générale, pas de distribution.

---

# 17 — Recette humaine

Proposer à David :

1. Ctrl+F depuis un document, taper immédiatement plusieurs lettres sans pause : le focus doit rester dans la recherche ;
2. Échap pour revenir au document ;
3. Ctrl+Shift+F ;
4. chercher un mot présent plusieurs fois ;
5. Entrée plusieurs fois, vérifier le compteur et le défilement ;
6. Shift+Entrée pour revenir en arrière ;
7. fermer par Échap et continuer à taper dans le texte ;
8. tester un mot absent ;
9. ouvrir un document en Corbeille et vérifier qu’on peut chercher sans pouvoir modifier ;
10. vérifier rapidement le rendu clair/sombre.

---

# 18 — Rapport

Créer :

`reports/060_Recherche_focus_global_et_document_courant_report.md`

Le rapport doit préciser :

- cause confirmée du bug Ctrl+F ;
- mécanisme retenu pour conserver le focus après bascule ;
- UI retenue pour la recherche locale ;
- raccourci et entrée menu ;
- logique de navigation/compteur ;
- comportement Échap ;
- comportement readonly Corbeille ;
- éventuelle initialisation depuis sélection ;
- tests exécutés / non exécutés ;
- recette humaine ;
- verdict GO / PARTIEL / NO-GO.

Publier code/tests/rapport sur `origin/main`.

Vérifier :

- `git diff --check` ;
- SHA distant ;
- worktree propre et synchronisé.

**S’arrêter après 060. Conserver la version 0.1.30, le schéma 5 et ne fabriquer aucun Setup.**
