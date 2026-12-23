/* Changement de mot de passe obligatoire : après un mot de passe de départ (attribué par
   l'administrateur, ou mot de passe de départ connu), l'utilisateur doit en choisir un
   nouveau avant de travailler. Le serveur refuse toute autre action tant que ce n'est pas fait. */
(function () {
  'use strict';
  var box = null, uCourant = '';
  function moi() { try { var m = window.DGS_moi && window.DGS_moi(); return m && m.u ? m : null; } catch (x) { return null; } }
  function api() { return window.DGS_api.apply(null, arguments); }
  function champ(id, lib, auto) {
    return '<label for="' + id + '">' + lib + '</label><div class="mdpC"><input type="password" id="' + id + '" autocomplete="' + auto + '" spellcheck="false">' +
      '<button type="button" class="mdpOeil" data-for="' + id + '" aria-label="Afficher le mot de passe" title="Afficher le mot de passe"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg></button></div>';
  }
  function ouvrir(m) {
    if (box) return;
    var admin = m.role === 'admin', min = admin ? 12 : 8;
    box = document.createElement('div'); box.className = 'mdpVoile';
    box.setAttribute('role', 'alertdialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-labelledby', 'mdpT');
    box.innerHTML = '<form class="mdpB" novalidate><div class="mdpIc" aria-hidden="true"><svg viewBox="0 0 24 24"><rect x="5" y="10" width="14" height="10" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg></div>' +
      '<h2 id="mdpT">Choisissez votre mot de passe</h2>' +
      '<p>Vous utilisez un mot de passe de départ. Pour protéger votre compte, choisissez maintenant un mot de passe personnel que vous seul connaissez.</p>' +
      champ('mdpA', 'Mot de passe actuel', 'current-password') + champ('mdpN', 'Nouveau mot de passe', 'new-password') + champ('mdpN2', 'Confirmer le nouveau mot de passe', 'new-password') +
      '<ul class="mdpR"><li>Au moins ' + min + ' caractères</li><li>Une majuscule, une minuscule, un chiffre et un caractère spécial (! @ # $ % * ?)</li><li>Différent de l\'ancien, sans votre nom d\'utilisateur</li></ul>' +
      '<p class="mdpErr" role="alert"></p>' +
      '<div class="mdpBt"><button type="submit" class="b p">Changer mon mot de passe</button><button type="button" class="b mdpOut">Se déconnecter</button></div></form>';
    document.body.appendChild(box); document.body.classList.add('mdpBloque');
    var f = box.querySelector('form'), err = box.querySelector('.mdpErr');
    box.querySelectorAll('.mdpOeil').forEach(function (b) { b.addEventListener('click', function () { var i = document.getElementById(b.dataset.for); i.type = i.type === 'password' ? 'text' : 'password'; }); });
    box.querySelector('.mdpOut').addEventListener('click', function () {
      fermer(); var b = document.getElementById('bOut'); if (b) b.click(); else location.replace('./');
    });
    f.addEventListener('submit', function (e) {
      e.preventDefault(); err.textContent = '';
      var a = f.querySelector('#mdpA').value, n = f.querySelector('#mdpN').value, n2 = f.querySelector('#mdpN2').value;
      if (!a) return (err.textContent = 'Saisissez votre mot de passe actuel.');
      if (window.DGS_mdpMessage && DGS_mdpMessage(n, min)) return (err.textContent = DGS_mdpMessage(n, min));
      if (n !== n2) return (err.textContent = 'Les deux nouveaux mots de passe ne sont pas identiques.');
      var b = f.querySelector('button[type=submit]'); b.disabled = true; b.textContent = 'Enregistrement…';
      Promise.resolve(api('POST', 'mon_mdp', { ancien: a, nouveau: n }, { bg: 1 })).then(function () {
        m.mdp_a_changer = 0; fermer();
        try { window.DGS_toast && DGS_toast({ type: 'ok', texte: 'Mot de passe changé. Utilisez-le à votre prochaine connexion.' }); } catch (x) { }
      }).catch(function (x) { b.disabled = false; b.textContent = 'Changer mon mot de passe'; err.textContent = (x && (x.message || x.erreur)) || 'Changement impossible.'; });
    });
    try { window.DGS_mdpJauge && DGS_mdpJauge(f.querySelector('#mdpN'), min); } catch (x) { }
    setTimeout(function () { try { f.querySelector('#mdpA').focus(); } catch (x) { } }, 60);
  }
  function fermer() { if (box) { box.remove(); box = null; } document.body.classList.remove('mdpBloque'); }
  setInterval(function () {
    var m = moi(), u = m ? m.u : '';
    if (u !== uCourant) { uCourant = u; if (!u) fermer(); }
    if (m && m.mdp_a_changer && !box) ouvrir(m);
  }, 700);
})();
