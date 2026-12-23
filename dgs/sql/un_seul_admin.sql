-- =====================================================================
--  À importer UNE FOIS dans une base dgs_evaluation qui existe déjà.
--  Ce fichier N'EFFACE RIEN : il ajoute seulement les déclencheurs
--  qui empêchent d'enregistrer un deuxième administrateur.
--  phpMyAdmin → base dgs_evaluation → onglet Importer → ce fichier → Importer.
-- =====================================================================
USE dgs_evaluation;
DROP TRIGGER IF EXISTS trg_un_seul_admin_ins;
DROP TRIGGER IF EXISTS trg_un_seul_admin_upd;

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
