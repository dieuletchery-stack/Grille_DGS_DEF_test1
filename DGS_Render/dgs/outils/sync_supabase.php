<?php
/* =====================================================================
   Copie de sauvegarde MySQL (XAMPP) → Supabase (PostgreSQL), schéma « dgs »
   - À lancer en ligne de commande seulement : outils\sync_supabase.bat (ou le Planificateur de tâches).
   - Recopie TOUTES les tables à chaque fois (remplacement complet, dans une seule transaction :
     si quelque chose échoue, Supabase garde la copie précédente intacte).
   - Le schéma « dgs » doit déjà exister sur Supabase (fichiers 01 à 10 importés une première fois).
   - Réglages : bloc 'supabase' de api/config.php (jamais publié).
   Options : --verifier   compare seulement le nombre de lignes, sans rien copier.
   ===================================================================== */
if (PHP_SAPI !== 'cli') { http_response_code(403); exit("Interdit.\n"); }
date_default_timezone_set('America/Port-au-Prince');
$racine = dirname(__DIR__);
$fichCfg = is_file($racine . '/api/config.php') ? $racine . '/api/config.php' : $racine . '/api/config.example.php';
$CFG = require $fichCfg;
if (!empty($CFG['fuseau'])) date_default_timezone_set($CFG['fuseau']);
$JOURNAL = __DIR__ . '/sync_supabase.log';
function dire(string $m): void {
    global $JOURNAL;
    $l = date('Y-m-d H:i:s') . '  ' . $m;
    echo $l . PHP_EOL;
    @file_put_contents($JOURNAL, $l . PHP_EOL, FILE_APPEND | LOCK_EX);
}
function arret(string $m, int $code = 1): void { dire('ERREUR : ' . $m); exit($code); }

$S = $CFG['supabase'] ?? [];
if (empty($S['hote']) || empty($S['utilisateur']) || !isset($S['mot_de_passe']) || $S['mot_de_passe'] === '')
    arret("Bloc 'supabase' incomplet dans api/config.php (hote, utilisateur, mot_de_passe). Voir outils/SUPABASE_SAUVEGARDE.txt.");
if (!in_array('pgsql', PDO::getAvailableDrivers(), true))
    arret("Pilote PHP pdo_pgsql absent. Lancez ce script avec outils\\sync_supabase.bat (il l'active), ou activez « extension=pdo_pgsql » dans C:\\xampp\\php\\php.ini.");

// tables dans l'ordre des dépendances (clés étrangères)
$ORDRE = ['roles', 'utilisateurs', 'fiches', 'fiche_contributeurs', 'fiches_corbeille', 'directeur_ecoles', 'ecoles_activation',
          'connexions', 'notifications', 'positions', 'presence'];

try {
    $my = new PDO(sprintf('mysql:host=%s;port=%d;dbname=%s;charset=utf8mb4', $CFG['db_host'], $CFG['db_port'] ?? 3306, $CFG['db_name']),
        $CFG['db_user'], $CFG['db_pass'], [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC]);
} catch (PDOException $e) { arret('Connexion MySQL impossible (XAMPP démarré ?) : ' . $e->getMessage()); }
try {
    $pg = new PDO(sprintf('pgsql:host=%s;port=%d;dbname=%s;sslmode=%s;connect_timeout=20', $S['hote'], $S['port'] ?? 5432, $S['base'] ?? 'postgres', $S['ssl'] ?? 'require'),
        $S['utilisateur'], $S['mot_de_passe'], [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC]);
} catch (PDOException $e) { arret('Connexion Supabase impossible (Internet ? mot de passe ? hôte du « Session pooler » ?) : ' . $e->getMessage()); }

$existe = (int)$pg->query("SELECT count(*) FROM information_schema.schemata WHERE schema_name = 'dgs'")->fetchColumn();
if (!$existe) arret("Le schéma « dgs » n'existe pas sur Supabase : importez d'abord les fichiers 01 à 10 (Supabase_DGS_10_parties.zip).");

$tablesMy = $my->query('SHOW TABLES')->fetchAll(PDO::FETCH_COLUMN);
function colonnes_pg(PDO $pg, string $t): array {
    $st = $pg->prepare("SELECT column_name, data_type FROM information_schema.columns WHERE table_schema = 'dgs' AND table_name = ? ORDER BY ordinal_position");
    $st->execute([$t]);
    $r = []; foreach ($st->fetchAll() as $c) $r[$c['column_name']] = $c['data_type'];
    return $r;
}

if (in_array('--verifier', $argv, true)) {
    $ecart = 0;
    foreach ($ORDRE as $t) {
        $a = in_array($t, $tablesMy, true) ? (int)$my->query("SELECT COUNT(*) FROM `$t`")->fetchColumn() : -1;
        $b = colonnes_pg($pg, $t) ? (int)$pg->query("SELECT count(*) FROM dgs.\"$t\"")->fetchColumn() : -1;
        dire(sprintf('  %-20s MySQL %6d   Supabase %6d %s', $t, $a, $b, $a === $b ? '' : '  <-- différent'));
        if ($a !== $b) $ecart++;
    }
    dire($ecart ? "Vérification : $ecart table(s) différente(s). Lancez la copie (sans --verifier)." : 'Vérification : Supabase est à jour.');
    exit($ecart ? 2 : 0);
}

/* v90 : si la plateforme EN LIGNE (Render) travaille déjà sur cette base Supabase, la recopie depuis XAMPP
   effacerait tout ce qui a été saisi en ligne : on refuse, sauf demande explicite (--forcer). */
$enLigne = (bool)$pg->query("SELECT to_regclass('dgs.plateforme_en_ligne') IS NOT NULL")->fetchColumn();
if ($enLigne && !in_array('--forcer', $argv, true))
    arret("La plateforme en ligne utilise déjà cette base Supabase : la copie depuis XAMPP EFFACERAIT les fiches et comptes saisis en ligne.\n"
        . "Rien n'a été copié. Pour écraser quand même (par exemple juste avant la mise en service) : sync_supabase.bat --forcer", 3);
$debut = microtime(true);
dire('Copie MySQL → Supabase : début.');
$total = 0; $avert = [];
try {
    $pg->beginTransaction();
    $pg->exec('SET LOCAL statement_timeout = 0');
    // copie fidèle : on coupe les déclencheurs de la table fiches pendant la recopie (statuts déjà contrôlés par MySQL)
    $pg->exec('ALTER TABLE dgs.fiches DISABLE TRIGGER USER');
    $pg->exec('ALTER TABLE dgs.utilisateurs DISABLE TRIGGER USER');
    $pg->exec('TRUNCATE ' . implode(', ', array_map(function ($t) { return 'dgs."' . $t . '"'; }, $ORDRE)));
    foreach ($ORDRE as $t) {
        if (!in_array($t, $tablesMy, true)) { $avert[] = "table $t absente de MySQL"; continue; }
        $cp = colonnes_pg($pg, $t);
        if (!$cp) { $avert[] = "table $t absente de Supabase"; continue; }
        $cm = array_column($my->query("SHOW COLUMNS FROM `$t`")->fetchAll(), 'Field');
        $cols = array_values(array_intersect($cm, array_keys($cp)));
        foreach (array_diff($cm, $cols) as $x) $avert[] = "colonne $t.$x absente de Supabase (non copiée)";
        $sel = $my->query('SELECT ' . implode(', ', array_map(function ($c) { return "`$c`"; }, $cols)) . " FROM `$t`");
        $lot = []; $n = 0; $max = max(1, intdiv(30000, count($cols)));
        $envoyer = function () use (&$lot, $pg, $t, $cols, $cp) {
            if (!$lot) return;
            $ligne = '(' . implode(', ', array_map(function ($c) use ($cp) { return $cp[$c] === 'jsonb' ? '?::jsonb' : '?'; }, $cols)) . ')';
            $sql = 'INSERT INTO dgs."' . $t . '" (' . implode(', ', array_map(function ($c) { return '"' . $c . '"'; }, $cols)) . ')'
                 . (in_array('id', $cols, true) ? ' OVERRIDING SYSTEM VALUE' : '') . ' VALUES ' . implode(', ', array_fill(0, count($lot), $ligne));
            $v = []; foreach ($lot as $r) foreach ($cols as $c) $v[] = $r[$c];
            $pg->prepare($sql)->execute($v);
            $lot = [];
        };
        while ($r = $sel->fetch()) {
            foreach ($r as $k => $x) if (is_string($x) && strncmp($x, '0000-00-00', 10) === 0) $r[$k] = null;   // dates vides de MySQL
            $lot[] = $r; $n++;
            if (count($lot) >= $max) $envoyer();
        }
        $envoyer();
        // compteur d'identifiants : même suite que MySQL
        if (isset($cp['id'])) {
            $ai = (int)$my->query("SELECT AUTO_INCREMENT FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = '$t'")->fetchColumn();
            $seq = $pg->query("SELECT pg_get_serial_sequence('dgs.\"$t\"', 'id')")->fetchColumn();
            if ($seq) $pg->query("SELECT setval('$seq', GREATEST($ai, (SELECT COALESCE(MAX(id), 0) + 1 FROM dgs.\"$t\")), false)");
        }
        dire(sprintf('  %-20s %6d ligne(s)', $t, $n));
        $total += $n;
    }
    $pg->exec('ALTER TABLE dgs.fiches ENABLE TRIGGER USER');
    $pg->exec('ALTER TABLE dgs.utilisateurs ENABLE TRIGGER USER');
    $pg->commit();
} catch (Throwable $e) {
    if ($pg->inTransaction()) $pg->rollBack();
    arret('Copie annulée, Supabase garde la copie précédente. Cause : ' . $e->getMessage());
}
foreach ($avert as $a) dire('  Attention : ' . $a);
dire(sprintf('Copie terminée : %d ligne(s) en %.1f s.', $total, microtime(true) - $debut));
exit(0);
