# Diagnostic local et sauvegarde des documents

## Retrouver une opération

Dans **Outils → Diagnostic…**, choisir **Consulter le journal technique**. Les lignes sont classées de la plus récente à la plus ancienne, en heure locale. Déplier une opération par clic ou avec Entrée pour voir ses étapes et copier le détail technique. L’identifiant d’opération relie les traces d’une même tentative, même après relance. Les heures du détail sont en UTC.

Le dossier s’ouvre depuis le panneau. Si l’ouverture échoue, utiliser **Copier le chemin**. Application fermée, coller dans la barre d’adresse de l’Explorateur le chemin de l’environnement voulu.

| Environnement | Dossier Windows |
| --- | --- |
| Développement | `%LOCALAPPDATA%\McSkys\Logs\Textotheque\DEV\` |
| Installation STABLE intégrant cette évolution | `%LOCALAPPDATA%\McSkys\Logs\Textotheque\STABLE\` |
| Recette isolée | `<racine temporaire du test>\McSkys\Logs\Textotheque\TEST\` |

En l’absence de LOCALAPPDATA, la racine de repli est le répertoire appData d’Electron. Le panneau affiche le chemin effectif. Le chemin peut révéler le nom du compte Windows, il est exclu des traces et de l’aperçu.

## Décrire un problème, même sans alerte

1. Cliquer sur **Quelque chose n’a pas fonctionné**. Les traces disponibles des deux minutes précédant ce clic sont figées. Il est possible de continuer sans trace.
2. Décrire le résultat attendu et le résultat constaté. Relire l’aperçu, retirer les traces si souhaité. Les commentaires sont libres et peuvent contenir des informations privées.
3. Choisir **Copier** ou **Annuler**. Le succès s’affiche après confirmation de l’écriture par le navigateur. En cas de refus, sélectionner l’aperçu puis utiliser Ctrl+C. Une annulation ne modifie pas une copie antérieure.

Tab et Maj+Tab parcourent les commandes. Échap ou × ferme le panneau. Les commentaires restent dans le formulaire jusqu’à sa fermeture ou son annulation. Aucun envoi à My Tickets, aucune file de transmission. Une copie volontaire dépend ensuite des réglages du presse-papiers Windows.

## Interpréter le résultat

Depuis **Fichier → Récents** ou **Favoris**, les actions `file:recent` et `file:favorite` relient demande, contrôle de cible et affichage. Le résultat `success` exige la bonne bibliothèque, le bon document et un éditeur visible conforme au brouillon. Une entrée périmée est refusée. Annuler le changement de texte conserve le brouillon. Une panne de reconstruction du menu apparaît séparément sous `file:refresh`, même si le document s’est ouvert.

Pour un document spécial, `special:open` relie la demande, le contrôle SQLite et l’affichage. Les accès par Récents ou Favoris gardent leur action d’origine. Le contrôle final inclut le contenu, le focus et le bouton actif. Une annulation volontaire donne `DISCARDED`. Un éditeur invisible donne `OPEN_FAILED`. Sans verdict final, le journal indique la dernière étape attestée et le résultat reste inconnu. Une panne de la préférence locale apparaît séparément sous `special:memory` avec `MEMORY_FAILED`. Le texte peut alors être ouvert correctement sans que le choix soit conservé après relance.

- Pour `documents:update`, `success` indique une sauvegarde vérifiée. Le processus principal contrôle la bibliothèque de l’instantané. SQLite met à jour le document actif, vérifie la ligne affectée et relit son identifiant, son titre nettoyé, son contenu, ses notes, son statut, son favori, son dossier et son format dans la transaction. La confirmation suit le commit. Un brouillon plus récent reste à enregistrer.
- `error` indique un échec établi. Par exemple, `MISMATCH` interrompt la transaction en cas d’écart. Conserver le document ouvert, vérifier le brouillon et le dossier puis réessayer avec Ctrl+S. Après une erreur, la reprise est manuelle.
- `cancelled` est une annulation volontaire informative.
- `unknown` décrit une étape atteinte sans preuve de l’issue à ce stade. En l’absence de résultat final après interruption, vérifier le document avant de conclure.

La gravité est indépendante du résultat. Les erreurs IPC centralisées et quelques erreurs d’interface complètent le parcours de sauvegarde. Aucun historique exhaustif des gestes. Les champs techniques sont filtrés à la source. Ni écrits, ni condensat, ni identifiant de document, ni chemins privés, ni presse-papiers, ni SQL, ni pile ou message brut.

Pour **Ctrl + clic** sur une adresse web, `web:open` suit la remise au système. Une demande non autorisée donne `WEB_REFUSED`. Après validation, `PENDING` reste sans verdict si la réponse manque. `WEB_FAILED` indique un échec de la remise et `WEB_ACCEPTED` indique que le système a accepté la demande. Ce dernier résultat ne confirme ni l’affichage du navigateur ni le chargement de la page. L’adresse et le détail de l’exception sont exclus des traces. Un geste abandonné ne demande aucune ouverture.

Pour **Outils → Substitutions…**, `substitutions:write` reste en attente jusqu’à la confirmation du renderer. `ACTIVE` confirme que les règles relues correspondent à la demande et sont devenues actives. `SETTINGS_CANCELLED` désigne une annulation, `SETTINGS_FAILED` une écriture non confirmée et `MISMATCH` un écart. En cas d’échec, gardez le panneau ouvert pour réessayer. Un fichier illisible au démarrage suspend le moteur et reste intact. `substitutions:apply` signale un remplacement impossible. Aucune trace de frappe ordinaire, de déclencheur ni de modèle.

Pour la création contextuelle, `folders:create` indique l’annulation volontaire (`FOLDER_CANCELLED`), le refus d’une cible périmée (`FOLDER_MISSING` ou `WRONG_LIBRARY`) ou l’échec d’écriture. Un écart de parent relu annule la transaction. `FOLDER_VISIBLE` confirme la création, la relecture et la sélection de la ligne. Avec `FOLDER_HIDDEN`, le dossier a déjà été créé. Vérifiez la bibliothèque avant de relancer la commande.

## Conservation et limites

Les limites sont configurées dans `electron/diagnostic.ts`. Un fichier JSONL UTF-8 par session, renouvelé au changement de jour UTC ou à 512 Kio. Au démarrage et à la rotation, suppression des seuls fichiers gérés dans cet environnement au-delà de 14 jours ou de 8 Mio cumulés. Le journal est local, lisible par les comptes autorisés par Windows. Il est indépendant des sauvegardes de bibliothèque.

L’écran présente au maximum 500 événements regroupés par opération, avec une place réservée aux sessions précédentes. La lecture historique parcourt au plus 1 Mio de contenu. Une ligne tronquée ou non conforme est ignorée. La fenêtre de signalement est soumise aux mêmes bornes. Le journal n’est pas une preuve exhaustive en cas d’arrêt brutal.

Les écritures sont asynchrones. Le tampon et la file d’écriture sont chacun limités à 500 événements. En mode dégradé, les nouvelles traces restent en mémoire et disparaissent à la fermeture. Vérifier les droits et l’espace disponible puis relancer après avoir enregistré le travail. La sauvegarde documentaire reste indépendante du journal.
