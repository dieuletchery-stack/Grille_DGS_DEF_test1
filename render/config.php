<?php
/* =====================================================================
   Configuration pour l'hébergement en ligne (Render, Docker…) : tout est lu dans les
   VARIABLES D'ENVIRONNEMENT du service (Render > votre service > Environment).
   Aucun mot de passe n'est écrit dans ce fichier.
   ===================================================================== */
$e = function (string $k, $d = '') { $v = getenv($k); return ($v === false || $v === '') ? $d : $v; };
$oui = function (string $k, bool $d = false) use ($e) { $v = strtolower((string)$e($k, $d ? '1' : '0')); return in_array($v, ['1', 'true', 'oui', 'yes', 'on'], true); };
$ssl = strtolower((string)$e('DB_SSL', ''));
return [
    'db_type'    => $e('DB_TYPE', 'mysql'),                 // 'mysql' (MariaDB / MySQL) ou 'pgsql' (PostgreSQL / Supabase)
    'db_schema'  => $e('DB_SCHEMA', 'dgs'),                 // PostgreSQL : schéma des tables
    'db_host'    => $e('DB_HOST', '127.0.0.1'),
    'db_port'    => (int)$e('DB_PORT', $e('DB_TYPE', 'mysql') === 'pgsql' ? 5432 : 3306),
    'db_name'    => $e('DB_NAME', 'dgs_evaluation'),
    'db_user'    => $e('DB_USER', 'dgs'),
    'db_pass'    => $e('DB_PASSWORD', ''),
    'db_ssl'     => in_array($ssl, ['1', 'true', 'oui', 'yes', 'on'], true) ? true : ($ssl === '' || $ssl === '0' ? false : $ssl),   // Supabase : require
    'derriere_proxy' => $oui('DERRIERE_PROXY', true),     // Render : vraie adresse du visiteur (X-Forwarded-For)

    'fuseau'     => $e('FUSEAU', 'America/Port-au-Prince'),
    'max_echecs'      => (int)$e('MAX_ECHECS', 5),
    'fenetre_minutes' => (int)$e('FENETRE_MINUTES', 5),
    'session_heures'  => (int)$e('SESSION_HEURES', 8),
    'google_maps_cle' => $e('GOOGLE_MAPS_CLE', ''),
    'position_obligatoire' => $oui('POSITION_OBLIGATOIRE', true),
    'inactivite_minutes' => (int)$e('INACTIVITE_MINUTES', 15),
    'inactivite_admin_minutes' => (int)$e('INACTIVITE_ADMIN_MINUTES', 60),
    'max_echecs_poste' => (int)$e('MAX_ECHECS_POSTE', 20),
    'validation_auto_heures' => (int)$e('VALIDATION_AUTO_HEURES', 48),
    'sms' => [
        'fournisseur'   => $e('SMS_FOURNISSEUR', ''),
        'twilio_sid'    => $e('TWILIO_SID', ''),
        'twilio_jeton'  => $e('TWILIO_JETON', ''),
        'twilio_numero' => $e('TWILIO_NUMERO', ''),
    ],
    'email' => [
        'mode'              => $e('EMAIL_MODE', ''),
        'smtp_hote'         => $e('SMTP_HOTE', 'smtp.gmail.com'),
        'smtp_port'         => (int)$e('SMTP_PORT', 465),
        'smtp_securite'     => $e('SMTP_SECURITE', 'ssl'),
        'smtp_utilisateur'  => $e('SMTP_UTILISATEUR', ''),
        'smtp_mot_de_passe' => $e('SMTP_MOT_DE_PASSE', ''),
        'expediteur'        => $e('SMTP_EXPEDITEUR', ''),
        'nom_expediteur'    => $e('SMTP_NOM_EXPEDITEUR', 'Plateforme DGS / DEF - MENFP'),
        'brevo_cle'         => $e('BREVO_CLE', ''),           // EMAIL_MODE = brevo (Render gratuit : le SMTP est bloqué)
    ],
    'supabase' => [
        'hote' => $e('SUPABASE_HOTE', ''), 'port' => (int)$e('SUPABASE_PORT', 5432), 'base' => $e('SUPABASE_BASE', 'postgres'),
        'utilisateur' => $e('SUPABASE_UTILISATEUR', ''), 'mot_de_passe' => $e('SUPABASE_MOT_DE_PASSE', ''), 'ssl' => 'require',
    ],
    'corbeille_jours' => (int)$e('CORBEILLE_JOURS', 0),
    'adresse_publique' => $e('ADRESSE_PUBLIQUE', ''),       // ex. https://dgs-def.onrender.com/dgs/ (vide = adresse du site)
];
