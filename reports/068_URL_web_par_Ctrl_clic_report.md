# Rapport — 068 · Ouverture des URL web par Ctrl + clic

**GO pour recette humaine** sur CODEX_VM, le 22 décembre 2026. Compilation et huit bancs ciblés réussis. L’appel au navigateur a été intercepté. L’affichage réel dans le navigateur par défaut reste à confirmer par David.

## Objectif

Ouvrir une adresse web depuis le corps d’un document, y compris un brouillon ou un document spécial, sans modifier la présentation ni le texte.

## Fonctionnement ajouté

Maintenir Ctrl au-dessus d’une adresse HTTP, HTTPS ou commençant par `www.` fait apparaître la main, même sans déplacement de souris. Un clic gauche complet avec Ctrl sur la même adresse demande son ouverture. Relâcher Ctrl, quitter la zone, changer de cible ou glisser abandonne le geste. Sans Ctrl, le textarea conserve ses interactions natives.

Le texte affiché et enregistré reste inchangé. Le préfixe HTTPS des adresses en `www.` est réservé à la destination. Le détecteur écarte la ponctuation finale de phrase et les fermetures excédentaires, conserve les parenthèses équilibrées et s’arrête aux sauts de ligne réels. Les domaines nus, courriels, chemins Windows et protocoles non web restent inactifs.

[Capture claire sans numéros](068/clair.png) · [Capture sombre avec numéros](068/sombre.png)

Les images Electron ne contiennent pas le pointeur Windows. Le banc contrôle séparément le style calculé `pointer`, son retrait et la stabilité de la couleur, de la police, de la décoration et du fond.

## Choix techniques

- Le textarea reste le seul éditeur. Un miroir invisible de texte brut partage les mesures de la recherche. Les coordonnées suivent les bordures, le défilement et la largeur intérieure réelle. Chaque rectangle renvoyé par `Range.getClientRects()` est testé séparément.
- La mesure est différée jusqu’au survol avec Ctrl. La recherche verticale et le cache des fragments évitent de reconstruire le document au fil des mouvements. Le texte et les redimensionnements invalident le cache. Un changement de document libère le miroir et les écouteurs.
- Seul un appui sur une adresse valide avec Ctrl neutralise le placement natif du caret. La commande exige un clic de souris du navigateur sur la même occurrence. Une erreur de remise s’affiche brièvement sans déplacer le texte.
- Le preload expose uniquement la commande dédiée `openWebUrl` pour ce geste. Le processus principal contrôle la fenêtre, le cadre principal et son URL exacte selon le runtime. Il revalide la destination avec `URL` et transmet sa forme canonique à `shell.openExternal`. Seuls HTTP et HTTPS avec hôte sont acceptés. Les identifiants intégrés, contrôles, ports invalides et formes ambiguës sont refusés. Voir les [recommandations de sécurité Electron](https://www.electronjs.org/docs/latest/tutorial/security).
- Aucune requête de détection, prévisualisation ou navigation interne. Le journal `web:open` indique le refus, la demande en attente, l’échec ou l’acceptation par le système. Un succès ne prouve pas le chargement de la page. Ni l’adresse ni la raison brute du rejet ne sont consignées.

## Fichiers modifiés

- [Validation et détection](../electron/web-url.ts), [gestion du geste](../src/services/editor-web-links.ts), `src/services/textarea-geometry.ts`, `src/components/EditorPane.tsx`, `src/styles/app.css`.
- `electron/main.ts`, `electron/preload.cts`, `src/types/electron.d.ts`, `tsconfig.app.json`, `electron/diagnostic.ts` et [guide du diagnostic](../docs/DIAGNOSTIC_LOCAL.md).
- `src/components/HelpDialog.tsx` pour Présentation et Raccourcis, bancs Aide et preload, [nouveau banc Electron](../scripts/electron-web-links-check.cjs), captures et rapport.

## Vérifications effectuées

| Essai | Résultat observé |
| --- | --- |
| Syntaxe | Bornes UTF-16, deux adresses, emoji et tabulation, parenthèses, ponctuation, accents, domaine internationalisé, port, chemin encodé, paramètres, fragment et vraie coupure de ligne vérifiés. |
| Gestes | Coordonnées envoyées à Electron. Chaque fragment du lien replié sur trois rangées donne exactement une remise à la même adresse. Aucun appel dans les blancs, la marge, le gutter, sur le texte intermédiaire, en clic droit, avec un autre modificateur ou après glisser et changement de cible. |
| Contexte | Sur un texte préexistant, comparaison de la valeur, sélection arrière, défilement, état dirty et lignes SQLite, dates comprises. Clic, double-clic et glisser ordinaires vérifiés. Défilement sous le pointeur, redimensionnement, deux thèmes, numérotation, recherche locale, Aller à la ligne et Ctrl + flèches exercés. |
| Brouillon | Dans le TODO, rejet simulé puis réussite simulée. Sélection arrière et contenu inchangés, aucune écriture anticipée, autosave normal vérifié par relecture SQLite, puis Ctrl+Z opérationnel. Les quatre autres rôles ouvrent aussi le lien saisi, qui devient inactif après modification de son préfixe. |
| Frontière IPC | Les entrées invalides et la requête d’une seconde fenêtre via le vrai preload ne parviennent pas au système. Une erreur simulée contenant un marqueur sensible produit un message générique. Journal et aperçu contrôlés sans copie ni envoi. Un verdict par opération terminée. |
| Réactivité | Sur 10 001 lignes, 100 mouvements synthétiques avec Ctrl ont réutilisé un seul miroir en 170 ms au dernier passage, première mesure incluse. Mesure ponctuelle sur la VM, sans seuil de performance universel. |

### Incidents de mise au point

Les premières exécutions du banc ont atteint le délai maximal pendant la simulation d’un glisser depuis une sélection puis pendant la préparation du grand texte. Le banc démarre maintenant le glisser hors sélection et injecte le grand témoin par le setter natif et un événement input. La mesure porte sur le survol, sans mesurer la durée d’un collage massif. Le ralentissement des fenêtres de test en arrière-plan a également été désactivé dans le banc pour comparer le brouillon avant l’autosave. Aucun délai applicatif n’a changé.

## Commandes lancées

Contrôles Git initiaux et `git pull --ff-only origin main` sur main propre, déjà synchronisé à `6ade551`. Commandes finales avec sortie 0 sur données fictives isolées.

```powershell
npm.cmd run build
node scripts/electron-web-links-check.cjs --captures
npm.cmd run test:preload
npm.cmd run test:autosave
node scripts/electron-editor-position-check.cjs
node scripts/electron-diagnostic-check.cjs
node scripts/electron-help-check.cjs
node scripts/electron-editor-lines-check.cjs
node scripts/electron-search-navigation-check.cjs
```

Les erreurs provoquées des contrôles de sauvegarde et de diagnostic sont attendues. Les quatre rubriques F1 restent accessibles, avec le geste dans Raccourcis.

## Ressources temporaires

Profils, sessions, bases, registres et journaux isolés dès le lancement. L’intercepteur est installé uniquement dans le processus Electron du test. Fermeture des processus et serveurs, suppression des répertoires temporaires dédiés et retrait des captures intermédiaires après comparaison de leurs empreintes.

Après nettoyage, lancement DEV séparé via Vite et Electron avec `--textotheque-check-concurrent-runtime`, chemins de profil, session, registre et base vérifiés. « Textothèque DEV · 0.1.31 », statut v0.1.31, schéma 6, catalogue chargé sur localhost:5173. Sortie 0, profil supprimé, port libre.

## Versionnement

Application **0.1.31 du 10 décembre 2026**, schéma **6**, format et dépendances inchangés. Aucun Setup ni accès aux données personnelles, au profil STABLE ou à Zenith Ice.

## Points non traités

Aucune ouverture de courriel, de fichier ou de lien interne. Aucun traitement à l’import ou à la sauvegarde, aucune substitution et aucun changement des en-têtes.

## Risques / limites

Le banc intercepte le dernier appel à `shell.openExternal` et simule sa résolution ou son rejet. La perte puis la reprise de focus sont simulées sur la fenêtre Electron. Le navigateur Windows réel, son association de protocole et le chargement de la page restent à vérifier. La ponctuation terminale peut être ambiguë dans du texte brut, notamment si un signe final appartient réellement au chemin. Le détecteur privilégie la ponctuation de phrase.

## Suite recommandée

1. Dans une bibliothèque fictive isolée, saisir « Voir https://example.org/ » puis sélectionner quelques mots avant l’adresse.
2. Placer la souris sur l’adresse, maintenir et relâcher Ctrl. Vérifier la main puis le retour du pointeur normal.
3. Faire Ctrl + clic gauche. Vérifier une seule ouverture dans le navigateur par défaut, puis revenir à Textothèque et contrôler la sélection.
4. Essayer un lien en `www.` dans un document spécial, puis une adresse longue avec les numéros de ligne. Vérifier que les blancs ne déclenchent rien.

Arrêt pour recette humaine.
