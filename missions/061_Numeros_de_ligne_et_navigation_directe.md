# Mission 061 — Numéros de ligne et navigation directe

**Date :** 10 décembre 2026  
**Nature :** amélioration ergonomique de l’éditeur.  
**Version :** conserver **0.1.30**.  
**Schéma SQLite :** conserver **5**.  
**Distribution :** aucun Setup.

## Intention

David utilise Textothèque quotidiennement et souhaite deux gestes liés :

1. afficher/masquer des **numéros de ligne** dans l’éditeur ;
2. pouvoir **aller directement à une ligne donnée**.

Ces deux fonctions doivent utiliser exactement la même notion de **ligne logique**.

---

# 1 — Définition de la ligne

Une ligne = une portion du document séparée par un retour à la ligne.

Autrement dit :

- une ligne longue qui se replie visuellement sur plusieurs rangées reste **une seule ligne** ;
- le wrapping de l’écran ne crée jamais de numéro supplémentaire ;
- les numéros correspondent aux lignes réelles du texte.

Exemple :

```text
1  Première ligne
2  Une très longue ligne qui se replie visuellement
   sur plusieurs rangées à l’écran
3  Troisième ligne
```

La mission doit préserver cette logique partout.

---

# 2 — Menu Affichage

Ajouter dans **Affichage** deux entrées :

- **Numéros de ligne**
- **Aller à la ligne…**

## Numéros de ligne

Type de menu :

- entrée à coche native / toggle ;
- clic = afficher ;
- reclic = masquer.

Raccourci :

`CommandOrControl+Shift+L`

## Aller à la ligne…

Raccourci :

`CommandOrControl+Shift+G`

Cette commande doit être disponible lorsque l’éditeur possède un document courant, y compris en Corbeille.

---

# 3 — Numéros de ligne : rendu

Quand l’option est active :

- afficher un gutter discret à gauche du textarea ;
- afficher 1, 2, 3, 4… selon les lignes logiques ;
- aligner chaque numéro sur la **première rangée visuelle** de sa ligne ;
- les rangées visuelles suivantes d’une même ligne repliée restent sans numéro ;
- ne jamais injecter les numéros dans le contenu du document.

Les numéros :

- ne sont pas sélectionnables comme texte éditable ;
- ne sont pas copiés ;
- ne sont pas exportés ;
- ne comptent ni dans les caractères ni dans les mots ;
- ne touchent pas SQLite.

---

# 4 — Synchronisation visuelle

Le gutter doit rester parfaitement synchronisé avec le textarea :

- scroll vertical ;
- lignes repliées ;
- modification du contenu ;
- redimensionnement de la fenêtre ;
- changement de largeur du panneau central ;
- thèmes clair/sombre ;
- documents courts et longs.

Le wrapping doit être pris en compte pour que le numéro d’une ligne reste aligné avec sa première rangée réelle.

Si une ligne occupe trois rangées visuelles, le gutter doit réserver la même hauteur avant d’afficher le numéro suivant.

Éviter une simple liste à hauteur fixe qui se désynchroniserait dès qu’une ligne se replie.

---

# 5 — Largeur du gutter

Le gutter doit s’adapter au nombre total de lignes :

- 1–9 ;
- 10–99 ;
- 100–999 ;
- 1000+, etc.

Prévoir une largeur suffisante sans surdimensionner.

Quand les numéros sont masqués :

- le gutter disparaît complètement ;
- l’éditeur retrouve exactement l’espace disponible normal ;
- aucun vide fantôme à gauche.

---

# 6 — Graphisme

Le gutter doit être discret et cohérent avec Textothèque :

- couleur atténuée ;
- même police monospace que l’éditeur si pertinent ;
- séparation visuelle légère ;
- pas de contraste agressif ;
- clair/sombre respectés ;
- aucune imitation lourde d’IDE.

La fonctionnalité doit rester compatible avec la sobriété graphique actuelle.

Aucune initiative de simplification graphique.

---

# 7 — Persistance de l’option

Le choix **Numéros de ligne affichés / masqués** doit être persisté localement.

Utiliser une préférence locale légère, cohérente avec les autres préférences UI déjà stockées côté renderer.

Comportement attendu :

- David active les numéros ;
- ferme Textothèque ;
- relance ;
- les numéros sont toujours affichés.

Pas de SQLite pour cette préférence.

---

# 8 — Raccourci Ctrl+Shift+L

`Ctrl+Shift+L` doit :

- basculer immédiatement l’affichage des numéros ;
- mettre à jour la coche du menu Affichage ;
- persister la nouvelle préférence ;
- ne pas modifier focus/caret/scroll.

Si l’éditeur possède le focus, il doit le conserver.

---

# 9 — Aller à la ligne : ouverture

`Ctrl+Shift+G` ou **Affichage → Aller à la ligne…** ouvre une petite saisie compacte.

Présentation conceptuelle :

`Aller à la ligne : [ 42 ]   1–247`

Le contrôle peut être :

- un petit dialogue compact ;
- ou une petite surcouche intégrée à l’éditeur ;

à condition de rester cohérent graphiquement avec Textothèque.

Préférer une solution légère et non intrusive.

À l’ouverture :

- focus immédiat dans le champ ;
- si le dialogue est déjà ouvert, simplement refocus le champ ;
- le texte éventuellement présent dans le champ peut être sélectionné.

---

# 10 — Saisie strictement numérique

Le champ **n’accepte que les chiffres 0–9**.

Important :

- ne pas utiliser naïvement `input type="number"` comme validation principale ;
- empêcher ou filtrer `-`, `+`, `e`, `,`, `.`, espaces et autres caractères ;
- collage contenant autre chose que des chiffres : filtrer ou refuser proprement ;
- aucune notation scientifique.

Le state final doit contenir uniquement :

`^[0-9]*$`

---

# 11 — Plage valide

Les lignes valides vont de :

`1`

à :

`nombre total de lignes logiques du document`

Exemple :

`1–247`

Afficher cette plage discrètement près du champ si possible.

Cas invalides :

- champ vide ;
- 0 ;
- nombre supérieur au nombre total de lignes.

Dans ces cas :

- ne pas déplacer le caret ;
- garder le champ ouvert ;
- indiquer discrètement que la valeur est hors plage ou désactiver la validation.

Pas d’alerte système agressive.

---

# 12 — Validation par Entrée

Quand David saisit une ligne valide puis presse Entrée :

1. calculer l’offset du **début de cette ligne logique** dans `content` ;
2. placer le caret exactement à cet offset ;
3. fermer la saisie Aller à la ligne ;
4. rendre le focus au textarea ;
5. faire défiler l’éditeur pour rendre cette ligne visible.

Le déplacement ne doit :

- modifier aucun contenu ;
- déclencher aucun dirty ;
- déclencher aucun autosave.

---

# 13 — Échap

Échap dans Aller à la ligne :

- ferme la saisie ;
- ne déplace pas le caret ;
- rend le focus au textarea ;
- restaure scroll et sélection/caret précédents.

La priorité Échap doit cohabiter proprement avec :

- recherche locale ;
- palette ;
- dialogues existants.

Codex doit intégrer cette priorité sans casser les gestes déjà validés.

---

# 14 — Fonctionnement indépendamment du gutter

**Aller à la ligne** doit fonctionner que les numéros de ligne soient :

- affichés ;
- masqués.

Le gutter est une aide visuelle, pas une dépendance fonctionnelle.

---

# 15 — Corbeille

Dans un document en Corbeille :

- numéros de ligne visibles si l’option est activée ;
- Aller à la ligne fonctionne ;
- caret/sélection peuvent se déplacer ;
- le textarea reste `readOnly` ;
- aucune édition n’est autorisée.

---

# 16 — TODO

Le TODO est un document normal du point de vue de ces fonctions :

- numéros de ligne ;
- Aller à la ligne ;
- raccourcis identiques.

---

# 17 — Aucun document

Si aucun document n’est ouvert :

- le toggle Numéros de ligne peut rester activable/désactivable comme préférence générale ;
- Aller à la ligne doit être désactivé dans le menu ou rester neutre ;
- aucun dialogue vide ne doit apparaître.

---

# 18 — Architecture souhaitée

Ne pas transformer l’éditeur en nouveau composant lourd.

Réutiliser le textarea existant et ses refs.

Préférer une petite couche dédiée pouvant :

- calculer les lignes logiques ;
- mesurer les hauteurs visuelles des lignes repliées ;
- synchroniser le gutter avec le scroll ;
- calculer l’offset d’une ligne donnée ;
- déplacer caret + scroll.

Éviter :

- duplication de l’éditeur ;
- faux textarea caché permanent si inutile ;
- dépendance externe ;
- modification SQLite ;
- réécriture du moteur de caret/positions.

Une mesure temporaire/offscreen similaire à celle déjà utilisée pour révéler les occurrences de recherche est acceptable si elle reste propre et performante.

---

# 19 — Performance

Textothèque peut contenir des textes longs.

Le gutter ne doit pas provoquer :

- reflow massif à chaque frappe sans nécessité ;
- freeze perceptible ;
- perte de fluidité au scroll.

Éviter de recalculer plus que nécessaire.

Si Codex choisit de recalculer les hauteurs de lignes sur contenu/redimensionnement, le faire de manière raisonnable et ciblée.

---

# 20 — Tests ciblés

Créer/adapter un test Electron ciblé.

## Numéros de ligne

Vérifier :

1. menu Affichage contient Numéros de ligne ;
2. raccourci Ctrl+Shift+L ;
3. toggle affiche/masque ;
4. coche menu synchronisée ;
5. préférence persistée ;
6. gutter disparaît complètement quand masqué ;
7. 1 / 9 / 10 / 99 / 100 / 1000 lignes : largeur adaptée ;
8. lignes longues repliées : numéros alignés sur première rangée ;
9. scroll : gutter synchronisé ;
10. resize du panneau : alignement conservé ;
11. clair/sombre ;
12. aucun impact contenu / caractères / mots / export.

## Aller à la ligne

Vérifier :

13. menu Affichage → Aller à la ligne… ;
14. raccourci Ctrl+Shift+G ;
15. focus immédiat ;
16. chiffres seulement ;
17. lettres/signes/e/virgule/point refusés ou filtrés ;
18. collage mixte traité proprement ;
19. 0 refusé ;
20. ligne > total refusée ;
21. ligne valide → caret au début exact ;
22. ligne éloignée → scroll visible ;
23. Entrée ferme + focus textarea ;
24. Échap annule sans déplacer ;
25. fonctionne numéros affichés et masqués ;
26. fonctionne en Corbeille sans édition ;
27. fonctionne dans TODO ;
28. aucun document → commande indisponible/neutre ;
29. aucun dirty/autosave.

Rejouer le test de positions éditeur si le mécanisme de caret/scroll est touché.

Pas de suite DB générale.
Pas de Setup.

---

# 21 — Recette humaine proposée

David vérifiera sur CODEX_VM :

1. Affichage → Numéros de ligne ;
2. taper quelques lignes courtes et longues ;
3. redimensionner le panneau pour provoquer du wrapping ;
4. faire défiler un texte long ;
5. Ctrl+Shift+L plusieurs fois ;
6. relancer DEV et vérifier la persistance ;
7. Ctrl+Shift+G ;
8. saisir une ligne valide ;
9. tester 0, une valeur trop grande et des lettres ;
10. aller à une ligne éloignée ;
11. Échap pour annuler ;
12. tester avec numéros masqués ;
13. tester rapidement TODO et Corbeille ;
14. vérifier clair/sombre.

---

# 22 — Rapport

Créer :

`reports/061_Numeros_de_ligne_et_navigation_directe_report.md`

Le rapport doit préciser :

- définition retenue de la ligne logique ;
- mécanisme de mesure/alignment du gutter ;
- stratégie de synchronisation scroll/wrapping ;
- persistance de la préférence ;
- raccourcis ;
- validation strictement numérique ;
- calcul d’offset Aller à la ligne ;
- comportement Corbeille/TODO ;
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

**S’arrêter après 061. Conserver la version 0.1.30, le schéma 5 et ne fabriquer aucun Setup.**
