/* Visuels d'OrthoConnect : photo du produit quand elle est en base,
   sinon une tuile sobre au nom de la marque. Aucun dessin. */
(function () {
  'use strict';
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function http(u) { return /^https?:\/\//i.test(String(u || '')) ? String(u) : ''; }

  // p : un produit du catalogue (visuel_url, nom, fournisseurs.nom)
  window.ocVisuelProduit = function (p) {
    var url = http(p && p.visuel_url);
    var marque = p && p.fournisseurs && p.fournisseurs.nom ? p.fournisseurs.nom : '';
    if (url) {
      return '<img class="oc-produit-img" src="' + esc(url) + '" alt="' + esc((p && p.nom) || '') + '" loading="lazy" referrerpolicy="no-referrer"'
        + ' onerror="this.replaceWith(ocTuileMarque(this.dataset.marque))" data-marque="' + esc(marque) + '">';
    }
    return window.ocTuileMarque(marque || (p && p.nom) || '');
  };
  window.ocTuileMarque = function (marque) {
    var d = document.createElement('span');
    d.className = 'oc-tuile-marque';
    d.textContent = marque;
    return d;
  };
  // La même chose en HTML, pour les gabarits en chaîne de caractères.
  var ancienne = window.ocVisuelProduit;
  window.ocVisuelProduitHtml = function (p) {
    var url = http(p && p.visuel_url);
    var marque = p && p.fournisseurs && p.fournisseurs.nom ? p.fournisseurs.nom : '';
    if (url) {
      return '<img class="oc-produit-img" src="' + esc(url) + '" alt="' + esc((p && p.nom) || '') + '" loading="lazy" referrerpolicy="no-referrer"'
        + ' onerror="var s=document.createElement(\'span\');s.className=\'oc-tuile-marque\';s.textContent=this.dataset.marque;this.replaceWith(s)" data-marque="' + esc(marque) + '">';
    }
    return '<span class="oc-tuile-marque">' + esc(marque || (p && p.nom) || '') + '</span>';
  };
  void ancienne;

  var COULEURS = ['#00727E', '#2F4E8F', '#3F7D5C', '#8F5E10'];
  // Une formation : aplat de couleur, nom de l'organisme.
  window.ocVisuelFormation = function (f, organisme) {
    var c = COULEURS[Math.abs(Number(f && f.id) || 0) % COULEURS.length];
    return '<span class="oc-tuile-organisme" style="background:' + c + '">' + esc(organisme || '') + '</span>';
  };
})();
