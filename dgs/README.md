# Grille d'évaluation DGS + Grille DEF (EFACAP) - version base de données (XAMPP : PHP + MySQL)

**Version 67.** Deux grilles dans la même application et la même base :
- **Grille DGS** (`index.html`) : évaluation des établissements scolaires (Direction du Génie Scolaire) ;
- **Grille DEF** (`def.html`) : diagnostic initial des 101 écoles à transformer en EFACAP (Direction de l'Enseignement Fondamental).

Cette version relie **les connexions** (comptes, rôles, journal) et **les évaluations** (fiches)
dans une même base MySQL/MariaDB. Les mots de passe et les droits sont vérifiés **par le serveur**.

```
roles 1 ──< utilisateurs 1 ──< fiches        (chaque fiche appartient à un utilisateur)
                         1 ──< connexions    (journal de chaque tentative de connexion)
```

## Installation (Windows + XAMPP)

1. Installer **XAMPP** (https://www.apachefriends.org).
2. Ouvrir le **XAMPP Control Panel** et cliquer **Start** sur **Apache** et **MySQL**.
3. Copier le dossier `dgs` dans `C:\xampp\htdocs\` → on obtient `C:\xampp\htdocs\dgs\index.html`.
4. Créer la base :
   - ouvrir http://localhost/phpmyadmin
   - onglet **Importer** → **Choisir un fichier** → `C:\xampp\htdocs\dgs\sql\dgs_evaluation.sql` → **Importer** (ou **Exécuter**).
   - la base `dgs_evaluation` apparaît avec 4 tables et 2 vues.
5. Ouvrir l'application : **http://localhost/dgs/** - la **page d'accueil MENFP** (`accueil.html`) s'affiche ; le bouton **Se connecter** ouvre l'écran de connexion (`index.html`).
6. Se connecter : `superadmin` / (mot de passe de départ remis à part), puis changer ce mot de passe dans **Gestion comptes → Modifier**.

## Mise à jour depuis la version 66 (SANS perte de données)

> Ne réimportez **pas** `sql/dgs_evaluation.sql` sur une base qui contient déjà des fiches : ce fichier remet la base à zéro.

1. Sauvegarder par précaution : phpMyAdmin → base `dgs_evaluation` → onglet **Exporter** → **Exécuter**.
2. Remplacer le dossier `C:\xampp\htdocs\dgs` par le nouveau dossier `dgs` (garder votre `api/config.php` si vous l'aviez modifié).
3. phpMyAdmin → cliquer sur la base `dgs_evaluation` → onglet **Importer** → `sql/migration_v67.sql` → **Exécuter**.
   Le script ajoute les rôles DGS et Pédagogue, la colonne `fiches.grille`, la table `notifications`,
   renomme `dgsadmin` en `superadmin` (même mot de passe), convertit l'ancien secteur « Non public »
   et crée les déclencheurs de validation. Il affiche à la fin les anciennes fiches qui ne respectent pas
   les nouvelles règles (à corriger dans l'application).
4. (Facultatif) Importer `sql/comptes_test_v67.sql` pour essayer les rôles (voir « Comptes de test »).
5. Ouvrir **http://localhost/dgs/** et actualiser avec **Ctrl+F5**. La page de connexion affiche « version 67 ».
   Se connecter avec **`superadmin`** / votre mot de passe habituel.

Sans l'étape 3, l'application fait elle-même les ajouts 1 à 5 à la première connexion ; seuls les
déclencheurs MySQL demandent le script (les mêmes règles sont de toute façon vérifiées par PHP).

## Mise à jour vers la v68 (statut « En attente », fiches partagées)

Remplacer `index.html`, `def.html`, `rapport.js`, `api/index.php` et `README.md`, puis se connecter : l'application ajoute
seule le statut « En attente », la table `fiche_contributeurs`, recalcule les statuts (une fiche signée seulement par le
directeur passe de « Terminée » à « En attente ») et crée les fiches DEF manquantes des écoles déjà saisies par un directeur.
Le script `sql/migration_v68.sql` fait les deux premiers points dans phpMyAdmin si vous préférez (facultatif, n'efface rien).

## Comptes de test (`sql/comptes_test_v67.sql`)

Mot de passe de tous ces comptes : (remis à part, non publié) - à désactiver ou supprimer avant la mise en service.

| Utilisateur | Rôle | Ce qu'il voit après connexion |
|---|---|---|
| `superadmin` | Administrateur (mot de passe (mot de passe de départ remis à part)) | Tout : grilles DGS et DEF, comptes, historique, notifications |
| `evaluateur.test` | Évaluateur | Grille DGS : ses fiches, toute la fiche sauf la signature du directeur |
| `directeur.test` | Directeur d'école (école `TEST-001`) | Fiches DGS et DEF de l'école `TEST-001` : informations générales + sa signature |
| `dgs.test` | Ingénieur DGS | Toutes les fiches DGS, bouton **Infrastructure** : Terrain, Description, Fondations, État des lieux, Environnement |
| `pedagogue.test` | Pédagogue (DEF) | Grille DEF uniquement (ouverte automatiquement) |

Pour qu'une fiche apparaisse chez `directeur.test`, saisir `TEST-001` dans le **code de l'école**.

> Ne pas ouvrir `index.html` en double-cliquant : il faut passer par **http://localhost/dgs/** pour que la page parle au serveur.

### Utiliser l'application depuis d'autres ordinateurs du bureau

Sur les autres postes du même réseau : `http://ADRESSE-IP-DU-PC-SERVEUR/dgs/`
(l'adresse IP s'obtient avec `ipconfig` sur le PC qui a XAMPP ; autoriser Apache dans le pare-feu Windows).
Toutes les fiches arrivent alors dans la même base : l'administrateur les voit toutes.

## En cas d'erreur du serveur : la page de diagnostic

Ouvrir **http://localhost/dgs/diagnostic.php** sur le PC où XAMPP est installé.
La page vérifie tout et dit quoi faire pour chaque problème :
version de PHP, extensions (`pdo_mysql`…), fichiers, connexion à MySQL, base `dgs_evaluation`,
tables et vues, compte administrateur actif, fuseau horaire, réponse de l'API.

Messages les plus fréquents :

| Message | Cause | Solution |
|---|---|---|
| « Le serveur ne répond pas » | Page ouverte par double-clic, ou Apache arrêté | Ouvrir **http://localhost/dgs/** ; Start sur Apache dans XAMPP |
| « MySQL ne répond pas » | MySQL arrêté | Start sur MySQL dans le XAMPP Control Panel |
| « La base dgs_evaluation n'existe pas » | Fichier SQL pas importé | phpMyAdmin → Importer → `sql/dgs_evaluation.sql` |
| « MySQL refuse la connexion » | Mot de passe MySQL différent | Corriger `db_user` / `db_pass` dans `api/config.php` |
| « Une table de la base est absente » | Import incomplet | Réimporter `sql/dgs_evaluation.sql` (remet la base à zéro) |
| « pdo_mysql n'est pas activée » | Extension PHP désactivée | `C:\xampp\php\php.ini` : retirer le `;` devant `extension=pdo_mysql`, redémarrer Apache |

Sur le PC serveur, le message d'erreur affiche aussi un **[détail]** technique (message exact de PHP ou MySQL).
Le journal complet d'Apache se trouve dans `C:\xampp\apache\logs\error.log`.

> Attention : importer `sql/dgs_evaluation.sql` **supprime puis recrée** la base (comptes et fiches effacés).
> À faire seulement pour une première installation ou une remise à zéro.

## Ouvrir le projet dans VS Code

1. Extraire le zip, puis copier le dossier `dgs` dans `C:\xampp\htdocs\`.
2. VS Code → **Fichier → Ouvrir le dossier…** → `C:\xampp\htdocs\dgs`.
3. Accepter les extensions recommandées (dossier `.vscode`) :
   - **PHP Intelephense** : aide à écrire le PHP (`api/index.php`) ;
   - **SQLTools** + **MySQL driver** : voir et interroger la base `dgs_evaluation` directement dans VS Code
     (connexion « DGS - XAMPP (localhost) » déjà configurée, utilisateur `root` sans mot de passe).
4. Démarrer **Apache** et **MySQL** dans XAMPP, puis ouvrir **http://localhost/dgs/** dans le navigateur.
   Après une modification d'un fichier, il suffit d'actualiser la page (F5).

| Je veux modifier… | Fichier |
|---|---|
| La page, le formulaire, les couleurs, le PDF, l'export Excel | `index.html` (Ctrl+F : `const STEPS`, `const EVAL_REQ`, `const makePdf`, `Exporter en Excel`, `:root{`) |
| La grille DEF (questions, annexes, PDF) | `def.html` (Ctrl+F : `const S=[`, `const ANN1`, `const makePdf`) |
| Les droits par champ de chaque rôle | `index.html` / `def.html` : `peutEcrire` · `api/index.php` : `champ_autorise` |
| Les règles du serveur (connexion, droits, enregistrement) | `api/index.php` |
| L'accès à MySQL, le fuseau horaire, le blocage après échecs | `api/config.php` |
| La structure de la base (tables, vues, compte de départ) | `sql/dgs_evaluation.sql` |

## Contenu du dossier

```
dgs/
├── diagnostic.php          Vérification de l'installation (http://localhost/dgs/diagnostic.php)
├── accueil.html            Page d'accueil MENFP (s'ouvre en premier, bouton « Se connecter »)
├── index.html              Grille DGS (connexion, fiches, formulaire en 7 étapes, PDF, comptes, notifications)
├── rapport.js              Rapport général DGS + DEF (fenêtre, PDF)
├── def.html                Grille DEF - diagnostic des 101 écoles EFACAP (13 étapes, annexes, PDF)
├── api/
│   ├── index.php           L'API : connexion, fiches, comptes, journal - vérifie tous les droits
│   ├── config.php          Paramètres de connexion à MySQL (hôte, base, utilisateur, mot de passe)
│   └── .htaccess           Interdit l'accès direct à config.php
├── sql/
│   ├── dgs_evaluation.sql  Création COMPLÈTE de la base (remet à zéro) + compte superadmin
│   ├── migration_v67.sql   Mise à jour d'une base existante vers la v67 (n'efface rien)
│   ├── migration_v68.sql   Statut « En attente » + fiches partagées (facultatif, n'efface rien)
│   ├── migration_v69_langue.sql  Langue de l'interface dans chaque compte (facultatif, n'efface rien)
│   ├── correction_grille_roles.sql  Remet en DEF les fiches d'un pédagogue rangées en DGS + protection (n'efface rien)
│   ├── deux_signatures.sql « Terminée » seulement avec les deux signatures (n'efface rien)
│   ├── ecoles_test.sql     10 écoles de test, codes TST-101 à TST-110 (n'efface rien)
│   ├── comptes_test_v67.sql  Comptes de test des 4 rôles (facultatif)
│   └── .htaccess           Interdit l'accès au dossier depuis le navigateur
├── docs/Grille_DGS_fiche_vierge.pdf
├── .vscode/                Extensions recommandées + connexion SQLTools à la base
└── README.md
```

## La base de données

| Table | Rôle | Liaisons |
|---|---|---|
| `roles` | Rôles et leurs droits (`voir_tout`, `peut_creer`, `peut_modifier`, `peut_importer`, `peut_supprimer`, `peut_exporter`, `gerer_comptes`) | - |
| `utilisateurs` | Comptes de connexion. Mot de passe chiffré par `password_hash()` (bcrypt), jamais en clair | `role_id` → `roles.id` |
| `connexions` | Journal : chaque connexion réussie ou échouée, déconnexion, motif, adresse IP | `utilisateur_id` → `utilisateurs.id` |
| `fiches` | Fiches des deux grilles : `grille` (`DGS` ou `DEF`), colonnes principales (département, commune, école, code, statut) + toutes les réponses en JSON (`donnees`) | `utilisateur_id` (propriétaire) et `modifie_par` → `utilisateurs.id` |
| `notifications` | Cloche de l'administrateur : qui (`utilisateur_id`, `nom`), quoi (`type`, `message`, `fiche`), quand (`cree_le`, `maj_le`), `lu` | `utilisateur_id` → `utilisateurs.id` |

Vues pour phpMyAdmin : `v_fiches` (fiche + évaluateur + rôle) et `v_connexions` (journal lisible).

Règles garanties par la base :
- un compte qui possède des fiches **ne peut pas être supprimé** (clé étrangère `ON DELETE RESTRICT`) : on le **désactive** avec le bouton **Désactiver** de « Gérer les comptes » (bouton **Activer** pour le rétablir). Un compte désactivé est déconnecté immédiatement et chaque activation / désactivation est notée dans le journal ;
- chaque fiche a un numéro unique (`uq_fiches_numero`) ;
- `donnees` doit être un JSON valide (`CHECK JSON_VALID`) ;
- un seul administrateur (déclencheurs `trg_un_seul_admin_*`) ;
- une fiche « Terminée » a les DEUX signatures complètes, directeur et agent de la grille (`trg_fiche_signature_*`) ;
- validations (`trg_fiche_valid_ins` / `trg_fiche_valid_upd`, fonction `fn_fiche_erreur`) - toute valeur invalide est **refusée** :
  - **nom de l'inspecteur de zone** : lettres uniquement (accents, espaces, tirets et apostrophes acceptés) ;
  - **secteur** : un seul choix parmi Public, Congréganiste, Privé ;
  - **année de fondation ≤ année de construction** (égalité permise).
  À la modification, seule une valeur changée est contrôlée : une ancienne fiche ne bloque pas le travail des autres rôles.

## Rôles et droits (vérifiés par le serveur dans `api/index.php`, pas seulement en masquant les boutons)

| Action | Administrateur | Évaluateur | Directeur d'école | Ingénieur DGS | Pédagogue |
|---|---|---|---|---|---|
| Grilles accessibles | DGS + DEF | DGS | fiche commune DGS + DEF | DGS | DEF |
| Voir les fiches | toutes | les siennes | celles de son école | toutes les fiches DGS | les siennes |
| Créer une fiche | ✓ | ✓ | ✓ (code de son école) | ✗ | ✓ |
| Parties modifiables | tout | tout sauf la signature du directeur | informations générales + sa signature (DEF : identification, section A, sa signature) | Infrastructure : Terrain, Description, Fondations, État des lieux, Environnement | toute la grille DEF sauf la signature du directeur |
| Supprimer (une ou une sélection) | ✓ | ✗ | ✗ | ✗ | ✗ |
| PDF, fiche vierge, Excel, impression groupée | ✓ | ✗ | ✗ | ✗ | PDF de ses fiches DEF, fiche vierge DEF |
| Comptes, historique, notifications | ✓ | ✗ | ✗ | ✗ | ✗ |

Un champ refusé par le serveur est ignoré (jamais enregistré), même si quelqu'un contourne la page.
Une grille non autorisée renvoie « Accès refusé » (code 403).

**Signatures.** Une fiche peut être enregistrée sans signature (brouillon). Elle passe à « Terminée » quand
les champs obligatoires sont remplis et que les DEUX signatures sont complètes (nom + date) : celle du directeur et celle de l'agent de la grille.
Chaque rôle signe uniquement sa propre partie : l'évaluateur (ou le pédagogue) voit la partie du directeur
en lecture seule. La zone de signature électronique a été corrigée : le trait suit exactement le curseur
(plus de décalage dû aux marges et à l'étirement du canevas) et l'image garde ses proportions dans le PDF.

**Fiche commune du directeur.** Le directeur ne voit que deux étapes : **Informations générales** et **Signatures**.
Il les remplit une seule fois : département, commune, section communale, adresse, nom de l'école et sa signature (son aval)
sont recopiés automatiquement dans la fiche DEF de la même école (même code). Si le pédagogue crée la fiche DEF plus tard,
elle reprend aussitôt ces informations. Un directeur ne fait **qu'une fiche par code école** (refusé par le serveur sinon) ;
s'il dirige plusieurs écoles, il a une fiche par école. Il ne peut jamais signer à la place de l'évaluateur.

**Statuts des fiches (v68), séparés pour chaque grille.**
- **Brouillon** : la fiche est commencée, personne n'a encore signé.
- **En attente** : le directeur a rempli les informations générales et signé. La fiche attend l'agent de la grille.
- **Terminée** : LES DEUX signatures sont présentes, celle du directeur ET celle de l'agent de la grille (évaluateur
  pour la DGS, pédagogue pour la DEF), avec le département, la commune et le nom de l'école. Règle valable pour tous
  les comptes, superadmin compris. Une seule signature ne termine jamais une fiche (script : `sql/deux_signatures.sql`).

La fiche DGS et la fiche DEF d'une même école ont chacune leur statut : la DGS peut être « Terminée » pendant que la DEF
est encore « En attente ». Quand le directeur enregistre sa fiche commune, l'application crée aussi la fiche DEF de l'école
(informations générales et signature recopiées), pour que les pédagogues la retrouvent.

**Règles de saisie (v68).**
- Le rôle « Évaluateur » s'appelle désormais **Évaluateur DGS**.
- **Niveaux d'intervention** (n) : rempli par l'évaluateur DGS ; grisé (lecture seule) pour le directeur (vérifié par le serveur).
- **Effectifs et nom du directeur** (élèves garçons et filles, professeurs hommes et femmes, personnel administratif et de
  soutien, nom du directeur ou de la directrice) : obligatoires pour le directeur. L'étape
  Signatures reste fermée tant qu'ils ne sont pas remplis, et le serveur refuse sa signature sans eux.
- **Dates de signature automatiques** : la date du jour est mise à l'ouverture de l'étape Signatures (avec le nom du
  compte) et à chaque nouvelle signature. Elle n'est pas modifiable à la main, sauf par l'administrateur.

**Langue : Français / Kreyòl ayisyen (v69).** Un bouton **FR / KR** se trouve sur la page d'accueil, sur l'écran de
connexion et dans la barre de l'application (grilles DGS et DEF). Tout passe en créole : menus, boutons, messages, questions
des deux grilles, PDF (fiches, fiche vierge, rapports) et exports Excel.
- La langue choisie est gardée dans le navigateur et **dans le compte** de l'utilisateur (colonne `utilisateurs.langue`,
  créée automatiquement) : elle le suit sur tous les ordinateurs. Changement immédiat, sans recharger la page.
- Les **valeurs enregistrées restent en français** dans la base (ex. « Urbain » même si l'écran affiche « Iben ») :
  rapports, statistiques et exports restent cohérents, quelle que soit la langue de chacun.
- Les noms d'écoles, de personnes, de départements et de communes ne sont pas traduits.
- Fichiers : `i18n.js` (moteur), `i18n_kr.js` (dictionnaire Français → Kreyòl). Pour corriger une traduction : modifier
  `build/i18n_kr.json` puis lancer `python build/build_i18n.py`, ou modifier directement `i18n_kr.js`, puis Ctrl+F5.

**Rapport général : par commune, par section communale et fiches détaillées (v70).** Le rapport général se filtre par
grille, département, **commune**, **section communale** et période (les listes ne proposent que les lieux qui ont des fiches).
Le bouton **« Imprimer les fiches détaillées (N) »** produit, en un seul PDF par grille, la fiche complète de chaque école
choisie, avec toutes les données saisies (page de garde avec la liste des écoles pour la DGS). La grille de la page ouverte
est imprimée sur place ; l'autre grille s'ouvre dans un nouvel onglet qui affiche son PDF.

**Mode sombre (v70).** Un bouton lune / soleil se trouve dans la pastille FR / KR (accueil, barres des grilles) et en haut
à droite de l'écran de connexion. Le fichier `theme.js` relit les styles de la page et adapte chaque couleur selon son rôle
(fonds clairs → bleu nuit, textes bleu marine → texte clair, bordures, ombres, graphiques). Les barres bleu marine, le rouge,
les images et les zones de signature (toujours sur fond blanc) ne changent pas ; les PDF et l'Excel restent identiques.
Le choix est gardé dans le navigateur.

**Déconnexion après inactivité.** Tous les comptes sauf le superadmin sont déconnectés après **15 minutes** sans
activité (clic, frappe, défilement, enregistrement). Un avertissement s'affiche 2 minutes avant, avec un compte à rebours
et les boutons « Rester connecté » / « Se déconnecter ». Le travail déjà saisi est enregistré. L'activité dans un onglet
compte pour les autres onglets. Le serveur vérifie aussi la règle (les appels automatiques en arrière-plan ne comptent pas).
La durée se règle dans `api/config.php` : `'inactivite_minutes' => 15` (0 = désactivé).

**Fiches partagées : recherche par code école.** L'évaluateur et l'ingénieur DGS (grille DGS) et le pédagogue (grille DEF)
ont un champ **Code de l'école** + **Rechercher**. Ils retrouvent les fiches **Brouillon** et **En attente** de cette école,
uniquement avec le code exact (aucune liste des fiches des autres), puis **Ouvrir et compléter**. Plusieurs agents peuvent
compléter la même fiche : seuls les champs de leur partie sont enregistrés. Une fois qu'un agent a travaillé sur une fiche,
elle reste dans sa liste (badge « partagé ») et il peut encore la corriger après « Terminée ». Une seule fiche par code
école et par grille : si un agent saisit le code d'une école qui a déjà une fiche, l'application propose de l'ouvrir.

**Travail en binôme.** L'application n'envoie que les champs modifiés : chaque rôle saisit sa partie en même
temps que les autres sans effacer leur travail. Le directeur ne peut ni supprimer, ni changer le code de l'école
d'une fiche existante (règles vérifiées par le serveur).

**Administration.** Dans la liste des fiches : cases à cocher, **Tout sélectionner** (toutes les fiches affichées
par la recherche) et **Supprimer la sélection** avec confirmation. La **cloche** (en haut) compte les
notifications non lues : chaque connexion et chaque enregistrement de fiche des autres comptes (qui, quoi, quand).
Les enregistrements successifs d'une même fiche sont regroupés pendant 15 minutes (« 12 enregistrements »).
Un clic sur une notification la marque comme lue ; **Tout marquer comme lu** les vide toutes.

Pour changer un droit : modifier la ligne du rôle dans la table `roles` (phpMyAdmin), par exemple
`UPDATE roles SET peut_exporter = 1 WHERE code = 'evaluateur';` - effet immédiat, sans toucher au code.

Sécurité de la connexion :
- 5 échecs pour un même nom en 5 minutes → blocage temporaire (réglable dans `config.php`) ;
- session de 8 heures maximum ; un compte désactivé est déconnecté immédiatement ;
- les requêtes d'écriture exigent l'en-tête `X-DGS` (protection contre les envois depuis un autre site).

## Création de compte par le directeur (écran de connexion)

Sur l'écran de connexion, **Créer un compte** ouvre 3 étapes :
1. **Code** : le directeur saisit le code de confirmation de son établissement (= le code de l'école déjà enregistré dans une fiche DGS ou DEF) ;
2. **Vérification** : le serveur vérifie que ce code existe dans la base et affiche l'école (nom, commune, département) pour confirmation ;
   il refuse si un compte directeur existe déjà pour cette école ; 5 codes faux en 10 minutes bloquent l'essai ;
3. **Mot de passe** : nom et prénom + mot de passe (8 caractères, lettres et chiffres) → compte « Directeur d'école » rattaché
   à l'école, connexion automatique, notification « Nouveau compte » dans la cloche de l'administrateur.

Le directeur se connecte ensuite avec le **code de l'école** (ou son nom d'utilisateur `dir.<code>`) et son mot de passe.
L'administrateur peut désactiver ou supprimer ce compte dans Gestion des comptes.

## Rapport général DGS + DEF (administrateur) - `rapport.js`

Bouton **Rapport général** (barre du haut de la grille DGS) ou **Rapport DGS + DEF** / **Rapport DEF** (tableau de bord DEF).
Le rapport **s'affiche dans une fenêtre** de la page ; filtres : grilles (DGS + DEF, DGS, DEF), département, période
(date de dernière modification). Les dates **Du / Au se remplissent automatiquement** (fiche la plus ancienne → fiche la plus
récente pour la grille et le département choisis) et restent modifiables. Bouton **Voir détails PDF** : le rapport en PDF
dans un nouvel onglet (imprimer avec Ctrl+P ou l'enregistrer depuis cet onglet). Pour recharger les données, fermer puis rouvrir le rapport.
Contenu : chiffres clés par grille, tableau DGS / DEF par département avec l'état (commencé, DGS seulement, DEF seulement,
pas encore commencé), liste des départements qui n'ont pas encore commencé, pour la DEF les notes moyennes I.1 à I.6,
l'avis P5 et les pièces justificatives, puis la liste des fiches de chaque grille.

## Grille DEF : tableau de bord et rapports (administrateur)

En haut de la page **Grille DEF** (bouton « Grille DEF »), l'administrateur voit un **tableau de bord** :
nombre de fiches (sur 101), terminées, brouillons, départements couverts, graphique des fiches par département
(un clic sur un département filtre la liste), notes moyennes I.1 à I.6 et avis technique P5. Boutons :
- **Rapport PDF** : chiffres clés, fiches par département, notes moyennes, avis P5, pièces justificatives, liste des fiches ;
- **Exporter en Excel** : `Export_DEF_fiches_AAAA-MM-JJ.xlsx` - feuilles « Fiches DEF » (une ligne par fiche, une colonne par réponse),
  « Annexe 1 personnel », « Annexe 2 écoles assoc. » et « Résumé » ;
- **Impression groupée** : fiches terminées, brouillons ou toutes, pour un département ou tous, dans un seul PDF.

## Export Excel

Bouton **Exporter en Excel** (administrateur) : relit toutes les fiches de la base et crée
`Export_DGS_fiches_AAAA-MM-JJ.xlsx` avec 3 feuilles :
- **Fiches** : une ligne par fiche, une colonne par champ (≈ 1 000 colonnes), filtres sur la ligne 1 ;
  les nombres et les années sont de vrais nombres Excel ;
- **Résumé** : nombre de fiches, terminées et brouillons par département ;
- **Lisez-moi** : date, auteur et source de l'export.
Les comptes et mots de passe ne sont jamais exportés.

## Si MySQL a un mot de passe

Modifier `api/config.php` : `'db_user' => 'root'`, `'db_pass' => 'votre_mot_de_passe'`.
Le fuseau horaire des dates se règle aussi dans `api/config.php` (`'fuseau' => 'America/Port-au-Prince'`).
Recommandé en production : créer un utilisateur MySQL dédié avec des droits limités à la base `dgs_evaluation`.

## Statistiques de la page d'accueil (v72)

- La page `accueil.html` contient une section **Statistiques** (menu « Statistiques ») : onglets *Ensemble / Grille DGS / Grille DEF*, filtres *Département* et *Statut*, 4 chiffres clés, et des graphiques (répartition par département ou par commune quand un département est choisi, secteur, milieu urbain/rural, état des fiches, catégorie d'établissement).
- Les données viennent de `api/index.php?action=stats_accueil`. Cette adresse est publique, mais elle ne renvoie **que des totaux** : aucun nom d'école, aucun code, aucun nom d'utilisateur.
- Une fiche DEF reprend le secteur, le milieu et la catégorie de la fiche DGS de la même école.
- Les graphiques sont dessinés par `stats.js` en SVG, sans bibliothèque externe : ils fonctionnent hors ligne. Ils suivent le mode sombre et la traduction kreyòl.
- Aucune modification de la base de données n'est nécessaire.
- Animations : les barres montent, les graphiques ronds se dessinent en tournant, les chiffres comptent de 0 à leur valeur ; elles se lancent quand la section devient visible et à chaque changement de filtre. Elles sont coupées si l'ordinateur demande « réduire les animations ».

## Tailles d'écran (v72)

- `ecrans.css` (chargé à la fin de `index.html` et `def.html`) adapte l'application à toutes les tailles d'écran d'ordinateur : barre d'outils sur une ligne dès 1280 px (sur deux lignes rangées en dessous, « Déconnexion » à droite), titre sur une ligne dès 1024 px, en-tête plus compact sur les écrans peu hauts, contenu et fenêtre du rapport élargis sur les grands écrans (1500, 1900 et 2400 px et plus).
- Page d'accueil : menu ☰ en dessous de 900 px, liens visibles au-dessus, contenu élargi sur grand écran.
- Vérifié sans défilement horizontal de 800 à 3840 px de large.
- Graphique « Répartition par département » de l'accueil : après la montée, les barres montent et descendent en vague, sans arrêt ; la vague s'arrête quand la souris est sur le graphique (pour lire les chiffres).

## Page d'accueil : photos des écoles (v72)

- La section « Fonctionnement » est remplacée par « Nos écoles » : 4 photos alignées côte à côte (dossier `img/ecoles/`), en cartes de taille égale avec titre et phrase. Quand la section devient visible, les photos apparaissent l'une après l'autre ; elles se soulèvent au survol de la souris. 4 colonnes sur ordinateur, 2 sur écran moyen, 1 sur téléphone.
- Pour changer une photo : remplacer `img/ecoles/ecole_1.jpg` à `ecole_4.jpg` par une image du même nom (format paysage, 1600 px de large ou plus de préférence).
- Texte de « La plateforme » reformulé : saisie par un agent habilité, validation par double signature, données à jour pour le suivi, les rapports et la planification.
- Les liens du menu (Statistiques, Nos écoles…) font défiler la page sans ouvrir « Quitter le site ? ».
- Barre de la grille DEF : « Grille DGS » remplacé par un bouton icône ✕ (même style que les autres boutons Fermer), qui ferme la grille DEF et revient à la grille DGS (caché pour les comptes qui n'ont que la grille DEF).
- Boutons de grille, présents sur les deux pages : « Grille DGS » ouvre la page de la grille DGS, « Grille DEF » ouvre la page de la grille DEF (la fiche ouverte est enregistrée avant). Le bouton de la grille où l'on se trouve a une barre rouge fixe ; l'autre en reçoit une au survol. La page DEF a aussi ✕ (retour à la grille DGS). Ces boutons sont cachés pour les comptes qui n'ont qu'une seule grille.
- Photos « Nos écoles » : quand la souris passe dessus (ou au clavier avec Tab), la carte rebondit, la photo zoome et une onde part du point d'entrée de la souris ; un clic ne déclenche rien.
- Gestion des comptes : en modifiant un compte, l'administrateur peut aussi changer le nom d'utilisateur (même règles : 3 à 30 caractères, minuscules, chiffres, point, tiret ; refusé s'il est déjà pris). Les fiches, les écoles du directeur et l'historique restent liés au compte, le mot de passe ne change pas, et le changement est noté dans l'historique des connexions. Aucune modification de la base n'est nécessaire.

## Carte des comptes connectés (v73)

- Menu « Gestion comptes ▾ → Carte des comptes connectés » (administrateur, droit « gérer les comptes ») : carte d'Haïti par département (sans Internet), comptes en ligne en points rouges, liste à droite (en ligne / hors ligne), filtre par département et recherche, mise à jour toutes les 30 s. Fichiers : `carte.js` (chargé à la première ouverture), `carte.css`.
- Position d'un compte : 1) GPS, seulement si l'agent a accepté de la partager ; 2) sinon département de la dernière fiche qu'il a créée ou modifiée ; 3) sinon, pour un directeur, école de son compte.
- Partage de la position (`position.js`, pages DGS et DEF) : à chaque connexion d'un compte autre que l'administrateur, la position est demandée directement au navigateur (son message « Autoriser / Bloquer » ; pas de fenêtre de la plateforme, seulement l'écran « Localisation en cours… » en attendant). Un refus du navigateur ou une position introuvable affichent l'écran « Compte suspendu » (boutons « Réessayer » et « Se déconnecter ») : on ne peut plus travailler tant que la position n'est pas partagée, et le serveur refuse tout enregistrement tant que la position n'a pas été partagée depuis la connexion (code 428). Le contrôle n'a lieu qu'une fois, à la connexion : ensuite plus aucun message ni blocage jusqu'à la déconnexion (rechargement, passage DGS ↔ DEF compris) ; la position est seulement renvoyée discrètement toutes les 5 min. Si le navigateur a déjà l'autorisation, la position part sans fenêtre. Renvoi toutes les 5 min, page ouverte. Réglage `'position_obligatoire' => true` dans `api/config.php` (mettre `false` pour revenir à un partage facultatif ; une ligne absente vaut `true`). Le navigateur ne donne la position que sur `http://localhost` ou en HTTPS : sur une autre adresse en `http://`, les comptes restent suspendus.
- Google Maps (facultatif) : ajouter dans `api/config.php` la ligne `'google_maps_cle' => 'VOTRE-CLÉ',` (clé « Maps JavaScript API », limitée à l'adresse du site). Sans clé ou sans Internet, l'onglet Google Maps explique comment l'activer et la carte des départements reste utilisée. `config.php` n'est jamais publié sur GitHub.
- Table `positions` créée automatiquement (ou `sql/migration_v73_positions.sql`, sans effacer de données). Limites des départements : geoBoundaries (CC BY 4.0).
- Bouton Retour du navigateur : la fenêtre « Quitter la plateforme ? » passe toujours au-dessus des autres écrans (localisation en cours, compte suspendu, carte des comptes), sinon elle restait cachée derrière.

## Sécurité des informations publiques (v74)

- `.htaccess` : les fichiers internes (`.md`, `.sql`, `.xlsx`, `.csv`, `.log`, `.bak`, `.zip`, `.json`…) ne sont jamais servis au public ; le README ne contient plus de mot de passe.
- `diagnostic.php` ne répond qu'au PC serveur (`localhost`) ; depuis un autre poste : « 403 ».
- `sql/securite_mysql.sql` : crée le compte MySQL `dgs_app` (droits seulement sur la base `dgs_evaluation`) avec un mot de passe ; mettre ensuite `db_user` = `dgs_app` et `db_pass` dans `api/config.php`. N'efface aucune donnée.
- Page d'accueil : chiffre « 5 rôles d'utilisateurs » retiré (il reste « 2 grilles » et « 10 départements »).

## Adresses sans extension (v74)

- Les pages s'ouvrent sans « .html » ni « .php » : `http://localhost/dgs/` (accueil), `/dgs/index` (grille DGS et connexion), `/dgs/def` (grille DEF), `/dgs/diagnostic`. Une ancienne adresse avec extension (favori, lien) est redirigée automatiquement vers la nouvelle. Les pages appellent l'API par `api/?action=…` (sans « index.php »).
- Règles dans `dgs/.htaccess` (module Apache `mod_rewrite`, actif par défaut dans XAMPP) et `DirectoryIndex index.php` dans `dgs/api/.htaccess`.

## Guide « Créer un compte » (v75)

- Page de connexion : « Comment créer un compte » ouvre un guide illustré en **français** et en **créole haïtien** (onglets ; il s'ouvre dans la langue de la plateforme). Contenu : qui peut créer un compte, ce qu'il faut avant de commencer, les 6 étapes avec captures, la connexion les fois suivantes, les problèmes courants et leurs solutions. Bouton « Créer mon compte maintenant » et « Imprimer le guide » (les deux langues).
- Dans la création de compte : lien « Voir le guide de création de compte ».
- Fichiers : `guide.js`, `guide.css`, images `img/guide/etape0.jpg` à `etape4.jpg`. Le guide n'est pas retraduit automatiquement (chaque langue a son propre texte).
- Directeur : une fiche « Terminée » est en lecture seule. Dans « Fiches de mon école », le bouton Modifier (crayon) est grisé et seul « Voir les détails » (œil) reste actif. Le serveur refuse aussi toute modification d'une fiche terminée par un directeur (code 403).
- Guide « Créer un compte » : page de couverture bilingue (logo du MENFP, République d'Haïti, blocs DGS — Direction du Génie Scolaire et DEF — Direction de l'Enseignement Fondamental, titre en français et en créole, édition). En tête du guide à l'écran, première page à l'impression. Logo : `img/guide/logo_menfp.jpg`.

## Sécurité renforcée (v76)

- **Comptes directeurs à valider** : un compte créé avec le code de l'école est « À valider ». Le directeur ne peut pas se connecter tant que l'administrateur ne l'a pas validé dans *Gestion des comptes* (boutons **Valider** / **Refuser** ; Refuser supprime le compte). Une notification prévient l'administrateur.
- **Mot de passe à changer** : à la connexion, une fenêtre oblige à changer un mot de passe par défaut, un mot de passe donné par l'administrateur (nouveau compte ou réinitialisation). Rien d'autre n'est possible avant (code 423). Règles : 8 caractères ou plus avec lettres et chiffres (12 pour l'administrateur), différent de l'ancien, sans le nom d'utilisateur.
- **Blocage des essais** : par nom d'utilisateur + ordinateur (`max_echecs`) et par ordinateur, tous noms confondus (`max_echecs_poste`, 20 par défaut). Code d'école à l'inscription : 5 erreurs en 10 minutes par ordinateur.
- **Administrateur** : déconnexion après `inactivite_admin_minutes` (60 par défaut) d'inactivité.
- **En-têtes de sécurité** et liste des dossiers interdite (`.htaccess`) ; dossier `outils/` fermé au navigateur.
- **Polices locales** (`polices/`, licence OFL) : plus aucun appel à Google Fonts.
- `sql/desactiver_comptes_test.sql` : désactive les comptes de test avant la mise en service.
- `outils/sauvegarde_dgs.bat` : sauvegarde quotidienne de la base (à planifier dans le Planificateur de tâches Windows, garde 30 jours) ; `outils/HTTPS_XAMPP.txt` : activer HTTPS.
- Nouvelles clés possibles dans `api/config.php` : `'inactivite_admin_minutes' => 60`, `'max_echecs_poste' => 20` (facultatives : valeurs par défaut sinon). Les nouvelles colonnes de la base sont ajoutées automatiquement, aucune donnée n'est effacée.
- Page d'accueil (v77) : le chiffre « fiches terminées » et la barre « Fiches terminées » du graphique (vue Ensemble) sont retirés ; il reste écoles évaluées, fiches DGS et DEF, départements commencés.

## Activation des comptes directeurs (v78)

Trois façons d'activer un compte directeur créé avec le code de l'école :
1. **Code d'activation** : *Gestion comptes → Codes d'activation des écoles* → « Générer les codes manquants », puis « Imprimer les codes » (une carte FR/KR par école). Le directeur tape ce code (ex. `K7M4-2QXP`) dans « Code d'activation » à la création du compte : compte actif tout de suite. Un code ne sert qu'une fois ; « Nouveau code » remplace l'ancien.
2. **Code par SMS ou e-mail** : l'administrateur enregistre un téléphone et/ou un e-mail de vérification pour l'école (même écran). Le directeur clique « Par SMS » ou « Par e-mail » et reçoit un code à 6 chiffres valable 15 minutes. Nécessite Internet sur le serveur et un fournisseur configuré dans `api/config.php` (Gmail pour les e-mails, Twilio pour les SMS, ou mode `journal` pour essayer sans envoi réel). Voir `outils/SMS_EMAIL.txt` et le bouton « Tester l'envoi ».
3. **Sans code** : le compte reste « À valider » ; l'administrateur valide ou refuse. Sans refus, il est validé automatiquement après `validation_auto_heures` (48 h par défaut, 0 = jamais). La date est affichée au directeur et dans *Gestion des comptes*.

- Nouvelle table `ecoles_activation`, créée automatiquement (aucune donnée effacée).
- Nouvelles clés facultatives de `api/config.php` : `validation_auto_heures`, `sms` et `email` (modèle dans `config.example.php`). Sans elles : validation automatique après 48 h, SMS et e-mail désactivés.
- Fichiers : `activation.js`, styles dans `carte.css`, `outils/SMS_EMAIL.txt`.
- Pied de page de l'accueil (v79) : « version 67 » retiré.
- `sql/supabase_structure.sql` (v79) : structure de la base pour Supabase / PostgreSQL (schéma `dgs`, RLS activée, tables vides sauf les rôles). La plateforme PHP, elle, fonctionne toujours avec MySQL / MariaDB.
- Copie de sauvegarde vers Supabase (v80) : `outils/sync_supabase.bat` recopie chaque jour toutes les tables MySQL dans le schéma `dgs` de Supabase (remplacement complet, en une transaction). Réglages : bloc `supabase` de `api/config.php` (Session pooler). Instructions : `outils/SUPABASE_SAUVEGARDE.txt`. Option `--verifier` pour comparer les nombres de lignes.
- Historique des connexions (v81) : bouton « Effacer les filtres » (visible dès qu'une période, un type d'événement ou une recherche est choisi) qui remet le journal complet.
- Historique des connexions (v82) : suppression d'événements par l'administrateur — cases à cocher (page entière ou ligne par ligne), « Supprimer la sélection » et « Supprimer les événements filtrés / tout l'historique affiché », avec confirmation. Chaque suppression laisse une ligne « historique : N événement(s) supprimé(s) » dans le journal. Action POST hist_supprimer (administrateur seulement).
- Corbeille des fiches (v83) : une fiche supprimée (DGS ou DEF) est copiée entière dans `fiches_corbeille` puis retirée des listes ; *Gestion comptes → Corbeille des fiches* permet de la restaurer (réponses, signatures, statut, contributeurs) ou de la supprimer définitivement / vider la corbeille. Pas d'effacement automatique (`corbeille_jours` => 0 dans config.php). Restauration refusée si l'école a déjà une autre fiche dans la même grille. Supabase : exécuter une fois `sql/supabase_ajout_corbeille.sql`.
- Directeur (v84) : UNE seule école par compte (refus de plusieurs codes et d'un 2e compte directeur pour la même école ; un ancien compte à plusieurs codes n'utilise que le premier, signalé en rouge dans Gestion des comptes). Sa liste montre la fiche DGS et la fiche DEF sur deux lignes, chacune avec ses boutons : DGS (Modifier, Voir) dans la grille DGS ; DEF (Modifier la section A, Voir) ouvrent la grille DEF (def?ouvrir=N° / def?voir=N°). Dans la DEF, le directeur ne remplit que la section A ; identification et signature viennent de la fiche DGS (recopie DGS → DEF seulement).
- v85 : outil de tests outils/TESTS_PLATEFORME.bat (tests_plateforme.php) : « tester » joue tous les rôles sur les écoles temporaires TST-901 à 904 (directeur qui a rempli / aucun directeur / directeur sans saisie, DGS et DEF) et écrit un rapport [OK]/[FAILLE] ; « preparer » crée les comptes essai.* et les écoles TST-201 à 208 pour les tests à la main (liste dans outils/ECOLES_DE_TEST.txt) ; « nettoyer » retire tout. Corrections trouvées par les tests : une fiche « Terminée » est verrouillée pour tous sauf l'administrateur (avant, l'évaluateur ou le pédagogue qui y avait travaillé pouvait encore la changer) ; une correction du directeur dans la DGS n'est plus recopiée dans une fiche DEF déjà terminée.
- v86 : (1) mot de passe FORT obligatoire (8 caractères, 12 pour l'administrateur, avec majuscule, minuscule, chiffre et caractère spécial) avec message clair de ce qui manque et jauge faible / moyen / fort (mdp.js) - inscription, création de compte, changement de mot de passe ; (2) le directeur ne remplit plus le nom ni le téléphone de l'inspecteur de zone (grisés, réservés à l'évaluateur) ; (3) plus de signature automatique en ouvrant l'étape Signatures : on signe seulement en dessinant dans le cadre ; l'évaluateur doit d'abord remplir sa partie (niveaux d'intervention, inspecteur, informations générales), le pédagogue l'identification du diagnostic et au moins 5 réponses ; confirmation avant qu'une signature rende la fiche « Terminée » ; « Effacer » retire vraiment la signature (date comprise). Mêmes règles vérifiées par le serveur.
- v87 : (1) une fiche ne passe « Terminée » que par une action volontaire : bouton « Terminer la fiche » (étape Signatures), accepté seulement si les deux signatures sont là et si toutes les règles sont respectées (partie de l'agent, effectifs, identification) ; sinon message de ce qui manque et la fiche reste en brouillon ; « Enregistrer sans terminer » garde la fiche modifiable même après les deux signatures ; peuvent terminer : l'évaluateur ou le directeur (DGS), le pédagogue (DEF), l'administrateur ; les fiches déjà terminées gardent leur statut (migration automatique). (2) outils/TESTS_PLATEFORME.bat choix 3 « demo » : 12 écoles TST-301 à TST-312 (congréganistes, lycées laïcs, lycée national, nationales, communale, presbytérale, protestante, communautaire) remplies rôle par rôle avec signatures dessinées, à des étapes différentes (liste dans outils/DEMO_ECOLES.txt).
- v88 : Rapport général enrichi (bouton « Rapport général », aussi dans Historique « Rapport général (fiches + connexions) ») : statuts séparés (terminées / en attente / brouillons), nouvelle partie « Les fiches, école par école » (DGS et DEF : école, code, type / secteur, commune, élèves, agent, signatures directeur / agent, date, statut), partie « Connexions » sur la même période (totaux et détail par compte) ; bouton « Imprimer les fiches complètes » (chaque fiche en entier, comme l'export des évaluateurs) ; correction du chevauchement de l'en-tête du PDF.
- v89 : hébergement en ligne (Render ou tout hébergeur Docker) : Dockerfile + render.yaml (site PHP/Apache + base MariaDB privée avec disque), configuration lue dans les variables d'environnement (render/config.php), création automatique des tables si la base est vide (jamais d'effacement), option DGS_DEMO ; côté plateforme : connexion SSL possible à une base distante (db_ssl) et vraie adresse IP du visiteur derrière un proxy (derriere_proxy). Guide : HEBERGEMENT_RENDER.md.
- v90 : base de données sur Supabase (PostgreSQL) possible : la plateforme traduit au vol ses requêtes MySQL quand db_type = pgsql (XAMPP / MySQL inchangé) ; structure PostgreSQL complète et sans danger (sql/postgresql/dgs_postgresql.sql, relançable, ne supprime rien) ; Render : render.yaml pour Supabase (DB_HOST, DB_USER, DB_PASSWORD demandés à la création), mise à niveau automatique de la structure à chaque démarrage, démonstration PostgreSQL ; outils/sync_supabase.php refuse d'écraser une base déjà utilisée en ligne (sauf --forcer). Testé : 114 contrôles OK sur PostgreSQL et sur MySQL.
- v91 : codes d'activation par e-mail possibles sur Render gratuit (le SMTP y est bloqué) : nouveau mode d'envoi 'brevo' (API web de Brevo, HTTPS port 443, gratuit 300 e-mails par jour) ; Render : variables EMAIL_MODE=brevo, BREVO_CLE, SMTP_EXPEDITEUR. Parcours testé : e-mail de l'école enregistré par l'administrateur, code reçu, compte directeur actif sans validation.
- v92 : envoi immédiat du code d'activation au directeur depuis « Codes d'activation des écoles » : bouton WhatsApp (ouvre WhatsApp avec le message et le code déjà écrits, numéro haïtien +509) et bouton E-mail (envoi direct par la plateforme) ; date et moyen d'envoi affichés (« Envoyé par WhatsApp le … ») ; réglage adresse_publique pour l'adresse mise dans le message.
- v93 : grille DEF révisée. Nouveau rôle « Ingénieur DEF » (sections D à J et annexe 2) ; le pédagogue remplit seulement les informations générales, B, C, l'annexe 1 et sa signature ; la section A reste au directeur. Code 0.1 généré par la plateforme (DEF-département-initiales-numéro, ex. DEF-CEN-ENH-012) ; date de visite 0.2 fixée à la première ouverture par le pédagogue, avec la dernière mise à jour affichée. Champs en cases : 0.3 répondant, A.2 accès, B.3 enseignants par cycle et discipline, B.5 présents avec taux et tranche calculés, B.6 9e AF seulement (taux de réussite calculé), B.7 français / mathématiques / sciences avec niveau, C.1 directeur (téléphone +509, e-mail vérifiés), C.2 et C.3 quantité → cases « Nom complet », C.4, C.6, C.7 ; C.5 retiré. Les anciennes réponses libres restent visibles en lecture seule. « Terminer » exige aussi la partie de l'ingénieur DEF. PDF et Excel à jour ; traductions créoles. Correction : l'ajout d'un rôle échouait sous MySQL (compteur des rôles épuisé par d'anciens INSERT IGNORE). Tests : 124 OK sur MySQL et PostgreSQL.
- v94 : grille DEF, E.5 « Connexion Internet » en cases : opérateur Natcom / Digicel / Starlink / Aucune connexion (plusieurs choix) et stabilité (stable, moyenne, instable) ; le débit est retiré. Bandeau bleu : la langue (globe avec FR ou KR), le mode sombre (lune / soleil) et la déconnexion (bouton rouge) sont maintenant des icônes en haut à droite, sur la page principale et sur la grille DEF ; le bouton « Déconnexion » de la barre est retiré.
- v95 : « Mon tableau de bord » pour chaque agent (évaluateur DGS, ingénieur DGS, pédagogue, ingénieur DEF) : bouton dans la barre ; chiffres de ses fiches (terminées, en attente, brouillons), « ma partie à compléter » fiche par fiche avec ce qui reste à faire, activité des 30 derniers jours, fiches par département, derniers enregistrements, bouton Ouvrir et impression (api ?action=mon_travail, réservé aux agents). DEF E.5 : opérateur en boutons radio (un seul choix : Natcom, Digicel, Starlink ou Aucune connexion). Tests : 128 OK sur MySQL et PostgreSQL.
- v96 : bouton « Mon tableau de bord » corrigé (l'icône s'affichait en grand cadre vide chez l'évaluateur) ; « Imprimer » remplacé par « Rapport PDF » : rapport d'activité individuel au format officiel MENFP, sans graphique (identification, synthèse chiffrée, fiches où ma partie reste à compléter, liste de mes fiches, journal d'activité, cases Signature de l'agent et Visa du superviseur, pages numérotées).
- v97 : correction - une fiche ne peut plus être « Terminée » si l'évaluateur (DGS) ou le pédagogue (DEF) ne l'a pas signée en DESSINANT sa signature : le nom et la date seuls ne suffisent plus. « Terminer la fiche » sans signature affiche une alerte « Signez d'abord la fiche » et ramène au cadre de signature ; le serveur refuse aussi. Les fiches déjà « Terminée » sans signature dessinée repassent automatiquement « En attente » (ou « Brouillon ») à la première connexion, avec « Terminer » remis à zéro, pour être signées puis terminées normalement (MySQL et PostgreSQL). Tests : 129 OK.
- v98 : grille DEF, cadre « Enquêteur ou enquêtrice (pédagogue DEF) » : le nom du pédagogue connecté et la date du jour sont remplis automatiquement (champs en lecture seule) tant que la fiche n'est pas signée ; la signature reste à dessiner dans le cadre. Le serveur fait de même. Signer = dessiner : le nom et la date seuls ne déclenchent plus le contrôle « avant de signer » ni « Terminée ». Tests : 130 OK.
- v99 : « Mon tableau de bord » du DIRECTEUR : les fiches de son école grille par grille (DGS et DEF) - statut, agent et sa signature, ma signature, ce qu'il me reste à faire, ce qui reste pour terminer la fiche, bouton Ouvrir (passe à la bonne page), rapport PDF officiel avec visa de l'inspecteur / DDE. Nouvel écran « Gestion comptes → Configuration des e-mails » (administrateur) : Gmail avec mot de passe d'application, Brevo, mode essai ou désactivé, et « Envoyer le test » ; réglages gardés dans api/email.local.php (secret, jamais renvoyé au navigateur, exclu des zip et de GitHub). Tests : 130 OK sur MySQL et PostgreSQL.
- v100 : « Rapport général des fiches DGS et DEF » organisé grille par grille : vue d'ensemble, PARTIE 1 grille DGS (chiffres, fiches école par école, départements, communes), PARTIE 2 grille DEF (idem + notes, avis, pièces), PARTIE 3 connexions ; chaque grille commence sur une nouvelle page du PDF. Page d'accueil : langue, mode sombre et déconnexion en icônes dans la barre bleue (déconnexion visible seulement si une session est ouverte). « Mon tableau de bord » : petites animations (ouverture, cartes, chiffres qui montent, barres qui poussent, lignes du tableau), coupées si l'ordinateur demande de réduire les animations.
- v101 : SMS configurables depuis la plateforme : Gestion comptes → « Configuration des e-mails et SMS », partie SMS (Twilio : Account SID, Auth Token, numéro d'envoi ; mode essai ; désactivé) avec « Envoyer le SMS de test » ; réglages gardés dans api/sms.local.php (secret, jamais renvoyé au navigateur, exclu des zip et de GitHub). Messages clairs pour les refus Twilio (compte d'essai, Geo permissions Haïti, identifiants).
- v102 : bandeau bleu refait, plus sobre et professionnel (plateforme DGS et grille DEF) : armoiries d'Haïti (palmiste) sans fond ni cercle, filet vertical, « République d'Haïti » en petites capitales, ministère, titre et direction hiérarchisés ; filet rouge affiné. Le logo MENFP reste utilisé (caché) pour les en-têtes des PDF.
- v103 : codes d'activation simplifiés. Écran administrateur : état de l'envoi (e-mail, SMS) avec bouton « Configurer l'envoi des codes », 3 étapes expliquées, téléphone et e-mail du directeur enregistrés tout seuls, code de secours avec WhatsApp / E-mail. Création du compte directeur : 1 École, 2 Code reçu (boutons « Par SMS » / « Par e-mail », code à 6 chiffres vérifié tout de suite, renvoi après 60 s, code de secours de l'administrateur, ou continuer sans code), 3 Mot de passe ; nouvel appel api inscription_verifier. Page de connexion : langue et mode sombre en icônes. Correction : une erreur de nom ou de mot de passe ne ramène plus à l'étape du code.
- v104 : mode essai pour tester la création des comptes directeurs sans Gmail ni Twilio : si l'e-mail ou le SMS est réglé sur « Mode essai », le code à 6 chiffres s'affiche sur l'écran du directeur (encadré orange + « Utiliser ce code »). À remettre sur Gmail / Twilio avant l'utilisation réelle.
- v105 : bouton « Écoles d'essai » (Gestion comptes → Codes d'activation) : crée 3 écoles ESSAI-01 à ESSAI-03 sans compte directeur, avec leur code de secours, pour tester la création des comptes directeurs ; recliquer remet tout à zéro, « Retirer les écoles d'essai » efface tout.
- v106 : connexion à l'API SIGE (Gestion comptes → « Connexion SIGE (API) ») avec un simulateur de test (sige_simulateur/, 12 écoles fictives SIGE-001 à SIGE-012, clé API gardée dans api/sige.local.php, jamais dans les zip) : création du compte directeur vérifiée dans SIGE (école + e-mail du directeur venant de SIGE), remplissage automatique des informations générales des nouvelles fiches DGS et DEF, import de toutes les écoles. Format attendu : sige_simulateur/CONTRAT_API_SIGE.txt.
- v107 : « Tester la connexion » SIGE ne donne plus « Erreur du serveur » : toute panne de l'appel devient un message clair ; en mode simulateur, si le serveur ne peut pas s'appeler lui-même (XAMPP, pare-feu, proxy), le simulateur est utilisé directement.
- v108 : après chaque mise à jour, toutes les sessions sont fermées (constante VERSION_PLATEFORME dans api/index.php, à changer à chaque version) : la page de connexion affiche « La plateforme a été mise à jour : reconnectez-vous ». Guide refait : « Guide : se connecter et créer un compte » (FR / KR), avec de nouvelles captures (connexion, création du compte directeur avec code par SMS / e-mail, SIGE, après une mise à jour, problèmes fréquents).
- v109 : logo officiel MENFP (Gouvernement de la République d'Haïti) à la place des armoiries et des textes « République d'Haïti / Ministère de l'Éducation Nationale et de la Formation Professionnelle » : en-tête bleu des grilles DGS et DEF (version texte blanc), page de connexion et page d'accueil (version couleur).
- v110 : page d'accueil : les boutons langue (FR / KR) et mode sombre sont en haut à droite, à la place de « Restez connectés avec nous » (les réseaux restent en bas de page) ; logo MENFP en version texte blanc en mode sombre.
