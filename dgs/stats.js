/* Page d'accueil : tableau de bord statistique (grilles DGS et DEF).
   Données : api/index.php?action=stats_accueil (totaux seulement, aucun nom ni code d'école).
   Graphiques dessinés en SVG, sans bibliothèque externe (fonctionne hors ligne sous XAMPP). */
(function () {
  'use strict';
  var box = document.getElementById('statsTB');
  if (!box) return;

  var DEPTS = ['Artibonite', 'Centre', "Grand'Anse", 'Nippes', 'Nord', 'Nord-Est', 'Nord-Ouest', 'Ouest', 'Sud', 'Sud-Est'];
  var SECTEURS = ['Public', 'Congréganiste', 'Privé'];
  var NR = 'Non renseigné';
  var L = [], vue = 'ENS', fDep = '', fStat = '', nMasque = 0;
  var calme = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function $(s) { return box.querySelector(s); }
  function fmt(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' '); }

  /* ---------- filtres ---------- */
  function okStat(l) {
    if (!fStat) return true;
    return vue === 'ENS' ? l.s.split(',').indexOf(fStat) >= 0 : l.s === fStat;
  }
  function lignes(g) { return L.filter(function (l) { return l.g === g && (!fDep || l.d === fDep) && okStat(l); }); }
  function somme(T) { return T.reduce(function (a, l) { return a + l.n; }, 0); }
  function compte(T, cle) {
    var o = {}; T.forEach(function (l) { var k = l[cle] || NR; o[k] = (o[k] || 0) + l.n; }); return o;
  }

  /* ---------- graphiques SVG ---------- */
  // barres groupées : cats = libellés de l'axe, series = [{nom, cls, val:[...]}]
  function barres(cats, series, opt) {
    opt = opt || {};
    var lmax = cats.reduce(function (a, c) { return Math.max(a, String(c).length); }, 0);
    opt.rot = lmax * 7.6 > 940 / Math.max(cats.length, 1);   // libellés inclinés seulement s'ils ne tiennent pas à plat
    var W = 1000, H = opt.h || 330, g = 46, d = 12, h = 18, b = opt.rot ? 96 : 46;
    var max = 0; series.forEach(function (s) { s.val.forEach(function (v) { if (v > max) max = v; }); });
    if (!cats.length || !max) return '<p class="tbVide">Aucune donnée pour ces filtres.</p>';
    var pas = max <= 5 ? 1 : Math.pow(10, Math.floor(Math.log10(max)));
    if (max / pas > 8) pas *= 2; if (max / pas > 8) pas = pas / 2 * 5;
    var top = Math.ceil(max / pas) * pas, ih = H - h - b, iw = W - g - d, bw = iw / cats.length;
    var gw = Math.min(bw * 0.78, series.length * 34), sw = gw / series.length;
    var y = function (v) { return h + ih - v / top * ih; };
    var s = '<svg class="tbBar" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(opt.titre || '') + '">';
    for (var v = 0; v <= top + 1e-9; v += pas) {
      s += '<line class="tbGr" x1="' + g + '" x2="' + (W - d) + '" y1="' + y(v) + '" y2="' + y(v) + '"/>';
      s += '<text class="tbAx" x="' + (g - 8) + '" y="' + (y(v) + 4) + '" text-anchor="end">' + fmt(v) + '</text>';
    }
    cats.forEach(function (c, i) {
      var x0 = g + i * bw + (bw - gw) / 2;
      series.forEach(function (se, j) {
        var val = se.val[i] || 0, x = x0 + j * sw + 1.5, yy = y(val), hh = h + ih - yy;
        // vague : après la montée, les barres montent et descendent en boucle, en décalé d'un département à l'autre
        var d0 = i * 60 + j * 25, dv = 1000 + i * 220 + j * 70;
        var dl = 'style="animation-delay:' + d0 + 'ms' + (opt.vague ? ',' + dv + 'ms' : '') + '"';
        s += '<rect ' + dl + ' class="' + se.cls + '" x="' + x + '" y="' + yy + '" width="' + Math.max(sw - 3, 2) + '" height="' + Math.max(hh, val ? 1.5 : 0) + '" rx="2"><title>' + esc(c) + ' · ' + esc(se.nom) + ' : ' + fmt(val) + '</title></rect>';
        if (val && sw >= 16) s += '<text class="tbVal" style="--h:' + Math.round(hh) + ';animation-delay:' + (450 + d0) + 'ms' + (opt.vague ? ',' + dv + 'ms' : '') + '" x="' + (x + (sw - 3) / 2) + '" y="' + (yy - 5) + '" text-anchor="middle">' + fmt(val) + '</text>';
      });
      var cx = g + i * bw + bw / 2, ly = h + ih + 20;
      s += opt.rot
        ? '<text class="tbAx" text-anchor="end" transform="translate(' + (cx + 4) + ',' + (ly - 6) + ') rotate(-35)">' + esc(c.length > 22 ? c.slice(0, 21) + '…' : c) + '</text>'
        : '<text class="tbAx" x="' + cx + '" y="' + ly + '" text-anchor="middle">' + esc(c) + '</text>';
    });
    s += '<line class="tbAxe" x1="' + g + '" x2="' + (W - d) + '" y1="' + (h + ih) + '" y2="' + (h + ih) + '"/></svg>';
    return s + legende(series);
  }
  function legende(series) {
    return '<div class="tbLeg">' + series.map(function (s) { return '<span><i class="' + s.cls + '"></i>' + esc(s.nom) + '</span>'; }).join('') + '</div>';
  }
  // camembert (anneau si trou > 0) : parts = [{nom, cls, n}]
  function camembert(parts, trou) {
    var tot = parts.reduce(function (a, p) { return a + p.n; }, 0);
    if (!tot) return '<p class="tbVide">Aucune donnée pour ces filtres.</p>';
    var R = 100, C = 110, a = -Math.PI / 2, id = 'tbM' + (++nMasque), lab = '';
    var s = '<svg viewBox="0 0 220 220" class="tbPie" role="img"><defs><mask id="' + id + '"><circle class="tbBal" cx="' + C + '" cy="' + C + '" r="55" pathLength="100" transform="rotate(-90 ' + C + ' ' + C + ')"/></mask></defs><g mask="url(#' + id + ')">';
    parts.forEach(function (p) {
      if (!p.n) return;
      var t = p.n / tot * Math.PI * 2, x1 = C + R * Math.cos(a), y1 = C + R * Math.sin(a);
      var pc = Math.round(p.n / tot * 100) + ' %', tt = '<title>' + esc(p.nom) + ' : ' + fmt(p.n) + ' (' + pc + ')</title>';
      if (p.n === tot) s += '<circle class="' + p.cls + '" cx="' + C + '" cy="' + C + '" r="' + R + '">' + tt + '</circle>';
      else {
        var x2 = C + R * Math.cos(a + t), y2 = C + R * Math.sin(a + t);
        s += '<path class="' + p.cls + '" d="M' + C + ',' + C + 'L' + x1 + ',' + y1 + 'A' + R + ',' + R + ' 0 ' + (t > Math.PI ? 1 : 0) + ' 1 ' + x2 + ',' + y2 + 'Z">' + tt + '</path>';
      }
      if (p.n / tot >= 0.06) {
        var m = a + t / 2, rr = trou ? 80 : 62;
        lab += '<text class="tbPc" x="' + (C + rr * Math.cos(m)) + '" y="' + (C + rr * Math.sin(m) + 5) + '" text-anchor="middle">' + pc + '</text>';
      }
      a += t;
    });
    s += '</g>' + lab;
    if (trou) s += '<circle class="tbTrou" cx="' + C + '" cy="' + C + '" r="56"/><text class="tbTot" x="' + C + '" y="' + (C + 4) + '" text-anchor="middle"><tspan data-compte="' + tot + '">' + fmt(tot) + '</tspan></text><text class="tbAx" x="' + C + '" y="' + (C + 24) + '" text-anchor="middle">' + (vue === 'ENS' ? 'écoles' : 'fiches') + '</text>';
    s += '</svg>';
    return s + '<div class="tbLeg">' + parts.filter(function (p) { return p.n; }).map(function (p) {
      return '<span><i class="' + p.cls + '"></i>' + esc(p.nom) + ' <b>' + fmt(p.n) + '</b></span>';
    }).join('') + '</div>';
  }

  /* ---------- rendu ---------- */
  function rendu() {
    var ens = lignes('ENS'), dgs = lignes('DGS'), def = lignes('DEF');
    var T = vue === 'ENS' ? ens : (vue === 'DGS' ? dgs : def);
    var fiches = vue === 'ENS' ? somme(dgs) + somme(def) : somme(T);
    var deps = {}; T.forEach(function (l) { if (l.d) deps[l.d] = 1; });

    $('#tbK').innerHTML =
      tuile(fmt(somme(vue === 'ENS' ? ens : T)), vue === 'ENS' ? 'écoles évaluées' : 'écoles', '') +
      tuile(fmt(fiches), vue === 'ENS' ? 'fiches DGS et DEF' : 'fiches ' + vue, '') +
      tuile(fDep ? esc(fDep) : Object.keys(deps).length + ' / 10', fDep ? 'département choisi' : 'départements commencés', '');

    // 1. par département (ou par commune quand un département est choisi)
    var axe = fDep ? 'c' : 'd', cats;
    if (fDep) {
      var oc = {}; T.forEach(function (l) { var k = l.c || NR; oc[k] = (oc[k] || 0) + l.n; });
      cats = Object.keys(oc).sort(function (a, b) { return oc[b] - oc[a] || a.localeCompare(b, 'fr'); }).slice(0, 15);
    } else cats = DEPTS.slice();
    var val = function (TT, f) { return cats.map(function (c) { return somme(TT.filter(function (l) { return (l[axe] || NR) === c && (!f || f(l)); })); }); };
    var series;
    if (vue === 'ENS') series = [
      { nom: 'Écoles', cls: 'k1', val: val(ens) },
      { nom: 'Fiches DGS', cls: 'k2', val: val(dgs) },
      { nom: 'Fiches DEF', cls: 'k3', val: val(def) }];
    else series = [
      { nom: 'Total', cls: 'k1', val: val(T) },
      { nom: 'Terminées', cls: 'k4', val: val(T, function (l) { return l.s === 'Terminée'; }) },
      { nom: 'En attente', cls: 'k3', val: val(T, function (l) { return l.s === 'En attente'; }) },
      { nom: 'Brouillons', cls: 'k5', val: val(T, function (l) { return l.s === 'Brouillon'; }) }];
    $('#tbT1').textContent = fDep ? 'Répartition par commune · ' + fDep : 'Répartition par département';
    $('#tbG1').innerHTML = barres(cats, series, { titre: $('#tbT1').textContent, vague: 1 });

    // 2. secteur, milieu, statut
    var cs = compte(T, 'se');
    $('#tbG2').innerHTML = camembert(SECTEURS.map(function (k, i) { return { nom: k, cls: ['k1', 'k4', 'k2'][i], n: cs[k] || 0 }; })
      .concat([{ nom: NR, cls: 'k6', n: Object.keys(cs).reduce(function (a, k) { return SECTEURS.indexOf(k) < 0 ? a + cs[k] : a; }, 0) }]), 0);
    var cm = compte(T, 'mi');
    $('#tbG3').innerHTML = camembert([{ nom: 'Urbain', cls: 'k1', n: cm.Urbain || 0 }, { nom: 'Rural', cls: 'k4', n: cm.Rural || 0 },
      { nom: NR, cls: 'k6', n: Object.keys(cm).reduce(function (a, k) { return k !== 'Urbain' && k !== 'Rural' ? a + cm[k] : a; }, 0) }], 1);
    var F = vue === 'ENS' ? dgs.concat(def) : T, st = compte(F, 's');
    $('#tbT4').textContent = vue === 'ENS' ? 'État des fiches DGS et DEF' : 'État des fiches ' + vue;
    $('#tbG4').innerHTML = camembert([{ nom: 'Terminée', cls: 'k4', n: st['Terminée'] || 0 }, { nom: 'En attente', cls: 'k3', n: st['En attente'] || 0 },
      { nom: 'Brouillon', cls: 'k5', n: st.Brouillon || 0 }], 1).replace('>écoles<', '>fiches<');

    // 3. catégorie d'établissement
    var ct = compte(T, 'ty'), kc = Object.keys(ct).filter(function (k) { return k !== NR; }).sort(function (a, b) { return ct[b] - ct[a] || a.localeCompare(b, 'fr'); });
    if (ct[NR]) kc.push(NR);
    $('#tbG5').innerHTML = barres(kc, [{ nom: vue === 'ENS' ? 'Écoles' : 'Fiches ' + vue, cls: 'k1', val: kc.map(function (k) { return ct[k]; }) }], { h: 300, titre: "Nombre d'écoles par catégorie" });
    anime();
  }
  function anime() {
    box.classList.remove('tbAnim'); void box.offsetWidth; box.classList.add('tbAnim');
    compteurs();
  }
  function tuile(n, lib, cls) {
    var m = /^(\d+(?: \d{3})*)(.*)$/.exec(String(n));      // seul le premier nombre est animé (« 9 / 10 » → 9)
    var b = m ? '<span data-compte="' + m[1].replace(/ /g, '') + '">' + m[1] + '</span>' + m[2] : n;
    return '<div class="tbTuile ' + cls + '"><b>' + b + '</b><span>' + lib + '</span></div>';
  }
  // animation : les nombres montent de 0 à leur valeur
  function compteurs() {
    if (calme) return;
    box.querySelectorAll('[data-compte]').forEach(function (el) {
      var fin = +el.getAttribute('data-compte'), t0 = null, d = 900;
      if (!fin) return;
      el.textContent = '0';
      (function pas(t) {
        if (t0 === null) t0 = t;
        var k = Math.min((t - t0) / d, 1), e = 1 - Math.pow(1 - k, 3);
        el.textContent = fmt(Math.round(fin * e));
        if (k < 1) requestAnimationFrame(pas);
      })(performance.now());
    });
  }

  /* ---------- interface ---------- */
  function onglet(v) {
    vue = v;
    box.querySelectorAll('.tbOng button').forEach(function (b) { b.setAttribute('aria-selected', b.dataset.v === v ? 'true' : 'false'); });
    rendu();
  }
  box.querySelectorAll('.tbOng button').forEach(function (b) { b.addEventListener('click', function () { onglet(b.dataset.v); }); });
  $('#tbDep').innerHTML = '<option value="">Tous les départements</option>' + DEPTS.map(function (d) { return '<option>' + esc(d) + '</option>'; }).join('');
  $('#tbDep').addEventListener('change', function () { fDep = this.value; rendu(); });
  $('#tbSt').addEventListener('change', function () { fStat = this.value; rendu(); });
  $('#tbRaz').addEventListener('click', function () { fDep = fStat = ''; $('#tbDep').value = ''; $('#tbSt').value = ''; rendu(); });

  fetch('api/?action=stats_accueil', { credentials: 'same-origin', cache: 'no-store' })
    .then(function (r) { return r.json(); })
    .then(function (j) {
      if (!j || !j.ok) throw 0;
      L = j.lignes || [];
      $('#tbMaj').textContent = 'Mis à jour le ' + j.genere.slice(8, 10) + '/' + j.genere.slice(5, 7) + '/' + j.genere.slice(0, 4) + ' à ' + j.genere.slice(11);
      box.classList.remove('charge');
      if (calme || !('IntersectionObserver' in window)) { rendu(); return; }
      var io = new IntersectionObserver(function (e) {
        if (!e[0].isIntersecting) return;
        io.disconnect(); rendu();
      }, { threshold: 0.15 });
      io.observe(box);
    })
    .catch(function () { box.classList.remove('charge'); $('#tbK').innerHTML = '<p class="tbVide">Statistiques indisponibles pour le moment.</p>'; });
})();
