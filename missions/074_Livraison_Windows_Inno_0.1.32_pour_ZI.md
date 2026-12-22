# Mission 074 — Livraison Windows Inno 0.1.32 pour Zenith Ice

**22 décembre 2026 · CODEX_VM · Windows x64 · Niveau C · Usage personnel de David**

Coucou Codex ! ❤️ Noisette a gagné contre le cuivre et reçu ses 42 noisettes. David valide la 073. Prépare maintenant la remise privée de **Textothèque 0.1.32 du 22 décembre 2026, schéma 6**, pour qu’il puisse passer de sa STABLE Squirrel 0.1.31 à Inno Setup.

## Décision de recette et périmètre

David a validé sur CODEX_VM l’assistant français, ses deux choix, le lancement, Noisette jusque dans la barre des tâches, Noël, F1 avec STABLE et Inno Setup, le diagnostic et la persistance du dossier, du texte et du favori après relance du profil fictif. La sélection avant fermeture reste incertaine. David la juge sans importance pour cette remise. **Aucun test supplémentaire ni correctif demandé sur ce point.** La transition depuis 0.1.31 relève de la qualification technique.

Le résultat attendu est un dossier local vérifié, prêt pour le transfert manuel par David. **Aucun accès à Zenith Ice, aucun transfert, aucune installation chez David, aucune publication de binaires.** Garder version, date, identité TEXO, schéma, présentation et comportement issus de 073. Aucune retouche fonctionnelle, cosmétique ou éditoriale de l’application. Aucun service en ligne. Usage privé uniquement.

## 1. Identifier précisément le Setup

- Vérifier machine, dépôt, distant, branche, SHA, `git status --short --branch` et `git diff --stat`. Préserver le travail local, synchroniser `main` par `git pull --ff-only origin main` puis relire la mission. Ne jamais forcer ni écraser un travail concurrent.
- Lire intégralement [README](../README.md), [AGENTS](../AGENTS.md), [audit initial](../reports/015_project_state_audit.md), [contrat des bibliothèques](../docs/DB_ROADMAP.md), [runbook Windows](../docs/RELEASE_WINDOWS_RUNBOOK.md), [distribution et récupération](../docs/DISTRIBUTION_WINDOWS.md), [livraison 064](../reports/064_Release_Windows_0.1.31_et_livraison_ZI_report.md) et [rapport 073](../reports/073_Passage_a_Inno_Setup_et_migration_Squirrel_report.md). Vérifier le code réel, le script Inno et le staging.
- **Choix explicite pour le niveau C** — qualifier en priorité les octets déjà fabriqués sur arbre propre au [commit source 54c1455](https://github.com/ugadavid/Textotheque/commit/54c145556d543747d86f8e5fca76fe0330ebf709) et essayés par David. Le [commit de compte rendu 7d79342](https://github.com/ugadavid/Textotheque/commit/7d79342b6b427ab275aa6c5ee37fc0986c5ab27d) et le commit de cette mission sont distincts du SHA de fabrication. Confirmer l’absence de changement affectant le produit depuis ce gel.

| Référence 073 à vérifier localement | Valeur |
| --- | --- |
| Staging | `dist-release/Inno-0.1.32-54c145556d54/` |
| Recette | `C:\Users\codex\Documents\Recettes\Textotheque-073-Inno-0.1.32\` |
| Fichier | `Textotheque-Inno-0.1.32-x64.exe` |
| Taille | 116 168 043 octets |
| SHA-256 | `28786db4f5d684e799af0ff8b3eb40f0769c5da29c539c562401313860a5a9b1` |

Recalculer taille et SHA-256 sur les exemplaires disponibles et recouper manifeste, empreintes, version, date, x64, moteur, commit et `dirty:false`. Ne pas prendre le dernier EXE trouvé par nom ou par date. Écarter le Setup Squirrel 072. En cas de divergence inexpliquée, isoler le problème et suspendre la remise. Si les artefacts ont disparu, une reconstruction depuis la source gelée propre et publiée est autorisée selon le runbook, dans un espace distinct. Documenter sa nouvelle identité, refaire la qualification complète sur ces octets et signaler toute différence à David avant transfert. Ne jamais attribuer à un nouveau binaire la recette humaine de 073.

## 2. Prouver la continuité sur CODEX_VM

**ATTENTION AUX DONNÉES.** Inventorier installation, entrées de retrait, liens, processus et emplacements de test avant intervention. Préserver les profils de David, sa recette 073, ses documents, la DEV, les sauvegardes et les anciennes livraisons. Utiliser uniquement des comptes, installations et bibliothèques fictifs dont l’isolation est établie, y compris registre Windows, raccourcis, stockage Chromium, historique et journaux. Ne jamais fermer de force une instance de David. Si l’isolation est incertaine, laisser la cible intacte et poursuivre les contrôles indépendants.

**À exécuter sur le Setup retenu en 074** — rejouer une transition réelle depuis une installation fictive issue du Setup 064 vérifié (SHA-256 `cd8597ef1aa51eaa16015dcee86aeb29fe650a58ab7e50d4d3fc25abb6652f83`). Partir d’un témoin v5 connu, relever le chemin actif et les valeurs attendues. Installer sous le même compte, puis relancer par le raccourci normal de ce compte isolé, sans lanceur de recette.

1. Prouver la sauvegarde de reprise avant le retrait de Squirrel, la présence de `reprise.json`, la lisibilité des copies et le maintien en v5 avant le premier accord. Vérifier la cible du dialogue puis la deuxième sauvegarde avant migration. Seule la base acceptée passe en v6. Vérifier le chemin actif et l’absence de repli silencieux vers une autre base.
2. Relire indépendamment identité TEXO, versions, intégrité SQLite, textes témoins, dossiers, favori, corbeille, TODO historique renommé, cinq rôles, recherche FTS et préférences. Modifier un témoin, attendre la sauvegarde, fermer, relancer et comparer la valeur réellement persistée avec l’attendu. Vérifier les sauvegardes v5 sur copies séparées. Ne jamais ouvrir de v6 avec 0.1.31.
3. Vérifier un seul produit installé, un lien par emplacement demandé, la bonne cible sous `%LOCALAPPDATA%\Programs\Textotheque`, l’EXE, l’ASAR, le module natif, les icônes et les identités STABLE/DEV. Relire F1 dans l’ordre **Présentation** (usage), **Raccourcis** (commandes réelles), **Version** (0.1.32, date, 6, STABLE), **Outils** (Inno Setup). Contrôler le diagnostic local et la concordance avec le manifeste et les versions Windows.
4. Examiner le contenu effectivement livré, les notices et crédits applicables à cet usage interne. Exclure données, journaux de test, secrets, sources du kit et outils de recette. Conserver intégralement l’identité graphique validée de Noisette. Aucune purge de cache ou modification des épingles.

**Matrice complémentaire** — pour chaque ligne, indiquer ce qui est rejoué et ce qui est couvert par une preuve précise de 073 portant sur le même SHA-256. Compléter les preuves manquantes sur le véritable installateur. Aucun résultat hérité si le fichier change.

- Installation neuve, mise à jour Inno → Inno, retrait et réinstallation. Vérifier « Créer un raccourci sur le Bureau » cochée à neuf, choix repris en mise à jour, les deux choix modifiables sans doublon. Vérifier séparément « Lancer Textothèque » cochée par défaut à neuf et en mise à jour, une seule ouverture de l’EXE installé au clic sur Terminer, aucune si décochée ou en silencieux. Contrôler l’icône dans Windows, les trois thèmes et les écrans de l’assistant.
- Comparer succès réel, annulation volontaire et erreur contrôlée (par exemple application ouverte). Vérifier l’état obtenu, les messages et les traces disponibles. Un refus de migration conserve la v5 et le choix actif. Une annulation reste informative. Aucun faux succès, aucun envoi à My Tickets.
- Documenter la reprise si le retrait Squirrel a abouti avant une interruption de l’installation Inno. Sur environnement jetable, privilégier une simulation contrôlée si elle est réalisable sans toucher au poste réel. Distinguer les limites restantes, dont 150 %, disque plein et interruption brutale. Ne pas saturer le disque de la VM ni provoquer de coupure.

## 3. Constituer la remise privée

Après qualification, préparer hors Git **`C:\Users\codex\Documents\Livraisons\Textotheque-0.1.32-ZI\`**. Ne pas écraser un dossier existant. Préparer à part puis rendre la remise disponible après contrôle. Exactement quatre fichiers à la racine.

| Fichier | Contrôle |
| --- | --- |
| `Textotheque-Inno-0.1.32-x64.exe` | Copie exacte du Setup qualifié |
| `manifest.json` | Manifeste du véritable build, avec SHA source, date, version, moteur, architecture, nom, octets et empreinte |
| `SHA256SUMS.txt` | Empreintes du Setup, du manifeste et de la notice finale, avec noms relatifs |
| `README_TRANSFERT_ZI.txt` | Mode opératoire autonome en français, lisible hors ligne par David |

La notice doit accompagner David du transfert manuel à la vérification après redémarrage de l’application.

- Indiquer le fichier à lancer, son empreinte et la commande PowerShell `Get-FileHash -Algorithm SHA256` à exécuter sur la copie arrivée sur ZI. Mentionner le caractère privé et non signé. En cas d’écart, arrêter.
- Avant installation, enregistrer les brouillons, noter les chemins, faire et vérifier les sauvegardes v5 de chaque bibliothèque utile, conserver l’ancien Setup, fermer complètement Textothèque et copier le profil fermé. Les sauvegardes automatiques couvrent au plus la base par défaut et la dernière active au retrait. Elles ne couvrent pas toutes les bibliothèques connues.
- Exécuter sous le même compte, laisser l’assistant prendre en charge la 0.1.31 reconnue. Ne pas désinstaller au préalable. Si version ou cible inattendue, arrêter. Décrire les deux cases, le contrôle du chemin avant accord, puis les vérifications de données, préférences, raccourcis, icônes, F1, sauvegarde et relance.
- Décrire où retrouver les sauvegardes, les journaux et la procédure de reprise selon l’état observé. Si le retrait est confirmé et l’installation interrompue, relancer le même Setup vérifié. Si l’état est ambigu, ne rien supprimer. Pour un retour v5, isoler d’abord la v6 et ses éditions, restaurer sur copies v5 vérifiées, récupérer séparément les modifications ultérieures. Aucun changement manuel de schéma.

Depuis le dossier final, inventorier les quatre fichiers et recalculer toutes les empreintes. Comparer les octets du Setup à la source qualifiée, au manifeste et à la liste. Relire la notice et vérifier l’ouverture de l’assistant depuis la remise sur CODEX_VM, puis annuler sans mutation. Aucun lanceur de test dans la livraison.

## 4. Verdict et arrêt

- **GO-LIVRAISON** seulement si l’installation, la continuité des données, l’identité et les quatre fichiers sont prouvés. Perte, mauvaise cible, migration non protégée, provenance incertaine ou empreinte incohérente bloquent la remise. En cas de résultat partiel, négatif ou bloqué, préciser les faits et ne pas présenter le dossier comme prêt.
- Nettoyer uniquement les résidus 074 identifiés, restaurer les réglages temporaires et vérifier le point d’entrée conservé après rangement. Préserver les preuves, le profil fictif de recette 073 et les ressources utiles à David. Rendre compte de l’état final de la VM.
- Publier `reports/074_Livraison_Windows_Inno_0.1.32_pour_ZI_report.md` selon AGENTS, avec commandes, comparaisons avant/après, limites, provenance des preuves, SHA source, taille, SHA-256 du Setup remis, inventaire et notice de transfert résumée. Ne publier que les éléments documentaires et preuves fictives nécessaires.
- Contrôler le diff puis le diff indexé. **Commit et push sur `origin/main` même si PARTIEL, NO-GO ou BLOQUÉ**. Vérifier SHA local et distant, état du dépôt et accès au rapport. En cas d’échec de publication, signaler le blocage et le dernier SHA vérifié.
- Rendre à David le verdict, le chemin de remise si prête, l’empreinte, les liens du rapport et du commit puis s’arrêter. David seul transférera et installera sur Zenith Ice.

Merci de faire voyager Noisette avec tous ses parchemins ! 🐿️
