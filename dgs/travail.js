/* =====================================================================
   v95 : « Mon tableau de bord » des agents (évaluateur DGS, ingénieur DGS, pédagogue, ingénieur DEF)
   Utilisé par index.html (grille DGS) et def.html (grille DEF).
   - DGS_travail.ouvrir()  : affiche le tableau de bord (données : api ?action=mon_travail)
   - « Ouvrir » sur une fiche envoie l'évènement « dgs-ouvrir-fiche » {id} : la page ouvre la fiche.
   Couleurs : variables de la page (--card, --ink, --line, --bg), donc le mode sombre suit.
   ===================================================================== */
(function () {
  'use strict';
  var API = (function () { var s = document.currentScript && document.currentScript.src; return s ? s.replace(/[^\/]*$/, '') + 'api/' : 'api/'; })();
  var D = null, FILTRE = 'afaire', PAGE = 1, PAR_PAGE = 12;
  var GRILLE_PAGE = /\/def(\.html)?$/.test(location.pathname) ? 'DEF' : 'DGS';
  /* « Ouvrir » : même grille → la page ouvre la fiche ; autre grille → on change de page (#ouvrir=…) */
  function ouvrirFiche(id, grille) {
    fermer();
    if (grille && grille !== GRILLE_PAGE) { location.href = (grille === 'DEF' ? 'def' : 'index') + '#ouvrir=' + encodeURIComponent(id); return; }
    window.dispatchEvent(new CustomEvent('dgs-ouvrir-fiche', { detail: { id: id, grille: grille } }));
  }

  var css = document.createElement('style'); css.id = 'travailCss';
  css.textContent =
    /* bouton de la barre (v96 : icône à la bonne taille sur toutes les pages) */
    '#bMonTB{display:inline-flex;align-items:center;gap:6px;white-space:nowrap}#bMonTB[hidden]{display:none}' +
    '#bMonTB svg{width:18px!important;height:18px!important;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round;flex:none}' +
    '#mtb{position:fixed;inset:0;z-index:60;background:rgba(11,42,91,.55);display:none;overflow:auto;padding:18px}' +
    '#mtb.on{display:block}' +
    '#mtb .mtbP{max-width:1180px;margin:0 auto;background:var(--bg,#F4F2EC);color:var(--ink,#0B2A5B);border-radius:14px;box-shadow:0 20px 50px rgba(0,0,0,.3);overflow:hidden}' +
    '#mtb .mtbH{background:#0B2A5B;color:#FFFFFF;padding:16px 20px;display:flex;align-items:center;gap:12px;flex-wrap:wrap;border-bottom:5px solid #C8102E}' +
    '#mtb .mtbH h2{margin:0;font-size:22px;flex:1 1 260px}' +
    '#mtb .mtbH small{display:block;font-size:13.5px;opacity:.85;font-weight:400;margin-top:3px}' +
    '#mtb .mtbH button{all:unset;cursor:pointer;border:1.5px solid rgba(255,255,255,.6);border-radius:8px;padding:7px 12px;font-weight:600;font-size:14px}' +
    '#mtb .mtbH button:hover{background:rgba(255,255,255,.15)}' +
    '#mtb .mtbH button.x{border-radius:50%;width:36px;height:36px;padding:0;display:inline-flex;align-items:center;justify-content:center;font-size:20px}' +
    '#mtb .mtbB{padding:18px 20px 24px;display:grid;gap:16px}' +
    '#mtb .kp{display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:12px}' +
    '#mtb .k{background:var(--card,#FFFFFF);border:1px solid var(--line,rgba(11,42,91,.2));border-left:5px solid #0B2A5B;border-radius:10px;padding:12px 14px;cursor:pointer;text-align:left;font:inherit;color:inherit}' +
    '#mtb .k.r{border-left-color:#C8102E}#mtb .k.v{border-left-color:#1E8449}#mtb .k.o{border-left-color:#E07B00}' +
    '#mtb .k[aria-pressed="true"]{outline:3px solid #C8102E;outline-offset:1px}' +
    '#mtb .k b{display:block;font-size:30px;line-height:1.1}#mtb .k span{display:block;font-weight:600;font-size:14px;margin-top:4px}#mtb .k small{display:block;font-size:12.5px;opacity:.75;margin-top:2px}' +
    '#mtb .bx{background:var(--card,#FFFFFF);border:1px solid var(--line,rgba(11,42,91,.2));border-radius:12px;padding:14px 16px}' +
    '#mtb .bx h3{margin:0 0 10px;font-size:16px}' +
    '#mtb .g2{display:grid;grid-template-columns:2fr 1fr;gap:16px}@media(max-width:860px){#mtb .g2{grid-template-columns:1fr}}' +
    '#mtb .act{display:flex;align-items:flex-end;gap:3px;height:140px;border-bottom:1.5px solid var(--line,rgba(11,42,91,.3));padding-top:16px}' +
    '#mtb .act i{flex:1;background:#0B2A5B;border-radius:3px 3px 0 0;min-height:2px;position:relative}' +
    '#mtb .act i.z{background:var(--line,rgba(11,42,91,.15))}#mtb .act i.auj{background:#C8102E}' +
    '#mtb .act i em{position:absolute;top:-16px;left:50%;transform:translateX(-50%);font-style:normal;font-size:10.5px;font-weight:700}' +
    '#mtb .axe{display:flex;justify-content:space-between;font-size:11.5px;opacity:.75;margin-top:4px}' +
    '#mtb .av{height:14px;border-radius:999px;background:var(--line,rgba(11,42,91,.15));overflow:hidden;margin:6px 0 4px}#mtb .av i{display:block;height:100%;background:#1E8449}' +
    '#mtb .dep{display:grid;grid-template-columns:110px 1fr 34px;gap:6px;align-items:center;font-size:13px;margin:5px 0}' +
    '#mtb .dep .t{height:12px;border-radius:999px;background:var(--line,rgba(11,42,91,.15));overflow:hidden;display:flex}#mtb .dep .t i{background:#1E8449}#mtb .dep .t i+i{background:#E07B00}' +
    '#mtb .lg{display:flex;gap:14px;font-size:12px;margin-top:6px;flex-wrap:wrap}#mtb .lg i{display:inline-block;width:10px;height:10px;border-radius:2px;margin-right:4px;vertical-align:-1px}' +
    '#mtb table{width:100%;border-collapse:collapse;font-size:13.5px}' +
    '#mtb th{text-align:left;font-size:12.5px;padding:7px 8px;border-bottom:2px solid var(--line,rgba(11,42,91,.3));white-space:nowrap}' +
    '#mtb td{padding:8px;border-bottom:1px solid var(--line,rgba(11,42,91,.15));vertical-align:top}' +
    '#mtb td.n{text-align:right;white-space:nowrap}#mtb td small{display:block;opacity:.75}' +
    '#mtb .tag{display:inline-block;border-radius:999px;padding:2px 9px;font-size:12px;font-weight:700;color:#FFFFFF;background:#E07B00;white-space:nowrap}' +
    '#mtb .tag.t{background:#1E8449}#mtb .tag.a{background:#0B2A5B}' +
    '#mtb .mq{margin:0;padding-left:16px;font-size:12.5px}#mtb .mq li{margin:1px 0}#mtb .ok{color:#1E8449;font-weight:700;font-size:12.5px}' +
    '#mtb td .b{all:unset;cursor:pointer;background:#0B2A5B;color:#FFFFFF;border-radius:7px;padding:6px 11px;font-weight:600;font-size:13px;white-space:nowrap}' +
    '#mtb .tabs{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px}' +
    '#mtb .tabs button{all:unset;cursor:pointer;border:1.5px solid var(--line,rgba(11,42,91,.3));border-radius:999px;padding:5px 12px;font-size:13px;font-weight:600}' +
    '#mtb .tabs button[aria-pressed="true"]{background:#0B2A5B;color:#FFFFFF;border-color:#0B2A5B}' +
    '#mtb .tabs input{margin-left:auto;border:1.5px solid var(--line,rgba(11,42,91,.3));border-radius:8px;padding:6px 10px;font:inherit;font-size:13px;background:var(--card,#FFFFFF);color:inherit;min-width:200px}' +
    '#mtb .pg{display:flex;justify-content:space-between;align-items:center;margin-top:10px;font-size:13px;gap:8px;flex-wrap:wrap}' +
    '#mtb .pg button{all:unset;cursor:pointer;border:1.5px solid var(--line,rgba(11,42,91,.3));border-radius:7px;padding:5px 10px;font-weight:600}#mtb .pg button[disabled]{opacity:.4;cursor:default}' +
    '#mtb .li{list-style:none;margin:0;padding:0;font-size:13px}#mtb .li li{padding:6px 0;border-bottom:1px solid var(--line,rgba(11,42,91,.12))}#mtb .li li small{display:block;opacity:.7}' +
    '#mtb .vide{opacity:.75;font-size:13.5px;padding:8px 0;display:flex;align-items:center;gap:10px}' +
    '@keyframes mtbTour{to{transform:rotate(360deg)}}#mtb .mtbSpin{width:20px;height:20px;border-radius:50%;border:3px solid rgba(11,42,91,.2);border-top-color:#C8102E;animation:mtbTour .8s linear infinite;flex:none}' +
    '#mtb .note{font-size:12.5px;opacity:.8;margin:6px 0 0}' +
    /* v100 : petites animations (ouverture, cartes, chiffres, barres) - désactivées si « réduire les animations » est demandé */
    '@keyframes mtbMonte{from{opacity:0;transform:translateY(22px) scale(.985)}to{opacity:1;transform:none}}' +
    '@keyframes mtbFondu{from{opacity:0}to{opacity:1}}' +
    '@keyframes mtbCarte{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}' +
    '@keyframes mtbBarre{from{transform:scaleY(0)}to{transform:scaleY(1)}}' +
    '@keyframes mtbLarg{from{transform:scaleX(0)}to{transform:scaleX(1)}}' +
    '@keyframes mtbLigne{from{opacity:0;transform:translateX(-8px)}to{opacity:1;transform:none}}' +
    '@keyframes mtbPouls{0%,100%{box-shadow:0 0 0 0 rgba(200,16,46,.45)}60%{box-shadow:0 0 0 8px rgba(200,16,46,0)}}' +
    '#mtb.on{animation:mtbFondu .25s ease-out}#mtb.on .mtbP{animation:mtbMonte .42s cubic-bezier(.2,.8,.25,1)}' +
    '#mtb.anim .k,#mtb.anim .bx{animation:mtbCarte .5s cubic-bezier(.2,.8,.25,1) backwards}' +
    '#mtb.anim .act i{transform-origin:bottom;animation:mtbBarre .6s cubic-bezier(.2,.8,.25,1) both}' +
    '#mtb.anim .av i,#mtb.anim .dep .t i{transform-origin:left;animation:mtbLarg .8s cubic-bezier(.2,.8,.25,1) both;animation-delay:.35s}' +
    '#mtb.anim tbody tr{animation:mtbLigne .35s ease-out both}' +
    '#mtb .k.r b{display:inline-block}#mtb.anim .k.r.pouls{animation:mtbCarte .5s cubic-bezier(.2,.8,.25,1) backwards,mtbPouls 1.6s ease-out 1s 2}' +
    '#mtb .k{transition:transform .18s ease,box-shadow .18s ease}#mtb .k:hover{transform:translateY(-2px);box-shadow:0 6px 16px rgba(11,42,91,.15)}' +
    '#mtb td .b{transition:transform .15s ease,background .15s ease}#mtb td .b:hover{transform:translateY(-1px);background:#C8102E}' +
    '@media (prefers-reduced-motion:reduce){#mtb *,#mtb.on,#mtb.on .mtbP{animation:none!important;transition:none!important}}';
  (document.head || document.documentElement).appendChild(css);
  var MOINS = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  /* animations après chaque dessin : décalage des cartes, des barres et des lignes, chiffres qui montent de 0 à leur valeur */
  function animer(B) {
    var m = document.getElementById('mtb'); if (!m) return;
    m.classList.remove('anim'); void m.offsetWidth; if (MOINS) return; m.classList.add('anim');
    B.querySelectorAll('.k, .bx').forEach(function (e, i) { e.style.animationDelay = (i * 55) + 'ms'; });
    B.querySelectorAll('.act i').forEach(function (e, i) { e.style.animationDelay = (250 + i * 18) + 'ms'; });
    B.querySelectorAll('tbody tr').forEach(function (e, i) { e.style.animationDelay = (300 + Math.min(i, 15) * 35) + 'ms'; });
    B.querySelectorAll('.k.r').forEach(function (e) { var n = parseInt((e.querySelector('b') || {}).textContent, 10); if (n > 0) e.classList.add('pouls'); });
    B.querySelectorAll('.k b').forEach(function (e) {
      var v = parseInt(e.textContent, 10); if (!(v > 0) || String(v) !== e.textContent.trim()) return;
      var t0 = null, dur = Math.min(1100, 450 + v * 25);
      e.textContent = '0';
      var pas = function (t) { if (t0 === null) t0 = t; var x = Math.min(1, (t - t0) / dur), ease = 1 - Math.pow(1 - x, 3); e.textContent = String(Math.round(v * ease)); if (x < 1) requestAnimationFrame(pas); };
      setTimeout(function () { requestAnimationFrame(pas); }, 150);
    });
  }

  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var dt = function (ms) { if (!ms) return '-'; var d = new Date(ms), p = function (n) { return (n < 10 ? '0' : '') + n; }; return p(d.getDate()) + '/' + p(d.getMonth() + 1) + '/' + d.getFullYear() + ' ' + p(d.getHours()) + ':' + p(d.getMinutes()); };
  var jour = function (ms) { var d = new Date(ms); d.setHours(0, 0, 0, 0); return d.getTime(); };
  var JOUR = 86400000;

  function boite() {
    var m = document.getElementById('mtb'); if (m) return m;
    m = document.createElement('div'); m.id = 'mtb'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true'); m.setAttribute('aria-labelledby', 'mtbT');
    m.innerHTML = '<div class="mtbP"><div class="mtbH"><h2 id="mtbT">Mon tableau de bord<small id="mtbS"></small></h2>' +
      '<button type="button" id="mtbR" title="Recharger les chiffres">Actualiser</button><button type="button" id="mtbI" title="Rapport d\'activité en PDF, à imprimer ou à enregistrer">Rapport PDF</button>' +
      '<button type="button" class="x" id="mtbX" title="Fermer" aria-label="Fermer">×</button></div><div class="mtbB" id="mtbB"><p class="vide">Chargement…</p></div></div>';
    document.body.appendChild(m);
    m.addEventListener('click', function (e) { if (e.target === m) fermer(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && m.classList.contains('on')) fermer(); });
    m.querySelector('#mtbX').onclick = fermer;
    m.querySelector('#mtbR').onclick = charger;
    m.querySelector('#mtbI').onclick = rapportPdf;
    return m;
  }
  function fermer() { var m = document.getElementById('mtb'); if (m) m.classList.remove('on'); document.documentElement.style.overflow = ''; }

  function charger() {
    var B = document.getElementById('mtbB'); B.innerHTML = '<p class="vide"><span class="mtbSpin" aria-hidden="true"></span>Chargement de votre tableau de bord…</p>';
    fetch(API + '?action=mon_travail', { credentials: 'same-origin', headers: { 'X-DGS': '1' } })
      .then(function (r) { return r.json().then(function (j) { if (!r.ok || j.erreur) throw new Error(j.erreur || ('Erreur ' + r.status)); return j; }); })
      .then(function (j) { D = j; PAGE = 1; dessiner(); })
      .catch(function (e) { B.innerHTML = '<p class="vide">Impossible de charger le tableau de bord : ' + esc(e.message) + '</p>'; });
  }

  function listes() {
    var F = D.fiches, mes = F.filter(function (f) { return f.moi; });
    var afaire = F.filter(function (f) { return f.statut !== 'Terminée' && f.manque.length; });
    return { F: F, mes: mes, afaire: afaire,
      ter: mes.filter(function (f) { return f.statut === 'Terminée'; }),
      att: mes.filter(function (f) { return f.statut === 'En attente'; }),
      bro: mes.filter(function (f) { return f.statut === 'Brouillon'; }),
      fini: F.filter(function (f) { return f.statut !== 'Terminée' && !f.manque.length; }) };
  }

  function dessiner() {
    if (D.role === 'directeur') return dessinerDir();
    var L = listes(), B = document.getElementById('mtbB');
    document.getElementById('mtbS').textContent = D.nom + ' · ' + D.role_nom + ' · grille ' + D.grille + ' · ' + dt(D.maintenant);
    var aujd = jour(Date.now()), j7 = aujd - 6 * JOUR, j30 = aujd - 29 * JOUR, parJour = {}, fiches7 = {}, total30 = 0;
    D.activite.forEach(function (a) { var k = jour(a.fin); if (k >= j30) { parJour[k] = (parJour[k] || 0) + a.nombre; total30 += a.nombre; } if (k >= j7 && a.fiche) fiches7[a.fiche] = 1; });
    var n7 = Object.keys(fiches7).length, pc = L.mes.length ? Math.round(L.ter.length * 100 / L.mes.length) : 0;

    var h = '<div class="kp">' +
      k('mes', L.mes.length, 'Mes fiches', D.voit_tout ? 'fiches où j\'ai travaillé' : 'créées ou complétées par moi', '') +
      k('ter', L.ter.length, 'Terminées', pc + ' % de mes fiches', 'v') +
      k('att', L.att.length, 'En attente', 'signée(s) par le directeur, pas terminée(s)', 'a') +
      k('bro', L.bro.length, 'Brouillons', 'pas encore signées', 'o') +
      k('afaire', L.afaire.length, 'Ma partie à compléter', D.voit_tout ? 'sur toutes les fiches ' + D.grille + ' en cours' : 'fiches où il me reste quelque chose', 'r') +
      '<div class="k" style="cursor:default"><b>' + n7 + '</b><span>Fiches travaillées</span><small>ces 7 derniers jours' + (D.connexions_30j != null ? ' · ' + D.connexions_30j + ' connexion(s) en 30 jours' : '') + '</small></div>' +
      '</div>';

    // activité 30 jours
    var max = 1, i, barres = '';
    for (i = 0; i < 30; i++) max = Math.max(max, parJour[j30 + i * JOUR] || 0);
    for (i = 0; i < 30; i++) {
      var kd = j30 + i * JOUR, v = parJour[kd] || 0, d = new Date(kd);
      barres += '<i class="' + (v ? '' : 'z') + (kd === aujd ? ' auj' : '') + '" style="height:' + (v ? Math.max(4, Math.round(v * 100 / max)) : 2) + '%" title="' + d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }) + ' : ' + v + ' enregistrement(s)">' + (v && v === max ? '<em>' + v + '</em>' : '') + '</i>';
    }
    // départements
    var dep = {};
    L.mes.forEach(function (f) { var x = f.departement || '(sans département)'; dep[x] = dep[x] || { t: 0, ok: 0 }; dep[x].t++; if (f.statut === 'Terminée') dep[x].ok++; });
    var DL = Object.keys(dep).sort(function (a, b) { return dep[b].t - dep[a].t; }), mx = 1;
    DL.forEach(function (x) { mx = Math.max(mx, dep[x].t); });
    var deps = DL.length ? DL.map(function (x) { var o = dep[x]; return '<div class="dep"><span>' + esc(x) + '</span><span class="t" title="' + o.ok + ' terminée(s) sur ' + o.t + '"><i style="width:' + (o.ok * 100 / mx) + '%"></i><i style="width:' + ((o.t - o.ok) * 100 / mx) + '%"></i></span><b>' + o.t + '</b></div>'; }).join('') +
      '<div class="lg"><span><i style="background:#1E8449"></i>terminées</span><span><i style="background:#E07B00"></i>en cours</span></div>' : '<p class="vide">Aucune fiche pour le moment.</p>';

    h += '<div class="g2"><div class="bx"><h3>Mon activité : enregistrements par jour (30 derniers jours)</h3><div class="act">' + barres + '</div>' +
      '<div class="axe"><span>' + new Date(j30).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }) + '</span><span>' + total30 + ' enregistrement(s) en 30 jours</span><span>aujourd\'hui</span></div>' +
      '<p class="note">Avancement de mes fiches : ' + L.ter.length + ' terminée(s) sur ' + L.mes.length + '</p><div class="av" title="' + pc + ' %"><i style="width:' + pc + '%"></i></div></div>' +
      '<div class="bx"><h3>Mes fiches par département</h3>' + deps + '</div></div>';

    // tableau des fiches
    h += '<div class="bx"><h3>Mes fiches, une par une</h3><div class="tabs" role="group" aria-label="Filtrer les fiches">' +
      tab('afaire', 'Ma partie à compléter (' + L.afaire.length + ')') + tab('fini', 'Ma partie faite, fiche pas terminée (' + L.fini.length + ')') +
      tab('mes', 'Toutes mes fiches (' + L.mes.length + ')') + tab('ter', 'Terminées (' + L.ter.length + ')') +
      '<input type="search" id="mtbQ" placeholder="Rechercher : école, code, commune" aria-label="Rechercher une fiche"></div><div id="mtbT2"></div></div>';

    // activité récente
    var A = D.activite.slice(0, 12);
    h += '<div class="bx"><h3>Mes derniers enregistrements</h3>' + (A.length ? '<ul class="li">' + A.map(function (a) { return '<li>' + esc(a.message) + (a.nombre > 1 ? ' (' + a.nombre + ' enregistrements)' : '') + '<small>' + dt(a.debut) + (a.fin - a.debut > 60000 ? ' → ' + dt(a.fin).slice(11) : '') + '</small></li>'; }).join('') + '</ul>' : '<p class="vide">Aucun enregistrement ces 60 derniers jours.</p>') + '</div>';
    B.innerHTML = h;

    B.querySelectorAll('.k[data-f]').forEach(function (b) { b.onclick = function () { FILTRE = b.getAttribute('data-f'); PAGE = 1; tableau(); }; });
    B.querySelectorAll('.tabs button').forEach(function (b) { b.onclick = function () { FILTRE = b.getAttribute('data-f'); PAGE = 1; tableau(); }; });
    B.querySelector('#mtbQ').oninput = function () { PAGE = 1; tableau(); };
    tableau();
    animer(B);
  }
  function k(f, n, l, s, c) { return '<button type="button" class="k ' + c + '" data-f="' + f + '" aria-pressed="false" title="Afficher ces fiches dans le tableau"><b>' + n + '</b><span>' + esc(l) + '</span><small>' + esc(s) + '</small></button>'; }
  function tab(f, l) { return '<button type="button" data-f="' + f + '" aria-pressed="false">' + esc(l) + '</button>'; }

  function tableau() {
    var L = listes(), B = document.getElementById('mtbB'), q = (B.querySelector('#mtbQ').value || '').trim().toLowerCase();
    var R = (L[FILTRE] || L.mes).filter(function (f) { return !q || [f.ecole, f.code, f.commune, f.departement, f.id].join(' ').toLowerCase().indexOf(q) >= 0; });
    B.querySelectorAll('[data-f]').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-f') === FILTRE ? 'true' : 'false'); });
    var nbp = Math.max(1, Math.ceil(R.length / PAR_PAGE)); if (PAGE > nbp) PAGE = nbp;
    var P = R.slice((PAGE - 1) * PAR_PAGE, PAGE * PAR_PAGE), T = B.querySelector('#mtbT2');
    if (!R.length) { T.innerHTML = '<p class="vide">' + (FILTRE === 'afaire' ? 'Rien à compléter : votre partie est faite sur toutes vos fiches en cours. Bravo !' : 'Aucune fiche.') + '</p>'; return; }
    var tg = function (s) { return '<span class="tag' + (s === 'Terminée' ? ' t' : s === 'En attente' ? ' a' : '') + '">' + esc(s) + '</span>'; };
    T.innerHTML = '<div style="overflow-x:auto"><table><thead><tr><th>École</th><th>Département / commune</th><th>Statut</th><th class="n" title="Réponses saisies dans votre partie de la grille">Mes réponses</th><th>Ce qu\'il me reste à faire</th><th>Dernière modification</th><th></th></tr></thead><tbody>' +
      P.map(function (f) {
        var mq = f.statut === 'Terminée' ? '<span class="ok">Fiche terminée</span>' : f.manque.length ? '<ul class="mq">' + f.manque.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' : '<span class="ok">Ma partie est faite</span>' + (f.reste.length ? '<small>Reste pour la fiche : ' + esc(f.reste.slice(0, 2).join(' ; ')) + (f.reste.length > 2 ? '…' : '') + '</small>' : '');
        return '<tr><td><b>' + esc(f.ecole || '(sans nom)') + '</b><small>' + esc(f.code || '-') + ' · ' + esc(f.id) + '</small></td><td>' + esc(f.departement || '-') + '<small>' + esc(f.commune || '') + '</small></td><td>' + tg(f.statut) + '</td><td class="n">' + f.reponses + '</td><td>' + mq + '</td><td>' + dt(f.ts) + '<small>' + esc(f.par || '') + '</small></td>' +
          '<td><button type="button" class="b" data-o="' + esc(f.id) + '">Ouvrir</button></td></tr>';
      }).join('') + '</tbody></table></div>' +
      '<div class="pg"><span>' + R.length + ' fiche(s) · page ' + PAGE + ' sur ' + nbp + '</span><span><button type="button" id="mtbP1"' + (PAGE <= 1 ? ' disabled' : '') + '>‹ Précédent</button> <button type="button" id="mtbP2"' + (PAGE >= nbp ? ' disabled' : '') + '>Suivant ›</button></span></div>';
    T.querySelectorAll('button[data-o]').forEach(function (b) { b.onclick = function () { ouvrirFiche(b.getAttribute('data-o'), D.grille); }; });
    if (!MOINS) T.querySelectorAll('tbody tr').forEach(function (e, i) { e.style.animation = 'mtbLigne .3s ease-out both'; e.style.animationDelay = (Math.min(i, 15) * 30) + 'ms'; });
    var p1 = T.querySelector('#mtbP1'), p2 = T.querySelector('#mtbP2');
    if (p1) p1.onclick = function () { PAGE--; tableau(); };
    if (p2) p2.onclick = function () { PAGE++; tableau(); };
  }

  /* ---------- v99 : tableau de bord du DIRECTEUR, grille par grille ---------- */
  var NOM_G = { DGS: 'Grille DGS - Évaluation de l\'établissement (Direction du Génie Scolaire)', DEF: 'Grille DEF - Diagnostic initial EFACAP (Direction de l\'Enseignement Fondamental)' };
  var AGENT_G = { DGS: 'Évaluateur DGS', DEF: 'Pédagogue DEF' };
  function parGrille(g) { var F = D.fiches.filter(function (f) { return f.grille === g; });
    return { F: F, ter: F.filter(function (f) { return f.statut === 'Terminée'; }), att: F.filter(function (f) { return f.statut === 'En attente'; }),
      bro: F.filter(function (f) { return f.statut === 'Brouillon'; }), afaire: F.filter(function (f) { return f.statut !== 'Terminée' && f.manque.length; }) }; }
  function dessinerDir() {
    var B = document.getElementById('mtbB'), tg = function (s) { return '<span class="tag' + (s === 'Terminée' ? ' t' : s === 'En attente' ? ' a' : '') + '">' + esc(s) + '</span>'; };
    document.getElementById('mtbS').textContent = D.nom + ' · ' + D.role_nom + (D.ecoles && D.ecoles.length ? ' · école ' + D.ecoles.join(', ') : '') + ' · ' + dt(D.maintenant);
    var G = { DGS: parGrille('DGS'), DEF: parGrille('DEF') }, tot = D.fiches.length, ter = G.DGS.ter.length + G.DEF.ter.length, af = G.DGS.afaire.length + G.DEF.afaire.length;
    var h = '<div class="kp">' +
      '<div class="k" style="cursor:default"><b>' + tot + '</b><span>Fiches de mon école</span><small>' + G.DGS.F.length + ' DGS · ' + G.DEF.F.length + ' DEF</small></div>' +
      '<div class="k v" style="cursor:default"><b>' + ter + '</b><span>Terminées</span><small>sur ' + tot + ' fiche(s)</small></div>' +
      '<div class="k r" style="cursor:default"><b>' + af + '</b><span>Ma partie à compléter</span><small>' + (af ? 'fiche(s) où il me reste quelque chose' : 'tout est fait de mon côté') + '</small></div>' +
      '<div class="k" style="cursor:default"><b>' + (D.connexions_30j == null ? '-' : D.connexions_30j) + '</b><span>Connexions</span><small>ces 30 derniers jours</small></div></div>';
    if (!D.ecoles || !D.ecoles.length) h += '<div class="bx"><p class="vide">Aucune école n\'est rattachée à votre compte : demandez à l\'administrateur de vous rattacher à votre école.</p></div>';
    ['DGS', 'DEF'].forEach(function (g) {
      var x = G[g];
      h += '<div class="bx"><h3>' + esc(NOM_G[g]) + '</h3><div class="kp" style="margin-bottom:10px">' +
        '<div class="k" style="cursor:default;padding:8px 12px"><b style="font-size:22px">' + x.F.length + '</b><span>Fiche(s)</span></div>' +
        '<div class="k v" style="cursor:default;padding:8px 12px"><b style="font-size:22px">' + x.ter.length + '</b><span>Terminée(s)</span></div>' +
        '<div class="k a" style="cursor:default;padding:8px 12px"><b style="font-size:22px">' + x.att.length + '</b><span>En attente</span></div>' +
        '<div class="k o" style="cursor:default;padding:8px 12px"><b style="font-size:22px">' + x.bro.length + '</b><span>Brouillon(s)</span></div>' +
        '<div class="k r" style="cursor:default;padding:8px 12px"><b style="font-size:22px">' + x.afaire.length + '</b><span>Ma partie à compléter</span></div></div>';
      if (!x.F.length) h += '<p class="vide">Pas encore de fiche ' + g + ' pour votre école.' + (g === 'DGS' ? ' Vous pouvez la commencer avec « + Nouvelle fiche ».' : ' Elle est créée par le pédagogue ou automatiquement avec la fiche DGS.') + '</p>';
      else h += '<div style="overflow-x:auto"><table><thead><tr><th>École</th><th>Statut</th><th>' + AGENT_G[g] + '</th><th>Ma signature</th><th>Ce qu\'il me reste à faire</th><th>Ce qui reste pour terminer la fiche</th><th>Dernière modification</th><th></th></tr></thead><tbody>' +
        x.F.map(function (f) {
          var mq = f.statut === 'Terminée' ? '<span class="ok">Fiche terminée</span>' : f.manque.length ? '<ul class="mq">' + f.manque.map(function (m) { return '<li>' + esc(m) + '</li>'; }).join('') + '</ul>' : '<span class="ok">Ma partie est faite</span>';
          var rs = f.statut === 'Terminée' ? '-' : f.reste.length ? '<ul class="mq">' + f.reste.slice(0, 4).map(function (m) { return '<li>' + esc(m) + '</li>'; }).join('') + (f.reste.length > 4 ? '<li>…</li>' : '') + '</ul>' : '<span class="ok">Prête : l\'agent peut cliquer sur « Terminer »</span>';
          return '<tr><td><b>' + esc(f.ecole || '(sans nom)') + '</b><small>' + esc(f.code || '-') + ' · ' + esc(f.id) + '</small></td><td>' + tg(f.statut) + '</td>' +
            '<td>' + (f.agent ? esc(f.agent) + '<small>' + (f.signe_agent ? 'a signé' : 'n\'a pas encore signé') + '</small>' : '<small>pas encore d\'agent</small>') + '</td>' +
            '<td>' + (f.signe_dir ? '<span class="ok">Signée</span>' : '<span class="tag">À signer</span>') + '</td><td>' + mq + '</td><td>' + rs + '</td>' +
            '<td>' + dt(f.ts) + '<small>' + esc(f.par || '') + '</small></td><td><button type="button" class="b" data-o="' + esc(f.id) + '" data-g="' + g + '">Ouvrir</button></td></tr>';
        }).join('') + '</tbody></table></div>';
      h += '</div>';
    });
    var A = D.activite.slice(0, 12);
    h += '<div class="bx"><h3>Mes derniers enregistrements</h3>' + (A.length ? '<ul class="li">' + A.map(function (a) { return '<li>' + esc(a.message) + (a.nombre > 1 ? ' (' + a.nombre + ' enregistrements)' : '') + '<small>' + dt(a.debut) + '</small></li>'; }).join('') + '</ul>' : '<p class="vide">Aucun enregistrement ces 60 derniers jours.</p>') + '</div>';
    B.innerHTML = h;
    B.querySelectorAll('button[data-o]').forEach(function (b) { b.onclick = function () { ouvrirFiche(b.getAttribute('data-o'), b.getAttribute('data-g')); }; });
    animer(B);
  }

  /* ---------- v96 : rapport d'activité individuel en PDF (présentation officielle, sans graphique) ---------- */
  function rapportPdf() {
    if (!D) return;
    var jp = window.jspdf; if (!jp || !jp.jsPDF) { alert('Le module PDF n\'est pas disponible sur cette page.'); return; }
    var L = listes(), doc = new jp.jsPDF({ unit: 'mm', format: 'a4' }), Wd = 210, M = 14, BL = [11, 42, 91], RD = [200, 16, 46], GR = [244, 242, 236], now = new Date();
    var aujd = jour(Date.now()), j7 = aujd - 6 * JOUR, j30 = aujd - 29 * JOUR, f7 = {}, e30 = 0;
    D.activite.forEach(function (a) { var k = jour(a.fin); if (k >= j30) e30 += a.nombre; if (k >= j7 && a.fiche) f7[a.fiche] = 1; });
    var pc = L.mes.length ? Math.round(L.ter.length * 100 / L.mes.length) : 0;
    var dj = function (ms) { return ms ? new Date(ms).toLocaleDateString('fr-FR') : '-'; };
    var hr = function (ms) { return ms ? new Date(ms).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) : ''; };
    var ecole = function (f) { return (f.ecole || '(sans nom)') + (f.code ? '\n' + f.code : ''); };
    var lieu = function (f) { return [f.departement, f.commune].filter(Boolean).join(' / ') || '-'; };

    // en-tête
    var logo = document.querySelector('header img'); try { if (logo) doc.addImage(logo.src, 'JPEG', M, 9, 22, 22); } catch (e) {}
    doc.setTextColor.apply(doc, BL); doc.setFont('helvetica', 'bold'); doc.setFontSize(9.5);
    doc.text("MINISTÈRE DE L'ÉDUCATION NATIONALE ET DE LA FORMATION PROFESSIONNELLE (MENFP)", M + 26, 14, { maxWidth: Wd - 2 * M - 26 });
    doc.setFontSize(8.5); doc.text(D.role === 'directeur' ? 'Direction du Génie Scolaire (DGS) et Direction de l\'Enseignement Fondamental (DEF)' : D.grille === 'DEF' ? "Direction de l'Enseignement Fondamental (DEF) - Diagnostic des 101 écoles EFACAP" : 'Direction du Génie Scolaire (DGS) - Évaluation des établissements scolaires', M + 26, 22);
    doc.setTextColor.apply(doc, RD); doc.setFontSize(13); doc.text("RAPPORT D'ACTIVITÉ INDIVIDUEL", Wd / 2, 39, { align: 'center' });
    doc.setTextColor.apply(doc, BL); doc.setFont('helvetica', 'normal'); doc.setFontSize(9);
    doc.text(D.nom + ' - ' + D.role_nom + ' - ' + (D.role === 'directeur' ? 'fiches de l\'école, grilles DGS et DEF' : 'grille ' + D.grille), Wd / 2, 44.5, { align: 'center' });
    doc.setDrawColor.apply(doc, RD); doc.setLineWidth(.8); doc.line(M, 48, Wd - M, 48);

    var y = 54, base = { margin: { left: M, right: M, top: 16, bottom: 18 }, theme: 'grid',
      styles: { font: 'helvetica', fontSize: 8.6, cellPadding: 1.8, lineColor: BL, lineWidth: .08, textColor: BL, valign: 'middle' },
      headStyles: { fillColor: BL, textColor: [255, 255, 255], fontStyle: 'bold' }, alternateRowStyles: { fillColor: [250, 249, 246] } };
    var titre = function (t) { if (y > 250) { doc.addPage(); y = 18; } doc.setFont('helvetica', 'bold'); doc.setFontSize(10.5); doc.setTextColor.apply(doc, BL); doc.text(t, M, y + 3); y += 6; };
    var table = function (o) { doc.autoTable(Object.assign({}, base, { startY: y }, o)); y = doc.lastAutoTable.finalY + 7; };
    var vide = function (t) { doc.setFont('helvetica', 'italic'); doc.setFontSize(9); doc.text(t, M, y + 3); y += 10; };

    if (D.role === 'directeur') { rapportDir(doc, base, M, Wd, BL, RD, GR, now, dj, hr, ecole, lieu); return; }
    titre('1. Identification');
    table({ body: [['Agent', D.nom], ['Fonction sur la plateforme', D.role_nom], ['Grille', D.grille === 'DEF' ? 'DEF - Grille nationale de diagnostic initial (101 EFACAP)' : 'DGS - Grille d\'évaluation des établissements scolaires'],
      ['Période couverte', 'Activité du ' + dj(j30) + ' au ' + dj(aujd) + ' (30 jours) ; état des fiches au ' + dj(now.getTime())], ['Date d\'édition', dj(now.getTime()) + ' à ' + hr(now.getTime())]],
      columnStyles: { 0: { fontStyle: 'bold', fillColor: GR, cellWidth: 52 } } });

    titre('2. Synthèse');
    table({ head: [['Indicateur', 'Valeur']], columnStyles: { 1: { halign: 'right', cellWidth: 40, fontStyle: 'bold' } }, body: [
      [D.voit_tout ? 'Fiches sur lesquelles j\'ai travaillé' : 'Fiches créées ou complétées', String(L.mes.length)],
      ['Fiches terminées', L.ter.length + ' (' + pc + ' %)'], ['Fiches en attente (signées par le directeur)', String(L.att.length)], ['Fiches en brouillon', String(L.bro.length)],
      [D.voit_tout ? 'Fiches ' + D.grille + ' en cours où ma partie reste à compléter' : 'Fiches où ma partie reste à compléter', String(L.afaire.length)],
      ['Ma partie faite, fiche pas encore terminée', String(L.fini.length)],
      ['Fiches travaillées ces 7 derniers jours', String(Object.keys(f7).length)], ['Enregistrements ces 30 derniers jours', String(e30)]]
      .concat(D.connexions_30j != null ? [['Connexions ces 30 derniers jours', String(D.connexions_30j)]] : []) });

    titre('3. Fiches où ma partie reste à compléter');
    if (L.afaire.length) table({ head: [['N°', 'École', 'Département / commune', 'Statut', 'Ce qui reste à faire', 'Dernière modification']],
      columnStyles: { 0: { cellWidth: 9, halign: 'right' }, 3: { cellWidth: 20 }, 5: { cellWidth: 30 } },
      body: L.afaire.map(function (f, i) { return [String(i + 1), ecole(f), lieu(f), f.statut, f.manque.map(function (x) { return '- ' + x; }).join('\n'), dj(f.ts) + ' ' + hr(f.ts) + (f.par ? '\npar ' + f.par : '')]; }) });
    else vide('Aucune : ma partie est faite sur toutes les fiches en cours.');

    titre('4. Liste de mes fiches');
    if (L.mes.length) table({ head: [['N°', 'École', 'Département / commune', 'Statut', 'Réponses (ma partie)', 'Dernière modification']],
      columnStyles: { 0: { cellWidth: 9, halign: 'right' }, 3: { cellWidth: 20 }, 4: { cellWidth: 22, halign: 'right' }, 5: { cellWidth: 30 } },
      body: L.mes.map(function (f, i) { return [String(i + 1), ecole(f), lieu(f), f.statut, String(f.reponses), dj(f.ts) + ' ' + hr(f.ts)]; }),
      didParseCell: function (c) { if (c.section === 'body' && c.column.index === 3) { c.cell.styles.fontStyle = 'bold'; c.cell.styles.textColor = c.cell.raw === 'Terminée' ? [30, 132, 73] : c.cell.raw === 'Brouillon' ? RD : BL; } } });
    else vide('Aucune fiche pour le moment.');

    titre("5. Journal d'activité (60 derniers jours)");
    if (D.activite.length) table({ head: [['Date', 'Heures', 'Fiche', 'Enregistrements']], columnStyles: { 0: { cellWidth: 24 }, 1: { cellWidth: 26 }, 3: { cellWidth: 28, halign: 'right' } },
      body: D.activite.map(function (a) { var m = /fiche (?:DGS|DEF) (\S+)(?: \((.*)\))?$/.exec(a.message || ''); return [dj(a.debut), hr(a.debut) + (a.fin - a.debut > 60000 ? ' - ' + hr(a.fin) : ''), m ? m[1] + (m[2] ? '\n' + m[2] : '') : (a.fiche || a.message), String(a.nombre)]; }) });
    else vide('Aucun enregistrement sur la période.');

    // visas
    if (y > 245) { doc.addPage(); y = 20; }
    y += 4; doc.setFont('helvetica', 'bold'); doc.setFontSize(9); doc.setTextColor.apply(doc, BL);
    var cw = (Wd - 2 * M - 10) / 2;
    [['Signature de l\'agent', D.nom], ['Visa du superviseur', 'Nom, fonction et date']].forEach(function (v, i) {
      var x = M + i * (cw + 10); doc.text(v[0], x, y); doc.setDrawColor.apply(doc, BL); doc.setLineWidth(.25); doc.rect(x, y + 2, cw, 24);
      doc.setFont('helvetica', 'normal'); doc.setFontSize(7.8); doc.text(v[1], x + 2, y + 24); doc.setFont('helvetica', 'bold'); doc.setFontSize(9); });

    var np = doc.getNumberOfPages();
    for (var i = 1; i <= np; i++) { doc.setPage(i); doc.setDrawColor(200); doc.setLineWidth(.2); doc.line(M, 286, Wd - M, 286); doc.setFont('helvetica', 'normal'); doc.setFontSize(7.5); doc.setTextColor(110);
      doc.text('MENFP · ' + D.grille + " - Rapport d'activité de " + D.nom + ' - édité le ' + dj(now.getTime()), M, 290); doc.text('Page ' + i + ' / ' + np, Wd - M, 290, { align: 'right' }); }
    doc.setProperties({ title: "Rapport d'activité - " + D.nom, creator: 'Plateforme DGS / DEF - MENFP' });
    var nom = 'Rapport_activite_' + D.nom.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9]+/g, '_').replace(/^_|_$/g, '') + '_' + now.toISOString().slice(0, 10) + '.pdf';
    try { var w = window.open(doc.output('bloburl'), '_blank'); if (!w) doc.save(nom); } catch (e) { doc.save(nom); }
  }

  /* v99 : rapport PDF du directeur : synthèse puis fiches grille par grille */
  function rapportDir(doc, base, M, Wd, BL, RD, GR, now, dj, hr, ecole, lieu) {
    var y = 54;
    var titre = function (t) { if (y > 250) { doc.addPage(); y = 18; } doc.setFont('helvetica', 'bold'); doc.setFontSize(10.5); doc.setTextColor.apply(doc, BL); doc.text(t, M, y + 3); y += 6; };
    var table = function (o) { doc.autoTable(Object.assign({}, base, { startY: y }, o)); y = doc.lastAutoTable.finalY + 7; };
    var vide = function (t) { doc.setFont('helvetica', 'italic'); doc.setFontSize(9); doc.text(t, M, y + 3); y += 10; };
    var ex = D.fiches[0] || {};
    titre('1. Identification');
    table({ body: [['Directeur / directrice', D.nom], ['École', (ex.ecole || '-') + (D.ecoles && D.ecoles.length ? ' (code ' + D.ecoles.join(', ') + ')' : '')], ['Département / commune', lieu(ex)],
      ['Date d\'édition', dj(now.getTime()) + ' à ' + hr(now.getTime())]], columnStyles: { 0: { fontStyle: 'bold', fillColor: GR, cellWidth: 52 } } });
    titre('2. Synthèse par grille');
    var S = ['DGS', 'DEF'].map(function (g) { var x = parGrille(g); return [g === 'DGS' ? 'DGS - Évaluation de l\'établissement' : 'DEF - Diagnostic initial EFACAP', String(x.F.length), String(x.ter.length), String(x.att.length), String(x.bro.length), String(x.afaire.length)]; });
    table({ head: [['Grille', 'Fiches', 'Terminées', 'En attente', 'Brouillons', 'Ma partie à compléter']], body: S,
      columnStyles: { 1: { halign: 'right', cellWidth: 16 }, 2: { halign: 'right', cellWidth: 20 }, 3: { halign: 'right', cellWidth: 20 }, 4: { halign: 'right', cellWidth: 20 }, 5: { halign: 'right', cellWidth: 34 } } });
    ['DGS', 'DEF'].forEach(function (g, i) {
      var x = parGrille(g);
      titre((3 + i) + '. ' + (g === 'DGS' ? 'Grille DGS - Évaluation de l\'établissement' : 'Grille DEF - Diagnostic initial EFACAP'));
      if (!x.F.length) { vide('Pas encore de fiche ' + g + ' pour cette école.'); return; }
      table({ head: [['Fiche', 'Statut', AGENT_G[g], 'Ma signature', 'Ce qu\'il me reste à faire', 'Ce qui reste pour terminer', 'Dernière modif.']],
        columnStyles: { 0: { cellWidth: 30 }, 1: { cellWidth: 18 }, 3: { cellWidth: 18 }, 6: { cellWidth: 24 } },
        body: x.F.map(function (f) { return [ecole(f) + '\n' + f.id, f.statut, f.agent ? f.agent + (f.signe_agent ? '\n(a signé)' : '\n(pas signé)') : '-', f.signe_dir ? 'Signée' : 'À signer',
          f.statut === 'Terminée' ? 'Fiche terminée' : (f.manque.length ? f.manque.map(function (m) { return '- ' + m; }).join('\n') : 'Ma partie est faite'),
          f.statut === 'Terminée' ? '-' : (f.reste.length ? f.reste.map(function (m) { return '- ' + m; }).join('\n') : 'Prête à terminer'), dj(f.ts) + ' ' + hr(f.ts)]; }),
        didParseCell: function (c) { if (c.section === 'body' && c.column.index === 1) { c.cell.styles.fontStyle = 'bold'; c.cell.styles.textColor = c.cell.raw === 'Terminée' ? [30, 132, 73] : c.cell.raw === 'Brouillon' ? RD : BL; } } });
    });
    titre("5. Journal d'activité (60 derniers jours)");
    if (D.activite.length) table({ head: [['Date', 'Heure', 'Fiche', 'Enregistrements']], columnStyles: { 0: { cellWidth: 24 }, 1: { cellWidth: 20 }, 3: { cellWidth: 28, halign: 'right' } },
      body: D.activite.map(function (a) { return [dj(a.debut), hr(a.debut), a.message || a.fiche, String(a.nombre)]; }) });
    else vide('Aucun enregistrement sur la période.');
    if (y > 245) { doc.addPage(); y = 20; }
    y += 4; doc.setFont('helvetica', 'bold'); doc.setFontSize(9); doc.setTextColor.apply(doc, BL);
    var cw = (Wd - 2 * M - 10) / 2;
    [['Signature du directeur / de la directrice', D.nom], ['Visa de l\'inspecteur de zone / DDE', 'Nom, fonction et date']].forEach(function (v, i) {
      var x0 = M + i * (cw + 10); doc.text(v[0], x0, y); doc.setDrawColor.apply(doc, BL); doc.setLineWidth(.25); doc.rect(x0, y + 2, cw, 24);
      doc.setFont('helvetica', 'normal'); doc.setFontSize(7.8); doc.text(v[1], x0 + 2, y + 24); doc.setFont('helvetica', 'bold'); doc.setFontSize(9); });
    finPdf(doc, M, Wd, now, dj);
  }
  function finPdf(doc, M, Wd, now, dj) {
    var np = doc.getNumberOfPages();
    for (var i = 1; i <= np; i++) { doc.setPage(i); doc.setDrawColor(200); doc.setLineWidth(.2); doc.line(M, 286, Wd - M, 286); doc.setFont('helvetica', 'normal'); doc.setFontSize(7.5); doc.setTextColor(110);
      doc.text('MENFP · ' + (D.role === 'directeur' ? 'DGS / DEF' : D.grille) + " - Rapport d'activité de " + D.nom + ' - édité le ' + dj(now.getTime()), M, 290); doc.text('Page ' + i + ' / ' + np, Wd - M, 290, { align: 'right' }); }
    doc.setProperties({ title: "Rapport d'activité - " + D.nom, creator: 'Plateforme DGS / DEF - MENFP' });
    var nom = 'Rapport_activite_' + D.nom.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9]+/g, '_').replace(/^_|_$/g, '') + '_' + now.toISOString().slice(0, 10) + '.pdf';
    try { var w = window.open(doc.output('bloburl'), '_blank'); if (!w) doc.save(nom); } catch (e) { doc.save(nom); }
  }

  /* v99 : ouvrir une fiche demandée par l'adresse (#ouvrir=…), après le chargement de la liste */
  function ouvrirDepuisAdresse() {
    var m = /^#ouvrir=(.+)$/.exec(location.hash || ''); if (!m) return;
    var id = decodeURIComponent(m[1]);
    try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { location.hash = ''; }
    setTimeout(function () { window.dispatchEvent(new CustomEvent('dgs-ouvrir-fiche', { detail: { id: id, grille: GRILLE_PAGE } })); }, 50);
  }

  window.DGS_travail = {
    ouvrirDepuisAdresse: ouvrirDepuisAdresse,
    rapportPdf: function () { if (D) rapportPdf(); },
    ouvrir: function () { var m = boite(); m.classList.add('on'); document.documentElement.style.overflow = 'hidden'; FILTRE = 'afaire'; charger(); setTimeout(function () { var x = document.getElementById('mtbX'); if (x) x.focus(); }, 50); },
    fermer: fermer,
    roles: ['evaluateur', 'dgs', 'pedagogue', 'ingdef', 'directeur']
  };
})();
