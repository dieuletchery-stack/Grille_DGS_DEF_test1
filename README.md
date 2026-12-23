# Plateforme d'évaluation DGS / DEF - MENFP

Application web (PHP 8 + MySQL/MariaDB sous XAMPP) : grille d'évaluation des établissements scolaires (DGS)
et grille nationale de diagnostic des écoles EFACAP (DEF).

- `dgs/` : l'application à copier dans `C:\xampp\htdocs\dgs` (documentation complète : `dgs/README.md`).
- `build/` : modèles et scripts Python qui génèrent `dgs/def.html` et `dgs/accueil.html`
  (`python build/build_def.py`, `python build/build_accueil.py`).

## Réglages locaux

`dgs/api/config.php` n'est pas dans le dépôt. Sans lui, l'application utilise `dgs/api/config.example.php`
(XAMPP par défaut : utilisateur `root` sans mot de passe). Si votre MySQL a un mot de passe, copiez
`config.example.php` en `config.php` et mettez-y vos identifiants : ce fichier ne sera jamais envoyé sur GitHub.

Les mots de passe par défaut et les comptes de test ne sont pas publiés ici.
