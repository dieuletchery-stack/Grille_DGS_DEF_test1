/* =====================================================================
   Plateforme DGS / DEF - MENFP : mode sombre (bouton lune / soleil)
   ---------------------------------------------------------------------
   Les couleurs de la plateforme sont écrites dans les styles des pages. En mode sombre,
   ce script relit ces styles et remplace chaque couleur selon son rôle :
     - fonds clairs (crème, blanc)      -> bleu nuit
     - textes bleu marine               -> texte clair
     - bordures et ombres               -> versions adaptées au fond sombre
   Les barres bleu marine, le rouge, les images, les zones de signature et les PDF ne changent pas.
   Le choix est gardé dans le navigateur (localStorage « dgsTheme »).
   ===================================================================== */
(function () {
  'use strict';
  var CLE = 'dgsTheme';
  var mode = 'clair';
  try { mode = localStorage.getItem(CLE) === 'sombre' ? 'sombre' : 'clair'; } catch (e) {}

  /* ---------- Palette sombre ---------- */
  var FOND = { 'f4f2ec': '#0F1724', 'ffffff': '#172238', 'fff': '#172238', 'eef2f8': '#1F2C44', 'e9e6dd': '#1F2C44', 'd6deeb': '#2A3A57',
               'f8f7f3': '#172238', 'faf9f6': '#172238', 'fbfaf7': '#172238', 'f1efe8': '#1F2C44', 'ece9e1': '#1F2C44', 'e7ecf4': '#22304A' };
  var TEXTE = { '0b2a5b': '#E4EAF4', '123b7a': '#B8C7E0', '7c828c': '#9AA4B4', '000000': '#E4EAF4', '000': '#E4EAF4', '333333': '#D2D9E6', '1a1a1a': '#E4EAF4' };
  var BORD = { '0b2a5b': '#7F93B5', 'ffffff': '#2B3A55', 'fff': '#2B3A55', 'e9e6dd': '#2B3A55', 'd6deeb': '#34456A', 'f4f2ec': '#2B3A55', 'eef2f8': '#2B3A55' };

  var PROP_FOND = /^(background|background-color|background-image)$/;
  var PROP_TEXTE = /^(color|fill|stroke|caret-color|-webkit-text-fill-color|text-decoration-color|accent-color)$/;
  var PROP_BORD = /^(border|border-(top|right|bottom|left)(-color)?|border-color|outline|outline-color|box-shadow|column-rule|column-rule-color)$/;

  function rgba(s) { var m = /^rgba?\(\s*(\d+)[\s,]+(\d+)[\s,]+(\d+)(?:[\s,\/]+([\d.]+%?))?\s*\)$/i.exec(s); if (!m) return null; var a = m[4] == null ? 1 : (/%$/.test(m[4]) ? parseFloat(m[4]) / 100 : parseFloat(m[4])); return [+m[1], +m[2], +m[3], a]; }
  function neutre(v) { var mx = Math.max(v[0], v[1], v[2]), mn = Math.min(v[0], v[1], v[2]); return mx - mn < 90 || v[2] === mx; }   // gris ou bleuté
  function lum(r, g, b) { return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255; }
  function hexRgb(k) { if (k.length === 3) k = k.replace(/./g, '$&$&'); return [parseInt(k.slice(0, 2), 16), parseInt(k.slice(2, 4), 16), parseInt(k.slice(4, 6), 16)]; }
  function couleur(c, role) {
    var h = /^#([0-9a-f]{3,8})$/i.exec(c);
    if (h) {
      var k = h[1].toLowerCase(); if (k.length === 8) k = k.slice(0, 6); if (k.length === 4) k = k.slice(0, 3);
      var T = role === 'fond' ? FOND : role === 'texte' ? TEXTE : BORD;
      if (T[k]) return T[k];
      // couleurs non listées : règle générale selon la clarté
      var v0 = hexRgb(k), L = lum(v0[0], v0[1], v0[2]);
      if (role === 'fond' && L > 0.82) return L > 0.93 ? '#172238' : '#1F2C44';      // fonds très clairs -> surfaces sombres
      if (role === 'texte' && L < 0.3 && neutre(v0)) return '#E4EAF4';                // textes très foncés (gris, bleus) -> texte clair ; le rouge et le vert restent
      if (role === 'bord' && L > 0.82) return '#2B3A55';
      return c;
    }
    var v = rgba(c); if (!v) return c;
    var navy = v[0] === 11 && v[1] === 42 && v[2] === 91, blanc = v[0] === 255 && v[1] === 255 && v[2] === 255, creme = v[0] === 244 && v[1] === 242 && v[2] === 236, noir = v[0] === 0 && v[1] === 0 && v[2] === 0;
    if (navy) {
      if (role === 'ombre') return 'rgba(0,0,0,' + Math.min(1, v[3] * 2.2).toFixed(2) + ')';
      if (role === 'fond') return v[3] >= 0.5 ? c : 'rgba(228,234,244,' + (v[3] * 0.9).toFixed(3) + ')';   // bleu marine plein : gardé
      if (role === 'texte') return 'rgba(228,234,244,' + Math.max(v[3], 0.55).toFixed(3) + ')';
      return 'rgba(228,234,244,' + (v[3] * 0.75).toFixed(3) + ')';
    }
    if (creme && role === 'fond') return 'rgba(15,23,36,' + v[3] + ')';
    if (!blanc && role === 'fond' && v[3] > 0.5 && lum(v[0], v[1], v[2]) > 0.82) return 'rgba(31,44,68,' + v[3] + ')';
    if (role === 'texte' && v[3] > 0.5 && lum(v[0], v[1], v[2]) < 0.3 && neutre(v)) return 'rgba(228,234,244,' + v[3] + ')';
    if (blanc && role === 'fond' && v[3] > 0.5) return 'rgba(23,34,56,' + v[3] + ')';
    if (noir && role === 'texte') return '#E4EAF4';
    if (noir && role === 'ombre') return 'rgba(0,0,0,' + Math.min(1, v[3] * 1.6).toFixed(2) + ')';
    return c;
  }
  var RE_COUL = /#[0-9a-fA-F]{3,8}\b|rgba?\([^)]*\)/g;
  var RACC = ['background', 'border', 'border-top', 'border-right', 'border-bottom', 'border-left', 'border-color', 'outline'];
  function valeur(prop, v) {
    var role = PROP_FOND.test(prop) ? 'fond' : PROP_TEXTE.test(prop) ? 'texte' : prop === 'box-shadow' ? 'ombre' : PROP_BORD.test(prop) ? 'bord' : null;
    if (!role) return v;                 // les variables (--ink…) ne sont pas changées : elles servent à la fois de texte et de fond
    var r = v.replace(RE_COUL, function (c) { return couleur(c, role); });
    // variables de couleur : remplacées selon l'endroit où elles sont utilisées
    r = r.replace(/var\((--[\w-]+)\)/g, function (t, n) {
      if (role === 'texte') return /^--(ink|b|blue|texte|txt)$/.test(n) ? '#E4EAF4' : /^--(mut|b70|muted)$/.test(n) ? 'rgba(228,234,244,.72)' : t;
      if (role === 'fond') return /^--(bg|c|blue2|fond|creme)$/.test(n) ? '#0F1724' : /^--(card|w|carte|surface|blanc)$/.test(n) ? '#172238' : t;
      if (role === 'bord' || role === 'ombre') return /^--(line|b12|bord|ligne)$/.test(n) ? 'rgba(228,234,244,.16)' : /^--(ink|b|blue)$/.test(n) ? '#7F93B5' : t;
      return t;
    });
    return r;
  }

  /* ---------- Réécriture des feuilles de style ---------- */
  var ORIG = new WeakMap();             // règle CSS -> texte d'origine
  function regle(r) {
    if (r.cssRules) { for (var i = 0; i < r.cssRules.length; i++) regle(r.cssRules[i]); }
    if (!r.style || r.style.length === 0) return;
    if (r.selectorText && /\[data-notheme\]|\.notheme/.test(r.selectorText)) return;
    if (mode !== 'sombre') { if (ORIG.has(r)) { r.style.cssText = ORIG.get(r); ORIG.delete(r); } return; }
    if (ORIG.has(r)) return;            // déjà traitée
    var avant = r.style.cssText, change = false, L = [], vus = {};
    // raccourcis (« background: var(--card) ») : le navigateur ne les détaille pas, on les lit en entier
    RACC.forEach(function (p) { var v = r.style.getPropertyValue(p); if (v) { L.push([p, v, r.style.getPropertyPriority(p)]); vus[p] = 1; } });
    for (var j = 0; j < r.style.length; j++) {
      var p = r.style.item(j), base = p.replace(/-(color|image|top-color|right-color|bottom-color|left-color|width|style|position|size|repeat|attachment|origin|clip)$/, '');
      if (vus[base] || vus[p.replace(/-(top|right|bottom|left)-color$/, '')] ) continue;
      L.push([p, r.style.getPropertyValue(p), r.style.getPropertyPriority(p)]);
    }
    L.forEach(function (x) { var n = valeur(x[0], x[1]); if (n !== x[1]) { r.style.setProperty(x[0], n, x[2]); change = true; } });
    if (change) ORIG.set(r, avant);
  }
  function feuilles() {
    for (var i = 0; i < document.styleSheets.length; i++) {
      var s = document.styleSheets[i], R;
      if (s.ownerNode && (s.ownerNode.id === 'themeCss' || s.ownerNode.id === 'i18nCss')) continue;   // styles propres aux boutons
      try { R = s.cssRules; } catch (e) { continue; }   // feuille d'un autre site : ignorée
      if (!R) continue;
      for (var j = 0; j < R.length; j++) regle(R[j]);
    }
  }
  /* styles écrits directement sur les éléments (style="…") */
  var ATT = 'data-theme-o';
  function enLigne(el) {
    if (!el || el.nodeType !== 1 || !el.hasAttribute('style') || (el.closest && el.closest('[data-notheme]'))) return;
    if (mode !== 'sombre') { if (el.hasAttribute(ATT)) { el.setAttribute('style', el.getAttribute(ATT)); el.removeAttribute(ATT); } return; }
    var st = el.style, avant = el.getAttribute('style'), change = false;
    if (el.hasAttribute(ATT) && el.getAttribute('data-theme-n') === avant) return;   // déjà traité et inchangé
    for (var j = 0; j < st.length; j++) { var p = st.item(j), v = st.getPropertyValue(p), n = valeur(p, v); if (n !== v) { st.setProperty(p, n, st.getPropertyPriority(p)); change = true; } }
    if (change) { el.setAttribute(ATT, avant); el.setAttribute('data-theme-n', el.getAttribute('style')); }
  }
  function tousEnLigne(rac) { if (!rac || !rac.querySelectorAll) return; if (rac.nodeType === 1) enLigne(rac); var E = rac.querySelectorAll('[style]'); for (var i = 0; i < E.length; i++) enLigne(E[i]); }

  /* ---------- Compléments du mode sombre ---------- */
  function cssSombre() {
    if (document.getElementById('themeCss')) return;
    var s = document.createElement('style'); s.id = 'themeCss';
    s.textContent =
      'html[data-theme="sombre"]{color-scheme:dark}' +
      'html[data-theme="sombre"] canvas{background:#FFFFFF!important}' +                  /* zones de signature : toujours sur blanc */
      'html[data-theme="sombre"] img[src*="signature"],html[data-theme="sombre"] .sigimg,html[data-theme="sombre"] .sig img{background:#FFFFFF}' +
      'html[data-theme="sombre"] input::placeholder,html[data-theme="sombre"] textarea::placeholder{color:rgba(228,234,244,.45)!important}' +
      'html[data-theme="sombre"] option{background:#172238;color:#E4EAF4}' +
      'html[data-theme="sombre"] .gb .pile i.t,html[data-theme="sombre"] .gb .duo i.t,html[data-theme="sombre"] .gleg i.t,html[data-theme="sombre"] .chart .bar:not(.e),html[data-theme="sombre"] .hb .tr i:not(.br),html[data-theme="sombre"] .leg i:not(.br){background:#6F8DC0!important}' +   /* barres des graphiques lisibles */
      'html[data-theme="sombre"] ::-webkit-scrollbar{background:#0F1724}html[data-theme="sombre"] ::-webkit-scrollbar-thumb{background:#34456A;border-radius:8px}' +
      /* bouton */
      '.themesw{all:unset;box-sizing:border-box;display:inline-grid;place-items:center;width:34px;height:34px;border-radius:50%;border:1.5px solid currentColor;cursor:pointer;flex:none;vertical-align:middle;color:inherit}' +
      '.themesw svg{width:17px;height:17px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}' +
      '.themesw:focus-visible{outline:2px solid #C8102E;outline-offset:2px}' +
      '.themesw.dedans{width:auto;height:auto;border:0;border-left:1.5px solid currentColor;border-radius:0;padding:5px 9px;opacity:.85}' +
      '.themesw.dedans:hover{opacity:1}.themesw.dedans svg{width:15px;height:15px}' +
      '.langsw button[data-l]{padding:6px 7px!important}.themesw.dedans{padding:5px 7px}' +
      '.themesw.flottant{position:fixed;top:14px;z-index:9000;background:#FFFFFF;color:#0B2A5B;box-shadow:0 2px 10px rgba(11,42,91,.15)}' +
      'html[data-theme="sombre"] .themesw.flottant{background:#172238;color:#E4EAF4}' +
      'html[data-theme="sombre"] .langsw.sombre{color:#E4EAF4}html[data-theme="sombre"] .langsw.sombre button[aria-pressed="true"] span{color:#0F1724}' +
      'html[data-theme="sombre"] .langsw:not(.sombre):not(.flottant) button[aria-pressed="true"] span{color:#0B2A5B}' +
      'html[data-theme="sombre"] .langsw.flottant{background:#172238;color:#E4EAF4}html[data-theme="sombre"] .langsw.flottant button[aria-pressed="true"] span{color:#0F1724}';
    (document.head || document.documentElement).appendChild(s);
  }

  var LUNE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>';
  var SOLEIL = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4.5"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';
  function majBoutons() {
    var B = document.querySelectorAll('.themesw');
    for (var i = 0; i < B.length; i++) {
      var s = mode === 'sombre';
      B[i].innerHTML = s ? SOLEIL : LUNE;
      B[i].title = s ? 'Mode clair' : 'Mode sombre';
      B[i].setAttribute('aria-label', s ? 'Passer en mode clair' : 'Passer en mode sombre');
    }
  }
  /* un bouton est placé juste avant chaque bouton de langue FR / KR (accueil, connexion, barres des grilles) */
  function boutons() {
    var Z = document.querySelectorAll('[data-lang-switch]');
    for (var i = 0; i < Z.length; i++) {
      var z = Z[i];
      if (z.__theme) continue; z.__theme = true;
      var b = document.createElement('button');
      var fl = z.classList.contains('flottant') && !z.classList.contains('icone');   // v103 : en icônes, la lune va dans le même groupe
      b.type = 'button'; b.className = 'themesw' + (fl ? ' flottant' : ' dedans');
      b.addEventListener('click', function (ev) { ev.stopPropagation(); choisir(mode === 'sombre' ? 'clair' : 'sombre'); });
      if (fl) { z.parentNode.insertBefore(b, z); placerFlottant(b, z); }
      else z.appendChild(b);                // dans la pastille : FR | KR | lune
    }
    majBoutons();
  }
  function placerFlottant(b, z) {
    var f = function () { var r = z.getBoundingClientRect(); if (r.width) b.style.right = (window.innerWidth - r.left + 8) + 'px'; else b.style.right = '120px'; };
    f(); setTimeout(f, 300); window.addEventListener('resize', f);
  }

  function appliquer() {
    document.documentElement.setAttribute('data-theme', mode);
    cssSombre();
    feuilles();
    tousEnLigne(document.body);
    majBoutons();
  }
  function choisir(m) {
    mode = m === 'sombre' ? 'sombre' : 'clair';
    try { localStorage.setItem(CLE, mode); } catch (e) {}
    appliquer();
    try { window.dispatchEvent(new CustomEvent('dgs-theme', { detail: { theme: mode } })); } catch (e) {}
  }
  window.THEME = { choisir: choisir, mode: function () { return mode; } };

  /* styles et éléments ajoutés plus tard (fenêtres, messages, listes…) */
  var obs = new MutationObserver(function (L) {
    if (mode !== 'sombre') return;
    var feuille = false;
    for (var i = 0; i < L.length; i++) {
      var m = L[i];
      if (m.type === 'attributes') { enLigne(m.target); continue; }
      for (var j = 0; j < m.addedNodes.length; j++) {
        var n = m.addedNodes[j];
        if (n.nodeType !== 1) continue;
        if (n.tagName === 'STYLE' || n.tagName === 'LINK') feuille = true;
        else tousEnLigne(n);
      }
    }
    if (feuille) feuilles();
  });

  // dès le chargement : fond sombre immédiat pour éviter un éclair blanc
  if (mode === 'sombre') {
    document.documentElement.setAttribute('data-theme', 'sombre');
    var pre = document.createElement('style'); pre.textContent = 'html[data-theme="sombre"],html[data-theme="sombre"] body{background:#0F1724!important}';
    (document.head || document.documentElement).appendChild(pre);
  }
  function demarrer() {
    appliquer(); boutons();
    obs.observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['style'] });
    setTimeout(boutons, 50);        // les boutons FR / KR sont créés au même moment
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', demarrer); else demarrer();
})();
