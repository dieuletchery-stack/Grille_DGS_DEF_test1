/* =====================================================================
   RAPPORT GÉNÉRAL DGS + DEF (administrateur) - v67
   Utilisé par index.html (grille DGS) et def.html (grille DEF).
   - Afficher : le rapport s'affiche dans une fenêtre de la page ;
   - Voir en PDF : le même rapport en PDF (nouvel onglet) ;
   - Imprimer : impression directe du rapport affiché.
   Filtres : grilles (DGS + DEF, DGS, DEF), département, période (date de dernière modification).
   Les données viennent de l'API (fiches DGS et DEF) : le serveur n'autorise que l'administrateur
   à lire les deux grilles.
   ===================================================================== */
(function () {
  'use strict';
  var DEPTS = ['Artibonite', 'Centre', "Grand'Anse", 'Nippes', 'Nord', 'Nord-Est', 'Nord-Ouest', 'Ouest', 'Sud', 'Sud-Est'];
  var AUTRE = 'Autre (à préciser)';
  var NOTES = [['I.1', 'Locaux et infrastructure / possibilité d\'extension'], ['I.2', 'Ressources humaines et conseillers pédagogiques'],
    ['I.3', 'Matériel pédagogique et numérique'], ['I.4', 'Couverture et organisation des écoles associées'],
    ['I.5', 'Capacité d\'encadrement et de formation hybride'], ['I.6', 'Gestion, données et maintenance']];
  var AVIS = ['Phase initiale', 'Renforcement', 'Travaux lourds'];
  var PIECES = [['J.1', 'Photographies géolocalisées des bâtiments et des salles'], ['J.2', 'Liste du personnel et pièces de qualification'],
    ['J.3', 'Plan du site et preuves de disponibilité du terrain'], ['J.4', 'Inventaire du matériel et état de fonctionnement'],
    ['J.5', 'Liste et carte des écoles associées'], ['J.6', 'Derniers résultats d\'apprentissage'], ['J.7', 'Estimation des besoins et travaux prioritaires']];
  var nomQ = function (c) { return 'd_' + c.toLowerCase().replace(/\./g, '_'); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var commune = function (d) { return d.commune === AUTRE ? d.commune_autre : d.commune; };
  var section = function (d) { return /^Autre/.test(d.section_communale || '') ? d.section_autre : d.section_communale; };
  /* filtre « Section communale » : « section » si une commune est choisie, sinon « commune||section » (deux communes peuvent avoir une section du même nom) */
  var secFiltre = function (f) { if (!f.sec) return null; var i = f.sec.indexOf('||'); return i >= 0 ? { com: f.sec.slice(0, i), sec: f.sec.slice(i + 2) } : { com: f.com, sec: f.sec }; };
  var secLib = function (f) { var x = secFiltre(f); return x ? x.sec + (f.com ? '' : ' (' + x.com + ')') : ''; };
  var nf = function (x) { return x == null ? '-' : x.toLocaleString('fr-FR', { minimumFractionDigits: 1, maximumFractionDigits: 1 }); };
  var dt = function (ts) { try { return new Date(ts).toLocaleDateString('fr-FR'); } catch (e) { return ''; } };
  var jourISO = function (d) { var z = function (n) { return String(n).padStart(2, '0'); }; return d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate()); };
  var parTexte = function (a, b) { return String(a || '').localeCompare(String(b || ''), 'fr'); };

  /* ---------- styles et fenêtre ---------- */
  var CSS = '#rgW{position:fixed;inset:0;z-index:80;background:rgba(11,42,91,.55);display:flex;align-items:flex-start;justify-content:center;padding:24px 12px;overflow:auto}'
    + '#rgW[hidden]{display:none}'
    + '#rgW .rgB{background:#FFFFFF;border-radius:14px;width:min(1100px,100%);box-shadow:0 20px 60px rgba(0,0,0,.3);color:#0B2A5B}'
    + '#rgW .rgH{position:sticky;top:0;z-index:2;display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between;padding:14px 18px;background:#0B2A5B;color:#FFFFFF;border-radius:14px 14px 0 0}'
    + '#rgW .rgH h2{margin:0;font-size:18px;color:#FFFFFF}'
    + '#rgW .rgH .rgA{display:flex;gap:8px;flex-wrap:wrap}'
    + '#rgW .rgH button{min-height:38px;padding:0 14px;border-radius:8px;border:1px solid #FFFFFF;background:transparent;color:#FFFFFF;font:600 14px "Hanken Grotesk",sans-serif;cursor:pointer}'
    + '#rgW .rgH button.pri{background:#FFFFFF;color:#0B2A5B}'
    + '#rgW .rgH button.rx{width:38px;padding:0;font-size:20px}'
    + '#rgW .rgH button:disabled{opacity:.5;cursor:wait}'
    + '#rgW .rgF{display:flex;flex-wrap:wrap;gap:10px 14px;align-items:flex-end;padding:12px 18px;background:#F4F2EC;border-bottom:1px solid rgba(11,42,91,.15)}'
    + '#rgW .rgF label{display:flex;flex-direction:column;gap:4px;font-size:12.5px;font-weight:700}'
    + '#rgW .rgF select,#rgW .rgF input{min-height:38px;padding:6px 10px;border:1px solid rgba(11,42,91,.35);border-radius:8px;background:#FFFFFF;font-size:14px;color:#0B2A5B}'
    + '#rgW .rgF button{min-height:38px;padding:0 14px;border-radius:8px;border:1px solid #0B2A5B;background:#0B2A5B;color:#FFFFFF;font:600 14px "Hanken Grotesk",sans-serif;cursor:pointer}'
    + '#rgW .rgI{align-self:center;font-size:12.5px;color:rgba(11,42,91,.75);max-width:260px}'
    + '#rgW .rgC{padding:18px 22px 26px}'
    + '.rg h1{font-size:19px;color:#C8102E;text-align:center;margin:4px 0 2px}'
    + '.rg .rgS{text-align:center;font-size:12.5px;margin:0 0 14px;color:#0B2A5B}'
    + '.rg .rgEnt{display:flex;gap:14px;align-items:center;border-bottom:3px solid #C8102E;padding-bottom:10px;margin-bottom:10px}'
    + '.rg .rgEnt img{width:58px;height:58px;border-radius:50%;object-fit:cover}'
    + '.rg .rgEnt b{display:block;font-size:13px}'
    + '.rg h3{font-size:15.5px;margin:20px 0 8px;color:#0B2A5B;break-after:avoid}'
    + '.rg h2.rgP{font-size:15px;margin:26px 0 6px;padding:9px 12px;background:#0B2A5B;color:#FFFFFF;border-bottom:4px solid #C8102E;border-radius:6px;break-after:avoid;letter-spacing:.02em}'
    + '@media print{.rg h2.rgP{break-before:page;-webkit-print-color-adjust:exact;print-color-adjust:exact}.rg h2.rgP:first-of-type{break-before:auto}}'
    + '.rg table{width:100%;border-collapse:collapse;font-size:13px;margin-bottom:6px}'
    + '.rg th{background:#0B2A5B;color:#FFFFFF;text-align:left;padding:6px 8px;font-weight:700}'
    + '.rg td{border:1px solid rgba(11,42,91,.2);padding:5px 8px;vertical-align:top}'
    + '.rg tr.tot td{font-weight:700;background:#F4F2EC}'
    + '.rg td.n{text-align:right;white-space:nowrap}'
    + '.rg .et{display:inline-block;padding:2px 8px;border-radius:12px;font-size:12px;font-weight:700;white-space:nowrap}'
    + '.rg .et.ok{background:#0B2A5B;color:#FFFFFF}.rg .et.mi{background:#F4F2EC;color:#0B2A5B;border:1px solid #0B2A5B}.rg .et.no{background:#C8102E;color:#FFFFFF}'
    + '.rg .kp{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;margin:6px 0 4px}'
    + '.rg .kp div{background:#F4F2EC;border-left:5px solid #0B2A5B;border-radius:8px;padding:9px 12px}'
    + '.rg .kp div.r{border-left-color:#C8102E}'
    + '.rg .kp b{display:block;font-size:22px}.rg .kp span{font-size:12.5px}'
    + '.rg .nc{border:1px solid #C8102E;border-left:5px solid #C8102E;border-radius:8px;padding:9px 12px;font-size:13.5px;margin:4px 0}'
    + '.rg .nc b{color:#C8102E}'
    + '.rg .vide{font-style:italic;color:rgba(11,42,91,.7);font-size:13px}'
    + '.rg .note{font-size:11.5px;font-style:italic;color:rgba(11,42,91,.75)}'
    + '.rg .pied{margin-top:20px;font-size:11.5px;color:rgba(11,42,91,.7);text-align:center;border-top:1px solid rgba(11,42,91,.15);padding-top:8px}'
    + '#rgW .rgL{padding:40px;text-align:center;font-weight:700}';
  var st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  var W = document.createElement('div'); W.id = 'rgW'; W.hidden = true; W.setAttribute('role', 'dialog'); W.setAttribute('aria-modal', 'true'); W.setAttribute('aria-labelledby', 'rgT');
  W.innerHTML = '<div class="rgB"><div class="rgH"><h2 id="rgT">Rapport général des fiches</h2><div class="rgA">'
    + '<button type="button" class="pri" id="rgPdf" title="Voir le rapport détaillé en PDF (nouvel onglet) : imprimer ou enregistrer depuis cet onglet">Voir détails PDF</button>'
    + '<button type="button" class="pri" id="rgFi" title="La fiche complète de chaque école choisie (toutes les réponses, signatures comprises), comme l\'export PDF des évaluateurs">Imprimer les fiches complètes</button>'
    + '<button type="button" class="rx" id="rgX" title="Fermer le rapport" aria-label="Fermer le rapport">×</button></div></div>'
    + '<div class="rgF"><label>Grilles<select id="rgG"><option value="TOUT">DGS + DEF</option><option value="DGS">DGS seulement</option><option value="DEF">DEF seulement</option></select></label>'
    + '<label>Département<select id="rgD"><option value="">Tous les départements</option>' + DEPTS.map(function (d) { return '<option>' + esc(d) + '</option>'; }).join('') + '</select></label>'
    + '<label>Commune<select id="rgCo"><option value="">Toutes les communes</option></select></label>'
    + '<label>Section communale<select id="rgSe"><option value="">Toutes les sections</option></select></label>'
    + '<label>Du (modifiée le)<input type="date" id="rgDu"></label><label>Au<input type="date" id="rgAu"></label>'
    + '<span class="rgI" id="rgI"></span></div>'
    + '<div class="rgC" id="rgC"></div></div>';
  document.body.appendChild(W);
  var $ = function (id) { return document.getElementById(id); };

  /* ---------- données ---------- */
  var DATA = { DGS: [], DEF: [] }, ETAT = null, retour = null, HIST = null;
  var lire = function (g) {
    return fetch('api/?action=fiches&grille=' + g, { credentials: 'same-origin', headers: { 'X-DGS': '1' } })
      .then(function (r) { return r.json().then(function (j) { if (!j.ok) throw new Error(j.erreur || 'Lecture impossible'); return j.fiches || []; }); });
  };
  var filtrer = function (L, f) {
    var du = f.du ? new Date(f.du + 'T00:00:00').getTime() : null, au = f.au ? new Date(f.au + 'T23:59:59').getTime() : null, sf = secFiltre(f);
    return L.filter(function (r) { var d = r.data || {}; return (!f.dep || d.departement === f.dep) && (!f.com || commune(d) === f.com) && (!sf || (section(d) === sf.sec && (!sf.com || commune(d) === sf.com))) && (du == null || r.ts >= du) && (au == null || r.ts <= au); });
  };
  var stats = function (L) {
    var dep = {}; DEPTS.forEach(function (d) { dep[d] = { t: 0, f: 0 }; }); var sans = 0;
    L.forEach(function (r) { var d = (r.data || {}).departement; if (!dep[d]) { sans++; return; } dep[d].t++; if (r.statut === 'Terminée') dep[d].f++; });
    var f = L.filter(function (r) { return r.statut === 'Terminée'; }).length, w = L.filter(function (r) { return r.statut === 'En attente'; }).length;
    return { t: L.length, f: f, w: w, br: L.length - f - w, b: L.length - f, dep: dep, sans: sans, couverts: DEPTS.filter(function (d) { return dep[d].t; }) };
  };
  var calculer = function (f) {
    var avec = function (g) { return f.grille === 'TOUT' || f.grille === g; };
    var dgs = avec('DGS') ? filtrer(DATA.DGS, f) : null, def = avec('DEF') ? filtrer(DATA.DEF, f) : null;
    var R = { f: f, dgs: dgs, def: def, sDgs: dgs && stats(dgs), sDef: def && stats(def), depts: f.dep ? [f.dep] : DEPTS };
    if (def) {
      R.notes = NOTES.map(function (q) { var v = def.map(function (r) { return (r.data || {})[nomQ(q[0])]; }).filter(function (x) { return x !== '' && x != null; }).map(Number);
        return { c: q[0], l: q[1], n: v.length, m: v.length ? v.reduce(function (a, b) { return a + b; }, 0) / v.length : null }; });
      R.avis = AVIS.map(function (a) { return [a, def.filter(function (r) { return (r.data || {}).d_p5 === a; }).length]; });
      R.pieces = PIECES.map(function (q) { return [q[0], q[1], def.filter(function (r) { return (r.data || {})[nomQ(q[0])] === 'Oui'; }).length]; });
    }
    if (HIST) {   // v88 : connexions de la même période
      var du = f.du ? new Date(f.du + 'T00:00:00').getTime() : null, au = f.au ? new Date(f.au + 'T23:59:59').getTime() : null;
      var dans = function (x) { var t = new Date(String(x.date_connexion).replace(' ', 'T')).getTime(); return (du == null || t >= du) && (au == null || t <= au); };
      var J = (HIST.journal || []).filter(dans), role = {}, nomc = {};
      (HIST.utilisateurs || []).forEach(function (u) { role[u.u] = u.role; nomc[u.u] = u.nom_complet; });
      var RL = { admin: 'Administrateur', evaluateur: 'Évaluateur', dgs: 'Ingénieur DGS', directeur: 'Directeur', pedagogue: 'Pédagogue', ingdef: 'Ingénieur DEF' };
      var P = {};
      J.forEach(function (x) { var k = x.nom_saisi; if (!role[k]) return; P[k] = P[k] || { c: 0, e: 0, der: '' };
        if (x.type === 'connexion') { P[k].c++; if (String(x.date_connexion) > P[k].der) P[k].der = String(x.date_connexion); } if (x.type === 'echec') P[k].e++; });
      var ks = Object.keys(P).filter(function (k) { return P[k].c || P[k].e; }).sort(function (a, b) { return parTexte(P[b].der, P[a].der); });
      var fd = function (x) { if (!x) return '-'; var p = x.split(/[- :]/); return p[2] + '/' + p[1] + '/' + p[0] + ' ' + p[3] + ':' + p[4]; };
      R.cx = { n: J.filter(function (x) { return x.type === 'connexion'; }).length, echecs: J.filter(function (x) { return x.type === 'echec'; }).length,
        comptes: ks.filter(function (k) { return P[k].c; }).length, actifs: (HIST.stats || {}).comptes_actifs || 0,
        periode: f.du || f.au ? (f.du ? 'du ' + f.du.split('-').reverse().join('/') : 'depuis le début') + (f.au ? ' au ' + f.au.split('-').reverse().join('/') : '') : 'toutes les dates',
        parCompte: ks.map(function (k) { return [nomc[k] || k, k, RL[role[k]] || role[k], P[k].c, P[k].e, fd(P[k].der)]; }) };
    }
    return R;
  };
  var etatDep = function (R, d) {
    var a = R.sDgs ? R.sDgs.dep[d].t : null, b = R.sDef ? R.sDef.dep[d].t : null;
    if (a != null && b != null) return a && b ? ['ok', 'Commencé (DGS et DEF)'] : a ? ['mi', 'DGS seulement'] : b ? ['mi', 'DEF seulement'] : ['no', 'Pas encore commencé'];
    var x = a != null ? a : b; return x ? ['ok', 'Commencé'] : ['no', 'Pas encore commencé'];
  };
  var libFiltres = function (f) {
    var p = [f.grille === 'TOUT' ? 'Grilles DGS et DEF' : 'Grille ' + f.grille, f.dep ? 'Département : ' + f.dep : 'Tous les départements'];
    p.push(f.com ? 'Commune : ' + f.com : 'Toutes les communes');
    p.push(f.sec ? 'Section communale : ' + secLib(f) : 'Toutes les sections communales');
    if (f.du || f.au) p.push('Période : ' + (f.du ? 'du ' + f.du.split('-').reverse().join('/') : 'depuis le début') + (f.au ? ' au ' + f.au.split('-').reverse().join('/') : ' à aujourd\'hui'));
    else p.push('Toutes les dates');
    return p.join(' · ');
  };
  var titreCourt = function (f) { return f.grille === 'TOUT' ? 'Rapport général - fiches DGS et DEF' : f.grille === 'DGS' ? 'Rapport général - fiches DGS' : 'Rapport général - fiches DEF (EFACAP)'; };
  var titreRapport = function (f) { return f.grille === 'TOUT' ? 'RAPPORT GÉNÉRAL DES FICHES DGS ET DEF' : f.grille === 'DGS' ? 'RAPPORT GÉNÉRAL DES FICHES DGS' : 'RAPPORT GÉNÉRAL DES FICHES DEF (EFACAP)'; };

  /* ---------- sections du rapport (communes à l'écran, à l'impression et au PDF) ----------
     v100 : rapport organisé GRILLE PAR GRILLE : vue d'ensemble, puis PARTIE 1 - grille DGS, PARTIE 2 - grille DEF,
     puis les connexions. Chaque partie a ses chiffres, ses fiches école par école, ses départements et ses communes. */
  var sections = function (R) {
    var S = [], tous = R.f.grille === 'TOUT';
    var ok = function (d, k) { return String(d['sig_' + k + '_nom'] || '').trim() && String(d['sig_' + k + '_date'] || '').trim() && (k !== 'ev' || String(d.sig_ev_img || '').trim()) ? 'oui' : 'non'; };
    var etat = function (r) { return { etat: [r.statut === 'Terminée' ? 'ok' : r.statut === 'En attente' ? 'mi' : 'no', r.statut] }; };
    var tri = function (L) { return L.slice().sort(function (a, b) { var x = a.data || {}, y = b.data || {}; return parTexte(x.departement, y.departement) || parTexte(x.nom_etab, y.nom_etab); }); };
    var dgsPar = {}; (DATA.DGS || []).forEach(function (r) { var c = String((r.data || {}).code_ecole || '').toLowerCase().replace(/\s+/g, ''); if (c) dgsPar[c] = r.data || {}; });
    var NOMG = { DGS: 'GRILLE DGS - Évaluation des établissements scolaires (Direction du Génie Scolaire)', DEF: 'GRILLE DEF - Diagnostic initial des 101 écoles EFACAP (Direction de l\'Enseignement Fondamental)' };
    var np = 0;
    // vue d'ensemble (les deux grilles)
    if (tous) {
      S.push({ partie: 'VUE D\'ENSEMBLE - LES DEUX GRILLES' });
      var rows0 = [['Grille DGS (évaluation des établissements)', R.sDgs.t, R.sDgs.f, R.sDgs.w, R.sDgs.br, R.sDgs.couverts.length + ' / ' + R.depts.length],
                   ['Grille DEF (diagnostic EFACAP)', R.sDef.t, R.sDef.f, R.sDef.w, R.sDef.br, R.sDef.couverts.length + ' / ' + R.depts.length],
                   ['TOTAL', R.sDgs.t + R.sDef.t, R.sDgs.f + R.sDef.f, R.sDgs.w + R.sDef.w, R.sDgs.br + R.sDef.br, DEPTS.filter(function (d) { return R.depts.indexOf(d) >= 0 && (R.sDgs.dep[d].t || R.sDef.dep[d].t); }).length + ' / ' + R.depts.length]];
      S.push({ t: 'Chiffres clés des deux grilles', head: ['Grille', 'Fiches', 'Terminées', 'En attente', 'Brouillons', 'Départements commencés'], rows: rows0, num: [1, 2, 3, 4], tot: true });
      S.push({ t: 'Départements qui n\'ont commencé aucune des deux grilles', liste: [['Aucune des deux grilles', R.depts.filter(function (d) { return !R.sDgs.dep[d].t && !R.sDef.dep[d].t; })]] });
    }
    ['DGS', 'DEF'].forEach(function (g) {
      var st = g === 'DGS' ? R.sDgs : R.sDef, L = g === 'DGS' ? R.dgs : R.def; if (!st) return;
      var P = ++np, k = 0, T = function (t) { return P + '.' + (++k) + ' ' + t; };
      S.push({ partie: 'PARTIE ' + P + ' - ' + NOMG[g] });
      // chiffres clés de la grille
      S.push({ t: T('Chiffres clés - grille ' + g), head: ['Indicateur', 'Nombre'], num: [1], rows: [
        ['Fiches enregistrées', st.t], ['Fiches terminées', st.f + (st.t ? ' (' + Math.round(st.f * 100 / st.t) + ' %)' : '')], ['Fiches en attente (le directeur a signé)', st.w], ['Brouillons à compléter', st.br],
        ['Départements commencés', st.couverts.length + ' / ' + R.depts.length]].concat(st.sans ? [['Fiches sans département', st.sans]] : []) });
      // fiches école par école
      var head = g === 'DGS' ? ['École (code)', 'Type / secteur', 'Commune, département', 'Élèves', 'Évaluateur', 'Signé dir. / éval.', 'Modifiée le', 'Statut']
                             : ['École (code)', 'Code de la fiche (0.1)', 'Commune, département', 'Élèves', 'Pédagogue', 'Signé dir. / pédag.', 'Modifiée le', 'Statut'];
      S.push({ t: T('Fiches ' + g + ', école par école (' + L.length + ')'), head: head, petit: 1, num: [3], vide: 'Aucune fiche ' + g + ' pour ces filtres.',
        rows: tri(L).map(function (r) { var d = r.data || {}, dg = g === 'DGS' ? d : (dgsPar[String(d.code_ecole || '').toLowerCase().replace(/\s+/g, '')] || d);
          var el = (+dg.eff_el_g || 0) + (+dg.eff_el_f || 0);
          return [(d.nom_etab || '(sans nom)') + (d.code_ecole ? ' (' + d.code_ecole + ')' : ''), g === 'DGS' ? ([d.type_etab, d.secteur].filter(Boolean).join(' / ') || '-') : (d.d_0_1 || '-'),
            [commune(d), d.departement].filter(Boolean).join(', ') || '-', el ? String(el) : '-', d.sig_ev_nom || '-', ok(d, 'dir') + ' / ' + ok(d, 'ev'), dt(r.ts), etat(r)]; }),
        note: g === 'DGS' ? '« Terminée » = toutes les règles respectées, les deux signatures (celle de l\'évaluateur dessinée) et « Terminer la fiche » cliqué. « En attente » = le directeur a signé. Pour chaque fiche en entier, utilisez « Imprimer les fiches complètes ».'
                          : '« Terminée » = parties du pédagogue et de l\'ingénieur DEF remplies, les deux signatures (celle du pédagogue dessinée) et « Terminer la fiche » cliqué. « En attente » = le directeur a signé.' });
      // par département
      var rowsD = R.depts.map(function (d) { var x = st.dep[d], w = L.filter(function (r) { return (r.data || {}).departement === d && r.statut === 'En attente'; }).length;
        return [d, x.t, x.f, w, x.t - x.f - w, { etat: x.t ? (x.f === x.t ? ['ok', 'Toutes terminées'] : ['mi', 'En cours']) : ['no', 'Pas encore commencé'] }]; });
      if (!R.f.dep) rowsD.push(['TOTAL', st.t - st.sans, DEPTS.reduce(function (a, d) { return a + st.dep[d].f; }, 0), '', '', '']);
      S.push({ t: T('Fiches ' + g + ' par département'), head: ['Département', 'Fiches', 'Terminées', 'En attente', 'Brouillons', 'État'], rows: rowsD, num: [1, 2, 3, 4], tot: !R.f.dep });
      S.push({ t: T('Départements qui n\'ont pas encore commencé la grille ' + g), liste: [['Grille ' + g, R.depts.filter(function (d) { return !st.dep[d].t; })]] });
      // par commune et section communale
      var CS = {};
      L.forEach(function (r) { var d = r.data || {}, kk = [d.departement || '(sans département)', commune(d) || '(commune non renseignée)', section(d) || '(section non renseignée)'].join('||');
        if (!CS[kk]) CS[kk] = { n: 0, t: 0 }; CS[kk].n++; if (r.statut === 'Terminée') CS[kk].t++; });
      S.push({ t: T('Fiches ' + g + ' par commune et section communale'), head: ['Département', 'Commune', 'Section communale', 'Fiches', 'Terminées'], num: [3, 4], petit: 1, vide: 'Aucune fiche ' + g + ' pour ces filtres.',
        rows: Object.keys(CS).sort(function (a, b) { return parTexte(a, b); }).map(function (kk) { var x = kk.split('||'); return [x[0], x[1], x[2], CS[kk].n, CS[kk].t]; }) });
      if (g === 'DEF') {
        S.push({ t: T('Notes moyennes par domaine (0 = inexistant ; 1 = insuffisant ; 2 = partiel ; 3 = fonctionnel)'), head: ['Code', 'Domaine', 'Fiches notées', 'Moyenne'],
          rows: R.notes.map(function (x) { return [x.c, x.l, x.n, nf(x.m)]; }), num: [2, 3],
          note: 'Échelle indicative pour comparer les écarts ; ce n\'est ni une décision d\'accréditation ni un seuil national validé.' });
        var sansAvis = R.def.length - R.avis.reduce(function (a, x) { return a + x[1]; }, 0);
        S.push({ t: T('Avis technique (P5)'), head: ['Avis', 'Fiches'], rows: R.avis.concat([['Sans avis', sansAvis]]), num: [1] });
        S.push({ t: T('Pièces justificatives disponibles (réponse « Oui »)'), head: ['Code', 'Pièce', 'Fiches'], rows: R.pieces.map(function (x) { return [x[0], x[1], x[2] + ' / ' + R.def.length]; }), num: [2] });
        S.push({ t: T('Notes et avis par école (' + R.def.length + ')'), head: ['École', 'Code', 'Section / commune / département', 'Notes I.1-I.6', 'Avis P5', 'Statut'], petit: 1, vide: 'Aucune fiche DEF pour ces filtres.',
          rows: tri(R.def).map(function (r) { var d = r.data || {}; return [d.nom_etab || '(sans nom)', d.code_ecole || '-', [section(d), commune(d), d.departement].filter(Boolean).join(', ') || '-', NOTES.map(function (q) { var v = d[nomQ(q[0])]; return v === '' || v == null ? '-' : v; }).join(' '), d.d_p5 || '-', etat(r)]; }) });
      }
    });
    // connexions (toute l'application)
    if (R.cx) {
      var P = ++np;
      S.push({ partie: 'PARTIE ' + P + ' - CONNEXIONS À L\'APPLICATION (' + R.cx.periode + ')' });
      S.push({ t: P + '.1 Connexions', head: ['Indicateur', 'Nombre'], num: [1],
        rows: [['Connexions réussies', R.cx.n], ['Tentatives échouées', R.cx.echecs], ['Comptes qui se sont connectés', R.cx.comptes], ['Comptes actifs dans l\'application', R.cx.actifs]], note: 'Les connexions concernent toute l\'application (tous les comptes) sur la période choisie ; elles ne dépendent pas du département ni de la grille.' });
      S.push({ t: P + '.2 Connexions par compte (' + R.cx.parCompte.length + ')', head: ['Nom', 'Identifiant', 'Rôle', 'Connexions', 'Échecs', 'Dernière connexion'], num: [3, 4], petit: 1,
        rows: R.cx.parCompte, vide: 'Aucune connexion sur cette période.', note: 'Le détail de chaque connexion se trouve dans « Historique » (bouton « Rapport PDF »).' });
    }
    return S;
  };

  /* ---------- rendu HTML (écran + impression) ---------- */
  var html = function (R) {
    var logo = document.querySelector('header img'), d = new Date(), qui = (window.DGS_MOI && window.DGS_MOI()) || '';
    var h = '<div class="rg"><div class="rgEnt">' + (logo ? '<img src="' + logo.src + '" alt="MENFP">' : '') + '<div><b>MINISTÈRE DE L\'ÉDUCATION NATIONALE ET DE LA FORMATION PROFESSIONNELLE (MENFP)</b>'
      + '<span style="font-size:12.5px">Direction du Génie Scolaire (DGS) · Direction de l\'Enseignement Fondamental (DEF)</span></div></div>'
      + '<h1>' + titreRapport(R.f) + '</h1><p class="rgS">' + esc(libFiltres(R.f)) + '<br>Édité le ' + d.toLocaleDateString('fr-FR') + ' à ' + d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) + (qui ? ' par ' + esc(qui) : '') + '</p>';
    var tot = (R.sDgs ? R.sDgs.t : 0) + (R.sDef ? R.sDef.t : 0);
    h += '<div class="kp">' + (R.sDgs ? '<div><b>' + R.sDgs.t + '</b><span>fiches DGS · ' + R.sDgs.f + ' terminée' + (R.sDgs.f > 1 ? 's' : '') + '</span></div>' : '') + (R.sDef ? '<div><b>' + R.sDef.t + '</b><span>fiches DEF · ' + R.sDef.f + ' terminée' + (R.sDef.f > 1 ? 's' : '') + '</span></div>' : '')
      + '<div><b>' + ((R.sDgs ? R.sDgs.w : 0) + (R.sDef ? R.sDef.w : 0)) + '</b><span>en attente (signées, pas encore terminées)</span></div>'
      + '<div class="r"><b>' + ((R.sDgs ? R.sDgs.br : 0) + (R.sDef ? R.sDef.br : 0)) + '</b><span>brouillons à compléter</span></div><div><b>' + tot + '</b><span>fiches au total</span></div>'
      + (R.cx ? '<div><b>' + R.cx.n + '</b><span>connexions sur la période · ' + R.cx.comptes + ' compte' + (R.cx.comptes > 1 ? 's' : '') + '</span></div>' : '') + '</div>';
    sections(R).forEach(function (s) {
      if (s.partie) { h += '<h2 class="rgP">' + esc(s.partie) + '</h2>'; return; }
      h += '<h3>' + esc(s.t) + '</h3>';
      if (s.liste) { s.liste.forEach(function (x) { h += '<div class="nc"><b>' + esc(x[0]) + ' :</b> ' + (x[1].length ? x[1].length + ' département' + (x[1].length > 1 ? 's' : '') + ' - ' + esc(x[1].join(', ')) : 'tous les départements ont commencé.') + '</div>'; }); return; }
      if (!s.rows.length) { h += '<p class="vide">' + esc(s.vide || 'Aucune donnée.') + '</p>'; return; }
      h += '<table' + (s.petit ? ' style="font-size:12px"' : '') + '><thead><tr>' + s.head.map(function (x) { return '<th>' + esc(x) + '</th>'; }).join('') + '</tr></thead><tbody>';
      s.rows.forEach(function (r, i) {
        var der = s.tot && i === s.rows.length - 1;
        h += '<tr' + (der ? ' class="tot"' : '') + '>' + r.map(function (c, j) { if (c && c.etat) return '<td><span class="et ' + c.etat[0] + '">' + esc(c.etat[1]) + '</span></td>'; return '<td' + (s.num && s.num.indexOf(j) >= 0 ? ' class="n"' : '') + '>' + esc(c) + '</td>'; }).join('') + '</tr>';
      });
      h += '</tbody></table>' + (s.note ? '<p class="note">' + esc(s.note) + '</p>' : '');
    });
    return h + '<p class="pied">MENFP · DGS / DEF - Rapport établi à partir de la base de données de l\'application au moment de l\'édition.</p></div>';
  };

  /* ---------- PDF (jsPDF + AutoTable) ---------- */
  var pdf = function (R) {
    var jp = window.jspdf; if (!jp) throw new Error('Module PDF indisponible.');
    var doc = new jp.jsPDF({ unit: 'mm', format: 'a4' }), Wd = 210, M = 14, BL = [11, 42, 91], RD = [200, 16, 46], d = new Date(), qui = (window.DGS_MOI && window.DGS_MOI()) || '';
    var logo = document.querySelector('header img'); try { doc.addImage(logo.src, 'JPEG', M, 9, 22, 22); } catch (e) {}
    doc.setTextColor.apply(doc, BL); doc.setFont('helvetica', 'bold'); doc.setFontSize(9.5);
    doc.text("MINISTÈRE DE L'ÉDUCATION NATIONALE ET DE LA FORMATION PROFESSIONNELLE (MENFP)", M + 26, 14, { maxWidth: Wd - 2 * M - 26 });
    doc.setFontSize(8.5); doc.text("Direction du Génie Scolaire (DGS) · Direction de l'Enseignement Fondamental (DEF)", M + 26, 22);
    doc.setTextColor.apply(doc, RD); doc.setFontSize(12.5); doc.text(titreRapport(R.f), Wd / 2, 38, { align: 'center' });
    doc.setTextColor.apply(doc, BL); doc.setFont('helvetica', 'normal'); doc.setFontSize(8.3);
    var lf = doc.splitTextToSize(libFiltres(R.f), Wd - 2 * M), dy = (lf.length - 1) * 3.6;   // v88 : les filtres sur plusieurs lignes ne chevauchent plus la date
    doc.text(lf, Wd / 2, 43.5, { align: 'center' });
    doc.text('Édité le ' + d.toLocaleDateString('fr-FR') + ' à ' + d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) + (qui ? ' par ' + qui : ''), Wd / 2, 48 + dy, { align: 'center' });
    doc.setDrawColor.apply(doc, RD); doc.setLineWidth(.8); doc.line(M, 51 + dy, Wd - M, 51 + dy);
    var y = 56 + dy, base = { margin: { left: M, right: M, top: 16, bottom: 16 }, theme: 'grid', styles: { font: 'helvetica', fontSize: 8.5, cellPadding: 1.7, lineColor: BL, lineWidth: .08, textColor: BL }, headStyles: { fillColor: BL, textColor: [255, 255, 255], fontStyle: 'bold' } };
    var titre = function (t) { if (y > 255) { doc.addPage(); y = 16; } doc.setFont('helvetica', 'bold'); doc.setFontSize(10.5); doc.setTextColor.apply(doc, BL); doc.text(t, M, y + 3, { maxWidth: Wd - 2 * M }); y += t.length > 95 ? 10 : 6; };
    var premiere = true;
    sections(R).forEach(function (s) {
      if (s.partie) {   // v100 : chaque grille commence sur une nouvelle page, avec un bandeau
        if (!premiere || y > 200) { doc.addPage(); y = 16; } premiere = false;
        var l = doc.splitTextToSize(s.partie, Wd - 2 * M - 8);
        doc.setFillColor.apply(doc, BL); doc.rect(M, y, Wd - 2 * M, l.length * 5 + 5, 'F');
        doc.setFillColor.apply(doc, RD); doc.rect(M, y + l.length * 5 + 5, Wd - 2 * M, 1.2, 'F');
        doc.setTextColor(255, 255, 255); doc.setFont('helvetica', 'bold'); doc.setFontSize(10.5); doc.text(l, M + 4, y + 5.6);
        doc.setTextColor.apply(doc, BL); y += l.length * 5 + 11; return;
      }
      titre(s.t);
      if (s.liste) {
        doc.setFontSize(9);
        s.liste.forEach(function (x) { var t = x[0] + ' : ' + (x[1].length ? x[1].length + ' département(s) - ' + x[1].join(', ') : 'tous les départements ont commencé.');
          var l = doc.splitTextToSize(t, Wd - 2 * M - 6); if (y + l.length * 4.5 > 280) { doc.addPage(); y = 16; }
          doc.setDrawColor.apply(doc, RD); doc.setLineWidth(.3); doc.rect(M, y, Wd - 2 * M, l.length * 4.4 + 3);
          doc.setFont('helvetica', 'bold'); doc.setTextColor.apply(doc, x[1].length ? RD : BL); doc.text(l, M + 3, y + 4.6); y += l.length * 4.4 + 5; });
        doc.setTextColor.apply(doc, BL); y += 3; return;
      }
      if (!s.rows.length) { doc.setFont('helvetica', 'italic'); doc.setFontSize(9); doc.text(s.vide || 'Aucune donnée.', M, y + 3); y += 9; return; }
      var cs = {}; (s.num || []).forEach(function (j) { cs[j] = { halign: 'right' }; });
      doc.autoTable(Object.assign({}, base, {
        startY: y, head: [s.head], styles: Object.assign({}, base.styles, { fontSize: s.petit ? 7.8 : 8.5 }), columnStyles: cs,
        body: s.rows.map(function (r) { return r.map(function (c) { return c && c.etat ? c.etat[1] : String(c); }); }),
        didParseCell: function (c) {
          if (c.section !== 'body') return;
          if (s.tot && c.row.index === s.rows.length - 1) { c.cell.styles.fontStyle = 'bold'; c.cell.styles.fillColor = [244, 242, 236]; }
          var v = s.rows[c.row.index][c.column.index]; if (v && v.etat) { c.cell.styles.fontStyle = 'bold'; c.cell.styles.textColor = v.etat[0] === 'no' ? RD : BL; }
        }
      }));
      y = doc.lastAutoTable.finalY + 3;
      if (s.note) { doc.setFont('helvetica', 'italic'); doc.setFontSize(7.6); doc.text(s.note, M, y + 1.5, { maxWidth: Wd - 2 * M }); y += 5; }
      y += 4;
    });
    var np = doc.getNumberOfPages();
    for (var i = 1; i <= np; i++) { doc.setPage(i); doc.setFont('helvetica', 'normal'); doc.setFontSize(7.5); doc.setTextColor(120); doc.text('MENFP · DGS / DEF - ' + titreCourt(R.f) + ' · page ' + i + ' / ' + np, Wd / 2, 291, { align: 'center' }); }
    doc.setProperties({ title: titreRapport(R.f), creator: 'Application DGS / DEF - MENFP' });
    return doc;
  };
  var nomFichier = function (f) { return 'Rapport_general_' + (f.grille === 'TOUT' ? 'DGS_DEF' : f.grille) + [f.dep, f.com || (secFiltre(f) || {}).com, (secFiltre(f) || {}).sec].filter(Boolean).map(function (x) { return '_' + x.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9]+/g, '_'); }).join('') + '_' + jourISO(new Date()) + '.pdf'; };

  /* ---------- actions ---------- */
  var filtres = function () { return { grille: $('rgG').value, dep: $('rgD').value, com: $('rgCo').value, sec: $('rgSe').value, du: $('rgDu').value, au: $('rgAu').value }; };
  /* listes Commune et Section communale : seulement celles qui ont des fiches (selon la grille et le département choisis) */
  var majLieux = function () {
    var f = filtres(), gs = f.grille === 'TOUT' ? ['DGS', 'DEF'] : [f.grille], C = {}, S = {};
    gs.forEach(function (g) { DATA[g].forEach(function (r) {
      var d = r.data || {}; if (f.dep && d.departement !== f.dep) return;
      var c = commune(d), s_ = section(d); if (c) C[c] = 1;
      if (s_ && (!f.com || c === f.com)) S[f.com ? s_ : (c || '') + '||' + s_] = f.com ? s_ : s_ + ' (' + (c || '?') + ')';
    }); });
    var remplir = function (el, M, tout, v) {
      var K = Object.keys(M).sort(function (a, b) { return parTexte(M[a], M[b]); });
      el.innerHTML = '<option value="">' + tout + '</option>' + K.map(function (k) { return '<option value="' + esc(k) + '"' + (k === v ? ' selected' : '') + '>' + esc(M[k]) + '</option>'; }).join('');
      if (v && K.indexOf(v) < 0) el.value = '';
    };
    var Cm = {}; Object.keys(C).forEach(function (c) { Cm[c] = c; });
    remplir($('rgCo'), Cm, 'Toutes les communes', f.com);
    // si la section était choisie sans commune et qu'on choisit ensuite la commune, on garde la même section
    var vSec = f.sec; if (vSec && vSec.indexOf('||') >= 0 && $('rgCo').value) vSec = vSec.slice(vSec.indexOf('||') + 2);
    remplir($('rgSe'), S, 'Toutes les sections', vSec);
    $('rgSe').disabled = false;
  };
  var majBoutonFiches = function () {
    var n = ETAT ? (ETAT.dgs || []).length + (ETAT.def || []).length : 0;
    $('rgFi').textContent = 'Imprimer les fiches complètes (' + n + ')'; $('rgFi').disabled = !n;
  };
  var msg = function (t, err) { var f = window.DGS_TOAST; if (f) f({ type: err ? 'err' : 'ok', texte: t }); };
  var afficher = function () {
    var f = filtres();
    if (f.du && f.au && f.du > f.au) { msg('La date « Du » doit être avant la date « Au ».', 1); return; }
    ETAT = calculer(f); $('rgC').innerHTML = html(ETAT); $('rgT').textContent = titreCourt(f); majBoutonFiches();
  };
  /* Dates automatiques : Du = fiche la plus ancienne, Au = fiche la plus récente (selon la grille et le département choisis) */
  var autoDates = function () {
    var f = filtres(), gs = f.grille === 'TOUT' ? ['DGS', 'DEF'] : [f.grille], ts = [];
    var sf = secFiltre(f);
    gs.forEach(function (g) { DATA[g].forEach(function (r) { var d = r.data || {}; if ((!f.dep || d.departement === f.dep) && (!f.com || commune(d) === f.com) && (!sf || (section(d) === sf.sec && (!sf.com || commune(d) === sf.com))) && r.ts) ts.push(r.ts); }); });
    if (ts.length) {
      $('rgDu').value = jourISO(new Date(Math.min.apply(null, ts))); $('rgAu').value = jourISO(new Date(Math.max.apply(null, ts)));
      $('rgI').textContent = 'Dates remplies automatiquement : de la fiche la plus ancienne à la plus récente (' + ts.length + ' fiche' + (ts.length > 1 ? 's' : '') + '). Vous pouvez les changer.';
    } else { $('rgDu').value = ''; $('rgAu').value = ''; $('rgI').textContent = 'Aucune fiche pour ce choix : pas de dates.'; }
  };
  var charger = function () {
    var f = filtres(), gs = f.grille === 'TOUT' ? ['DGS', 'DEF'] : [f.grille];
    $('rgC').innerHTML = '<div class="rgL">Chargement des fiches depuis la base…</div>';
    var hist = fetch('api/?action=historique', { credentials: 'same-origin', headers: { 'X-DGS': '1' } })
      .then(function (r) { return r.json(); }).then(function (j) { HIST = j && j.ok ? j : null; }).catch(function () { HIST = null; });
    return Promise.all(gs.map(function (g) { return lire(g).then(function (L) { DATA[g] = L; }); }).concat([hist]))
      .then(function () { majLieux(); autoDates(); afficher(); })
      .catch(function (e) { $('rgC').innerHTML = '<div class="rgL" style="color:#C8102E">Le rapport n\'a pas pu être chargé : ' + esc(e.message) + '</div>'; });
  };
  var fermer = function () { W.hidden = true; document.body.style.overflow = ''; if (retour) try { retour.focus(); } catch (e) {} };
  $('rgG').onchange = charger;
  $('rgD').onchange = function () { $('rgCo').value = ''; $('rgSe').value = ''; majLieux(); autoDates(); afficher(); };
  $('rgCo').onchange = function () { majLieux(); autoDates(); afficher(); };
  $('rgSe').onchange = function () { autoDates(); afficher(); };
  var datesMain = function () { $('rgI').textContent = 'Période choisie à la main.'; afficher(); };
  $('rgDu').onchange = datesMain; $('rgAu').onchange = datesMain;
  $('rgX').onclick = fermer;
  W.addEventListener('keydown', function (e) { if (e.key === 'Escape') fermer(); });
  W.addEventListener('click', function (e) { if (e.target === W) fermer(); });
  $('rgPdf').onclick = function () {
    if (!ETAT) return; var b = this; b.disabled = true;
    setTimeout(function () {
      try { var doc = pdf(ETAT), nom = nomFichier(ETAT.f), w = window.open(doc.output('bloburl'), '_blank'); if (!w) doc.save(nom); else msg('Le PDF « ' + nom + ' » s\'ouvre dans un nouvel onglet.'); }
      catch (e) { msg('Le PDF n\'a pas pu être créé : ' + e.message, 1); }
      finally { b.disabled = false; }
    }, 10);
  };
  /* Fiches détaillées : la fiche complète de chaque école choisie (toutes les réponses saisies), en un seul PDF par grille.
     La grille de la page ouverte est imprimée ici ; l'autre grille s'ouvre dans un nouvel onglet avec le même choix. */
  var titreLot = function (f) {
    var sf = secFiltre(f), lieu = [sf && sf.sec, f.com || (sf && sf.com), f.dep].filter(Boolean).join(', ');
    return 'Fiches détaillées' + (lieu ? ' - ' + lieu : ' - tous les départements');
  };
  var lancerLot = function (g, ids, titre) {
    var ici = window['DGS_LOT_' + g];
    if (ici) { fermer(); return ici(ids, titre); }
    try { sessionStorage.setItem('dgsLot' + g, JSON.stringify({ ids: ids, titre: titre })); } catch (e) {}
    var w = window.open((g === 'DGS' ? 'index' : 'def') + '?lot=1', '_blank');
    if (!w) msg('Autorisez les fenêtres (pop-up) pour ouvrir l\'impression des fiches ' + g + '.', 1);
    else msg('Les fiches ' + g + ' (' + ids.length + ') s\'ouvrent dans un nouvel onglet pour l\'impression.');
  };
  $('rgFi').onclick = function () {
    if (!ETAT) return;
    var f = ETAT.f, t = titreLot(f), dgs = (ETAT.dgs || []).map(function (r) { return r.id; }), def = (ETAT.def || []).map(function (r) { return r.id; });
    if (!dgs.length && !def.length) return msg('Aucune fiche pour ce choix.', 1);
    // la grille qui n'est pas sur cette page s'ouvre d'abord dans un onglet (le clic l'autorise), puis on imprime ici
    var autre = window.DGS_LOT_DGS ? 'DEF' : 'DGS', locale = autre === 'DEF' ? 'DGS' : 'DEF';
    var idsAutre = autre === 'DGS' ? dgs : def, idsLoc = locale === 'DGS' ? dgs : def;
    if (idsAutre.length) lancerLot(autre, idsAutre, t);
    if (idsLoc.length) lancerLot(locale, idsLoc, t);
  };
  window.RapportGeneral = {
    ouvrir: function (opt) {
      opt = opt || {}; retour = document.activeElement;
      $('rgG').value = opt.grille || 'TOUT'; $('rgD').value = opt.dep || ''; $('rgCo').value = ''; $('rgSe').value = ''; $('rgDu').value = ''; $('rgAu').value = '';
      W.hidden = false; document.body.style.overflow = 'hidden'; $('rgX').focus(); charger();
    }
  };
})();
