-- =====================================================================
--  Base de données : Grille d'évaluation des établissements scolaires
--  DGS / MENFP — MySQL 5.7+ / MariaDB 10.4+ (XAMPP)
--
--  Liaison des deux parties :
--    CONNEXIONS  : roles → utilisateurs → connexions (journal)
--    ÉVALUATIONS : fiches  (chaque fiche appartient à un utilisateur)
--
--  roles 1 ──< utilisateurs 1 ──< fiches
--                           1 ──< connexions
--
--  Import : phpMyAdmin → onglet « Importer » → choisir ce fichier → Exécuter
-- =====================================================================

SET NAMES utf8mb4;

-- ATTENTION : importer ce fichier SUPPRIME puis RECRÉE la base (comptes et fiches effacés).
-- À n'utiliser que pour une première installation ou une remise à zéro.
DROP DATABASE IF EXISTS dgs_evaluation;
CREATE DATABASE dgs_evaluation
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE dgs_evaluation;

-- ---------------------------------------------------------------------
--  1. RÔLES  (droits de chaque rôle)
-- ---------------------------------------------------------------------
CREATE TABLE roles (
  id            TINYINT UNSIGNED NOT NULL AUTO_INCREMENT,
  code          VARCHAR(20)  NOT NULL,              -- admin / evaluateur
  libelle       VARCHAR(50)  NOT NULL,
  voir_tout     TINYINT(1)   NOT NULL DEFAULT 0,    -- voir les fiches de tout le monde
  peut_creer    TINYINT(1)   NOT NULL DEFAULT 1,
  peut_modifier TINYINT(1)   NOT NULL DEFAULT 1,
  peut_importer TINYINT(1)   NOT NULL DEFAULT 1,
  peut_supprimer TINYINT(1)  NOT NULL DEFAULT 0,
  peut_exporter TINYINT(1)   NOT NULL DEFAULT 0,    -- PDF, fiche vierge
  gerer_comptes TINYINT(1)   NOT NULL DEFAULT 0,
  PRIMARY KEY (id),
  UNIQUE KEY uq_roles_code (code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO roles (code, libelle, voir_tout, peut_creer, peut_modifier, peut_importer, peut_supprimer, peut_exporter, gerer_comptes) VALUES
  ('admin',      'Administrateur', 1, 1, 1, 1, 1, 1, 1),
  ('evaluateur', 'Évaluateur DGS', 0, 1, 1, 1, 0, 0, 0),
  ('directeur',  'Directeur d''école', 0, 1, 1, 0, 0, 0, 0),   -- fiches de son école (DGS et DEF) : informations générales et sa signature
  ('dgs',        'Ingénieur DGS', 1, 0, 1, 0, 0, 0, 0),  -- toutes les fiches DGS : partie Infrastructure seulement
  ('pedagogue',  'Pédagogue (DEF)',      0, 1, 1, 0, 0, 0, 0);  -- grille DEF (diagnostic EFACAP) uniquement

-- ---------------------------------------------------------------------
--  2. UTILISATEURS  (comptes de connexion)
-- ---------------------------------------------------------------------
CREATE TABLE utilisateurs (
  id                INT UNSIGNED NOT NULL AUTO_INCREMENT,
  nom_utilisateur   VARCHAR(30)  NOT NULL,          -- en minuscules : superadmin, jean.pierre…
  nom_complet       VARCHAR(100) NOT NULL,
  mot_de_passe_hash VARCHAR(255) NOT NULL,          -- password_hash() de PHP (bcrypt), jamais en clair
  role_id           TINYINT UNSIGNED NOT NULL,
  actif             TINYINT(1)   NOT NULL DEFAULT 1,
  cree_le           DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  modifie_le        DATETIME     NULL ON UPDATE CURRENT_TIMESTAMP,
  derniere_connexion DATETIME    NULL,
  langue            CHAR(2)      NULL DEFAULT NULL, -- langue de l'interface : fr = français, kr = kreyòl ayisyen
  PRIMARY KEY (id),
  UNIQUE KEY uq_utilisateurs_nom (nom_utilisateur),
  KEY idx_utilisateurs_role (role_id),
  CONSTRAINT fk_utilisateurs_role FOREIGN KEY (role_id) REFERENCES roles (id)
    ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Compte administrateur de départ : superadmin / (mot de passe de départ remis à part)  (à changer après la 1re connexion)
INSERT INTO utilisateurs (nom_utilisateur, nom_complet, mot_de_passe_hash, role_id)
SELECT 'superadmin', 'Super administrateur', '$2y$10$z6AIMxx0Cjf1l0EnVl.wpeIENYBucBkWDF5YLutu4lMDRlhmAKbLe', id
FROM roles WHERE code = 'admin';

-- Écoles rattachées à chaque compte « directeur » (par code école)
CREATE TABLE directeur_ecoles (
  utilisateur_id INT UNSIGNED NOT NULL,
  code_ecole     VARCHAR(40)  NOT NULL,
  PRIMARY KEY (utilisateur_id, code_ecole),
  KEY idx_de_code (code_ecole),
  CONSTRAINT fk_de_utilisateur FOREIGN KEY (utilisateur_id) REFERENCES utilisateurs (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Présence « en ligne » : dernière activité de chaque compte connecté
CREATE TABLE presence (
  utilisateur_id    INT UNSIGNED NOT NULL,
  derniere_activite DATETIME     NOT NULL,
  PRIMARY KEY (utilisateur_id),
  CONSTRAINT fk_presence_utilisateur FOREIGN KEY (utilisateur_id) REFERENCES utilisateurs (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Positions GPS partagées volontairement par les agents (carte des comptes connectés)
CREATE TABLE positions (
  utilisateur_id INT UNSIGNED NOT NULL,
  latitude       DECIMAL(9,6) NOT NULL,
  longitude      DECIMAL(9,6) NOT NULL,
  precision_m    INT UNSIGNED NULL,
  maj_le         DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (utilisateur_id),
  CONSTRAINT fk_positions_utilisateur FOREIGN KEY (utilisateur_id) REFERENCES utilisateurs (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Un seul administrateur : déclencheurs (triggers) qui refusent un 2e administrateur,
-- même si on passe par phpMyAdmin.
DELIMITER $$
CREATE TRIGGER trg_un_seul_admin_ins BEFORE INSERT ON utilisateurs FOR EACH ROW
BEGIN
  IF NEW.role_id = (SELECT id FROM roles WHERE code = 'admin')
     AND (SELECT COUNT(*) FROM utilisateurs WHERE role_id = NEW.role_id) > 0 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Un seul administrateur est autorise.';
  END IF;
END$$
CREATE TRIGGER trg_un_seul_admin_upd BEFORE UPDATE ON utilisateurs FOR EACH ROW
BEGIN
  IF NEW.role_id = (SELECT id FROM roles WHERE code = 'admin') AND OLD.role_id <> NEW.role_id
     AND (SELECT COUNT(*) FROM utilisateurs WHERE role_id = NEW.role_id) > 0 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Un seul administrateur est autorise.';
  END IF;
END$$
DELIMITER ;

-- ---------------------------------------------------------------------
--  3. CONNEXIONS  (journal de chaque tentative de connexion)
-- ---------------------------------------------------------------------
CREATE TABLE connexions (
  id              INT UNSIGNED NOT NULL AUTO_INCREMENT,
  utilisateur_id  INT UNSIGNED NULL,                -- NULL si le nom saisi n'existe pas
  nom_saisi       VARCHAR(60)  NOT NULL,
  reussie         TINYINT(1)   NOT NULL,
  motif           VARCHAR(60)  NULL,                -- mot de passe incorrect, compte inactif, déconnexion…
  adresse_ip      VARCHAR(45)  NULL,
  navigateur      VARCHAR(255) NULL,
  date_connexion  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_connexions_utilisateur (utilisateur_id),
  KEY idx_connexions_date (date_connexion),
  KEY idx_connexions_nom_date (nom_saisi, date_connexion),
  CONSTRAINT fk_connexions_utilisateur FOREIGN KEY (utilisateur_id) REFERENCES utilisateurs (id)
    ON UPDATE CASCADE ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
--  4. FICHES  (évaluations — liées à l'utilisateur qui les a créées)
-- ---------------------------------------------------------------------
CREATE TABLE fiches (
  id                INT UNSIGNED NOT NULL AUTO_INCREMENT,
  numero            VARCHAR(40)  NOT NULL,          -- DGS-AAAAMMJJ-hhmmss
  grille            VARCHAR(10)  NOT NULL DEFAULT 'DGS', -- DGS (évaluation) ou DEF (diagnostic EFACAP)
  utilisateur_id    INT UNSIGNED NOT NULL,          -- propriétaire (évaluateur)
  modifie_par       INT UNSIGNED NULL,              -- dernier utilisateur qui a modifié
  statut            ENUM('Brouillon','En attente','Terminée') NOT NULL DEFAULT 'Brouillon',   -- En attente : signée par le directeur, l'agent de la grille n'a pas terminé
  -- colonnes principales (pour chercher et trier dans phpMyAdmin)
  departement       VARCHAR(40)  NULL,
  commune           VARCHAR(80)  NULL,
  section_communale VARCHAR(120) NULL,
  nom_etablissement VARCHAR(200) NULL,
  code_ecole        VARCHAR(40)  NULL,
  -- toutes les réponses du formulaire (≈ 1 000 champs) au format JSON
  donnees           LONGTEXT     NOT NULL,
  cree_le           DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  modifie_le        DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_fiches_numero (numero),
  KEY idx_fiches_utilisateur (utilisateur_id),
  KEY idx_fiches_lieu (departement, commune),
  KEY idx_fiches_code (code_ecole),
  KEY idx_fiches_grille (grille),
  CONSTRAINT chk_fiches_json CHECK (JSON_VALID(donnees)),
  CONSTRAINT fk_fiches_utilisateur FOREIGN KEY (utilisateur_id) REFERENCES utilisateurs (id)
    ON UPDATE CASCADE ON DELETE RESTRICT,           -- on ne peut pas supprimer un compte qui a des fiches
  CONSTRAINT fk_fiches_modifie_par FOREIGN KEY (modifie_par) REFERENCES utilisateurs (id)
    ON UPDATE CASCADE ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ---------------------------------------------------------------------
--  5. VUES  (lecture facile dans phpMyAdmin : la liaison en clair)
-- ---------------------------------------------------------------------
CREATE VIEW v_fiches AS
SELECT f.numero, f.statut, f.nom_etablissement, f.code_ecole, f.departement, f.commune, f.section_communale,
       u.nom_utilisateur AS utilisateur, u.nom_complet AS evaluateur, r.libelle AS role,
       m.nom_complet AS modifie_par, f.cree_le, f.modifie_le
FROM fiches f
JOIN utilisateurs u ON u.id = f.utilisateur_id
JOIN roles r        ON r.id = u.role_id
LEFT JOIN utilisateurs m ON m.id = f.modifie_par;

CREATE VIEW v_connexions AS
SELECT c.date_connexion, c.nom_saisi, u.nom_complet, r.libelle AS role,
       IF(c.reussie = 1, 'Réussie', 'Échouée') AS resultat, c.motif, c.adresse_ip
FROM connexions c
LEFT JOIN utilisateurs u ON u.id = c.utilisateur_id
LEFT JOIN roles r        ON r.id = u.role_id;

-- Signatures : une fiche ne peut être « Terminée » que si AU MOINS UNE des deux
-- signatures (directeur OU évaluateur) est complète : nom + date.
-- Sinon le déclencheur la remet automatiquement en « Brouillon ».
DELIMITER $$
-- « Terminée » exige LES DEUX signatures : directeur (sig_dir_*) ET agent de la grille (sig_ev_* : évaluateur / pédagogue)
CREATE FUNCTION fn_signature_ok(d LONGTEXT) RETURNS TINYINT DETERMINISTIC
BEGIN
  DECLARE dn, dd, en, ed VARCHAR(255);
  SET dn = TRIM(COALESCE(JSON_UNQUOTE(JSON_EXTRACT(d, '$.sig_dir_nom')), ''));
  SET dd = TRIM(COALESCE(JSON_UNQUOTE(JSON_EXTRACT(d, '$.sig_dir_date')), ''));
  SET en = TRIM(COALESCE(JSON_UNQUOTE(JSON_EXTRACT(d, '$.sig_ev_nom')), ''));
  SET ed = TRIM(COALESCE(JSON_UNQUOTE(JSON_EXTRACT(d, '$.sig_ev_date')), ''));
  RETURN (dn <> '' AND dd <> '') AND (en <> '' AND ed <> '');
END$$
-- Une fiche marquée « Terminée » sans les deux signatures est remise « En attente » (directeur seul) ou « Brouillon »
CREATE TRIGGER trg_fiche_signature_ins BEFORE INSERT ON fiches FOR EACH ROW
BEGIN
  IF NEW.statut = 'Terminée' AND NOT fn_signature_ok(NEW.donnees) THEN
    SET NEW.statut = IF(TRIM(COALESCE(JSON_UNQUOTE(JSON_EXTRACT(NEW.donnees, '$.sig_dir_nom')), '')) <> ''
                    AND TRIM(COALESCE(JSON_UNQUOTE(JSON_EXTRACT(NEW.donnees, '$.sig_dir_date')), '')) <> '', 'En attente', 'Brouillon');
  END IF;
END$$
CREATE TRIGGER trg_fiche_signature_upd BEFORE UPDATE ON fiches FOR EACH ROW
BEGIN
  IF NEW.statut = 'Terminée' AND NOT fn_signature_ok(NEW.donnees) THEN
    SET NEW.statut = IF(TRIM(COALESCE(JSON_UNQUOTE(JSON_EXTRACT(NEW.donnees, '$.sig_dir_nom')), '')) <> ''
                    AND TRIM(COALESCE(JSON_UNQUOTE(JSON_EXTRACT(NEW.donnees, '$.sig_dir_date')), '')) <> '', 'En attente', 'Brouillon');
  END IF;
END$$
DELIMITER ;

-- Agents (évaluateurs, ingénieurs DGS, pédagogues) qui ont complété une fiche partagée (v68)
CREATE TABLE IF NOT EXISTS fiche_contributeurs (
  fiche_id       INT UNSIGNED NOT NULL,
  utilisateur_id INT UNSIGNED NOT NULL,
  PRIMARY KEY (fiche_id, utilisateur_id),
  KEY idx_contrib_user (utilisateur_id),
  CONSTRAINT fk_contrib_fiche FOREIGN KEY (fiche_id) REFERENCES fiches (id) ON DELETE CASCADE,
  CONSTRAINT fk_contrib_user FOREIGN KEY (utilisateur_id) REFERENCES utilisateurs (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Notifications de l'administrateur (cloche) : connexions et enregistrements de fiches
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

-- Validations (nom de l'inspecteur, secteur, années) : refusent toute valeur invalide,
-- même saisie directement dans phpMyAdmin.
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

-- Protection : une fiche doit être dans la grille du rôle de son propriétaire
-- (pédagogue → DEF ; évaluateur DGS et ingénieur DGS → DGS)
DROP TRIGGER IF EXISTS trg_fiche_grille_ins;
DROP TRIGGER IF EXISTS trg_fiche_grille_upd;
DELIMITER $$
CREATE TRIGGER trg_fiche_grille_ins BEFORE INSERT ON fiches FOR EACH ROW
BEGIN
  DECLARE r VARCHAR(30) DEFAULT NULL;
  SELECT ro.code INTO r FROM utilisateurs u JOIN roles ro ON ro.id = u.role_id WHERE u.id = NEW.utilisateur_id LIMIT 1;
  IF r = 'pedagogue' AND NEW.grille <> 'DEF' THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Un pedagogue ne peut avoir que des fiches DEF.';
  END IF;
  IF r IN ('evaluateur', 'dgs') AND NEW.grille <> 'DGS' THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Un evaluateur ou un ingenieur DGS ne peut avoir que des fiches DGS.';
  END IF;
END$$
CREATE TRIGGER trg_fiche_grille_upd BEFORE UPDATE ON fiches FOR EACH ROW
BEGIN
  DECLARE r VARCHAR(30) DEFAULT NULL;
  IF NEW.grille <> OLD.grille OR NEW.utilisateur_id <> OLD.utilisateur_id THEN
    SELECT ro.code INTO r FROM utilisateurs u JOIN roles ro ON ro.id = u.role_id WHERE u.id = NEW.utilisateur_id LIMIT 1;
    IF r = 'pedagogue' AND NEW.grille <> 'DEF' THEN
      SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Un pedagogue ne peut avoir que des fiches DEF.';
    END IF;
    IF r IN ('evaluateur', 'dgs') AND NEW.grille <> 'DGS' THEN
      SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Un evaluateur ou un ingenieur DGS ne peut avoir que des fiches DGS.';
    END IF;
  END IF;
END$$
DELIMITER ;
