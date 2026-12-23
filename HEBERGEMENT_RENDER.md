# Mettre la plateforme DGS / DEF en ligne : site sur Render, base de données sur Supabase

```
Navigateur  →  Render (site PHP, Docker)  →  Supabase (base PostgreSQL, schéma « dgs »)
```

- **Render** fait tourner le site (dossier `dgs`, dans Docker). Plan gratuit possible.
- **Supabase** garde la base de données (PostgreSQL). Plan gratuit possible.
- Aucun mot de passe n'est écrit dans les fichiers : ils se mettent seulement dans Render.

La plateforme fonctionne toujours aussi avec XAMPP (MySQL) : rien ne change pour l'installation locale.

---

## Étape 1 - Supabase : préparer la base

1. Sur **supabase.com** : ouvrez votre projet (ou **New project** : nom `dgs-def`, un **mot de passe de base** solide que vous notez, région **East US**).
2. Menu de gauche **SQL Editor** → **New query** → ouvrez le fichier `dgs/sql/postgresql/dgs_postgresql.sql` du zip, copiez **tout** son contenu, collez → **Run**.
   - Ce script **n'efface rien** : il crée le schéma `dgs`, les tables, les règles et le compte `superadmin` (s'il n'y a pas encore d'administrateur).
   - Si vous aviez déjà importé les « 10 parties » ou utilisé `sync_supabase.bat`, il complète simplement ce qui manque.
   - (Si vous sautez cette étape, Render la fait tout seul au premier démarrage.)
3. Récupérez les informations de connexion : bouton **Connect** (en haut) → onglet **Connection string** → **Session pooler** (important : pas « Direct connection », que Render ne peut pas joindre, et pas « Transaction pooler »). Vous y lisez :
   - **host** : par exemple `aws-0-us-east-1.pooler.supabase.com` → ce sera `DB_HOST`
   - **port** : `5432`
   - **database** : `postgres`
   - **user** : par exemple `postgres.abcdefghijklmnop` → ce sera `DB_USER`
   - **password** : le mot de passe de la base (étape 1.1) → ce sera `DB_PASSWORD` (oublié ? **Project Settings → Database → Reset database password**)

## Étape 2 - Copier vos fiches et comptes de XAMPP vers Supabase (facultatif)

Si vous voulez garder les données saisies sur votre ordinateur :
1. Dans `C:\xampp\htdocs\dgs\api\config.php`, remplissez le bloc `'supabase'` avec les valeurs de l'étape 1.3 (`hote`, `utilisateur`, `mot_de_passe`).
2. Double-cliquez sur `dgs\outils\sync_supabase.bat`. Il copie toutes les tables (comptes, fiches, historique…) dans Supabase.
3. **À faire AVANT la mise en service.** Une fois la plateforme en ligne, l'outil refuse de recopier (il effacerait ce qui a été saisi en ligne), sauf avec `sync_supabase.bat --forcer`.

## Étape 3 - GitHub : déposer le projet

1. **github.com** → **New repository** → nom `dgs-def` → **Private** → **Create repository**.
2. **uploading an existing file** → glissez **tout le contenu** du dossier `DGS_Render` (Dockerfile, render.yaml, dossiers dgs, render, build…). Au-delà de 100 fichiers, envoyez en deux fois.
3. **Commit changes**. `Dockerfile` et `render.yaml` doivent être à la **racine** du dépôt.

## Étape 4 - Render : mettre en ligne

1. **dashboard.render.com** → **New** → **Blueprint** → choisissez le dépôt `dgs-def`.
2. Render affiche le service `dgs-def` et demande 3 valeurs : **DB_HOST**, **DB_USER**, **DB_PASSWORD** → collez celles de l'étape 1.3 → **Apply / Deploy Blueprint**.
3. Attendez 5 à 10 minutes. Dans **dgs-def → Logs** vous devez lire :
   `[DGS] Structure prête (schéma dgs).`
4. Ouvrez l'adresse affichée en haut (ex. `https://dgs-def.onrender.com`) : la plateforme est à **/dgs/**.
5. Connectez-vous avec **superadmin** :
   - si vous avez copié vos données (étape 2) : votre mot de passe habituel ;
   - sinon : le mot de passe de départ de l'installation ; la plateforme oblige à le changer (12 caractères au moins, majuscule, minuscule, chiffre, signe).

## Réglages (Render → dgs-def → Environment)

| Variable | Rôle |
|---|---|
| `DB_TYPE` = `pgsql` | base PostgreSQL (Supabase) |
| `DB_HOST`, `DB_PORT` (5432), `DB_NAME` (postgres), `DB_USER`, `DB_PASSWORD` | connexion « Session pooler » de Supabase |
| `DB_SSL` = `require` | connexion chiffrée (obligatoire chez Supabase) |
| `DGS_DEMO` = `1` | ajoute les 12 écoles de démonstration (une fois). Pas sur la vraie base. |
| `POSITION_OBLIGATOIRE`, `GOOGLE_MAPS_CLE`, `EMAIL_MODE`, `SMTP_*`, `SMS_FOURNISSEUR`, `TWILIO_*` | mêmes réglages que dans config.php |

## Codes d'activation par e-mail (directeurs)

Render gratuit **bloque l'envoi d'e-mails par SMTP** (Gmail…). La plateforme envoie donc les codes par l'**API web de Brevo** (gratuit, 300 e-mails par jour) :
1. Compte gratuit sur **brevo.com**.
2. **Senders, Domains & Dedicated IPs → Senders → Add a sender** : l'adresse d'envoi (ex. `plateforme.dgs@gmail.com`), puis cliquez le lien reçu pour la valider.
3. **SMTP & API → API Keys → Generate a new API key** : copiez la clé `xkeysib-…` (elle n'est montrée qu'une fois).
4. Render → **dgs-def → Environment** : `EMAIL_MODE` = `brevo`, `BREVO_CLE` = la clé, `SMTP_EXPEDITEUR` = l'adresse validée → **Save**.

   > Sur Render, mettez ces réglages dans **Environment** (ils restent après chaque mise à jour). L'écran « Gestion comptes → Configuration des e-mails » (v99) marche aussi, mais sur Render gratuit le fichier qu'il enregistre est effacé à chaque redémarrage : il sert surtout sur XAMPP.
5. Plateforme → **Gestion comptes → Codes d'activation des écoles** : pour chaque école, l'**e-mail du directeur** → le bouton « Essai » envoie un message de test.
6. Le directeur crée son compte (« Créer un compte » sur la page de connexion) → **Par e-mail** → il tape le code à 6 chiffres reçu → compte actif tout de suite.

## Mettre à jour plus tard

Remplacez les fichiers dans GitHub : Render redéploie tout seul et, à chaque démarrage, complète la structure de la base **sans rien effacer**.

## Bon à savoir

- **Render gratuit** : le site s'endort après 15 minutes sans visite (environ 1 minute pour se réveiller). Plan payant = toujours éveillé.
- **Supabase gratuit** : un projet sans aucune activité pendant une semaine est mis en pause ; il se relance depuis le tableau de bord Supabase. Sauvegardes : **Database → Backups**.
- Les tables sont dans le schéma `dgs` (pas `public`) : elles ne sont **pas** exposées par l'API publique de Supabase, et la sécurité RLS est activée.
- Voir les données : Supabase → **Table Editor** → choisir le schéma **dgs** (vues `v_fiches`, `v_connexions`).
- Les fichiers `.bat` du dossier `outils` servent pour XAMPP, pas pour Render.

---

## Kreyòl - an kout

1. **Supabase** : SQL Editor → kole tout fichye `dgs/sql/postgresql/dgs_postgresql.sql` → **Run**. Apre sa : **Connect → Session pooler** → kopye *host*, *user* ak modpas baz la.
2. (Si w vle kenbe done XAMPP yo) ranpli blòk `supabase` nan `config.php` epi lanse `sync_supabase.bat` **anvan** ou mete sit la an liy.
3. **GitHub** : depo prive, mete tout sa ki nan dosye `DGS_Render` la ladan l.
4. **Render** : New → **Blueprint** → chwazi depo a → kole **DB_HOST**, **DB_USER**, **DB_PASSWORD** → **Apply**.
5. Louvri adrès sit la → **/dgs/** → konekte ak **superadmin**.
