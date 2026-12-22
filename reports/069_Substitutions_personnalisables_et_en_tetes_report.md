# Rapport — 069 · Substitutions personnalisables et en-têtes à la demande

**GO pour recette humaine** sur CODEX_VM le 22 décembre 2026. Compilation, dix contrôles ciblés et relance DEV isolée réussis. Les gestes sur clavier physique restent à valider.

## Objectif

Produire du texte brut pendant la frappe directe dans le corps des textes ordinaires et des cinq documents spéciaux. Garder la main sur les règles, le brouillon, l’annulation et les données du profil.

## Fonctionnement ajouté

Outils → Substitutions… ouvre le panneau unique. Les neuf règles initiales sont modifiables, désactivables et supprimables. Le panneau permet de choisir la position, de composer le modèle sur plusieurs lignes, d’insérer les variables au curseur et de prévisualiser le résultat. Valider applique le jeu entier. Annuler ou Échap abandonne les changements. F1 explique notamment le cas de « coexister ».

En début de ligne logique, trois tirets insèrent le séparateur, le titre affiché et la date et l’heure locales, suivis d’un saut de ligne. Le titre vide donne « Sans titre ». Les valeurs restent littérales et les accolades doublées permettent d’écrire des variables sans les développer. Rien ne se déclenche à l’ouverture ni à la sauvegarde.

| Captures Electron sur données fictives | Clair | Sombre |
| --- | --- | --- |
| Règle et aperçu | [Panneau](069/panneau-clair.png) | [Panneau](069/panneau-sombre.png) |
| Deux en-têtes dans TODO NOW! renommé Quick | [Résultat](069/quick-clair.png) | [Résultat](069/quick-sombre.png) |

Les règles gpt, gptt et 42 visibles dans la fixture ont été ajoutées pendant le test. Elles ne sont pas livrées par défaut. L’heure de l’expansion est pilotée dans le renderer du banc. Les dates SQLite du volet Info suivent l’horloge de la VM.

## Choix techniques

- Le contexte local du textarea conserve les frappes jusqu’à la longueur du plus long déclencheur et la taille affichée de chaque unité. Le plus long suffixe admissible gagne. Une expansion compte comme une unité indivisible. Le moteur ne reparcourt jamais sa sortie. Un déplacement, une sélection, une perte de focus, un collage, une composition ou une suppression interrompent la suite. Les contrôles de mot utilisent les catégories Unicode. Le contrôle web examine le jeton au curseur quand une règle correspond.
- Le texte littéral complet est rétabli avant le remplacement d’un préfixe déjà développé. La commande native Chromium `insertText` conserve l’historique du textarea. Une sélection aussitôt rabattue sépare la frappe suivante. Ctrl+Z restitue les lettres et place le curseur à la fin. Ctrl+Y rejoue le texte déjà daté. Les autres champs gardent leur historique.
- Le flux React de modification et les contrôles d’instantané de 065–067a restent responsables de la sauvegarde. Aucun IPC ordinaire par frappe. Le moteur ne reçoit que les événements de saisie du corps éditable.
- `substitutions.json` version 1 appartient au profil Electron. Le processus principal vérifie la fenêtre et le cadre appelants, les types, les règles et l’état précédent. Il synchronise et relit un fichier temporaire voisin, le renomme atomiquement puis relit la destination. Le renderer compare le jeu reçu avant activation. Un fichier illisible reste intouché, avec avertissement et moteur suspendu. Un refus garde le brouillon du panneau ouvert.
- Le diagnostic local distingue l’attente, la confirmation après activation, l’annulation et l’échec. Aucune valeur de règle ou de document dans ces événements. Une panne de substitution conserve les caractères et déclenche un message.

## Fichiers modifiés

- [Moteur partagé](../electron/substitutions.ts), [stockage](../electron/substitution-store.ts), `electron/main.ts`, `electron/preload.cts`, `electron/diagnostic.ts`, `src/types/electron.d.ts`, `tsconfig.app.json` et [guide du diagnostic](../docs/DIAGNOSTIC_LOCAL.md).
- [Intégration au textarea](../src/services/editor-substitutions.ts), `src/App.tsx`, `src/components/EditorPane.tsx`, [panneau](../src/components/Substitutions.tsx), `substitutions.css` et `HelpDialog.tsx`.
- [Tests moteur et préférences](../scripts/substitutions-check.cjs), [parcours Electron](../scripts/electron-substitutions-check.cjs), contrôles Aide et preload, ce rapport et quatre captures.

## Vérifications effectuées

| Domaine | Résultat observé |
| --- | --- |
| Moteur | Neuf règles, mot Unicode y compris marque combinante et lettre hors BMP, ligne logique, préfixes à trois niveaux, non-récursion, échappement, titre contenant une variable, 31 décembre 23 h 59 et 1er janvier 00 h 00. Modèles et positions invalides refusés. |
| Historique | Sur une sélection arrière après 🚀, oe → œ, attente de l’autosave et relecture SQLite, puis oe → Œ. Ctrl+Z rend oeoe avec curseur après les quatre lettres. Ctrl+Y, frappe suivante, annulations antérieures et rétablissements vérifiés. Même retour littéral avec gptt après gpt. |
| Texte | Sur 250 lignes de notes, comparaison complète du voisinage. cœur, créé et Æ conformes. Les URL https et www du brief restent intactes, y compris insertion de ae dans le chemin. Déplacement entre deux lettres, insertion groupée, titre, notes, résultat 42 de la calculatrice et Corbeille exclus. |
| Documents | Les quatre premiers rôles produisent Æ. Dans TODO NOW!, premier en-tête Carnet à 10 h 17, second Quick à 10 h 18. Le rétablissement du premier conserve 10 h 17. Une réponse de Ctrl+S suspendue après écriture ne réintroduit pas le deuxième après annulation. Texte SQLite, retour dans A, relance et curseur final vérifiés. En-tête avant un emoji également contrôlé. |
| Panneau | Retour au focus, sélection arrière et scroll identiques après Échap et validation. Variable insérée au curseur, refus de doublon et de variable inconnue, désactivation ciblée et générale, réactivation générale, liste vide après relance. Même règle dans A et B. Un second profil reçoit les neuf valeurs initiales. Pied du panneau visible en 980 × 640 dans les deux thèmes. |
| Incidents | Écriture silencieuse de {} à la place du JSON attendu détectée avant renommage. Aucune destination créée, modèle toujours éditable, nouvelle validation réussie. Fichier illisible conservé au lancement. Diagnostic vérifié pour les quatre issues et l’absence de marqueurs fictifs sensibles. |
| Non-régression | Preload, autosave, positions, liens web, diagnostic, aide, numérotation et recherches réussis. Le banc Aide force aussi le fichier local hors ligne en DEV. Le contrôle de provenance refuse alors la lecture des règles car DEV attend Vite. Les quatre onglets fonctionnent. Ce détour du banc ne qualifie pas un package STABLE. |

### Incidents de mise au point

La sonde Chromium initiale regroupait la lettre suivante avec le remplacement. La séparation des groupes natifs a résolu ce point. Un refus forcé de la commande de remplacement a ensuite révélé qu’afficher l’alerte avant React pouvait perdre la dernière lettre. L’alerte est maintenant différée après la saisie. Le banc retrouve oeoe et ae littéraux dans l’éditeur puis dans SQLite. Le banc a aussi été ajusté pour sélectionner explicitement le document de B et revenir dans A avant relance.

## Commandes lancées

Contrôles Git initiaux, `git pull --ff-only origin main` puis vérification du brief synchronisé. Commandes de recette avec profils et chemins temporaires isolés, toutes terminées avec le code 0.

```powershell
npm.cmd run build
node scripts/substitutions-check.cjs
node scripts/electron-substitutions-check.cjs --captures
npm.cmd run test:preload
npm.cmd run test:autosave
node scripts/electron-web-links-check.cjs
node scripts/electron-editor-position-check.cjs
node scripts/electron-diagnostic-check.cjs
node scripts/electron-help-check.cjs
node scripts/electron-editor-lines-check.cjs
node scripts/electron-search-navigation-check.cjs
```

Les erreurs contrôlées de préférence illisible, d’origine DEV inattendue, de sauvegarde et de journalisation indisponible sont attendues.

## Ressources temporaires

Bases, historiques, profils, préférences et journaux fictifs isolés. Interceptions et horloge limitées aux processus des bancs. La première sonde bloquée sur un retour non sérialisable a été arrêtée après vérification de son PID et de sa commande. Répertoires de test, sonde et captures intermédiaires retirés après fermeture et comparaison des empreintes des images.

Après nettoyage, lancement Vite et Electron avec `--textotheque-check-concurrent-runtime`. Profil, session, registre et base redirigés et vérifiés. Titre Textothèque DEV · 0.1.31, statut v0.1.31, schéma 6, localhost:5173. Sortie 0, profil supprimé, port libre.

## Versionnement

Base synchronisée `01c1781` sur main après `86bbf64`. Version **0.1.31 du 10 décembre 2026**, schéma **6**, dépendances et format inchangés.

## Points non traités

Aucune migration, aucune fabrication de Setup, aucune intervention sur TRAME, STABLE, une bibliothèque personnelle ou Zenith Ice. Aucun envoi de diagnostic.

## Risques / limites

Les caractères et raccourcis sont envoyés à Electron par logiciel. Le test d’insertion groupée utilise `webContents.insertText`, sans toucher au presse-papiers Windows. Clavier AZERTY physique, touches mortes, AltGr, IME réel et glisser-déposer système restent à éprouver. La commande historique `execCommand` dépend du Chromium embarqué. Rejouer le banc lors d’une évolution d’Electron. Le nombre d’étapes antérieures à l’annulation immédiate dépend du regroupement natif. Une interruption après renommage et avant confirmation peut laisser le nouveau fichier sur disque sans verdict final.

## Suite recommandée

1. Sur une bibliothèque fictive, renommer TODO NOW! en Quick. Taper trois tirets en première colonne, annuler puis rétablir après le changement de minute.
2. Saisir oe, attendre la sauvegarde, puis oe. Essayer Ctrl+Z, Ctrl+Y et poursuivre la frappe. Comparer avec un œ collé.
3. Ajouter une règle gptt dans Outils → Substitutions…, essayer les variables, annuler une modification puis vérifier la règle après relance.
4. Essayer les accents, AltGr et le collage sur le clavier habituel. Contrôler le confort du panneau dans les deux thèmes.

Arrêt pour la recette humaine de David.
