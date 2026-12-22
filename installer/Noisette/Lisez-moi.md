# Noisette · Textothèque

**Choix de David le 22 décembre 2026 · Proposition B**

Noisette, l’écureuil à l’écharpe verte, glisse un parchemin dans la bibliothèque creusée dans son chêne. Chaque texte y trouve sa place.

[Accueil](Textotheque-Accueil.png) · [Fin et Bureau](Textotheque-Fin.png) · [Empreintes des 29 ressources](SHA256SUMS.txt)

![Maquette de l’accueil de Textothèque avec Noisette, l’icône du Bureau, la fenêtre et la barre des tâches](Textotheque-Accueil.png)

## Ressources à intégrer

| Emplacement | Ressource |
| --- | --- |
| Exécutable Windows, fenêtres, barre des tâches, raccourcis, installation et désinstallation | [Windows/Textotheque.ico](Windows/Textotheque.ico) et [PNG transparents](Windows) |
| Bienvenue et fin de l’assistant | [Assistant/Cachette-100.png](Assistant/Cachette-100.png) et ses six variantes |
| En-tête des étapes intermédiaires | [Assistant/Noisette-100.png](Assistant/Noisette-100.png) et ses six variantes transparentes |
| Originaux du comparateur | [Portrait de Noisette](Sources/Noisette.png) et [La cachette](Sources/Cachette.png) |

Les deux originaux sont les rendus PNG du choix B de `Textotheque-Mascottes.html`. Le portrait mesure 361 × 361 px et la scène 374 × 716 px. La scène est centrée au format du volet, sans étirement. Les quatre plus grandes scènes, de 175 % à HD, sont agrandies à partir de la même source. Contrôler leur netteté sur écran haute densité. Conserver le parchemin, l’écharpe et les niches du chêne visibles. Garder les textes dans l’interface de l’assistant.

| Dimensions en pixels | 100 % | 125 % | 150 % | 175 % | 200 % | 250 % | HD |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Scène | 202 × 386 | 269 × 515 | 336 × 643 | 403 × 772 | 430 × 824 | 534 × 1022 | 656 × 1256 |
| Portrait carré, côté | 58 | 77 | 97 | 116 | 124 | 159 | 220 |

## Préparation de la livraison Windows

Le kit est déposé pour une intégration ultérieure. La version 0.1.31 utilise encore Electron Forge et Squirrel avec les icônes de `assets/branding`. Le présent dépôt ne modifie ni l’application ni sa fabrication. Voir la [distribution Windows](../../docs/DISTRIBUTION_WINDOWS.md) et le [runbook](../../docs/RELEASE_WINDOWS_RUNBOOK.md), en particulier l’icône de désinstallation et la mise à jour d’une installation existante.

Si Inno Setup est retenu, depuis un script dans `installer`, utiliser `Noisette\Windows\Textotheque.ico` pour `SetupIconFile`, `Noisette\Assistant\Cachette-*.png` pour `WizardImageFile` et `Noisette\Assistant\Noisette-*.png` pour `WizardSmallImageFile`. Garder l’accueil et la fin visibles. Laisser les maquettes, les sources et le manifeste de contrôle hors du programme installé.

![Maquette de la fin de l’installation et du raccourci sur le Bureau](Textotheque-Fin.png)

Les deux cases de la maquette correspondent à des étapes distinctes.

- **Créer un raccourci sur le Bureau** est cochée à la première installation. En mise à jour, reprendre le choix précédent et permettre de le modifier.
- **Lancer Textothèque** est cochée à la fin de chaque installation interactive réussie. Terminer doit ouvrir une seule instance si la case est cochée. Aucun lancement si elle est décochée ou si l’installation est silencieuse.

## Contrôles

Les dix images PNG 32 bits de l’ICO correspondent octet pour octet aux fichiers Windows de 16, 20, 24, 32, 40, 48, 64, 96, 128 et 256 px. Les dimensions et la transparence des portraits ont été contrôlées. Pour vérifier les 29 ressources depuis ce dossier avec Git Bash, exécuter `sha256sum -c SHA256SUMS.txt`.

Les deux planches sont des **maquettes issues du comparateur**. Lors de l’intégration, vérifier sur CODEX_VM la lisibilité à taille réelle sur fonds clair et sombre, le rendu des écrans et le comportement des deux cases. Éprouver l’installation neuve et la mise à jour depuis la 0.1.31 sur données fictives, en retrouvant le profil, la bibliothèque active et les préférences, sans application ni raccourci en double.
