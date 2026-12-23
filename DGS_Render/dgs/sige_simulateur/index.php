<?php
/* =====================================================================
   SIMULATEUR DE L'API SIGE (v106) — pour tester la connexion AVANT de recevoir la vraie API du Ministère.
   - Données FICTIVES : sige_simulateur/ecoles.json (12 écoles SIGE-001 à SIGE-012).
   - Marche seulement si l'administrateur a choisi « Simulateur de test » dans
     Gestion comptes → « Connexion SIGE (API) ». Sinon il répond 403 (désactivé).
   - Clé API obligatoire : en-tête « Authorization: Bearer <clé> » ou « X-API-Key: <clé> ».
     La clé est celle générée dans l'écran « Connexion SIGE » (fichier api/sige.local.php, jamais dans les zip).

   Requêtes (GET, réponses JSON) :
     ?action=ping                                → état du service
     ?action=ecole&code=SIGE-001                 → une école (404 si le code n'existe pas)
     ?action=ecoles&page=1&par_page=50[&departement=Ouest] → liste paginée
   Le format est décrit dans sige_simulateur/CONTRAT_API_SIGE.txt.
   ===================================================================== */
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');

require __DIR__ . '/moteur.php';
date_default_timezone_set('America/Port-au-Prince');
$cfg = [];
$local = __DIR__ . '/../api/sige.local.php';
if (is_readable($local)) { $x = @include $local; if (is_array($x)) $cfg = $x; }
$cle = '';
$h = $_SERVER['HTTP_AUTHORIZATION'] ?? ($_SERVER['REDIRECT_HTTP_AUTHORIZATION'] ?? '');
if (stripos($h, 'Bearer ') === 0) $cle = trim(substr($h, 7));
if ($h === '' && function_exists('getallheaders')) foreach ((array)getallheaders() as $k => $v) if (strcasecmp($k, 'Authorization') === 0) $h = (string)$v;
if (stripos($h, 'Bearer ') === 0) $cle = trim(substr($h, 7));
if ($cle === '') $cle = trim((string)($_SERVER['HTTP_X_API_KEY'] ?? ''));
[$code, $j] = sige_simulateur_repondre($_GET, $cle, $cfg);
if ($code === 401) usleep(300000);
http_response_code($code);
echo json_encode($j, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
