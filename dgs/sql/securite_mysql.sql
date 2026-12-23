-- =====================================================================
--  Sécurité MySQL : un compte réservé à la plateforme, avec un mot de passe
--  À exécuter UNE fois dans phpMyAdmin (onglet SQL), connecté en root.
--  N'efface aucune donnée.
--
--  AVANT d'exécuter : remplacez les deux CHOISISSEZ-UN-MOT-DE-PASSE ci-dessous
--  par un vrai mot de passe (12 caractères ou plus, lettres + chiffres + signes,
--  sans apostrophe ').
--
--  APRÈS : dans C:\xampp\htdocs\dgs\api\config.php, mettez
--      'db_user' => 'dgs_app',
--      'db_pass' => 'le même mot de passe',
-- =====================================================================

CREATE USER IF NOT EXISTS 'dgs_app'@'localhost' IDENTIFIED BY 'CHOISISSEZ-UN-MOT-DE-PASSE';
CREATE USER IF NOT EXISTS 'dgs_app'@'127.0.0.1' IDENTIFIED BY 'CHOISISSEZ-UN-MOT-DE-PASSE';

-- droits seulement sur la base de la plateforme (pas sur les autres bases du serveur)
GRANT ALL PRIVILEGES ON dgs_evaluation.* TO 'dgs_app'@'localhost';
GRANT ALL PRIVILEGES ON dgs_evaluation.* TO 'dgs_app'@'127.0.0.1';
FLUSH PRIVILEGES;
