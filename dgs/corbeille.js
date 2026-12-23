/* Corbeille des fiches (administrateur) — v83
   Les fiches supprimées (DGS et DEF) y restent jusqu'à ce que l'administrateur les restaure
   ou les supprime définitivement. Utilise window.DGS_api / DGS_toast / DGS_confirmer et les styles .ctOv de carte.css. */
(function () {
  'use strict';
  var box = null, L = [], SEL = {}, avant = null, JOURS = 0;
  function $(s) { return box.querySelector(s); }
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function api() { return window.DGS_api.apply(null, arguments); }
  function toast(type, texte) { if (window.DGS_toast) window.DGS_toast({ type: type, texte: texte }); }
  function confirmer(q) { return Promise.resolve(window.DGS_confirmer ? window.DGS_confirmer(q) : window.confirm(q.texte)); }
  function fdate(ms) { if (!ms) return ''; var d = new Date(ms); return d.toLocaleDateString('fr-FR') + ', ' + d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }); }
  function choisis() { return Object.keys(SEL).filter(function (k) { return SEL[k]; }).map(Number); }

  function construire() {
    box = document.createElement('div');
    box.className = 'ctOv acOv cbOv'; box.id = 'corbeilleFiches'; box.hidden = true;
    box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-labelledby', 'cbTitre');
    box.innerHTML =
      '<div class="ctB"><div class="ctH"><div><h2 id="cbTitre">Corbeille des fiches</h2><p>Fiches DGS et DEF supprimées · visible seulement par l\'administrateur</p></div>' +
      '<button type="button" class="b ico ctX" aria-label="Fermer" title="Fermer"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>' +
      '<div class="ctC">' +
      '<p class="cbInfo" id="cbInfo"></p>' +
      '<div class="acaBar"><input type="search" id="cbQ" placeholder="Rechercher : école, code, numéro, commune…" aria-label="Rechercher dans la corbeille">' +
      '<select id="cbG" aria-label="Grille"><option value="">DGS et DEF</option><option value="DGS">Grille DGS</option><option value="DEF">Grille DEF</option></select>' +
      '<button type="button" class="b go" id="cbRes" disabled>Restaurer la sélection</button>' +
      '<button type="button" class="b dg" id="cbDel" disabled>Supprimer définitivement</button>' +
      '<button type="button" class="b dg" id="cbVid">Vider la corbeille</button></div>' +
      '<div class="acaTab"><table><thead><tr><th class="ck"><input type="checkbox" id="cbTout" aria-label="Tout cocher"></th><th>École</th><th>Grille · N°</th><th>Statut</th><th>Commune / Département</th><th>Auteur</th><th>Supprimée le</th><th></th></tr></thead><tbody id="cbT"></tbody></table></div>' +
      '<p class="ctPied">Une fiche restaurée retrouve toutes ses réponses, ses signatures et son statut. Elle est refusée si l\'école a déjà une autre fiche dans la même grille.</p></div></div>';
    document.body.appendChild(box);
    $('.ctX').onclick = fermer;
    box.addEventListener('keydown', function (e) { if (e.key === 'Escape') { e.stopPropagation(); fermer(); } });
    box.addEventListener('click', function (e) { if (e.target === box) fermer(); });
    $('#cbQ').oninput = $('#cbG').onchange = rendu;
    $('#cbTout').onchange = function () { var c = this.checked; filtre().forEach(function (f) { SEL[f.id] = c; }); rendu(); };
    $('#cbRes').onclick = function () { restaurer(choisis(), this); };
    $('#cbDel').onclick = function () { supprimer(choisis(), this); };
    $('#cbVid').onclick = function () { supprimer(null, this); };
  }

  function charger() {
    $('#cbT').innerHTML = '<tr><td colspan="8" class="acaVide">Chargement…</td></tr>';
    return api('GET', 'corbeille').then(function (j) {
      L = j.fiches || []; JOURS = j.jours || 0; SEL = {};
      rendu();
    }).catch(function (x) { $('#cbT').innerHTML = '<tr><td colspan="8" class="acaVide">Impossible de charger la corbeille : ' + esc(x && x.message || 'erreur') + '</td></tr>'; });
  }

  function filtre() {
    var q = $('#cbQ').value.trim().toLowerCase(), g = $('#cbG').value;
    return L.filter(function (f) {
      if (g && f.grille !== g) return false;
      return !q || [f.nom_etablissement, f.code_ecole, f.numero, f.commune, f.departement, f.auteur].join(' ').toLowerCase().indexOf(q) >= 0;
    });
  }

  function majBoutons() {
    var n = choisis().length;
    $('#cbRes').disabled = !n; $('#cbDel').disabled = !n; $('#cbVid').disabled = !L.length;
    $('#cbRes').textContent = n ? 'Restaurer la sélection (' + n + ')' : 'Restaurer la sélection';
    $('#cbDel').textContent = n ? 'Supprimer définitivement (' + n + ')' : 'Supprimer définitivement';
    var R = filtre(), c = R.filter(function (f) { return SEL[f.id]; }).length;
    $('#cbTout').checked = R.length > 0 && c === R.length; $('#cbTout').indeterminate = c > 0 && c < R.length;
    $('#cbInfo').textContent = L.length
      ? L.length + ' fiche(s) dans la corbeille. ' + (JOURS > 0 ? 'Elles sont effacées automatiquement après ' + JOURS + ' jours.' : 'Elles y restent tant que vous ne les supprimez pas définitivement.')
      : 'La corbeille est vide.';
  }

  function rendu() {
    var tb = $('#cbT'), R = filtre(); tb.innerHTML = '';
    if (!R.length) { tb.innerHTML = '<tr><td colspan="8" class="acaVide">' + (L.length ? 'Aucune fiche ne correspond à la recherche.' : 'La corbeille est vide.') + '</td></tr>'; majBoutons(); return; }
    R.forEach(function (f) {
      var tr = document.createElement('tr'); if (SEL[f.id]) tr.className = 'sel';
      tr.innerHTML = '<td class="ck"><input type="checkbox" aria-label="Choisir cette fiche"' + (SEL[f.id] ? ' checked' : '') + '></td>' +
        '<td><b data-notr>' + esc(f.nom_etablissement || '(sans nom)') + '</b><small data-notr>' + esc(f.code_ecole || '') + '</small></td>' +
        '<td><span class="cbG ' + (f.grille === 'DEF' ? 'def' : 'dgs') + '">' + esc(f.grille) + '</span><small data-notr>' + esc(f.numero) + '</small></td>' +
        '<td>' + esc(f.statut || '') + '</td>' +
        '<td data-notr>' + esc(f.commune || '') + (f.departement ? '<small>' + esc(f.departement) + '</small>' : '') + '</td>' +
        '<td data-notr>' + esc(f.auteur || '') + '</td>' +
        '<td>' + esc(fdate(f.supprime_le)) + (f.supprime_par_nom ? '<small>par <span data-notr>' + esc(f.supprime_par_nom) + '</span></small>' : '') + '</td><td class="cbA"></td>';
      tr.querySelector('input').onchange = function () { SEL[f.id] = this.checked; tr.classList.toggle('sel', this.checked); majBoutons(); };
      var b = document.createElement('button'); b.type = 'button'; b.className = 'b go'; b.textContent = 'Restaurer';
      b.onclick = function () { restaurer([f.id], b); };
      tr.querySelector('.cbA').appendChild(b);
      tb.appendChild(tr);
    });
    majBoutons();
  }

  function restaurer(ids, b) {
    if (!ids.length) return;
    b.disabled = true;
    api('POST', 'corbeille_restaurer', { ids: ids }).then(function (j) {
      if (j.restaurees.length) toast('ok', j.restaurees.length + ' fiche(s) restaurée(s) : elles sont de nouveau dans la liste des fiches.');
      j.refus.forEach(function (r) { toast('err', 'Non restaurée - ' + r); });
      if (window.DGS_rafraichir) try { window.DGS_rafraichir(); } catch (x) { }
      return charger();
    }).catch(function (x) { toast('err', x && x.message || 'Restauration impossible'); }).then(function () { b.disabled = false; });
  }

  function supprimer(ids, b) {
    var tout = ids === null, n = tout ? L.length : ids.length;
    if (!n) return;
    confirmer({ titre: tout ? 'Vider la corbeille ?' : 'Supprimer définitivement ?', danger: true,
      texte: n + ' fiche(s) seront effacées pour toujours. Elles ne pourront plus être restaurées.',
      ok: tout ? 'Vider la corbeille' : 'Supprimer définitivement' }).then(function (oui) {
      if (!oui) return;
      b.disabled = true;
      api('POST', 'corbeille_supprimer', tout ? { tout: 1 } : { ids: ids })
        .then(function (j) { toast('ok', j.supprimees + ' fiche(s) supprimée(s) définitivement.'); return charger(); })
        .catch(function (x) { toast('err', x && x.message || 'Suppression impossible'); })
        .then(function () { b.disabled = false; majBoutons(); });
    });
  }

  function ouvrir() {
    if (!box) construire();
    avant = document.activeElement; box.hidden = false; document.body.classList.add('ctOuvert');
    setTimeout(function () { $('.ctX').focus(); }, 0);
    charger();
  }
  function fermer() {
    if (!box || box.hidden) return;
    box.hidden = true; document.body.classList.remove('ctOuvert');
    if (avant && avant.focus) try { avant.focus(); } catch (x) { }
  }
  window.DGS_CORBEILLE = { ouvrir: ouvrir, fermer: fermer };
})();
