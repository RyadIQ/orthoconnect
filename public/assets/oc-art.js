/* Visuels d'OrthoConnect : photos d'ambiance par thème, photo du produit
   quand elle est en base, sinon une tuile au nom de la marque. */
(function () {
  'use strict';
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function http(u) { return /^https?:\/\//i.test(String(u || '')) ? String(u) : ''; }
  var U = function (id, w) { if (/^https?:/.test(id)) return id; return 'https://images.unsplash.com/photo-' + id + '?w=' + (w || 800) + '&q=65&auto=format&fit=crop'; };
  var P = {
    aligneur: '1609840114035-3c981b782dfe', modele: '1777446899714-c26de766dffd', bagues: '1720685193964-4529228a33c1',
    scan: '1600170311833-c2cf5280ce49', radio: '1588776814546-1ffcf47267a5', salle: '1643660527098-559f89e45a92',
    scene: '1587825140708-dfaf72ae4b04', mains: '1564420228450-d9a5bc8d6565', gouttiere: '1598256989809-394fa4f6cd26',
    examen: '1663755489920-5e09f66d011a', implant: '1777445826358-f95518f49b44', tablette: '1777443726993-8f9c8e96e46e',
    sourire: '1663755787934-3742b0f5983a', machoire: '1749840672679-b8de5296e4a7', hero: '1777443726993-8f9c8e96e46e'
  };
  var ONM = 'https://sajpmjupqxztdymbcxhp.supabase.co/storage/v1/object/public/seo-images/og-images/og-image_1762956738884.jpg';
  var CAT = { aligneurs: 'aligneur', brackets: 'bagues', cameras: 'scan', logiciels_ortho: 'radio', logiciels_gestion: 'scan',
    correcteurs_classe: 'modele', education_fonctionnelle: 'mains' };
  var FORM = ['bagues', 'modele', 'gouttiere', 'aligneur', 'examen', 'mains'];
  window.ocPhoto = function (cle, w) { return U(P[cle] || P.bagues, w); };
  window.ocPhotoCategorie = function (code, w) { return U(P[CAT[code] || 'bagues'], w); };
  // Une photo en rapport avec le sujet : l'organisme d'abord (ONM a son propre visuel), puis les mots du titre.
  window.ocPhotoFormation = function (f, w, organisme) {
    var t = (((f && f.titre) || '') + ' ' + (organisme || '') + ' ' + ((f && f.thematique) || '')).toLowerCase();
    if (/onm|neuro/.test(t)) return ONM;
    var cle = null;
    if (/smilers|aligneur|invisalign|gouttière|gouttiere/.test(t)) cle = 'aligneur';
    else if (/minivis|implant|ancrage/.test(t)) cle = 'implant';
    else if (/cbct|3d|logiciel|set ?up|numérique|numerique|scan/.test(t)) cle = 'tablette';
    else if (/électrodont|electrodont|tgo|fil|arc|bracket|multi-?attache|autoligat/.test(t)) cle = 'bagues';
    else if (/fonction|myo|classe|mandib|occlusion/.test(t)) cle = 'machoire';
    if (!cle) cle = FORM[Math.abs(Number(f && f.id) || 0) % FORM.length];
    return U(cle === 'ONM' ? ONM : P[cle], w);
  };
  window.ocPhotoUrl = function (cle, w) { return U(P[cle], w); };

  function tuile(marque) { return '<span class="oc-tuile-marque">' + esc(marque) + '</span>'; }
  window.ocVisuelProduitHtml = function (p) {
    var url = http(p && p.visuel_url);
    var marque = p && p.fournisseurs && p.fournisseurs.nom ? p.fournisseurs.nom : ((p && p.nom) || '');
    var fond = 'style="--photo:url(' + window.ocPhotoCategorie(p && p.categorie, 700) + ')"';
    var contenu = url
      ? '<img class="oc-produit-img" src="' + esc(url) + '" alt="' + esc((p && p.nom) || '') + '" loading="lazy" referrerpolicy="no-referrer"'
        + ' onerror="var s=document.createElement(\'span\');s.className=\'oc-tuile-marque\';s.textContent=this.dataset.marque;this.replaceWith(s)" data-marque="' + esc(marque) + '">'
      : tuile(marque);
    return '<span class="oc-pv" ' + fond + '>' + contenu + '</span>';
  };
  window.ocVisuelFormation = function (f, organisme) {
    var cl = ['t1', 't2', 't3', 't4'][Math.abs(Number(f && f.id) || 0) % 4];
    return '<span class="oc-tuile-organisme ' + cl + '" style="--photo:url(' + window.ocPhotoFormation(f, 700, organisme) + ')"><span>' + esc(organisme || '') + '</span></span>';
  };
})();
