-- v73 : carte des comptes connectés
-- Table des positions GPS partagées volontairement par les agents (facultatif).
-- Elle est aussi créée automatiquement par la plateforme : importer ce fichier n'est pas obligatoire.
-- N'efface aucune donnée.
CREATE TABLE IF NOT EXISTS positions (
  utilisateur_id INT UNSIGNED NOT NULL,
  latitude       DECIMAL(9,6) NOT NULL,
  longitude      DECIMAL(9,6) NOT NULL,
  precision_m    INT UNSIGNED NULL,
  maj_le         DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (utilisateur_id),
  CONSTRAINT fk_positions_utilisateur FOREIGN KEY (utilisateur_id) REFERENCES utilisateurs (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
