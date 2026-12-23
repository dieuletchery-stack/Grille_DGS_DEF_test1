<?php
/* Moteur du simulateur SIGE (v106) : utilisé par sige_simulateur/index.php (requêtes HTTP)
   et, si l'appel HTTP vers le serveur lui-même est impossible, directement par api/index.php.
   Renvoie [code HTTP, tableau JSON]. Données FICTIVES : ecoles.json. */
function sige_simulateur_repondre(array $get, string $cle, array $cfg): array {
    if (($cfg['mode'] ?? '') !== 'simulateur') return [403, ['ok' => false, 'erreur' => 'simulateur_desactive',
        'message' => "Le simulateur SIGE est désactivé. Administrateur : Gestion comptes → « Connexion SIGE (API) » → « Simulateur de test »."]];
    $attendue = (string)($cfg['cle_api'] ?? '');
    if ($attendue === '' || $cle === '' || !hash_equals($attendue, $cle)) return [401, ['ok' => false, 'erreur' => 'cle_invalide', 'message' => 'Clé API absente ou incorrecte.']];
    $data = json_decode((string)@file_get_contents(__DIR__ . '/ecoles.json'), true);
    $E = is_array($data['ecoles'] ?? null) ? $data['ecoles'] : [];
    $norm = function ($c) { return strtolower(preg_replace('/\s+/', '', (string)$c)); };
    switch ((string)($get['action'] ?? 'ping')) {
        case 'ping':
            return [200, ['ok' => true, 'systeme' => 'SIGE (simulateur de test)', 'version' => '1.0', 'nb_ecoles' => count($E), 'date' => date('c')]];
        case 'ecole':
            $c = $norm($get['code'] ?? '');
            if ($c === '') return [400, ['ok' => false, 'erreur' => 'code_manquant', 'message' => 'Paramètre « code » obligatoire.']];
            foreach ($E as $e) if ($norm($e['code_ecole'] ?? '') === $c) return [200, ['ok' => true, 'ecole' => $e]];
            return [404, ['ok' => false, 'erreur' => 'introuvable', 'message' => 'Aucune école avec ce code dans SIGE.']];
        case 'ecoles':
            $dep = trim((string)($get['departement'] ?? ''));
            $L = array_values(array_filter($E, function ($e) use ($dep) { return $dep === '' || strcasecmp((string)($e['departement'] ?? ''), $dep) === 0; }));
            $pp = max(1, min(200, (int)($get['par_page'] ?? 50))); $p = max(1, (int)($get['page'] ?? 1));
            return [200, ['ok' => true, 'total' => count($L), 'page' => $p, 'par_page' => $pp, 'ecoles' => array_slice($L, ($p - 1) * $pp, $pp)]];
        default:
            return [400, ['ok' => false, 'erreur' => 'action_inconnue', 'message' => 'Actions : ping, ecole, ecoles.']];
    }
}
