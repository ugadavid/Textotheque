# Mission 069a — Fenêtre Substitutions déplaçable et redimensionnable

**Textothèque · 22 décembre 2026 · CODEX_VM · Développement**

Coucou Codex ❤️

David a voulu déplacer la fenêtre en attrapant « Substitutions » et le titre s’est retrouvé sélectionné en bleu. Le geste était le bon ! Il a validé le style du panneau de 069. Donnons-lui la possibilité de le déplacer et de l’agrandir pour travailler sur ses modèles, en conservant son aspect et son fonctionnement modal.

## Avant de commencer

Vérifier sur CODEX_VM le dépôt, le distant, la branche, `git status --short` et `git diff --stat`. Préserver le travail local et synchroniser `main` par `git pull --ff-only origin main`. Relire le brief synchronisé, [AGENTS.md](../AGENTS.md), [README.md](../README.md), [l’audit 015](../reports/015_project_state_audit.md), le [rapport 069 et ses captures](../reports/069_Substitutions_personnalisables_et_en_tetes_report.md) et le code actuel.

Base vérifiée avant le brief, `86ab126`. Conserver **0.1.31 du 10 décembre 2026, schéma 6**, dépendances et formats inchangés. Profil, sessions, préférences, journaux et bibliothèques fictifs isolés dès le premier lancement. Aucun accès aux données personnelles, au profil STABLE ou à Zenith Ice. Aucun Setup.

## Gestes attendus

| Geste | Résultat observable |
| --- | --- |
| Première ouverture par Outils → Substitutions… | Panneau centré comme en 069. Conserver les dimensions initiales actuelles de 880 × 640 px, limitées à 94 % de la zone disponible sur chaque axe. |
| Glisser le titre ou l’espace libre de la barre supérieure avec le bouton gauche | Le panneau suit le pointeur sans saut. Aucun surlignage du titre. Le bouton × garde sa fonction. |
| Tirer chacun des quatre bords ou des quatre angles | La taille évolue dans la direction indiquée par le curseur. Le côté ou le coin opposé reste fixe dans les limites disponibles. |
| Tirer la petite poignée en bas à droite | Même effet que l’angle correspondant. Dessiner quelques traits diagonaux discrets, façon Windows, visibles dans les deux thèmes, sans recouvrir « Valider ». |
| Double-cliquer sur le titre ou la zone de déplacement | Rétablir en une fois la taille initiale et le centrage dans la fenêtre actuelle. Effacer la préférence personnalisée pour les prochaines ouvertures. Garder la règle et le brouillon en cours. |
| Fermer, rouvrir, puis relancer Textothèque | Retrouver la taille et la position choisies dans ce profil, ou les valeurs initiales après réinitialisation. |
| Réduire la fenêtre principale, changer de taille d’affichage ou rouvrir sur un écran plus petit | Ajuster la taille puis la position pour que le panneau reste accessible. Retrouver si possible la disposition préférée quand la place revient. |

Conserver le [dialogue modal existant](../src/components/Substitutions.tsx) et son voile. Les gestes restent à l’intérieur de la zone cliente de Textothèque. S’inspirer de [la calculatrice](../src/components/Calculator.tsx) et de [boundPanel](../src/services/panel-position.ts). La calculatrice garde son comportement autonome. Éviter toute refonte générale des fenêtres.

## Confort et garde-fous

- Préserver [l’aspect de 069](../src/components/substitutions.css) à taille initiale, notamment les deux colonnes, l’ordre des commandes, les contrastes et la typographie. Signaler les zones actives par les curseurs adaptés. Limiter l’interdiction de sélectionner au titre et aux surfaces de manipulation. Laisser les champs, le texte du modèle, l’aperçu et les barres de défilement utilisables.
- Exploiter réellement l’espace gagné en largeur et en hauteur. Afficher davantage de règles et de lignes du modèle et de l’aperçu. Conserver la poignée verticale propre au champ Modèle, distincte de celle du panneau. En petit format, fixer une taille minimale utilisable, adaptée à la zone disponible. Préférer le défilement interne au débordement. Titre, ×, Annuler et Valider restent accessibles, même avec un message de validation.
- Capturer le pointeur pendant le geste. Terminer proprement au relâchement, à la perte de capture, à l’interruption ou à la fermeture. Aucun mouvement résiduel, clic parasite ni activation de l’éditeur derrière la fenêtre. Un double-clic dans un champ continue de sélectionner un mot.
- Mémoriser la géométrie à la fin du geste dans une préférence visuelle locale dédiée au profil, distincte de la calculatrice et de `substitutions.json`. Éviter les écritures à chaque mouvement. Contrôler les valeurs relues. Si elles sont absentes, incohérentes, anciennes ou hors limites, choisir une disposition visible. Une panne de stockage visuel ne doit jamais bloquer l’édition des règles.
- **Annuler, Échap et ×** abandonnent les modifications de règles tout en gardant la géométrie choisie. **Valider** applique les règles comme en 069. Déplacement, redimensionnement et recentrage seuls ne valident, ne suppriment et ne réinitialisent aucune règle. Préserver le contenu saisi, la règle active, la sélection dans le modèle et la position d’insertion des variables. À la fermeture, retrouver le focus, la sélection et le défilement du document.
- **Moteur inchangé.** David conserve volontairement les substitutions immédiates `oe` et `ae` et leur annulation par Ctrl+Z. Ne modifier ni déclencheurs, ni règles par défaut, ni préférences existantes. Utiliser une règle fictive `ââ` → `Â` comme témoin. Aucun travail sur les dossiers dans cette mission.

## Aide et vérifications ciblées

Actualiser brièvement [F1](../src/components/HelpDialog.tsx) pour les gestes et le double-clic de retour au centrage. Préserver Présentation, Raccourcis, Version et Outils. Suivre le [diagnostic local](../docs/DIAGNOSTIC_LOCAL.md) pour les échecs pertinents. Distinguer une préférence réellement relue d’un ajustement visuel temporaire. Pas de journalisation par mouvement ni de contenu privé. Aucun envoi.

1. Compiler avec `npm.cmd run build`. Compléter le contrôle Electron de 069 avec des gestes de pointeur aux coordonnées réelles. Comparer les rectangles effectivement affichés avant et après chaque geste, indépendamment du calcul de position. Couvrir les huit directions, la poignée, ×, le double-clic et une interruption de geste.
2. En clair et sombre, comparer à 069 à taille et contenu identiques, puis fournir des captures du panneau déplacé et agrandi avec une longue liste et un modèle multiligne. Contrôler la fenêtre principale minimale de 980 × 640, la réduction après déplacement au bord, le retour en grand et l’accès aux commandes. Distinguer changement d’écran réellement essayé et simulation.
3. Vérifier réouverture et relance, profil neuf, préférence invalide ou écriture refusée, et réinitialisation durable. Pendant une modification non validée, manipuler le panneau, insérer une variable, essayer Annuler puis Valider. Comparer les règles enregistrées et le document avant et après. Vérifier le retour à une sélection arrière dans un texte défilé. Tester le témoin Â, `---`, `oeoe` et Ctrl+Z.
4. Rejouer les contrôles utiles de 069 et de F1, ainsi que ceux de la calculatrice si du code partagé change. Documenter les limites et toute divergence graphique ou fonctionnelle. Ne pas annoncer une mémorisation réussie sans vérifier la réouverture.

## Remise

Retirer les seuls résidus d’essais identifiés, arrêter ses processus temporaires, préserver les services existants et rétablir les réglages temporaires. Vérifier un lancement DEV isolé après nettoyage.

Produire `reports/069a_Fenetre_Substitutions_deplacable_et_redimensionnable_report.md` selon les rubriques du dépôt. Inclure commandes, résultats, comparaisons visuelles, limites, bilan du nettoyage et courte recette humaine. Contrôler le diff et l’index. **Rapport, commit et push sur `origin/main`, même pour un verdict PARTIEL, NO-GO ou BLOQUÉ.** Publier seulement les livrables de 069a. Aucun push forcé. Comparer `git rev-parse HEAD` au SHA de `git ls-remote origin refs/heads/main`, vérifier les livrables distants et `git status --short --branch`. Transmettre verdict, liens et SHA vérifié, ou préciser le blocage.

**Arrêt pour la recette humaine de David, sans lancer la suite.** Bonne mission ! 🐿️
