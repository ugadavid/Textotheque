# 062 — Rubrique Aide, fenêtre unique et accès directs

**10 décembre 2026 · CODEX_VM · GO technique pour recette humaine**

## Aide intégrée

Le menu natif **Aide**, à droite d’**Outils**, ouvre directement Présentation, Raccourcis, Version ou Outils dans un dialogue du renderer. Le menu transmet l’onglet demandé par le preload. Une autre demande change l’onglet et y remet le focus dans la même instance. Le panneau utilise l’icône canonique et les couleurs du thème actif.

La présentation décrit la bibliothèque locale, l’écriture et la sauvegarde automatique, les dossiers, les statuts, les favoris, les notes et le TODO. Elle distingue la recherche dans la bibliothèque de la recherche dans le document et l’export d’un texte de la sauvegarde d’une bibliothèque entière.

## Raccourcis et métadonnées

- **Édition** — Ctrl+N, Ctrl+S, F2, Tab et Ctrl+↑ / Ctrl+↓.
- **Recherche** — Ctrl+F et Ctrl+Shift+F. Entrée et Maj+Entrée parcourent les occurrences locales.
- **Navigation et affichage** — Ctrl+Shift+T pour le TODO, Ctrl+Shift+L pour les numéros de ligne, Ctrl+Shift+G pour aller à la ligne.
- **Outils et contexte** — Ctrl+Shift+U pour la palette. Entrée et Échap sont décrites selon la saisie ou le panneau actif.

Le test compare les raccourcis affichés aux accélérateurs réels du menu Electron et contrôle les gestes du renderer. La page Version reprend la version de `package.json` via l’injection existante, le schéma canonique du processus principal et le profil déterminé par Electron. La date de release est définie dans `src/app-release.ts`, affichée en français et maintenue selon le runbook Windows.

L’onglet Outils donne le rôle d’Electron, React, TypeScript, Vite, SQLite, better-sqlite3, Electron Forge et Squirrel.Windows. Vite extrait les versions exactes des paquets du lockfile et la version de SQLite de l’en-tête livré avec better-sqlite3. Pour Squirrel.Windows, le numéro affiché est explicitement celui du **maker**. Les données, les textes et l’icône sont intégrés au build.

## Clavier et cohabitation

Le dialogue modal retient la tabulation. Les flèches gauche/droite changent d’onglet, Début et Fin atteignent les extrémités. Échap et × ferment le panneau et rendent le focus à l’élément précédent. Les raccourcis des menus d’arrière-plan sont suspendus pendant la consultation. La recherche locale et la palette restent en place.

Une confirmation, une saisie de nom de recherche, un renommage de dossier, une opération de bibliothèque en cours ou la saisie « Aller à la ligne » gardent la priorité. Dans ces situations, une demande d’aide reste neutre pour préserver la saisie en cours.

## Vérifications sur données fictives

| Contrôle | Résultat |
| --- | --- |
| `npm.cmd run build` | Compilation TypeScript, Vite et Electron réussie. Icône résolue dans les ressources locales de distribution. |
| `node scripts/electron-help-check.cjs --captures` | Réussi dans Electron. Quatre accès natifs, instance de dialogue unique, une seule BrowserWindow, navigation clavier, fermeture par Échap et ×. Retour à la sélection orientée du texte, au champ de recherche et à la palette. Brouillon encore modifié après consultation rapide, puis autosave normal. La saisie de numéro de ligne reste ouverte quand on demande l’aide. |
| Contenu et affichage | Versions vérifiées face au lockfile, raccourcis face au menu natif, date du 22 novembre 2026 et schéma 5. Captures inspectées en clair et sombre, dont les raccourcis en fenêtre de 980 × 640 avec défilement dans le contenu. |
| Hors ligne | Le même renderer compilé a été chargé en `file://` avec HTTP et HTTPS bloqués. Onglet Outils et icône accessibles, zéro requête HTTP(S) observée. |

Le parcours `file://` a été exécuté dans Electron DEV. Aucun nouveau binaire STABLE ni Setup n’a été fabriqué. La suite SQLite générale et les tests d’identité n’ont pas été rejoués. La source et l’injection de version existantes sont conservées.

## Recette humaine

1. Depuis un texte sélectionné, ouvrir **Aide → Présentation de Textothèque…** et lire la présentation.
2. Sans fermer l’aide, choisir **Raccourcis clavier…** dans le menu, puis parcourir les onglets aux flèches. Vérifier les deux gestes de 061 et la date dans Version.
3. En thème sombre, ouvrir directement **Outils et composants…**. Fermer par ×, puis recommencer avec Échap et reprendre la saisie à la sélection précédente.
