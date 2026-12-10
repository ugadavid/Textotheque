# Mission 062a — F1 ouvre l’Aide

**Date :** 10 décembre 2026  
**Nature :** micro-correctif ergonomique de 062.  
**Version :** conserver **0.1.30**.  
**Schéma SQLite :** conserver **5**.  
**Distribution :** aucun Setup.

## Intention

La mission 062 a ajouté une rubrique Aide complète, mais a oublié le geste Windows le plus classique :

> **F1 doit ouvrir l’aide.**

David valide ce comportement.

Cette mission doit rester extrêmement ciblée.

---

# 1 — Raccourci F1

Ajouter **F1** comme raccourci natif pour ouvrir :

**Aide → Présentation de Textothèque…**

Comportement attendu :

- depuis l’application principale, F1 ouvre l’Aide directement sur l’onglet **Présentation** ;
- si l’Aide est déjà ouverte sur un autre onglet, F1 bascule vers **Présentation** et redonne le focus à l’Aide ;
- ne créer aucune seconde instance ;
- conserver le comportement de fermeture/focus déjà validé en 062.

---

# 2 — Menu Aide

L’entrée :

**Présentation de Textothèque…**

doit porter l’accélérateur :

`F1`

Ne pas ajouter une cinquième entrée.

Les quatre entrées restent :

- Présentation de Textothèque…
- Raccourcis clavier…
- Version…
- Outils et composants…

---

# 3 — Onglet Raccourcis

Ajouter dans l’aide :

`F1 — Ouvrir l’aide`

ou formulation équivalente courte.

Le placer dans un groupe logique, par exemple **Outils et commandes contextuelles** ou un petit groupe **Aide** si cela reste plus lisible.

Ne pas bouleverser la présentation existante.

---

# 4 — Cohérence / source

Conserver le mécanisme de vérification 062 entre :

- accélérateurs réellement présents dans le menu Electron ;
- raccourcis affichés dans l’onglet Raccourcis.

Le test doit échouer si F1 est présent dans le menu mais absent de l’aide, ou inversement selon le mécanisme retenu.

---

# 5 — Priorités et modales

Respecter la logique 062 :

- lorsque l’Aide est ouverte, ses propres interactions restent prioritaires ;
- les autres raccourcis d’arrière-plan restent suspendus ;
- si une modal bloquante existante empêche l’ouverture de l’Aide, F1 doit rester neutre comme les autres entrées Aide ;
- ne pas casser Aller à la ligne, palette, recherche locale, confirmations ou saisie de nom de recherche.

---

# 6 — Tests ciblés

Adapter `scripts/electron-help-check.cjs`.

Vérifier au minimum :

1. l’entrée Présentation porte l’accélérateur F1 ;
2. F1 depuis l’éditeur ouvre Présentation ;
3. F1 depuis un autre onglet Aide revient à Présentation sans dupliquer le dialogue ;
4. l’onglet Raccourcis affiche F1 ;
5. fermeture par Échap/× et restauration du focus inchangées ;
6. une seule BrowserWindow et un seul dialogue Aide ;
7. aucune régression des quatre accès directs existants.

Pas de suite générale.
Pas de Setup.

---

# 7 — Rapport

Créer :

`reports/062a_F1_ouvre_Aide_report.md`

Le rapport doit préciser :

- emplacement exact du F1 ;
- comportement lorsque l’Aide est déjà ouverte ;
- ajout dans l’onglet Raccourcis ;
- tests exécutés ;
- recette humaine ;
- verdict GO / PARTIEL / NO-GO.

Publier code/tests/rapport sur `origin/main`.

Vérifier :

- `git diff --check` ;
- commit de tous les livrables ;
- push sur `origin/main` ;
- SHA distant vérifié ;
- worktree propre et synchronisé.

**S’arrêter après 062a. Conserver la version 0.1.30, le schéma 5 et ne fabriquer aucun Setup.**
