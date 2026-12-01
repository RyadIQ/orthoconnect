// Guides éditoriaux d'OrthoConnect.
//
// Règle : aucun chiffre, aucune caractéristique sans source. Les tableaux
// comparatifs sont fabriqués à partir des fiches de la base (data/
// catalogue.json), pas recopiés à la main : si une fiche change, le guide
// suit au prochain build. Les chiffres externes citent leur source en bas
// de page, avec sa date.
//
// Ton : phrases courtes, vocabulaire des praticiens ("caméra intra-orale",
// pas "scanner"), pas de "gratuit", pas de tiret long.

const sourceFiche = (p) => `/produits/${p.slug}`;

const dateFr = (iso, opts = { day: 'numeric', month: 'long', year: 'numeric' }) =>
  new Intl.DateTimeFormat('fr-FR', { ...opts, timeZone: 'UTC' }).format(new Date(iso + 'T12:00:00Z'));

function plage(d1, d2) {
  if (!d2 || d2 === d1) return dateFr(d1);
  const a = new Date(d1 + 'T12:00:00Z'), b = new Date(d2 + 'T12:00:00Z');
  if (a.getUTCMonth() === b.getUTCMonth() && a.getUTCFullYear() === b.getUTCFullYear()) {
    return `${a.getUTCDate()} au ${dateFr(d2)}`;
  }
  return `${dateFr(d1, { day: 'numeric', month: 'long' })} au ${dateFr(d2)}`;
}

const listeOuvert = (v) => (Array.isArray(v) ? v.join(', ') : v);
const PAS = 'Non précisé dans la fiche';

function tableau({ legende, colonnes, lignes }) {
  const th = colonnes.map((c) => `<th scope="col">${c}</th>`).join('');
  const tr = lignes
    .map(([titre, ...cells]) => `<tr><th scope="row">${titre}</th>${cells.map((c) => `<td>${c}</td>`).join('')}</tr>`)
    .join('');
  return `<div class="oc-tableau"><table><caption>${legende}</caption><thead><tr><th scope="col"></th>${th}</tr></thead><tbody>${tr}</tbody></table></div>`;
}

export const guides = [
  /* ─────────────────────────────────────────────────────────────── */
  {
    slug: 'calendrier-congres-formations-orthodontie-2027',
    etiquette: 'Agenda',
    titre: 'Calendrier 2027 des congrès, salons et formations en orthodontie',
    metaTitre: 'Congrès, salons et formations en orthodontie : calendrier 2027',
    description:
      "Dates et lieux des congrès d'orthodontie 2027 (SFODF, CEO, EOS), de l'IDS de Cologne et des prochaines formations en France. Mis à jour au fil des annonces.",
    publie: '2026-12-01',
    maj: '2026-12-01',
    lecture: 4,
    chapo:
      "Les rendez-vous de l'année orthodontique, classés par date, avec les liens officiels. Chaque entrée renvoie vers le site officiel de l'organisateur.",
    liens: ['/congres', '/formations'],
    body: (ctx) => {
      const cong = ctx.data.congres;
      const ev = [
        ...cong.map((c) => ({
          d1: c.date_debut, d2: c.date_fin,
          titre: c.nom, lieu: `${c.ville}, ${c.pays}`, texte: c.description, url: c.url_officiel,
          lien: `/congres/${c.slug}`, type: 'Congrès',
        })),
        {
          d1: '2027-03-16', d2: '2027-03-20', titre: 'IDS 2027, salon international de la dentisterie',
          lieu: 'Cologne, Allemagne',
          texte: "Le grand salon mondial du matériel dentaire, tous les deux ans. Utile pour comparer caméras intra-orales, systèmes d'aligneurs et logiciels avant un achat.",
          url: 'https://www.ids-cologne.de/', type: 'Salon',
        },
      ].sort((a, b) => a.d1.localeCompare(b.d1));

      const formations = ctx.data.sessions
        .filter((s) => s.date_debut >= '2026-12-01')
        .map((s) => ({ s, f: ctx.data.formations.find((f) => f.id === s.formation_id) }))
        .filter((x) => x.f)
        .sort((a, b) => a.s.date_debut.localeCompare(b.s.date_debut));

      const li = (e) => `
<li>
  <div class="oc-date">${plage(e.d1, e.d2)}<small>${e.type}</small></div>
  <div>
    <h3>${e.lien ? `<a href="${e.lien}">${ctx.esc(e.titre)}</a>` : ctx.esc(e.titre)}</h3>
    <p>${ctx.esc(e.lieu)}. ${ctx.esc(e.texte)} ${e.url ? `<a href="${e.url}" rel="noopener" target="_blank">Site officiel</a>.` : ''}</p>
  </div>
</li>`;

      const lf = (x) => `
<li>
  <div class="oc-date">${plage(x.s.date_debut, x.s.date_fin)}<small>Formation</small></div>
  <div>
    <h3><a href="/formations/${x.f.slug}">${ctx.esc(x.f.titre)}</a></h3>
    <p>${ctx.esc(x.s.ville)}. ${ctx.esc(x.f.organisme_nom)}, ${new Intl.NumberFormat('fr-FR').format(x.f.prix).replace(/[\u202f\u00a0]/g, ' ')} € par participant.</p>
  </div>
</li>`;

      return `
<h2>Congrès et salons</h2>
<p>Trois congrès de référence sont annoncés pour le premier semestre 2027, plus l'IDS de Cologne en mars. Le seul organisé en France est la réunion scientifique de la SFODF, à Nice.</p>
<ul class="oc-agenda">${ev.map(li).join('')}</ul>

<div class="oc-reserve">
  <p><strong>Journées de l'Orthodontie.</strong> L'édition 2026 s'est tenue du 6 au 8 novembre au Palais des Congrès de Paris. Les dates de l'édition 2027 ne sont pas confirmées à ce jour. Nous les ajouterons dès l'annonce de la Fédération Française d'Orthodontie.</p>
</div>

<h2>Prochaines formations en France</h2>
<p>Les sessions ci-dessous sont celles que nous avons pu confirmer auprès des organismes. Le catalogue complet, avec les formations sans date annoncée, est sur la page <a href="/formations">Formations</a>.</p>
<ul class="oc-agenda">${formations.map(lf).join('')}</ul>

<div class="oc-repere">
  <p><strong>Une date à ajouter ?</strong></p>
  <p>Vous organisez une formation ou un congrès en orthodontie ? Écrivez-nous à <a href="mailto:contact@orthoconnect.fr">contact@orthoconnect.fr</a> avec le lien officiel : nous vérifions puis nous publions.</p>
</div>

<div class="oc-sources">
  <h2>Sources</h2>
  <ul>
    <li>SFODF : <a href="https://www.sfodf.org/" rel="noopener">sfodf.org</a>, dates relayées par l'office de tourisme Côte d'Azur France.</li>
    <li>Collège Européen d'Orthodontie : <a href="https://ceortho.fr/" rel="noopener">ceortho.fr</a>.</li>
    <li>European Orthodontic Society : <a href="https://congress.eoseurope.org" rel="noopener">congress.eoseurope.org</a>.</li>
    <li>IDS Cologne : <a href="https://www.ids-cologne.de/" rel="noopener">ids-cologne.de</a>.</li>
    <li>Journées de l'Orthodontie 2026 : Paris je t'aime, convention bureau de Paris.</li>
  </ul>
</div>`;
    },
  },

  /* ─────────────────────────────────────────────────────────────── */
  {
    slug: 'combien-orthodontistes-france',
    etiquette: 'Profession',
    titre: 'Combien y a-t-il d\'orthodontistes en France ?',
    metaTitre: "Combien d'orthodontistes en France ? Chiffres et définitions",
    description:
      "2 552 spécialistes qualifiés en ODF selon l'Ordre, mais le total dépend de ce qu'on compte. Les chiffres, leurs dates et leurs sources.",
    publie: '2026-12-01',
    maj: '2026-12-01',
    lecture: 4,
    chapo:
      "La réponse change selon qui compte et ce qu'il compte. Voici les chiffres disponibles, leur date, et ce qu'ils mesurent vraiment.",
    liens: ['/carte', '/emploi'],
    body: () => `
<h2>Le chiffre officiel : 2 552 spécialistes</h2>
<p>Selon l'Ordre national des chirurgiens-dentistes, la France comptait <strong>2 552 spécialistes qualifiés en orthopédie dento-faciale</strong> au 1er septembre 2025. Ils représentent environ 5,2 % des 47 600 chirurgiens-dentistes en activité recensés par la DREES en janvier 2025.</p>

<div class="oc-repere">
  <p><strong>À retenir</strong></p>
  <p>Le titre officiel est « spécialiste qualifié en orthopédie dento-faciale » (SQODF). La formation de spécialiste passe par trois années d'internat. Les généralistes qui exercent l'orthodontie de façon exclusive ne peuvent pas s'en prévaloir.</p>
</div>

<h2>Spécialistes, exclusifs, généralistes : trois réalités</h2>
<p>En France, l'orthodontie est exercée par deux catégories de praticiens. Les <strong>spécialistes qualifiés</strong>, titulaires du diplôme, et des <strong>chirurgiens-dentistes généralistes qui exercent l'orthodontie de façon exclusive</strong>, sans pouvoir se prévaloir du titre de spécialiste.</p>
<p>Un éditorial de la Revue d'Orthopédie Dento-Faciale publié en 2018 estimait l'ensemble à 4 000 praticiens, dont 2 200 spécialistes qualifiés et 1 800 généralistes à exercice exclusif. Ce chiffre date de huit ans : il donne un ordre de grandeur de la part des exclusifs, pas un effectif actuel.</p>

<h2>Pourquoi les chiffres ne concordent pas</h2>
<ul>
  <li><strong>Le périmètre.</strong> Compter les seuls spécialistes, ou ajouter les exclusifs non spécialistes, donne des totaux très différents.</li>
  <li><strong>La date.</strong> Les effectifs bougent chaque année avec les installations et les départs.</li>
  <li><strong>La source.</strong> Les annuaires en ligne et les cartes commerciales recensent des lieux et des fiches, pas des praticiens : une même personne peut apparaître plusieurs fois.</li>
</ul>

<div class="oc-reserve">
  <p>Aucun registre public ne recense à la fois les spécialistes et les exclusifs non spécialistes avec une mise à jour annuelle. Quand vous citez un chiffre, indiquez son périmètre et sa date.</p>
</div>

<h2>Ce que cela change pour un praticien</h2>
<p>Avec un peu plus de 2 500 spécialistes pour tout le territoire, le marché est étroit et la visibilité se joue entre confrères : collaborations, remplacements, formations, matériel. C'est ce que couvre OrthoConnect : la <a href="/carte">carte des orthodontistes</a>, les <a href="/emploi">offres d'emploi</a>, les <a href="/formations">formations</a> et le <a href="/produits">comparatif du matériel</a>.</p>

<div class="oc-sources">
  <h2>Sources</h2>
  <ul>
    <li>Ordre national des chirurgiens-dentistes, effectif des spécialistes ODF au 1er septembre 2025, et DREES, chirurgiens-dentistes en activité en janvier 2025, tels que repris par <a href="https://scrap.io/fr/fichier-email-orthodontistes" rel="noopener">Scrap.io</a>.</li>
    <li>Revue d'Orthopédie Dento-Faciale, éditorial 2018, volume 52, pages 3 à 5, <a href="https://odf.edpsciences.org/10.1051/odf/2017056/pdf" rel="noopener">DOI 10.1051/odf/2017056</a>.</li>
  </ul>
</div>`,
  },

  /* ─────────────────────────────────────────────────────────────── */
  {
    slug: 'comparer-cameras-intra-orales',
    etiquette: 'Matériel',
    titre: 'Caméras intra-orales : comment comparer iTero, TRIOS, Primescan et Medit',
    metaTitre: 'Comparer les caméras intra-orales : iTero, TRIOS, Primescan, Medit',
    description:
      "Poids, connectique, formats d'export, ouverture logicielle : le comparatif factuel de quatre caméras intra-orales et les questions à poser avant l'achat.",
    publie: '2026-12-01',
    maj: '2026-12-01',
    lecture: 5,
    chapo:
      "Une caméra intra-orale se choisit moins sur la qualité d'image, devenue comparable, que sur l'écosystème dans lequel elle vous place. Quatre modèles, six critères.",
    liens: ['/produits', '/produits/trios-5', '/produits/medit-i900'],
    body: (ctx) => {
      const ids = ['itero-lumina', 'trios-5', 'primescan-2', 'medit-i900'];
      const P = ids.map((s) => ctx.prod(s));
      const get = (p, k) => {
        const v = p.caracteristiques?.[k];
        return v ? ctx.esc(listeOuvert(v)) : PAS;
      };
      const entetes = P.map((p) => `<a href="${sourceFiche(p)}">${ctx.esc(p.nom)}</a><br><small>${ctx.esc(ctx.fourn(p.fournisseur_id)?.nom || '')}</small>`);
      return `
<h2>Le comparatif en un coup d'œil</h2>
${tableau({
  legende: "Caractéristiques relevées sur les fiches OrthoConnect, d'après les documents des fabricants.",
  colonnes: entetes,
  lignes: [
    ['Poids', ...P.map((p) => get(p, 'poids'))],
    ['Connectique', ...P.map((p) => get(p, 'connectique'))],
    ['Formats d\'export', ...P.map((p) => get(p, 'export'))],
    ['Ouverture', ...P.map((p) => get(p, 'ouverture'))],
    ['Logiciel', ...P.map((p) => get(p, 'logiciel'))],
    ['Poudrage', ...P.map((p) => get(p, 'poudrage'))],
  ],
})}

<h2>Ce que le tableau montre</h2>
<p><strong>Aucune des quatre ne demande de poudrage.</strong> Ce critère, longtemps discriminant, ne départage plus ces modèles.</p>
<p><strong>Le poids sépare nettement la Medit i900 des autres.</strong> Le fabricant annonce 165 g pour la pièce à main, contre environ 290 à 300 g pour la TRIOS 5. C'est aussi la seule des quatre dont la fiche indique une connectique filaire, alors que la TRIOS 5 fonctionne sur batterie en Wi-Fi ou en USB-C.</p>
<p><strong>L'ouverture est le vrai sujet d'achat.</strong> La Medit exporte en STL, PLY et OBJ sans module payant. La TRIOS 5 exporte en STL sans restriction, mais l'intégration directe vers un logiciel tiers peut passer par un module facturé à part. Pour l'iTero Lumina et la Primescan 2, les fiches recommandent de vérifier les conditions exactes d'export auprès du fournisseur : ces caméras sont conçues pour fonctionner avec leur propre flux, Invisalign d'un côté, DS Core et SureSmile de l'autre.</p>

<h2>Quatre questions à poser avant de signer</h2>
<ol>
  <li><strong>Mon laboratoire reçoit-il mes fichiers sans frais ?</strong> Demandez par écrit le format accepté et l'éventuel coût de transmission.</li>
  <li><strong>Que se passe-t-il si je change de système d'aligneurs ?</strong> Une caméra liée à un flux peut limiter ce choix.</li>
  <li><strong>Quels modules sont inclus, lesquels sont en option ?</strong> Simulation, suivi comparatif, intégration tierce : la liste se paie rarement d'un seul bloc.</li>
  <li><strong>Quel est le coût sur cinq ans ?</strong> Abonnement logiciel, embouts, garantie et mises à jour s'ajoutent au prix de la caméra.</li>
</ol>

<div class="oc-reserve">
  <p>Ces données viennent des documents publics des fabricants. Les prix ne sont pas publiés ici : ils varient selon les remises et les contrats. Pour vous procurer un tarif, passez par la fiche de la caméra.</p>
</div>

<div class="oc-sources">
  <h2>Sources</h2>
  <ul>${P.map((p) => `<li>Fiche OrthoConnect : <a href="${sourceFiche(p)}">${ctx.esc(p.nom)}</a>, établie d'après la documentation du fabricant.</li>`).join('')}</ul>
</div>`;
    },
  },

  /* ─────────────────────────────────────────────────────────────── */
  {
    slug: 'comparer-systemes-aligneurs',
    etiquette: 'Matériel',
    titre: 'Systèmes d\'aligneurs : les critères pour comparer',
    metaTitre: "Comparer les systèmes d'aligneurs : matériau, logiciel, attachements",
    description:
      "Invisalign, ClearCorrect, Spark, Smilers, SureSmile, Angel Aligner : matériau, logiciel de planification, mode de soumission et attachements, système par système.",
    publie: '2026-12-01',
    maj: '2026-12-01',
    lecture: 6,
    chapo:
      "Tous les systèmes fabriquent des gouttières transparentes. Ce qui diffère : le matériau, le logiciel où vous planifiez, la façon de transmettre le cas et les attachements disponibles.",
    liens: ['/produits', '/produits/invisalign', '/produits/spark'],
    body: (ctx) => {
      const ids = ['invisalign', 'clearcorrect', 'spark', 'smilers', 'suresmile-aligner', 'angel-aligner'];
      const P = ids.map((s) => ctx.prod(s));
      const c = (p, k) => (p.caracteristiques?.[k] ? ctx.esc(listeOuvert(p.caracteristiques[k])) : PAS);
      const lignes = P.map((p) => [
        `<a href="${sourceFiche(p)}">${ctx.esc(p.nom)}</a><br><small>${ctx.esc(ctx.fourn(p.fournisseur_id)?.nom || '')}</small>`,
        c(p, 'logiciel'), c(p, 'materiau'), c(p, 'soumission'),
      ]);
      const th = ['Logiciel de planification', 'Matériau', 'Soumission du cas'].map((x) => `<th scope="col">${x}</th>`).join('');
      const tr = lignes.map(([nom, ...cells]) => `<tr><th scope="row">${nom}</th>${cells.map((x) => `<td>${x}</td>`).join('')}</tr>`).join('');
      return `
<h2>Les quatre critères qui comptent</h2>
<p><strong>Le logiciel de planification.</strong> C'est là que vous passez du temps sur chaque cas. Certains fabricants proposent un logiciel fermé (ClinCheck pour Invisalign), d'autres une version web, une interface en français, ou des outils de visualisation des racines.</p>
<p><strong>Le matériau.</strong> Polyuréthane multicouche, PETG, polymère propriétaire à deux duretés : chaque fabricant revendique un comportement de force. Ces arguments viennent des fabricants, pas d'études comparatives indépendantes.</p>
<p><strong>La soumission du cas.</strong> Empreinte numérique seule, ou empreinte physique acceptée : cela détermine si vous devez investir dans une caméra intra-orale avant de commencer.</p>
<p><strong>Les attachements et auxiliaires.</strong> Taquets, bite ramps, découpes pour élastiques : leur variété conditionne ce que vous pourrez traiter sans recourir à d'autres techniques.</p>

<h2>Six systèmes comparés</h2>
<div class="oc-tableau"><table><caption>Données des fiches OrthoConnect, d'après les documents des fabricants.</caption><thead><tr><th scope="col">Système</th>${th}</tr></thead><tbody>${tr}</tbody></table></div>

<h2>Ce qu'il faut en retenir</h2>
<p><strong>Un flux fermé ou ouvert ?</strong> Spark se présente comme une plateforme ouverte, compatible avec tout fichier STL, et le fabricant cite DEXIS IOS parmi les caméras. Invisalign passe par ses propres caméras iTero. SureSmile Aligner s'intègre à la plateforme DS Core de Dentsply Sirona.</p>
<p><strong>L'origine de fabrication.</strong> Smilers est produit en France, et le fabricant recycle les chutes et les dispositifs collectés en fin de traitement. Angel Aligner est fabriqué en Chine, et ClearCorrect aux États-Unis.</p>
<p><strong>L'accès à la planification.</strong> Avec SureSmile Aligner, les dossiers et plans de traitement sont consultables en ligne hors du cabinet. Smilers propose une offre « Expert » dédiée aux orthodontistes, avec la suite Nemotec.</p>

<div class="oc-reserve">
  <p>Ce comparatif décrit des systèmes, il ne classe pas leurs résultats cliniques. Aucune des fiches ne s'appuie sur une étude comparative indépendante, et nous n'en publions pas de classement.</p>
</div>

<h2>Se former avant de se lancer</h2>
<p>Chaque système a ses règles de planification et ses protocoles. Plusieurs organismes proposent des formations dédiées, comme la <a href="/formations/smilers-expert-smile-set-up">formation Smilers Expert et Smile Set Up</a> : retrouvez toutes les sessions dans le <a href="/formations">catalogue</a>.</p>

<div class="oc-sources">
  <h2>Sources</h2>
  <ul>${P.map((p) => `<li>Fiche OrthoConnect : <a href="${sourceFiche(p)}">${ctx.esc(p.nom)}</a>, établie d'après la documentation du fabricant.</li>`).join('')}</ul>
</div>`;
    },
  },

  /* ─────────────────────────────────────────────────────────────── */
  {
    slug: 'brackets-autoligaturants-passifs-interactifs',
    etiquette: 'Matériel',
    titre: 'Brackets autoligaturants : passif, interactif, ou les deux',
    metaTitre: 'Brackets autoligaturants : passif ou interactif ? Le guide',
    description:
      "Damon Q2, Empower 2, In-Ovation R, EXPERIENCE mini metal : ce que veulent dire « passif » et « interactif », et comment les brackets du marché se répartissent.",
    publie: '2026-12-01',
    maj: '2026-12-01',
    lecture: 5,
    chapo:
      "Le clip qui ferme le slot n'a pas le même comportement selon les systèmes. Définitions, exemples, et ce que dit chaque fabricant.",
    liens: ['/produits', '/produits/damon-q2', '/produits/empower-2'],
    body: (ctx) => {
      const ids = ['damon-q2', 'damon-clear-2', 'empower-2', 'in-ovation-r', 'experience-mini-metal'];
      const P = ids.map((s) => ctx.prod(s));
      const conv = ['victory-series', 'discovery-smart', 'mini-sprint-ii', 'clarity-advanced'].map((s) => ctx.prod(s));
      const c = (p, k) => (p.caracteristiques?.[k] ? ctx.esc(listeOuvert(p.caracteristiques[k])) : PAS);
      const lig = P.map((p) => [
        `<a href="${sourceFiche(p)}">${ctx.esc(p.nom)}</a><br><small>${ctx.esc(ctx.fourn(p.fournisseur_id)?.nom || '')}</small>`,
        c(p, 'type'), c(p, 'ligature'), c(p, 'prescription'),
      ]);
      const tr = lig.map(([n, ...cells]) => `<tr><th scope="row">${n}</th>${cells.map((x) => `<td>${x}</td>`).join('')}</tr>`).join('');
      return `
<h2>Passif ou interactif : de quoi parle-t-on ?</h2>
<p>Un bracket autoligaturant remplace la ligature par un clip ou une glissière. La différence tient à ce que ce clip fait de l'arc.</p>
<ul>
  <li><strong>Passif.</strong> Le clip ou la glissière retient l'arc sans le comprimer dans le slot. Damon Q2 en est l'exemple, avec sa glissière SpinTek.</li>
  <li><strong>Interactif.</strong> Le clip est passif sur les arcs de faible section et devient actif sur les arcs de forte section. C'est le principe de l'In-Ovation R de Dentsply Sirona.</li>
  <li><strong>Les deux sur la même arcade.</strong> L'Empower 2 d'American Orthodontics se décline en passif, en interactif, ou combiné, avec des valeurs d'in et out communes aux deux versions pour pouvoir les associer sans compensation de premier ordre.</li>
</ul>

<h2>Cinq systèmes autoligaturants</h2>
<div class="oc-tableau"><table><caption>Données des fiches OrthoConnect, d'après les documents des fabricants.</caption><thead><tr><th scope="col">Bracket</th><th scope="col">Type</th><th scope="col">Mécanisme</th><th scope="col">Prescription</th></tr></thead><tbody>${tr}</tbody></table></div>

<h2>Et les brackets conventionnels ?</h2>
<p>Les brackets à ligature conventionnelle restent au catalogue des fabricants, avec un avantage évident : la variété des prescriptions et des modes de ligature. Quatre exemples :</p>
<ul>${conv.map((p) => `<li><a href="${sourceFiche(p)}"><strong>${ctx.esc(p.nom)}</strong></a> (${ctx.esc(ctx.fourn(p.fournisseur_id)?.nom || 'fabricant allemand')}) : ${ctx.esc(p.caracteristiques?.type || '')}, ${ctx.esc(p.caracteristiques?.materiau || '').toLowerCase()}.</li>`).join('')}</ul>

<div class="oc-reserve">
  <p>Les fiches décrivent les systèmes tels que les présentent leurs fabricants. Les débats cliniques sur l'efficacité comparée des autoligaturants et des brackets conventionnels relèvent de la littérature scientifique, pas d'un catalogue : nous n'y prenons pas parti.</p>
</div>

<h2>Se former à une technique</h2>
<p>Le choix d'un bracket va souvent avec une philosophie de traitement. Les <a href="/formations/tgo-electrodont-travaux-pratiques">travaux pratiques TGO sur Electrodont</a> proposés par GC Orthodontics Academy en sont un exemple : deux jours pour appliquer la technique, avec ou sans extraction de deuxièmes prémolaires.</p>

<div class="oc-sources">
  <h2>Sources</h2>
  <ul>${[...P, ...conv].map((p) => `<li>Fiche OrthoConnect : <a href="${sourceFiche(p)}">${ctx.esc(p.nom)}</a>, établie d'après la documentation du fabricant.</li>`).join('')}</ul>
</div>`;
    },
  },

  /* ─────────────────────────────────────────────────────────────── */
  {
    slug: 'education-fonctionnelle-myobrace-ef-line-froggymouth',
    etiquette: 'Matériel',
    titre: "Éducation fonctionnelle : Myobrace, EF Line, LM-Activator et Froggymouth",
    metaTitre: 'Éducation fonctionnelle en orthodontie : comparer 4 dispositifs',
    description:
      "Myobrace, EF Line, LM-Activator, Froggymouth : âge, port, matériau et association avec les appareils. Le comparatif factuel des dispositifs préfabriqués.",
    publie: '2026-12-01',
    maj: '2026-12-01',
    lecture: 5,
    chapo:
      "Quatre dispositifs préfabriqués pour rééduquer la langue, les lèvres et la ventilation chez l'enfant. Ils se ressemblent sur le papier, mais ne se portent pas du tout de la même façon.",
    liens: ['/produits', '/produits/myobrace', '/produits/froggymouth'],
    body: (ctx) => {
      const P = ['myobrace', 'ef-line', 'lm-activator', 'froggymouth'].map((s) => ctx.prod(s));
      const get = (p, k) => (p.caracteristiques?.[k] ? ctx.esc(listeOuvert(p.caracteristiques[k])) : PAS);
      const entetes = P.map((p) => `<a href="${sourceFiche(p)}">${ctx.esc(p.nom)}</a><br><small>${ctx.esc(ctx.fourn(p.fournisseur_id)?.nom || '')}</small>`);
      return `
<h2>Le principe : un appareil prêt à l'emploi</h2>
<p>Ces dispositifs reprennent des éléments des appareils fonctionnels classiques, comme la rampe linguale, l'élévateur ou les boucliers, sous une forme préfabriquée. Pas d'empreinte, pas de laboratoire : le praticien choisit une taille et lance le protocole. Le Froggymouth est à part, car il se porte entre les lèvres et non dans l'arcade.</p>

<h2>Le comparatif en un coup d'œil</h2>
${tableau({
  legende: "Caractéristiques relevées sur les fiches OrthoConnect, d'après les documents des fabricants.",
  colonnes: entetes,
  lignes: [
    ['Type', ...P.map((p) => get(p, 'type_dispositif'))],
    ['Âge', ...P.map((p) => get(p, 'age'))],
    ['Matériau', ...P.map((p) => get(p, 'materiau'))],
    ['Tailles', ...P.map((p) => get(p, 'tailles'))],
    ['Durée de port', ...P.map((p) => get(p, 'duree_port'))],
    ['Association', ...P.map((p) => get(p, 'association'))],
  ],
})}

<h2>Ce que le tableau montre</h2>
<p><strong>Le rythme de port change tout.</strong> Le Myobrace, l'EF Line et le LM-Activator reposent sur un port nocturne, complété selon les cas par un port diurne. Le Froggymouth demande quinze minutes par jour, en une séance, et son fabricant précise qu'un port plus long n'apporte pas de bénéfice supplémentaire. Pour un enfant qui supporte mal un appareil la nuit, ce n'est pas la même conversation avec les parents.</p>
<p><strong>Un seul des quatre se porte hors de l'arcade.</strong> Le Froggymouth reste compatible avec les bagues, les aligneurs et les plaques de Hawley, puisque le port est labial. Pour les trois autres, les fiches mentionnent l'association avec une rééducation myofonctionnelle et ne disent rien d'un port simultané avec un appareil multiattache : à vérifier auprès du fabricant.</p>
<p><strong>L'âge ouvre ou ferme la porte.</strong> Le Froggymouth est utilisable dès 3 ans et jusque chez l'adulte selon son fabricant. L'EF Line et le LM-Activator visent la denture mixte, le Myobrace propose des gammes distinctes selon l'âge et l'indication.</p>

<div class="oc-reserve">
  <p>Les fiches décrivent ces dispositifs tels que les présentent leurs fabricants. L'efficacité clinique de l'éducation fonctionnelle fait l'objet de débats dans la littérature : ce guide compare des produits, pas des résultats de traitement.</p>
</div>

<h2>Trois questions avant de choisir</h2>
<p>Quelle est l'indication : classe II, classe III, ventilation, interposition linguale ? Les versions diffèrent selon les gammes, l'EF Line en propose par exemple une pour la classe III. Quelle observance attendre de la famille : nuit entière ou quinze minutes bien tenues ? Et quel appareil le patient porte-t-il déjà, ce qui oriente vers le port labial ou vers la gouttière.</p>

<div class="oc-sources">
  <h2>Sources</h2>
  <ul>${P.map((p) => `<li>Fiche OrthoConnect : <a href="${sourceFiche(p)}">${ctx.esc(p.nom)}</a>, établie d'après la documentation du fabricant.</li>`).join('')}</ul>
</div>`;
    },
  },

  /* ─────────────────────────────────────────────────────────────── */
  {
    slug: 'logiciel-gestion-cabinet-orthodontie-orthalis-ortholeader',
    etiquette: 'Cabinet',
    titre: "Logiciel de gestion de cabinet d'orthodontie : Orthalis et Ortholeader",
    metaTitre: "Logiciel de cabinet d'orthodontie : Orthalis ou Ortholeader ?",
    description:
      "Modules, passerelles Doctolib, télétransmission, accords préalables : ce que couvrent Orthalis et Ortholeader, et les questions à poser avant de changer de logiciel.",
    publie: '2026-12-01',
    maj: '2026-12-01',
    lecture: 5,
    chapo:
      "Un logiciel d'orthodontie n'est pas un logiciel dentaire avec une couche en plus. Les durées de traitement, les échéances et les accords préalables imposent une logique propre. Deux éditeurs français, comparés sur leurs fiches.",
    liens: ['/produits', '/produits/orthalis', '/produits/ortholeader'],
    body: (ctx) => {
      const P = ['orthalis', 'ortholeader'].map((s) => ctx.prod(s));
      const get = (p, k) => (p.caracteristiques?.[k] ? ctx.esc(listeOuvert(p.caracteristiques[k])) : PAS);
      const entetes = P.map((p) => `<a href="${sourceFiche(p)}">${ctx.esc(p.nom)}</a><br><small>${ctx.esc(ctx.fourn(p.fournisseur_id)?.nom || '')}</small>`);
      return `
<h2>Pourquoi la spécialité change le logiciel</h2>
<p>Un traitement d'orthodontie dure des mois, avec des rendez-vous multiples, des devis, des échéanciers et des demandes d'accord préalable à renouveler. Un logiciel généraliste gère mal cette durée. Les deux solutions ci-dessous sont conçues pour elle, et toutes deux sont éditées en France.</p>

<h2>Le comparatif en un coup d'œil</h2>
${tableau({
  legende: "Caractéristiques relevées sur les fiches OrthoConnect, d'après les documents des éditeurs.",
  colonnes: entetes,
  lignes: [
    ['Modules', ...P.map((p) => get(p, 'modules'))],
    ['Spécificités orthodontie', ...P.map((p) => get(p, 'specificite_ortho'))],
    ['Passerelles', ...P.map((p) => get(p, 'interoperabilite'))],
    ['Télétransmission', ...P.map((p) => get(p, 'teletransmission'))],
    ['Imagerie', ...P.map((p) => get(p, 'imagerie'))],
  ],
})}

<h2>Ce que le tableau montre</h2>
<p><strong>Deux philosophies.</strong> Orthalis ajoute au socle de gestion des modules cliniques, dont une analyse céphalométrique à tracés automatiques et un module de ventilation. Ortholeader met en avant la séparation entre l'administratif et le clinique : le secrétariat dispose de sa propre fenêtre, qui n'expose que les informations de gestion.</p>
<p><strong>Les passerelles décident beaucoup.</strong> Les deux déclarent une passerelle avec Doctolib. Orthalis en annonce aussi avec Spark, DentalMonitoring et 3Shape, ce qui compte si votre flux d'aligneurs ou de suivi à distance passe par ces outils.</p>
<p><strong>Les accords préalables sont automatisés des deux côtés.</strong></p>

<h2>Cinq questions avant de changer</h2>
<p>Qui récupère vos données actuelles, dans quel format et à quel coût ? La télétransmission est-elle incluse ou facturée par le prestataire tiers ? Que devient l'imagerie déjà stockée ? Combien de temps dure la formation de l'équipe, et sur quel poste ? Enfin, comment l'éditeur gère-t-il les mises à jour réglementaires, qui reviennent chaque année ?</p>

<div class="oc-reserve">
  <p>Les prix et les conditions de contrat ne sont pas publiés ici : ils dépendent du nombre de praticiens et de postes. Demandez un devis détaillé et comparez-le sur la durée.</p>
</div>

<div class="oc-sources">
  <h2>Sources</h2>
  <ul>${P.map((p) => `<li>Fiche OrthoConnect : <a href="${sourceFiche(p)}">${ctx.esc(p.nom)}</a>, établie d'après la documentation de l'éditeur.</li>`).join('')}</ul>
</div>`;
    },
  },

  /* ─────────────────────────────────────────────────────────────── */
  {
    slug: 'logiciels-cephalometrie-dolphin-onyxceph-romexis',
    etiquette: 'Matériel',
    titre: 'Céphalométrie et imagerie : Dolphin, OnyxCeph et Romexis',
    metaTitre: 'Logiciels de céphalométrie : Dolphin, OnyxCeph, Planmeca Romexis',
    description:
      "Formats, hébergement, superpositions, modèle de licence : comparatif factuel de trois logiciels d'analyse céphalométrique et d'imagerie pour l'orthodontie.",
    publie: '2026-12-01',
    maj: '2026-12-01',
    lecture: 5,
    chapo:
      "Tracé, superposition, volume CBCT, modèles numériques : trois logiciels venus des États-Unis, d'Allemagne et de Finlande, avec des logiques de licence et d'hébergement très différentes.",
    liens: ['/produits', '/produits/dolphin-imaging', '/produits/onyxceph'],
    body: (ctx) => {
      const P = ['dolphin-imaging', 'onyxceph', 'planmeca-romexis'].map((s) => ctx.prod(s));
      const get = (p, k) => (p.caracteristiques?.[k] ? ctx.esc(listeOuvert(p.caracteristiques[k])) : PAS);
      const entetes = P.map((p) => `<a href="${sourceFiche(p)}">${ctx.esc(p.nom)}</a><br><small>${ctx.esc(ctx.fourn(p.fournisseur_id)?.nom || '')}</small>`);
      return `
<h2>Trois approches de la même question</h2>
<p>Tous les trois permettent le tracé céphalométrique et travaillent avec des modèles numériques. Ils se distinguent par ce qu'on peut y ajouter, par la place qu'ils prennent dans le cabinet et par la façon dont ils communiquent avec le reste de la chaîne numérique.</p>

<h2>Le comparatif en un coup d'œil</h2>
${tableau({
  legende: "Caractéristiques relevées sur les fiches OrthoConnect, d'après les documents des éditeurs.",
  colonnes: entetes,
  lignes: [
    ['Éditeur (pays)', ...P.map((p) => get(p, 'editeur_pays'))],
    ['Usage', ...P.map((p) => get(p, 'usage'))],
    ['Formats', ...P.map((p) => get(p, 'formats'))],
    ['Hébergement', ...P.map((p) => get(p, 'hebergement'))],
    ['Superposition', ...P.map((p) => get(p, 'superposition'))],
    ['Interopérabilité', ...P.map((p) => get(p, 'interoperabilite'))],
    ['Licence et poste', ...P.map((p) => get(p, 'modele_eco'))],
  ],
})}

<h2>Ce que le tableau montre</h2>
<p><strong>OnyxCeph mise sur la bibliothèque d'analyses.</strong> Sa fiche annonce plus d'une cinquantaine d'analyses céphalométriques, avec des données stockées localement et plusieurs niveaux de licence, achat définitif ou licence annuelle. Il fonctionne sous Windows uniquement.</p>
<p><strong>Romexis couvre le 3D le plus largement.</strong> Superposition de deux volumes CBCT, conversion d'un volume DICOM en modèle surfacique exportable en STL, export vers 3Shape et exocad, et choix entre hébergement local et service de transfert d'images. Le module de céphalométrie et la partie CFAO restent sous Windows.</p>
<p><strong>Dolphin se distingue par son ouverture.</strong> Il accepte les fichiers de toute caméra ou scanner qui exporte en STL ou en OBJ, et propose des superpositions céphalométriques d'évolution ainsi qu'une simulation de traitement en vue latérale. Sa base de données est locale.</p>

<h2>Questions à poser avant de choisir</h2>
<p>Travaillez-vous sur Mac ? Deux des trois ne conviennent alors pas à tous les modules. Voulez-vous partager des images avec un confrère ou un radiologue : un service de transfert intégré change la donne. Enfin, vos volumes CBCT proviennent-ils d'un seul appareil, ou de plusieurs centres d'imagerie ?</p>

<div class="oc-reserve">
  <p>Les fiches décrivent les logiciels tels que les présentent leurs éditeurs. La précision comparée des analyses relève de la littérature scientifique : ce guide ne la tranche pas.</p>
</div>

<div class="oc-sources">
  <h2>Sources</h2>
  <ul>${P.map((p) => `<li>Fiche OrthoConnect : <a href="${sourceFiche(p)}">${ctx.esc(p.nom)}</a>, établie d'après la documentation de l'éditeur.</li>`).join('')}</ul>
</div>`;
    },
  },

  /* ─────────────────────────────────────────────────────────────── */
  {
    slug: 'carriere-motion-3d-classe-ii-sagittal-first',
    etiquette: 'Matériel',
    titre: 'Carriere Motion 3D : corriger la classe II en début de traitement',
    metaTitre: 'Carriere Motion 3D : principe, ancrage, protocole et durée',
    description:
      "Barre rigide collée, élastiques intermaxillaires, ancrage mandibulaire : comment fonctionne le Carriere Motion 3D et ce que disent les protocoles publiés.",
    publie: '2026-12-01',
    maj: '2026-12-01',
    lecture: 4,
    chapo:
      "L'approche « sagittal first » corrige d'abord l'occlusion molaire et canine, puis passe à l'alignement. Le Carriere Motion 3D en est l'un des appareils les plus connus. Ce que dit la fiche, point par point.",
    liens: ['/produits', '/produits/carriere-motion-3d'],
    body: (ctx) => {
      const p = ctx.prod('carriere-motion-3d');
      const c = (k) => (p.caracteristiques?.[k] ? ctx.esc(listeOuvert(p.caracteristiques[k])) : PAS);
      return `
<h2>Le principe</h2>
<p>${ctx.esc(p.presentation || '')}</p>

<h2>Les caractéristiques de la fiche</h2>
${tableau({
  legende: "Caractéristiques relevées sur la fiche OrthoConnect, d'après les documents du fabricant et les protocoles publiés.",
  colonnes: ['Carriere Motion 3D'],
  lignes: [
    ['Correction', c('correction')],
    ['Tailles', c('tailles')],
    ['Ancrage', c('ancrage')],
    ['Protocole', c('protocole')],
    ['Durée de la phase', c('duree')],
    ['Suite du traitement', c('association')],
  ],
})}

<h2>Ce qu'il faut retenir en pratique</h2>
<p><strong>L'ancrage mandibulaire n'est pas optionnel.</strong> La force de distalisation passe par des élastiques tendus entre le crochet antérieur et la molaire mandibulaire : sans ancrage, l'arcade inférieure en paie le prix. Les protocoles publiés décrivent plusieurs solutions, de la gouttière de type Essix modifiée à l'ancrage osseux.</p>
<p><strong>La durée annoncée est une fourchette.</strong> Les séries publiées rapportent des phases allant d'environ 5 à environ 12 mois selon les échantillons. Cela dépend du cas, de la coopération du patient et de l'ancrage retenu.</p>
<p><strong>Ce n'est qu'une phase.</strong> L'appareil est suivi d'une phase multiattache ou d'aligneurs. Des associations avec des aligneurs actifs sur l'arcade opposée sont décrites dans la littérature.</p>

<div class="oc-reserve">
  <p>Les données viennent de la fiche, établie d'après le fabricant et des séries publiées. Elles ne remplacent pas la lecture des articles originaux ni une formation à la technique avant de l'adopter.</p>
</div>

<div class="oc-sources">
  <h2>Sources</h2>
  <ul><li>Fiche OrthoConnect : <a href="${sourceFiche(p)}">${ctx.esc(p.nom)}</a>, établie d'après la documentation du fabricant et les protocoles publiés.</li></ul>
</div>`;
    },
  },
];
