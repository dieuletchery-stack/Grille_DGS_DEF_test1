/* v86 - Mot de passe FORT (même règle que le serveur) :
   au moins 8 caractères (12 pour l'administrateur), une majuscule, une minuscule, un chiffre et un caractère spécial.
   DGS_mdpManque(p, min) -> liste de ce qui manque ; DGS_mdpMessage(p, min) -> message d'erreur ou '' ;
   DGS_mdpJauge(input, min) -> petite jauge « faible / moyen / fort » sous le champ, mise à jour pendant la saisie. */
(function () {
  'use strict';
  function manque(p, min) {
    p = String(p || ''); min = min || 8; var m = [];
    if (p.length < min) m.push('au moins ' + min + ' caractères');
    if (!/[A-Z]/.test(p)) m.push('une lettre majuscule');
    if (!/[a-z]/.test(p)) m.push('une lettre minuscule');
    if (!/[0-9]/.test(p)) m.push('un chiffre');
    if (!/[^A-Za-z0-9]/.test(p)) m.push('un caractère spécial (! @ # $ % * ?)');
    return m;
  }
  function message(p, min) {
    var m = manque(p, min); min = min || 8;
    if (!m.length) return '';
    return 'Mot de passe pas assez fort : il manque ' + m.join(', ') + '. Un mot de passe fort a au moins ' + min +
      ' caractères, avec une majuscule, une minuscule, un chiffre et un caractère spécial.';
  }
  function jauge(input, min) {
    if (!input || input.dataset.jauge) return; input.dataset.jauge = '1';
    var j = document.createElement('div'); j.className = 'mdpJ'; j.setAttribute('aria-live', 'polite'); j.hidden = true;
    j.innerHTML = '<span class="mdpJb"><i></i><i></i><i></i><i></i><i></i></span><span class="mdpJt"></span>';
    var hote = input.closest('.pw,.mdp,.mdpC') || input; hote.parentNode.insertBefore(j, hote.nextSibling);
    var maj = function () {
      var p = input.value; j.hidden = !p; if (!p) return;
      var m = manque(p, min), n = 5 - m.length, niv = n >= 5 ? 'fort' : n >= 3 ? 'moyen' : 'faible';
      j.className = 'mdpJ ' + niv;
      j.querySelectorAll('i').forEach(function (x, k) { x.className = k < n ? 'on' : ''; });
      j.querySelector('.mdpJt').textContent = niv === 'fort' ? 'Mot de passe fort' : 'Mot de passe ' + niv + ' - il manque : ' + m.join(', ');
    };
    input.addEventListener('input', maj); maj();
  }
  window.DGS_mdpManque = manque; window.DGS_mdpMessage = message; window.DGS_mdpJauge = jauge;
  var css = document.createElement('style');
  css.textContent = '.mdpJ{display:flex;align-items:center;gap:8px;width:100%;flex-basis:100%;margin:5px 0 8px;font-size:12.5px;line-height:1.35;color:#5b6475}' +
    '.mdpJb{display:inline-flex;gap:3px;flex:none}.mdpJb i{display:block;width:16px;height:5px;border-radius:3px;background:#d9dde5}' +
    '.mdpJ.faible .mdpJb i.on{background:#C8102E}.mdpJ.moyen .mdpJb i.on{background:#d98a00}.mdpJ.fort .mdpJb i.on{background:#1f7a3a}' +
    '.mdpJ.faible .mdpJt{color:#C8102E}.mdpJ.fort .mdpJt{color:#1f7a3a;font-weight:600}' +
    'html[data-theme="sombre"] .mdpJ{color:#c9cfdb}html[data-theme="sombre"] .mdpJb i{background:#3a4357}';
  (document.head || document.documentElement).appendChild(css);
})();
