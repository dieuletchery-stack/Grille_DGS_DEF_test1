<?php
/* =====================================================================
   Configuration de la connexion à la base MySQL / MariaDB (XAMPP)
   Par défaut, XAMPP utilise l'utilisateur « root » sans mot de passe.
   ===================================================================== */
return [
    'db_host'    => '127.0.0.1',
    'db_port'    => 3306,
    'db_name'    => 'dgs_evaluation',
    'db_user'    => 'root',
    'db_pass'    => '',

    // Fuseau horaire (dates des fiches et du journal)
    'fuseau'     => 'America/Port-au-Prince',

    // Sécurité de la connexion
    'max_echecs'      => 5,    // tentatives échouées autorisées…
    'fenetre_minutes' => 5,    // …pendant cette durée, avant blocage temporaire
    'session_heures'  => 8,    // durée maximale d'une session
    // Carte Google des comptes connectés (facultatif) : clé « Maps JavaScript API » de Google Cloud.
    // Laisser vide pour n'avoir que la carte des départements (sans Internet). Ne jamais publier ce fichier.
    'google_maps_cle' => '',

    // Partage de la position obligatoire pour travailler (tous les comptes sauf l'administrateur).
    // true = un compte qui refuse est suspendu tant qu'il ne partage pas sa position ; false = facultatif.
    'position_obligatoire' => true,

    'inactivite_minutes' => 15, // déconnexion après 15 min sans activité ; 0 = désactivé
    'inactivite_admin_minutes' => 60, // administrateur : déconnexion après 60 min sans activité ; 0 = jamais
    'max_echecs_poste' => 20,   // un même ordinateur : au plus 20 mots de passe faux en 15 min, tous comptes confondus

    // ---- Activation des comptes directeurs (v78) ----
    // Sans code d'activation, un compte directeur est validé automatiquement après ce nombre d'heures
    // si l'administrateur ne l'a pas refusé entre-temps. 0 = jamais (validation par l'administrateur seulement).
    'validation_auto_heures' => 48,

    // Envoi du code à 6 chiffres par SMS. 'fournisseur' : '' = désactivé ; 'journal' = essai sans envoi réel
    // (le message est écrit dans outils/envois_essai.log) ; 'twilio' = vrai SMS (compte payant sur twilio.com,
    // le serveur doit avoir Internet). Voir outils/SMS_EMAIL.txt. Ne jamais publier ces identifiants.
    'sms' => [
        'fournisseur'   => '',
        'twilio_sid'    => '',   // Account SID (commence par AC…)
        'twilio_jeton'  => '',   // Auth Token
        'twilio_numero' => '',   // numéro d'envoi Twilio, ex. +15551234567
    ],

    // Envoi du code par e-mail. 'mode' : '' = désactivé ; 'journal' = essai sans envoi réel ; 'smtp' = vrai e-mail.
    // Gmail : smtp.gmail.com, port 465, 'ssl', votre adresse Gmail et un « mot de passe d'application » (pas le mot de passe Gmail).
    'email' => [
        'mode'              => '',
        'smtp_hote'         => 'smtp.gmail.com',
        'smtp_port'         => 465,
        'smtp_securite'     => 'ssl',   // 'ssl' (port 465), 'tls' (port 587) ou '' (serveur local sans chiffrement)
        'smtp_utilisateur'  => '',
        'smtp_mot_de_passe' => '',
        'expediteur'        => '',      // adresse d'envoi, en général la même que smtp_utilisateur
        'nom_expediteur'    => 'Plateforme DGS / DEF - MENFP',
        'brevo_cle'         => '',      // mode 'brevo' (API web Brevo, port 443) : clé API « xkeysib-… » ; expediteur = adresse validée dans Brevo
    ],

    // ---- Copie de sauvegarde vers Supabase (v80) : outils/sync_supabase.bat ----
    // Supabase > Project Settings > Database > Connection string > « Session pooler » (fonctionne en IPv4).
    // Ne jamais publier ce fichier : il contient le mot de passe de la base Supabase.
    'supabase' => [
        'hote'         => '',          // ex. aws-0-us-east-1.pooler.supabase.com
        'port'         => 5432,
        'base'         => 'postgres',
        'utilisateur'  => '',          // ex. postgres.abcdefghijklmnop
        'mot_de_passe' => '',          // mot de passe de la base (Database password)
        'ssl'          => 'require',
    ],

    // ---- Corbeille des fiches (v83) ----
    // Une fiche supprimée va dans la corbeille ; l'administrateur la restaure ou la supprime définitivement.
    // Nombre de jours avant l'effacement automatique de la corbeille : 0 = jamais (recommandé).
    'adresse_publique' => '',   // v92 : adresse de la plateforme mise dans le message du code d'activation (ex. https://dgs-def.onrender.com/dgs/) ; vide = adresse utilisée, sauf localhost
    'corbeille_jours' => 0,
];
