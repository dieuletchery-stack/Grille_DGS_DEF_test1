/* Codes d'activation des écoles (administrateur) — v78, simplifié en v103 (contacts enregistrés tout seuls, état de l'envoi, code de secours)
   - code d'activation secret par école : le directeur le saisit à la création de son compte → compte actif tout de suite ;
   - contact de vérification (téléphone / e-mail) : le directeur peut recevoir un code à 6 chiffres par SMS ou e-mail ;
   - sans code : le compte attend l'administrateur, puis est validé automatiquement après le délai de api/config.php.
   Le module utilise window.DGS_api / DGS_toast exposés par index.html et les styles de carte.css (fenêtre .ctOv). */
(function () {
  'use strict';
  var box = null, L = [], INFO = {}, avant = null;
  function $(s) { return box.querySelector(s); }
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function api() { return window.DGS_api.apply(null, arguments); }
  function toast(type, texte) { if (window.DGS_toast) window.DGS_toast({ type: type, texte: texte }); }
  function fdate(ms) { if (!ms) return ''; var d = new Date(ms); return d.toLocaleDateString('fr-FR') + ', ' + d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }); }

  function construire() {
    box = document.createElement('div');
    box.className = 'ctOv acOv'; box.id = 'activationEcoles'; box.hidden = true;
    box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-labelledby', 'acaTitre');
    box.innerHTML =
      '<div class="ctB"><div class="ctH"><div><h2 id="acaTitre">Codes d\'activation des écoles</h2><p>Comptes des directeurs · visible seulement par l\'administrateur</p></div>' +
      '<button type="button" class="b ico ctX" aria-label="Fermer" title="Fermer"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>' +
      '<div class="ctC">' +
      '<div class="acaEtat" id="acaEtat"></div>' +
      '<ol class="acaPas"><li><b>Écrivez le téléphone et/ou l\'e-mail</b> du directeur de chaque école (enregistré tout seul).</li>' +
      '<li>Quand il crée son compte, <b>il reçoit un code par SMS ou e-mail</b> : son compte est actif tout de suite.</li>' +
      '<li>Sans téléphone ni e-mail : donnez-lui le <b>code de secours</b> de l\'école (WhatsApp ou papier).</li></ol>' +
      '<div class="acaBar"><input type="search" id="acaQ" placeholder="Rechercher une école, un code, une commune…" aria-label="Rechercher une école">' +
      '<select id="acaF" aria-label="Filtrer les écoles"><option value="">Toutes les écoles</option><option value="contact">À compléter : sans téléphone ni e-mail</option><option value="sans">Sans compte directeur</option><option value="attente">Compte à valider</option><option value="actif">Compte actif</option></select>' +
      '<span class="acaNb" id="acaNb"></span>' +
      '<button type="button" class="b" id="acaGen" title="Créer un code de secours pour chaque école sans compte directeur">Générer les codes</button>' +
      '<button type="button" class="b" id="acaImp" title="Imprimer une carte par école avec son code de secours">Imprimer</button>' +
      '<button type="button" class="b" id="acaEssB" title="Créer 3 écoles d\'essai (ESSAI-01 à ESSAI-03) pour tester la création des comptes directeurs">Écoles d\'essai</button></div>' +
      '<div class="acaEss" id="acaEss" hidden></div>' +
      '<div class="acaTab"><table><thead><tr><th>École</th><th>Téléphone du directeur</th><th>E-mail du directeur</th><th>Compte directeur</th><th>Code de secours</th></tr></thead><tbody id="acaT"></tbody></table></div>' +
      '<p class="ctPied">Le téléphone et l\'e-mail sont saisis ici par l\'administrateur, jamais par le directeur. À la création du compte, le directeur n\'en voit qu\'une partie (ex. +509 •••• ••56).</p></div></div>';
    document.body.appendChild(box);
    var st = document.createElement('style'); st.textContent =
      '.acaEtat{display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin:0 0 12px}' +
      '.acaEtat .ch{display:inline-flex;align-items:center;gap:8px;border-radius:999px;padding:6px 14px;font-weight:700;font-size:14px;background:rgba(200,16,46,.1);color:#C8102E}' +
      '.acaEtat .ch.ok{background:rgba(30,132,73,.12);color:#1E8449}.acaEtat .ch i{width:9px;height:9px;border-radius:50%;background:currentColor}' +
      '.acaEtat .b{margin-left:auto}' +
      '.acaPas{margin:0 0 14px;padding:12px 16px 12px 34px;background:var(--card,#FFFFFF);border:1px solid var(--line,rgba(11,42,91,.15));border-radius:12px;font-size:14.5px;line-height:1.6}' +
      '.acaNb{font-size:13px;opacity:.75;margin-left:auto;white-space:nowrap}' +
      '.acaTab td input{width:100%;box-sizing:border-box;min-width:150px}.acaTab td.acaK{min-width:170px}' +
      '.acaTab .acaSv{display:block;font-size:12px;min-height:16px;margin-top:3px}.acaTab .acaSv.ok{color:#1E8449}.acaTab .acaSv.err{color:#C8102E}' +
      '.acaTab .acaCd{display:flex;flex-wrap:wrap;gap:6px;align-items:center}.acaTab .acaCd .acaCode{font-size:15px}' +
      '.acaTab .acaCd .b{display:inline-flex!important;flex-direction:row!important;align-items:center;gap:5px;padding:5px 10px!important;font-size:13px;min-height:0!important;height:auto!important;width:auto!important}' +
      '.acaTab .acaCd .b svg{width:15px!important;height:15px!important;fill:none!important;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;margin:0!important}' +
      '.acaTab .lnk{font-size:12.5px}' +
      '.acaTab tr.manque td:first-child{box-shadow:inset 4px 0 0 #E07B00}' +
      '.acaEss{margin:0 0 14px;padding:14px 16px;border:2px solid #1E8449;border-radius:12px;background:rgba(30,132,73,.06);font-size:14.5px}' +
      '.acaEss h3{margin:0 0 6px;font-size:16px;color:#1E8449}.acaEss p{margin:6px 0}.acaEss table{border-collapse:collapse;margin:8px 0;width:100%}' +
      '.acaEss th,.acaEss td{text-align:left;padding:6px 10px;border-bottom:1px solid var(--line,rgba(11,42,91,.15))}.acaEss .acaCode{font-family:ui-monospace,Consolas,monospace;font-size:15px;letter-spacing:.04em}' +
      '.acaEss .lnk{background:none;border:0;padding:0;color:#C8102E;text-decoration:underline;cursor:pointer;font:inherit;font-weight:700}.acaEss p.ok{color:#1E8449;font-weight:700}.acaEss p.att{color:#B35C00;font-weight:700}';
    box.appendChild(st);
    $('.ctX').onclick = fermer;
    box.addEventListener('keydown', function (e) { if (e.key === 'Escape') { e.stopPropagation(); fermer(); } });
    box.addEventListener('click', function (e) { if (e.target === box) fermer(); });
    $('#acaQ').oninput = $('#acaF').onchange = rendu;
    $('#acaGen').onclick = function () { generer({ tous: 1 }, this); };
    $('#acaImp').onclick = imprimer;
    $('#acaEssB').onclick = function () { essai(false, this); };
  }

  /* v105 : écoles d'essai pour tester la création des comptes directeurs (ESSAI-01 à ESSAI-03) */
  function essai(suppr, b) {
    if (suppr && !confirm('Retirer les écoles d\'essai ESSAI-01 à ESSAI-03 et les comptes directeurs créés avec elles ?')) return;
    if (b) b.disabled = true;
    api('POST', 'ecoles_essai', suppr ? { supprimer: 1 } : {}).then(function (j) {
      var z = $('#acaEss');
      if (suppr) { z.hidden = true; z.innerHTML = ''; toast('ok', 'Écoles d\'essai retirées.'); return charger(); }
      var essaiOn = j.email_essai || j.sms_essai;
      z.innerHTML = '<h3>Écoles d\'essai prêtes (sans compte directeur)</h3>' +
        '<p>Déconnectez-vous, cliquez <b>« Créer un compte »</b> et tapez un de ces codes d\'école :</p>' +
        '<table><thead><tr><th>Code de l\'école</th><th>École</th><th>Code de secours</th></tr></thead><tbody>' +
        j.ecoles.map(function (e) { return '<tr><td><b class="acaCode" data-notr>' + esc(e.code) + '</b></td><td data-notr>' + esc(e.nom) + '</td><td><b class="acaCode" data-notr>' + esc(e.secours) + '</b></td></tr>'; }).join('') +
        '</tbody></table>' +
        (essaiOn ? '<p class="ok">Mode essai actif : le code à 6 chiffres s\'affichera sur l\'écran (bouton « Utiliser ce code »).</p>'
                 : '<p class="att">Pour recevoir le code à 6 chiffres sur l\'écran, mettez l\'e-mail ou le SMS en « Mode essai » (bouton « Configurer l\'envoi des codes »). Sinon, utilisez le code de secours.</p>') +
        '<p>Vous pouvez recommencer autant de fois que vous voulez : « Écoles d\'essai » remet tout à zéro. <button type="button" class="lnk" id="acaEssX">Retirer les écoles d\'essai</button></p>';
      z.hidden = false; $('#acaEssX').onclick = function () { essai(true, this); };
      toast('ok', 'Écoles d\'essai ESSAI-01 à ESSAI-03 créées.');
      charger().then(function () { z.scrollIntoView({ block: 'nearest' }); });
    }).catch(function (x) { toast('err', x && x.message || 'Action impossible'); }).then(function () { if (b) b.disabled = false; });
  }

  function charger() {
    $('#acaT').innerHTML = '<tr><td colspan="5" class="acaVide">Chargement…</td></tr>';
    return api('GET', 'activation_liste').then(function (j) {
      L = j.ecoles || []; INFO = j;
      var ch = function (nom, v) { return '<span class="ch' + (v ? ' ok' : '') + '"><i></i>' + nom + ' : ' + (v ? (v === 'journal' ? 'mode essai' : 'actif') : 'non configuré') + '</span>'; };
      $('#acaEtat').innerHTML = ch('E-mail', j.email) + ch('SMS', j.sms) +
        ((!j.email || !j.sms) ? '<button type="button" class="b" id="acaCfg">Configurer l\'envoi des codes</button>' : '<button type="button" class="b" id="acaCfg">Réglages d\'envoi</button>');
      $('#acaCfg').onclick = function () { fermer(); if (window.dgsOuvrirEmailCfg) window.dgsOuvrirEmailCfg(); };
      rendu();
    }).catch(function (x) { $('#acaT').innerHTML = '<tr><td colspan="5" class="acaVide">Impossible de charger la liste : ' + esc(x && x.message || 'erreur') + '</td></tr>'; });
  }

  function filtre() {
    var q = $('#acaQ').value.trim().toLowerCase(), f = $('#acaF').value;
    return L.filter(function (e) {
      if (q && (e.nom + ' ' + e.code + ' ' + e.commune + ' ' + e.departement).toLowerCase().indexOf(q) < 0) return false;
      if (f === 'sans') return !e.directeur;
      if (f === 'contact') return !e.tel && !e.email;
      if (f === 'attente') return e.directeur && e.directeur.en_attente;
      if (f === 'actif') return e.directeur && !e.directeur.en_attente;
      return true;
    });
  }

  function rendu() {
    var tb = $('#acaT'), R = filtre(); tb.innerHTML = '';
    var nc = L.filter(function (e) { return e.tel || e.email; }).length, na = L.filter(function (e) { return e.directeur && !e.directeur.en_attente; }).length;
    $('#acaNb').textContent = L.length + ' école(s) · ' + nc + ' avec contact · ' + na + ' compte(s) actif(s)';
    if (!R.length) { tb.innerHTML = '<tr><td colspan="5" class="acaVide">Aucune école.</td></tr>'; return; }
    R.forEach(function (e) {
      var tr = document.createElement('tr'); if (!e.tel && !e.email && !e.directeur) tr.className = 'manque';
      var dir = e.directeur
        ? '<span class="etat ' + (e.directeur.en_attente ? 'att' : 'on') + '">' + (e.directeur.en_attente ? 'À valider' : 'Actif') + '</span><small data-notr>' + esc(e.directeur.nom) + '</small>'
        : '<span class="etat off">Pas encore de compte</span>';
      tr.innerHTML = '<td><b data-notr>' + esc(e.nom || '(sans nom)') + '</b><small data-notr>' + esc(e.code) + (e.commune ? ' · ' + esc(e.commune) : '') + '</small></td>' +
        '<td class="acaK"><input type="tel" class="aT" placeholder="8 chiffres" aria-label="Téléphone du directeur de ' + esc(e.nom || e.code) + '">' +
        (e.tel_fiche && !e.tel ? '<small>Fiche : <span data-notr>' + esc(e.tel_fiche) + '</span> <button type="button" class="lnk aR">utiliser</button></small>' : '') + '<span class="acaSv" aria-live="polite"></span></td>' +
        '<td class="acaK"><input type="email" class="aE" placeholder="directeur@exemple.com" aria-label="E-mail du directeur de ' + esc(e.nom || e.code) + '"><span class="acaSv" aria-live="polite"></span></td>' +
        '<td>' + dir + '</td><td class="acaC"></td>';
      var iT = tr.querySelector('.aT'), iE = tr.querySelector('.aE'); iT.value = e.tel || ''; iE.value = e.email || '';
      /* enregistrement automatique quand on quitte la case */
      var sauver = function (inp) {
        var t = iT.value.trim(), m = iE.value.trim(); if (t === (e.tel || '') && m === (e.email || '')) return;
        var sv = inp.parentNode.querySelector('.acaSv'); sv.className = 'acaSv'; sv.textContent = 'Enregistrement…';
        api('POST', 'activation_contact', { code: e.code, tel: t, email: m })
          .then(function (j) { e.tel = j.tel; e.email = j.email; iT.value = j.tel || ''; iE.value = j.email || ''; sv.className = 'acaSv ok'; sv.textContent = '✓ Enregistré'; tr.className = (!e.tel && !e.email && !e.directeur) ? 'manque' : ''; setTimeout(function () { if (sv.textContent === '✓ Enregistré') sv.textContent = ''; }, 2500); })
          .catch(function (x) { sv.className = 'acaSv err'; sv.textContent = x && x.message || 'Enregistrement impossible'; });
      };
      iT.addEventListener('change', function () { sauver(iT); }); iE.addEventListener('change', function () { sauver(iE); });
      iT.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') iT.blur(); }); iE.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') iE.blur(); });
      var r = tr.querySelector('.aR'); if (r) r.onclick = function () { iT.value = e.tel_fiche; sauver(iT); };
      /* code de secours */
      var c = tr.querySelector('.acaC');
      if (e.directeur) c.innerHTML = '<small>' + (e.secret_utilise ? 'Code utilisé le ' + esc(fdate(e.secret_utilise)) : 'Inutile : le compte existe') + '</small>';
      else {
        var d = document.createElement('div'); d.className = 'acaCd';
        d.innerHTML = e.secret ? '<span class="acaCode" data-notr>' + esc(e.secret) + '</span>' : '<span class="acaSans">Pas de code</span>';
        if (e.secret) {
          var bw = document.createElement('button'); bw.type = 'button'; bw.className = 'b acaWa';
          bw.innerHTML = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20l1.3-3.9A8 8 0 1 1 8 19.1z"/><path d="M9 9.5c.3 2 2.5 4.2 4.5 4.5l1-1.2 1.8.8-.4 1.6c-3.8.4-8-3.8-7.6-7.6l1.6-.4.8 1.8z"/></svg>WhatsApp';
          bw.title = 'Ouvrir WhatsApp avec le code déjà écrit, pour l\'envoyer au directeur'; bw.onclick = function () { envoyerWhatsApp(e, tr, bw); };
          var bm = document.createElement('button'); bm.type = 'button'; bm.className = 'b acaMl';
          bm.innerHTML = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/></svg>E-mail';
          bm.title = !INFO.email ? 'Configurez d\'abord l\'envoi des e-mails (bouton « Configurer l\'envoi des codes »)' : (e.email ? 'Envoyer le code par e-mail à ' + e.email : 'Écrivez d\'abord l\'e-mail du directeur');
          bm.onclick = function () { envoyerEmail(e, tr, bm); };
          d.appendChild(bw); d.appendChild(bm);
        }
        var bg = document.createElement('button'); bg.type = 'button'; bg.className = 'lnk';
        bg.textContent = e.secret ? 'nouveau code' : 'créer un code';
        bg.title = e.secret ? 'Remplacer ce code : l\'ancien ne fonctionnera plus' : 'Créer un code de secours pour cette école';
        bg.onclick = function () {
          if (!e.secret) return generer({ codes: [e.code], regenerer: 1 }, bg);
          var q = { titre: 'Remplacer ce code ?', texte: 'Le code ' + e.secret + ' de ' + (e.nom || e.code) + ' ne fonctionnera plus. Remettez le nouveau code au directeur.', ok: 'Créer un nouveau code', danger: true };
          Promise.resolve(window.DGS_confirmer ? window.DGS_confirmer(q) : window.confirm(q.texte)).then(function (oui) { if (oui) generer({ codes: [e.code], regenerer: 1 }, bg); });
        };
        d.appendChild(bg); c.appendChild(d);
        var stt = document.createElement('small'); stt.className = 'acaEnvoye';
        if (e.envoye) stt.textContent = 'Envoyé ' + (e.envoye_par === 'email' ? 'par e-mail' : 'par WhatsApp') + ' le ' + fdate(e.envoye);
        c.appendChild(stt);
      }
      tb.appendChild(tr);
    });
  }

  /* v92 : numéro WhatsApp : 8 chiffres haïtiens → 509 devant ; sinon le numéro complet sans + ni espaces */
  function numeroWa(t) {
    var d = String(t || '').replace(/\D/g, '');
    if (d.length === 8) d = '509' + d;
    return d.length >= 10 ? d : '';
  }
  function marquer(e, tr, j, canal) {
    e.envoye = j.envoye; e.envoye_par = canal;
    var st = tr.querySelector('.acaEnvoye'); if (st) st.textContent = 'Envoyé ' + (canal === 'email' ? 'par e-mail' : 'par WhatsApp') + ' le ' + fdate(j.envoye);
  }
  function envoyerWhatsApp(e, tr, b) {
    // la fenêtre s'ouvre tout de suite (sinon le navigateur la bloque), puis on y met l'adresse WhatsApp avec le message
    var w = window.open('', '_blank');
    b.disabled = true;
    api('POST', 'activation_code_envoyer', { code: e.code, canal: 'whatsapp' }).then(function (j) {
      var n = numeroWa(tr.querySelector('.aT').value || e.tel || e.tel_fiche);
      var url = 'https://wa.me/' + n + '?text=' + encodeURIComponent(j.texte || '');
      if (w) w.location.href = url; else window.location.href = url;
      marquer(e, tr, j, 'whatsapp');
      toast('ok', n ? 'WhatsApp s\'ouvre avec le message pour le ' + n.replace(/^509/, '+509 ') + ' : cliquez « Envoyer ».'
                    : 'Aucun numéro pour cette école : choisissez le directeur dans WhatsApp, puis cliquez « Envoyer ».');
    }).catch(function (x) { if (w) w.close(); toast('err', x && x.message || 'Envoi impossible'); })
      .then(function () { b.disabled = false; });
  }
  function envoyerEmail(e, tr, b) {
    b.disabled = true;
    api('POST', 'activation_code_envoyer', { code: e.code, canal: 'email' }).then(function (j) {
      marquer(e, tr, j, 'email'); toast('ok', 'Code d\'activation envoyé par e-mail à ' + j.vers + '.');
    }).catch(function (x) { toast('err', x && x.message || 'Envoi impossible'); })
      .then(function () { b.disabled = false; });
  }

  function generer(corps, b) {
    b.disabled = true;
    api('POST', 'activation_generer', corps).then(function (j) {
      toast('ok', j.generes ? j.generes + ' code(s) d\'activation créé(s).' : 'Aucun code à créer : chaque école sans compte directeur a déjà son code.');
      return charger();
    }).catch(function (x) { toast('err', x && x.message || 'Action impossible'); }).then(function () { b.disabled = false; });
  }

  /* une carte par école (code non utilisé, pas encore de compte directeur) à découper et remettre au directeur */
  function imprimer() {
    var R = filtre().filter(function (e) { return e.secret && !e.secret_utilise && !e.directeur; });
    if (!R.length) return toast('info', 'Aucun code à imprimer : générez d\'abord les codes, ou changez le filtre.');
    var w = window.open('', '_blank');
    if (!w) return toast('err', 'Autorisez les fenêtres pop-up pour imprimer.');
    var h = '<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><title>Codes d\'activation - Plateforme DGS / DEF</title><style>' +
      'body{font:14px/1.45 Arial,sans-serif;color:#0B2A5B;margin:18px}h1{font-size:18px;margin:0 0 4px}p.s{margin:0 0 14px;color:#555}' +
      '.c{border:1.5px dashed #0B2A5B;border-radius:8px;padding:12px 14px;margin:0 0 12px;page-break-inside:avoid}' +
      '.c h2{font-size:15px;margin:0 0 2px}.c .m{color:#555;font-size:12px}.k{font:700 24px/1.2 "Courier New",monospace;letter-spacing:3px;color:#C8102E;margin:8px 0}' +
      '.c ol{margin:6px 0 0 18px;padding:0;font-size:12.5px}.kr{margin-top:6px;font-size:12px;color:#333}</style></head><body>' +
      '<h1>Codes d\'activation des comptes directeurs</h1><p class="s">MENFP · Plateforme DGS / DEF · imprimé le ' + esc(new Date().toLocaleDateString('fr-FR')) + ' · à remettre uniquement au directeur ou à la directrice de chaque école</p>';
    R.forEach(function (e) {
      h += '<div class="c"><h2>' + esc(e.nom || e.code) + '</h2><div class="m">Code de l\'école : ' + esc(e.code) + ' · ' + esc(e.commune || '') + (e.departement ? ', ' + esc(e.departement) : '') + '</div>' +
        '<div class="k">' + esc(e.secret) + '</div>' +
        '<ol><li>Page de connexion de la plateforme → « Créer un compte ».</li><li>Tapez le code de l\'école (' + esc(e.code) + '), puis vérifiez votre établissement.</li>' +
        '<li>Écrivez votre nom, votre mot de passe, et ce code dans « Code d\'activation » : votre compte est actif tout de suite.</li></ol>' +
        '<div class="kr">Kreyòl : sou paj koneksyon an, klike « Kreye yon kont », tape kòd lekòl la, epi mete kòd sa a nan « Kòd aktivasyon ». Kont ou ap aktif touswit. Kòd la sèvi yon sèl fwa : pa bay pèsonn li.</div></div>';
    });
    w.document.write(h + '<script>window.onload=function(){window.print()}<\/script></body></html>'); w.document.close();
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
  window.DGS_ACTIVATION = { ouvrir: ouvrir, fermer: fermer };
})();
