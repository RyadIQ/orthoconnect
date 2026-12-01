/* Illustrations d'OrthoConnect : dessinées ici, aucune image externe.
   Chaque fonction renvoie un fragment SVG (viewBox 400 x 240). */
(function () {
  'use strict';

  var MARINE = '#0F2B4D', TURQ = '#00727E', TURQ_V = '#00B8C8';

  // Une rangée de dents vue de face. jitter : désordre des dents (0 = alignées).
  function arche(o) {
    var n = 10, x0 = o.x, w = o.w, y = o.y, j = o.jitter || 0, g = '', fils = [];
    var pas = w / n;
    for (var i = 0; i < n; i++) {
      var d = Math.abs(i - 4.5) / 4.5;
      var tw = pas * (i === 4 || i === 5 ? 1.02 : 0.94);
      var th = (o.h || 46) * (1 - d * 0.22);
      var cx = x0 + pas * (i + 0.5);
      var cy = y - (o.courbe === undefined ? 12 : o.courbe) * d * d + Math.cos(i * 1.7) * 3.2 * j;
      var rot = Math.sin(i * 2.3) * 9 * j;
      var r = tw * 0.38;
      g += '<g transform="rotate(' + rot.toFixed(1) + ' ' + cx.toFixed(1) + ' ' + cy.toFixed(1) + ')">'
        + '<rect x="' + (cx - tw / 2).toFixed(1) + '" y="' + (cy - th / 2).toFixed(1) + '" width="' + tw.toFixed(1)
        + '" height="' + th.toFixed(1) + '" rx="' + r.toFixed(1) + '" fill="#fff" stroke="#CBD8E0" stroke-width="1.4"/>'
        + '<path d="M' + (cx - tw * 0.22).toFixed(1) + ' ' + (cy - th * 0.28).toFixed(1) + 'q' + (tw * 0.08).toFixed(1) + ' -'
        + (th * 0.1).toFixed(1) + ' ' + (tw * 0.2).toFixed(1) + ' -' + (th * 0.06).toFixed(1)
        + '" fill="none" stroke="#E8EFF3" stroke-width="2" stroke-linecap="round"/>';
      if (o.brackets) {
        var bs = Math.max(6, tw * 0.34);
        g += '<rect x="' + (cx - bs / 2).toFixed(1) + '" y="' + (cy - bs / 2).toFixed(1) + '" width="' + bs.toFixed(1)
          + '" height="' + bs.toFixed(1) + '" rx="1.6" fill="#9FB1C2" stroke="' + MARINE + '" stroke-width="1.2"/>';
      }
      g += '</g>';
      fils.push(cx.toFixed(1) + ',' + cy.toFixed(1));
    }
    if (o.brackets) g += '<polyline points="' + fils.join(' ') + '" fill="none" stroke="' + MARINE + '" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>';
    if (o.gouttiere) {
      g += '<rect x="' + (x0 - 5) + '" y="' + (y - (o.h || 46) / 2 - 15) + '" width="' + (w + 10) + '" height="' + ((o.h || 46) + 28)
        + '" rx="' + (pas * 0.7).toFixed(1) + '" fill="' + TURQ_V + '" fill-opacity=".16" stroke="' + TURQ_V + '" stroke-width="2.2"/>';
    }
    return g;
  }

  function fond(id, a, b) {
    return '<defs><linearGradient id="' + id + '" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + a + '"/><stop offset="1" stop-color="' + b + '"/></linearGradient></defs>'
      + '<rect width="400" height="240" fill="url(#' + id + ')"/>';
  }

  function ecran(x, y, w, h, contenu) {
    return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="10" fill="' + MARINE + '"/>'
      + '<rect x="' + (x + 8) + '" y="' + (y + 8) + '" width="' + (w - 16) + '" height="' + (h - 16) + '" rx="4" fill="#F4F8FA"/>'
      + contenu
      + '<rect x="' + (x + w / 2 - 6) + '" y="' + (y + h) + '" width="12" height="20" fill="#7C8FA3"/>'
      + '<rect x="' + (x + w / 2 - 34) + '" y="' + (y + h + 18) + '" width="68" height="7" rx="3.5" fill="#5D7088"/>';
  }

  var SCENES = {
    aligneurs: function (id) {
      var t = '';
      var xs = [14, 144, 274], js = [1.15, 0.55, 0];
      for (var k = 0; k < 3; k++) {
        t += arche({ x: xs[k], y: 112, w: 112, h: 36, courbe: 8, jitter: js[k], gouttiere: k === 2 });
        t += '<circle cx="' + (xs[k] + 56) + '" cy="178" r="13" fill="' + (k === 2 ? TURQ : '#fff') + '" stroke="' + TURQ + '" stroke-width="2"/>'
          + '<text x="' + (xs[k] + 56) + '" y="183" text-anchor="middle" font-family="Inter,sans-serif" font-size="14" font-weight="700" fill="' + (k === 2 ? '#fff' : TURQ) + '">' + (k + 1) + '</text>';
      }
      t += '<path d="M130 112h10m-4-4 5 4-5 4M260 112h10m-4-4 5 4-5 4" stroke="' + TURQ + '" stroke-width="2.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>';
      return fond(id, '#DDF0F1', '#F3FAFA') + t;
    },
    brackets: function (id) {
      return fond(id, '#E4EAF6', '#F6F8FD')
        + arche({ x: 50, y: 112, w: 300, h: 56, courbe: 16, jitter: 0.12, brackets: true })
        + '<rect x="50" y="170" width="300" height="10" rx="5" fill="#C9D4E6"/>';
    },
    cameras: function (id) {
      return fond(id, '#E4EAF6', '#F6F8FD')
        + arche({ x: 36, y: 150, w: 210, h: 44, courbe: 10 })
        + '<g transform="rotate(-32 300 120)"><rect x="262" y="56" width="52" height="132" rx="24" fill="' + MARINE + '"/>'
        + '<rect x="272" y="30" width="32" height="40" rx="10" fill="#4F6A8A"/><rect x="278" y="12" width="20" height="26" rx="6" fill="#9FB1C2"/>'
        + '<circle cx="288" cy="110" r="7" fill="' + TURQ_V + '"/></g>'
        + '<path d="M330 200c20 14 40 6 52-20" stroke="#5D7088" stroke-width="5" fill="none" stroke-linecap="round"/>';
    },
    logiciels_ortho: function (id) {
      return fond(id, '#E4EAF6', '#F6F8FD')
        + ecran(70, 28, 260, 150,
          arche({ x: 96, y: 100, w: 150, h: 30, courbe: 6 })
          + '<path d="M262 56c14 0 24 14 24 34s-10 34-24 34" fill="none" stroke="' + TURQ + '" stroke-width="3"/>'
          + '<path d="M262 124l-4 22M286 90h14" stroke="' + TURQ_V + '" stroke-width="3" stroke-linecap="round"/>'
          + '<rect x="96" y="132" width="90" height="6" rx="3" fill="#D4DFE8"/><rect x="96" y="144" width="60" height="6" rx="3" fill="#D4DFE8"/>');
    },
    logiciels_gestion: function (id) {
      var c = '';
      for (var r = 0; r < 4; r++) for (var q = 0; q < 6; q++) {
        var on = (r * 6 + q) % 5 === 1;
        c += '<rect x="' + (100 + q * 34) + '" y="' + (62 + r * 24) + '" width="28" height="18" rx="4" fill="' + (on ? TURQ_V : '#D4DFE8') + '"/>';
      }
      return fond(id, '#E4EAF6', '#F6F8FD') + ecran(70, 28, 260, 150, '<rect x="100" y="42" width="110" height="9" rx="4" fill="' + MARINE + '"/>' + c);
    },
    correcteurs_classe: function (id) {
      var ressort = 'M126 104l10-12 10 24 10-24 10 24 10-24 10 24 10-24 10 24 10-12';
      return fond(id, '#E4EAF6', '#F6F8FD')
        + arche({ x: 50, y: 82, w: 300, h: 40, courbe: 10, brackets: true })
        + arche({ x: 62, y: 162, w: 276, h: 40, courbe: -8, brackets: true })
        + '<path d="' + ressort + '" transform="translate(0 0)" fill="none" stroke="' + TURQ + '" stroke-width="3" stroke-linejoin="round"/>';
    },
    education_fonctionnelle: function (id) {
      return fond(id, '#DDF0F1', '#F3FAFA')
        + '<path d="M96 76c0 76 28 108 104 108s104-32 104-108" fill="none" stroke="' + TURQ_V + '" stroke-width="30" stroke-linecap="round"/>'
        + '<path d="M96 76c0 76 28 108 104 108s104-32 104-108" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="8" stroke-linecap="round"/>'
        + '<rect x="176" y="40" width="48" height="26" rx="13" fill="' + TURQ + '"/>';
    },
    congres: function (id) {
      var c = '';
      for (var r = 0; r < 3; r++) for (var q = 0; q < 5; q++) {
        var on = (r === 1 && q === 2);
        c += '<rect x="' + (96 + q * 34) + '" y="' + (96 + r * 28) + '" width="26" height="20" rx="4" fill="' + (on ? '#A4472A' : '#E6E0D6') + '"/>';
      }
      return fond(id, '#F8E7DE', '#FBF4EF')
        + '<rect x="78" y="40" width="200" height="150" rx="14" fill="#fff" stroke="#E4DED2" stroke-width="2"/>'
        + '<rect x="78" y="40" width="200" height="38" rx="14" fill="#A4472A"/><rect x="78" y="62" width="200" height="16" fill="#A4472A"/>'
        + '<circle cx="118" cy="40" r="6" fill="#fff"/><circle cx="238" cy="40" r="6" fill="#fff"/>' + c
        + '<g transform="translate(268 120)"><circle r="34" fill="' + MARINE + '"/><path d="M0 -20v22l14 10" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g>';
    },
    emploi: function (id) {
      return fond(id, '#E2F0E8', '#F3F9F5')
        + '<rect x="110" y="92" width="180" height="104" rx="14" fill="#3F7D5C"/><rect x="164" y="68" width="72" height="34" rx="10" fill="none" stroke="#3F7D5C" stroke-width="10"/>'
        + '<rect x="110" y="126" width="180" height="10" fill="#2E5F45"/><rect x="188" y="118" width="24" height="26" rx="5" fill="#fff"/>'
        + '<g transform="translate(300 62)"><path d="M0 0c-16 0-28 12-28 28 0 22 28 44 28 44s28-22 28-44C28 12 16 0 0 0z" fill="#0F2B4D"/><circle cy="28" r="10" fill="#fff"/></g>';
    },
    defaut: function (id) {
      return fond(id, '#E4EAF6', '#F6F8FD') + arche({ x: 50, y: 120, w: 300, h: 56, courbe: 16, jitter: 0.2 });
    }
  };

  var compteur = 0;
  function ocArtProduit(code) {
    var f = SCENES[code] || SCENES.defaut, id = 'ocg' + (++compteur);
    return '<svg class="oc-art" viewBox="0 0 400 240" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">' + f(id) + '</svg>';
  }

  var PALETTES = [['#00727E', '#0F2B4D'], ['#0F2B4D', '#2F4E8F'], ['#00727E', '#3F7D5C'], ['#8F5E10', '#0F2B4D']];
  // Fond de carte formation : dégradé de la charte, arche en filigrane, toque.
  function ocArtFormation(rang) {
    var p = PALETTES[Math.abs(rang || 0) % PALETTES.length], id = 'ocf' + (++compteur);
    return '<svg class="oc-art" viewBox="0 0 400 240" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">'
      + '<defs><linearGradient id="' + id + '" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + p[0] + '"/><stop offset="1" stop-color="' + p[1] + '"/></linearGradient></defs>'
      + '<rect width="400" height="240" fill="url(#' + id + ')"/>'
      + '<g opacity=".16">' + arche({ x: 20, y: 190, w: 360, h: 70, courbe: 20 }) + '</g>'
      + '<g transform="translate(262 52)"><path d="M0 34 66 8 132 34 66 60z" fill="#fff"/><path d="M26 46v28c0 12 18 22 40 22s40-10 40-22V46L66 60z" fill="#fff" fill-opacity=".78"/>'
      + '<path d="M126 38v34" stroke="#fff" stroke-width="4" stroke-linecap="round"/><circle cx="126" cy="76" r="6" fill="#fff"/></g>'
      + '</svg>';
  }

  window.ocArtProduit = ocArtProduit;
  window.ocArtFormation = ocArtFormation;
})();
