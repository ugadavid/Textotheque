# Mission 068 — Ouvrir une URL web par Ctrl + clic

**Textothèque · 22 décembre 2026 · CODEX_VM · Développement**

Coucou Codex ❤️

David veut retrouver une page web depuis ses notes sans changer leur aspect. Une URL reste du texte brut, dans la même police et la même couleur que le reste. Le seul indice visuel apparaît quand David maintient Ctrl au-dessus de l’adresse. Le pointeur devient une main. **Ctrl + clic gauche ouvre cette adresse dans le navigateur par défaut.**

## Avant de commencer

Sur CODEX_VM, contrôler dépôt, distant, branche, `git status --short` et `git diff --stat`. Préserver le travail local et synchroniser `main` par `git pull --ff-only origin main` avant intervention. Relire le brief synchronisé, [AGENTS.md](../AGENTS.md), [README.md](../README.md), [l’audit 015](../reports/015_project_state_audit.md), les rapports pertinents et le code actuel. Tenir compte de [067a](067a_Documents_speciaux_autosave_et_menus.md) si elle a été livrée entre-temps. Ne pas reprendre ses correctifs dans cette mission.

**0.1.31 du 10 décembre 2026 · Schéma 6.** Aucune nouvelle dépendance, migration, modification du format, distribution ou fabrication de Setup. Bibliothèques fictives, profil, base, historique et journaux isolés dès le premier lancement. Aucun accès aux données personnelles, au profil STABLE ou à Zenith Ice. Les substitutions et en-têtes restent pour une mission distincte. Les autres liens sont dans la Boîte.

## 1. Un geste dans le corps du texte

- Dans le `textarea` principal, sur les textes ordinaires et les cinq documents spéciaux, reconnaître les adresses déjà présentes, saisies, collées ou modifiées, y compris dans le brouillon courant. Aucun traitement à l’import ou à l’enregistrement.
- Sans Ctrl, garder le pointeur et tous les gestes d’édition natifs. Le clic place le curseur, le double-clic sélectionne, le glisser sélectionne du texte. Conserver couleur et typographie. Aucun soulignement, balisage, bouton ou infobulle supplémentaire.
- Ctrl seul au survol d’une URL valide donne la main, même si la souris était déjà immobile. Retrouver le pointeur normal au relâchement, à la sortie, à la perte de focus ou au changement de document. Actualiser la cible si le texte défile ou se redispose.
- Déclencher une seule ouverture pour un clic volontaire complet sur la même adresse avec Ctrl maintenu. Aucun départ sur simple appui, clic droit, glisser, sélection, raccourci différent, zone vide, marge, numéro de ligne ou commande masquée par un dialogue. Hors cible, préserver les gestes existants.
- Ne déplacer ni curseur, ni sélection, ni défilement pour détecter ou ouvrir. Au retour du navigateur, retrouver le document et son contexte d’écriture. Aucune insertion, substitution, modification du texte, entrée d’annulation, promotion dans Récents ou sauvegarde imputable au geste. L’autosave déjà prévu continue normalement.

## 2. Reconnaître la bonne adresse

Limiter la première version au Web. Accepter les URL absolues HTTP et HTTPS avec hôte, ainsi que les adresses commençant par `www.` avec un domaine valide. Pour ces dernières, compléter par `https://` uniquement à l’ouverture. Garder chemin, port valide, paramètres, encodage et fragment. Respecter les accents et caractères Unicode. Ne pas deviner de destination pour un domaine nu.

| Texte dans le document | Résultat attendu |
| --- | --- |
| `Voir https://example.org/a?x=1&y=2#fin.` | Garder les deux paramètres et le fragment, exclure le point final. |
| `(https://example.org/wiki/Test_(A))` | Garder la parenthèse équilibrée de l’URL, exclure celle de la phrase. |
| `« www.example.org/été »` | Ouvrir en HTTPS avec le chemin correspondant. L’affichage reste identique. |
| Deux URL sur la même ligne, séparées par du texte | Chaque clic ouvre uniquement l’adresse visée. Aucun clic actif dans l’intervalle. |
| URL longue repliée visuellement sur trois lignes | Les trois fragments ouvrent la même URL. Aucun clic actif dans les blancs autour. Un véritable saut de ligne coupe la détection. |
| Adresse incomplète, courriel, chemin Windows ou autre protocole | Aucun lancement. Ne pas récupérer un fragment `www.` à l’intérieur d’une cible refusée. |

Dans [EditorPane.tsx](../src/components/EditorPane.tsx), conserver le véritable éditeur. Examiner [textarea-geometry.ts](../src/services/textarea-geometry.ts) et [EditorLines.tsx](../src/components/EditorLines.tsx). Réutiliser les mesures adaptées. Tenir compte du texte réel du contrôle, des tabulations, des emoji, du défilement et des changements de largeur. Si un miroir est utilisé, y placer du texte brut et tester les rectangles des fragments. Le grand rectangle englobant une URL repliée inclut des zones vides. Éviter de reconstruire tout le document à chaque mouvement ou frappe. Vérifier la réactivité sur un texte long.

## 3. Ouverture externe et diagnostic local

- Une action dédiée et typée via [le preload](../electron/preload.cts) et [le processus principal](../electron/main.ts). Conserver l’isolation existante. Contrôler l’émetteur IPC et revalider la destination finale côté principal avec le parseur URL avant tout appel à `shell.openExternal`. Seuls `http:` et `https:` avec hôte valide sont admissibles. Refuser les formes ambiguës, identifiants intégrés, caractères de contrôle et autres protocoles. Aucune commande système générique exposée au renderer. [Consignes Electron](https://www.electronjs.org/docs/latest/tutorial/security).
- Aucun accès réseau de Textothèque pour détecter, vérifier, précharger ou prévisualiser une adresse. Aucune navigation dans la fenêtre Electron. L’ouverture externe résulte uniquement du geste explicite. Aucun gestionnaire de courrier ni traitement de liens locaux ou internes.
- Suivre [le diagnostic de 065](../docs/DIAGNOSTIC_LOCAL.md). Contrôler la destination transmise et le résultat de la demande au système. Une remise acceptée par le système ne prouve pas le chargement de la page. Indiquer précisément ce qui est vérifié. Un refus ou échec avéré donne un message sobre et une trace locale adaptée. Un geste abandonné reste hors des erreurs. Aucun faux succès si l’issue est inconnue.
- Ne consigner ni URL, domaine, paramètres, jeton, texte, chemin, identifiant métier ni exception brute dans le journal, la console ou l’aperçu du signalement. Utiliser des adresses fictives pour les preuves. Aucun envoi à My Tickets.
- Mettre à jour F1 dans les rubriques existantes, notamment Raccourcis. Expliquer Ctrl + clic et le navigateur par défaut. Préserver les quatre onglets.

## 4. Recette ciblée

1. Tester les exemples du tableau avec l’adresse attendue indépendamment du détecteur. Couvrir les bornes, la ponctuation, les refus et les entrées invalides directement à la frontière IPC.
2. Dans Electron, utiliser des gestes à coordonnées réelles dans le contrôle, avec un intercepteur de test au dernier appel externe. Comparer **destination exacte et nombre d’appels**. Tester Ctrl avant et après le survol, relâchement, clic ordinaire, double-clic, glisser et changement de cible. Tester avec et sans numéros de ligne, après défilement et redimensionnement, en clair et sombre.
3. Vérifier un ancien document, un texte spécial et un brouillon avec sélection arrière. Comparer contenu, sélection, défilement, état de sauvegarde et données SQLite avant et après. Vérifier recherche, Aller à la ligne, Ctrl + flèches, annulation de saisie, autosave et retour depuis le navigateur.
4. Simuler un rejet de l’ouverture, contrôler le diagnostic expurgé et l’absence de perte de saisie. Dans le rapport, distinguer la simulation de l’ouverture réelle. Réserver à David le contrôle visuel du navigateur par défaut si le banc ne peut pas l’attester.
5. Compiler avec `npm.cmd run build`. Ajouter un contrôle reproductible et jouer les tests concernés, notamment preload, position, diagnostic et aide. Fournir des captures clair/sombre sans décoration du texte. Si le curseur est absent des captures, vérifier aussi le style effectif et préciser la limite.

## 5. Remise

Retirer uniquement les résidus de test identifiés, préserver les services existants, rétablir les réglages temporaires et vérifier le lancement DEV après nettoyage sur profil isolé. Dans `reports/068_URL_web_par_Ctrl_clic_report.md`, reprendre les rubriques du dépôt, les commandes, les résultats vérifiés, limites, captures, bilan de nettoyage et une courte recette humaine.

Contrôler le diff et l’index. **Rapport, commit et push sur `origin/main`, même pour un verdict PARTIEL, NO-GO ou BLOQUÉ.** Publier seulement les livrables de 068, sans push forcé. Comparer `git rev-parse HEAD` au SHA de `git ls-remote origin refs/heads/main`, vérifier les livrables distants et `git status --short --branch`. Transmettre verdict, liens et SHA vérifié ou blocage précis. **Arrêt pour la recette humaine de David, sans lancer la suite.**

Bonne mission ! ❤️
