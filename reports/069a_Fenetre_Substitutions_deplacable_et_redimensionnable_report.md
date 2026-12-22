# Rapport — 069a · Fenêtre Substitutions déplaçable et redimensionnable

**GO pour recette humaine** sur CODEX_VM le 22 décembre 2026.

## Objectif

Déplacer et agrandir le dialogue modal de 069 en gardant son voile, ses deux colonnes et le brouillon en cours.

## Symptôme initial

Faire glisser « Substitutions » sélectionnait le texte du titre en bleu.

## Diagnostic

Le titre était sélectionnable. Le dialogue centré par le navigateur ne possédait ni zone de déplacement ni gestion des bords. La poignée du textarea ne concernait que le modèle.

## Fonctionnement ajouté

- Glisser le titre ou la partie libre de l’en-tête déplace le dialogue. La croix reste indépendante.
- Les quatre bords et les quatre angles redimensionnent le panneau. Le coin inférieur droit porte une poignée diagonale. Le modèle garde sa propre poignée verticale.
- Double-cliquer sur l’en-tête rétablit le centrage et les dimensions initiales, puis efface la préférence. Le modèle et la règle sélectionnée restent en place.
- Annuler, Échap et × conservent la géométrie et abandonnent les modifications de règles. Valider conserve son rôle de 069. F1 décrit les gestes.

## Choix techniques

Le dialogue existant capture le pointeur sur la surface manipulée. Le calcul part du rectangle affiché au début du geste. Perte de capture, annulation du pointeur, perte du focus de la fenêtre ou redimensionnement de la zone cliente interrompent le geste et reviennent à la dernière disposition choisie. La fermeture détache les écouteurs. La sélection de texte reste disponible dans le formulaire et l’aperçu.

Le premier affichage conserve 880 × 640 px, limités à 94 % par axe. Le minimum manuel retenu est de 720 × 480 px, limité à la place disponible. Le surplus de hauteur au-delà de 640 px profite pour moitié au modèle, le reste au formulaire et à son aperçu. La liste utilise toute la hauteur disponible.

La clé locale dédiée `textotheque:substitutions-panel:v1` contient uniquement la position et les dimensions. Écriture au relâchement après changement effectif, puis relecture. Le double-clic contrôle aussi l’effacement. Un ajustement temporaire pour petite fenêtre ne remplace pas la préférence. Les erreurs de stockage utilisent le signal générique `preferences` du diagnostic local, sans coordonnées, texte ou exception brute. Aucune trace par mouvement.

## Fichiers modifiés

- [Gestion des gestes et de la préférence](../src/services/substitution-panel.ts), [dialogue](../src/components/Substitutions.tsx) et [styles](../src/components/substitutions.css).
- [Aide](../src/components/HelpDialog.tsx), [banc Electron](../scripts/electron-substitutions-check.cjs) et [contrôle F1](../scripts/electron-help-check.cjs).
- Ce rapport et cinq captures fictives dans `reports/069a/`.

## Vérifications effectuées

| Contrôle | Constat |
| --- | --- |
| Déplacement | Glisser le titre de −100 et −50 px, puis revenir par l’espace libre. Rectangles conformes, aucun titre sélectionné. Perte de capture provoquée pendant un déplacement, retour au rectangle initial et absence de mouvement résiduel. |
| Huit directions | Mesures DOM après chaque glissement de 20 px horizontalement ou 16 px verticalement, axes combinés aux angles. Côtés opposés fixes. Double-clic après chaque geste, centrage et sélection arrière dans le modèle intacts. |
| Agrandissement | De 880 × 640 à 1 110 × 812 px. Hauteur utile de liste de 384 à 556 px et de modèle de 96 à 182 px. Le dépassement vertical du formulaire passe de 14 à 0 px. La poignée native du modèle augmente ensuite sa hauteur sans changer le panneau. |
| Petite fenêtre | Ouverture centrée vérifiée en 980 × 640. Après placement au bord en grand, réduction à 980 × 640 puis retour à 1 440 × 940. Croix, Annuler et Valider accessibles malgré l’erreur de variable. Préférence inchangée et rectangle retrouvé. Minimum manuel mesuré à 720 × 480. |
| Mémorisation | Après Annuler et ×, réouverture au rectangle attendu. Après Valider et relance du processus, rectangle retrouvé à gauche 594, haut 310, largeur 720, hauteur 480. Double-clic puis nouvelle relance avec clé absente et centrage initial. JSON invalide et écriture refusée simulés, édition disponible. |
| Brouillons | Double-clic dans le modèle, sélection arrière et insertion de {titre} après manipulation. Comparaison du fichier de règles avant et après abandon. Après validation, seule la règle fictive ââ → Â a été ajoutée. Retour au document avec contenu, focus, sélection arrière 2700–2710 et défilement inchangés. SQLite intacte avant frappe. Â puis Ctrl+Z donnent ââ. |
| Régression 069 et F1 | Moteur, oeoe après autosave, annulation, rétablissement, deux en-têtes dans Quick, URL, cinq rôles, insertion calculatrice, profils, refus d’écriture, diagnostic, quatre onglets et aide hors ligne réussis. |

Le premier essai d’interruption du banc omettait le bouton gauche maintenu dans les mouvements synthétiques. Le banc transmet maintenant cet état et utilise l’identifiant du pointeur réellement capturé. Il vérifie la réception de la capture puis de sa perte.

### Comparaisons visuelles

| Thème | Référence 069 | Taille initiale 069a | Déplacé et agrandi, 27 règles fictives ou initiales |
| --- | --- | --- | --- |
| Clair | [069](069/panneau-clair.png) | [069a](069a/panneau-clair.png) | [Grand modèle](069a/agrandi-clair.png) |
| Sombre | [069](069/panneau-sombre.png) | [069a](069a/panneau-sombre.png) | [Grand modèle](069a/agrandi-sombre.png) |

Même fenêtre de 1 440 × 850, même modèle, titre Quick et heure contrôlée pour les deux comparaisons initiales. Aucun pixel différent dans la zone intérieure comparée du panneau dans les deux thèmes. Le contrôle exclut le pourtour externe et le carré inférieur droit de 22 px réservé à la poignée. Les dates du document en arrière-plan ne sont pas comparées.

[Réduction à la fenêtre minimale avec une erreur de validation](069a/minimum.png). Le panneau occupe alors les 964 × 575 px utiles, avec défilements internes.

## Commandes lancées

Contrôles Git initiaux et `git pull --ff-only origin main`. Les commandes suivantes ont terminé avec le code 0 sur profils isolés.

```powershell
npm.cmd run build
node scripts/substitutions-check.cjs
node scripts/electron-substitutions-check.cjs --geometry-only --captures
node scripts/electron-substitutions-check.cjs --captures
node scripts/electron-help-check.cjs
```

Les refus génériques de `substitutions:read` correspondent au fichier illisible provoqué et au chargement local file:// forcé par le contrôle hors ligne de F1 en DEV, déjà documentés en 069.

## Ressources temporaires

Profils, sessions, bases, registres, journaux et préférences limités aux racines fictives des essais. Fermeture des processus et serveurs, suppression des répertoires dédiés et retrait des cinq copies intermédiaires après comparaison SHA-256. Aucun réglage système modifié.

Après nettoyage, lancement Vite et Electron avec `--textotheque-check-concurrent-runtime`. Chemins de profil, session, registre et base contrôlés. Textothèque DEV · 0.1.31, statut v0.1.31, schéma 6, localhost:5173. Sortie 0, profil supprimé et port libre.

## Versionnement

Main propre, avance rapide de `86ab126` à `8a6d86f` pour le brief. Application **0.1.31 du 10 décembre 2026**, schéma **6**, formats et dépendances inchangés.

## Points non traités

Aucune modification du moteur, des règles initiales, de la calculatrice, du code partagé de positionnement ou des dossiers. Aucun Setup et aucun accès aux données personnelles, au profil STABLE ou à Zenith Ice.

## Risques / limites

Les gestes utilisent les coordonnées clientes réelles via Electron. Le changement de surface disponible est simulé en redimensionnant la fenêtre Windows. Aucun changement de moniteur physique ni d’échelle DPI testé. Les captures n’incluent pas le pointeur système. Le banc autonome de la calculatrice n’a pas été relancé, son code et ses utilitaires restent inchangés.

## Suite recommandée

1. Dans Outils → Substitutions…, sélectionner un mot du modèle, déplacer le panneau par son titre puis agrandir par le coin inférieur droit.
2. Insérer une variable, essayer Annuler puis rouvrir. Contrôler la disposition et la règle d’origine.
3. Double-cliquer sur le titre, fermer et relancer pour retrouver le centrage.

Arrêt pour la recette humaine de David.
