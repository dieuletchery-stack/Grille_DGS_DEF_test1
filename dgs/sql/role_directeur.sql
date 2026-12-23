-- =====================================================================
--  (Facultatif) À importer UNE FOIS dans une base dgs_evaluation qui existe déjà.
--  L'application fait aussi cette mise à jour toute seule à la première connexion.
--  Ce fichier N'EFFACE RIEN : il ajoute le rôle « Directeur d'école »
--  et la table qui relie chaque directeur à son ou ses écoles.
-- =====================================================================
SET NAMES utf8mb4;
USE dgs_evaluation;
INSERT IGNORE INTO roles (code, libelle, voir_tout, peut_creer, peut_modifier, peut_importer, peut_supprimer, peut_exporter, gerer_comptes)
VALUES ('directeur', 'Directeur d''école', 0, 0, 1, 0, 0, 0, 0);
CREATE TABLE IF NOT EXISTS directeur_ecoles (
  utilisateur_id INT UNSIGNED NOT NULL,
  code_ecole     VARCHAR(40)  NOT NULL,
  PRIMARY KEY (utilisateur_id, code_ecole),
  KEY idx_de_code (code_ecole),
  CONSTRAINT fk_de_utilisateur FOREIGN KEY (utilisateur_id) REFERENCES utilisateurs (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
