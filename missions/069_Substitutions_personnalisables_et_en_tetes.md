# Mission 069 — Substitutions personnalisables et en-têtes à la demande

**Textothèque · 22 décembre 2026 · CODEX_VM · Développement**

Coucou Codex ❤️

David écrit souvent le même en-tête, parfois plusieurs fois dans une note. Il veut pouvoir le produire en tapant `---` là où il écrit. Il veut aussi retrouver les raccourcis typographiques qu’il aime dans TRAME et créer ses propres modèles avec des variables. Le tout reste du texte brut, modifiable et annulable.

## Point de départ

Sur CODEX_VM, contrôler dépôt, distant, branche, `git status --short` et `git diff --stat`. Préserver le travail local et synchroniser `main` par `git pull --ff-only origin main` avant intervention. Relire le brief synchronisé, [AGENTS.md](../AGENTS.md), [README.md](../README.md), [l’audit 015](../reports/015_project_state_audit.md), les rapports pertinents et le code actuel. Tenir compte de [067a](../reports/067a_Documents_speciaux_autosave_et_menus_report.md) et [068](../reports/068_URL_web_par_Ctrl_clic_report.md).

Base vérifiée avant le brief, `86bbf64`. Conserver **0.1.31 du 10 décembre 2026, schéma 6**, le format des documents et les dépendances. Aucun Setup ni migration. Isoler profil, préférences, bibliothèques fictives, historique et journaux dès le premier lancement. Aucun accès aux données personnelles, au profil STABLE ou à Zenith Ice. Aucun changement dans TRAME.

## 1. Première utilisation

Activer le moteur par défaut dans le corps éditable des documents ordinaires et des cinq documents spéciaux. Fournir ces règles comme entrées modifiables de la même table que les règles personnelles.

| Déclencheur | Résultat | Position proposée par défaut |
| --- | --- | --- |
| `çç`, `àà`, `éé`, `èè` | `Ç`, `À`, `É`, `È` respectivement | Début de mot |
| `oe`, `oeoe` | `œ`, `Œ` | Partout dans le texte |
| `ae`, `aeae` | `æ`, `Æ` | Partout dans le texte |
| `---` | En-tête ci-dessous | Début de ligne |

Le début de mot accepte le début du texte ou un caractère précédent extérieur au mot. Tenir compte des lettres Unicode, marques combinantes, chiffres et du trait de soulignement. Ainsi `éé` donne `É`, mais « créé » et « agréé » restent intacts. Le début de ligne désigne la première colonne d’une ligne **logique**, y compris la première du texte. Un retour visuel à la ligne ne suffit pas.

### Modèle initial de l’en-tête

```text
-- -----------------------------------------------------------------
-  {titre} : {date} à {heure}
```

Le modèle se termine par **un saut de ligne**. Le curseur arrive au début de la ligne suivante, juste avant le texte qui suivait le déclencheur. Ne rien créer à l’ouverture ni à la création d’un document. On peut recommencer autant de fois que souhaité, sans toucher aux en-têtes précédents.

**Témoin de recette.** À 10 h 18 locales le 22 décembre 2026, dans le document de fonction TODO NOW! renommé Quick, taper trois tirets en début de ligne produit exactement ceci, puis le saut de ligne.

```text
-- -----------------------------------------------------------------
-  Quick : 22/12/2026 à 10:18
```

- `{titre}` reprend le titre courant affiché dans l’éditeur, y compris un renommage en cours, avec le libellé de repli habituel si vide. Le rôle du bouton et la liste des fonctions de 067a restent inchangés.
- `{date}` donne le jour local au format `JJ/MM/AAAA` et `{heure}` l’heure locale sur 24 h au format `HH:mm`. Utiliser un seul instant par expansion, recalculé à chaque usage. Une modification ultérieure du titre ou de l’horloge ne change rien au texte inséré.
- Variables répétables, facultatives et combinables. Analyse en un seul passage. Les valeurs sont littérales, même si le titre contient `{heure}`. Accepter `{{` et `}}` pour écrire des accolades littérales. Signaler une variable inconnue ou mal formée avant validation. Texte brut uniquement, sans expression, script, HTML interprété ou action externe.

## 2. Personnalisation

Ajouter **Outils → Substitutions…** dans le menu natif. Ouvrir un panneau unique dans le style existant. Garder la barre d’écriture intacte. Rendre les commandes utilisables au clavier, en clair et sombre, y compris à la taille minimale de fenêtre.

- Un interrupteur général et une liste lisible avec état actif, déclencheur, position et aperçu du remplacement. Permettre d’ajouter, modifier, désactiver, réactiver et supprimer chaque règle, y compris celles fournies.
- Édition multiligne fidèle aux espaces et sauts de ligne finaux. Proposer les trois positions du tableau, des boutons pour insérer les variables au curseur du modèle et un aperçu du résultat sans modifier le document. Sans document, indiquer clairement le titre d’exemple. Une règle personnalisée comme `gptt` → `Coucou mon GPTouille<3` doit pouvoir être créée par David. Ne pas la préinstaller.
- Déclencheur littéral, sensible à la casse, non vide, sans espaces ni retour de ligne. Rejeter doublons exacts, modèle vide et valeurs invalides avec une explication près du champ. Accepter les préfixes communs. Appliquer les changements à la validation, permettre d’annuler sans effet. Préserver focus, sélection, défilement et brouillon au retour.
- **Portée du réglage retenue pour 069** — un jeu de règles par profil local, disponible dans ses différentes bibliothèques, isolé entre DEV, TEST et STABLE. Le panneau précise cette portée. Garder l’état global, les règles désactivées et les suppressions après relance, y compris une liste volontairement vide.
- Traiter les modèles comme des préférences applicatives privées. Stockage local durable dans le profil via le processus principal, API IPC typée et étroite, validation à la lecture et à l’écriture. Préserver l’isolation Electron. Écriture atomique et relecture avant confirmation. En cas d’échec, conserver le dernier état fiable et laisser les modifications récupérables. Ne jamais écraser silencieusement des réglages illisibles.

## 3. Saisie et annulation

Partir du vrai `textarea` de [ContentEditor](../src/components/EditorPane.tsx) et du flux de brouillon de [App.tsx](../src/App.tsx). Garder la saisie ordinaire fluide. Examiner uniquement le contexte utile au curseur. Éviter tout aller-retour IPC par frappe.

1. Déclencher dès la dernière frappe directe, sans espace obligatoire, temporisation ni touche de validation. Départager les règles admissibles par la plus longue séquence **réellement tapée** au même endroit. Si `oe` est déjà devenu `œ`, poursuivre par `oe` doit donner **un seul** `Œ`. Même logique pour `aeae` et les préfixes personnalisés. Ne jamais fusionner avec une ligature préexistante ou collée. Une pause ou l’autosave ne change pas le résultat.
2. Conserver assez de contexte de frappe pour ces chevauchements. L’invalider sur déplacement, nouvelle sélection, composition, collage, suppression, perte de focus, changement de règle, de document ou de bibliothèque. Ne jamais réinterpréter un remplacement produit par le moteur. Les tirets du séparateur ne déclenchent rien.
3. **Ctrl+Z immédiatement après la substitution restaure la saisie littérale complète en une fois**, avec le curseur après elle, sans redéclenchement. Exemples attendus, `Œ` → `oeoe` et en-tête complet → `---`. Préserver l’historique avant et après cette action, y compris le rétablissement habituel de l’éditeur et la frappe qui suit. Un rétablissement restitue le même en-tête horodaté. Éprouver ce point tôt dans Electron. Aucun historique global détournant les raccourcis des autres champs.
4. Remplacer exclusivement la plage voulue, y compris en milieu de texte ou après saisie sur une sélection. Préserver le voisinage, les emoji, le défilement et les positions. Utiliser le flux normal de modification, autosave vérifié, reprise par Ctrl+S et protection des brouillons de 065–067a. Une ancienne réponse ne doit jamais rétablir une substitution annulée.
5. Exclure titres, notes internes, recherche, champs du panneau, Corbeille et toute lecture seule. Une règle désactivée et un moteur coupé laissent la frappe intacte. Aucune conversion au chargement, au collage, au glisser-déposer, à l’import, à la restauration, à l’insertion depuis la calculatrice ou à l’enregistrement. Ne pas intervenir dans une composition IME ni détourner les touches mortes, AltGr, Tab ou les raccourcis.
6. Préserver les URL de 068 pendant la frappe et l’édition, y compris leurs paramètres, fragments et chemins contenant `oe`, `ae` ou `---`. Reconnaître aussi le contexte web en cours de saisie après `https://`, `http://` ou `www.`. Garder Ctrl + clic, recherche, numéros de ligne et Aller à la ligne opérationnels.

## 4. Aide, diagnostic et recette

Dans F1, conserver Présentation, Raccourcis, Version et Outils. Expliquer comment personnaliser les règles, leur portée, la position, les variables, l’en-tête et Ctrl+Z. Signaler que les ligatures « partout » peuvent transformer une suite voulue telle quelle, par exemple dans `coexister`. Montrer comment annuler ou désactiver une règle.

Suivre le [diagnostic local](../docs/DIAGNOSTIC_LOCAL.md). Vérifier que le jeu validé est bien celui relu et actif. Si une substitution échoue, préserver la saisie et signaler l’écart. Distinguer succès vérifié, annulation volontaire, échec et issue inconnue. Aucune trace par frappe, aucun déclencheur, modèle, titre, contenu, chemin privé, URL ou exception brute dans les traces, la console ou les signalements. Aucune transmission. La politique de compression des journaux reste hors périmètre.

### Preuves attendues sur données fictives

- **Moteur** — tester chaque règle, les positions, les préfixes courts et longs, les variables et accolades, les accents et l’absence de récursion. Utiliser une horloge contrôlée autour de minuit et des résultats attendus écrits indépendamment du moteur.
- **Éditeur Electron** — exercer de vraies frappes et Ctrl+Z, y compris saisie lente interrompue par l’autosave, `coeur` → `cœur`, `créé` inchangé, `oeoe`, `aeae`, `https://example.org/coeur?mot=oeoe#---` et `www.example.org/ae`. Essayer une règle personnelle courte et sa variante longue. Vérifier la saisie littérale après annulation, puis le rétablissement, les modifications antérieures et suivantes. Distinguer les gestes physiques restant à essayer sur AZERTY des simulations.
- **Documents** — ancien texte ordinaire et cinq rôles, dont Quick. Insérer deux en-têtes à des heures différentes, renommer entre les deux. Comparer texte réel, sélection, curseur, défilement et contenu SQLite après autosave et relance. Vérifier lecture seule, insertion par calculatrice, sélection arrière, document long et absence de modification hors cible.
- **Préférences** — création, modification, validation refusée, annulation, désactivation par règle et globale, suppression de la dernière règle, relance, deux bibliothèques d’un profil et deuxième profil isolé. Simuler une écriture refusée ou silencieusement incorrecte. Contrôler message, état réellement actif, diagnostic expurgé et reprise.
- **Intégration** — `npm.cmd run build`, contrôles reproductibles ciblés du moteur et d’Electron, puis non-régression des parcours concernés, notamment preload, autosave, position, URL, diagnostic et F1. Fournir des captures lisibles en clair et sombre du panneau et du résultat dans Quick. Préciser les limites des tests.

## 5. Remise

Retirer les seuls résidus d’essais identifiés, arrêter ses processus temporaires, préserver les services existants et rétablir les réglages temporaires. Vérifier le lancement DEV après nettoyage sur profil isolé.

Produire `reports/069_Substitutions_personnalisables_et_en_tetes_report.md` selon les rubriques du dépôt, avec commandes, résultats, limites, captures, bilan de nettoyage et courte recette humaine. Contrôler le diff et l’index. **Rapport, commit et push sur `origin/main`, même pour un verdict PARTIEL, NO-GO ou BLOQUÉ.** Publier seulement les livrables de 069, sans push forcé. Comparer `git rev-parse HEAD` au SHA de `git ls-remote origin refs/heads/main`, contrôler les livrables distants et `git status --short --branch`. Transmettre verdict, liens et SHA vérifié, ou préciser le blocage.

**Arrêt pour la recette humaine de David. Ne pas lancer la mission suivante.**

Bonne mission, et attention aux 42 noisettes ! ❤️
