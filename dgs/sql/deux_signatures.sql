-- =====================================================================
-- Règle des DEUX signatures (NON destructif)
-- À importer dans phpMyAdmin sur la base dgs_evaluation existante.
-- Une fiche n'est « Terminée » qu'avec la signature du directeur ET celle de l'agent de la grille
-- (évaluateur DGS pour la DGS, pédagogue pour la DEF). Valable pour tous les comptes, sans exception.
-- Sinon : « En attente » si seul le directeur a signé, « Brouillon » dans les autres cas.
-- (L'application applique aussi cette règle toute seule, même sans ce script.)
-- =====================================================================
SET NAMES utf8mb4;

DROP TRIGGER IF EXISTS trg_fiche_signature_ins;
DROP TRIGGER IF EXISTS trg_fiche_signature_upd;
DROP FUNCTION IF EXISTS fn_signature_ok;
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

-- Remise à niveau des fiches déjà marquées « Terminée » sans les deux signatures
UPDATE fiches SET statut = 'Terminée' WHERE statut = 'Terminée';   -- le déclencheur corrige chaque fiche
SELECT statut, COUNT(*) AS nb FROM fiches GROUP BY statut;
