<?php
/* =====================================================================
   Diagnostic de l'installation - http://localhost/dgs/diagnostic
   Vérifie PHP, les extensions, MySQL, la base, les tables et le compte admin.
   Accessible seulement depuis le PC serveur (localhost).
   ===================================================================== */
ini_set('display_errors', '0');
header('Content-Type: text/html; charset=utf-8');
header('Cache-Control: no-store');

if (!in_array($_SERVER['REMOTE_ADDR'] ?? '', ['127.0.0.1', '::1'], true)) {
    http_response_code(403);
    exit('Diagnostic disponible seulement sur le PC serveur : ouvrez http://localhost/dgs/diagnostic sur ce PC.');
}

$tests = [];
function t(string $nom, bool $ok, string $info, string $solution = ''): void {
    global $tests; $tests[] = [$nom, $ok, $info, $ok ? '' : $solution];
}
function h($s) { return htmlspecialchars((string)$s, ENT_QUOTES, 'UTF-8'); }

/* 1. PHP */
t('Version de PHP', PHP_VERSION_ID >= 70400, 'PHP ' . PHP_VERSION, 'Installez une version récente de XAMPP (PHP 8.x).');
foreach (['pdo_mysql' => 'connexion à MySQL', 'json' => 'échanges avec la page', 'session' => 'connexion des utilisateurs'] as $ext => $role)
    t("Extension $ext", extension_loaded($ext), $ext . ' : ' . $role,
      "Ouvrez C:\\xampp\\php\\php.ini, retirez le ; devant extension=$ext, enregistrez, puis Stop / Start sur Apache.");
t('Extension mbstring (conseillée)', extension_loaded('mbstring'), 'accents dans les textes longs',
  'Facultatif : retirez le ; devant extension=mbstring dans php.ini puis redémarrez Apache.');
$sp = session_save_path() ?: sys_get_temp_dir();
t('Dossier des sessions', is_writable($sp), $sp, 'Le dossier des sessions PHP doit être accessible en écriture (C:\\xampp\\tmp).');

/* 2. Fichiers */
$cfgFile = is_readable(__DIR__ . '/api/config.php') ? __DIR__ . '/api/config.php' : __DIR__ . '/api/config.example.php';
t('Fichier api/config.php', is_readable($cfgFile), $cfgFile, 'Le dossier api doit contenir config.php (ou config.example.php).');
t('Fichier api/index.php', is_readable(__DIR__ . '/api/index.php'), __DIR__ . '/api/index.php', 'Le dossier api doit contenir index.php.');
t('Fichier index.html', is_readable(__DIR__ . '/index.html'), __DIR__ . '/index.html', 'Copiez index.html dans le dossier dgs.');

/* 3. MySQL */
$pdo = null;
if (is_readable($cfgFile) && extension_loaded('pdo_mysql')) {
    $CFG = require $cfgFile;
    try {
        $pdo = new PDO("mysql:host={$CFG['db_host']};port={$CFG['db_port']};charset=utf8mb4", $CFG['db_user'], $CFG['db_pass'],
                       [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_TIMEOUT => 3]);
        $v = $pdo->query('SELECT VERSION()')->fetchColumn();
        t('Connexion à MySQL', true, "MySQL/MariaDB $v sur {$CFG['db_host']}:{$CFG['db_port']}, utilisateur « {$CFG['db_user']} »");
    } catch (PDOException $e) {
        $m = $e->getMessage();
        $sol = 'Démarrez MySQL dans le XAMPP Control Panel.';
        if (strpos($m, '1045') !== false) $sol = 'Mauvais utilisateur ou mot de passe MySQL : corrigez db_user / db_pass dans api/config.php.';
        t('Connexion à MySQL', false, $m, $sol);
    }
    if ($pdo) {
        $existe = (bool)$pdo->query("SELECT COUNT(*) FROM information_schema.SCHEMATA WHERE SCHEMA_NAME = " . $pdo->quote($CFG['db_name']))->fetchColumn();
        t("Base « {$CFG['db_name']} »", $existe, $existe ? 'présente' : 'absente',
          'Ouvrez http://localhost/phpmyadmin → Importer → choisissez dgs/sql/dgs_evaluation.sql → Importer.');
        if ($existe) {
            $pdo->exec('USE `' . str_replace('`', '', $CFG['db_name']) . '`');
            $objets = $pdo->query('SELECT TABLE_NAME FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE()')->fetchAll(PDO::FETCH_COLUMN);
            foreach (['roles', 'utilisateurs', 'connexions', 'fiches', 'v_fiches', 'v_connexions'] as $tb)
                t("Table / vue « $tb »", in_array($tb, $objets, true), in_array($tb, $objets, true) ? 'présente' : 'absente',
                  'Réimportez dgs/sql/dgs_evaluation.sql dans phpMyAdmin (attention : cela remet la base à zéro).');
            if (in_array('utilisateurs', $objets, true) && in_array('roles', $objets, true)) {
                $na = (int)$pdo->query("SELECT COUNT(*) FROM utilisateurs u JOIN roles r ON r.id=u.role_id WHERE r.code='admin' AND u.actif=1")->fetchColumn();
                t('Administrateur actif', $na > 0, "$na compte(s) administrateur actif(s)",
                  "Aucun administrateur actif : dans phpMyAdmin, exécutez UPDATE utilisateurs SET actif=1 WHERE nom_utilisateur='superadmin';");
                $nu = (int)$pdo->query('SELECT COUNT(*) FROM utilisateurs')->fetchColumn();
                $nf = in_array('fiches', $objets, true) ? (int)$pdo->query('SELECT COUNT(*) FROM fiches')->fetchColumn() : 0;
                t('Contenu', true, "$nu compte(s), $nf fiche(s) enregistrée(s)");
                if ($nf) {   // les réponses de chaque fiche sont-elles lisibles ?
                    $vides = []; $abimes = [];
                    foreach ($pdo->query('SELECT numero, donnees FROM fiches') as $f) {
                        $d = json_decode((string)$f['donnees'], true);
                        if (!is_array($d)) $abimes[] = $f['numero'];
                        elseif (!count(array_filter($d, function ($v) { return trim((string)$v) !== ''; }))) $vides[] = $f['numero'];
                    }
                    $okf = !$vides && !$abimes;
                    t('Réponses des fiches', $okf,
                      $okf ? "les $nf fiche(s) contiennent leurs réponses"
                           : ($abimes ? count($abimes) . ' fiche(s) au JSON abîmé : ' . implode(', ', array_slice($abimes, 0, 10)) . '. ' : '')
                             . ($vides ? count($vides) . ' fiche(s) enregistrée(s) sans réponses : ' . implode(', ', array_slice($vides, 0, 10)) . '.' : ''),
                      "Fiches sans réponses : elles ont été enregistrées vides (rien à récupérer dans la base). Fiches au JSON abîmé : l'application les répare à l'ouverture ; enregistrez-les une fois pour corriger la base.");
                }
            }
            try { $pdo->exec("SET time_zone = '" . (new DateTime('now', new DateTimeZone($CFG['fuseau'] ?? 'America/Port-au-Prince')))->format('P') . "'");
                  t('Fuseau horaire', true, ($CFG['fuseau'] ?? 'America/Port-au-Prince') . ' - heure MySQL : ' . $pdo->query('SELECT NOW()')->fetchColumn()); }
            catch (Throwable $e) { t('Fuseau horaire', false, $e->getMessage(), "Vérifiez 'fuseau' dans api/config.php."); }
        }
    }
}

/* 4. Appel réel de l'API */
$url = (isset($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off' ? 'https' : 'http') . '://' . ($_SERVER['HTTP_HOST'] ?? 'localhost')
     . rtrim(dirname($_SERVER['SCRIPT_NAME'] ?? '/dgs/diagnostic.php'), '/\\') . '/api/index.php?action=me';
$ctx = stream_context_create(['http' => ['ignore_errors' => true, 'timeout' => 5]]);
$rep = @file_get_contents($url, false, $ctx);
if ($rep === false) t("Réponse de l'API", false, $url, "Impossible d'appeler l'API depuis le serveur (allow_url_fopen désactivé ?). Ouvrez l'adresse ci-dessus dans le navigateur : elle doit afficher du texte qui commence par {\"ok\".");
else {
    $j = json_decode($rep, true);
    $ok = is_array($j) && array_key_exists('ok', $j);
    t("Réponse de l'API", $ok, $ok ? 'JSON correct (' . h($j['erreur'] ?? 'ok') . ')' : 'Réponse invalide : ' . substr(strip_tags($rep), 0, 300),
      "L'API renvoie une erreur PHP : lisez le message ci-dessus, ou le fichier C:\\xampp\\apache\\logs\\error.log.");
}

$ko = count(array_filter($tests, function ($x) { return !$x[1] && strpos($x[0], 'conseillée') === false; }));
?><!DOCTYPE html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Diagnostic - DGS</title>
<style>
body{margin:0;background:#F4F2EC;color:#0B2A5B;font:15px/1.5 Arial,sans-serif}
header{background:#0B2A5B;color:#FFFFFF;padding:18px 20px;border-bottom:6px solid #C8102E}
header h1{margin:0;font-size:22px}
main{max-width:980px;margin:20px auto;padding:0 16px}
.bilan{padding:14px 16px;border-radius:10px;font-weight:700;margin-bottom:16px;background:#FFFFFF;border:2px solid #0B2A5B}
.bilan.ko{border-color:#C8102E;color:#C8102E}
table{width:100%;border-collapse:collapse;background:#FFFFFF;border:1px solid rgba(11,42,91,.25)}
th{background:#0B2A5B;color:#FFFFFF;text-align:left;padding:9px;font-size:13px}
td{padding:9px;border-top:1px solid rgba(11,42,91,.15);vertical-align:top;font-size:14px}
td.e{font-weight:700;white-space:nowrap}.ok{color:#0B2A5B}.non{color:#C8102E}
td.s{color:#C8102E;font-weight:700}
a{color:#0B2A5B}
</style></head><body>
<header><h1>Diagnostic de l'installation - Grille d'évaluation DGS</h1></header>
<main>
<div class="bilan <?= $ko ? 'ko' : '' ?>"><?= $ko ? "$ko problème(s) à corriger : voir la colonne « Que faire » en rouge." : "Tout est correct. Ouvrez l'application : <a href=\"./\">http://localhost/dgs/</a>" ?></div>
<table><thead><tr><th>Vérification</th><th>État</th><th>Détail</th><th>Que faire</th></tr></thead><tbody>
<?php foreach ($tests as [$n, $ok, $info, $sol]): ?>
<tr><td><?= h($n) ?></td><td class="e <?= $ok ? 'ok' : 'non' ?>"><?= $ok ? '✓ OK' : '✗ Problème' ?></td><td><?= h($info) ?></td><td class="s"><?= h($sol) ?></td></tr>
<?php endforeach; ?>
</tbody></table>
<p>Après une correction, actualisez cette page (F5).</p>
</main><!-- Bouton « Retour » du navigateur : message de confirmation avant de quitter la page -->
<div id="gardeR" role="dialog" aria-modal="true" aria-labelledby="gardeRT" hidden style="position:fixed;inset:0;z-index:9999;background:rgba(11,42,91,.45);align-items:center;justify-content:center;padding:16px;font-family:inherit">
 <div style="background:#FFFFFF;border-radius:14px;max-width:420px;width:100%;padding:24px;box-shadow:0 20px 50px rgba(11,42,91,.25);border-top:4px solid #C8102E">
  <h2 id="gardeRT" style="margin:0 0 8px;font-size:19px;color:#0B2A5B">Quitter le diagnostic ?</h2>
  <p style="margin:0 0 20px;font-size:14.5px;line-height:1.5;color:#0B2A5B">Vous allez revenir à la plateforme.</p>
  <div style="display:flex;gap:10px;justify-content:flex-end;flex-wrap:wrap">
   <button type="button" id="gardeRNon" style="padding:10px 18px;border-radius:8px;border:1px solid #0B2A5B;background:#FFFFFF;color:#0B2A5B;font:inherit;font-weight:600;cursor:pointer">Rester sur la page</button>
   <button type="button" id="gardeROui" style="padding:10px 18px;border-radius:8px;border:0;background:#C8102E;color:#FFFFFF;font:inherit;font-weight:600;cursor:pointer">Quitter</button>
  </div>
 </div>
</div>
<style>#gardeR:not([hidden]){display:flex}</style>
<script>
(function(){var arme=false,d=document.getElementById('gardeR');
 function armer(){if(arme)return;arme=true;try{history.pushState({dgsGarde:1},'',location.href)}catch(x){}}
 /* Chrome ignore une entrée d'historique ajoutée sans action de l'utilisateur : on arme au premier clic ou à la première touche */
 if(navigator.userActivation&&navigator.userActivation.hasBeenActive)armer();
 function f(){armer();removeEventListener('pointerdown',f,true);removeEventListener('keydown',f,true)}
 addEventListener('pointerdown',f,true);addEventListener('keydown',f,true);
 addEventListener('popstate',function(){arme=false;d.hidden=false;document.getElementById('gardeROui').focus()});
 document.getElementById('gardeRNon').onclick=function(){d.hidden=true;armer()};
 document.getElementById('gardeROui').onclick=function(){d.hidden=true;location.replace('index')};
 addEventListener('keydown',function(e){if(e.key==='Escape'&&!d.hidden){d.hidden=true;armer()}});
})();
</script>
</body></html>
