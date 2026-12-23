<?php
/* même fuseau horaire que la plateforme (api/config.php « fuseau »), pour comparer les dates du jour */
(function () { $f = __DIR__ . '/../api/config.php'; $c = is_readable($f) ? @include $f : null; date_default_timezone_set(is_array($c) && !empty($c['fuseau']) ? $c['fuseau'] : 'America/Port-au-Prince'); })();
/* =====================================================================
   Plateforme DGS / DEF - TESTS DES RÔLES ET DES SCÉNARIOS (v85)
   À lancer dans une invite de commandes (pas dans le navigateur) :
       C:\xampp\php\php.exe outils\tests_plateforme.php tester
   ou plus simplement : double-clic sur outils\TESTS_PLATEFORME.bat

   Commandes :
     tester    : joue automatiquement tous les rôles (administrateur, directeur, évaluateur,
                 ingénieur DGS, pédagogue) sur des écoles temporaires TST-901 à TST-904,
                 dans les deux cas (directeur qui a rempli / aucun directeur), pour la DGS et la DEF.
                 Affiche [OK] ou [FAILLE] pour chaque contrôle, écrit un rapport dans outils\,
                 puis efface tout ce qu'il a créé (sauf avec --garder).
     demo      : 12 écoles de démonstration TST-301 à TST-312 (congréganiste, lycée laïc, nationale, communale,
                 presbytérale, protestante, communautaire...) avec signatures dessinées, à des étapes différentes.
     preparer  : crée des comptes « essai.* » et des écoles TST-201 à TST-208 dans des situations
                 de départ différentes, pour faire les tests À LA MAIN dans le navigateur.
     nettoyer  : retire tous les comptes « essai.* » et toutes les fiches des écoles TST-2xx et TST-9xx.

   Options : --url=http://localhost/dgs/   --admin=superadmin   --admin-mdp=...   --mdp-essai=...   --garder
   Les mots de passe ne sont jamais écrits dans un fichier : ils sont demandés au lancement.
   ===================================================================== */
if (PHP_SAPI !== 'cli') { http_response_code(403); exit("Outil en ligne de commande uniquement.\n"); }
error_reporting(E_ALL); ini_set('display_errors', '1');
if (function_exists('sapi_windows_cp_set')) @sapi_windows_cp_set(65001);   // accents corrects dans la fenêtre Windows

$racine = dirname(__DIR__);
$fichCfg = is_file($racine . '/api/config.php') ? $racine . '/api/config.php' : $racine . '/api/config.example.php';
$CFG = require $fichCfg;

$opt = ['url' => 'http://localhost/dgs/', 'admin' => 'superadmin', 'admin-mdp' => null, 'mdp-essai' => null, 'garder' => false];
$cmd = 'aide';
foreach (array_slice($argv, 1) as $a) {
    if (preg_match('/^--([a-z-]+)(?:=(.*))?$/', $a, $m)) $opt[$m[1]] = $m[2] ?? true; else $cmd = strtolower($a);
}
$BASE = rtrim((string)$opt['url'], '/') . '/';

function arret(string $m): void { fwrite(STDERR, "\nERREUR : $m\n"); exit(1); }
function demander(string $q): string { echo $q; $l = fgets(STDIN); return $l === false ? '' : trim($l); }
function titre(string $t): void { echo "\n=== $t " . str_repeat('=', max(3, 70 - mb_strlen($t))) . "\n"; rapport("\n=== $t ==="); }
function rapport(string $l): void { $GLOBALS['RAPPORT'][] = $l; }
function mdp_aleatoire(): string { return 'Essai#' . bin2hex(random_bytes(5)) . '7'; }

try {
    if (($CFG['db_type'] ?? 'mysql') === 'pgsql') {      // v90 : base PostgreSQL (Supabase)
        $ssl = $CFG['db_ssl'] ?? false;
        $pdo = new PDO(sprintf('pgsql:host=%s;port=%d;dbname=%s%s', $CFG['db_host'], $CFG['db_port'] ?? 5432, $CFG['db_name'], $ssl ? ';sslmode=' . ($ssl === true ? 'require' : $ssl) : ''),
            $CFG['db_user'], $CFG['db_pass'], [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC]);
        $pdo->exec('SET search_path TO ' . preg_replace('/[^A-Za-z0-9_]/', '', $CFG['db_schema'] ?? 'dgs') . ', public, extensions');
    } else
    $pdo = new PDO(sprintf('mysql:host=%s;port=%d;dbname=%s;charset=utf8mb4', $CFG['db_host'], $CFG['db_port'] ?? 3306, $CFG['db_name']),
        $CFG['db_user'], $CFG['db_pass'], [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC]);
} catch (PDOException $e) { arret('Connexion à la base impossible : ' . $e->getMessage()); }
if (!function_exists('curl_init')) arret("L'extension curl de PHP est désactivée : dans C:\\xampp\\php\\php.ini, retirez le ; devant extension=curl.");

/* ---------- Client HTTP : un « navigateur » par compte (cookie de session séparé) ---------- */
final class Client {
    public string $nom; private string $jar;
    public function __construct(string $nom) { $this->nom = $nom; $this->jar = tempnam(sys_get_temp_dir(), 'dgs'); }
    public function __destruct() { @unlink($this->jar); }
    public function req(string $m, string $action, ?array $data = null, array $q = [], bool $entete = true): array {
        global $BASE;
        $url = $BASE . 'api/?action=' . $action . ($q ? '&' . http_build_query($q) : '');
        $ch = curl_init($url);
        $h = ['Content-Type: application/json']; if ($entete) $h[] = 'X-DGS: 1';
        curl_setopt_array($ch, [CURLOPT_RETURNTRANSFER => true, CURLOPT_COOKIEJAR => $this->jar, CURLOPT_COOKIEFILE => $this->jar,
            CURLOPT_HTTPHEADER => $h, CURLOPT_TIMEOUT => 60]);
        if ($m === 'POST') { curl_setopt($ch, CURLOPT_POST, true); curl_setopt($ch, CURLOPT_POSTFIELDS, json_encode($data ?? new stdClass(), JSON_UNESCAPED_UNICODE)); }
        $txt = curl_exec($ch);
        if ($txt === false) arret('Serveur injoignable (' . curl_error($ch) . ") : $url\nVérifiez qu'Apache est démarré et l'adresse --url.");
        $code = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
        curl_close($ch);
        $j = json_decode((string)$txt, true);
        return [$code, is_array($j) ? $j : ['erreur' => 'réponse non JSON : ' . mb_substr(strip_tags((string)$txt), 0, 200)]];
    }
    public function get(string $a, array $q = []): array { return $this->req('GET', $a, null, $q); }
    public function post(string $a, array $d = []): array { return $this->req('POST', $a, $d); }
}

/* ---------- Contrôles et rapport ---------- */
$RAPPORT = []; $NB = ['OK' => 0, 'FAILLE' => 0, 'A NOTER' => 0];
function verifier(string $qui, string $quoi, bool $ok, string $detail = '', bool $avertir = false): bool {
    global $NB;
    $etat = $ok ? 'OK' : ($avertir ? 'A NOTER' : 'FAILLE');
    $NB[$etat]++;
    $l = sprintf('[%s] %-14s %s', $etat === 'A NOTER' ? 'À NOTER' : $etat, $qui, $quoi) . (!$ok && $detail !== '' ? "\n           → $detail" : '');
    echo $l, "\n"; rapport($l);
    return $ok;
}
function err(array $r): string { return 'HTTP ' . $r[0] . ' : ' . ($r[1]['erreur'] ?? json_encode($r[1], JSON_UNESCAPED_UNICODE)); }

/* ---------- Comptes de test : créés directement dans la base (sans mot de passe de départ à changer) ---------- */
function compte(string $u, string $nom, string $role, string $mdp, ?string $ecole = null): int {
    global $pdo;
    $rid = $pdo->prepare('SELECT id FROM roles WHERE code = ?'); $rid->execute([$role]); $rid = $rid->fetchColumn();
    if (!$rid) arret("Rôle $role introuvable dans la table roles.");
    $h = password_hash($mdp, PASSWORD_DEFAULT);
    $st = $pdo->prepare('SELECT id FROM utilisateurs WHERE nom_utilisateur = ?'); $st->execute([$u]);
    if ($id = (int)$st->fetchColumn()) {
        $pdo->prepare('UPDATE utilisateurs SET nom_complet=?, mot_de_passe_hash=?, role_id=?, actif=1, en_attente=0, doit_changer_mdp=0 WHERE id=?')->execute([$nom, $h, $rid, $id]);
    } else {
        $pdo->prepare('INSERT INTO utilisateurs (nom_utilisateur, nom_complet, mot_de_passe_hash, role_id, actif, en_attente, doit_changer_mdp) VALUES (?,?,?,?,1,0,0)')
            ->execute([$u, $nom, $h, $rid]);
        $id = (int)$pdo->lastInsertId();
    }
    $pdo->prepare('DELETE FROM directeur_ecoles WHERE utilisateur_id = ?')->execute([$id]);
    if ($ecole !== null) $pdo->prepare('INSERT INTO directeur_ecoles (utilisateur_id, code_ecole) VALUES (?,?)')->execute([$id, $ecole]);
    $pdo->prepare("DELETE FROM connexions WHERE nom_saisi = ? AND reussie = 0")->execute([$u]);   // pas de blocage hérité d'anciens essais
    return $id;
}
function connecter(string $u, string $p, bool $gps = true): Client {
    $c = new Client($u);
    $r = $c->post('login', ['u' => $u, 'p' => $p]);
    if ($r[0] !== 200) arret("Connexion impossible pour « $u » : " . err($r));
    if (!empty($r[1]['user']['position_obligatoire']) && $gps) $c->post('position', ['lat' => 18.5392, 'lon' => -72.3364, 'acc' => 15]);
    return $c;
}

/* ---------- Données de fiche (valeurs réalistes) ---------- */
$AUJ = date('Y-m-d');
$ECOLES = [
    'TST-201' => ['École Nationale Essai de Delmas', 'Ouest', 'Delmas'],        'TST-202' => ['École Communale Essai de Carrefour', 'Ouest', 'Carrefour'],
    'TST-203' => ['Lycée Essai du Cap-Haïtien', 'Nord', 'Cap-Haïtien'],         'TST-204' => ['École Mixte Essai des Cayes', 'Sud', 'Les Cayes'],
    'TST-205' => ['École Essai de Hinche', 'Centre', 'Hinche'],                 'TST-206' => ['École Nationale Essai de Jacmel', 'Sud-Est', 'Jacmel'],
    'TST-207' => ['École Presbytérale Essai de Jérémie', "Grand'Anse", 'Jérémie'], 'TST-208' => ['École Essai de Gonaïves', 'Artibonite', 'Gonaïves'],
    'TST-901' => ['Auto-test École 901', 'Ouest', 'Delmas'], 'TST-902' => ['Auto-test École 902', 'Nord', 'Cap-Haïtien'],
    'TST-903' => ['Auto-test École 903', 'Sud', 'Les Cayes'], 'TST-904' => ['Auto-test École 904', 'Centre', 'Hinche'],
];
function ident(string $code): array {
    global $ECOLES; [$nom, $dep, $com] = $ECOLES[$code];
    return ['code_ecole' => $code, 'nom_etab' => $nom, 'departement' => $dep, 'commune' => $com, 'adresse' => 'Rue de l\'Essai ' . substr($code, -3),
        'milieu' => 'Urbain', 'secteur' => 'Public', 'type_etab' => 'École nationale', 'vacation' => 'Simple vacation', 'subvention' => 'Oui',
        'annee_fondation' => '1975', 'annee_construction' => '1980', 'niv_scol' => 'Fondamental (1er et 2e cycles)', 'nb_niveaux' => '6', 'nb_salles' => '8'];
}
function effectifs(string $code): array {
    return ['eff_el_g' => '120', 'eff_el_f' => '135', 'eff_pr_h' => '4', 'eff_pr_f' => '6', 'eff_pers' => '3',
        'dir_nom' => 'Directeur ' . $code, 'dir_tel' => '3700' . substr($code, -3) . '0'];
}
function sig_dir(string $code): array { global $AUJ; return ['sig_dir_nom' => 'Directeur ' . $code, 'sig_dir_date' => $AUJ]; }
/* v97 : une signature d'agent n'est valable que DESSINÉE : petite image PNG de test */
const IMG_TEST = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
function sig_ev(string $nom): array { global $AUJ; return ['sig_ev_nom' => $nom, 'sig_ev_date' => $AUJ, 'sig_ev_img' => IMG_TEST]; }
function eval_dgs(): array { return ['niv_interv' => 'Fondamental (1er et 2e cycles)', 'insp_nom' => 'Jean Baptiste', 'insp_tel' => '37112233', 'rem_site' => 'Site visité par l\'évaluateur.']; }
function infra(): array { return ['accessibilite' => 'Facile', 'loc_bibliotheque' => 'Oui', 'loc_bibliotheque_qte' => '1', 'cour_cloture' => 'Oui', 'rem_cour' => 'Clôture en bon état (ingénieur).']; }
function section_a(): array { return ['d_a_1' => '15', 'd_a_1_src' => 'Déclaré', 'd_a_2' => '3']; }
/* v93 : le pédagogue remplit 0.2 (équipe), 0.3, B, C ; le code 0.1 et la date de visite sont donnés par la plateforme */
function peda_def(): array { return ['d_0_2_equipe' => 'Équipe DEF Essai', 'd_0_3_nom' => 'Pierre', 'd_0_3_prenom' => 'Jean', 'd_0_3_fonction' => 'Directeur(trice)',
    'd_b_1' => '1er cycle', 'd_b_2_2_g' => '120', 'd_b_2_2_f' => '130', 'd_b_3_2_h' => '3', 'd_b_3_2_f' => '5', 'd_b_3_disc_francais' => '2',
    'd_b_5_el_g' => '110', 'd_b_5_taux_el_g' => '91.7 %', 'd_b_5_tr_el_g' => '90 % et plus',
    'd_c_1_nom' => 'Pierre', 'd_c_1_prenom' => 'Jean', 'd_c_1_statut' => 'Titulaire', 'd_c_2_secretaire_q' => '1', 'd_c_2_secretaire_1' => 'Marie Joseph', 'd_c_7_personnel' => 'Oui']; }
/* v93 : l'ingénieur DEF remplit les sections D à J */
function ing_def(): array { return ['d_d_2_1' => '1200', 'd_d_4_1' => '8', 'd_d_4_2' => '6', 'd_e_1_1' => '4', 'd_e_1_2' => '3', 'd_g_1' => 'Oui', 'd_h_1' => 'Oui',
    'd_i_1' => '2', 'd_p1_action' => 'Réhabiliter 4 salles', 'd_p5' => 'Renforcement', 'd_j_1' => 'Oui']; }

function enregistrer(Client $c, string $numero, string $grille, array $d): array {
    return $c->post('fiche_save', ['numero' => $numero, 'grille' => $grille, 'donnees' => $d]);
}
function fiche_bd(string $numero): ?array {
    global $pdo;
    $st = $pdo->prepare('SELECT numero, grille, statut, code_ecole, donnees FROM fiches WHERE numero = ?'); $st->execute([$numero]);
    $r = $st->fetch(); if (!$r) return null;
    $r['d'] = json_decode((string)$r['donnees'], true) ?: []; return $r;
}
function fiche_code(string $code, string $grille): ?array {
    global $pdo;
    $st = $pdo->prepare("SELECT numero FROM fiches WHERE grille = ? AND code_ecole = ? ORDER BY id LIMIT 1"); $st->execute([$grille, $code]);
    $n = $st->fetchColumn(); return $n ? fiche_bd((string)$n) : null;
}
function v(?array $f, string $k): string { return (string)(($f['d'] ?? [])[$k] ?? ''); }

/* ---------- Nettoyage ---------- */
function nettoyer(string $motif_codes, string $motif_comptes): array {
    global $pdo;
    $ids = $pdo->prepare("SELECT id FROM utilisateurs WHERE nom_utilisateur LIKE ? OR id IN
                          (SELECT utilisateur_id FROM directeur_ecoles WHERE code_ecole LIKE ?)");
    $ids->execute([$motif_comptes, $motif_codes]); $ids = array_map('intval', $ids->fetchAll(PDO::FETCH_COLUMN));
    $nf = $pdo->prepare('DELETE FROM fiches WHERE code_ecole LIKE ?'); $nf->execute([$motif_codes]); $nf = $nf->rowCount();
    try { $pdo->prepare('DELETE FROM fiches_corbeille WHERE code_ecole LIKE ?')->execute([$motif_codes]); } catch (PDOException $e) {}
    try { $pdo->prepare('DELETE FROM ecoles_activation WHERE code_ecole LIKE ?')->execute([$motif_codes]); } catch (PDOException $e) {}
    $nc = 0;
    foreach ($ids as $id) {
        $st = $pdo->prepare('SELECT COUNT(*) FROM fiches WHERE utilisateur_id = ?'); $st->execute([$id]);
        if ((int)$st->fetchColumn()) continue;                     // ce compte a d'autres fiches : on le garde (désactivé)
        $pdo->prepare('DELETE FROM connexions WHERE utilisateur_id = ?')->execute([$id]);
        $pdo->prepare('DELETE FROM notifications WHERE utilisateur_id = ?')->execute([$id]);
        $pdo->prepare('DELETE FROM utilisateurs WHERE id = ?')->execute([$id]); $nc++;
    }
    $pdo->prepare("DELETE FROM connexions WHERE nom_saisi LIKE ? OR nom_saisi LIKE ?")->execute([$motif_comptes, 'inscription:' . strtolower($motif_codes)]);
    $pdo->prepare("DELETE FROM notifications WHERE fiche IS NOT NULL AND fiche NOT IN (SELECT numero FROM fiches) AND (fiche LIKE '%TST-2%' OR fiche LIKE '%TST-9%' OR fiche LIKE '%AUTO%' OR fiche LIKE '%ESSAI%')")->execute();
    return [$nf, $nc];
}

/* ---------- Mot de passe administrateur (demandé, jamais enregistré) ---------- */
function admin(): Client {
    global $opt;
    static $c = null; if ($c) return $c;
    $p = $opt['admin-mdp'] ?: demander("Mot de passe du compte administrateur « {$opt['admin']} » : ");
    if ($p === '') arret('Mot de passe administrateur obligatoire.');
    return $c = connecter((string)$opt['admin'], $p, false);
}

/* =====================================================================
   COMMANDE « tester » : contrôles automatiques
   ===================================================================== */
function tester(): void {
    global $opt, $NB, $RAPPORT, $pdo;
    echo "Tests automatiques de la plateforme DGS / DEF\n";
    nettoyer('TST-9%', 'essai.auto.%');
    $A = admin();
    $P = mdp_aleatoire();                                          // mot de passe jetable, connu de ce script seulement
    compte('essai.auto.eval1', 'Évaluateur Auto Un', 'evaluateur', $P);
    compte('essai.auto.eval2', 'Évaluateur Auto Deux', 'evaluateur', $P);
    compte('essai.auto.ing', 'Ingénieur Auto', 'dgs', $P);
    compte('essai.auto.peda', 'Pédagogue Auto', 'pedagogue', $P);
    compte('essai.auto.ingdef', 'Ingénieur DEF Auto', 'ingdef', $P);
    compte('essai.auto.dir901', 'Directeur Auto 901', 'directeur', $P, 'TST-901');
    compte('essai.auto.dir903', 'Directeur Auto 903', 'directeur', $P, 'TST-903');
    $E1 = connecter('essai.auto.eval1', $P); $E2 = connecter('essai.auto.eval2', $P); $I = connecter('essai.auto.ing', $P);
    $PE = connecter('essai.auto.peda', $P); $ID = connecter('essai.auto.ingdef', $P); $D1 = connecter('essai.auto.dir901', $P); $D3 = connecter('essai.auto.dir903', $P);

    /* ---------------- Sécurité générale ---------------- */
    titre('Sécurité générale');
    $anon = new Client('anonyme');
    $r = $anon->get('fiches');                                     verifier('Visiteur', 'liste des fiches refusée sans connexion', $r[0] === 401, err($r));
    $r = $anon->req('POST', 'login', ['u' => 'essai.auto.eval1', 'p' => $P], [], false);
                                                                   verifier('Visiteur', 'requête POST sans en-tête de la page refusée (anti-CSRF)', $r[0] === 403, err($r));
    $r = $anon->post('login', ['u' => 'essai.auto.eval1', 'p' => 'Mauvais123']);
                                                                   verifier('Visiteur', 'mauvais mot de passe refusé', $r[0] === 401, err($r));
    $sansGps = connecter('essai.auto.eval2', $P, false);
    $r = enregistrer($sansGps, 'DGS-AUTO-GPS', 'DGS', ident('TST-904'));
                                                                   verifier('Évaluateur', 'enregistrement refusé tant que la position n\'est pas partagée', in_array($r[0], [428], true), err($r));
    $E2 = connecter('essai.auto.eval2', $P);                       // nouvelle session avec position
    $c = new Client('code'); $r = $c->post('login', ['u' => 'TST-901', 'p' => $P]);
                                                                   verifier('Directeur', 'connexion avec le CODE de l\'école', $r[0] === 200 && ($r[1]['user']['u'] ?? '') === 'essai.auto.dir901', err($r));
    foreach (['users' => 'liste des comptes', 'historique' => 'historique des connexions', 'corbeille' => 'corbeille', 'activation_liste' => 'codes d\'activation'] as $a => $l) {
        foreach (['Directeur' => $D1, 'Évaluateur' => $E1, 'Ingénieur DGS' => $I, 'Pédagogue' => $PE] as $q => $cl) {
            $r = $cl->get($a);                                     verifier($q, "$l : accès refusé", $r[0] === 403, err($r));
        }
    }

    /* ---------------- CAS 1 : le directeur a rempli (TST-901) ---------------- */
    titre('Cas 1 - DGS : le directeur a rempli et signé avant les agents (école TST-901)');
    $r = enregistrer($D1, 'DGS-AUTO-901', 'DGS', ident('TST-901') + ['eff_el_g' => '120']  + sig_dir('TST-901'));
                                                                   verifier('Directeur', 'signature refusée tant que les effectifs manquent', $r[0] === 422, err($r));
    $r = enregistrer($D1, 'DGS-AUTO-901', 'DGS', ident('TST-901') + effectifs('TST-901') + sig_dir('TST-901') + ['niv_interv' => 'PIRATE']);
    verifier('Directeur', 'crée et signe la fiche DGS de son école', $r[0] === 200, err($r));
    $f = fiche_bd('DGS-AUTO-901');
    verifier('Directeur', 'statut « En attente » après sa signature', ($f['statut'] ?? '') === 'En attente', 'statut : ' . ($f['statut'] ?? 'aucune fiche'));
    verifier('Directeur', 'champ réservé à l\'évaluateur (niveau d\'intervention) ignoré', v($f, 'niv_interv') === '', 'valeur enregistrée : ' . v($f, 'niv_interv'));
    $r = enregistrer($D1, 'DGS-AUTO-901', 'DGS', ['insp_nom' => 'Pirate Inspecteur', 'insp_tel' => '30000000']);
    $f = fiche_bd('DGS-AUTO-901');
    verifier('Directeur', 'ne peut pas remplir le nom ni le téléphone de l\'inspecteur', v($f, 'insp_nom') === '' && v($f, 'insp_tel') === '', 'insp_nom=' . v($f, 'insp_nom'));
    $def = fiche_code('TST-901', 'DEF');
    verifier('Directeur', 'fiche DEF de l\'école créée automatiquement', $def !== null);
    verifier('Directeur', 'identification et signature recopiées dans la DEF', $def && v($def, 'nom_etab') === ident('TST-901')['nom_etab'] && v($def, 'sig_dir_nom') !== '');
    $r = $D1->get('fiches', ['grille' => 'DGS']); $L = $r[1]['fiches'] ?? [];
    verifier('Directeur', 'voit UNE fiche DGS (la sienne) et le lien vers sa fiche DEF', count($L) === 1 && ($L[0]['data']['code_ecole'] ?? '') === 'TST-901' && !empty($L[0]['def']['numero']), err($r));
    if ($def) {
        $r = enregistrer($D1, $def['numero'], 'DEF', section_a() + ['nom_etab' => 'PIRATE', 'd_b_1' => 'PIRATE']);
        $def = fiche_bd($def['numero']);
        verifier('Directeur', 'remplit la section A de la DEF', $r[0] === 200 && v($def, 'd_a_1') === '15', err($r));
        verifier('Directeur', 'dans la DEF, ne peut rien modifier hors section A', v($def, 'nom_etab') !== 'PIRATE' && v($def, 'd_b_1') !== 'PIRATE', 'nom_etab=' . v($def, 'nom_etab') . ' d_b_1=' . v($def, 'd_b_1'));
    }
    $r = enregistrer($D1, 'DGS-AUTO-901B', 'DGS', ident('TST-901'));
    verifier('Directeur', 'ne peut pas créer une 2e fiche DGS pour son école', $r[0] >= 400, err($r));
    $r = enregistrer($D1, 'DGS-AUTO-902X', 'DGS', ident('TST-902'));
    verifier('Directeur', 'ne peut pas créer de fiche pour une autre école', $r[0] === 403, err($r));
    $r = $D1->post('fiche_delete', ['numero' => 'DGS-AUTO-901']);
    verifier('Directeur', 'ne peut pas supprimer sa fiche', $r[0] === 403, err($r));
    $r = $D1->get('fiches', ['grille' => 'DEF']);
    verifier('Directeur', 'liste DEF : seulement sa fiche', count($r[1]['fiches'] ?? []) <= 1, count($r[1]['fiches'] ?? []) . ' fiche(s)');

    $r = $E1->get('brouillons_code', ['code' => ' tst-901 ']);
    verifier('Évaluateur', 'retrouve la fiche du directeur par le code (minuscules et espaces autour acceptés)', count($r[1]['fiches'] ?? []) === 1, err($r));
    $r = enregistrer($E1, 'DGS-AUTO-901E', 'DGS', ident('TST-901'));
    verifier('Évaluateur', 'ne peut pas créer une 2e fiche DGS pour la même école', $r[0] === 409, err($r));
    $r = enregistrer($E1, 'DGS-AUTO-901', 'DGS', eval_dgs() + ['sig_dir_nom' => 'FAUSSE SIGNATURE', 'sig_dir_date' => '2000-01-01']);
    $f = fiche_bd('DGS-AUTO-901');
    verifier('Évaluateur', 'complète la fiche du directeur', $r[0] === 200 && v($f, 'niv_interv') === 'Fondamental (1er et 2e cycles)', err($r));
    verifier('Évaluateur', 'ne peut pas modifier la signature du directeur', v($f, 'sig_dir_nom') === 'Directeur TST-901' && v($f, 'sig_dir_date') !== '2000-01-01', 'sig_dir_nom=' . v($f, 'sig_dir_nom'));
    verifier('Évaluateur', 'les données du directeur restent intactes (effectifs)', v($f, 'eff_el_g') === '120' && v($f, 'nom_etab') === ident('TST-901')['nom_etab']);
    $r = $I->get('brouillons_code', ['code' => 'TST-901']);
    verifier('Ingénieur DGS', 'retrouve la fiche par le code', count($r[1]['fiches'] ?? []) === 1, err($r));
    $r = enregistrer($I, 'DGS-AUTO-901', 'DGS', infra() + ['niv_interv' => 'PIRATE', 'eff_el_g' => '999']);
    $f = fiche_bd('DGS-AUTO-901');
    verifier('Ingénieur DGS', 'remplit la partie infrastructure', $r[0] === 200 && v($f, 'accessibilite') === 'Facile', err($r));
    verifier('Ingénieur DGS', 'ne peut rien modifier hors infrastructure', v($f, 'niv_interv') === 'Fondamental (1er et 2e cycles)' && v($f, 'eff_el_g') === '120', 'niv_interv=' . v($f, 'niv_interv') . ' eff_el_g=' . v($f, 'eff_el_g'));
    $r = enregistrer($I, 'DGS-AUTO-ING', 'DGS', ident('TST-904'));
    verifier('Ingénieur DGS', 'ne peut pas créer de fiche', $r[0] === 403, err($r));
    $r = $I->get('fiches', ['grille' => 'DEF']);
    verifier('Ingénieur DGS', 'grille DEF refusée', $r[0] === 403, err($r));
    /* v97 : nom et date sans signature dessinée = pas signé : « Terminer » refusé */
    $r = enregistrer($E1, 'DGS-AUTO-901', 'DGS', ['sig_ev_nom' => 'Évaluateur Auto Un', 'sig_ev_date' => $AUJ, 'cloture' => '1']); $f = fiche_bd('DGS-AUTO-901');
    verifier('Évaluateur', 'sans signature dessinée, « Terminer » est refusé et la fiche n\'est pas terminée', $r[0] === 422 && strpos((string)($r[1]['erreur'] ?? ''), "signature de l'évaluateur") !== false && ($f['statut'] ?? '') !== 'Terminée', err($r) . ' statut : ' . ($f['statut'] ?? '?'));
    $r = enregistrer($E1, 'DGS-AUTO-901', 'DGS', sig_ev('Évaluateur Auto Un'));
    $f = fiche_bd('DGS-AUTO-901');
    verifier('Évaluateur', 'signe : la fiche N\'EST PAS terminée pour autant (reste « En attente », modifiable)', $r[0] === 200 && ($f['statut'] ?? '') === 'En attente', 'statut : ' . ($f['statut'] ?? '?'));
    $r = enregistrer($E1, 'DGS-AUTO-901', 'DGS', ['rem_site' => 'Corrigé après signature, avant de terminer']);
    verifier('Évaluateur', 'peut encore corriger après avoir signé (brouillon)', $r[0] === 200 && v(fiche_bd('DGS-AUTO-901'), 'rem_site') === 'Corrigé après signature, avant de terminer', err($r));
    $r = enregistrer($I, 'DGS-AUTO-901', 'DGS', ['cloture' => '1']);
    verifier('Ingénieur DGS', 'ne peut pas terminer la fiche', ($f = fiche_bd('DGS-AUTO-901')) && $f['statut'] !== 'Terminée', 'statut : ' . ($f['statut'] ?? '?'));
    $r = enregistrer($E1, 'DGS-AUTO-901', 'DGS', ['cloture' => '1']);
    $f = fiche_bd('DGS-AUTO-901');
    verifier('Évaluateur', 'clique sur « Terminer la fiche » : « Terminée »', $r[0] === 200 && ($f['statut'] ?? '') === 'Terminée', err($r) . ' statut : ' . ($f['statut'] ?? '?'));
    $r = enregistrer($D1, 'DGS-AUTO-901', 'DGS', ['dir_tel' => '30000000']);
    verifier('Directeur', 'fiche Terminée : modification refusée (lecture seule)', $r[0] === 403, err($r));
    $r = $E2->get('brouillons_code', ['code' => 'TST-901']);
    verifier('Évaluateur 2', 'une fiche Terminée n\'apparaît plus dans la recherche', count($r[1]['fiches'] ?? []) === 0, err($r));
    $r = enregistrer($E2, 'DGS-AUTO-901', 'DGS', ['rem_site' => 'modifié par un autre']);
    verifier('Évaluateur 2', 'ne peut pas modifier une fiche Terminée d\'un collègue', $r[0] === 403, err($r));
    $r = enregistrer($E1, 'DGS-AUTO-901', 'DGS', ['rem_site' => 'modifié après signature']);
    $f = fiche_bd('DGS-AUTO-901');
    verifier('Évaluateur', 'fiche Terminée : son propre évaluateur ne peut plus la modifier', $r[0] === 403,
             err($r));

    titre('Cas 1 - DEF : le directeur a rempli la section A avant le pédagogue (école TST-901)');
    $r = $PE->get('brouillons_code', ['code' => 'TST-901']); $nDef = $r[1]['fiches'][0]['id'] ?? '';
    verifier('Pédagogue', 'retrouve la fiche DEF par le code', $nDef !== '', err($r));
    $r = enregistrer($PE, 'DEF-AUTO-901P', 'DEF', ident('TST-901'));
    verifier('Pédagogue', 'ne peut pas créer une 2e fiche DEF pour la même école', $r[0] === 409, err($r));
    if ($nDef) {
        $r = enregistrer($PE, $nDef, 'DEF', peda_def() + ['sig_dir_nom' => 'FAUSSE'] + sig_ev('Pédagogue Auto'));
        $def = fiche_bd($nDef);
        verifier('Pédagogue', 'complète et signe la DEF : reste « En attente » tant qu\'il n\'a pas terminé', $r[0] === 200 && ($def['statut'] ?? '') === 'En attente', err($r) . ' statut ' . ($def['statut'] ?? '?'));
        /* v93 : répartition de la grille DEF entre le pédagogue et l'ingénieur DEF, code 0.1 et date 0.2 automatiques */
        verifier('Plateforme', 'code unique 0.1 généré (DEF-département-initiales-numéro)', (bool)preg_match('/^DEF-OUE-[A-Z]{1,4}-[0-9]{3}$/', v($def, 'd_0_1')), 'd_0_1=' . v($def, 'd_0_1'));
        verifier('Plateforme', 'date de visite 0.2 fixée au jour du premier enregistrement du pédagogue', v($def, 'd_0_2_date') === date('Y-m-d'), 'd_0_2_date=' . v($def, 'd_0_2_date'));
        $code = v($def, 'd_0_1');
        enregistrer($PE, $nDef, 'DEF', ['d_0_1' => 'DEF-XXX-PIRATE-999', 'd_0_2_date' => '2020-01-01', 'd_a_2_distance' => 'PIRATE', 'd_d_1' => 'PIRATE', 'ann2_n' => '3']); $def = fiche_bd($nDef);
        verifier('Pédagogue', 'ne peut modifier ni le code 0.1 ni la date de visite', v($def, 'd_0_1') === $code && v($def, 'd_0_2_date') === date('Y-m-d'));
        verifier('Pédagogue', 'ne peut pas écrire dans la section A (directeur) ni dans D à J et l\'annexe 2 (ingénieur DEF)', v($def, 'd_a_2_distance') !== 'PIRATE' && v($def, 'd_d_1') !== 'PIRATE' && v($def, 'ann2_n') !== '3');
        $r = enregistrer($PE, $nDef, 'DEF', ['cloture' => '1']);
        verifier('Pédagogue', '« Terminer » refusé tant que l\'ingénieur DEF n\'a pas rempli D à J', $r[0] === 422 && strpos((string)($r[1]['erreur'] ?? ''), 'ingénieur DEF') !== false, err($r));
        $r = $ID->get('fiches', ['grille' => 'DEF']); $vus = array_column($r[1]['fiches'] ?? [], 'id');
        verifier('Ingénieur DEF', 'voit les fiches DEF', $r[0] === 200 && in_array($nDef, $vus, true), err($r));
        $r = $ID->get('fiches', ['grille' => 'DGS']);           verifier('Ingénieur DEF', 'grille DGS refusée', $r[0] === 403, err($r));
        $r = enregistrer($ID, 'DEF-AUTO-NEUVE', 'DEF', ident('TST-901'));
        verifier('Ingénieur DEF', 'ne peut pas créer de fiche DEF', $r[0] === 403 && fiche_bd('DEF-AUTO-NEUVE') === null, err($r));
        $r = enregistrer($ID, $nDef, 'DEF', ing_def() + ['d_b_1' => 'PIRATE', 'd_c_1_nom' => 'PIRATE', 'sig_ev_nom' => 'PIRATE', 'cloture' => '1', 'nom_etab' => 'PIRATE']); $def = fiche_bd($nDef);
        verifier('Ingénieur DEF', 'remplit les sections D à J', $r[0] === 200 && v($def, 'd_d_2_1') === '1200' && v($def, 'd_p5') === 'Renforcement', err($r));
        verifier('Ingénieur DEF', 'ne peut écrire ni dans B, C, l\'identification, ni signer ou terminer', v($def, 'd_b_1') !== 'PIRATE' && v($def, 'd_c_1_nom') !== 'PIRATE' && v($def, 'sig_ev_nom') !== 'PIRATE' && v($def, 'nom_etab') !== 'PIRATE' && ($def['statut'] ?? '') !== 'Terminée');
        /* v95 : Mon tableau de bord des agents */
        $r = $PE->get('mon_travail'); $f = array_values(array_filter($r[1]['fiches'] ?? [], function ($x) use ($nDef) { return $x['id'] === $nDef; }));
        verifier('Pédagogue', 'tableau de bord : la fiche apparaît avec « cliquer sur Terminer »', $r[0] === 200 && $f && $f[0]['moi'] && in_array('cliquer sur « Terminer la fiche »', $f[0]['manque'], true), err($r));
        $r = $ID->get('mon_travail'); $f = array_values(array_filter($r[1]['fiches'] ?? [], function ($x) use ($nDef) { return $x['id'] === $nDef; }));
        verifier('Ingénieur DEF', 'tableau de bord : sa partie D à J est marquée faite', $r[0] === 200 && $f && !$f[0]['manque'], err($r));
        $r = $E1->get('mon_travail');
        verifier('Évaluateur', 'tableau de bord : ne voit que la grille DGS et ses propres fiches', $r[0] === 200 && ($r[1]['grille'] ?? '') === 'DGS' && !array_filter($r[1]['fiches'] ?? [], function ($x) { return !$x['moi']; }), err($r));
        $r = $D1->get('mon_travail');   // v99 : le directeur a son tableau de bord, grille par grille, limité à son école
        $gr = array_unique(array_column($r[1]['fiches'] ?? [], 'grille')); sort($gr);
        $autres = array_filter($r[1]['fiches'] ?? [], function ($x) { return $x['code'] !== 'TST-901'; });
        verifier('Directeur', 'tableau de bord : fiches DGS et DEF de son école seulement', $r[0] === 200 && ($r[1]['role'] ?? '') === 'directeur' && $gr === ['DEF', 'DGS'] && !$autres, err($r) . ' grilles=' . implode(',', $gr));
        $r = enregistrer($PE, $nDef, 'DEF', ['cloture' => '1']); $def = fiche_bd($nDef);
        verifier('Pédagogue', 'clique sur « Terminer la fiche » : « Terminée »', $r[0] === 200 && ($def['statut'] ?? '') === 'Terminée', err($r) . ' statut ' . ($def['statut'] ?? '?'));
        verifier('Pédagogue', 'la section A du directeur reste intacte', v($def, 'd_a_1') === '15');
        verifier('Pédagogue', 'ne peut pas modifier la signature du directeur', v($def, 'sig_dir_nom') === 'Directeur TST-901');
    }
    if ($nDef) { $r = enregistrer($PE, $nDef, 'DEF', ['d_b_1' => 'modifié après signature']); verifier('Pédagogue', 'fiche DEF Terminée : il ne peut plus la modifier', $r[0] === 403, err($r)); }
    $r = $PE->get('fiches', ['grille' => 'DGS']);              verifier('Pédagogue', 'grille DGS refusée', $r[0] === 403, err($r));
    $r = $E1->get('fiches', ['grille' => 'DEF']);              verifier('Évaluateur', 'grille DEF refusée', $r[0] === 403, err($r));
    if ($nDef) { $r = enregistrer($E1, $nDef, 'DEF', ['d_b_1' => 'PIRATE']); verifier('Évaluateur', 'ne peut pas écrire dans une fiche DEF', $r[0] === 403, err($r)); }
    $r = $D1->get('fiches', ['grille' => 'DGS']);
    verifier('Directeur', 'voit ses deux fiches « Terminée »', ($r[1]['fiches'][0]['statut'] ?? '') === 'Terminée' && ($r[1]['fiches'][0]['def']['statut'] ?? '') === 'Terminée');
    if ($nDef) { $r = enregistrer($D1, $nDef, 'DEF', ['d_a_2' => '9']); verifier('Directeur', 'DEF Terminée : section A en lecture seule', $r[0] === 403, err($r)); }

    /* ---------------- CAS 2 : aucun directeur (TST-902) ---------------- */
    titre('Cas 2 - DGS et DEF : aucun directeur n\'a encore rempli (école TST-902, pas de compte directeur)');
    $r = enregistrer($E2, 'DGS-AUTO-902', 'DGS', ident('TST-902') + sig_ev('Évaluateur Auto Deux'));
    verifier('Évaluateur', 'signature refusée tant qu\'il n\'a pas rempli sa partie', $r[0] === 422 && fiche_bd('DGS-AUTO-902') === null, err($r));
    $r = enregistrer($E2, 'DGS-AUTO-902', 'DGS', ident('TST-902') + effectifs('TST-902') + eval_dgs() + sig_ev('Évaluateur Auto Deux'));
    $f = fiche_bd('DGS-AUTO-902');
    verifier('Évaluateur', 'crée la fiche DGS sans directeur et la signe', $r[0] === 200 && $f !== null, err($r));
    verifier('Évaluateur', 'reste « Brouillon » tant que le directeur n\'a pas signé', ($f['statut'] ?? '') === 'Brouillon', 'statut : ' . ($f['statut'] ?? '?'));
    $r = enregistrer($I, 'DGS-AUTO-902', 'DGS', infra());
    verifier('Ingénieur DGS', 'complète l\'infrastructure d\'une fiche commencée par un évaluateur', $r[0] === 200, err($r));
    /* v98 : premier enregistrement du pédagogue (sans diagnostic) : accepté, nom du pédagogue et date du jour remplis automatiquement, fiche pas signée */
    $r = enregistrer($PE, 'DEF-AUTO-902', 'DEF', ident('TST-902')); $def = fiche_bd('DEF-AUTO-902');
    verifier('Pédagogue', 'cadre Enquêteur : son nom et la date du jour remplis automatiquement (pas une signature)', $r[0] === 200 && v($def, 'sig_ev_nom') === 'Pédagogue Auto' && v($def, 'sig_ev_date') === date('Y-m-d') && ($def['statut'] ?? '') === 'Brouillon', err($r) . ' nom=' . v($def, 'sig_ev_nom'));
    $r = enregistrer($PE, 'DEF-AUTO-902', 'DEF', ident('TST-902') + ['d_0_1' => '101'] + sig_ev('Pédagogue Auto'));
    verifier('Pédagogue', 'signature refusée tant que le diagnostic n\'est pas rempli', $r[0] === 422, err($r));
    $r = enregistrer($PE, 'DEF-AUTO-902', 'DEF', ident('TST-902') + peda_def() + sig_ev('Pédagogue Auto'));
    verifier('Pédagogue', 'crée la fiche DEF sans directeur et la signe', $r[0] === 200, err($r));
    $r = enregistrer($PE, 'DEF-AUTO-902', 'DEF', section_a());
    $def = fiche_bd('DEF-AUTO-902');
    verifier('Pédagogue', 'la section A reste réservée au directeur (v93)', v($def, 'd_a_1') !== '15', 'd_a_1=' . v($def, 'd_a_1'));
    $ins = new Client('inscription');
    $r = $ins->post('inscription_code', ['code' => 'TST-999']);
    verifier('Inscription', 'code d\'école inconnu refusé', $r[0] === 404, err($r));
    $ins = new Client('inscription');
    $r = $ins->post('inscription_code', ['code' => 'tst-902']);
    verifier('Inscription', 'le directeur trouve son école (créée par l\'évaluateur)', $r[0] === 200 && ($r[1]['ecole']['code'] ?? '') === 'TST-902', err($r));
    $r = $ins->post('inscription_creer', ['nom' => 'Directeur Auto Neuf Cent Deux', 'p' => 'ecole2027']);
    verifier('Inscription', 'mot de passe faible refusé avec un message clair', $r[0] === 400 && strpos((string)($r[1]['erreur'] ?? ''), 'pas assez fort') !== false, err($r));
    $r = $ins->post('inscription_creer', ['nom' => 'Directeur Auto Neuf Cent Deux', 'p' => $P]);
    $idDir = (string)($r[1]['identifiant'] ?? '');
    verifier('Inscription', 'compte créé, en attente de validation', $r[0] === 200 && (int)($r[1]['en_attente'] ?? 0) === 1, err($r));
    $c = new Client($idDir); $r = $c->post('login', ['u' => $idDir, 'p' => $P]);
    verifier('Directeur', 'connexion refusée avant la validation', $r[0] === 403, err($r));
    $r = $A->post('user_valider', ['u' => $idDir, 'decision' => 'valider']);
    verifier('Administrateur', 'valide le compte du directeur', $r[0] === 200, err($r));
    $ins2 = new Client('inscription2'); $r = $ins2->post('inscription_code', ['code' => 'TST-902']);
    verifier('Inscription', '2e compte directeur pour la même école refusé', $r[0] === 409, err($r));
    $D2 = connecter($idDir, $P);
    $r = $D2->get('fiches', ['grille' => 'DGS']); $L = $r[1]['fiches'] ?? [];
    verifier('Directeur', 'voit la fiche DGS de l\'évaluateur et la fiche DEF du pédagogue', count($L) === 1 && ($L[0]['id'] ?? '') === 'DGS-AUTO-902' && ($L[0]['def']['numero'] ?? '') === 'DEF-AUTO-902', err($r));
    verifier('Directeur', 'voit les données saisies par l\'évaluateur', ($L[0]['data']['niv_interv'] ?? '') === 'Fondamental (1er et 2e cycles)');
    $r = $D2->get('fiches', ['grille' => 'DGS']); $codes = array_map(function ($x) { return $x['data']['code_ecole'] ?? ''; }, $r[1]['fiches'] ?? []);
    verifier('Directeur', 'ne voit pas les autres écoles', !in_array('TST-901', $codes, true));
    $r = enregistrer($D2, 'DGS-AUTO-902', 'DGS', effectifs('TST-902') + sig_dir('TST-902'));
    $f = fiche_bd('DGS-AUTO-902'); $def = fiche_bd('DEF-AUTO-902');
    verifier('Directeur', 'complète et signe : les deux signatures, mais pas encore « Terminée »', $r[0] === 200 && ($f['statut'] ?? '') === 'En attente', err($r) . ' statut ' . ($f['statut'] ?? '?'));
    $r = enregistrer($D2, 'DGS-AUTO-902', 'DGS', ['cloture' => '1']); $f = fiche_bd('DGS-AUTO-902');
    verifier('Directeur', 'termine lui-même la fiche DGS (toutes les règles respectées)', $r[0] === 200 && ($f['statut'] ?? '') === 'Terminée', err($r) . ' statut ' . ($f['statut'] ?? '?'));
    verifier('Directeur', 'les données de l\'évaluateur et de l\'ingénieur restent intactes', v($f, 'niv_interv') === 'Fondamental (1er et 2e cycles)' && v($f, 'accessibilite') === 'Facile');
    verifier('Directeur', 'sa signature est recopiée dans la DEF (DEF « En attente », pas terminée à la place du pédagogue)', v($def, 'sig_dir_nom') === 'Directeur TST-902' && ($def['statut'] ?? '') === 'En attente', 'statut DEF ' . ($def['statut'] ?? '?'));
    $r = enregistrer($D2, 'DEF-AUTO-902', 'DEF', section_a());
    enregistrer($ID, 'DEF-AUTO-902', 'DEF', ing_def());
    $r = enregistrer($PE, 'DEF-AUTO-902', 'DEF', ['cloture' => '1']); $def = fiche_bd('DEF-AUTO-902');
    verifier('Pédagogue', 'termine la DEF après la signature du directeur', $r[0] === 200 && ($def['statut'] ?? '') === 'Terminée', err($r));
    verifier('Directeur', 'pas de 2e fiche DEF créée en double', (int)$pdo->query("SELECT COUNT(*) FROM fiches WHERE grille='DEF' AND code_ecole='TST-902'")->fetchColumn() === 1);
    verifier('Directeur', 'remplit la section A de la DEF créée par le pédagogue', v($def, 'd_a_1') === '15');

    /* ---------------- CAS 3 : directeur inscrit mais pas encore rempli (TST-903) ---------------- */
    titre('Cas 3 - le directeur a un compte mais n\'a encore rien rempli (école TST-903)');
    $r = $D3->get('fiches', ['grille' => 'DGS']);
    verifier('Directeur', 'liste vide au départ (pas de fiche)', count($r[1]['fiches'] ?? []) === 0, err($r));
    $r = enregistrer($E1, 'DGS-AUTO-903', 'DGS', ident('TST-903') + eval_dgs());
    verifier('Évaluateur', 'crée la fiche avant le directeur', $r[0] === 200, err($r));
    $r = $D3->get('fiches', ['grille' => 'DGS']);
    verifier('Directeur', 'voit aussitôt la fiche de l\'évaluateur', ($r[1]['fiches'][0]['id'] ?? '') === 'DGS-AUTO-903', err($r));
    $r = enregistrer($D3, 'DGS-AUTO-903', 'DGS', effectifs('TST-903') + ['nom_etab' => 'Auto-test École 903 (corrigé par le directeur)']);
    $f = fiche_bd('DGS-AUTO-903');
    verifier('Directeur', 'complète ses informations sur la fiche de l\'évaluateur', $r[0] === 200 && v($f, 'eff_pers') === '3', err($r));
    verifier('Directeur', 'les données de l\'évaluateur restent intactes', v($f, 'niv_interv') === 'Fondamental (1er et 2e cycles)');
    $def = fiche_code('TST-903', 'DEF');
    verifier('Directeur', 'fiche DEF créée automatiquement avec son identification', $def && v($def, 'nom_etab') === 'Auto-test École 903 (corrigé par le directeur)');
    $r = $PE->get('brouillons_code', ['code' => 'TST-903']);
    verifier('Pédagogue', 'trouve la DEF créée pour le directeur', count($r[1]['fiches'] ?? []) === 1, err($r));
    if ($def) {
        $r = enregistrer($PE, $def['numero'], 'DEF', peda_def() + sig_ev('Pédagogue Auto'));
        $def = fiche_bd($def['numero']);
        verifier('Pédagogue', 'signe avant le directeur : reste « Brouillon »', $r[0] === 200 && ($def['statut'] ?? '') === 'Brouillon', 'statut ' . ($def['statut'] ?? '?'));
    }
    $r = enregistrer($D3, 'DGS-AUTO-903', 'DGS', sig_dir('TST-903'));
    $f = fiche_bd('DGS-AUTO-903'); $def = $def ? fiche_bd($def['numero']) : null;
    verifier('Directeur', 'signe : DGS « En attente » (évaluateur pas encore signé)', ($f['statut'] ?? '') === 'En attente', 'statut ' . ($f['statut'] ?? '?'));
    verifier('Directeur', 'DEF signée par les deux : « En attente » (pas terminée automatiquement)', ($def['statut'] ?? '') === 'En attente', 'statut ' . ($def['statut'] ?? '?'));
    if ($def) { enregistrer($ID, $def['numero'], 'DEF', ing_def()); $r = enregistrer($PE, $def['numero'], 'DEF', ['cloture' => '1']); $def = fiche_bd($def['numero']);
        verifier('Pédagogue', 'termine la DEF', $r[0] === 200 && ($def['statut'] ?? '') === 'Terminée', err($r)); }
    $r = enregistrer($D3, 'DGS-AUTO-903', 'DGS', ['cloture' => '1']);
    verifier('Directeur', '« Terminer » refusé sans la signature de l\'évaluateur', $r[0] === 422 && fiche_bd('DGS-AUTO-903')['statut'] !== 'Terminée', err($r));
    $r = enregistrer($D3, 'DGS-AUTO-903', 'DGS', ['nom_etab' => 'Changé après signature']);
    verifier('Directeur', 'peut encore corriger sa fiche « En attente »', $r[0] === 200, err($r));
    $def = $def ? fiche_bd($def['numero']) : null;
    verifier('Directeur', 'la DEF « Terminée » n\'est pas modifiée par une correction de la DGS', v($def, 'nom_etab') !== 'Changé après signature',
             'la correction faite dans la DGS a été recopiée dans une fiche DEF déjà Terminée (nom_etab=' . v($def, 'nom_etab') . ')');

    /* ---------------- Administrateur ---------------- */
    titre('Administrateur');
    $r = $A->get('fiches', ['grille' => 'DGS']); $codes = array_map(function ($x) { return $x['data']['code_ecole'] ?? ''; }, $r[1]['fiches'] ?? []);
    verifier('Administrateur', 'voit toutes les fiches DGS (TST-901, 902, 903)', !array_diff(['TST-901', 'TST-902', 'TST-903'], $codes), err($r));
    $r = $A->get('fiches', ['grille' => 'DEF']);              verifier('Administrateur', 'voit les fiches DEF', $r[0] === 200 && count($r[1]['fiches'] ?? []) > 0, err($r));
    $r = enregistrer($A, 'DGS-AUTO-901', 'DGS', ['rem_site' => 'Correction de l\'administrateur'] + (fiche_bd('DGS-AUTO-901')['d'] ?? []));
    verifier('Administrateur', 'peut encore corriger une fiche Terminée', $r[0] === 200 && v(fiche_bd('DGS-AUTO-901'), 'rem_site') === 'Correction de l\'administrateur', err($r));
    $r = $A->post('fiche_delete', ['numero' => 'DGS-AUTO-903']);
    verifier('Administrateur', 'supprime une fiche : elle va dans la corbeille', $r[0] === 200 && fiche_bd('DGS-AUTO-903') === null, err($r));
    $r = $A->get('corbeille'); $cb = array_values(array_filter($r[1]['fiches'] ?? $r[1]['corbeille'] ?? [], function ($x) { return ($x['numero'] ?? $x['id'] ?? '') === 'DGS-AUTO-903'; }));
    verifier('Administrateur', 'la fiche est dans la corbeille', count($cb) === 1, err($r));
    if ($cb) { $r = $A->post('corbeille_restaurer', ['ids' => [$cb[0]['cid'] ?? $cb[0]['id_corbeille'] ?? $cb[0]['id']]]);
        verifier('Administrateur', 'la restaure', $r[0] === 200 && fiche_bd('DGS-AUTO-903') !== null, err($r)); }
    $r = $D3->get('fiches', ['grille' => 'DGS']);
    verifier('Directeur', 'retrouve sa fiche après la restauration', ($r[1]['fiches'][0]['id'] ?? '') === 'DGS-AUTO-903', err($r));
    $r = $A->post('user_save', ['u' => 'essai.auto.faible', 'nom' => 'Mot De Passe Faible', 'role' => 'evaluateur', 'p' => 'Abcdefgh1', 'actif' => true]);
    verifier('Administrateur', 'compte avec un mot de passe faible refusé (pas de caractère spécial)', $r[0] === 400 && strpos((string)($r[1]['erreur'] ?? ''), 'caractère spécial') !== false, err($r));
    $r = $A->post('user_save', ['u' => 'essai.auto.dirx', 'nom' => 'Directeur Deux Écoles', 'role' => 'directeur', 'ecoles' => ['TST-901', 'TST-904'], 'p' => $P, 'actif' => true]);
    verifier('Administrateur', 'un directeur avec 2 écoles est refusé', $r[0] === 400, err($r));
    $r = $A->post('user_save', ['u' => 'essai.auto.dirx', 'nom' => 'Directeur Doublon', 'role' => 'directeur', 'ecoles' => ['TST-901'], 'p' => $P, 'actif' => true]);
    verifier('Administrateur', 'un 2e directeur pour la même école est refusé', $r[0] === 409, err($r));
    $r = $A->post('user_save', ['u' => 'essai.auto.adm2', 'nom' => 'Second Admin', 'role' => 'admin', 'p' => $P . 'Zz9', 'actif' => true]);
    verifier('Administrateur', 'un 2e compte administrateur est refusé', $r[0] >= 400, err($r));
    $pdo->exec("DELETE FROM utilisateurs WHERE nom_utilisateur IN ('essai.auto.dirx','essai.auto.adm2','essai.auto.faible')");

    /* ---------------- Fin ---------------- */
    if (!$opt['garder']) { [$nf, $nc] = nettoyer('TST-9%', 'essai.auto.%'); echo "\nNettoyage : $nf fiche(s) et $nc compte(s) de test retirés.\n"; }
    else echo "\n--garder : les écoles TST-901 à TST-904 et les comptes essai.auto.* restent dans la base (mot de passe jetable).\n";
}

/* =====================================================================
   COMMANDE « preparer » : situations de départ pour les tests à la main
   ===================================================================== */
function preparer(): void {
    global $opt;
    echo "Préparation des écoles et comptes de test (tests à la main)\n";
    $P = (string)($opt['mdp-essai'] ?: demander('Mot de passe à donner aux comptes essai.* (8 caractères ou plus : majuscule, minuscule, chiffre et caractère spécial) : '));
    if (strlen($P) < 8 || !preg_match('/[A-Z]/', $P) || !preg_match('/[a-z]/', $P) || !preg_match('/\d/', $P) || !preg_match('/[^A-Za-z0-9]/', $P))
        arret('Mot de passe pas assez fort : au moins 8 caractères, avec une majuscule, une minuscule, un chiffre et un caractère spécial (! @ # $ % * ?).');
    nettoyer('TST-2%', 'essai.%');
    $A = admin();
    $comptes = [
        ['essai.eval1', 'Évaluateur Essai Un', 'evaluateur', null], ['essai.eval2', 'Évaluateur Essai Deux', 'evaluateur', null],
        ['essai.ing', 'Ingénieur DGS Essai', 'dgs', null], ['essai.peda1', 'Pédagogue Essai Un', 'pedagogue', null], ['essai.peda2', 'Pédagogue Essai Deux', 'pedagogue', null], ['essai.ingdef', 'Ingénieur DEF Essai', 'ingdef', null],
        ['essai.dir201', 'Directeur Essai 201', 'directeur', 'TST-201'], ['essai.dir202', 'Directeur Essai 202', 'directeur', 'TST-202'],
        ['essai.dir203', 'Directeur Essai 203', 'directeur', 'TST-203'], ['essai.dir206', 'Directeur Essai 206', 'directeur', 'TST-206'],
        ['essai.dir207', 'Directeur Essai 207', 'directeur', 'TST-207'],
    ];
    foreach ($comptes as [$u, $n, $r, $e]) compte($u, $n, $r, $P, $e);
    $C = []; foreach ($comptes as [$u]) $C[$u] = connecter($u, $P);
    $ok = function (array $r, string $quoi) { if ($r[0] !== 200) echo "  ! $quoi : " . err($r) . "\n"; };
    $def = function (string $code) { $f = fiche_code($code, 'DEF'); return $f['numero'] ?? null; };

    // TST-201 : directeur a tout rempli et signé (DGS + section A de la DEF)
    $ok(enregistrer($C['essai.dir201'], 'DGS-ESSAI-201', 'DGS', ident('TST-201') + effectifs('TST-201') + sig_dir('TST-201')), 'TST-201 DGS');
    if ($n = $def('TST-201')) $ok(enregistrer($C['essai.dir201'], $n, 'DEF', section_a()), 'TST-201 DEF');
    // TST-202 : directeur a rempli sans signer
    $ok(enregistrer($C['essai.dir202'], 'DGS-ESSAI-202', 'DGS', ident('TST-202') + effectifs('TST-202')), 'TST-202 DGS');
    // TST-203 : directeur inscrit, rien rempli (aucune fiche)
    // TST-204 : aucun directeur, fiche d'identification seulement (faite par l'administrateur) + code d'activation
    $ok(enregistrer($A, 'DGS-ESSAI-204', 'DGS', ident('TST-204')), 'TST-204 DGS');
    // TST-205 : rien du tout (code libre)
    // TST-206 : tout terminé (directeur + évaluateur + ingénieur + pédagogue)
    $ok(enregistrer($C['essai.dir206'], 'DGS-ESSAI-206', 'DGS', ident('TST-206') + effectifs('TST-206') + sig_dir('TST-206')), 'TST-206 DGS');
    if ($n = $def('TST-206')) { $ok(enregistrer($C['essai.dir206'], $n, 'DEF', section_a()), 'TST-206 A');
        $ok(enregistrer($C['essai.peda1'], $n, 'DEF', peda_def() + sig_ev('Pédagogue Essai Un')), 'TST-206 DEF');
        $ok(enregistrer($C['essai.ingdef'], $n, 'DEF', ing_def()), 'TST-206 DEF ingénieur'); }
    $ok(enregistrer($C['essai.ing'], 'DGS-ESSAI-206', 'DGS', infra()), 'TST-206 infra');
    $ok(enregistrer($C['essai.eval1'], 'DGS-ESSAI-206', 'DGS', eval_dgs() + sig_ev('Évaluateur Essai Un')), 'TST-206 éval');
    $ok(enregistrer($C['essai.eval1'], 'DGS-ESSAI-206', 'DGS', ['cloture' => '1']), 'TST-206 terminer DGS');
    if ($n = $def('TST-206')) $ok(enregistrer($C['essai.peda1'], $n, 'DEF', ['cloture' => '1']), 'TST-206 terminer DEF');
    // TST-207 : directeur a signé, l'évaluateur 1 a commencé sans signer
    $ok(enregistrer($C['essai.dir207'], 'DGS-ESSAI-207', 'DGS', ident('TST-207') + effectifs('TST-207') + sig_dir('TST-207')), 'TST-207 DGS');
    $ok(enregistrer($C['essai.eval1'], 'DGS-ESSAI-207', 'DGS', ['niv_interv' => 'Fondamental (1er et 2e cycles)', 'rem_site' => 'Visite commencée par essai.eval1']), 'TST-207 éval');
    // TST-208 : pas de directeur ; évaluateur 2 et pédagogue 2 ont commencé et signé + code d'activation
    $ok(enregistrer($C['essai.eval2'], 'DGS-ESSAI-208', 'DGS', ident('TST-208') + effectifs('TST-208') + eval_dgs() + sig_ev('Évaluateur Essai Deux')), 'TST-208 DGS');
    $ok(enregistrer($C['essai.peda2'], 'DEF-ESSAI-208', 'DEF', ident('TST-208') + peda_def() + sig_ev('Pédagogue Essai Deux')), 'TST-208 DEF');
    $ok(enregistrer($C['essai.ingdef'], 'DEF-ESSAI-208', 'DEF', ing_def()), 'TST-208 DEF ingénieur');
    $A->post('activation_generer', ['codes' => ['TST-204', 'TST-208']]);
    $sec = []; foreach (($A->get('activation_liste')[1]['ecoles'] ?? []) as $e) if (in_array($e['code'], ['TST-204', 'TST-208'], true)) $sec[$e['code']] = $e['secret'];

    $L = [];
    $L[] = "ÉCOLES ET COMPTES DE TEST - préparés le " . date('d/m/Y à H:i');
    $L[] = "Mot de passe de tous les comptes essai.* : celui que vous venez de saisir (il n'est écrit nulle part).";
    $L[] = "Les directeurs peuvent aussi se connecter avec le CODE de leur école (ex. TST-201).";
    $L[] = '';
    $L[] = 'COMPTES : essai.eval1, essai.eval2 (évaluateurs) - essai.ing (ingénieur DGS) - essai.peda1, essai.peda2 (pédagogues)';
    $L[] = '          essai.dir201, essai.dir202, essai.dir203, essai.dir206, essai.dir207 (directeurs)';
    $L[] = '';
    $etat = function (string $code, string $g) { $f = fiche_code($code, $g); return $f ? $f['statut'] . ' (N° ' . $f['numero'] . ')' : 'aucune fiche'; };
    $S = [
        'TST-201' => ['Directeur a TOUT rempli et signé (DGS + section A de la DEF).', 'essai.eval1 complète, signe, puis clique « Terminer la fiche » → Terminée ; essai.ing remplit l\'infrastructure ; essai.peda1 complète, signe et termine la DEF ; essai.dir201 ne peut plus modifier.'],
        'TST-202' => ['Directeur a rempli SANS signer.', 'essai.eval1 complète et signe → reste Brouillon ; essai.dir202 signe ensuite (En attente) puis l\'un des deux clique « Terminer la fiche » ; vérifier que les données de l\'évaluateur sont toujours là.'],
        'TST-203' => ['Directeur INSCRIT (essai.dir203) mais n\'a RIEN rempli : aucune fiche.', 'essai.eval2 crée la fiche DGS avec le code TST-203 → essai.dir203 la voit aussitôt et complète ; essai.peda2 trouve la DEF par le code.'],
        'TST-204' => ['AUCUN directeur. Fiche d\'identification seulement (faite par l\'administrateur). Code d\'activation : ' . ($sec['TST-204'] ?? '-'), 'Inscription directeur avec le code TST-204 et le code d\'activation → compte actif tout de suite ; évaluateur et pédagogue remplissent avant ou après.'],
        'TST-205' => ['RIEN : aucune fiche, aucun compte (code libre).', 'Inscription directeur avec TST-205 → refusée (école inconnue) ; essai.eval1 crée la DGS, essai.peda1 crée la DEF ; ensuite l\'inscription marche.'],
        'TST-206' => ['TOUT est terminé (DGS et DEF signées par tout le monde).', 'Tous les comptes : lecture seule ; essai.dir206 voit seulement les boutons « Voir » ; la recherche par code ne la montre plus.'],
        'TST-207' => ['Directeur a signé ; essai.eval1 a COMMENCÉ sans signer.', 'essai.eval2 la retrouve avec « Rechercher » TST-207, la complète, signe et termine ; essai.eval1 voit le résultat.'],
        'TST-208' => ['AUCUN directeur ; essai.eval2 (DGS) et essai.peda2 (DEF) ont rempli et SIGNÉ. Code d\'activation : ' . ($sec['TST-208'] ?? '-'), 'Inscription directeur TST-208 → il voit les 2 fiches, complète les effectifs et signe → En attente ; l\'évaluateur et le pédagogue terminent chacun leur fiche.'],
    ];
    foreach ($S as $code => [$dep, $test]) {
        $L[] = "$code - " . $GLOBALS['ECOLES'][$code][0];
        $L[] = "   Départ : $dep";
        $L[] = '   DGS : ' . $etat($code, 'DGS') . '   |   DEF : ' . $etat($code, 'DEF');
        $L[] = "   À tester : $test";
        $L[] = '';
    }
    $L[] = "Pour tout retirer : outils\\TESTS_PLATEFORME.bat, choix 3 (nettoyer).";
    $txt = implode("\n", $L) . "\n";
    echo "\n", $txt;
    file_put_contents(__DIR__ . '/ECOLES_DE_TEST.txt', "\xEF\xBB\xBF" . str_replace("\n", "\r\n", $txt));
    echo "(Cette liste est aussi enregistrée dans outils\\ECOLES_DE_TEST.txt)\n";
}


/* =====================================================================
   COMMANDE « demo » : 12 écoles de démonstration (TST-301 à TST-312), types variés,
   signatures dessinées, chaque étape faite par le bon rôle À TRAVERS la plateforme :
   les règles (partie à remplir, deux signatures, « Terminer la fiche ») sont donc toutes respectées.
   ===================================================================== */
function demo(): void {
    global $opt, $ECOLES, $AUJ;
    echo "Jeu de démonstration : 12 écoles TST-301 à TST-312\n";
    $P = (string)($opt['mdp-essai'] ?: demander('Mot de passe à donner aux comptes demo.* (8 caractères ou plus : majuscule, minuscule, chiffre et caractère spécial) : '));
    if (strlen($P) < 8 || !preg_match('/[A-Z]/', $P) || !preg_match('/[a-z]/', $P) || !preg_match('/\d/', $P) || !preg_match('/[^A-Za-z0-9]/', $P))
        arret('Mot de passe pas assez fort : au moins 8 caractères, avec une majuscule, une minuscule, un chiffre et un caractère spécial (! @ # $ % * ?).');
    nettoyer('TST-3%', 'demo.%');
    $SIG = require __DIR__ . '/signatures_demo.php';
    $A = admin();
    // code => [nom, département, commune, secteur, type, milieu, niveaux, directeur ?, scénario]
    $E = [
     'TST-301' => ['Collège Congréganiste Notre-Dame (essai)', 'Ouest', 'Pétion-Ville', 'Congréganiste', 'Congréganiste', 'Urbain', 'Fondamental complet (1er, 2e et 3e cycles)', 1, 'complet'],
     'TST-302' => ['Lycée laïc Toussaint (essai)', 'Ouest', 'Delmas', 'Privé', 'Privé laïc', 'Urbain', 'Secondaire', 1, 'signe_non_termine'],
     'TST-303' => ['Lycée National de Jacmel (essai)', 'Sud-Est', 'Jacmel', 'Public', 'Lycée', 'Urbain', 'Secondaire', 1, 'dgs_fini_def_cours'],
     'TST-304' => ['École des Sœurs de Sainte-Anne (essai)', 'Nord', 'Cap-Haïtien', 'Congréganiste', 'Congréganiste', 'Urbain', 'Préscolaire et fondamental', 1, 'directeur_seul'],
     'TST-305' => ['École Nationale de Hinche (essai)', 'Centre', 'Hinche', 'Public', 'École nationale', 'Rural', 'Fondamental (1er et 2e cycles)', 0, 'sans_directeur'],
     'TST-306' => ['École Communale de Léogâne (essai)', 'Ouest', 'Léogâne', 'Public', 'Communal', 'Rural', 'Fondamental (1er et 2e cycles)', 1, 'directeur_non_signe'],
     'TST-307' => ['École Presbytérale de Jérémie (essai)', "Grand'Anse", 'Jérémie', 'Congréganiste', 'Presbytéral', 'Urbain', 'Fondamental (1er et 2e cycles)', 1, 'complet'],
     'TST-308' => ['École Protestante des Gonaïves (essai)', 'Artibonite', 'Gonaïves', 'Privé', 'Protestant', 'Urbain', 'Préscolaire et fondamental', 1, 'def_avant_dgs'],
     'TST-309' => ['École Communautaire de Fort-Liberté (essai)', 'Nord-Est', 'Fort-Liberté', 'Privé', 'Communautaire', 'Rural', 'Préscolaire', 0, 'identification'],
     'TST-310' => ['Lycée laïc Alexandre Pétion (essai)', 'Sud', 'Les Cayes', 'Privé', 'Privé laïc', 'Urbain', 'Secondaire', 1, 'fin_refusee'],
     'TST-311' => ['Collège Congréganiste Saint-Esprit (essai)', 'Nippes', 'Miragoâne', 'Congréganiste', 'Congréganiste', 'Urbain', 'Fondamental complet (1er, 2e et 3e cycles)', 1, 'dgs_fini_def_signe'],
     'TST-312' => ['École Nationale de Port-de-Paix (essai)', 'Nord-Ouest', 'Port-de-Paix', 'Public', 'École nationale', 'Rural', 'Fondamental (1er et 2e cycles)', 1, 'complet'],
    ];
    $LIB = [
     'complet' => 'TOUT est fait : directeur, ingénieur, évaluateur, pédagogue ; deux signatures ; « Terminer la fiche » cliqué → DGS et DEF Terminées.',
     'signe_non_termine' => 'Les DEUX ont signé la DGS mais personne n\'a cliqué « Terminer » → DGS En attente (encore modifiable) ; DEF : section A remplie.',
     'dgs_fini_def_cours' => 'DGS Terminée ; DEF : le pédagogue a commencé sans signer (En attente : seul le directeur a signé).',
     'directeur_seul' => 'Seul le directeur a rempli et signé (DGS et DEF En attente) ; aucun agent n\'est encore venu.',
     'sans_directeur' => 'AUCUN directeur : l\'évaluateur a rempli et signé, l\'ingénieur a fait l\'infrastructure → Brouillon (il manque le directeur).',
     'directeur_non_signe' => 'Le directeur a rempli SANS signer ; l\'évaluateur a commencé (Brouillon).',
     'def_avant_dgs' => 'Directeur signé ; le pédagogue a rempli et signé la DEF (En attente, pas terminée) ; l\'évaluateur n\'est pas encore passé.',
     'identification' => 'Fiche d\'identification seulement (faite par l\'administrateur), aucun compte directeur.',
     'fin_refusee' => 'L\'évaluateur a voulu « Terminer » sans la signature du directeur → REFUSÉ par la plateforme ; la fiche reste en Brouillon.',
     'dgs_fini_def_signe' => 'DGS Terminée ; DEF signée par les deux mais pas encore terminée par le pédagogue.',
    ];
    $comptes = [['demo.eval1', 'Évaluateur Démo Un', 'evaluateur'], ['demo.eval2', 'Évaluatrice Démo Deux', 'evaluateur'], ['demo.ing', 'Ingénieur DGS Démo', 'dgs'],
                ['demo.peda1', 'Pédagogue Démo Un', 'pedagogue'], ['demo.peda2', 'Pédagogue Démo Deux', 'pedagogue'], ['demo.ingdef', 'Ingénieur DEF Démo', 'ingdef']];
    foreach ($comptes as [$u, $n, $r]) compte($u, $n, $r, $P);
    $C = []; foreach ($comptes as [$u]) $C[$u] = connecter($u, $P);
    $journal = [];
    $faire = function (Client $c, string $num, string $g, array $d, string $quoi, bool $attendu = true) use (&$journal) {
        $r = enregistrer($c, $num, $g, $d);
        $ok = ($r[0] === 200) === $attendu;
        $journal[] = '  ' . ($ok ? '✓' : '!') . ' ' . $quoi . ' → ' . ($r[0] === 200 ? 'enregistré' : 'refusé : ' . ($r[1]['erreur'] ?? $r[0]));
        if (!$ok) echo "  ! $quoi : " . err($r) . "\n";
        return $r;
    };
    $k = 0;
    foreach ($E as $code => [$nom, $dep, $com, $sect, $type, $mil, $niv, $aDir, $sc]) {
        $ECOLES[$code] = [$nom, $dep, $com];
        $k++; $sd = $SIG[$k % count($SIG)]; $se = $SIG[($k + 3) % count($SIG)]; $sp = $SIG[($k + 5) % count($SIG)];
        $journal[] = "$code - $nom";
        $id = ['code_ecole' => $code, 'nom_etab' => $nom, 'departement' => $dep, 'commune' => $com, 'adresse' => (10 + $k) . ', rue principale',
            'district' => $com, 'milieu' => $mil, 'secteur' => $sect, 'type_etab' => $type, 'vacation' => $k % 3 ? 'Simple vacation' : 'Double vacation',
            'subvention' => $sect === 'Public' ? 'Oui' : ($k % 2 ? 'Oui' : 'Non'), 'annee_fondation' => (string)(1950 + 3 * $k), 'annee_construction' => (string)(1955 + 3 * $k),
            'niv_scol' => $niv, 'nb_niveaux' => (string)(4 + $k % 6), 'nb_salles' => (string)(6 + $k)];
        $eff = ['eff_el_g' => (string)(90 + 17 * $k), 'eff_el_f' => (string)(100 + 15 * $k), 'eff_pr_h' => (string)(3 + $k % 4), 'eff_pr_f' => (string)(4 + $k % 5),
            'eff_pers' => (string)(2 + $k % 3), 'dir_nom' => 'Directeur(trice) ' . $code, 'dir_tel' => '+509 37' . sprintf('%02d', $k) . ' ' . (4100 + $k)];
        $sDir = ['sig_dir_nom' => 'Directeur(trice) ' . $code, 'sig_dir_date' => $AUJ, 'sig_dir_img' => $sd, 'sig_dir_signe_le' => date('d/m/Y à H:i')];
        $ev = ($k % 2) ? 'demo.eval1' : 'demo.eval2'; $pe = ($k % 2) ? 'demo.peda1' : 'demo.peda2';
        $evd = ['niv_interv' => $niv, 'insp_nom' => ['Jean Baptiste', 'Marie Pierre', 'Paul Joseph', 'Rose Charles'][$k % 4], 'insp_tel' => '+509 36' . sprintf('%02d', $k) . ' 2200',
            'rem_env' => 'Visite de l\'évaluateur le ' . date('d/m/Y') . '.'];
        $sEv = ['sig_ev_nom' => $C[$ev] ? ($ev === 'demo.eval1' ? 'Évaluateur Démo Un' : 'Évaluatrice Démo Deux') : '', 'sig_ev_date' => $AUJ, 'sig_ev_img' => $se, 'sig_ev_signe_le' => date('d/m/Y à H:i')];
        $inf = ['accessibilite' => ['Facile', 'Difficile', 'Très difficile'][$k % 3], 'moyen_acces' => $mil === 'Rural' ? 'À pied ; Moto' : 'À pied ; Voiture ; Moto',
            'titre_propriete' => $k % 2 ? 'Oui' : 'Non', 'plan_arpentage' => $k % 3 ? 'Oui' : 'Non', 'superficie_dispo' => 'Oui', 'superficie_suff' => $k % 4 ? 'Suffisante' : 'Insuffisante',
            'situation' => $mil === 'Rural' ? 'Plateau' : 'Plaine', 'topographie' => 'Terrain relativement plat', 'sol' => 'Graviers et sables secs compacts',
            'loc_bureau_du_directeur' => 'Oui', 'loc_bureau_du_directeur_qte' => '1', 'loc_bibliotheque' => $k % 2 ? 'Oui' : 'Non', 'loc_salle_des_professeurs' => 'Oui',
            'cour_cloture' => 'Oui', 'cour_terrain_de_jeu' => $k % 2 ? 'Oui' : 'Non', 'cour_citerne' => 'Oui', 'fond_sup' => 'Semelle filante',
            'env_1' => $mil === 'Rural' ? 'Oui' : 'Non', 'rem_site' => 'Site relevé par l\'ingénieur DGS.'];
        /* v93 : partie du pédagogue (0.2 équipe, 0.3, B, C) - le code 0.1 et la date de visite sont donnés par la plateforme */
        $tx = function ($a, $b) { return $b ? (string)round($a * 100 / $b, 1) : ''; };
        $tr = function ($t) { return $t === '' ? '' : ($t >= 90 ? '90 % et plus' : ($t >= 75 ? '75 à 89 %' : ($t >= 50 ? '50 à 74 %' : 'Moins de 50 %'))); };
        $G = (int)$eff['eff_el_g']; $Fi = (int)$eff['eff_el_f']; $Ph = (int)$eff['eff_pr_h']; $Pf = (int)$eff['eff_pr_f'];
        $pg = (int)round($G * (0.70 + 0.05 * ($k % 6))); $pf = (int)round($Fi * (0.74 + 0.05 * ($k % 5))); $pe_ = max(1, $Ph + $Pf - $k % 3);
        $ins = 30 + 3 * $k; $pres = $ins - $k % 3; $adm = (int)round($pres * (0.55 + 0.04 * ($k % 9)));
        $prenoms = ['Marie', 'Jean', 'Rose', 'Paul', 'Anne', 'Pierre', 'Nadège', 'Jacques', 'Claudette', 'Wilson', 'Mireille', 'Frantz'];
        $noms = ['Joseph', 'Pierre', 'Charles', 'Louis', 'Jean-Baptiste', 'Michel', 'Auguste', 'Désir', 'Étienne', 'François', 'Noël', 'Augustin'];
        $nm = function ($i) use ($prenoms, $noms, $k) { return $prenoms[($k + $i) % 12] . ' ' . $noms[($k * 2 + $i) % 12]; };
        $pd = ['d_0_2_equipe' => 'Équipe DEF ' . $dep, 'd_0_3_nom' => $noms[$k % 12], 'd_0_3_prenom' => $prenoms[$k % 12], 'd_0_3_fonction' => $k % 3 ? 'Directeur(trice)' : 'Directeur(trice) adjoint(e)',
            'd_b_1' => '1er cycle ; 2e cycle' . ($k % 2 ? ' ; 3e cycle' : ''), 'd_b_2_2_g' => (string)$G, 'd_b_2_2_f' => (string)$Fi,
            'd_b_3_2_h' => (string)$Ph, 'd_b_3_2_f' => (string)$Pf, 'd_b_3_disc_francais' => '2', 'd_b_3_disc_mathematiques' => '2', 'd_b_3_disc_creole' => '1', 'd_b_3_disc_sciences_experimentales' => '1',
            'd_b_5_periode' => 'Semaine du ' . date('d/m/Y'), 'd_b_5_el_g' => (string)$pg, 'd_b_5_el_f' => (string)$pf, 'd_b_5_ens' => (string)$pe_,
            'd_b_5_taux_el_g' => $tx($pg, $G) . ' %', 'd_b_5_tr_el_g' => $tr($tx($pg, $G)), 'd_b_5_taux_el_f' => $tx($pf, $Fi) . ' %', 'd_b_5_tr_el_f' => $tr($tx($pf, $Fi)),
            'd_b_5_taux_el' => $tx($pg + $pf, $G + $Fi) . ' %', 'd_b_5_tr_el' => $tr($tx($pg + $pf, $G + $Fi)), 'd_b_5_taux_ens' => $tx($pe_, $Ph + $Pf) . ' %', 'd_b_5_tr_ens' => $tr($tx($pe_, $Ph + $Pf)),
            'd_b_6_annee' => '2026', 'd_b_6_inscrits' => (string)$ins, 'd_b_6_presentes' => (string)$pres, 'd_b_6_admis' => (string)$adm, 'd_b_6_taux' => $tx($adm, $pres),
            'd_b_7_mat' => $k % 2 ? 'Français ; Mathématiques' : 'Mathématiques ; Sciences', 'd_b_7_niv_francais' => $k % 2 ? 'Moyenne' : '', 'd_b_7_niv_mathematiques' => 'Élevée', 'd_b_7_niv_sciences' => $k % 2 ? '' : 'Moyenne',
            'd_b_8' => 'Soutien scolaire le samedi pour ' . (20 + $k) . ' élèves.', 'd_b_9' => 'Manuels disponibles pour environ ' . (50 + 4 * $k) . ' % des élèves.',
            'd_c_1_nom' => 'Directeur(trice)', 'd_c_1_prenom' => $code, 'd_c_1_tel' => '37' . sprintf('%02d', $k) . (4100 + $k), 'd_c_1_statut' => $k % 4 ? 'Titulaire' : 'Contractuel(le)',
            'd_c_1_profil' => ['Normalien(ne)', 'Licence en sciences de l\'éducation', 'Autre licence', 'Master'][$k % 4], 'd_c_1_anciennete' => (string)(3 + $k % 12),
            'd_c_2_secretaire_q' => '1', 'd_c_2_secretaire_1' => $nm(1), 'd_c_2_comptable_q' => (string)($k % 2), 'd_c_2_comptable_1' => $k % 2 ? $nm(2) : '',
            'd_c_3_securite_q' => (string)(1 + $k % 2), 'd_c_3_securite_1' => $nm(3), 'd_c_3_securite_2' => $k % 2 ? $nm(4) : '', 'd_c_3_entretien_q' => '1', 'd_c_3_entretien_1' => $nm(5),
            'd_c_3_cantine_q' => $mil === 'Rural' ? '2' : '0', 'd_c_3_cantine_1' => $mil === 'Rural' ? $nm(6) : '', 'd_c_3_cantine_2' => $mil === 'Rural' ? $nm(7) : '',
            'd_c_4_total' => (string)($Ph + $Pf), 'd_c_4_permis' => (string)max(0, $Ph + $Pf - 2), 'd_c_4_normaliens' => (string)max(0, $Ph + $Pf - 3), 'd_c_4_sans' => (string)min(2, $Ph + $Pf),
            'd_c_6_existe' => $k % 3 ? 'Oui' : 'Non', 'd_c_6_membres' => $k % 3 ? (string)(4 + $k % 3) : '', 'd_c_6_frequence' => ['Mensuelle', 'Trimestrielle', 'Hebdomadaire', 'Rarement'][$k % 4],
            'd_c_7_personnel' => 'Oui', 'd_c_7_appel' => 'Oui', 'd_c_7_dossiers' => $k % 2 ? 'À vérifier' : 'Oui', 'd_c_7_preparations' => $k % 3 ? 'Oui' : 'Non', 'd_c_7_pv' => $k % 2 ? 'Non' : 'Oui'];
        /* v93 : partie de l'ingénieur DEF (D à J) */
        $ig = ['d_d_1' => $k % 2 ? 'Terrain de l\'État ; titre consulté' : 'Terrain de la congrégation ; acte notarié', 'd_d_1_src' => 'Document vérifié',
            'd_d_2_1' => (string)(1500 + 120 * $k), 'd_d_2_2' => (string)(300 + 40 * $k), 'd_d_3' => (2 + $k % 3) . ' bâtiments ; état moyen ; construits vers ' . (1960 + 3 * $k),
            'd_d_4_1' => (string)(6 + $k), 'd_d_4_2' => (string)(4 + $k), 'd_d_4_3' => (string)(1 + $k % 3), 'd_d_7' => $k % 2 ? 'Citerne de 10 m³, fonctionnelle' : 'Pas de point d\'eau sur le site',
            'd_d_9' => $mil === 'Rural' ? 'Panneaux solaires et batteries' : 'Réseau EDH et groupe électrogène',
            'd_e_1_1' => (string)(2 + $k % 5), 'd_e_1_2' => (string)(1 + $k % 4), 'd_e_5_operateur' => $mil === 'Rural' ? ($k % 2 ? 'Starlink' : 'Aucune connexion') : ($k % 2 ? 'Natcom' : 'Digicel'), 'd_e_5_stabilite' => $mil === 'Rural' ? ($k % 2 ? 'Stable' : '') : 'Moyenne',
            'd_f_1_1' => (string)(3 + $k % 4), 'd_f_1_2' => (string)($k % 3), 'd_f_4' => (string)(20 + 2 * $k),
            'd_g_1' => 'Oui', 'd_g_2' => $mil === 'Rural' ? 'Non' : 'Oui', 'd_g_3' => $k % 2 ? 'À vérifier' : 'Non', 'd_gx_1' => (string)(15 + $k), 'd_gx_2' => 'Lecture ; Mathématiques', 'd_gx_3' => 'Mixte',
            'd_h_1' => 'Oui', 'd_h_1_p' => 'Plan 2026-2028', 'd_h_2' => $k % 2 ? 'Oui' : 'Non',
            'd_i_1' => (string)(1 + $k % 3), 'd_i_2' => (string)(2 - $k % 2), 'd_i_3' => (string)($k % 3), 'd_i_4' => '2', 'd_i_5' => '1', 'd_i_6' => (string)(1 + $k % 2),
            'd_p1_action' => 'Réhabiliter ' . (2 + $k % 4) . ' salles', 'd_p1_resp' => 'DDE ' . $dep, 'd_p1_cout' => (string)(500000 * (1 + $k % 5)), 'd_p5' => ['Phase initiale', 'Renforcement', 'Travaux lourds'][$k % 3],
            'd_j_1' => 'Oui', 'd_j_2' => 'Oui', 'd_j_3' => $k % 2 ? 'Oui' : 'À vérifier'];
        $sPe = ['sig_ev_nom' => $pe === 'demo.peda1' ? 'Pédagogue Démo Un' : 'Pédagogue Démo Deux', 'sig_ev_date' => $AUJ, 'sig_ev_img' => $sp, 'sig_ev_signe_le' => date('d/m/Y à H:i')];
        $sA = ['d_a_1' => (string)(8 + $k), 'd_a_1_src' => 'Déclaré', 'd_a_2' => (string)(1 + $k % 4)];
        $D = null;
        if ($aDir) { $u = 'demo.dir' . substr($code, -3); compte($u, 'Directeur(trice) ' . $code, 'directeur', $P, $code); $D = connecter($u, $P); }
        $nDGS = 'DGS-DEMO-' . substr($code, -3); $nDEF = 'DEF-DEMO-' . substr($code, -3);
        $defNum = function () use ($code) { $f = fiche_code($code, 'DEF'); return $f['numero'] ?? null; };
        switch ($sc) {
        case 'complet': case 'dgs_fini_def_signe': case 'dgs_fini_def_cours': case 'signe_non_termine':
            $faire($D, $nDGS, 'DGS', $id + $eff + $sDir, 'directeur : DGS remplie et signée');
            if ($n = $defNum()) $faire($D, $n, 'DEF', $sA, 'directeur : section A de la DEF');
            $faire($C['demo.ing'], $nDGS, 'DGS', $inf, 'ingénieur : infrastructure');
            $faire($C[$ev], $nDGS, 'DGS', $evd + $sEv, 'évaluateur : sa partie + signature');
            if ($sc !== 'signe_non_termine') $faire($C[$ev], $nDGS, 'DGS', ['cloture' => '1'], 'évaluateur : « Terminer la fiche »');
            if (($n = $defNum()) && $sc !== 'signe_non_termine') {
                $faire($C[$pe], $n, 'DEF', $pd + ($sc === 'dgs_fini_def_cours' ? [] : $sPe), $sc === 'dgs_fini_def_cours' ? 'pédagogue : diagnostic commencé (sans signer)' : 'pédagogue : diagnostic + signature');
                $faire($C['demo.ingdef'], $n, 'DEF', $sc === 'dgs_fini_def_cours' ? array_slice($ig, 0, 8, true) : $ig, 'ingénieur DEF : sections D à J');
                if ($sc === 'complet') $faire($C[$pe], $n, 'DEF', ['cloture' => '1'], 'pédagogue : « Terminer la fiche »');
            }
            break;
        case 'directeur_seul':
            $faire($D, $nDGS, 'DGS', $id + $eff + $sDir, 'directeur : DGS remplie et signée');
            if ($n = $defNum()) $faire($D, $n, 'DEF', $sA, 'directeur : section A de la DEF');
            break;
        case 'sans_directeur':
            $faire($C[$ev], $nDGS, 'DGS', $id + $eff + $evd + $sEv, 'évaluateur : fiche créée, remplie, signée');
            $faire($C['demo.ing'], $nDGS, 'DGS', $inf, 'ingénieur : infrastructure');
            $faire($C[$ev], $nDGS, 'DGS', ['cloture' => '1'], 'évaluateur : « Terminer » (attendu : refusé, pas de directeur)', false);
            $faire($C[$pe], $nDEF, 'DEF', ['code_ecole' => $code, 'nom_etab' => $nom, 'departement' => $dep, 'commune' => $com] + $pd, 'pédagogue : DEF créée (sans signer)');
            $faire($C['demo.ingdef'], $nDEF, 'DEF', $ig, 'ingénieur DEF : sections D à J');
            break;
        case 'directeur_non_signe':
            $faire($D, $nDGS, 'DGS', $id + $eff, 'directeur : DGS remplie, pas signée');
            $faire($C[$ev], $nDGS, 'DGS', ['niv_interv' => $niv, 'rem_env' => 'Visite commencée.'], 'évaluateur : saisie commencée');
            break;
        case 'def_avant_dgs':
            $faire($D, $nDGS, 'DGS', $id + $eff + $sDir, 'directeur : DGS remplie et signée');
            if ($n = $defNum()) { $faire($D, $n, 'DEF', $sA, 'directeur : section A de la DEF'); $faire($C[$pe], $n, 'DEF', $pd + $sPe, 'pédagogue : diagnostic + signature (pas terminé)'); $faire($C['demo.ingdef'], $n, 'DEF', $ig, 'ingénieur DEF : sections D à J'); }
            break;
        case 'identification':
            $faire($A, $nDGS, 'DGS', $id, 'administrateur : identification de l\'école');
            break;
        case 'fin_refusee':
            $faire($D, $nDGS, 'DGS', $id + $eff, 'directeur : DGS remplie, pas signée');
            $faire($C[$ev], $nDGS, 'DGS', $evd + $sEv, 'évaluateur : sa partie + signature');
            $faire($C[$ev], $nDGS, 'DGS', ['cloture' => '1'], 'évaluateur : « Terminer » (attendu : refusé)', false);
            break;
        }
        $fg = fiche_code($code, 'DGS'); $fd = fiche_code($code, 'DEF');
        $journal[] = '  → DGS : ' . ($fg['statut'] ?? 'aucune fiche') . '   |   DEF : ' . ($fd['statut'] ?? 'aucune fiche') . "\n";
    }
    $L = ['ÉCOLES DE DÉMONSTRATION - préparées le ' . date('d/m/Y à H:i'), '',
        'Comptes (mot de passe : celui que vous venez de saisir) : demo.eval1, demo.eval2 (évaluateurs), demo.ing (ingénieur DGS),',
        'demo.peda1, demo.peda2 (pédagogues), demo.ingdef (ingénieur DEF), et un directeur par école : demo.dir301, demo.dir302... (ou le code de l\'école, ex. TST-301).', ''];
    foreach ($E as $code => $e) { $fg = fiche_code($code, 'DGS'); $fd = fiche_code($code, 'DEF');
        $pad = function ($x, $n) { return $x . str_repeat(' ', max(1, $n - mb_strlen($x))); };
        $L[] = $code . '  ' . $pad($e[0], 46) . $pad($e[3], 15) . $pad($e[4], 17) . 'DGS : ' . $pad($fg['statut'] ?? '-', 12) . 'DEF : ' . ($fd['statut'] ?? '-');
        $L[] = '         ' . $LIB[$e[8]] . ($e[7] ? '' : ' (pas de compte directeur)'); }
    $L[] = ''; $L[] = 'DÉTAIL DE CE QUI A ÉTÉ FAIT (✓ = résultat attendu ; « refusé » = la plateforme a bien appliqué la règle) :'; $L[] = '';
    $txt = implode("\n", array_merge($L, $journal)) . "\nPour tout retirer : outils\\TESTS_PLATEFORME.bat, choix 4 (nettoyer).\n";
    echo "\n", $txt;
    file_put_contents(__DIR__ . '/DEMO_ECOLES.txt', "\xEF\xBB\xBF" . str_replace("\n", "\r\n", $txt));
    echo "(Liste enregistrée dans outils\\DEMO_ECOLES.txt)\n";
}

/* ===================================================================== */
switch ($cmd) {
    case 'tester':
        tester();
        $res = sprintf("\nRÉSULTAT : %d contrôle(s) OK, %d FAILLE(S), %d point(s) À NOTER.", $NB['OK'], $NB['FAILLE'], $NB['A NOTER']);
        echo $res, "\n"; rapport($res);
        $f = __DIR__ . '/rapport_tests_' . date('Y-m-d_H-i') . '.txt';
        file_put_contents($f, "\xEF\xBB\xBF" . "Rapport des tests - plateforme DGS / DEF - " . date('d/m/Y H:i') . "\r\n" . str_replace("\n", "\r\n", implode("\n", $RAPPORT)) . "\r\n");
        echo "Rapport enregistré : $f\n";
        exit($NB['FAILLE'] ? 2 : 0);
    case 'preparer': preparer(); break;
    case 'demo': demo(); break;
    case 'nettoyer':
        [$a, $b] = nettoyer('TST-9%', 'essai.auto.%'); [$c, $d] = nettoyer('TST-2%', 'essai.%'); [$e, $f] = nettoyer('TST-3%', 'demo.%'); $c += $e; $d += $f;
        @unlink(__DIR__ . '/ECOLES_DE_TEST.txt'); @unlink(__DIR__ . '/DEMO_ECOLES.txt');
        echo "Nettoyage : " . ($a + $c) . " fiche(s) et " . ($b + $d) . " compte(s) de test retirés.\n"; break;
    default:
        echo "Utilisation : php outils/tests_plateforme.php tester | preparer | demo | nettoyer  [--url=http://localhost/dgs/] [--garder]\n";
}
