# Rapport — 067a · Documents spéciaux, sauvegarde automatique et menus

**GO pour recette humaine** sur CODEX_VM, le 22 décembre 2026. Compilation et dix bancs ciblés réussis. Textothèque **0.1.31 du 10 décembre 2026**, schéma **6**.

## Objectif

Distinguer la fonction permanente du titre libre et corriger les écarts des recettes 066 et 067. Les contrôles utilisent exclusivement des données fictives.

## Symptôme initial et diagnostic

| Cas | Reproduction avant correction et cause |
| --- | --- |
| Fonction et titre | La recette de David et le code 067 concordaient. Renommer TODO NOW! en Quick modifiait le bouton, son infobulle et la ligne du menu. Le contrôle final utilisait lui aussi le titre personnalisé. |
| Fenêtre minimale | Sous Windows, 980 × 640 donne 964 × 575 utiles. Avant correction, le DOM mesurait 980 px de large et les deux boutons 36 px de haut. Le minimum CSS reprenait les dimensions extérieures. La grille de Tous les textes pouvait aussi s’élargir avec le titre. |
| Dialogue périmé | Reproduit dans le [banc 067](067_Cinq_documents_speciaux_et_bouton_double_report.md). Demander un autre texte aussitôt après la saisie laissait le dialogue initial inchangé après autosave. Il ne recevait aucune confirmation de la sauvegarde du brouillon. |
| Première création | Reproduit dans Electron avant correction. Suspendre la réponse après création d’Idées, modifier la source, libérer la réponse, sauvegarder puis redemander Idées. SQLite contenait déjà la ligne 2 mais le renderer attendait encore une création. Le deuxième clic donnait `UNAVAILABLE`. |
| Libellés identiques | Reproduit avec le constructeur de menus de 067. Deux « Été » dans Atelier et le titre littéral « Été — Atelier · #1 » produisaient deux fois ce dernier libellé dans chaque menu. Le contrôle de doublons précédait le suffixe numérique. |
| Diagnostic Fichier | L’ancien test masquait l’éditeur sur le texte déjà actif. Il ne prouvait ni le résultat ni les effets SQLite d’un changement réel depuis les deux menus. |

## Fonctionnement ajouté ou correction apportée

### Rôle et titre

Le sélecteur ne reçoit plus les documents. Son bouton, les cinq choix, les infobulles et les noms accessibles utilisent les libellés de rôle. L’éditeur garde le titre libre. Le contrôle après ouverture vérifie l’identité, le titre éditable, le contenu, le focus et séparément le rôle actif et son libellé. F1 explique ce comportement.

Le banc retrouve Quick dans le champ titre, le catalogue avec badge TODO NOW!, la recherche, Récents et Favoris. Le bouton reste TODO NOW! sur le texte ordinaire et après relance. Les essais couvrent également le titre vide, des titres longs identiques, le TODO historique renommé, un homonyme ordinaire et deux bibliothèques partageant des identifiants.

### Dimensions et captures

Le corps suit la zone cliente. Les colonnes de la liste de documents peuvent se réduire. Les deux parties du bouton ont une hauteur totale de 32 px. La liste garde ses lignes de 36 px, sa coche, son focus et ses couleurs. Les autres commandes et le minimum natif restent inchangés.

| Fenêtre Windows | Zone cliente | Largeur titre / recherche | Rectangles des deux zones | Débordement horizontal de la page ou des volets |
| --- | --- | --- | --- | --- |
| 980 × 640 | 964 × 575 | 90 / 131 px | 32 / 32 px | Aucun mesuré |
| 1440 × 860 | 1424 × 795 | 192 / 278 px | 32 / 32 px | Aucun mesuré |

Les mesures couvrent les deux thèmes, l’éditeur et le catalogue, volets ouverts. Les centres verticaux correspondent aux deux boutons de panneau dans les huit configurations. Les colonnes du catalogue gardent leur défilement interne.

[Quick et TODO NOW! en sombre](067a/quick-sombre.png) · [Minimum Windows](067a/minimum-sombre.png) · [Texte ordinaire](067a/ordinaire-quick.png) · [Catalogue clair](067a/catalogue-clair.png) · [Confirmation après autosave](067a/confirmation.png)

### Confirmation et première création

La confirmation conserve la référence du contexte d’édition, du document et de la bibliothèque. Le succès vérifié doit couvrir exactement la dernière saisie. Le dialogue propose alors « Annuler » et « Continuer » avec une question adaptée à l’action. Les boutons restent montés. Aucune action ne se déclenche automatiquement.

Le banc suspend la réponse d’une sauvegarde puis modifie le texte. Il relit d’abord l’ancienne saisie en base et vérifie que la protection reste présente. Après la dernière écriture, il compare de nouveau SQLite puis valide au clavier une seule ouverture. Un refus SQLite réel maintient la protection. Ctrl+S après levée du refus permet de reprendre. Annuler à la souris ou avec Échap conserve la saisie, la sélection et le défilement. Le choix explicite de continuer sans sauvegarder reste possible.

Quand une première création aboutit trop tard, seule la ligne absente rejoint la liste de la même bibliothèque. Le banc retrouve l’unique Idées d’ID 2 au clic suivant, avec le texte source enregistré intact. Un choix plus récent reste prioritaire. Une création retardée dans A ne remplace pas le document ordinaire de même ID 6 dans B. Le rôle dans B reçoit son propre ID 7. Retour dans A et double activation vérifiés.

### Menus et diagnostic

Les titres sont normalisés en NFC, puis abrégés et qualifiés si nécessaire. Les libellés déjà présents sont réservés. Si un titre imite le numéro ajouté, le générateur utilise par exemple « Été — Atelier (document 1) » et vérifie encore l’unicité. Les 16 clics du témoin ont ouvert les huit bonnes cibles depuis chacun des deux menus. Tri français naturel, limite de 15 récents, Unicode, esperluettes, troncature et dates inchangées à la consultation contrôlés.

Depuis TODO, ouvrir un autre texte avec le textarea masqué donne **un seul** verdict `error / OPEN_FAILED` par origine. La date d’ouverture est déjà avancée et le texte est en tête des Récents. La préférence spéciale reste intacte. Rétablir l’éditeur puis refaire le parcours donne `VISIBLE` et le contenu attendu. Une annulation volontaire donne `cancelled / DISCARDED` sans promotion, changement de date ou de préférence. Les tests de relance vérifient les verdicts et l’absence de marqueurs sensibles. Les incidents de mémoire et de reconstruction du menu restent distincts.

## Choix techniques

Réutilisation du contrôle de sauvegarde 065, des opérations opaques 066 et des rôles 067. Le renderer distingue une nouvelle sélection d’une nouvelle activation de bibliothèque. Aucune modification du moteur SQLite, du preload ni du contrat IPC. Les suspensions, le masquage et les refus sont injectés uniquement par les bancs.

## Fichiers modifiés

- `src/App.tsx`, `src/components/SpecialButton.tsx`, `EditorPane.tsx`, `StatusBar.tsx`, `HelpDialog.tsx` et `src/styles/app.css`.
- `electron/file-menu.ts` pour les libellés natifs.
- [Banc des documents spéciaux](../scripts/electron-special-documents-check.cjs), [banc des menus](../scripts/electron-file-menu-check.cjs) et attente accentuée de `scripts/electron-ui-safeguards-check.cjs`.
- Ce rapport et cinq captures dans `reports/067a/`.

## Vérifications effectuées et commandes lancées

Chaque commande ci-dessous a terminé avec le code 0. Les messages d’erreur provoqués sont attendus, notamment le déclencheur de refus, la mauvaise bibliothèque et le journal indisponible.

```powershell
npm.cmd run build
npm.cmd run test:autosave
npm.cmd run test:special-todo
npm.cmd run test:catalog
npm.cmd run test:search
npm.cmd run test:db
node scripts/electron-special-documents-check.cjs --captures
node scripts/electron-file-menu-check.cjs
node scripts/electron-editor-position-check.cjs
node scripts/electron-diagnostic-check.cjs
node scripts/electron-help-check.cjs
```

Le contrôle Aide couvre les quatre rubriques, F1, le focus et la fermeture. Le banc de position contrôle aussi la relance. Les scénarios de changement d’éditeur et de bibliothèque pendant une sauvegarde restent couverts par le banc autosave.

## Ressources temporaires

Les parcours Electron réels redirigent avant chargement les profils, sessions, préférences, bases, registres et journaux vers les répertoires de test. Les processus enfants ont terminé, les racines dédiées et les captures intermédiaires identifiées ont été retirées. Aucun réglage durable ni service préexistant modifié.

Après nettoyage, lancement DEV isolé via Vite et Electron avec `--textotheque-check-concurrent-runtime`. Chemins de profil, session, registre et base vérifiés. Titre « Textothèque DEV · 0.1.31 », statut v0.1.31, schéma 6, catalogue chargé sur localhost:5173. Sortie 0, profil supprimé et port libre.

## Versionnement

Dépôt initial propre sur main à `642137b`. Avance rapide par `git pull --ff-only origin main` jusqu’au brief `2975008`. Avant publication, une seconde avance rapide jusqu’à `bc2da65` a intégré uniquement le brief suivant, sans changement du code testé. Version, date, schéma et dépendances inchangés.

## Points non traités

Aucune migration supplémentaire, aucun installateur, aucune donnée personnelle, aucun accès à Zenith Ice ni envoi de diagnostic. Le grand banc UI général et la distribution ne font pas partie des contrôles ciblés exécutés.

## Risques / limites

Les mesures correspondent à la configuration Windows de CODEX_VM. Le confort à d’autres mises à l’échelle et le rendu des libellés dans les menus Windows restent à apprécier. Les clics des menus natifs ont été exercés via Electron. La recette humaine multi-bibliothèques reste reportée. Une base v6 reste incompatible avec la STABLE limitée à la v5.

## Suite recommandée

Sur une bibliothèque fictive isolée, renommer TODO NOW! en Quick, ouvrir la liste, puis passer à un texte ordinaire. Vérifier le bouton en fenêtre minimale. Saisir une phrase et demander un autre texte immédiatement. Attendre la confirmation neutre, essayer Échap puis recommencer avec Continuer. Retrouver Quick par Favoris et vérifier le retour du curseur.

Arrêt pour validation humaine.
