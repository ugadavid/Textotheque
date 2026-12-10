# Mission 064 — Release Windows 0.1.31 et livraison pour Zenith Ice

**Date :** 10 décembre 2026  
**Nature :** release Windows finale / livraison.  
**Décision explicite de David :** passage **0.1.30 → 0.1.31**.  
**Date de release :** **2026-12-10**.  
**Schéma SQLite :** reste **5**.  
**Niveau runbook :** **C — artefact final de livraison**.

## 1 — Contexte

La STABLE actuelle sur Zenith Ice est déjà en **0.1.30**.

Les missions 060 à 063 et 062a ont ajouté ou corrigé notamment :

- correction du focus de Ctrl+F ;
- recherche dans le document courant ;
- unification du champ de recherche global/local/avancé ;
- numéros de ligne ;
- Aller à la ligne ;
- rubrique Aide ;
- F1 ;
- calculatrice flottante avec insertion dans le texte.

David a validé humainement ces évolutions sur CODEX_VM.

La 0.1.31 doit être la première release Windows qui les embarque toutes ensemble.

---

# 2 — Références obligatoires

Avant intervention, lire au minimum :

- `AGENTS.md` ;
- `docs/RELEASE_WINDOWS_RUNBOOK.md` ;
- `docs/DISTRIBUTION_WINDOWS.md` ;
- rapport 059 — dernière release finale 0.1.30 ;
- rapports 060, 060a, 061, 062, 062a et 063.

Appliquer le runbook existant ; ne pas inventer un nouveau processus.

---

# 3 — Bump explicite vers 0.1.31

David autorise explicitement le passage :

`0.1.30 → 0.1.31`

Mettre à jour de façon cohérente :

- `package.json` ;
- `package-lock.json` à la racine ;
- `package-lock.json` dans `packages[""]`.

Nouvelle version :

`0.1.31`

Ne pas toucher au schéma SQLite : **5**.

---

# 4 — Date de release

Mettre à jour la source unique créée en 062 :

`src/app-release.ts`

Valeur attendue :

`2026-12-10`

L’onglet Aide → Version doit donc afficher :

**Textothèque 0.1.31**  
**10 décembre 2026**  
**Schéma 5**

Ne pas utiliser une date de build dynamique.

---

# 5 — Identités techniques inchangées

Conserver strictement :

- package / produit Squirrel : `Textotheque` ;
- EXE : `Textotheque.exe` ;
- Setup : `Textotheque Setup.exe` ;
- AppUserModelID : `com.squirrel.Textotheque.Textotheque` ;
- installation : `%LOCALAPPDATA%\Textotheque` ;
- profil STABLE : `%APPDATA%\Textotheque` ;
- profil DEV : `%APPDATA%\Textotheque-Dev` ;
- ICO canonique actuel.

Titre visible attendu en STABLE :

`Textothèque · 0.1.31`

Titre DEV :

`Textothèque DEV · 0.1.31`

---

# 6 — Vérifications ciblées avant gel

Avant fabrication, vérifier au minimum :

- `npm.cmd run build` ;
- identité/version/runtime ;
- recherche globale Ctrl+F ;
- recherche locale Ctrl+Shift+F ;
- numéros de ligne / Aller à la ligne ;
- Aide/F1 ;
- calculatrice ;
- insertion résultat/déroulé ;
- Corbeille readonly ;
- palette de caractères ;
- autosave.

Réutiliser les tests ciblés existants des missions 060–063.

Pas besoin de rejouer arbitrairement toutes les suites DB si les domaines n’ont pas changé.

---

# 7 — Geler la source avant fabrication

Ordre attendu :

1. bump version/date ;
2. tests ciblés ;
3. commit/push du code source ;
4. vérifier `origin/main` ;
5. relever le commit source exact ;
6. `git status --short` vide ;
7. `git diff --check` ;
8. fabriquer depuis ce commit propre et gelé.

Le manifeste final doit contenir :

- version 0.1.31 ;
- commit source exact ;
- `dirty: false`.

Le rapport final peut être publié dans un commit documentaire distinct après fabrication ; il doit alors distinguer clairement commit source et commit rapport.

---

# 8 — Fabrication Windows

Lancer :

`npm.cmd run release:win`

Staging attendu :

`dist-release\Textotheque-0.1.31\`

avec au minimum :

- `Textotheque Setup.exe` ;
- `Textotheque-0.1.31-full.nupkg` ;
- `RELEASES` ;
- `manifest.json`.

Recalculer tailles et SHA-256.

---

# 9 — Qualification du package final

Exécuter au minimum selon le runbook :

- `npm.cmd run test:packaged-smoke` ;
- `npm.cmd run test:app-identity` ;
- `npm.cmd run test:runtime-profile` ;
- `npm.cmd run test:installer-smoke` lorsque la fixture STABLE fictive installée est identifiée.

Vérifier dans le package final :

- version 0.1.31 ;
- schéma 5 ;
- renderer local `file://` ;
- titre `Textothèque · 0.1.31` ;
- profil STABLE historique ;
- icône actuelle ;
- Aide → Version = 0.1.31 / 10 décembre 2026 ;
- absence de données privées embarquées.

---

# 10 — Qualification explicite 0.1.30 → 0.1.31

Cette mise à jour doit être réellement qualifiée sur CODEX_VM.

Si la STABLE fictive 0.1.30 de provenance connue issue de 059 est toujours disponible :

1. identifier son origine et ses sentinelles ;
2. vérifier qu’aucun processus Textothèque ne tourne ;
3. relever l’état avant ;
4. exécuter le Setup 0.1.31 ;
5. relancer depuis le raccourci installé ;
6. relever l’état après ;
7. comparer.

Vérifier la conservation :

- bibliothèques fictives ;
- données métier ;
- bibliothèque active ;
- historique des bibliothèques ;
- préférences existantes ;
- thème ;
- positions/prefs UI déjà présentes lorsque raisonnablement comparables ;
- intégrité SQLite.

Vérifier qu’il reste :

- une seule application ;
- un seul raccourci Démarrer ;
- mêmes chemins ;
- même AppUserModelID.

Si la fixture 0.1.30 n’est pas clairement identifiable, ne pas improviser : documenter la limite.

---

# 11 — Recette ciblée post-install de la 0.1.31

Sur la STABLE fictive 0.1.31 installée, vérifier au minimum :

## Recherche

- Ctrl+F ;
- Ctrl+Shift+F ;
- recherche avancée ;
- un seul champ visuel.

## Affichage

- Numéros de ligne ;
- Ctrl+Shift+L ;
- Aller à la ligne / Ctrl+Shift+G.

## Aide

- F1 ;
- accès directs aux quatre onglets ;
- Version = 0.1.31 / 10 décembre 2026 ;
- Raccourcis incluent les nouveautés.

## Calculatrice

- Ctrl+Shift+C ;
- calcul simple ;
- déplacement ;
- historique de session ;
- insertion résultat dans un texte fictif ;
- insertion déroulé ;
- boutons désactivés en Corbeille.

## Éditeur

- palette caractères ;
- dirty/autosave ;
- focus/caret ;
- TODO.

Cette recette doit rester ciblée et proportionnée.

---

# 12 — Icône

L’icône actuelle a été validée sur Zenith Ice en 0.1.30.

Ne pas la modifier.

Vérifier simplement que :

- Setup ;
- EXE packagé ;
- EXE installé

embarquent l’ICO canonique attendu.

Le contrôle `scripts/check-windows-icon.py` peut être rejoué comme en 059.

---

# 13 — Dossier final de remise

Créer :

`C:\Users\codex\Documents\Livraisons\Textotheque-0.1.31-ZI\`

Conformément à la convention de la boîte contre l’oubli.

Y placer exactement :

- `Textotheque Setup.exe`
- `manifest.json`
- `SHA256SUMS.txt`
- `README_TRANSFERT_ZI.txt`

Les binaires restent hors GitHub.

---

# 14 — README de transfert

Le README doit contenir :

- version 0.1.31 ;
- date 10 décembre 2026 ;
- commit source exact ;
- taille du Setup ;
- SHA-256 du Setup ;
- rappel : sauvegarder la vraie bibliothèque sur ZI ;
- fermer Textothèque ;
- vérifier le hash ;
- installer le Setup par-dessus la 0.1.30 ;
- relancer depuis le raccourci habituel.

Recette ZI proposée :

1. vérifier titre 0.1.31 ;
2. vérifier vraie bibliothèque active ;
3. ouvrir quelques documents/dossiers ;
4. Ctrl+F ;
5. Ctrl+Shift+F ;
6. numéros de ligne ;
7. Aller à la ligne ;
8. F1 ;
9. calculatrice ;
10. insérer un petit résultat dans un texte temporaire ou brouillon ;
11. vérifier préférences habituelles.

---

# 15 — Hash final

Depuis le dossier de remise :

`Get-FileHash -LiteralPath '.\Textotheque Setup.exe' -Algorithm SHA256`

Comparer avec :

- staging ;
- manifeste ;
- SHA256SUMS.

Les trois doivent concorder.

---

# 16 — Frontière CODEX_VM / Zenith Ice

Codex :

- travaille uniquement sur CODEX_VM ;
- prépare et qualifie ;
- ne transfère rien vers ZI ;
- n’installe rien sur ZI ;
- n’ouvre aucune donnée personnelle réelle.

David :

- transfère manuellement ;
- vérifie le hash ;
- sauvegarde sa vraie bibliothèque ;
- installe sur Zenith Ice ;
- réalise la recette réelle.

---

# 17 — Rapport

Créer :

`reports/064_Release_Windows_0.1.31_et_livraison_ZI_report.md`

Le rapport doit préciser :

- commit source de release ;
- éventuel commit documentaire final ;
- version 0.1.31 ;
- date 10 décembre 2026 ;
- titre DEV/STABLE ;
- schéma 5 ;
- tests exécutés et non exécutés ;
- résultat de la mise à jour fictive 0.1.30 → 0.1.31 ;
- état des données/préférences avant/après ;
- staging ;
- dossier de remise ;
- taille du Setup ;
- SHA-256 ;
- contenu exact du dossier de remise ;
- limites éventuelles ;
- verdict **GO-LIVRAISON / PARTIEL / NO-GO**.

Publier sources et rapport sur `origin/main`.

Vérifier :

- SHA distant ;
- worktree final propre ;
- branche synchronisée.

**S’arrêter après 064. Ne lancer aucune mission suivante.**
