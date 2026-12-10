# Mission 062 — Rubrique Aide : fenêtre unique et accès directs

**Date :** 10 décembre 2026  
**Nature :** fonctionnalité d’aide intégrée / documentation UI hors ligne.  
**Version :** conserver **0.1.30**.  
**Schéma SQLite :** conserver **5**.  
**Distribution :** aucun Setup.

## Intention

Textothèque est désormais une application d’usage quotidien, avec suffisamment de gestes, de raccourcis et d’identité pour mériter une vraie rubrique **Aide**.

David souhaite :

- les raccourcis clavier ;
- quelques paragraphes sobres expliquant ce qu’est Textothèque ;
- une page Version avec numéro, date et informations essentielles ;
- une page décrivant les outils/briques utilisés par Textothèque.

Décision UX :

> une seule fenêtre Aide, avec plusieurs onglets, mais un accès direct à chaque onglet depuis le menu natif **Aide**.

---

# 1 — Nouveau menu natif Aide

Ajouter un menu principal **Aide** tout à droite de la barre native.

Il contient quatre entrées :

- **Présentation de Textothèque…**
- **Raccourcis clavier…**
- **Version…**
- **Outils et composants…**

Chaque entrée doit ouvrir la **même fenêtre/panneau Aide**, directement sur l’onglet correspondant.

Pas de sous-menu supplémentaire inutile.

---

# 2 — Une seule fenêtre Aide

Créer une seule interface Aide avec quatre onglets :

1. **Présentation**
2. **Raccourcis**
3. **Version**
4. **Outils**

L’utilisateur peut ensuite naviguer librement entre les onglets sans fermer/réouvrir.

Si l’Aide est déjà ouverte et qu’une autre entrée du menu Aide est invoquée :

- ne pas créer une seconde fenêtre ;
- réutiliser l’instance existante ;
- basculer directement vers l’onglet demandé ;
- ramener l’Aide au premier plan / lui donner le focus.

---

# 3 — Choix d’implémentation

Préférer une solution légère et cohérente avec l’architecture actuelle.

Option recommandée :

- un composant renderer de type dialogue/panneau modal unique ;
- piloté par IPC depuis le menu natif ;
- sans créer quatre BrowserWindow ;
- sans nouvelle dépendance.

Une BrowserWindow Aide dédiée unique reste acceptable uniquement si Codex démontre qu’elle est réellement plus simple et mieux intégrée.

Dans tous les cas :

- une seule instance ;
- fonctionnement hors ligne ;
- aucun contenu chargé depuis le Web ;
- fermeture par × et Échap ;
- focus correct au retour vers Textothèque.

---

# 4 — Graphisme

Le graphisme vaut autant que la fonctionnalité.

La fenêtre Aide doit être :

- sobre ;
- propre ;
- cohérente avec Textothèque ;
- confortable en clair et sombre ;
- suffisamment large pour lire les raccourcis et outils ;
- sans aspect “page HTML brute” ;
- sans gros pavés de texte tassés.

Prévoir :

- en-tête Textothèque + icône actuelle si simple à réutiliser ;
- navigation d’onglets nette ;
- contenu scrollable si nécessaire ;
- hiérarchie typographique claire ;
- marges et respirations régulières.

Pas de redesign de l’application principale.

---

# 5 — Onglet Présentation

Répondre simplement à :

> Qu’est-ce que Textothèque ?

Le contenu doit rester court, concret et fidèle à l’application réelle.

Base factuelle actuelle à reformuler proprement :

- application desktop locale d’écriture, conservation, organisation et recherche de textes ;
- bibliothèque SQLite locale comme source de vérité ;
- pas de dépendance à une arborescence de fichiers pour exister ;
- documents, dossiers, TODO, statuts, favoris, notes internes ;
- recherche simple, avancée et dans le document courant ;
- sauvegarde automatique ;
- export texte volontaire ;
- sauvegarde de bibliothèque ;
- fonctionnement local et hors ligne.

Ne pas promettre des fonctions “à terme” du README comme si elles existaient déjà.

Ne pas faire de texte marketing.

Cible : quelques paragraphes courts, éventuellement une petite liste des fonctions principales.

---

# 6 — Onglet Raccourcis

Présenter les raccourcis clavier réellement disponibles.

Organiser par petits groupes lisibles, par exemple :

## Documents / édition

- Ctrl+N — Nouveau document
- Ctrl+S — Sauvegarder
- F2 — Renommer le document
- Ctrl+↑ / Ctrl+↓ — Faire défiler le texte d’une ligne sans déplacer le caret

## Recherche

- Ctrl+F — Recherche globale
- Ctrl+Shift+F — Recherche dans le document courant

## Navigation / affichage

- Ctrl+Shift+T — Ouvrir le TODO
- Ctrl+Shift+L — Afficher/masquer les numéros de ligne
- Ctrl+Shift+G — Aller à la ligne

## Outils

- Ctrl+Shift+U — Caractères spéciaux

Cette liste est une base à vérifier contre le code **réel de main après 061**.

Codex doit :

- inventorier tous les raccourcis effectivement actifs ;
- ne pas afficher de raccourci inexistant ;
- ne pas oublier ceux qui sont déjà présents ;
- éviter les doublons.

---

# 7 — Source des raccourcis : éviter la dérive

Le but n’est pas nécessairement de refaire toute l’architecture des menus, mais il faut éviter que l’aide devienne immédiatement obsolète.

Préférer une source partagée ou une petite définition centralisée lorsque c’est raisonnable.

Exemples acceptables :

- catalogue TypeScript des raccourcis utilisé à la fois par l’aide et certains labels ;
- constantes réutilisées par le menu natif et la documentation ;
- autre solution légère équivalente.

Ne pas lancer une grosse refonte des menus uniquement pour cela.

Si certains raccourcis restent définis à deux endroits pour des raisons Electron/renderer, ajouter un test ciblé qui compare la documentation affichée aux accélérateurs attendus.

---

# 8 — Onglet Version

Afficher sobrement les informations essentielles.

Minimum :

**Textothèque**  
**Version 0.1.30**  
**Date de la version : 22 novembre 2026**

Cette date correspond à la release 0.1.30 qualifiée par la mission 059.  
Ne pas utiliser la date de la mission 062 comme date de version.

Afficher également, de façon secondaire :

- schéma de bibliothèque : 5 ;
- runtime : DEV ou STABLE si simple à déterminer ;
- éventuellement Electron / plateforme si déjà disponible sans complexifier.

Ne pas transformer cet onglet en écran de diagnostic.

L’icône Textothèque actuelle peut être affichée ici.

---

# 9 — Métadonnée de date de version

La version est déjà injectée depuis `package.json` via Vite :

`__APP_VERSION__`

Pour la **date de version**, créer une source unique explicite et facile à maintenir lors des prochaines releases.

Exemples acceptables :

- petit fichier `src/app-release.ts` ;
- JSON de métadonnées applicatives ;
- champ dédié lu par Vite.

Valeur actuelle :

`2026-11-22`

L’UI l’affiche en français :

`22 novembre 2026`

Ne pas dupliquer cette date dans plusieurs composants.

Documenter dans le runbook de release qu’une nouvelle version autorisée doit mettre à jour cette date de release en même temps que le bump de version.

Pas de date automatique de build : on veut la **date de la version**, pas l’heure à laquelle DEV a été compilé.

---

# 10 — Onglet Outils et composants

Présenter les principales briques réellement utilisées par Textothèque.

Base à vérifier contre `package.json`, `forge.config.cjs` et le code :

- Electron
- React
- TypeScript
- Vite
- SQLite
- better-sqlite3
- Electron Forge
- Squirrel.Windows / maker Squirrel

Éventuellement :

- Node.js comme runtime/outillage lorsque pertinent.

Pour chaque brique :

- nom ;
- rôle en une courte phrase ;
- version réellement utilisée lorsque disponible et fiable.

Exemple de présentation :

`Electron 33.3.2 — application desktop et intégration Windows`

Ne pas afficher les versions des paquets `@types/*` comme des “outils de Textothèque”.

Ne pas inclure des bibliothèques simplement envisagées dans le README mais non installées.

---

# 11 — Versions des outils

Ne pas recopier manuellement huit numéros de version dans le composant.

Préférer une génération/source unique à partir des métadonnées du projet.

Attention aux plages npm telles que `^33.3.2` :

- l’onglet doit afficher une version lisible ;
- si le lockfile permet de déterminer la version effectivement installée/gelée, préférer cette valeur ;
- sinon afficher proprement la version déclarée en retirant seulement la syntaxe de plage si c’est explicitement documenté.

Ne pas lancer une infrastructure compliquée juste pour cela.

---

# 12 — Licences

Cette mission ne demande pas encore une page juridique complète.

L’onglet Outils peut mentionner sobrement les composants utilisés.

Ne pas copier des textes de licence complets.

Si les licences sont déjà facilement disponibles dans les métadonnées locales et fiables, Codex peut afficher le type de licence à côté de l’outil, mais ce n’est pas obligatoire pour 062.

Ne pas faire de recherche Web pendant l’exécution de l’application.

---

# 13 — Fonctionnement hors ligne

Toute l’Aide doit fonctionner :

- sans Internet ;
- en DEV ;
- en STABLE packagée.

Aucun CDN.
Aucune police distante.
Aucun fetch Web.
Aucun lien nécessaire au fonctionnement.

Des liens externes facultatifs vers les projets officiels peuvent être omis pour cette mission afin de garder l’Aide sobre.

---

# 14 — État et focus

Comportement attendu :

- ouvrir Aide → focus dans la fenêtre/panneau ;
- Échap → fermer ;
- × → fermer ;
- après fermeture → rendre le focus à l’élément pertinent de l’application principale, idéalement l’éditeur si un document était actif ;
- ouvrir une entrée différente du menu pendant que l’Aide est ouverte → changer d’onglet sans dupliquer l’interface.

Ne pas modifier le document courant, le dirty state, le caret ou la recherche en cours.

---

# 15 — Interaction avec les autres dialogues

L’Aide doit cohabiter proprement avec :

- recherche locale ;
- Aller à la ligne ;
- palette de caractères ;
- confirmations ;
- dialogue de nom de recherche enregistrée.

Éviter l’empilement incohérent de modales.

Si une modal bloquante est déjà ouverte, l’entrée Aide peut rester neutre ou fermer/refuser proprement selon l’architecture existante.

Documenter le choix.

---

# 16 — Accessibilité

Minimum :

- rôle dialog approprié si modal ;
- onglets accessibles au clavier ;
- onglet actif identifiable ;
- focus visible ;
- boutons avec aria-label si nécessaire ;
- Échap ;
- tabulation logique.

Pas besoin d’une refonte d’accessibilité globale.

---

# 17 — Tests ciblés

Créer/adapter un test Electron ciblé.

Vérifier :

1. menu Aide présent ;
2. quatre entrées ;
3. chaque entrée ouvre directement le bon onglet ;
4. une seule instance d’Aide ;
5. navigation entre onglets ;
6. Échap ferme ;
7. × ferme ;
8. focus revient correctement ;
9. clair/sombre ;
10. aucun impact document/dirty/caret ;
11. onglet Présentation ne promet pas de fonction non implémentée ;
12. onglet Raccourcis contient les accélérateurs réels ;
13. raccourcis 061 présents ;
14. version affichée = `0.1.30` issue de la source applicative ;
15. date affichée = `22 novembre 2026` issue d’une source unique ;
16. schéma = 5 ;
17. onglet Outils correspond aux dépendances réellement utilisées ;
18. pas de dépendance réseau ;
19. fonctionnement en fenêtre étroite raisonnable / scroll propre ;
20. rendu clair et sombre inspecté.

Rejouer les tests d’identité/version uniquement si la source de version injectée est modifiée.

Pas de suite DB générale.
Pas de Setup.

---

# 18 — Documentation release

Mettre à jour `docs/RELEASE_WINDOWS_RUNBOOK.md` de façon minimale pour préciser qu’au moment d’un bump de version explicitement autorisé :

- mettre à jour `package.json` / lockfile ;
- mettre à jour la **date de version** dans sa source unique.

Ne pas modifier la politique de versionnement existante.

---

# 19 — Recette humaine proposée

David vérifiera sur CODEX_VM :

1. ouvrir **Aide → Présentation de Textothèque…** ;
2. lire rapidement le texte et vérifier qu’il décrit bien l’application actuelle ;
3. cliquer les quatre onglets ;
4. fermer ;
5. ouvrir directement **Aide → Raccourcis clavier…** ;
6. comparer quelques raccourcis réellement utilisés ;
7. ouvrir directement **Version…** ;
8. vérifier `0.1.30`, `22 novembre 2026`, schéma 5 ;
9. ouvrir directement **Outils et composants…** ;
10. vérifier Electron / React / TypeScript / Vite / SQLite / better-sqlite3 / Forge / Squirrel ;
11. tester Échap et × ;
12. passer clair/sombre ;
13. vérifier qu’un texte en cours n’a pas bougé.

---

# 20 — Rapport

Créer :

`reports/062_Rubrique_Aide_fenetre_unique_et_acces_directs_report.md`

Le rapport doit préciser :

- architecture retenue pour la fenêtre Aide ;
- comportement instance unique ;
- accès directs vers chaque onglet ;
- contenu retenu pour Présentation ;
- inventaire réel des raccourcis ;
- source unique de date de version ;
- source des versions des outils ;
- comportement focus/Échap ;
- fonctionnement hors ligne ;
- tests exécutés et non exécutés ;
- recette humaine ;
- verdict GO / PARTIEL / NO-GO.

Publier code/tests/docs/rapport sur `origin/main`.

Vérifier :

- `git diff --check` ;
- commit de tous les livrables ;
- push sur `origin/main` ;
- SHA distant vérifié ;
- worktree propre et synchronisé.

**S’arrêter après 062. Conserver la version 0.1.30, le schéma 5 et ne fabriquer aucun Setup.**
