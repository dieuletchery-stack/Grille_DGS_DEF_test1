/* =====================================================================
   v99 : « Configuration des e-mails » (administrateur) - Gestion comptes → Configuration des e-mails
   Les réglages sont enregistrés par le serveur dans api/email.local.php (jamais dans les zip ni sur GitHub).
   Le mot de passe d'application Gmail et la clé Brevo ne reviennent JAMAIS au navigateur :
   un champ laissé vide garde la valeur déjà enregistrée.
   ===================================================================== */
(function () {
  'use strict';
  var API = (function () { var s = document.currentScript && document.currentScript.src; return s ? s.replace(/[^\/]*$/, '') + 'api/' : 'api/'; })();
  var C = null, DEST = '', S = null, TEL = '';
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var api = function (m, a, b) {
    return fetch(API + '?action=' + a, { method: m, credentials: 'same-origin', headers: { 'X-DGS': '1', 'Content-Type': 'application/json' }, body: b ? JSON.stringify(b) : undefined })
      .then(function (r) { return r.json().then(function (j) { if (!r.ok || j.erreur) throw new Error(j.erreur || ('Erreur ' + r.status)); return j; }); });
  };
  var css = document.createElement('style');
  css.textContent =
    '#emc{position:fixed;inset:0;z-index:61;background:rgba(11,42,91,.55);display:none;overflow:auto;padding:18px}#emc.on{display:block}' +
    '#emc .P{max-width:860px;margin:0 auto;background:var(--bg,#F4F2EC);color:var(--ink,#0B2A5B);border-radius:14px;box-shadow:0 20px 50px rgba(0,0,0,.3);overflow:hidden}' +
    '#emc .H{background:#0B2A5B;color:#FFFFFF;padding:16px 20px;display:flex;align-items:center;gap:12px;border-bottom:5px solid #C8102E}#emc .H h2{margin:0;font-size:21px;flex:1}' +
    '#emc .H button{all:unset;cursor:pointer;border:1.5px solid rgba(255,255,255,.6);border-radius:50%;width:36px;height:36px;display:inline-flex;align-items:center;justify-content:center;font-size:20px}' +
    '#emc .B{padding:18px 20px 22px;display:grid;gap:14px}' +
    '#emc .bx{background:var(--card,#FFFFFF);border:1px solid var(--line,rgba(11,42,91,.2));border-radius:12px;padding:14px 16px}#emc .bx h3{margin:0 0 10px;font-size:16px}' +
    '#emc .etat{display:flex;align-items:center;gap:10px;flex-wrap:wrap;font-size:14px}#emc .pas{display:inline-block;border-radius:999px;padding:4px 12px;font-weight:700;color:#FFFFFF;background:#C8102E}#emc .pas.ok{background:#1E8449}' +
    '#emc .modes{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:8px}' +
    '#emc .modes label{border:1.5px solid var(--line,rgba(11,42,91,.3));border-radius:10px;padding:10px 12px;cursor:pointer;display:block;font-size:13px}' +
    '#emc .modes label b{display:block;font-size:14.5px;margin-bottom:2px}#emc .modes input{margin-right:6px}#emc .modes label:has(input:checked){border-color:#0B2A5B;background:rgba(11,42,91,.07);outline:2px solid #0B2A5B}' +
    '#emc .g2{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:10px 14px}' +
    '#emc label.f{display:block;font-size:13px;font-weight:600}#emc label.f input,#emc label.f select{display:block;width:100%;box-sizing:border-box;margin-top:4px;padding:9px 10px;border:1.5px solid var(--line,rgba(11,42,91,.3));border-radius:8px;font:inherit;font-size:14px;background:var(--card,#FFFFFF);color:inherit}' +
    '#emc label.f small{display:block;font-weight:400;opacity:.75;margin-top:3px}' +
    '#emc ol{margin:6px 0 0;padding-left:20px;font-size:13.5px;line-height:1.55}#emc a{color:inherit;font-weight:700}' +
    '#emc .act{display:flex;gap:10px;flex-wrap:wrap;align-items:center}' +
    '#emc .act button{all:unset;cursor:pointer;border-radius:8px;padding:9px 16px;font-weight:700;font-size:14px;background:#0B2A5B;color:#FFFFFF}#emc .act button.s{background:transparent;color:inherit;border:1.5px solid var(--line,rgba(11,42,91,.4))}' +
    '#emc .act button[disabled]{opacity:.5;cursor:default}' +
    '#emc .msg{font-size:13.5px;font-weight:600;padding:8px 10px;border-radius:8px;display:none}#emc .msg.on{display:block}#emc .msg.ok{background:rgba(30,132,73,.12);color:#1E8449}#emc .msg.err{background:rgba(200,16,46,.1);color:#C8102E}' +
    '#emc details summary{cursor:pointer;font-weight:600;font-size:13.5px}#emc .note{font-size:12.5px;opacity:.8;margin:6px 0 0}';
  document.head.appendChild(css);

  function boite() {
    var m = document.getElementById('emc'); if (m) return m;
    m = document.createElement('div'); m.id = 'emc'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true'); m.setAttribute('aria-labelledby', 'emcT');
    m.innerHTML = '<div class="P"><div class="H"><h2 id="emcT">Configuration des e-mails et SMS</h2><button type="button" id="emcX" aria-label="Fermer" title="Fermer">×</button></div><div class="B" id="emcB"><p>Chargement…</p></div></div>';
    document.body.appendChild(m);
    m.addEventListener('click', function (e) { if (e.target === m) fermer(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && m.classList.contains('on')) fermer(); });
    m.querySelector('#emcX').onclick = fermer;
    return m;
  }
  function fermer() { var m = document.getElementById('emc'); if (m) m.classList.remove('on'); }
  function msg(id, t, ok) { var e = document.getElementById(id); e.textContent = t; e.className = 'msg on ' + (ok ? 'ok' : 'err'); }

  function dessiner() {
    var B = document.getElementById('emcB'), mode = C.mode || '';
    var smo = function (v, t, x) { return '<label><input type="radio" name="smsMode" value="' + v + '"' + ((S.fournisseur || '') === v ? ' checked' : '') + '><b>' + t + '</b>' + x + '</label>'; };
    var mo = function (v, t, s) { return '<label><input type="radio" name="emcMode" value="' + v + '"' + (mode === v ? ' checked' : '') + '><b>' + t + '</b>' + s + '</label>'; };
    B.innerHTML =
      '<div class="bx"><div class="etat">État : <span class="pas' + (C.actif ? ' ok' : '') + '">' + (C.actif ? 'Envoi des e-mails ACTIF' : 'Envoi des e-mails non configuré') + '</span>' +
      (C.actif ? '<span>mode : <b>' + esc({ smtp: 'Gmail (SMTP)', brevo: 'Brevo', journal: 'essai (journal)' }[C.mode] || C.mode) + '</b></span>' : '') +
      '<span class="note" style="margin:0">Réglages lus depuis : ' + (C.source === 'plateforme' ? 'la plateforme (api/email.local.php)' : 'api/config.php') + '</span></div>' +
      (!C.modifiable ? '<p class="msg on err">Le serveur ne peut pas écrire dans le dossier api : les réglages ne pourront pas être enregistrés d\'ici. Remplissez le bloc « email » de api/config.php.</p>' : '') + '</div>' +
      '<div class="bx"><h3>1. Comment envoyer les e-mails ?</h3><div class="modes">' +
      mo('smtp', 'Gmail (SMTP)', 'Recommandé sur XAMPP : avec un compte Gmail et un mot de passe d\'application.') +
      mo('brevo', 'Brevo (API web)', 'Pour Render gratuit (le SMTP y est bloqué). 300 e-mails par jour.') +
      mo('journal', 'Mode essai', 'Pour tester sans Gmail : rien n\'est envoyé, le code s\'affiche sur l\'écran du directeur. À changer avant l\'utilisation réelle.') +
      mo('', 'Désactivé', 'Aucun e-mail. Les codes se donnent par WhatsApp ou imprimés.') + '</div></div>' +
      '<div class="bx" id="emcSmtp"><h3>2. Compte Gmail qui envoie les messages</h3>' +
      '<details' + (C.a_mot_de_passe ? '' : ' open') + '><summary>Comment obtenir le « mot de passe d\'application » Gmail (2 minutes)</summary><ol>' +
      '<li>Connectez-vous au compte Gmail qui enverra les messages (de préférence une adresse du service, pas personnelle).</li>' +
      '<li>Activez la <b>validation en 2 étapes</b> : <a href="https://myaccount.google.com/signinoptions/two-step-verification" target="_blank" rel="noopener">myaccount.google.com → Sécurité → Validation en deux étapes</a>.</li>' +
      '<li>Ouvrez <a href="https://myaccount.google.com/apppasswords" target="_blank" rel="noopener">myaccount.google.com/apppasswords</a>, tapez le nom <b>Plateforme DGS</b>, puis <b>Créer</b>.</li>' +
      '<li>Google affiche un code de <b>16 lettres</b> : copiez-le dans la case « Mot de passe d\'application » ci-dessous (les espaces ne comptent pas). Ce n\'est pas le mot de passe normal du compte.</li></ol></details>' +
      '<div class="g2" style="margin-top:10px">' +
      '<label class="f">Adresse Gmail (identifiant)<input type="email" id="emcU" autocomplete="off" placeholder="plateforme.dgs@gmail.com" value="' + esc(C.smtp_utilisateur) + '"></label>' +
      '<label class="f">Mot de passe d\'application (16 lettres)<input type="password" id="emcP" autocomplete="new-password" placeholder="' + (C.a_mot_de_passe ? 'déjà enregistré - laisser vide pour le garder' : 'xxxx xxxx xxxx xxxx') + '"><small>' + (C.a_mot_de_passe ? 'Un mot de passe est déjà enregistré. Il n\'est jamais affiché.' : 'Il est enregistré sur le serveur seulement, jamais affiché ni envoyé ailleurs.') + '</small></label>' +
      '</div><details style="margin-top:10px"><summary>Réglages avancés du serveur (à changer seulement si ce n\'est pas Gmail)</summary><div class="g2" style="margin-top:8px">' +
      '<label class="f">Serveur SMTP<input type="text" id="emcH" value="' + esc(C.smtp_hote || 'smtp.gmail.com') + '"></label>' +
      '<label class="f">Port<input type="number" id="emcPo" min="1" max="65535" value="' + esc(C.smtp_port || 465) + '"></label>' +
      '<label class="f">Sécurité<select id="emcS"><option value="ssl"' + (C.smtp_securite === 'ssl' ? ' selected' : '') + '>SSL (port 465)</option><option value="tls"' + (C.smtp_securite === 'tls' ? ' selected' : '') + '>STARTTLS (port 587)</option><option value=""' + (C.smtp_securite === '' ? ' selected' : '') + '>Aucune (serveur local)</option></select></label>' +
      '</div></details>' + (!C.openssl ? '<p class="msg on err">L\'extension PHP « openssl » est désactivée : activez « extension=openssl » dans php.ini de XAMPP, puis redémarrez Apache.</p>' : '') + '</div>' +
      '<div class="bx" id="emcBrevo"><h3>2. Compte Brevo</h3><ol><li>Créez un compte gratuit sur <a href="https://www.brevo.com" target="_blank" rel="noopener">brevo.com</a> et validez votre adresse d\'expédition (Expéditeurs).</li><li>Menu <b>SMTP &amp; API → Clés API</b> → <b>Générer une nouvelle clé</b> (elle commence par « xkeysib- »).</li></ol>' +
      '<div class="g2" style="margin-top:10px"><label class="f">Clé API Brevo<input type="password" id="emcK" autocomplete="new-password" placeholder="' + (C.a_cle_brevo ? 'déjà enregistrée - laisser vide pour la garder' : 'xkeysib-…') + '"></label></div>' +
      (!C.curl ? '<p class="msg on err">L\'extension PHP « curl » est désactivée : activez « extension=curl » dans php.ini.</p>' : '') + '</div>' +
      '<div class="bx" id="emcExp"><h3>3. Expéditeur affiché aux directeurs</h3><div class="g2">' +
      '<label class="f">Adresse d\'expédition<input type="email" id="emcE" placeholder="même adresse que Gmail" value="' + esc(C.expediteur) + '"><small>Avec Gmail, laissez vide ou mettez la même adresse.</small></label>' +
      '<label class="f">Nom affiché<input type="text" id="emcN" value="' + esc(C.nom_expediteur) + '"></label></div></div>' +
      '<div class="bx"><div class="act"><button type="button" id="emcSave">Enregistrer les réglages</button></div><p class="msg" id="emcM1" role="status"></p></div>' +
      '<div class="bx"><h3>4. Vérifier : envoyer un e-mail de test</h3><div class="act"><label class="f" style="flex:1 1 260px">Adresse qui recevra le test<input type="email" id="emcD" placeholder="votre.adresse@exemple.com" value="' + esc(DEST) + '"></label>' +
      '<button type="button" class="s" id="emcTest" style="align-self:flex-end">Envoyer le test</button></div><p class="msg" id="emcM2" role="status"></p>' +
      '<p class="note">Quand le test arrive (regardez aussi dans « Spam »), les boutons « E-mail » des codes d\'activation et l\'envoi automatique du code aux directeurs fonctionnent.</p></div>' +
      /* ---- v101 : SMS ---- */
      '<h2 style="margin:10px 0 0;font-size:19px">SMS (code à 6 chiffres par téléphone)</h2>' +
      '<div class="bx"><div class="etat">État : <span class="pas' + (S.actif ? ' ok' : '') + '">' + (S.actif ? 'Envoi des SMS ACTIF' : 'Envoi des SMS non configuré') + '</span>' +
      (S.actif ? '<span>fournisseur : <b>' + esc({ twilio: 'Twilio', journal: 'essai (journal)' }[S.fournisseur] || S.fournisseur) + '</b></span>' : '') + '</div>' +
      '<p class="note">Les SMS passent par un fournisseur payant (Twilio : environ quelques centimes de dollar par SMS vers Haïti). Sans SMS, le directeur reçoit le code par e-mail ou par WhatsApp (bouton « WhatsApp » des codes d\'activation, gratuit).</p></div>' +
      '<div class="bx"><h3>1. Fournisseur</h3><div class="modes">' +
      smo('twilio', 'Twilio', 'Vrais SMS vers les téléphones (Digicel, Natcom). Compte payant ou d\'essai.') + smo('journal', 'Mode essai', 'Pour tester sans Twilio : rien n\'est envoyé, le code s\'affiche sur l\'écran du directeur. À changer avant l\'utilisation réelle.') +
      smo('', 'Désactivé', 'Pas de SMS : e-mail ou WhatsApp à la place.') + '</div></div>' +
      '<div class="bx" id="smsTw"><h3>2. Compte Twilio</h3><details' + (S.a_jeton ? '' : ' open') + '><summary>Comment obtenir ces 3 informations (5 minutes)</summary><ol>' +
      '<li>Créez un compte sur <a href="https://www.twilio.com/try-twilio" target="_blank" rel="noopener">twilio.com</a> (adresse e-mail du service).</li>' +
      '<li>Dans la <b>Console</b> Twilio, page d\'accueil : copiez l\'<b>Account SID</b> (commence par « AC ») et l\'<b>Auth Token</b> (cliquez sur « Show »).</li>' +
      '<li><b>Phone Numbers → Buy a number</b> : prenez un numéro qui peut envoyer des SMS (« SMS » coché). C\'est le numéro d\'envoi (ex. +1…).</li>' +
      '<li><b>Messaging → Settings → Geo permissions</b> : cochez <b>Haïti</b>, sinon les SMS vers le 509 sont refusés.</li>' +
      '<li>Compte d\'essai (gratuit) : les SMS partent seulement vers les numéros ajoutés dans <b>Verified Caller IDs</b>. Pour tous les directeurs, ajoutez du crédit (Upgrade).</li></ol></details>' +
      '<div class="g2" style="margin-top:10px">' +
      '<label class="f">Account SID<input type="text" id="smsSid" autocomplete="off" placeholder="AC…" value="' + esc(S.twilio_sid) + '"></label>' +
      '<label class="f">Auth Token<input type="password" id="smsTok" autocomplete="new-password" placeholder="' + (S.a_jeton ? 'déjà enregistré - laisser vide pour le garder' : '32 caractères') + '"><small>Gardé sur le serveur seulement, jamais affiché.</small></label>' +
      '<label class="f">Numéro d\'envoi Twilio<input type="text" id="smsNum" placeholder="+15551234567" value="' + esc(S.twilio_numero) + '"></label></div>' +
      (!S.curl ? '<p class="msg on err">L\'extension PHP « curl » est désactivée : activez « extension=curl » dans php.ini de XAMPP, puis redémarrez Apache.</p>' : '') + '</div>' +
      '<div class="bx"><div class="act"><button type="button" id="smsSave">Enregistrer les réglages SMS</button></div><p class="msg" id="smsM1" role="status"></p></div>' +
      '<div class="bx"><h3>3. Vérifier : envoyer un SMS de test</h3><div class="act"><label class="f" style="flex:1 1 260px">Numéro qui recevra le test<input type="tel" id="smsD" placeholder="ex. 37 12 34 56" value="' + esc(TEL) + '"></label>' +
      '<button type="button" class="s" id="smsTest" style="align-self:flex-end">Envoyer le SMS de test</button></div><p class="msg" id="smsM2" role="status"></p></div>';
    var maj = function () {
      var v = (B.querySelector('input[name=emcMode]:checked') || {}).value || '';
      document.getElementById('emcSmtp').style.display = v === 'smtp' ? '' : 'none';
      document.getElementById('emcBrevo').style.display = v === 'brevo' ? '' : 'none';
      document.getElementById('emcExp').style.display = v === 'smtp' || v === 'brevo' ? '' : 'none';
    };
    B.querySelectorAll('input[name=emcMode]').forEach(function (r) { r.onchange = maj; }); maj();
    document.getElementById('emcD').oninput = function () { DEST = this.value.trim(); };
    var majS = function () { var v = (B.querySelector('input[name=smsMode]:checked') || {}).value || ''; document.getElementById('smsTw').style.display = v === 'twilio' ? '' : 'none'; };
    B.querySelectorAll('input[name=smsMode]').forEach(function (r) { r.onchange = majS; }); majS();
    document.getElementById('smsD').oninput = function () { TEL = this.value.trim(); };
    document.getElementById('smsSave').onclick = function () {
      var bt = this, v = (B.querySelector('input[name=smsMode]:checked') || {}).value || '', val = function (id) { return document.getElementById(id).value; };
      bt.disabled = true;
      api('POST', 'sms_config', { fournisseur: v, twilio_sid: val('smsSid'), twilio_jeton: val('smsTok'), twilio_numero: val('smsNum') })
        .then(function (j) { return charger().then(function () { msg('smsM1', j.actif ? 'Réglages SMS enregistrés : l\'envoi des SMS est actif. Envoyez maintenant un SMS de test.' : 'Réglages SMS enregistrés. L\'envoi des SMS est désactivé.', true); }); })
        .catch(function (e) { msg('smsM1', e.message, false); }).then(function () { bt.disabled = false; });
    };
    document.getElementById('smsTest').onclick = function () {
      var bt = this, d = document.getElementById('smsD').value.trim(); TEL = d;
      if (!d) { msg('smsM2', 'Saisissez le numéro qui recevra le test.', false); return; }
      bt.disabled = true; msg('smsM2', 'Envoi en cours…', true);
      api('POST', 'sms_test', { dest: d }).then(function (j) { msg('smsM2', 'SMS de test envoyé au ' + j.dest + '. Vérifiez le téléphone.', true); })
        .catch(function (e) { msg('smsM2', e.message, false); }).then(function () { bt.disabled = false; });
    };
    document.getElementById('emcSave').onclick = function () {
      var bt = this, v = (B.querySelector('input[name=emcMode]:checked') || {}).value || '', val = function (id) { return document.getElementById(id).value; };
      bt.disabled = true;
      api('POST', 'email_config', { mode: v, smtp_hote: val('emcH'), smtp_port: +val('emcPo') || 465, smtp_securite: val('emcS'), smtp_utilisateur: val('emcU'), smtp_mot_de_passe: val('emcP'),
        brevo_cle: val('emcK'), expediteur: val('emcE') || (v === 'smtp' ? val('emcU') : ''), nom_expediteur: val('emcN') })
        .then(function (j) { return charger().then(function () { msg('emcM1', j.actif ? 'Réglages enregistrés : l\'envoi des e-mails est actif. Envoyez maintenant un e-mail de test.' : 'Réglages enregistrés. L\'envoi des e-mails est désactivé.', true); }); })
        .catch(function (e) { msg('emcM1', e.message, false); }).then(function () { bt.disabled = false; });
    };
    document.getElementById('emcTest').onclick = function () {
      var bt = this, d = document.getElementById('emcD').value.trim(); DEST = d;
      if (!d) { msg('emcM2', 'Saisissez l\'adresse qui recevra le test.', false); return; }
      bt.disabled = true; msg('emcM2', 'Envoi en cours…', true);
      api('POST', 'email_test', { dest: d }).then(function () { msg('emcM2', 'Message de test envoyé à ' + d + '. Vérifiez la boîte de réception (et « Spam »).', true); })
        .catch(function (e) { msg('emcM2', e.message, false); }).then(function () { bt.disabled = false; });
    };
  }
  function charger() { return Promise.all([api('GET', 'email_config'), api('GET', 'sms_config')]).then(function (j) { C = j[0]; S = j[1]; dessiner(); }); }

  window.DGS_EMAILCFG = {
    ouvrir: function () { var m = boite(); m.classList.add('on'); document.getElementById('emcB').innerHTML = '<p>Chargement…</p>';
      charger().catch(function (e) { document.getElementById('emcB').innerHTML = '<p class="msg on err">' + esc(e.message) + '</p>'; }); setTimeout(function () { var x = document.getElementById('emcX'); if (x) x.focus(); }, 50); }
  };
})();
