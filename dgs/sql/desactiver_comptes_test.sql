-- =====================================================================
--  Avant la mise en service : désactiver les comptes de TEST
--  (evaluateur.test, directeur.test, dgs.test, pedagogue.test, peda2.test)
--  À exécuter dans phpMyAdmin (onglet SQL). N'efface aucune fiche :
--  les comptes sont seulement désactivés (réactivables dans « Gestion des comptes »).
-- =====================================================================
UPDATE utilisateurs SET actif = 0
 WHERE nom_utilisateur IN ('evaluateur.test', 'directeur.test', 'dgs.test', 'pedagogue.test', 'peda2.test');

-- comptes encore actifs (vérification)
SELECT nom_utilisateur, nom_complet, actif FROM utilisateurs ORDER BY actif DESC, nom_utilisateur;
