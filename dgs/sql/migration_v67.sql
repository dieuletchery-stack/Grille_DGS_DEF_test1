-- =====================================================================
--  MIGRATION v67 - à importer UNE FOIS dans la base dgs_evaluation EXISTANTE
--  Ce script N'EFFACE AUCUNE DONNÉE (fiches, comptes, journal restent en place).
--  phpMyAdmin : cliquez sur la base « dgs_evaluation » > onglet Importer > ce fichier > Exécuter.
--  L'application fait aussi les étapes 1 à 5 toute seule à la première connexion ;
--  ce fichier garantit en plus la création des déclencheurs (étape 6).
--
--  1. Nouveaux rôles : Ingénieur DGS et Pédagogue (grille DEF)
--  2. Le directeur peut créer des fiches (pour son école seulement)
--  3. Compte administrateur : dgsadmin devient superadmin (même mot de passe)
--  4. Colonne fiches.grille : 'DGS' (grille d'évaluation) ou 'DEF' (diagnostic EFACAP)
--  5. Table notifications (cloche de l'administrateur)
--  6. Secteur : « Non public » devient « Congréganiste » ou « Privé »
--  7. Déclencheurs de validation (nom de l'inspecteur, secteur, années)
-- =====================================================================
SET NAMES utf8mb4;
USE dgs_evaluation;

-- 1. et 2. Rôles
INSERT IGNORE INTO roles (code, libelle, voir_tout, peut_creer, peut_modifier, peut_importer, peut_supprimer, peut_exporter, gerer_comptes) VALUES
  ('dgs',       'Ingénieur DGS', 1, 0, 1, 0, 0, 0, 0),
  ('pedagogue', 'Pédagogue (DEF)',      0, 1, 1, 0, 0, 0, 0);
UPDATE roles SET peut_creer = 1 WHERE code = 'directeur';
UPDATE roles SET libelle = 'Ingénieur DGS' WHERE code = 'dgs';

-- 3. superadmin (seulement si le nom n'est pas déjà pris)
UPDATE utilisateurs u
   SET u.nom_utilisateur = 'superadmin',
       u.nom_complet = IF(u.nom_complet = 'DGSAdmin', 'Super administrateur', u.nom_complet)
 WHERE u.nom_utilisateur = 'dgsadmin'
   AND NOT EXISTS (SELECT 1 FROM (SELECT id FROM utilisateurs WHERE nom_utilisateur = 'superadmin') x);

-- 4. Colonne « grille » (ajoutée seulement si elle manque)
DROP PROCEDURE IF EXISTS dgs_v67_colonnes;
DELIMITER $$
CREATE PROCEDURE dgs_v67_colonnes()
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.COLUMNS
                 WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'fiches' AND COLUMN_NAME = 'grille') THEN
    ALTER TABLE fiches ADD COLUMN grille VARCHAR(10) NOT NULL DEFAULT 'DGS' AFTER numero,
                       ADD KEY idx_fiches_grille (grille);
  END IF;
END$$
DELIMITER ;
CALL dgs_v67_colonnes();
DROP PROCEDURE dgs_v67_colonnes;

-- 5. Notifications de l'administrateur
CREATE TABLE IF NOT EXISTS notifications (
  id             INT UNSIGNED NOT NULL AUTO_INCREMENT,
  type           VARCHAR(20)  NOT NULL,              -- connexion | fiche
  utilisateur_id INT UNSIGNED NULL,                  -- qui
  nom            VARCHAR(100) NOT NULL DEFAULT '',
  message        VARCHAR(255) NOT NULL,              -- quoi
  fiche          VARCHAR(40)  NULL,
  nombre         INT UNSIGNED NOT NULL DEFAULT 1,    -- enregistrements regroupés (saisie continue)
  cree_le        DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,   -- quand
  maj_le         DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  lu             TINYINT(1)   NOT NULL DEFAULT 0,
  PRIMARY KEY (id),
  KEY idx_notif_lu (lu, maj_le),
  CONSTRAINT fk_notif_utilisateur FOREIGN KEY (utilisateur_id) REFERENCES utilisateurs (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. Secteur : ancien choix « Non public » -> Congréganiste (si le type le dit) sinon Privé
UPDATE fiches
   SET donnees = JSON_SET(donnees, '$.secteur',
         IF(JSON_UNQUOTE(JSON_EXTRACT(donnees, '$.type_etab')) = 'Congréganiste', 'Congréganiste', 'Privé'))
 WHERE JSON_UNQUOTE(JSON_EXTRACT(donnees, '$.secteur')) = 'Non public';

-- 7. Déclencheurs de validation (BEFORE INSERT / BEFORE UPDATE)
--    À la modification, seule une valeur CHANGÉE est contrôlée : une ancienne fiche
--    ne bloque donc jamais le travail des autres rôles.
DROP TRIGGER IF EXISTS trg_fiche_valid_ins;
DROP TRIGGER IF EXISTS trg_fiche_valid_upd;
DROP FUNCTION IF EXISTS fn_fiche_erreur;
DELIMITER $$
CREATE FUNCTION fn_fiche_erreur(d LONGTEXT, avant LONGTEXT) RETURNS VARCHAR(128) DETERMINISTIC
BEGIN
  DECLARE insp, insp0, sect, sect0, af, ac, af0, ac0 VARCHAR(255);
  SET insp  = TRIM(COALESCE(JSON_UNQUOTE(JSON_EXTRACT(d, '$.insp_nom')), ''));
  SET sect  = COALESCE(JSON_UNQUOTE(JSON_EXTRACT(d, '$.secteur')), '');
  SET af    = TRIM(COALESCE(JSON_UNQUOTE(JSON_EXTRACT(d, '$.annee_fondation')), ''));
  SET ac    = TRIM(COALESCE(JSON_UNQUOTE(JSON_EXTRACT(d, '$.annee_construction')), ''));
  SET insp0 = IF(avant IS NULL, NULL, TRIM(COALESCE(JSON_UNQUOTE(JSON_EXTRACT(avant, '$.insp_nom')), '')));
  SET sect0 = IF(avant IS NULL, NULL, COALESCE(JSON_UNQUOTE(JSON_EXTRACT(avant, '$.secteur')), ''));
  SET af0   = IF(avant IS NULL, NULL, TRIM(COALESCE(JSON_UNQUOTE(JSON_EXTRACT(avant, '$.annee_fondation')), '')));
  SET ac0   = IF(avant IS NULL, NULL, TRIM(COALESCE(JSON_UNQUOTE(JSON_EXTRACT(avant, '$.annee_construction')), '')));
  -- Nom de l'inspecteur de zone : lettres (accents compris), espaces, tirets, apostrophes
  IF insp <> '' AND NOT (insp <=> insp0)
     AND (NOT insp REGEXP '^[\\p{L} ''’-]+$' OR NOT insp REGEXP '\\p{L}') THEN
    RETURN 'Nom de l''inspecteur de zone : lettres uniquement (accents, espaces, tirets et apostrophes acceptes).';
  END IF;
  -- Secteur : un seul choix parmi Public, Congreganiste, Prive
  IF sect <> '' AND NOT (sect <=> sect0) AND sect NOT IN ('Public', 'Congréganiste', 'Privé') THEN
    RETURN 'Secteur : un seul choix possible (Public, Congreganiste ou Prive).';
  END IF;
  -- Année de fondation <= année de construction (égalité permise)
  IF af REGEXP '^[0-9]{4}$' AND ac REGEXP '^[0-9]{4}$' AND (NOT (af <=> af0) OR NOT (ac <=> ac0))
     AND CAST(af AS UNSIGNED) > CAST(ac AS UNSIGNED) THEN
    RETURN 'L''annee de fondation doit etre inferieure ou egale a l''annee de construction.';
  END IF;
  RETURN NULL;
END$$
CREATE TRIGGER trg_fiche_valid_ins BEFORE INSERT ON fiches FOR EACH ROW
BEGIN
  DECLARE e VARCHAR(128);
  SET e = fn_fiche_erreur(NEW.donnees, NULL);
  IF e IS NOT NULL THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = e; END IF;
END$$
CREATE TRIGGER trg_fiche_valid_upd BEFORE UPDATE ON fiches FOR EACH ROW
BEGIN
  DECLARE e VARCHAR(128);
  SET e = fn_fiche_erreur(NEW.donnees, OLD.donnees);
  IF e IS NOT NULL THEN SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = e; END IF;
END$$
DELIMITER ;

-- Vérification : fiches anciennes qui ne respectent pas les nouvelles règles (à corriger dans l'application)
SELECT numero, nom_etablissement,
       JSON_UNQUOTE(JSON_EXTRACT(donnees, '$.insp_nom'))           AS inspecteur,
       JSON_UNQUOTE(JSON_EXTRACT(donnees, '$.annee_fondation'))    AS fondation,
       JSON_UNQUOTE(JSON_EXTRACT(donnees, '$.annee_construction')) AS construction
  FROM fiches
 WHERE fn_fiche_erreur(donnees, NULL) IS NOT NULL;
