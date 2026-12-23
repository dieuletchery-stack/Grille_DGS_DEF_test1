-- =====================================================================
-- Correction : fiches rangées dans la mauvaise grille (ex. fiches d'un pédagogue enregistrées en DGS)
-- NON destructif. À importer dans phpMyAdmin sur la base dgs_evaluation existante.
-- Règle de l'application : un pédagogue travaille UNIQUEMENT sur la grille DEF ;
-- un évaluateur DGS et un ingénieur DGS UNIQUEMENT sur la grille DGS.
-- =====================================================================
SET NAMES utf8mb4;

-- 1) DIAGNOSTIC : fiches dont la grille ne correspond pas au rôle de leur propriétaire
SELECT f.numero, f.grille AS grille_actuelle, f.statut, f.code_ecole, f.nom_etablissement,
       u.nom_utilisateur AS proprietaire, r.code AS role
FROM fiches f
JOIN utilisateurs u ON u.id = f.utilisateur_id
JOIN roles r ON r.id = u.role_id
WHERE (r.code = 'pedagogue' AND f.grille <> 'DEF')
   OR (r.code IN ('evaluateur', 'dgs') AND f.grille <> 'DGS');

-- 2) CORRECTION : les fiches d'un pédagogue passent dans la grille DEF
UPDATE fiches f
JOIN utilisateurs u ON u.id = f.utilisateur_id
JOIN roles r ON r.id = u.role_id
SET f.grille = 'DEF'
WHERE r.code = 'pedagogue' AND f.grille <> 'DEF';

-- 3) PROTECTION : la base refuse désormais une fiche dans la mauvaise grille,
--    même insérée directement (phpMyAdmin, script, autre outil).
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

-- 4) Vérification : doit renvoyer 0 ligne
SELECT COUNT(*) AS fiches_mal_rangees
FROM fiches f JOIN utilisateurs u ON u.id = f.utilisateur_id JOIN roles r ON r.id = u.role_id
WHERE (r.code = 'pedagogue' AND f.grille <> 'DEF') OR (r.code IN ('evaluateur', 'dgs') AND f.grille <> 'DGS');
