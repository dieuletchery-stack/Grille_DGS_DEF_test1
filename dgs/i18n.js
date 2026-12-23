/* =====================================================================
   Plateforme DGS / DEF - MENFP : choix de la langue (Français / Kreyòl ayisyen)
   ---------------------------------------------------------------------
   - Les textes de la plateforme sont écrits en français. Quand l'utilisateur choisit
     « Kreyòl », chaque texte affiché est remplacé par sa traduction (dictionnaire
     i18n_kr.js, généré depuis build/i18n_kr.json, facile à relire et corriger).
   - Les VALEURS enregistrées (choix des listes, cases, statuts) restent en français
     dans la base : rapports, statistiques et exports restent cohérents.
   - Les PDF (jsPDF + AutoTable) et les fichiers Excel (SheetJS) sont traduits au
     moment où ils sont produits.
   - La langue est gardée dans le navigateur et, si l'utilisateur est connecté,
     dans son compte (elle le suit sur tous les ordinateurs).
   ===================================================================== */
(function () {
  'use strict';
  var CLE = 'dgsLang';
  var lang = 'fr';
  try { lang = localStorage.getItem(CLE) === 'kr' ? 'kr' : 'fr'; } catch (e) {}

  var D = window.I18N_KR || {};          // texte français exact -> créole
  /* Messages avec des valeurs variables : [expression, traduction, options].
     Dans la traduction, $1, $2… reprennent les morceaux capturés ; {1}, {2}… les reprennent TRADUITS.
     Option « x » : le motif ne s'applique qu'au texte entier (jamais à l'intérieur d'une phrase). */
  var PAT = [];
  (window.I18N_KR_PAT || []).forEach(function (p) {
    var o = p[2] || '';
    try { PAT.push({ e: new RegExp('^' + p[0] + '$'), g: o.indexOf('x') >= 0 || o.indexOf('d') >= 0 ? null : new RegExp(p[0], 'g'), r: p[1], dernier: o.indexOf('d') >= 0 }); } catch (e) {}
  });
  var prof = 0;
  function remplacer(re, txt, r) {
    return txt.replace(re, function () {
      var g = arguments;
      return r.replace(/\$(\d)/g, function (_, n) { return g[+n] == null ? '' : g[+n]; })
              .replace(/\{(\d)\}/g, function (_, n) {
                var v = g[+n];
                if (v == null) return '';
                if (prof >= 4) return v;                 // garde-fou contre les boucles
                prof++; try { return tr(v); } finally { prof--; }
              });
    });
  }
  // morceaux de phrases assemblés par le code : remplacés à l'intérieur d'un texte plus long
  var FRAG = Object.keys(D).filter(function (k) { return k.length >= 10 && /\s/.test(k); })
                           .sort(function (a, b) { return b.length - a.length; });

  var norm = function (s) { return String(s).replace(/\s+/g, ' ').trim(); };

  /* Traduction d'un texte (sans effet en français) */
  function tr(s) {
    if (lang !== 'kr' || s == null) return s;
    s = String(s);
    var k = norm(s);
    if (!k || !/[A-Za-zÀ-ÿ]/.test(k)) return s;
    var debut = s.match(/^\s*/)[0], fin = s.match(/\s*$/)[0];
    if (Object.prototype.hasOwnProperty.call(D, k)) return debut + D[k] + fin;
    // ponctuation finale séparée (« Texte : », « Texte… »)
    var m = /^(.*?)(\s*[:.…!?]+)$/.exec(k);
    if (m && Object.prototype.hasOwnProperty.call(D, m[1])) return debut + D[m[1]] + m[2] + fin;
    var i, r = k, change = false;
    // 1) motifs précis sur le texte entier
    for (i = 0; i < PAT.length; i++) if (!PAT[i].dernier && PAT[i].e.test(r)) { var x = remplacer(PAT[i].e, r, PAT[i].r); if (x !== r) return debut + x + fin; }
    // 2) morceaux connus et motifs à l'intérieur d'un texte plus long
    if (k.length >= 12) {
      for (i = 0; i < FRAG.length; i++) if (r.indexOf(FRAG[i]) >= 0) { r = r.split(FRAG[i]).join(D[FRAG[i]]); change = true; }
      for (i = 0; i < PAT.length; i++) if (PAT[i].g) { var r2 = remplacer(PAT[i].g, r, PAT[i].r); if (r2 !== r) { r = r2; change = true; } }
    }
    // 3) dernier recours : libellés composés (« Question : réponse », « B.3 Question », « Texte (précision) »…)
    for (i = 0; i < PAT.length; i++) if (PAT[i].dernier && PAT[i].e.test(r)) { var y = remplacer(PAT[i].e, r, PAT[i].r); if (y !== r) return debut + y + fin; }
    return change ? debut + r + fin : s;
  }

  /* ---------- Traduction de la page ---------- */
  var ATTRS = ['placeholder', 'title', 'aria-label', 'alt'];
  var TXT = new WeakMap();               // nœud texte -> {o: original, t: traduction affichée}
  var EXCLU = 'script,style,textarea,noscript,[data-notr],.notr,[contenteditable="true"]';
  var occupe = false;

  function exclu(el) { return !el || (el.closest && el.closest(EXCLU)); }

  function texte(n) {
    var p = n.parentNode;
    if (!p || p.nodeType !== 1 || exclu(p)) return;
    var e = TXT.get(n), cur = n.nodeValue;
    var o = (e && cur === e.t) ? e.o : cur;              // l'application a pu changer le texte depuis
    if (lang !== 'kr') { if (e && cur === e.t) n.nodeValue = e.o; TXT.delete(n); return; }
    var t = tr(o);
    if (t === o) { TXT.delete(n); return; }
    // une option sans « value » prendrait le texte traduit comme valeur : on fige la valeur française
    if (p.tagName === 'OPTION' && !p.hasAttribute('value')) p.setAttribute('value', norm(o));
    TXT.set(n, { o: o, t: t });
    if (cur !== t) n.nodeValue = t;
  }

  function attributs(el) {
    // le CONTENU d'une zone de saisie n'est jamais traduit, mais ses libellés (placeholder, title…) oui
    if (el.tagName === 'TEXTAREA' ? exclu(el.parentElement) : exclu(el)) return;
    for (var i = 0; i < ATTRS.length; i++) {
      var a = ATTRS[i], v = el.getAttribute(a);
      if (v == null) continue;
      var ko = 'data-fr-' + a, kt = 'data-kr-' + a;
      var o = (el.getAttribute(kt) === v && el.hasAttribute(ko)) ? el.getAttribute(ko) : v;
      if (lang !== 'kr') { if (el.hasAttribute(ko) && el.getAttribute(kt) === v) el.setAttribute(a, o); el.removeAttribute(ko); el.removeAttribute(kt); continue; }
      var t = tr(o);
      if (t === o) continue;
      el.setAttribute(ko, o); el.setAttribute(kt, t);
      if (v !== t) el.setAttribute(a, t);
    }
  }

  var FILTRE = { acceptNode: function (n) { return n.nodeType === 1 && n.matches && n.matches(EXCLU) ? 2 /* rejeter le sous-arbre */ : 1; } };
  function parcourir(racine) {
    if (!racine) return;
    if (racine.nodeType === 3) { texte(racine); return; }
    if (racine.nodeType !== 1 && racine.nodeType !== 9 && racine.nodeType !== 11) return;
    if (racine.nodeType === 1) { attributs(racine); if (exclu(racine)) return; }
    var w = document.createTreeWalker(racine, 5 /* éléments + textes */, FILTRE), n;
    if (racine.querySelectorAll) { var T = racine.querySelectorAll('textarea'); for (var j = 0; j < T.length; j++) attributs(T[j]); }
    while ((n = w.nextNode())) { if (n.nodeType === 3) texte(n); else attributs(n); }
  }

  var obs = new MutationObserver(function (L) {
    if (occupe) return;
    occupe = true;
    try {
      for (var i = 0; i < L.length; i++) {
        var m = L[i];
        if (m.type === 'childList') for (var j = 0; j < m.addedNodes.length; j++) parcourir(m.addedNodes[j]);
        else if (m.type === 'characterData') texte(m.target);
        else if (m.type === 'attributes' && m.target.nodeType === 1) attributs(m.target);
      }
    } finally { occupe = false; }
  });
  function observer() {
    obs.observe(document.documentElement, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  }

  function tout() {
    occupe = true;
    try { parcourir(document.documentElement); } finally { occupe = false; }
    document.documentElement.setAttribute('lang', lang === 'kr' ? 'ht' : 'fr');
    document.documentElement.classList.remove('i18n-attente');
    majBoutons();
  }

  /* ---------- Boîtes natives ---------- */
  var _alert = window.alert, _confirm = window.confirm, _prompt = window.prompt;
  window.alert = function (m) { return _alert.call(window, tr(m)); };
  window.confirm = function (m) { return _confirm.call(window, tr(m)); };
  window.prompt = function (m, d) { return _prompt.call(window, tr(m), d); };

  /* ---------- PDF (jsPDF + AutoTable) ---------- */
  function trCellule(c) {
    if (typeof c === 'string') return tr(c);
    if (c && typeof c === 'object' && typeof c.content === 'string') { var x = {}; for (var k in c) x[k] = c[k]; x.content = tr(c.content); return x; }
    return c;
  }
  function trLignes(L) { return Array.isArray(L) ? L.map(function (r) { return Array.isArray(r) ? r.map(trCellule) : (r && typeof r === 'object' ? (function () { var x = {}; for (var k in r) x[k] = trCellule(r[k]); return x; })() : r); }) : L; }
  function trTexte(t) { return Array.isArray(t) ? t.map(function (x) { return typeof x === 'string' ? tr(x) : x; }) : (typeof t === 'string' ? tr(t) : t); }
  function brancherPDF() {
    var J = window.jspdf && window.jspdf.jsPDF;
    if (!J || !J.API || J.API.__i18n) return;
    J.API.__i18n = true;
    // jsPDF crée ses fonctions (text, splitTextToSize…) à la construction de chaque document :
    // on les enveloppe au moment où le document est prêt (événement « initialized » prévu pour les extensions)
    var envelopper = function (doc) {
      if (!doc || doc.__i18nDoc) return;
      doc.__i18nDoc = true;
      var avant = function (nom, idx, f) {
        var o = doc[nom];
        if (typeof o !== 'function') return;
        doc[nom] = function () { var a = Array.prototype.slice.call(arguments); if (lang === 'kr') a[idx] = f(a[idx]); return o.apply(this, a); };
      };
      avant('text', 0, trTexte);
      avant('splitTextToSize', 0, trTexte);
      avant('getTextWidth', 0, trTexte);
      avant('getStringUnitWidth', 0, trTexte);
      avant('autoTable', 0, function (o) {
        if (!o || typeof o !== 'object' || Array.isArray(o)) return o;
        var x = {}; for (var k in o) x[k] = o[k];
        ['head', 'body', 'foot'].forEach(function (k) { if (x[k]) x[k] = trLignes(x[k]); });
        if (x.columns) x.columns = x.columns.map(function (c) { if (c && typeof c.header === 'string') { var y = {}; for (var k in c) y[k] = c[k]; y.header = tr(c.header); return y; } return c; });
        return x;
      });
      avant('setProperties', 0, function (o) { if (!o || typeof o !== 'object') return o; var x = {}; for (var k in o) x[k] = (k === 'title' || k === 'subject') && typeof o[k] === 'string' && o[k].indexOf('DGSDATA') < 0 ? tr(o[k]) : o[k]; return x; });
    };
    // chaque « new jsPDF(...) » passe par ce Proxy : le document est enveloppé une fois complètement construit
    if (window.Proxy && window.Reflect) {
      window.jspdf.jsPDF = new Proxy(J, { construct: function (cible, args, nt) { var d = Reflect.construct(cible, args, nt); envelopper(d); return d; } });
    }
  }

  /* ---------- Excel (SheetJS) ---------- */
  function brancherXLSX() {
    var X = window.XLSX;
    if (!X || !X.utils || X.utils.__i18n) return;
    var U = X.utils, _aoa = U.aoa_to_sheet, _json = U.json_to_sheet, _add = U.sheet_add_aoa, _book = U.book_append_sheet;
    var trAoa = function (L) { return Array.isArray(L) ? L.map(function (r) { return Array.isArray(r) ? r.map(function (c) { return typeof c === 'string' ? tr(c) : c; }) : r; }) : L; };
    U.aoa_to_sheet = function (L) { var a = Array.prototype.slice.call(arguments); a[0] = trAoa(L); return _aoa.apply(this, a); };
    if (_add) U.sheet_add_aoa = function (ws, L) { var a = Array.prototype.slice.call(arguments); a[1] = trAoa(L); return _add.apply(this, a); };
    U.json_to_sheet = function (L) {
      var a = Array.prototype.slice.call(arguments);
      if (Array.isArray(L)) a[0] = L.map(function (o) { var x = {}; for (var k in o) x[tr(k)] = typeof o[k] === 'string' ? tr(o[k]) : o[k]; return x; });
      return _json.apply(this, a);
    };
    U.book_append_sheet = function (wb, ws, nom) { var a = Array.prototype.slice.call(arguments); if (typeof nom === 'string') a[2] = String(tr(nom)).replace(/[\\\/?*\[\]:]/g, ' ').slice(0, 31); return _book.apply(this, a); };
    U.__i18n = true;
  }
  function brancher() { brancherPDF(); brancherXLSX(); }

  /* ---------- Bouton de langue FR / KR ---------- */
  function css() {
    if (document.getElementById('i18nCss')) return;
    var s = document.createElement('style'); s.id = 'i18nCss';
    s.textContent = '.langsw{display:inline-flex;align-items:center;border:1.5px solid currentColor;border-radius:999px;overflow:hidden;font:700 12.5px/1 inherit;letter-spacing:.04em;vertical-align:middle;flex:none}' +
      '.langsw button{all:unset;cursor:pointer;padding:6px 10px;color:inherit;opacity:.75}' +
      '.langsw button[aria-pressed="true"]{background:currentColor;opacity:1}' +
      '.langsw button[aria-pressed="true"] span{color:#0B2A5B}' +
      '.langsw.sombre button[aria-pressed="true"] span{color:#FFFFFF}' +
      '.langsw.sombre{color:#0B2A5B}' +
      '.langsw button:focus-visible{outline:2px solid #C8102E;outline-offset:-2px}' +
      '.langsw.flottant{position:fixed;top:14px;right:16px;z-index:9000;background:#FFFFFF;color:#0B2A5B;box-shadow:0 2px 10px rgba(11,42,91,.15)}' +
      '.langsw.flottant button[aria-pressed="true"] span{color:#FFFFFF}' +
      /* v94 : variante en icônes (bandeau bleu en haut à droite) : globe + langue en cours, puis lune / soleil */
      '.langsw.icone{border:0;border-radius:0;overflow:visible;gap:8px;color:#FFFFFF}' +
      '.langsw.icone button,.langsw.icone .themesw{all:unset;box-sizing:border-box;cursor:pointer;width:42px;height:42px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;position:relative;border:1.5px solid rgba(255,255,255,.55);background:rgba(255,255,255,.08);color:#FFFFFF;opacity:1}' +
      '.langsw.icone button:hover,.langsw.icone .themesw:hover{background:rgba(255,255,255,.2);border-color:#FFFFFF}' +
      '.langsw.icone button svg,.langsw.icone .themesw svg{width:21px;height:21px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}' +
      '.langsw.icone .lc{position:absolute;right:-5px;bottom:-5px;background:#C8102E;color:#FFFFFF;border-radius:999px;font:700 10px/1 sans-serif;padding:3px 4px;letter-spacing:.02em}' +
      '.langsw.icone button:focus-visible,.langsw.icone .themesw:focus-visible{outline:2px solid #FFFFFF;outline-offset:2px}' +
      /* v103 : page de connexion - icônes flottantes en haut à droite (blanches sur le panneau bleu, bleues sur fond clair) */
      '.langsw.flottant.icone{background:transparent;box-shadow:none;color:#FFFFFF}' +
      '@media(max-width:960px){.langsw.flottant.icone button,.langsw.flottant.icone .themesw{color:#0B2A5B;border-color:rgba(11,42,91,.3);background:#FFFFFF;box-shadow:0 2px 8px rgba(11,42,91,.12)}' +
      '.langsw.flottant.icone button:hover,.langsw.flottant.icone .themesw:hover{background:#F4F2EC;border-color:#0B2A5B}' +
      'html[data-theme="sombre"] .langsw.flottant.icone button,html[data-theme="sombre"] .langsw.flottant.icone .themesw{color:#E4EAF4;background:#172238;border-color:rgba(228,234,244,.35)}}' +
      'html[data-theme="sombre"] .langsw.flottant.icone{background:transparent}';
    (document.head || document.documentElement).appendChild(s);
  }
  function majBoutons() {
    var B = document.querySelectorAll('.langsw button[data-l]');
    for (var i = 0; i < B.length; i++) B[i].setAttribute('aria-pressed', B[i].getAttribute('data-l') === lang ? 'true' : 'false');
    var G = document.querySelectorAll('.langsw button[data-bascule]');
    for (var j = 0; j < G.length; j++) {
      G[j].querySelector('.lc').textContent = lang === 'kr' ? 'KR' : 'FR';
      var t = lang === 'kr' ? 'Lang : Kreyòl - klike pou pase an fransè' : 'Langue : français - cliquer pour passer en kreyòl';
      G[j].title = t; G[j].setAttribute('aria-label', t);
    }
  }
  var GLOBE = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/></svg>';
  function boutons() {
    css();
    var Z = document.querySelectorAll('[data-lang-switch]');
    for (var i = 0; i < Z.length; i++) {
      var z = Z[i];
      if (z.__i18n) continue; z.__i18n = true;
      z.classList.add('langsw');
      z.setAttribute('role', 'group'); z.setAttribute('aria-label', 'Langue / Lang');
      z.setAttribute('data-notr', '');
      if (z.classList.contains('icone')) {   // v94 : un seul bouton globe qui passe d'une langue à l'autre
        z.innerHTML = '<button type="button" data-bascule="1">' + GLOBE + '<span class="lc">FR</span></button>';
        z.addEventListener('click', function (ev) { if (ev.target.closest('button[data-bascule]')) choisir(lang === 'kr' ? 'fr' : 'kr', true); });
      } else {
      z.innerHTML = '<button type="button" data-l="fr" lang="fr" title="Français"><span>FR</span></button><button type="button" data-l="kr" lang="ht" title="Kreyòl ayisyen"><span>KR</span></button>';
      z.addEventListener('click', function (ev) { var b = ev.target.closest('button[data-l]'); if (b) choisir(b.getAttribute('data-l'), true); });
      }
    }
    majBoutons();
  }

  /* ---------- Langue du compte ---------- */
  var urlApi = (function () { var s = document.currentScript && document.currentScript.src; return s ? s.replace(/[^\/]*$/, '') + 'api/' : 'api/'; })();
  var connecte = false;
  function enregistrerCompte() {
    if (!connecte || !window.fetch) return;
    try {
      fetch(urlApi + '?action=langue', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json', 'X-DGS': '1' }, body: JSON.stringify({ langue: lang }) }).catch(function () {});
    } catch (e) {}
  }

  function choisir(l, parUtilisateur) {
    l = l === 'kr' ? 'kr' : 'fr';
    var change = l !== lang;
    lang = l;
    try { localStorage.setItem(CLE, l); } catch (e) {}
    if (change) tout(); else majBoutons();
    if (parUtilisateur) enregistrerCompte();
    try { window.dispatchEvent(new CustomEvent('dgs-langue', { detail: { langue: lang } })); } catch (e) {}
  }

  window.I18N = {
    tr: tr,
    langue: function () { return lang; },
    choisir: function (l) { choisir(l, true); },
    /* appelée par la page après la connexion : la langue du compte l'emporte */
    compte: function (l) { connecte = true; if (l === 'kr' || l === 'fr') { if (l !== lang) choisir(l, false); } else enregistrerCompte(); },
    deconnecte: function () { connecte = false; },
    rafraichir: function () { brancher(); tout(); }
  };

  function demarrer() { brancher(); boutons(); tout(); observer(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', demarrer); else demarrer();
  window.addEventListener('load', function () { brancher(); });
  // en créole, on traduit aussi dès le chargement pour éviter un « flash » du français
  if (lang === 'kr') {
    document.documentElement.setAttribute('lang', 'ht');
    document.documentElement.classList.add('i18n-attente');
    var st = document.createElement('style'); st.textContent = 'html.i18n-attente body{visibility:hidden}';
    (document.head || document.documentElement).appendChild(st);
    setTimeout(function () { document.documentElement.classList.remove('i18n-attente'); }, 3000);   // sécurité
  }
  // bibliothèques chargées plus tard (PDF, Excel) : on les branche dès qu'elles existent
  var essais = 0, t = setInterval(function () { brancher(); if (++essais > 40 || (window.jspdf && window.XLSX && window.jspdf.jsPDF.API && window.jspdf.jsPDF.API.__i18n && window.XLSX.utils.__i18n)) clearInterval(t); }, 250);
})();
