# 062a — F1 ouvre l’Aide

**10 décembre 2026 · CODEX_VM · GO pour recette humaine**

F1 est l’accélérateur natif de **Aide → Présentation de Textothèque…**, défini dans `electron/main.ts`. Il emprunte le même chemin que le clic sur cette entrée. Depuis l’éditeur, il ouvre Présentation. Depuis un autre onglet, il sélectionne Présentation et lui donne le focus dans le dialogue déjà ouvert.

L’onglet Raccourcis indique **F1 — Ouvrir l’aide** dans le groupe « Outils et commandes contextuelles ».

## Vérifications

- `npm.cmd run build` réussi en version 0.1.30.
- Recette Electron de `scripts/electron-help-check.cjs` réussie. La première tentative de lancement du serveur de test a signalé le port 5173 occupé. La fixture a ensuite utilisé le serveur Vite du dépôt déjà actif, dans un processus Electron distinct avec profil, registre et bibliothèque fictifs temporaires.
- Le test envoie F1 depuis l’éditeur puis depuis Outils. Il vérifie le focus sur Présentation, l’identité du dialogue, la présence d’une seule fenêtre et la concordance entre l’accélérateur natif et la liste affichée. Les quatre accès directs, Échap, × et la restitution de la sélection passent également. Pendant « Aller à la ligne », F1 laisse la saisie active.

## Recette humaine

Depuis un texte, sélectionner quelques caractères et presser F1. Choisir Outils, presser à nouveau F1 et vérifier le retour à Présentation dans le même panneau. Fermer avec Échap et reprendre la saisie à la sélection initiale.

Schéma 5 conservé. Aucun Setup fabriqué.
