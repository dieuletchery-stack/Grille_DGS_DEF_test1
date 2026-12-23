-- =====================================================================
-- Migration v68 (NON destructive) : statut « En attente » et fiches partagées
-- À importer dans phpMyAdmin sur la base dgs_evaluation EXISTANTE.
-- (Facultatif : l'application fait aussi cette mise à jour toute seule à la connexion.)
-- Ne réimportez PAS dgs_evaluation.sql sur une base qui contient des fiches.
-- =====================================================================
SET NAMES utf8mb4;

ALTER TABLE fiches MODIFY statut ENUM('Brouillon','En attente','Terminée') NOT NULL DEFAULT 'Brouillon';

CREATE TABLE IF NOT EXISTS fiche_contributeurs (
  fiche_id       INT UNSIGNED NOT NULL,
  utilisateur_id INT UNSIGNED NOT NULL,
  PRIMARY KEY (fiche_id, utilisateur_id),
  KEY idx_contrib_user (utilisateur_id),
  CONSTRAINT fk_contrib_fiche FOREIGN KEY (fiche_id) REFERENCES fiches (id) ON DELETE CASCADE,
  CONSTRAINT fk_contrib_user FOREIGN KEY (utilisateur_id) REFERENCES utilisateurs (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Recalcul des statuts : « Terminée » seulement avec les DEUX signatures (directeur + agent de la grille) ;
-- signature du directeur seule = « En attente ».
UPDATE fiches SET statut = CASE
  WHEN TRIM(COALESCE(JSON_UNQUOTE(JSON_EXTRACT(donnees,'$.departement')),'')) <> ''
   AND TRIM(COALESCE(JSON_UNQUOTE(JSON_EXTRACT(donnees,'$.commune')),'')) <> ''
   AND TRIM(COALESCE(JSON_UNQUOTE(JSON_EXTRACT(donnees,'$.nom_etab')),'')) <> ''
   AND TRIM(COALESCE(JSON_UNQUOTE(JSON_EXTRACT(donnees,'$.sig_ev_nom')),'')) <> ''
   AND TRIM(COALESCE(JSON_UNQUOTE(JSON_EXTRACT(donnees,'$.sig_ev_date')),'')) <> ''
   AND TRIM(COALESCE(JSON_UNQUOTE(JSON_EXTRACT(donnees,'$.sig_dir_nom')),'')) <> ''
   AND TRIM(COALESCE(JSON_UNQUOTE(JSON_EXTRACT(donnees,'$.sig_dir_date')),'')) <> '' THEN 'Terminée'
  WHEN TRIM(COALESCE(JSON_UNQUOTE(JSON_EXTRACT(donnees,'$.sig_dir_nom')),'')) <> ''
   AND TRIM(COALESCE(JSON_UNQUOTE(JSON_EXTRACT(donnees,'$.sig_dir_date')),'')) <> '' THEN 'En attente'
  ELSE 'Brouillon' END;

-- Les fiches DEF manquantes des écoles déjà saisies par un directeur sont créées par l'application
-- à la première connexion (elle recopie les informations générales et la signature du directeur).

-- Libellé du rôle
UPDATE roles SET libelle = 'Évaluateur DGS' WHERE code = 'evaluateur';
