/* =====================================================================
   v106 : « Connexion SIGE (API) » (administrateur) - Gestion comptes → Connexion SIGE (API)
   - Simulateur de test (données fictives SIGE-001 à SIGE-012) ou vraie API SIGE ;
   - la clé API est gardée par le serveur (api/sige.local.php) et ne revient JAMAIS au navigateur ;
   - tester la connexion, chercher une école, importer toutes les écoles de SIGE.
   ===================================================================== */
(function () {
  'use strict';
  var API = (function () { var s = document.currentScript && document.currentScript.src; return s ? s.replace(/[^\/]*$/, '') + 'api/' : 'api/'; })();
  var C = null;
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var api = function (m, a, b, q) {
    return fetch(API + '?action=' + a + (q || ''), { method: m, credentials: 'same-origin', headers: { 'X-DGS': '1', 'Content-Type': 'application/json' }, body: b ? JSON.stringify(b) : undefined })
      .then(function (r) { return r.json().then(function (j) { if (!r.ok || j.erreur) throw new Error((j.erreur || ('Erreur ' + r.status)) + (j.detail ? ' — Détail : ' + j.detail : '')); return j; }); });
  };
  var css = document.createElement('style');
  css.textContent =
    '#sgc{position:fixed;inset:0;z-index:61;background:rgba(11,42,91,.55);display:none;overflow:auto;padding:18px}#sgc.on{display:block}' +
    '#sgc .P{max-width:880px;margin:0 auto;background:var(--bg,#F4F2EC);color:var(--ink,#0B2A5B);border-radius:14px;box-shadow:0 20px 50px rgba(0,0,0,.3);overflow:hidden}' +
    '#sgc .H{background:#0B2A5B;color:#FFFFFF;padding:16px 20px;display:flex;align-items:center;gap:12px;border-bottom:5px solid #C8102E}#sgc .H h2{margin:0;font-size:21px;flex:1}' +
    '#sgc .H button{all:unset;cursor:pointer;border:1.5px solid rgba(255,255,255,.6);border-radius:50%;width:36px;height:36px;display:inline-flex;align-items:center;justify-content:center;font-size:20px}' +
    '#sgc .B{padding:18px 20px 22px;display:grid;gap:14px}' +
    '#sgc .bx{background:var(--card,#FFFFFF);border:1px solid var(--line,rgba(11,42,91,.2));border-radius:12px;padding:14px 16px}#sgc .bx h3{margin:0 0 10px;font-size:16px}' +
    '#sgc .etat{display:flex;align-items:center;gap:10px;flex-wrap:wrap;font-size:14px}#sgc .pas{display:inline-block;border-radius:999px;padding:4px 12px;font-weight:700;color:#FFFFFF;background:#C8102E}#sgc .pas.ok{background:#1E8449}#sgc .pas.sim{background:#B35C00}' +
    '#sgc .modes{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:8px}' +
    '#sgc .modes label{border:1.5px solid var(--line,rgba(11,42,91,.3));border-radius:10px;padding:10px 12px;cursor:pointer;display:block;font-size:13px}' +
    '#sgc .modes label b{display:block;font-size:14.5px;margin-bottom:2px}#sgc .modes input{margin-right:6px}#sgc .modes label:has(input:checked){border-color:#0B2A5B;background:rgba(11,42,91,.07);outline:2px solid #0B2A5B}' +
    '#sgc .g2{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:10px 14px}' +
    '#sgc label.f{display:block;font-size:13px;font-weight:600}#sgc label.f input{display:block;width:100%;box-sizing:border-box;margin-top:4px;padding:9px 10px;border:1.5px solid var(--line,rgba(11,42,91,.3));border-radius:8px;font:inherit;font-size:14px;background:var(--card,#FFFFFF);color:inherit}' +
    '#sgc label.f small{display:block;font-weight:400;opacity:.75;margin-top:3px}' +
    '#sgc .act{display:flex;gap:10px;flex-wrap:wrap;align-items:center}' +
    '#sgc .act button{all:unset;cursor:pointer;border-radius:8px;padding:9px 16px;font-weight:700;font-size:14px;background:#0B2A5B;color:#FFFFFF}#sgc .act button.s{background:transparent;color:inherit;border:1.5px solid var(--line,rgba(11,42,91,.4))}' +
    '#sgc .act button[disabled]{opacity:.5;cursor:default}#sgc .act input{padding:9px 10px;border:1.5px solid var(--line,rgba(11,42,91,.3));border-radius:8px;font:inherit;font-size:14px;min-width:200px;background:var(--card,#FFFFFF);color:inherit}' +
    '#sgc .msg{font-size:13.5px;font-weight:600;padding:8px 10px;border-radius:8px;display:none;margin-top:10px}#sgc .msg.on{display:block}#sgc .msg.ok{background:rgba(30,132,73,.12);color:#1E8449}#sgc .msg.err{background:rgba(200,16,46,.1);color:#C8102E}' +
    '#sgc table{border-collapse:collapse;width:100%;font-size:13.5px;margin-top:10px}#sgc th,#sgc td{text-align:left;padding:6px 8px;border-bottom:1px solid var(--line,rgba(11,42,91,.15));vertical-align:top}#sgc th{width:38%;font-weight:600;opacity:.8}' +
    '#sgc .codes{font-family:ui-monospace,Consolas,monospace;font-weight:700;color:#C8102E}#sgc .note{font-size:12.5px;opacity:.8;margin:6px 0 0}#sgc ol{margin:6px 0 0;padding-left:20px;font-size:13.5px;line-height:1.55}';
  document.head.appendChild(css);

  function boite() {
    var m = document.getElementById('sgc'); if (m) return m;
    m = document.createElement('div'); m.id = 'sgc'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true'); m.setAttribute('aria-labelledby', 'sgcT');
    m.innerHTML = '<div class="P"><div class="H"><h2 id="sgcT">Connexion SIGE (API)</h2><button type="button" id="sgcX" aria-label="Fermer" title="Fermer">×</button></div><div class="B" id="sgcB"><p>Chargement…</p></div></div>';
    document.body.appendChild(m);
    m.addEventListener('click', function (e) { if (e.target === m) fermer(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && m.classList.contains('on')) fermer(); });
    m.querySelector('#sgcX').onclick = fermer;
    return m;
  }
  function fermer() { var m = document.getElementById('sgc'); if (m) m.classList.remove('on'); }
  function msg(id, t, ok) { var e = document.getElementById(id); e.textContent = t; e.className = 'msg on ' + (ok ? 'ok' : 'err'); }
  function $(id) { return document.getElementById(id); }

  var LIB = { code_ecole: 'Code de l\'école', nom_etab: 'Nom de l\'établissement', departement: 'Département', commune: 'Commune', section_communale: 'Section communale',
    adresse: 'Adresse', district: 'District scolaire', milieu: 'Milieu', annee_fondation: 'Année de fondation', vacation: 'Mode de fonctionnement', secteur: 'Secteur',
    type_etab: 'Type d\'établissement', niv_scol: 'Niveaux', dir_nom: 'Directeur ou directrice', dir_tel: 'Téléphone du directeur', insp_nom: 'Inspecteur de zone', insp_tel: 'Téléphone de l\'inspecteur' };

  function dessiner() {
    var B = $('sgcB'), mode = C.mode || '';
    var mo = function (v, t, s) { return '<label><input type="radio" name="sgMode" value="' + v + '"' + (mode === v ? ' checked' : '') + '><b>' + t + '</b>' + s + '</label>'; };
    var etat = !C.actif ? '<span class="pas">Connexion SIGE désactivée</span>'
      : (mode === 'simulateur' ? '<span class="pas sim">SIMULATEUR DE TEST actif (données fictives)</span>' : '<span class="pas ok">Connexion à la vraie API SIGE ACTIVE</span>');
    B.innerHTML =
      '<div class="bx"><div class="etat">État : ' + etat + (C.a_cle ? '<span>clé API : •••• ' + esc(C.cle_fin) + '</span>' : '') + '</div>' +
      (!C.modifiable ? '<p class="msg on err">Le serveur ne peut pas écrire dans le dossier api : les réglages ne pourront pas être enregistrés d\'ici. Remplissez le bloc « sige » de api/config.php.</p>' : '') +
      '<ol><li>Quand un <b>directeur crée son compte</b>, le code de son école est vérifié dans SIGE ; ses informations et son e-mail viennent de SIGE.</li>' +
      '<li>Quand un <b>évaluateur ou un pédagogue</b> tape le code de l\'école dans une nouvelle fiche, les informations générales se remplissent toutes seules.</li>' +
      '<li>L\'administrateur peut <b>importer toutes les écoles</b> de SIGE d\'un coup.</li></ol></div>' +
      '<div class="bx"><h3>1. Mode de connexion</h3><div class="modes">' +
      mo('', 'Désactivé', 'La plateforme n\'utilise pas SIGE.') +
      mo('simulateur', 'Simulateur de test', 'Pour tester avant l\'arrivée de l\'API : 12 écoles fictives SIGE-001 à SIGE-012. La clé est créée toute seule.') +
      mo('reel', 'Vraie API SIGE', 'Adresse et clé API données par l\'équipe SIGE du Ministère.') + '</div>' +
      '<div class="g2" id="sgReel" style="margin-top:12px"><label class="f">Adresse (URL) de l\'API SIGE<input type="url" id="sgUrl" placeholder="https://sige.menfp.gouv.ht/api/" value="' + esc(C.url) + '">' +
      '<small id="sgUrlAide"></small></label>' +
      '<label class="f">Clé API<input type="password" id="sgCle" autocomplete="off" placeholder="' + (C.a_cle ? 'Laisser vide pour garder la clé enregistrée' : 'Collez la clé donnée par l\'équipe SIGE') + '">' +
      '<small>La clé reste sur le serveur : elle n\'est jamais affichée ni envoyée ailleurs. Ne l\'envoyez jamais par message.</small></label></div>' +
      '<div class="act" style="margin-top:12px"><button type="button" id="sgSave">Enregistrer</button><button type="button" class="s" id="sgTest">Tester la connexion</button>' +
      '<button type="button" class="s" id="sgNouv" title="Simulateur : remplace la clé de test">Nouvelle clé de test</button></div><div class="msg" id="sgMsg"></div></div>' +
      '<div class="bx"><h3>2. Chercher une école dans SIGE</h3><div class="act"><input type="text" id="sgCode" placeholder="Code de l\'école, ex. SIGE-001" aria-label="Code de l\'école">' +
      '<button type="button" id="sgCh">Chercher</button></div><div class="msg" id="sgMsg2"></div><div id="sgRes"></div>' +
      (mode === 'simulateur' ? '<p class="note">Codes du simulateur : <span class="codes">SIGE-001</span> à <span class="codes">SIGE-012</span> (e-mails fictifs @example.com : utilisez l\'e-mail en « Mode essai »).</p>' : '') + '</div>' +
      '<div class="bx"><h3>3. Importer les écoles de SIGE</h3><p class="note" style="margin-top:0">Chaque école est enregistrée dans la plateforme avec ses informations générales et le contact du directeur. Les fiches déjà commencées sont seulement complétées (cases vides) ; les fiches terminées ne sont pas touchées.</p>' +
      '<div class="act" style="margin-top:10px"><button type="button" id="sgImp">Importer toutes les écoles</button></div><div class="msg" id="sgMsg3"></div></div>';
    var maj = function () {
      var m = (document.querySelector('input[name="sgMode"]:checked') || {}).value || '';
      $('sgReel').style.display = m === '' ? 'none' : '';
      $('sgCle').closest('label').style.display = m === 'simulateur' ? 'none' : '';
      $('sgNouv').style.display = m === 'simulateur' ? '' : 'none';
      $('sgUrlAide').textContent = m === 'simulateur' ? 'Laisser vide : le simulateur de la plateforme est utilisé (' + C.url_auto + ').' : 'Donnée par l\'équipe SIGE (https://…).';
      $('sgUrl').placeholder = m === 'simulateur' ? C.url_auto : 'https://sige.menfp.gouv.ht/api/';
    };
    Array.prototype.forEach.call(document.querySelectorAll('input[name="sgMode"]'), function (r) { r.onchange = maj; }); maj();
    var enreg = function (nouv) {
      var m = (document.querySelector('input[name="sgMode"]:checked') || {}).value || '';
      return api('POST', 'sige_config', { mode: m, url: $('sgUrl').value.trim(), cle_api: m === 'reel' ? $('sgCle').value.trim() : '', nouvelle_cle: nouv ? 1 : 0 });
    };
    $('sgSave').onclick = function () {
      var b = this; b.disabled = true;
      enreg(false).then(function () { return charger(); }).then(function () { msg('sgMsg', 'Enregistré.', true); })
        .catch(function (x) { msg('sgMsg', x.message, false); }).then(function () { b.disabled = false; });
    };
    $('sgNouv').onclick = function () {
      var b = this; b.disabled = true;
      enreg(true).then(function () { return charger(); }).then(function () { msg('sgMsg', 'Nouvelle clé de test créée.', true); })
        .catch(function (x) { msg('sgMsg', x.message, false); }).then(function () { b.disabled = false; });
    };
    $('sgTest').onclick = function () {
      var b = this; b.disabled = true; msg('sgMsg', 'Connexion à SIGE…', true);
      api('POST', 'sige_test', {}).then(function (j) {
        msg('sgMsg', 'Connexion réussie : ' + j.systeme + (j.version ? ' v' + j.version : '') + (j.nb_ecoles != null ? ' · ' + j.nb_ecoles + ' école(s)' : '') + ' · ' + j.ms + ' ms', true);
      }).catch(function (x) { msg('sgMsg', x.message, false); }).then(function () { b.disabled = false; });
    };
    var chercher = function () {
      var c = $('sgCode').value.trim(); if (!c) return; $('sgRes').innerHTML = ''; msg('sgMsg2', 'Recherche dans SIGE…', true);
      api('GET', 'sige_ecole', null, '&code=' + encodeURIComponent(c)).then(function (j) {
        if (!j.actif) return msg('sgMsg2', 'La connexion SIGE est désactivée : choisissez un mode puis « Enregistrer ».', false);
        if (j.panne) return msg('sgMsg2', j.panne, false);
        if (!j.trouve) return msg('sgMsg2', 'Aucune école avec ce code dans SIGE.', false);
        msg('sgMsg2', 'École trouvée dans SIGE.', true);
        var f = j.fiche || {}, h = '<table>';
        Object.keys(LIB).forEach(function (k) { if (f[k]) h += '<tr><th>' + LIB[k] + '</th><td data-notr>' + esc(f[k]) + '</td></tr>'; });
        if (j.directeur_email) h += '<tr><th>E-mail du directeur (code de confirmation)</th><td data-notr>' + esc(j.directeur_email) + '</td></tr>';
        $('sgRes').innerHTML = h + '</table>';
      }).catch(function (x) { msg('sgMsg2', x.message, false); });
    };
    $('sgCh').onclick = chercher; $('sgCode').onkeydown = function (e) { if (e.key === 'Enter') chercher(); };
    $('sgImp').onclick = function () {
      var b = this; b.disabled = true; var cr = 0, co = 0, er = 0;
      var page = function (p) {
        msg('sgMsg3', 'Import en cours… (page ' + p + ')', true);
        return api('POST', 'sige_importer', { page: p }).then(function (j) {
          cr += j.creees; co += j.completees; er += j.erreurs;
          if (j.suite && p < 500) return page(p + 1);
          msg('sgMsg3', 'Import terminé : ' + cr + ' école(s) ajoutée(s), ' + co + ' déjà enregistrée(s) (cases vides complétées)' + (er ? ', ' + er + ' erreur(s)' : '') + '.', !er);
        });
      };
      page(1).catch(function (x) { msg('sgMsg3', x.message, false); }).then(function () { b.disabled = false; });
    };
  }
  function charger() { return api('GET', 'sige_config').then(function (j) { C = j; dessiner(); }); }
  function ouvrir() {
    var m = boite(); m.classList.add('on'); $('sgcB').innerHTML = '<p>Chargement…</p>';
    charger().catch(function (x) { $('sgcB').innerHTML = '<p class="msg on err">' + esc(x.message) + '</p>'; });
  }
  window.DGS_SIGE = { ouvrir: ouvrir };
})();
