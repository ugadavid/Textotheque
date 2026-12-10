# Mission 063 — Calculatrice flottante et insertion dans le texte

**Date :** 10 décembre 2026  
**Nature :** nouvel outil local autonome intégré à Textothèque.  
**Version :** conserver **0.1.30**.  
**Schéma SQLite :** conserver **5**.  
**Distribution :** aucun Setup.

## Intention

Ajouter à Textothèque une petite **calculatrice flottante**, utilisable comme un outil autonome pendant l’écriture.

L’idée n’est pas de transformer Textothèque en tableur.

La calculatrice doit :

- ressembler visuellement à une vraie petite calculatrice de bureau, dans l’esprit de la calculatrice Windows ;
- apparaître au-dessus de l’application ;
- être déplaçable ;
- fonctionner indépendamment de tout document ;
- proposer les opérations usuelles ;
- conserver un historique de session ;
- pouvoir, uniquement sur demande explicite, insérer un résultat ou le déroulé des calculs dans le document courant.

---

# 1 — Accès

Ajouter dans **Outils** :

**Calculatrice…**

Raccourci :

`CommandOrControl+Shift+C`

Ce raccourci est actuellement libre.

Comportement :

- si la calculatrice est fermée → l’ouvrir ;
- si elle est déjà ouverte → lui redonner le focus ;
- ne pas créer plusieurs instances ;
- une action de fermeture explicite la masque/ferme ;
- une nouvelle invocation dans la même session retrouve son état courant, sauf si David a utilisé C pour tout remettre à zéro.

---

# 2 — Objet flottant non modal

La calculatrice doit être un **objet flottant non modal** dans le renderer, analogue dans son principe à la palette de caractères :

- au-dessus de l’interface ;
- déplaçable par sa barre supérieure ;
- bornée dans la fenêtre visible ;
- position persistée localement ;
- pas de BrowserWindow séparée ;
- pas de blocage de l’application principale.

David peut donc :

1. ouvrir la calculatrice ;
2. faire un calcul ;
3. cliquer dans Textothèque ;
4. revenir à la calculatrice ;
5. continuer son calcul.

Elle doit rester utilisable même lorsqu’aucun document n’est ouvert.

---

# 3 — Position persistée

Réutiliser autant que raisonnablement possible les acquis de `CharacterPalette` :

- drag via Pointer Events ;
- bornage aux dimensions de la fenêtre ;
- adaptation au resize ;
- position persistée en localStorage.

Clé dédiée, par exemple :

`textotheque:calculator:v1`

Ne pas mélanger ses préférences avec celles de la palette.

À persister :

- position.

À ne pas persister pour 063 :

- historique des calculs ;
- expression en cours ;
- résultat.

Ces éléments restent en mémoire uniquement pendant la session applicative.

---

# 4 — Apparence

La calculatrice doit évoquer une vraie calculatrice compacte, proche dans l’esprit de Windows sans copier servilement son interface.

Attendu :

- petite barre de titre `Calculatrice` avec × ;
- écran principal bien lisible ;
- expression courante en petit ;
- résultat/valeur courante plus grand, aligné à droite ;
- grille régulière de boutons ;
- opérateurs visuellement distingués des chiffres ;
- bouton = clairement identifiable ;
- historique compact mais lisible ;
- boutons d’insertion séparés du pavé de calcul.

Respecter les thèmes clair/sombre et les variables CSS de Textothèque.

Aucune apparence “formulaire HTML brut”.

---

# 5 — Taille et déplacement

La calculatrice doit rester compacte.

Elle ne doit pas recouvrir inutilement une grande partie de l’éditeur.

Elle doit rester utilisable à la taille minimale de fenêtre Textothèque.

La barre de titre sert de poignée de déplacement.

Les boutons ne déclenchent pas le drag.

---

# 6 — Fonctions mathématiques

Minimum demandé :

## Chiffres

- 0 à 9
- séparateur décimal

## Opérations

- addition `+`
- soustraction `−`
- multiplication `×`
- division `÷`
- parenthèses `(` et `)`
- pourcentage `%`
- racine carrée `√`

## Contrôles

- `⌫` retour arrière / suppression du dernier élément saisi
- `CE` effacer la saisie/entrée courante lorsque cela est cohérent
- `C` remise à zéro de l’expression, du résultat et de l’historique
- `=` évaluer

Les valeurs négatives doivent être gérées naturellement.

---

# 7 — Décimales

L’interface française peut afficher une virgule décimale.

Accepter au clavier :

- `,`
- `.`

Les deux correspondent au même séparateur décimal interne.

Éviter deux séparateurs dans un même nombre.

Le format affiché doit rester lisible et stable.

Ne pas afficher les artefacts flottants absurdes du type :

`0.30000000000000004`

Utiliser une stratégie raisonnable de formatage/arrondi d’affichage sans prétendre fournir du calcul scientifique haute précision.

---

# 8 — Parseur sûr : interdit d’utiliser eval

**Ne pas utiliser :**

- `eval()`
- `Function(...)`
- exécution dynamique de code JavaScript
- package externe de calcul pour cette petite fonctionnalité

Créer un parseur/évaluateur simple et contrôlé pour la grammaire nécessaire.

Il doit gérer :

- priorité ×/÷ avant +/− ;
- parenthèses ;
- opérateurs unaires nécessaires, notamment le signe négatif ;
- racine carrée ;
- pourcentage.

Une approche type tokenizer + shunting-yard / descente récursive est acceptable.

---

# 9 — Sémantique du pourcentage

Pour 063, choisir une règle simple, déterministe et documentée.

Préférence :

- `x%` représente `x / 100` comme opérateur postfixe.

Exemples :

- `50%` → `0,5`
- `200 × 10%` → `20`

Ne pas essayer de reproduire toutes les sémantiques contextuelles particulières de la calculatrice Windows si cela complexifie le parseur.

Le rapport doit préciser la règle retenue.

---

# 10 — Racine carrée

Le bouton √ doit permettre un geste simple et prévisible.

Deux solutions acceptables :

- appliquer √ à la valeur/entrée courante ;
- ou insérer une fonction visuelle `√(...)` dans l’expression.

Codex choisit la solution la plus naturelle avec les parenthèses.

Cas invalides :

- racine d’un nombre négatif → erreur lisible, pas `NaN`.

---

# 11 — Erreurs de calcul

Gérer proprement :

- division par zéro ;
- parenthèses non équilibrées ;
- expression incomplète ;
- racine négative ;
- opérateurs mal placés ;
- valeur non finie.

Afficher un message court comme :

`Erreur`

ou une indication légèrement plus précise si cela reste sobre.

Ne jamais afficher :

- `NaN`
- `Infinity`
- `undefined`
- stack trace.

Après une erreur, David doit pouvoir corriger avec ⌫ / CE / C.

---

# 12 — Clavier physique

Quand la calculatrice ou l’un de ses contrôles a le focus, accepter au minimum :

- chiffres 0–9 ;
- `+`
- `-`
- `*` pour × ;
- `/` pour ÷ ;
- `(` et `)` ;
- `%` ;
- `,` et `.` ;
- Entrée pour = ;
- Retour arrière pour ⌫ ;
- Échap pour fermer la calculatrice si aucun sous-contrôle spécifique n’a une priorité supérieure.

Ne pas intercepter ces touches lorsque le focus est dans l’éditeur ou ailleurs dans Textothèque.

Le pavé numérique Windows doit fonctionner si Electron remonte les mêmes touches standards.

---

# 13 — Historique / déroulé

Afficher un petit historique des calculs **validés par =**.

Chaque ligne :

`expression = résultat`

Exemple :

```text
125 × 4 = 500
500 + 37 = 537
537 ÷ 3 = 179
```

L’historique :

- reste dans la calculatrice ;
- est scrollable s’il devient long ;
- reste raisonnablement borné, par exemple 50 lignes maximum ;
- n’est pas persisté entre les lancements de Textothèque ;
- est effacé par `C`.

Après `=`, le résultat peut naturellement servir de point de départ au calcul suivant.

---

# 14 — Insertion dans le document

L’insertion est **optionnelle**.

La calculatrice reste totalement utilisable sans document.

Prévoir deux actions explicites :

- **Insérer le résultat**
- **Insérer le déroulé**

## Insérer le résultat

Insère le résultat courant formaté.

Exemple :

`179`

## Insérer le déroulé

Insère l’historique visible/complet de session, une opération par ligne.

Exemple :

```text
125 × 4 = 500
500 + 37 = 537
537 ÷ 3 = 179
```

Si aucun calcul validé n’existe, l’action déroulé est désactivée.

---

# 15 — Point d’insertion

Réutiliser le mécanisme existant de `insertTextRef` / insertion de la palette de caractères.

L’insertion doit cibler :

- le document actuellement ouvert ;
- sa sélection/caret courant conservé par le textarea.

Si David clique dans le texte pendant que la calculatrice reste ouverte puis revient à la calculatrice, l’insertion doit utiliser cette nouvelle position courante.

Ne pas figer obligatoirement le caret au moment d’ouverture de la calculatrice.

Après insertion :

- le texte reçoit le contenu ;
- le caret se place après l’insertion ;
- le document devient dirty selon le mécanisme normal ;
- autosave normal ensuite.

---

# 16 — Disponibilité de l’insertion

Les boutons d’insertion sont actifs uniquement si :

- un document est ouvert dans l’éditeur ;
- ce document est modifiable ;
- on n’est pas dans DocumentCatalog / résultats globaux ;
- le document n’est pas en Corbeille.

Dans les autres cas :

- calculatrice pleinement fonctionnelle ;
- actions d’insertion désactivées ;
- message discret possible :
  `Ouvrez un texte modifiable pour insérer le calcul.`

Ne jamais rendre un document de Corbeille modifiable pour permettre l’insertion.

---

# 17 — Interaction avec les autres outils

La calculatrice est non modale.

Elle doit cohabiter avec :

- palette de caractères ;
- recherche locale ;
- numéros de ligne ;
- Aller à la ligne ;
- Aide ;
- panneaux de navigation/Info.

Éviter les conflits de z-index et de focus.

Il est acceptable d’avoir palette + calculatrice ouvertes simultanément si le rendu reste propre.

Les modales bloquantes existantes (confirmation, aide modale, etc.) gardent leur priorité.

---

# 18 — Fermeture / réouverture

Le bouton × ferme/masque la calculatrice.

`Ctrl+Shift+C` :

- fermée → ouvre ;
- ouverte mais non focalisée → refocus ;
- ne doit pas effacer l’historique.

Échap :

- si le focus est dans la calculatrice → ferme la calculatrice ;
- sinon ne doit pas fermer la calculatrice à distance et doit laisser les comportements Échap existants fonctionner.

---

# 19 — Menu Outils

Après 063 :

**Outils**
- Caractères spéciaux… — Ctrl+Shift+U
- Calculatrice… — Ctrl+Shift+C

Conserver le style/menu natif actuel.

---

# 20 — Aide F1

Mettre à jour l’onglet **Raccourcis** de l’Aide :

`Ctrl+Shift+C — Ouvrir la calculatrice`

La cohérence entre raccourcis réels et aide doit continuer à être testée comme en 062/062a.

Dans **Présentation**, une mention courte de la calculatrice parmi les outils disponibles est acceptable mais non obligatoire.

Ne pas ajouter la calculatrice à l’onglet technique “Outils et composants” : cet onglet décrit la stack logicielle, pas les fonctionnalités.

---

# 21 — Architecture souhaitée

Créer des composants/services ciblés, par exemple :

- `Calculator.tsx`
- `calculator-engine.ts`

Séparer clairement :

- moteur mathématique pur ;
- état/history ;
- interface flottante ;
- insertion dans l’éditeur.

Le moteur mathématique doit être testable hors React.

Pas de SQLite.
Pas de dépendance npm supplémentaire.
Pas de serveur.
Pas de Web API externe.

---

# 22 — Tests du moteur

Créer des tests ciblés couvrant au minimum :

- addition ;
- soustraction ;
- multiplication ;
- division ;
- priorité des opérateurs ;
- parenthèses ;
- nombres négatifs ;
- décimales ;
- virgule/point ;
- pourcentage ;
- racine ;
- division par zéro ;
- expression invalide ;
- parenthèses invalides ;
- absence de NaN/Infinity exposé.

Ajouter quelques expressions combinées.

---

# 23 — Tests Electron/UI ciblés

Vérifier :

1. menu Outils contient Calculatrice ;
2. raccourci Ctrl+Shift+C ;
3. une seule calculatrice ;
4. drag + position persistée ;
5. clair/sombre ;
6. touches numériques et opérateurs ;
7. boutons et clavier donnent les mêmes résultats ;
8. ⌫ ;
9. CE ;
10. C ;
11. = ;
12. historique ;
13. historique borné ;
14. erreur puis correction ;
15. fermeture × ;
16. Ctrl+Shift+C refocus sans reset ;
17. utilisation sans document ;
18. insertion désactivée sans document ;
19. insertion résultat au caret ;
20. insertion remplace une sélection ;
21. insertion déroulé multi-lignes ;
22. insertion désactivée en Corbeille ;
23. calculatrice reste utilisable en Corbeille ;
24. insertion provoque dirty/autosave normal, pas de chemin spécial ;
25. aide Raccourcis contient Ctrl+Shift+C ;
26. absence de `eval` / `Function` dans le moteur.

Captures ciblées :

- clair ;
- sombre ;
- historique avec quelques lignes.

Pas de suite DB générale.
Pas de Setup.

---

# 24 — Recette humaine proposée

David vérifiera sur CODEX_VM :

1. Outils → Calculatrice… ;
2. déplacer la calculatrice ;
3. faire `2 + 3 × 4 =` et vérifier 14 ;
4. faire un calcul avec parenthèses ;
5. tester % ;
6. tester √ ;
7. tester virgule décimale ;
8. tester ⌫, CE, C ;
9. utiliser le clavier physique ;
10. faire plusieurs calculs et regarder l’historique ;
11. fermer/réouvrir et vérifier que l’historique de session revient ;
12. déplacer le caret dans un document ;
13. **Insérer le résultat** ;
14. sélectionner du texte puis insérer un résultat pour vérifier le remplacement ;
15. **Insérer le déroulé** ;
16. ouvrir la Corbeille et vérifier que la calculatrice fonctionne mais n’insère rien ;
17. vérifier clair/sombre ;
18. F1 → Raccourcis et vérifier Ctrl+Shift+C.

---

# 25 — Rapport

Créer :

`reports/063_Calculatrice_flottante_et_insertion_dans_le_texte_report.md`

Le rapport doit préciser :

- architecture moteur/UI ;
- parseur retenu ;
- sémantique de % ;
- comportement de √ ;
- formatage décimal ;
- gestion des erreurs ;
- historique ;
- drag/persistance position ;
- insertion résultat/déroulé ;
- comportement sans document/Corbeille ;
- clavier physique ;
- tests exécutés et non exécutés ;
- recette humaine ;
- verdict GO / PARTIEL / NO-GO.

Publier code/tests/aide/rapport sur `origin/main`.

Vérifier :

- `git diff --check` ;
- commit de tous les livrables ;
- push sur `origin/main` ;
- SHA distant vérifié ;
- worktree propre et synchronisé.

**S’arrêter après 063. Conserver la version 0.1.30, le schéma 5 et ne fabriquer aucun Setup.**
