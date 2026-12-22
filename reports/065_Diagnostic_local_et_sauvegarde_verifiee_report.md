# Rapport 065 — Diagnostic local et sauvegarde vérifiée

**GO technique pour recette humaine** · CODEX_VM · 22 décembre 2026

## Objectif et diagnostic initial

Vérifier la sauvegarde du document courant et donner à David un moyen local de comprendre un incident. Au départ, la relecture existait mais ne contrôlait pas la conformité de tous les champs. La fin d’un appel pouvait donc être interprétée comme un succès malgré un écart. La console recevait aussi des exceptions brutes.

Départ sur `main` propre. `git pull --ff-only origin main` a avancé de `46b4938` à `3d395ef` pour le briefing. Lecture des consignes, de la documentation SQLite, des références de reprise et des parcours réels.

## Fonctionnement ajouté et choix techniques

- **Outils → Diagnostic…** réutilise un dialogue unique. Le journal regroupe les étapes par opération, avec détail copiable, heure locale et identifiants opaques. Le formulaire gèle les deux minutes précédant son ouverture par clic. L’aperçu inclut les commentaires privés uniquement à la demande de l’utilisateur dans le formulaire. Les commentaires ne passent jamais au processus principal.
- Les erreurs IPC sont codées une seule fois dans le journal. Le renderer ignore le rejet IPC déjà traité. La sauvegarde suit l’instantané reçu, la cible, l’écriture, la relecture puis le commit. Les étapes intermédiaires restent sans verdict. Les messages bruts et piles ne sont pas conservés.
- L’instantané transporte la bibliothèque attendue et l’identifiant du document. La transaction compare la ligne relue à toutes les valeurs normalisées et refuse un document supprimé. Seul un retour après commit valide la sauvegarde. L’interface contrôle la réponse, le contexte et la dernière requête. Une saisie plus récente reste à enregistrer. Après erreur, le brouillon reste disponible pour contrôle et reprise explicite par Ctrl+S.
- [Guide du diagnostic](../docs/DIAGNOSTIC_LOCAL.md) pour les chemins, le détail des limites et les gestes. En DEV, accès direct par `%LOCALAPPDATA%\McSkys\Logs\Textotheque\DEV\`. JSONL local, 512 Kio par fichier, 8 Mio et 14 jours par environnement, 500 événements en mémoire. Aucun transport.

## Fichiers modifiés

- Electron et SQLite dans `electron/{diagnostic.ts,main.ts,preload.cts,database.ts}`.
- Renderer dans `src/App.tsx`, `src/components/{DiagnosticDialog,HelpDialog,StatusBar}.tsx`, `src/services/{documents,errors}.ts`, `src/types/{diagnostic,electron}.d.ts` et `src/styles/app.css`.
- Trois contrôles dans `scripts/` listés ci-dessous, guide, rapport et deux captures fictives.

## Commandes lancées et vérifications effectuées

Contrôles finaux réussis, sorties 0. Les rejets provoqués dans les bancs IPC, preload et autosave sont attendus.

| Commande | Preuve |
| --- | --- |
| `npm.cmd run build` | TypeScript, Vite et Electron compilés. |
| `npm.cmd run test:db` | Contrôles SQLite existants réussis. |
| `npm.cmd run test:autosave` | Banc Electron avec IPC simulé dans `scripts/electron-autosave-check.cjs`. Temporisation, Ctrl+S, saisie B pendant A, erreur et reprise, changement de document puis de bibliothèque avec le même ID 1 sélectionné dans B. Aucun retour tardif appliqué à B. |
| `npm.cmd run test:ipc-error` et `npm.cmd run test:preload` | Rejet d’ouverture transmis sans chemin privé, contrat existant préservé. Les nouveaux appels sont exercés par le panneau complet. |
| `node scripts/diagnostic-check.cjs` | Horloge injectée uniquement dans le banc. Événements à −120001, −120000, −1 et +1 ms. Seuls les deux centraux sont retenus, même après attente simulée. Relance avec étape sans issue, ligne incomplète et champ interdit. Rotation par date et taille, purge, fichier étranger intact et mémoire plafonnée avec seuils réduits. |
| `node scripts/electron-diagnostic-check.cjs --captures` | Trois processus successifs sur profils temporaires. Electron complet, vrai preload et SQLite, base relue par connexion indépendante. Échap, ×, Tab, seconde ouverture, brouillon, focus, sélection arrière et scroll conservés. Panne disque simulée par fichier obstacle, alerte visible, copie du chemin et autosave toujours opérationnel. |
| `node scripts/electron-help-check.cjs` | F1, quatre onglets dans l’ordre, date, version et composants confrontés aux sources, focus, affichage hors ligne. |

Lancement complémentaire avec le serveur de développement Vite et `electron . --textotheque-check-concurrent-runtime`, chemins de profil, registre, base et témoins temporaires. Observé sur `http://localhost:5173/` avec preload, écriture, catalogue, titre **Textothèque DEV · 0.1.31**, version affichée v0.1.31 et schéma 5.

### Pannes provoquées dans la base fictive

1. Première sauvegarde automatique conforme. Un déclencheur SQLite refuse ensuite la modification avec `RAISE(ABORT)`. Le journal identifie `SQLITE_CONSTRAINT_TRIGGER` à l’écriture.
2. `RAISE(IGNORE)` laisse la commande sans effet. Un autre déclencheur modifie le favori après l’UPDATE. Les deux essais donnent `MISMATCH`. À chaque échec, vérification séparée de la ligne précédente intacte, du texte en édition, de l’astérisque et du statut Erreur.
3. Déclencheur retiré, Ctrl+S aboutit. Nouvelle écriture de valeurs identiques acceptée. Une mauvaise bibliothèque donne `WRONG_LIBRARY`. Relance réelle, contenu et métadonnées retrouvés, titre nettoyé, statut Final, favori, notes, dossier non classé et incident antérieur présent une seule fois.

Extrait expurgé de l’incident de relecture visible en thème sombre, avec identifiants omis.

```json
{"utc":"2026-12-22T10:11:44.656Z","environment":"TEST","component":"SQLite","action":"documents:update","step":"relecture","durationMs":1,"observed":"Relecture non conforme","severity":"error","result":"error","code":"MISMATCH"}
```

### Signalement et confidentialité

Sans erreur préalable et sans trace, annulation informative, aucune copie. Avec traces, ajout d’un événement après le clic sans modifier la capture. Copie conforme à l’aperçu avec puis sans traces, refus de copie signalé. Presse-papiers simulé dans le renderer pour préserver celui de la VM. Les marqueurs fictifs de titre, corps, notes, exception et commentaire sont absents des fichiers techniques. Les sorties du processus et la partie technique de l’aperçu ont également été contrôlées.

[Formulaire clair](065/clair.png) · [Journal sombre à largeur réduite](065/sombre.png). Les libellés PRIVE visibles dans l’éditeur sont des sentinelles fictives. Le panneau défile indépendamment lorsque la hauteur manque.

## Difficultés et nettoyage

Les premiers essais ont révélé un code SQLite étendu mal classé, une initialisation tardive du mode dégradé et une tolérance insuffisante entre horloges Electron. Corrections vérifiées. Le banc de bascule ouvre le catalogue pour sélectionner B même lorsque Non classés est replié. La modification artificielle des notes interagissait avec l’indexation, le test d’écart utilise donc le favori.

Le premier test IPC a produit un journal TEST dans la racine temporaire commune. Ce fichier précis a été identifié, supprimé et son absence vérifiée. La redirection utilise désormais le répertoire propre du test. Fermeture des connexions, processus de test et serveurs, suppression des répertoires temporaires identifiés. Port 5173 libre. Aucun service préexistant arrêté.

## Versionnement et points non traités

Version **0.1.31**, date **10 décembre 2026**, schéma **5**, identité Windows et dépendances inchangés. Aucun accès à Zenith Ice ou au profil personnel STABLE, aucune migration, aucun installateur ni ticket. Cette vérification porte sur l’enregistrement du document. La commande de copie de bibliothèque reste inchangée.

## Risques et limites

Une interruption brutale peut perdre les dernières traces asynchrones. Le test d’interruption rejoue un journal incomplet sans tuer une application réelle. La relecture confirme les valeurs dans la transaction avant son commit, sans garantie contre une modification externe ultérieure. Le succès visuel de l’Explorateur et le collage Windows réel restent à apprécier humainement.

## Suite recommandée — recette de David

1. Sur une bibliothèque fictive, modifier texte et notes, attendre « Sauvegardé », relancer et relire.
2. Sélectionner un passage, ouvrir Outils → Diagnostic…, consulter le dernier commit et ouvrir le dossier des logs. Fermer par Échap et reprendre la saisie.
3. Décrire un problème fictif, comparer l’aperçu au collage dans un éditeur local, retirer les traces, puis annuler. Vérifier la lisibilité dans les deux thèmes et l’aide F1.

Arrêt pour validation humaine.
