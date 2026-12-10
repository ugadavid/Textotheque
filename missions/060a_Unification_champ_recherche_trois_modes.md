# Mission 060a — Unifier le champ de recherche pour les trois modes

**Date :** 10 décembre 2026  
**Nature :** mission corrective ergonomique / intégration UI de 060.  
**Version :** conserver **0.1.30**.  
**Schéma SQLite :** conserver **5**.  
**Distribution :** aucun Setup.

## Contexte

La mission 060 est techniquement validée :

- Ctrl+F global conserve désormais focus + caret pendant la bascule vers les résultats ;
- Ctrl+Shift+F permet une recherche locale dans le corps du document courant ;
- navigation circulaire, compteur, sélection native, Corbeille en lecture seule et défilement ont été testés.

La recette humaine sur CODEX_VM a cependant révélé une faiblesse d’intégration graphique :

> la recherche locale ajoute un deuxième champ sous la barre principale alors qu’un champ de recherche existe déjà en haut.

David préfère que **le même champ visuel de recherche serve aux trois modes**.

Cette mission ne remet pas en cause le moteur 060. Elle corrige son intégration dans l’interface.

---

# 1 — Les trois modes à préserver

Textothèque possède désormais **trois modes de recherche**.

## A. Recherche globale simple

Accès :

`Ctrl+F`

Comportement :

- recherche dans toute Textothèque ;
- utilise la requête globale actuelle ;
- peut faire basculer l’éditeur vers `DocumentCatalog` ;
- placeholder :
  `Rechercher dans Textothèque…`

## B. Recherche avancée

Accès :

- bouton `Recherche avancée` ;
- menu natif existant.

Comportement :

- reste une recherche globale Textothèque ;
- utilise le même champ textuel que la recherche globale simple ;
- ajoute les critères structurés existants : champs, dossiers, statuts, favoris, dates, etc. ;
- le panneau avancé et les recherches enregistrées restent inchangés.

**La recherche avancée n’est pas un troisième champ.**
Elle est un mode enrichi de la recherche globale.

## C. Recherche dans le document courant

Accès :

`Ctrl+Shift+F`

et :

`Recherche → Rechercher dans le document…`

Comportement :

- recherche uniquement dans `content` du document courant ;
- reste dans l’éditeur ;
- ne déclenche pas `DocumentCatalog` ;
- n’utilise ni SQLite ni critères avancés ;
- placeholder :
  `Rechercher dans ce document…`

---

# 2 — Un seul champ visuel de recherche

Il ne doit plus y avoir de second champ `DocumentFind` sous la barre principale.

Le **champ de recherche existant dans la barre du haut** devient l’unique emplacement visuel de saisie pour les trois modes.

Le moteur local 060 peut rester encapsulé dans un composant/service/handle dédié si utile, mais il ne doit plus rendre son propre `<input>`.

Conserver la correction 060 de focus global :

- Ctrl+F depuis l’éditeur ;
- première lettre ;
- bascule vers les résultats ;
- focus et caret restent continus.

---

# 3 — Présentation en mode normal/global

Quand la recherche locale n’est pas active, la barre reste visuellement identique à l’état actuel validé avant 060a :

`[ Rechercher dans Textothèque… ]   [ Recherche avancée ]`

Le bouton Recherche avancée conserve :

- son emplacement ;
- son style ;
- son comportement ;
- son état actif existant.

Aucun redesign global de la toolbar.

---

# 4 — Présentation en mode recherche document

Quand Ctrl+Shift+F est activé dans un document :

- **le même champ de recherche principal reste à sa place** ;
- il bascule sur la requête locale ;
- placeholder :
  `Rechercher dans ce document…`
- la saisie pilote immédiatement le moteur local 060 ;
- l’éditeur reste visible.

À droite du champ, remplacer temporairement le bouton **Recherche avancée** par les contrôles locaux :

`3 / 12   ↑   ↓   ×`

avec :

- compteur occurrence courante / total ;
- précédent ;
- suivant ;
- fermer.

Ces contrôles doivent occuper l’espace de la zone Recherche avancée autant que possible, sans créer une nouvelle ligne.

Le résultat recherché est une barre compacte du type :

`[ Rechercher dans ce document… ]   3 / 12   ↑   ↓   ×`

Pas de barre supplémentaire sous la toolbar.

---

# 5 — États distincts : global ≠ local

Les requêtes globale et locale doivent rester **indépendantes**.

Exemple :

1. David fait Ctrl+F et cherche `Chrome` globalement ;
2. il revient dans un document ;
3. Ctrl+Shift+F et cherche `profil` localement ;
4. il ferme la recherche locale ;
5. Ctrl+F doit retrouver la requête globale `Chrome`, pas `profil`.

Ne pas réutiliser un seul state de requête si cela écrase l’autre.

On peut conserver :

- `searchQuery` pour global/avancé ;
- un state local dédié pour la recherche document.

Un seul champ visuel ne signifie pas un seul état métier.

---

# 6 — Transition vers le mode document

Quand David déclenche Ctrl+Shift+F :

- rester dans l’éditeur ;
- activer le mode local ;
- afficher dans le champ principal la requête locale ;
- donner immédiatement le focus au champ principal ;
- si une courte sélection sur une seule ligne existe dans le textarea, conserver le comportement 060 de préremplissage ;
- sélectionner le contenu du champ local à l’ouverture pour permettre son remplacement rapide.

La recherche globale en cours ne doit pas être effacée.

---

# 7 — Retour au mode global

La recherche locale se ferme par :

- Échap ;
- bouton × ;
- changement de document ;
- toute sortie explicite prévue par 060.

À la fermeture :

- restaurer immédiatement le mode normal de la toolbar ;
- le champ principal redevient le champ global ;
- son placeholder redevient `Rechercher dans Textothèque…` ;
- sa valeur globale précédente est restaurée ;
- le bouton Recherche avancée réapparaît ;
- le focus revient au textarea pour Échap / × comme en 060 ;
- conserver la dernière sélection locale dans le texte.

Ne pas déclencher automatiquement une recherche globale en restaurant le champ.

---

# 8 — Ctrl+F pendant le mode document

Si la recherche locale est active et David presse Ctrl+F :

- quitter proprement le mode local ;
- conserver la sélection/caret du textarea ;
- restaurer la requête globale ;
- donner le focus au champ global ;
- ne pas mélanger les deux requêtes.

Si la requête globale existante produit déjà un état de recherche global, conserver le comportement global actuel.

---

# 9 — Ctrl+Shift+F pendant une recherche globale / avancée

La recherche locale n’a de sens que si un document est réellement ouvert dans l’éditeur.

Donc :

- dans `DocumentCatalog`, l’entrée `Rechercher dans le document…` reste désactivée comme en 060 ;
- dans la vue de résultats globaux/avancés, Ctrl+Shift+F ne doit pas forcer arbitrairement le retour vers un document ;
- pas de devinette sur le “dernier document”.

Le mode document est disponible uniquement dans une vue éditeur avec document courant.

---

# 10 — Recherche avancée

Point important : **ne pas casser la recherche avancée**.

La recherche avancée doit continuer à fonctionner comme avant :

- bouton visible en mode normal/global ;
- même champ global ;
- même requête textuelle ;
- même panneau de critères ;
- même système de recherches enregistrées ;
- même navigation vers les résultats ;
- même état actif du bouton.

Quand le mode local est actif :

- masquer temporairement le bouton Recherche avancée au profit des contrôles locaux ;
- ne pas modifier ou perdre l’état de recherche avancée sous-jacent ;
- en fermant la recherche locale, restituer l’état graphique global/avancé correspondant.

---

# 11 — Moteur local 060 à préserver

Conserver le comportement validé en 060 :

- recherche littérale ;
- insensible à la casse ;
- occurrences non chevauchantes ;
- indices compatibles textarea ;
- sélection native ;
- occurrence éloignée révélée par scroll ;
- Entrée = suivante ;
- Shift+Entrée = précédente ;
- boucle ;
- 0 / 0 si aucun résultat ;
- Corbeille recherchable mais non modifiable ;
- aucune modification du contenu ;
- aucun dirty ;
- aucun autosave déclenché par la recherche ;
- aucune DB / FTS / dépendance.

Ne pas réécrire ce moteur sauf nécessité technique réelle.

---

# 12 — Interaction clavier

## Ctrl+F

Mode global.

- si mode local actif : le fermer puis passer au global ;
- focus dans le champ principal ;
- valeur globale restaurée ;
- sélection du texte global acceptable si invocation explicite Ctrl+F.

## Ctrl+Shift+F

Mode document.

- uniquement si éditeur + document ;
- champ principal bascule local ;
- focus immédiat ;
- si mode local déjà actif : simple refocus/sélection du champ local.

## Entrée / Shift+Entrée en mode local

Conserver 060 :

- occurrence suivante / précédente ;
- le textarea reçoit la sélection native ;
- les frappes suivantes Entrée / Shift+Entrée peuvent continuer à naviguer comme actuellement.

## Échap

Priorité :

1. fermer la recherche locale si active ;
2. sinon comportement Échap global existant.

---

# 13 — Architecture souhaitée

Le composant `DocumentFind.tsx` peut être transformé en contrôleur/composant sans input propre, ou son moteur peut être remonté proprement.

Objectif architectural :

- **un seul input de recherche visible** ;
- moteur global inchangé ;
- moteur local réutilisé ;
- états global/local séparés ;
- pas de duplication d’input caché inutile ;
- pas de querySelector dispersé ;
- pas de surcouche de faux highlights ;
- pas de changement SQLite.

Une API claire peut exposer par exemple :

- local active/inactive ;
- query locale ;
- compteur ;
- open/close ;
- previous/next ;
- état de sélection.

Codex choisit la solution la plus petite et lisible.

---

# 14 — Graphisme : exigence forte

La recette humaine de 060 montre précisément pourquoi 060a existe : le second champ est fonctionnel mais **visuellement redondant**.

La barre finale doit retrouver la sobriété de Textothèque :

- aucune nouvelle ligne ;
- aucun espace vertical perdu au-dessus du textarea ;
- même hauteur de toolbar ;
- même alignement général ;
- contrôles locaux compacts ;
- thèmes clair/sombre ;
- cohérence avec les boutons existants ;
- compteur lisible sans dominer ;
- boutons précédent/suivant/fermer discrets mais accessibles.

La réussite technique seule ne suffit pas.

---

# 15 — Corbeille

Conserver le comportement validé :

- document en Corbeille : recherche locale autorisée ;
- textarea `readOnly`, pas `disabled` si nécessaire à la sélection native ;
- aucune édition ;
- métadonnées toujours non modifiables ;
- barre principale locale fonctionne de la même façon.

---

# 16 — Tests ciblés

Adapter les tests de 060 sans élargir inutilement la campagne.

## Recherche globale

Vérifier :

1. Ctrl+F depuis éditeur ;
2. saisie rapide multi-caractères ;
3. focus/caret conservés pendant la bascule ;
4. recherche avancée toujours fonctionnelle ;
5. bouton et panneau avancés inchangés hors mode local.

## Recherche locale intégrée

Vérifier :

6. Ctrl+Shift+F ne crée aucun second champ ;
7. le champ principal passe au placeholder local ;
8. la valeur locale est indépendante de la valeur globale ;
9. contrôles `n / total`, précédent, suivant, × apparaissent à la place de Recherche avancée ;
10. aucune nouvelle ligne sous la toolbar ;
11. recherche / sélection / scroll / boucle identiques à 060 ;
12. fermeture × et Échap restaurent la toolbar normale ;
13. la requête globale précédente réapparaît intacte ;
14. Ctrl+F pendant le mode local revient proprement au global ;
15. Ctrl+Shift+F pendant le mode local refocus correctement ;
16. recherche avancée retrouve son état après fermeture locale ;
17. changement de document ferme le mode local ;
18. Corbeille reste recherchable / readonly ;
19. 0 / 0 pour absence de résultat ;
20. aucun dirty / autosave / contenu modifié.

## Visuel

Captures ciblées :

- clair mode normal ;
- clair mode local ;
- sombre mode local ;
- si possible recherche avancée après sortie du mode local.

Vérifier explicitement qu’il n’y a **qu’un seul champ de recherche visible**.

Rejouer `electron-editor-position-check.cjs` puisque le moteur de sélection/caret local reste impliqué.

Pas de suite DB générale.
Pas de Setup.

---

# 17 — Recette humaine proposée

David vérifiera sur CODEX_VM :

1. ouvrir un document ;
2. Ctrl+F : recherche globale normale ;
3. revenir au document ;
4. sélectionner un mot ;
5. Ctrl+Shift+F ;
6. constater que **le champ du haut** devient la recherche locale et qu’aucune seconde barre n’apparaît ;
7. Entrée / Shift+Entrée ;
8. vérifier compteur + scroll ;
9. Échap ;
10. vérifier retour immédiat au champ global + bouton Recherche avancée ;
11. Ctrl+F : retrouver la requête globale précédente ;
12. ouvrir Recherche avancée et vérifier son état ;
13. tester rapidement Corbeille ;
14. vérifier clair/sombre.

---

# 18 — Rapport

Créer :

`reports/060a_Unification_champ_recherche_trois_modes_report.md`

Le rapport doit préciser :

- architecture retenue pour unifier l’input ;
- séparation des états global/local ;
- intégration des trois modes ;
- comportement Ctrl+F / Ctrl+Shift+F / Recherche avancée ;
- restitution de la requête globale ;
- comportement Échap ;
- comportement Corbeille ;
- rendu clair/sombre ;
- tests exécutés et non exécutés ;
- recette humaine ;
- verdict GO / PARTIEL / NO-GO.

Publier code/tests/rapport sur `origin/main`.

Vérifier :

- `git diff --check` ;
- commit de tous les livrables ;
- push sur `origin/main` ;
- SHA distant vérifié ;
- worktree propre et synchronisé.

**S’arrêter après 060a. Conserver la version 0.1.30, le schéma 5 et ne fabriquer aucun Setup.**
