/* Partage de la position GPS à la connexion (pages DGS et DEF).
   Réglage « position_obligatoire » (api/config.php, oui par défaut ; jamais pour l'administrateur) :
   - à chaque connexion, la position est demandée directement au navigateur (aucune fenêtre de la plateforme) ;
   - un refus du navigateur ou une position introuvable : l'accès est suspendu
     (écran bloquant) tant que la position n'est pas partagée ; le serveur refuse aussi tout
     enregistrement sans position récente ;
   - si le navigateur a déjà l'autorisation, la position part sans rien demander.
   Le contrôle n'a lieu qu'une fois, à la connexion : une fois la position partagée, plus aucun message
   ni blocage jusqu'à la déconnexion (même après rechargement de la page ou passage DGS ↔ DEF).
   La position est ensuite renvoyée discrètement toutes les 5 minutes pour la carte des comptes connectés. */
(function () {
  'use strict';
  var uCourant = '', minuterie = null, envoiOk = false, fen = null;
  function moi() { try { var m = window.DGS_moi && window.DGS_moi(); return m && m.u ? m : null; } catch (x) { return null; } }
  function api() { return window.DGS_api.apply(null, arguments); }
  function geoPossible() { return 'geolocation' in navigator && window.isSecureContext !== false; }

  /* ---------- fenêtres ---------- */
  function fermerFen() { if (fen) { fen.remove(); fen = null; } document.body.classList.remove('gpsBloque'); }
  function fenetre(type, titre, texte, boutons) {
    fermerFen();
    fen = document.createElement('div');
    fen.className = 'gpsVoile ' + type; fen.setAttribute('role', 'alertdialog'); fen.setAttribute('aria-modal', 'true'); fen.setAttribute('aria-labelledby', 'gpsT');
    fen.innerHTML = '<div class="gpsBoite"><div class="gpsIco" aria-hidden="true">' + (type === 'bloque' ? '!' : '') + '</div><b id="gpsT"></b><p></p><div class="gpsBt"></div></div>';
    fen.querySelector('#gpsT').textContent = titre; fen.querySelector('p').textContent = texte;
    boutons.forEach(function (b) {
      var e = document.createElement('button'); e.type = 'button'; e.className = 'b' + (b.p ? ' p' : ''); e.textContent = b.t; e.addEventListener('click', b.f);
      fen.querySelector('.gpsBt').appendChild(e);
    });
    document.body.appendChild(fen); document.body.classList.add('gpsBloque');
    setTimeout(function () { var b = fen && fen.querySelector('button'); if (b) b.focus(); }, 0);
  }
  function deconnecter() { fermerFen(); var b = document.getElementById('bOut'); if (b) b.click(); }
  /* pas de fenêtre de la plateforme : on demande directement au navigateur (son message « Autoriser / Bloquer »
     apparaît en haut de l'écran) ; en attendant la réponse, l'accès reste fermé */
  function demander() {
    fenetre('demande', 'Localisation en cours…',
      'Cliquez sur « Autoriser » dans le message du navigateur, en haut de l\'écran. La plateforme s\'ouvre dès que votre position est partagée.',
      [{ t: 'Se déconnecter', f: deconnecter }]);
    partager();
  }
  function suspendre(motif) {
    var textes = {
      refus: 'Votre compte est désactivé tant que vous ne partagez pas votre position. Cliquez sur « Partager ma position » pour continuer à travailler.',
      bloque: 'Le navigateur a bloqué la localisation pour ce site. Cliquez sur le cadenas à gauche de l\'adresse, mettez « Position » sur « Autoriser », puis cliquez sur « Réessayer ».',
      introuvable: 'Votre position n\'a pas pu être trouvée. Vérifiez que la localisation de l\'ordinateur est activée (Paramètres Windows > Confidentialité > Localisation) et que le Wi-Fi est allumé, puis cliquez sur « Réessayer ».',
      impossible: 'Ce navigateur ne peut pas donner la position sur cette adresse. Ouvrez la plateforme par http://localhost ou par une adresse https://, ou contactez l\'administrateur.'
    };
    envoiOk = false;
    fenetre('bloque', 'Compte suspendu', textes[motif] || textes.refus,
      [{ t: motif === 'refus' ? 'Partager ma position' : 'Réessayer', p: 1, f: partager }, { t: 'Se déconnecter', f: deconnecter }]);
  }

  /* ---------- position ---------- */
  function envoyer(p) {
    return api('POST', 'position', { lat: p.coords.latitude, lon: p.coords.longitude, acc: Math.round(p.coords.accuracy || 0) }, { bg: 1 });
  }
  function lire(ok, ko) {
    if (!geoPossible()) return ko({ code: 'impossible' });
    navigator.geolocation.getCurrentPosition(ok, ko, { enableHighAccuracy: false, maximumAge: 120000, timeout: 20000 });
  }
  function partager() {
    var b = fen && fen.querySelector('button.p'); if (b) { b.disabled = true; b.textContent = 'Recherche de la position…'; }
    else if (!fen) fenetre('demande', 'Localisation en cours…', 'Recherche de votre position…', [{ t: 'Se déconnecter', f: deconnecter }]);
    lire(function (p) {
      envoyer(p).then(function () { envoiOk = true; fermerFen(); suivre(); }).catch(function (x) {
        fenetre('bloque', 'Position non enregistrée', (x && x.message) || 'La position n\'a pas pu être enregistrée.', [{ t: 'Réessayer', p: 1, f: partager }, { t: 'Se déconnecter', f: deconnecter }]);
      });
    }, function (e) { suspendre(e.code === 'impossible' ? 'impossible' : e.code === 1 ? 'bloque' : 'introuvable'); });
  }
  /* après la connexion : renvoi discret toutes les 5 minutes pour la carte, sans jamais bloquer ni afficher de message */
  function suivre() {
    clearInterval(minuterie);
    minuterie = setInterval(function () {
      if (!moi()) return;
      lire(function (p) { envoyer(p).catch(function () { }); }, function () { });
    }, 5 * 60 * 1000);
  }
  function debut(m) {
    if (!m.position_obligatoire) return;            // administrateur, ou partage rendu facultatif dans config.php
    if (m.position_ok) { if (geoPossible()) suivre(); return; }   // déjà partagée pour cette connexion (page rechargée, passage DGS ↔ DEF) : aucun message
    if (!geoPossible()) return suspendre('impossible');
    var p = navigator.permissions && navigator.permissions.query ? navigator.permissions.query({ name: 'geolocation' }) : Promise.reject();
    p.then(function (r) { if (r.state === 'granted') partager(); else if (r.state === 'denied') suspendre('bloque'); else demander(); })
     .catch(function () { demander(); });
  }

  /* suit la connexion et la déconnexion de l'utilisateur de la page */
  setInterval(function () {
    var m = moi(), u = m ? m.u : '';
    if (u === uCourant) return;
    clearInterval(minuterie); fermerFen(); envoiOk = false; uCourant = u;
    if (u) debut(m);
  }, 800);
})();
