/* Guide « Se connecter et créer un compte » (page de connexion, v108), en français et en créole haïtien.
   Ouvert par « Comment créer un compte » et par « Guide » dans la création de compte.
   Le guide n'est pas traduit automatiquement (data-notr) : chaque langue a son propre texte.
   « Imprimer le guide » imprime les deux langues. */
(function () {
  'use strict';
  var IMG = 'img/guide/';
  var T = {
    fr: {
      onglet: 'Français', titre: 'Guide : se connecter et créer un compte', sous: 'Plateforme DGS / DEF · MENFP',
      qui: 'Qui fait quoi ?',
      quiDir: '<b>Directeur ou directrice d\'école</b> : vous créez votre compte vous-même avec le code de votre école (partie 2), puis vous vous connectez avec ce code (partie 1).',
      quiAutres: '<b>Évaluateur DGS, ingénieur DGS, pédagogue DEF, ingénieur DEF</b> : ne créez pas de compte. L\'administrateur crée votre compte et vous remet votre <b>nom d\'utilisateur</b> et un <b>mot de passe</b>. Passez directement à la partie 1.',
      cx: 'Partie 1 — Se connecter (tous les utilisateurs)',
      C: [
        ['Ouvrir la plateforme', 'Ouvrez l\'adresse de la plateforme donnée par l\'administrateur, dans <b>Chrome, Edge ou Firefox</b> (ordinateur ou téléphone). Sur la page d\'accueil du MENFP, cliquez sur <b>« Accéder à la plateforme »</b>.', '', ''],
        ['Nom d\'utilisateur et mot de passe', 'Dans <b>« Nom d\'utilisateur ou code de l\'école »</b> : le <b>directeur</b> tape le <b>code de son école</b> (exemple : <i>EN-SM-0142</i>) ; les <b>autres utilisateurs</b> tapent le nom d\'utilisateur reçu de l\'administrateur. Tapez ensuite votre <b>mot de passe</b> (l\'œil à droite permet de le voir), puis cliquez sur <b>« Se connecter »</b> ou appuyez sur <b>Entrée</b>.', 'connexion.jpg', 'Page de connexion : nom d\'utilisateur ou code de l\'école, mot de passe, bouton « Se connecter »'],
        ['Autoriser la position', 'Le navigateur affiche en haut de l\'écran : <i>« … veut connaître votre position »</i>. Cliquez sur <b>« Autoriser »</b>. Sans cela, la plateforme reste fermée (écran « Compte suspendu »).', 'POS', ''],
        ['Mot de passe provisoire', 'Si l\'administrateur vous a donné un mot de passe provisoire, la plateforme vous demande d\'en <b>choisir un nouveau</b> dès la première connexion : au moins 8 caractères, avec une majuscule, une minuscule, un chiffre et un caractère spécial.', '', ''],
        ['Se déconnecter', 'Quand vous avez fini, cliquez sur l\'icône rouge de <b>déconnexion</b>, en haut à droite. Votre travail est enregistré tout seul. Sur un ordinateur partagé, déconnectez-vous toujours.', '', '']],
      avant: 'Partie 2 — Créer un compte directeur : avant de commencer',
      avantL: [
        '<b>Le code de votre école</b> : le code enregistré dans la plateforme ou dans <b>SIGE</b>. Si vous ne le connaissez pas, demandez-le à l\'administrateur.',
        '<b>Votre téléphone ou votre e-mail</b> à portée de main : la plateforme y envoie un <b>code de confirmation à 6 chiffres</b>. Le numéro et l\'adresse sont ceux enregistrés pour votre école (par l\'administrateur ou dans SIGE) : vous ne les tapez pas.',
        '<b>Un mot de passe fort</b> : au moins 8 caractères, avec une majuscule, une minuscule, un chiffre et un caractère spécial (! @ # $ % * ?). Une jauge sous le champ indique s\'il est assez fort.'],
      etapes: 'Les étapes',
      E: [
        ['Ouvrir la création de compte', 'Sur la page de connexion, cliquez sur <b>« Créer un compte »</b>, en bas du formulaire.', 'etape0.jpg', 'Bouton « Créer un compte » sur la page de connexion'],
        ['Taper le code de l\'école', 'Tapez le <b>code de votre école</b>, exactement comme il est écrit (lettres, chiffres et tirets), puis cliquez sur <b>« Continuer »</b>.', 'etape1.jpg', 'Étape « École » : champ « Code de confirmation » et bouton « Continuer »'],
        ['Vérifier votre école', 'La plateforme affiche l\'école : nom, code, commune, département (avec « Vérifié dans SIGE » quand l\'école vient de SIGE). Si c\'est bien votre école, cliquez sur <b>« Oui, c\'est mon établissement »</b>. Sinon, cliquez sur <b>« Ce n\'est pas mon établissement »</b> et vérifiez le code.', 'etape2.jpg', 'Fiche de l\'école à vérifier'],
        ['Recevoir le code de confirmation', 'Cliquez sur <b>« Par SMS »</b> ou <b>« Par e-mail »</b>. Seule une partie du numéro ou de l\'adresse est affichée (exemple : <i>d•••@exemple.ht</i>). <b>Sans téléphone ni e-mail</b> : ouvrez <b>« J\'ai un code d\'activation de l\'administrateur »</b> et tapez le code qu\'il vous a remis (exemple : <i>K7M4-2QXP</i>), ou cliquez sur <b>« Continuer sans code »</b> : l\'administrateur validera votre compte.', 'etape3.jpg', 'Étape « Code reçu » : choix SMS ou e-mail, code de l\'administrateur, continuer sans code'],
        ['Taper le code reçu', 'Tapez les <b>6 chiffres</b> reçus. Le code est valable <b>15 minutes</b>. Pas d\'e-mail ? Regardez dans <b>« Spam »</b> ou <b>« Courrier indésirable »</b>, ou cliquez sur <b>« Renvoyer le code »</b> (possible après une minute).', 'etape4.jpg', 'Champ « Code reçu (6 chiffres) »'],
        ['Votre nom et votre mot de passe', 'Le message vert <b>« Code vérifié »</b> s\'affiche. Écrivez votre <b>nom et prénom</b> (souvent déjà rempli depuis SIGE), puis votre <b>mot de passe</b> deux fois. Cliquez sur <b>« Créer mon compte »</b>.', 'etape5.jpg', 'Étape « Mot de passe » : nom, mot de passe, confirmation'],
        ['Compte activé', 'Le message vert <b>« Votre compte est activé »</b> s\'affiche. Notez la ligne <b>« Connexion avec »</b> (le code de l\'école), puis cliquez sur <b>« Retour à la connexion »</b> et connectez-vous comme dans la partie 1. <b>Sans code</b> : le message orange indique que l\'administrateur doit valider le compte (validation automatique en général sous 48 h).', 'etape6.jpg', 'Compte activé : récapitulatif et ligne « Connexion avec »']],
      maj: 'Après une mise à jour de la plateforme',
      majT: 'Quand la plateforme est mise à jour, <b>tout le monde est déconnecté</b> : c\'est normal et voulu, pour que chacun travaille avec la nouvelle version. La page de connexion affiche <i>« La plateforme a été mise à jour : reconnectez-vous »</i>. Reconnectez-vous avec <b>le même nom d\'utilisateur (ou code de l\'école) et le même mot de passe</b> : rien n\'est perdu. Si la page paraît ancienne, appuyez sur <b>Ctrl + F5</b> (ou fermez et rouvrez le navigateur).',
      pb: 'En cas de problème', pbT: ['Message ou situation', 'Que faire'],
      P: [
        ['« Nom d\'utilisateur (ou code de l\'école) ou mot de passe incorrect »', 'Vérifiez le nom d\'utilisateur ou le code de l\'école, et le mot de passe (majuscules, minuscules ; l\'œil permet de le voir). Après plusieurs erreurs, la connexion est bloquée quelques minutes.'],
        ['« La plateforme a été mise à jour : reconnectez-vous »', 'Reconnectez-vous normalement, avec les mêmes identifiants.'],
        ['« Session fermée après … minutes d\'inactivité »', 'Par sécurité, la plateforme vous déconnecte quand vous ne faites rien pendant un moment. Reconnectez-vous : votre travail enregistré est conservé.'],
        ['« Compte suspendu » après la connexion', 'Cliquez sur le cadenas à gauche de l\'adresse du site, mettez <b>Position</b> sur <b>Autoriser</b>, puis cliquez sur <b>« Réessayer »</b>.'],
        ['« Ce code ne correspond à aucun établissement » ou « Ce code n\'existe pas dans SIGE »', 'Vérifiez le code (tirets, lettres, chiffres). S\'il est juste, contactez l\'administrateur.'],
        ['« Un compte directeur existe déjà pour cet établissement »', 'Il n\'y a qu\'un compte directeur par école. Connectez-vous avec le code de l\'école et votre mot de passe. Si ce compte n\'est pas le vôtre, contactez l\'administrateur.'],
        ['Les boutons « Par SMS » / « Par e-mail » n\'apparaissent pas', 'Aucun téléphone ni e-mail n\'est enregistré pour votre école. Utilisez le code d\'activation de l\'administrateur, ou « Continuer sans code ».'],
        ['« Un code vient d\'être envoyé… » ou « Trois codes ont déjà été envoyés »', 'Attendez une minute avant de redemander un code ; après trois envois, attendez 30 minutes ou contactez l\'administrateur.'],
        ['« Code incorrect ou expiré » / « Trop de codes incorrects »', 'Le code reçu est valable 15 minutes et le code de l\'administrateur ne sert qu\'une fois. Après 5 erreurs, attendez 10 minutes.'],
        ['« … il attend la validation de l\'administrateur »', 'Votre compte n\'est pas encore validé. Patientez jusqu\'à la date indiquée, ou contactez l\'administrateur.'],
        ['Mot de passe oublié', 'Cliquez sur « Mot de passe oublié ? » : contactez l\'administrateur, il vous donnera un nouveau mot de passe.']],
      fin: 'Gardez votre mot de passe pour vous : ne le donnez à personne, même à un collègue. Le MENFP ne vous demandera jamais votre mot de passe par téléphone, SMS ou e-mail.',
      go: 'Créer mon compte maintenant', imp: 'Imprimer le guide', fermer: 'Fermer le guide', etape: 'Étape'
    },
    kr: {
      onglet: 'Kreyòl ayisyen', titre: 'Gid : konekte epi kreye yon kont', sous: 'Platfòm DGS / DEF · MENFP',
      qui: 'Kiyès ki fè kisa ?',
      quiDir: '<b>Direktè oswa direktris lekòl</b> : se ou menm ki kreye kont ou ak kòd lekòl ou a (pati 2), apre sa ou konekte ak kòd sa a (pati 1).',
      quiAutres: '<b>Evalyatè DGS, enjenyè DGS, pedagòg DEF, enjenyè DEF</b> : pa kreye kont. Se administratè a ki kreye kont ou, epi li ba ou <b>non itilizatè</b> ou ak yon <b>modpas</b>. Ale dirèkteman nan pati 1.',
      cx: 'Pati 1 — Konekte (tout itilizatè)',
      C: [
        ['Louvri platfòm nan', 'Louvri adrès platfòm nan administratè a ba ou a, nan <b>Chrome, Edge oswa Firefox</b> (òdinatè oswa telefòn). Sou paj akèy MENFP a, klike sou <b>« Accéder à la plateforme »</b>.', '', ''],
        ['Non itilizatè ak modpas', 'Nan <b>« Nom d\'utilisateur ou code de l\'école »</b> : <b>direktè a</b> tape <b>kòd lekòl li</b> (egzanp : <i>EN-SM-0142</i>) ; <b>lòt itilizatè yo</b> tape non itilizatè administratè a ba yo a. Apre sa, tape <b>modpas</b> ou (ti je ki adwat la pèmèt ou wè l), epi klike sou <b>« Se connecter »</b> oswa peze <b>Entrée</b>.', 'connexion.jpg', 'Paj koneksyon : non itilizatè oswa kòd lekòl, modpas, bouton « Se connecter »'],
        ['Otorize pozisyon an', 'Navigatè a montre anlè ekran an : <i>« … veut connaître votre position »</i>. Klike sou <b>« Autoriser »</b>. Si ou pa fè sa, platfòm nan rete fèmen (ekran « Compte suspendu »).', 'POS', ''],
        ['Modpas pwovizwa', 'Si administratè a te ba ou yon modpas pwovizwa, platfòm nan ap mande w <b>chwazi yon nouvo</b> depi premye koneksyon an : omwen 8 karaktè, ak yon lèt majiskil, yon lèt miniskil, yon chif ak yon karaktè espesyal.', '', ''],
        ['Dekonekte', 'Lè w fini, klike sou ikòn wouj <b>dekoneksyon</b> an, anlè adwat. Travay ou anrejistre pou kont li. Sou yon òdinatè plizyè moun sèvi, toujou dekonekte.', '', '']],
      avant: 'Pati 2 — Kreye yon kont direktè : anvan ou kòmanse',
      avantL: [
        '<b>Kòd lekòl ou a</b> : kòd ki anrejistre nan platfòm nan oswa nan <b>SIGE</b>. Si ou pa konnen l, mande administratè a li.',
        '<b>Telefòn oswa imèl ou</b> bò kote w : platfòm nan voye yon <b>kòd konfimasyon 6 chif</b> la. Nimewo a ak adrès la se sa ki anrejistre pou lekòl ou a (pa administratè a oswa nan SIGE) : ou pa tape yo.',
        '<b>Yon modpas solid</b> : omwen 8 karaktè, ak yon lèt majiskil, yon lèt miniskil, yon chif ak yon karaktè espesyal (! @ # $ % * ?). Yon ba anba chan an montre si l solid ase.'],
      etapes: 'Etap yo',
      E: [
        ['Louvri kreyasyon kont lan', 'Sou paj koneksyon an, klike sou <b>« Créer un compte »</b>, anba fòmilè a.', 'etape0.jpg', 'Bouton « Créer un compte » sou paj koneksyon an'],
        ['Tape kòd lekòl la', 'Tape <b>kòd lekòl ou a</b>, egzakteman jan l ekri a (lèt, chif ak tirè), epi klike sou <b>« Continuer »</b>.', 'etape1.jpg', 'Etap « École » : chan « Code de confirmation » ak bouton « Continuer »'],
        ['Verifye lekòl ou a', 'Platfòm nan montre lekòl la : non, kòd, komin, depatman (ak « Vérifié dans SIGE » lè lekòl la soti nan SIGE). Si se lekòl ou, klike sou <b>« Oui, c\'est mon établissement »</b>. Si se pa li, klike sou <b>« Ce n\'est pas mon établissement »</b> epi verifye kòd la.', 'etape2.jpg', 'Fich lekòl la pou verifye'],
        ['Resevwa kòd konfimasyon an', 'Klike sou <b>« Par SMS »</b> oswa <b>« Par e-mail »</b>. Se yon pati nimewo a oswa adrès la sèlman ki parèt (egzanp : <i>d•••@exemple.ht</i>). <b>Si pa gen ni telefòn ni imèl</b> : louvri <b>« J\'ai un code d\'activation de l\'administrateur »</b> epi tape kòd administratè a ba ou a (egzanp : <i>K7M4-2QXP</i>), oswa klike sou <b>« Continuer sans code »</b> : administratè a ap valide kont ou.', 'etape3.jpg', 'Etap « Code reçu » : chwa SMS oswa imèl, kòd administratè, kontinye san kòd'],
        ['Tape kòd ou resevwa a', 'Tape <b>6 chif</b> ou resevwa yo. Kòd la bon pou <b>15 minit</b>. Ou pa wè imèl la ? Gade nan <b>« Spam »</b>, oswa klike sou <b>« Renvoyer le code »</b> (posib apre yon minit).', 'etape4.jpg', 'Chan « Code reçu (6 chiffres) »'],
        ['Non ou ak modpas ou', 'Mesaj vèt <b>« Code vérifié »</b> la parèt. Ekri <b>non ak prenon</b> ou (souvan li deja ekri, li soti nan SIGE), epi <b>modpas</b> ou de fwa. Klike sou <b>« Créer mon compte »</b>.', 'etape5.jpg', 'Etap « Mot de passe » : non, modpas, konfimasyon'],
        ['Kont lan aktive', 'Mesaj vèt <b>« Votre compte est activé »</b> la parèt. Note liy <b>« Connexion avec »</b> lan (kòd lekòl la), epi klike sou <b>« Retour à la connexion »</b> pou w konekte jan pati 1 di a. <b>San kòd</b> : mesaj oranj lan di administratè a dwe valide kont lan (li valide pou kont li anjeneral nan 48 è).', 'etape6.jpg', 'Kont aktive : rezime ak liy « Connexion avec »']],
      maj: 'Apre yon mizajou platfòm nan',
      majT: 'Lè platfòm nan resevwa yon mizajou, <b>tout moun dekonekte</b> : se nòmal, se konsa li fèt, pou chak moun travay ak nouvo vèsyon an. Paj koneksyon an montre <i>« La plateforme a été mise à jour : reconnectez-vous »</i>. Konekte ankò ak <b>menm non itilizatè a (oswa kòd lekòl la) ak menm modpas la</b> : ou pa pèdi anyen. Si paj la sanble ansyen, peze <b>Ctrl + F5</b> (oswa fèmen navigatè a epi louvri l ankò).',
      pb: 'Si gen pwoblèm', pbT: ['Mesaj oswa sitiyasyon', 'Sa pou w fè'],
      P: [
        ['« Nom d\'utilisateur (ou code de l\'école) ou mot de passe incorrect »', 'Verifye non itilizatè a oswa kòd lekòl la, ak modpas la (majiskil, miniskil ; ti je a pèmèt ou wè l). Apre plizyè erè, koneksyon an bloke kèk minit.'],
        ['« La plateforme a été mise à jour : reconnectez-vous »', 'Konekte ankò nòmalman, ak menm idantifyan yo.'],
        ['« Session fermée après … minutes d\'inactivité »', 'Pou sekirite, platfòm nan dekonekte w lè w pase yon moman san fè anyen. Konekte ankò : travay ki te anrejistre a la toujou.'],
        ['« Compte suspendu » apre koneksyon an', 'Klike sou kadna ki agòch adrès sit la, mete <b>Position</b> sou <b>Autoriser</b>, epi klike sou <b>« Réessayer »</b>.'],
        ['« Ce code ne correspond à aucun établissement » oswa « Ce code n\'existe pas dans SIGE »', 'Verifye kòd la (tirè, lèt, chif). Si l kòrèk, kontakte administratè a.'],
        ['« Un compte directeur existe déjà pour cet établissement »', 'Gen yon sèl kont direktè pou chak lekòl. Konekte ak kòd lekòl la ak modpas ou. Si kont sa a pa pou ou, kontakte administratè a.'],
        ['Bouton « Par SMS » / « Par e-mail » yo pa parèt', 'Pa gen ni telefòn ni imèl ki anrejistre pou lekòl ou a. Sèvi ak kòd aktivasyon administratè a, oswa « Continuer sans code ».'],
        ['« Un code vient d\'être envoyé… » oswa « Trois codes ont déjà été envoyés »', 'Tann yon minit anvan ou mande yon lòt kòd ; apre twa fwa, tann 30 minit oswa kontakte administratè a.'],
        ['« Code incorrect ou expiré » / « Trop de codes incorrects »', 'Kòd ou resevwa a bon pou 15 minit, e kòd administratè a sèvi yon sèl fwa. Apre 5 erè, tann 10 minit.'],
        ['« … il attend la validation de l\'administrateur »', 'Kont ou poko valide. Tann jiska dat ki ekri a, oswa kontakte administratè a.'],
        ['Ou bliye modpas ou', 'Klike sou « Mot de passe oublié ? » : kontakte administratè a, l ap ba ou yon nouvo modpas.']],
      fin: 'Kenbe modpas ou pou ou : pa bay pèsonn li, menm yon kolèg. MENFP p ap janm mande w modpas ou nan telefòn, SMS oswa imèl.',
      go: 'Kreye kont mwen kounye a', imp: 'Enprime gid la', fermer: 'Fèmen gid la', etape: 'Etap'
    }
  };
  function article(l) {
    var t = T[l];
    function etapeHtml(e, i) {
      var vis = e[2] === 'POS' ? '<div class="gdPos" aria-hidden="true"><span>dgs.menfp.gouv.ht</span> veut connaître votre position <i>Bloquer</i><i class="o">Autoriser</i></div>'
              : (e[2] ? '<img src="' + IMG + e[2] + '?v=108" alt="' + e[3] + '" loading="lazy">' : '');
      return '<li><div class="gdN"><span>' + t.etape + '</span><b>' + (i + 1) + '</b></div><div class="gdT"><h4>' + e[0] + '</h4><p>' + e[1] + '</p>' + vis + '</div></li>';
    }
    var h = '<article class="gdA" lang="' + (l === 'kr' ? 'ht' : 'fr') + '" data-l="' + l + '">' +
      '<header class="gdImp"><b>' + t.titre + '</b><span>' + t.sous + '</span></header>' +
      '<h3>' + t.qui + '</h3><div class="gdQui"><p class="ok">' + t.quiDir + '</p><p>' + t.quiAutres + '</p></div>' +
      '<h3>' + t.cx + '</h3><ol class="gdE">' + t.C.map(etapeHtml).join('') + '</ol>' +
      '<h3>' + t.avant + '</h3><ul class="gdL">' + t.avantL.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ul>' +
      '<h3>' + t.etapes + '</h3><ol class="gdE">';
    h += t.E.map(etapeHtml).join('');
    h += '</ol><h3>' + t.maj + '</h3><p class="gdMaj">' + t.majT + '</p>' +
      '<h3>' + t.pb + '</h3><table class="gdP"><thead><tr><th>' + t.pbT[0] + '</th><th>' + t.pbT[1] + '</th></tr></thead><tbody>' +
      t.P.map(function (r) { return '<tr><td>' + r[0] + '</td><td>' + r[1] + '</td></tr>'; }).join('') + '</tbody></table>' +
      '<p class="gdFin">' + t.fin + '</p></article>';
    return h;
  }
  /* page de couverture (bilingue) : en tête du guide à l'écran, première page à l'impression */
  function couverture() {
    return '<section class="gdCouv" aria-label="Page de couverture">' +
      '<div class="gdCvHaut"><span>République d\'Haïti</span><span>Repiblik Dayiti</span></div>' +
      '<div class="gdCvCentre">' +
        '<img class="gdCvLogo" src="' + IMG + 'logo_menfp.jpg" alt="Logo du Ministère de l\'Éducation Nationale et de la Formation Professionnelle (MENFP)">' +
        '<p class="gdCvMin">Ministère de l\'Éducation Nationale et de la Formation Professionnelle</p>' +
        '<div class="gdCvDir">' +
          '<div><b>DGS</b><span>Direction du Génie Scolaire</span><small>Grille d\'évaluation des établissements scolaires</small></div>' +
          '<div><b>DEF</b><span>Direction de l\'Enseignement Fondamental</span><small>Grille nationale de diagnostic initial · 101 écoles EFACAP</small></div>' +
        '</div>' +
        '<div class="gdCvTitre"><h1>Guide : se connecter et créer un compte</h1><p class="kr">Gid : konekte epi kreye yon kont</p></div>' +
        '<p class="gdCvSous">Plateforme DGS / DEF · pour tous les utilisateurs : directeurs, évaluateurs, pédagogues, ingénieurs<br><i>Platfòm DGS / DEF · pou tout itilizatè : direktè, evalyatè, pedagòg, enjenyè</i></p>' +
        '<ul class="gdCvSom"><li><span>1</span>Français</li><li><span>2</span>Kreyòl ayisyen</li></ul>' +
      '</div>' +
      '<div class="gdCvBas"><span>MENFP · DGS / DEF</span><span>Édition décembre 2026</span></div>' +
    '</section>';
  }
  var box = null, lang = 'fr', avant = null;
  function construire() {
    box = document.createElement('div');
    box.id = 'guideCompte'; box.className = 'gdOv'; box.hidden = true; box.setAttribute('data-notr', '');
    box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-labelledby', 'gdTitre');
    box.innerHTML = '<div class="gdB"><div class="gdH"><div><h2 id="gdTitre"></h2><p id="gdSous"></p></div>' +
      '<div class="gdOng" role="tablist"><button type="button" role="tab" data-l="fr">Français</button><button type="button" role="tab" data-l="kr">Kreyòl ayisyen</button></div>' +
      '<button type="button" class="gdX" aria-label="Fermer le guide"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>' +
      '<div class="gdC" tabindex="0">' + couverture() + article('fr') + article('kr') + '</div>' +
      '<div class="gdPied"><button type="button" class="gdImpB"></button><button type="button" class="gdGo"></button></div></div>';
    document.body.appendChild(box);
    box.querySelectorAll('.gdOng button').forEach(function (b) { b.addEventListener('click', function () { langue(b.getAttribute('data-l')); }); });
    box.querySelector('.gdX').addEventListener('click', fermer);
    box.addEventListener('click', function (e) { if (e.target === box) fermer(); });
    box.addEventListener('keydown', function (e) { if (e.key === 'Escape') fermer(); });
    box.querySelector('.gdImpB').addEventListener('click', function () { document.body.classList.add('gdPrint'); window.print(); });
    window.addEventListener('afterprint', function () { document.body.classList.remove('gdPrint'); });
    box.querySelector('.gdGo').addEventListener('click', function () { fermer(); var c = document.getElementById('lgCree'); if (c) c.click(); });
  }
  function langue(l) {
    lang = l === 'kr' ? 'kr' : 'fr'; var t = T[lang];
    box.querySelectorAll('.gdA').forEach(function (a) { a.hidden = a.getAttribute('data-l') !== lang; });
    box.querySelectorAll('.gdOng button').forEach(function (b) { b.setAttribute('aria-selected', b.getAttribute('data-l') === lang ? 'true' : 'false'); });
    box.querySelector('#gdTitre').textContent = t.titre; box.querySelector('#gdSous').textContent = t.sous;
    box.querySelector('.gdImpB').textContent = t.imp; box.querySelector('.gdGo').textContent = t.go;
    box.querySelector('.gdX').setAttribute('aria-label', t.fermer);
    box.querySelector('.gdC').scrollTop = 0;
  }
  function ouvrir() {
    if (!box) construire();
    avant = document.activeElement;
    var l = 'fr'; try { l = (window.I18N && I18N.langue && I18N.langue()) || 'fr'; } catch (x) { }
    langue(l); box.hidden = false; document.body.classList.add('gdOuvert');
    // depuis la création de compte, le bouton du bas ramène simplement à l'étape en cours
    var enIns = document.getElementById('insF') && !document.getElementById('insF').hidden;
    box.querySelector('.gdGo').hidden = enIns;
    setTimeout(function () { box.querySelector('.gdX').focus(); }, 0);
  }
  function fermer() {
    if (!box || box.hidden) return;
    box.hidden = true; document.body.classList.remove('gdOuvert');
    if (avant && avant.focus) try { avant.focus(); } catch (x) { }
  }
  window.DGS_GUIDE = { ouvrir: ouvrir, fermer: fermer };
})();
