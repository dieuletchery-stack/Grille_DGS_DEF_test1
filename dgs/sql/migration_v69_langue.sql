-- =====================================================================
-- Migration v69 (NON destructive) : langue de l'interface (Français / Kreyòl) dans chaque compte
-- Facultatif : l'application crée aussi cette colonne toute seule.
-- =====================================================================
SET NAMES utf8mb4;
SET @existe := (SELECT COUNT(*) FROM information_schema.COLUMNS
                WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'utilisateurs' AND COLUMN_NAME = 'langue');
SET @sql := IF(@existe = 0,
  'ALTER TABLE utilisateurs ADD COLUMN langue CHAR(2) NULL DEFAULT NULL COMMENT ''fr = français, kr = kreyòl ayisyen''',
  'SELECT ''colonne langue déjà présente'' AS info');
PREPARE q FROM @sql; EXECUTE q; DEALLOCATE PREPARE q;
