#!/usr/bin/env node
// OrthoConnect : génération des pages référençables.
//
// POURQUOI
//   Le site est une application à page unique : sans ce script, toute
//   adresse (formation, produit, congrès...) renvoie le même HTML, avec
//   le titre et la description de l'accueil. Les robots des réseaux
//   sociaux et le premier passage de Google ne lancent pas le JavaScript.
//
// CE QUE LE SCRIPT FAIT
//   1. Pages "coquille" : pour chaque fiche publique, une copie de
//      public/index.html dont l'en-tête (title, description, canonical,
//      Open Graph, JSON-LD) est celui de la fiche, avec en tête de page un
//      bloc de texte réel (#seo-snapshot). L'application retire ce bloc
//      au démarrage et affiche exactement la même chose : rien n'est
//      masqué à l'utilisateur, rien n'est servi aux robots seuls.
//   2. Guides éditoriaux : pages autonomes, légères, sous /guides.
//   3. sitemap.xml complet.
//
// CONFIDENTIALITÉ (décisions produit à ne pas inverser)
//   Seules les vues publiques sont lues. Jamais de tarif_prefere, de nom
//   de cabinet d'annonce, de coordonnée d'annonceur ni de fiche de
//   l'annuaire nominatif. Les annonces d'emploi n'ont pas de JSON-LD
//   JobPosting : cet objet exige le nom de l'employeur.
//
// USAGE
//   node scripts/build-seo.mjs           lit data/*.json
//   node scripts/build-seo.mjs --live    relit Supabase (clé publique)
//
// Le dossier de sortie est public/. Les pages générées sont listées dans
// data/.pages-generees : un nouveau build supprime d'abord les
// précédentes, pour qu'une fiche dépubliée disparaisse du site.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { guides } from '../content/guides.mjs';

const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PUBLIC = path.join(RACINE, 'public');
const ORIGINE = 'https://orthoconnect.fr';
const AUJOURDHUI = new Date().toISOString().slice(0, 10);
const IMAGE_PARTAGE = `${ORIGINE}/og-image.png`;

/* ── Données ─────────────────────────────────────────────────────── */
const lire = (f) => JSON.parse(fs.readFileSync(path.join(RACINE, 'data', f), 'utf8'));

async function charger() {
  const catalogue = lire('catalogue.json');
  let pub = lire('public.json');
  if (process.argv.includes('--live')) pub = await depuisSupabase(pub);
  return { ...catalogue, ...pub };
}

// Mode Netlify : mêmes tables, même clé publique que le navigateur. Les
// vues masquent déjà tout ce qui est confidentiel.
async function depuisSupabase(repli) {
  const html = fs.readFileSync(path.join(PUBLIC, 'index.html'), 'utf8');
  const url = html.match(/https:\/\/[a-z0-9]+\.supabase\.co/)?.[0];
  const cle = html.match(/sb_publishable_[A-Za-z0-9_-]+/)?.[0];
  if (!url || !cle) throw new Error('URL ou clé Supabase introuvable dans index.html');
  const get = async (t, q) => {
    const r = await fetch(`${url}/rest/v1/${t}?${q}`, { headers: { apikey: cle, Authorization: `Bearer ${cle}` } });
    if (!r.ok) throw new Error(`${t} : HTTP ${r.status}`);
    return r.json();
  };
  const formations = await get('formations_publiques', 'select=*&order=id');
  const sessions = await get('sessions_formation', 'select=formation_id,date_debut,date_fin,ville,url_inscription,horaires&actif=eq.true&order=date_debut');
  const organismes = await get('organismes', 'select=id,nom,site_web,description,qualiopi,partenaire&actif=eq.true');
  const congres = await get('congres', 'select=slug,nom,type,organisateur,sigle,edition,date_debut,date_fin,ville,pays,lieu,description,url_officiel,verifie_le&statut=eq.publie&order=date_debut');
  const emploi = await get('offres_emploi_publiques', 'select=id,slug,titre,ville,departement,type_contrat,publie_le,expire_le');
  const produits = await get('produits', 'select=*&visible=eq.true&order=categorie,nom');
  const fournisseurs = await get('fournisseurs', 'select=id,nom,slug,pays,site_url,partenaire&actif=eq.true');
  const categories = await get('categories_produits', 'select=code,libelle,libelle_pluriel&actif=eq.true&order=ordre');
  const nettoyer = ({ a_tarif_prefere, statut, ...f }) => f;
  return {
    ...repli,
    formations: formations.map(nettoyer), sessions, organismes, congres, emploi,
    produits, fournisseurs, categories,
  };
}

/* ── Utilitaires ─────────────────────────────────────────────────── */
const esc = (s) =>
  String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const attr = esc;
const json = (o) => JSON.stringify(o).replace(/</g, '\\u003c');

const dateFr = (iso, o = { day: 'numeric', month: 'long', year: 'numeric' }) =>
  new Intl.DateTimeFormat('fr-FR', { ...o, timeZone: 'UTC' }).format(new Date(String(iso).slice(0, 10) + 'T12:00:00Z'));

function plage(d1, d2) {
  if (!d2 || d2 === d1) return dateFr(d1);
  const a = new Date(d1 + 'T12:00:00Z'), b = new Date(d2 + 'T12:00:00Z');
  if (a.getUTCMonth() === b.getUTCMonth() && a.getUTCFullYear() === b.getUTCFullYear()) return `${a.getUTCDate()} au ${dateFr(d2)}`;
  return `${dateFr(d1, { day: 'numeric', month: 'long' })} au ${dateFr(d2)}`;
}

// Coupe sur un mot, sans dépasser n signes : au-delà, les moteurs tronquent.
function court(texte, n) {
  const t = String(texte || '').replace(/\s+/g, ' ').trim();
  if (t.length <= n) return t;
  const c = t.slice(0, n - 1);
  return c.slice(0, c.lastIndexOf(' ') > 40 ? c.lastIndexOf(' ') : c.length).replace(/[,;:\s]+$/, '') + '…';
}

// Titre d'onglet de 60 signes au plus : avec la marque si elle tient, sinon le titre seul.
function titreP(base, suffixe = ' | OrthoConnect') {
  const t = String(base || '').replace(/\s+/g, ' ').trim();
  return t.length + suffixe.length <= 60 ? t + suffixe : court(t, 60);
}

const paragraphes = (t) =>
  String(t || '').split(/\n{2,}/).map((p) => p.trim()).filter(Boolean).map((p) => `<p>${esc(p)}</p>`).join('');

const LIBELLE_CONTRAT = {
  collaboration_salariee: 'Collaboration salariée',
  collaboration_liberale: 'Collaboration libérale',
  remplacement: 'Remplacement',
  association: 'Association',
  cession: 'Cession de cabinet',
};
const LIBELLE_FORMAT = { presentiel: 'Présentiel', distanciel: 'Distanciel', hybride: 'Hybride' };
const LIBELLE_NIVEAU = { initiation: 'Initiation', intermediaire: 'Intermédiaire', expert: 'Expert' };
const euros = (n) => new Intl.NumberFormat('fr-FR').format(n).replace(/\u202f|\u00a0/g, ' ') + ' €';
const jours = (d) => (String(d) === '1' ? '1 jour' : `${d} jours`);

/* ── Gabarit de la coquille ──────────────────────────────────────── */
const SOURCE = fs.readFileSync(path.join(PUBLIC, 'index.html'), 'utf8');

function remplacer(html, motif, valeur, nom) {
  if (!motif.test(html)) throw new Error(`Gabarit : repère introuvable pour ${nom}`);
  return html.replace(motif, () => valeur);
}

function coquille({ chemin, titre, description, ogType = 'website', jsonld = [], corps }) {
  const url = ORIGINE + chemin;
  let h = SOURCE;
  h = remplacer(h, /<title>[^<]*<\/title>/, `<title>${esc(titre)}</title>`, 'title');
  h = remplacer(h, /<meta name="description" id="metaDescription" content="[^"]*">/,
    `<meta name="description" id="metaDescription" content="${attr(description)}">`, 'description');
  h = remplacer(h, /<link rel="canonical" id="lienCanonique" href="[^"]*">/,
    `<link rel="canonical" id="lienCanonique" href="${attr(url)}">`, 'canonical');
  h = remplacer(h, /<meta property="og:type" id="ogType" content="[^"]*">/,
    `<meta property="og:type" id="ogType" content="${attr(ogType)}">`, 'og:type');
  h = remplacer(h, /<meta property="og:url" id="ogUrl" content="[^"]*">/,
    `<meta property="og:url" id="ogUrl" content="${attr(url)}">`, 'og:url');
  h = remplacer(h, /<meta property="og:title" id="ogTitre" content="[^"]*">/,
    `<meta property="og:title" id="ogTitre" content="${attr(titre)}">`, 'og:title');
  h = remplacer(h, /<meta property="og:description" id="ogDescription" content="[^"]*">/,
    `<meta property="og:description" id="ogDescription" content="${attr(description)}">`, 'og:description');
  const blocs = jsonld.map((o) => `<script type="application/ld+json">${json(o)}</script>`).join('\n');
  h = remplacer(h, /<\/head>/,
    `${blocs}\n<style>#seo-snapshot{display:none}</style>\n<noscript><style>#seo-snapshot{display:block;max-width:760px;margin:0 auto;padding:24px;font:16px/1.6 system-ui,sans-serif}.page{display:none!important}</style></noscript>\n</head>`, 'fin de head');
  h = remplacer(h, /<body>/, `<body>\n<div id="seo-snapshot">${corps}</div>`, 'body');
  return h;
}

const fil = (items) => ({
  '@context': 'https://schema.org', '@type': 'BreadcrumbList',
  itemListElement: items.map(([name, p], i) => ({ '@type': 'ListItem', position: i + 1, name, item: ORIGINE + p })),
});

const NAV = `<nav aria-label="Navigation principale"><a href="/">Accueil</a> · <a href="/formations">Formations</a> · <a href="/produits">Matériel</a> · <a href="/congres">Congrès</a> · <a href="/emploi">Emploi</a> · <a href="/carte">Carte</a> · <a href="/guides">Articles</a></nav>`;
const PIED = `<footer><p><a href="/mentions-legales">Mentions légales</a> · <a href="/cgu">Conditions d'utilisation</a> · <a href="/confidentialite">Confidentialité</a> · <a href="mailto:contact@orthoconnect.fr">contact@orthoconnect.fr</a></p></footer>`;
const enveloppe = (contenu) => `${NAV}<main>${contenu}</main>${PIED}`;

/* ── Pages ───────────────────────────────────────────────────────── */
const sorties = new Map(); // chemin -> html
const entreesSitemap = [];
const ajouter = (chemin, html, meta = {}) => {
  sorties.set(chemin, html);
  entreesSitemap.push({ chemin, ...meta });
};

function construire(data) {
  const fourn = (id) => data.fournisseurs.find((f) => f.id === id);
  const prod = (slug) => {
    const p = data.produits.find((x) => x.slug === slug);
    if (!p) throw new Error(`Produit introuvable pour un guide : ${slug}`);
    return p;
  };
  const cat = (code) => data.categories.find((c) => c.code === code);
  const orga = (id) => data.organismes.find((o) => o.id === id);
  const futures = (id) => data.sessions.filter((s) => s.formation_id === id && (s.date_fin || s.date_debut) >= AUJOURDHUI);

  /* Formations */
  for (const f of data.formations) {
    const ch = `/formations/${f.slug}`;
    const sess = futures(f.id);
    const o = orga(f.organisme_id);
    const prochain = sess[0];
    const intro = String(f.description || '').split(/\n{2,}/)[0];
    const desc = court(
      `${f.titre}${prochain ? `, ${prochain.ville}, ${dateFr(prochain.date_debut)}` : ''}. ${f.organisme_nom ? f.organisme_nom + '. ' : ''}${jours(f.duree)}${f.prix ? `, ${euros(f.prix)}` : ''}. ${intro}`, 155);
    const jsonld = [
      {
        '@context': 'https://schema.org', '@type': 'Course',
        name: f.titre, description: String(f.description || '').replace(/\n+/g, ' '),
        inLanguage: 'fr', educationalLevel: LIBELLE_NIVEAU[f.niveau] || undefined,
        provider: { '@type': 'Organization', name: f.organisme_nom, sameAs: f.organisme_site_web || undefined },
        ...(f.prix ? { offers: { '@type': 'Offer', category: 'Paid', price: f.prix, priceCurrency: 'EUR' } } : {}),
        hasCourseInstance: sess.map((s) => ({
          '@type': 'CourseInstance', courseMode: 'Onsite',
          startDate: s.date_debut, endDate: s.date_fin || s.date_debut,
          location: { '@type': 'Place', name: s.ville, address: { '@type': 'PostalAddress', addressLocality: s.ville, addressCountry: 'FR' } },
        })),
      },
      fil([['Accueil', '/'], ['Formations', '/formations'], [f.titre, ch]]),
    ];
    const corps = enveloppe(`
<p><a href="/formations">Formations</a> &rsaquo; ${esc(f.titre)}</p>
<h1>${esc(f.titre)}</h1>
<p>${esc(f.organisme_nom || '')}${f.thematique ? ` · ${esc(f.thematique)}` : ''}</p>
${paragraphes(f.description)}
<h2>Informations pratiques</h2>
<ul>
<li>Durée : ${esc(jours(f.duree))}</li>
<li>Format : ${esc(LIBELLE_FORMAT[f.format] || f.format || '')}</li>
${f.niveau ? `<li>Niveau : ${esc(LIBELLE_NIVEAU[f.niveau] || f.niveau)}</li>` : ''}
${f.prix ? `<li>Tarif : ${euros(f.prix)}</li>` : ''}
<li>Éligible DPC : ${f.dpc ? 'oui' : 'non'}</li>
${f.formateur_nom ? `<li>Intervenant : ${esc(f.formateur_nom)}</li>` : ''}
${f.horaires ? `<li>Horaires : ${esc(f.horaires)}</li>` : ''}
</ul>
${sess.length ? `<h2>Prochaines sessions</h2><ul>${sess.map((s) => `<li>${esc(plage(s.date_debut, s.date_fin))}, ${esc(s.ville)}</li>`).join('')}</ul>` : '<p>Aucune session à venir n\'est annoncée pour le moment.</p>'}
${f.prerequis ? `<h2>Public et prérequis</h2>${paragraphes(f.prerequis)}` : ''}
<p>Les praticiens inscrits peuvent enregistrer cette formation. Informations vérifiées le ${esc(dateFr(f.verifie_le))}.</p>`);
    ajouter(ch, coquille({ chemin: ch, titre: titreP(({ 'smilers-expert-smile-set-up': 'Formation Smilers Expert et Smile Set Up' })[f.slug] || f.titre), description: desc, jsonld, corps }),
      { lastmod: f.verifie_le, freq: 'weekly', prio: '0.8' });
  }

  /* Produits */
  for (const p of data.produits) {
    const ch = `/produits/${p.slug}`;
    const f = fourn(p.fournisseur_id);
    const c = cat(p.categorie);
    const cta = 'Fiche détaillée et demande de tarif.';
    const debut = `${p.nom}${f ? ` (${f.nom})` : ''} : ${p.accroche || p.presentation || ''}`;
    const desc = court(debut, 155 - cta.length - 1).replace(/…$/, '').replace(/[.\s]+$/, '') + '. ' + cta;
    const titreProduit = (() => {
      const marque = f && !p.nom.toLowerCase().includes(f.nom.toLowerCase()) ? ` (${f.nom})` : '';
      const genre = (c?.libelle_pluriel || c?.libelle) ? ` : ${(c.libelle_pluriel || c.libelle).toLowerCase()}` : '';
      for (const t of [`${p.nom}${marque}${genre} | OrthoConnect`, `${p.nom}${marque} | OrthoConnect`, `${p.nom} | OrthoConnect`]) if (t.length <= 60) return t;
      return `${court(p.nom, 44)} | OrthoConnect`;
    })();
    const jsonld = [
      // Pas de type Product : Google l'exige avec un prix, un avis ou une note, que
      // nous n'avons pas (tarif sur demande). WebPage ne produit aucune erreur.
      {
        '@context': 'https://schema.org', '@type': 'WebPage',
        name: p.nom, description: p.presentation || p.accroche, inLanguage: 'fr',
        about: { '@type': 'Thing', name: p.nom, description: p.accroche || p.presentation },
      },
      fil([['Accueil', '/'], ['Matériel', '/produits'], [p.nom, ch]]),
    ];
    const carac = Object.entries(p.caracteristiques || {})
      .map(([k, v]) => `<li><strong>${esc(k.charAt(0).toUpperCase() + k.slice(1))}</strong> : ${esc(Array.isArray(v) ? v.join(', ') : v)}</li>`).join('');
    const corps = enveloppe(`
<p><a href="/produits">Matériel</a> &rsaquo; ${esc(c?.libelle_pluriel || c?.libelle || '')} &rsaquo; ${esc(p.nom)}</p>
<h1>${esc(p.nom)}</h1>
<p>${f ? `Fabricant : ${esc(f.nom)}${f.pays ? `, ${esc(f.pays)}` : ''}. ` : ''}${esc(p.accroche || '')}</p>
${paragraphes(p.presentation)}
${carac ? `<h2>Caractéristiques</h2><ul>${carac}</ul>` : ''}
${p.limites ? `<h2>Limites</h2>${paragraphes(p.limites)}` : ''}
${p.formation_requise ? `<p>Formation requise : ${esc(p.formation_requise)}</p>` : ''}
<p>Fiche établie d'après la documentation du fabricant. Les praticiens inscrits peuvent demander un tarif.</p>`);
    ajouter(ch, coquille({ chemin: ch, titre: titreProduit, description: desc, jsonld, corps }),
      { lastmod: (p.modifie_le || AUJOURDHUI).slice(0, 10), freq: 'monthly', prio: '0.7' });
  }

  /* Congrès */
  for (const c of data.congres) {
    const ch = `/congres/${c.slug}`;
    const lieu = [c.lieu, c.ville, c.pays].filter(Boolean).join(', ');
    const desc = court(`${c.nom} : ${plage(c.date_debut, c.date_fin)}, ${c.ville} (${c.pays}). ${c.description || ''}`, 155);
    const jsonld = [
      {
        '@context': 'https://schema.org', '@type': 'Event',
        name: c.nom, description: c.description, startDate: c.date_debut, endDate: c.date_fin || c.date_debut,
        eventStatus: 'https://schema.org/EventScheduled', eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
        location: { '@type': 'Place', name: c.lieu || c.ville, address: { '@type': 'PostalAddress', addressLocality: c.ville, addressCountry: c.pays } },
        organizer: { '@type': 'Organization', name: c.organisateur },
        url: c.url_officiel || undefined,
      },
      fil([['Accueil', '/'], ['Congrès', '/congres'], [c.nom, ch]]),
    ];
    const corps = enveloppe(`
<p><a href="/congres">Congrès et salons</a> &rsaquo; ${esc(c.nom)}</p>
<h1>${esc(c.nom)}</h1>
<p>${esc(plage(c.date_debut, c.date_fin))} · ${esc(lieu)}</p>
<p>${esc(c.description || '')}</p>
<ul>
<li>Organisateur : ${esc(c.organisateur)}</li>
${c.edition ? `<li>Édition : ${esc(c.edition)}</li>` : ''}
${c.url_officiel ? `<li>Site officiel : <a href="${attr(c.url_officiel)}" rel="noopener">${esc(c.url_officiel)}</a></li>` : ''}
</ul>
<p>Dates vérifiées le ${esc(dateFr(c.verifie_le))}.</p>`);
    ajouter(ch, coquille({ chemin: ch, titre: titreP(c.nom), description: desc, jsonld, corps }),
      { lastmod: c.verifie_le, freq: 'monthly', prio: '0.6' });
  }

  /* Annonces : sans employeur, sans coordonnée */
  for (const j of data.emploi) {
    if (j.expire_le && j.expire_le.slice(0, 10) < AUJOURDHUI) continue;
    const ch = `/emploi/${j.slug}`;
    const contrat = LIBELLE_CONTRAT[j.type_contrat] || 'Offre';
    const desc = court(`${j.titre}. ${contrat} en orthodontie à ${j.ville}${j.departement ? ` (${j.departement})` : ''}, publiée le ${dateFr(j.publie_le)}. Le nom du cabinet est réservé aux praticiens inscrits.`, 155);
    const corps = enveloppe(`
<p><a href="/emploi">Offres d'emploi</a> &rsaquo; ${esc(j.titre)}</p>
<h1>${esc(j.titre)}</h1>
<p>${esc(contrat)} · ${esc(j.ville)}${j.departement ? ` (${esc(j.departement)})` : ''} · publiée le ${esc(dateFr(j.publie_le))}</p>
<p>Le nom du cabinet et les coordonnées sont communiqués aux praticiens inscrits et validés.</p>`);
    ajouter(ch, coquille({ chemin: ch, titre: titreP(j.titre, ' | Emploi orthodontie'), description: desc, ogType: 'article',
      jsonld: [fil([['Accueil', '/'], ["Offres d'emploi", '/emploi'], [j.titre, ch]])], corps }),
      { lastmod: j.publie_le, freq: 'weekly', prio: '0.6' });
  }

  /* Pages d'index (même chemin que l'application) */
  const hub = (chemin, titre, description, corps, prio, freq = 'weekly') =>
    ajouter(chemin, coquille({ chemin, titre, description, jsonld: [fil([['Accueil', '/'], [titre.split(' | ')[0], chemin]])], corps: enveloppe(corps) }),
      { lastmod: AUJOURDHUI, freq, prio });

  hub('/formations', 'Formations en orthodontie et DPC | OrthoConnect',
    "Catalogue des formations en orthodontie : organismes vérifiés, éligibilité DPC, dates, tarifs et tarif préférentiel réservé aux praticiens inscrits.",
    `<h1>Catalogue des formations en orthodontie</h1><p>Formations vérifiées auprès des organismes, avec dates, tarifs et éligibilité DPC.</p>
<ul>${data.formations.map((f) => {
      const s = futures(f.id)[0];
      return `<li><a href="/formations/${f.slug}">${esc(f.titre)}</a> · ${esc(f.organisme_nom || '')}${s ? ` · ${esc(dateFr(s.date_debut))}, ${esc(s.ville)}` : ''}${f.prix ? ` · ${euros(f.prix)}` : ''}</li>`;
    }).join('')}</ul>
<p>Voir aussi le <a href="/guides/calendrier-congres-formations-orthodontie-2027">calendrier 2027 des congrès et formations</a>.</p>`, '0.9');

  hub('/produits', "Matériel et logiciels d'orthodontie, comparés | OrthoConnect",
    "Aligneurs, brackets, caméras intra-orales et logiciels d'orthodontie. Les caractéristiques techniques de chaque système, fiche par fiche.",
    `<h1>Comparatif du matériel d'orthodontie</h1><p>Chaque fiche reprend les caractéristiques publiées par le fabricant.</p>
${data.categories.map((c) => {
      const l = data.produits.filter((p) => p.categorie === c.code);
      return l.length ? `<h2>${esc(c.libelle_pluriel || c.libelle)}</h2><ul>${l.map((p) => `<li><a href="/produits/${p.slug}">${esc(p.nom)}</a> · ${esc(fourn(p.fournisseur_id)?.nom || '')} : ${esc(p.accroche || '')}</li>`).join('')}</ul>` : '';
    }).join('')}
<p>Articles : <a href="/guides/comparer-cameras-intra-orales">caméras intra-orales</a>, <a href="/guides/comparer-systemes-aligneurs">aligneurs</a>, <a href="/guides/brackets-autoligaturants-passifs-interactifs">brackets autoligaturants</a>.</p>`, '0.9');

  hub('/congres', "Congrès et salons d'orthodontie | OrthoConnect",
    "Les congrès et salons d'orthodontie à venir : dates, villes, lieux et liens vers les sites officiels.",
    `<h1>Congrès et salons d'orthodontie</h1>
<ul>${data.congres.map((c) => `<li><a href="/congres/${c.slug}">${esc(c.nom)}</a> · ${esc(plage(c.date_debut, c.date_fin))} · ${esc(c.ville)} (${esc(c.pays)})</li>`).join('')}</ul>
<p>Voir le <a href="/guides/calendrier-congres-formations-orthodontie-2027">calendrier 2027</a>.</p>`, '0.8');

  hub('/emploi', "Offres d'emploi en orthodontie | OrthoConnect",
    "Collaboration, remplacement, association et cession de cabinet en orthodontie. Annonces déposées par les praticiens, sans intermédiaire.",
    `<h1>Offres d'emploi en orthodontie</h1><p>Collaboration, remplacement, association, cession : annonces déposées par les praticiens, sans intermédiaire.</p>
<ul>${data.emploi.filter((j) => !j.expire_le || j.expire_le.slice(0, 10) >= AUJOURDHUI).map((j) => `<li><a href="/emploi/${j.slug}">${esc(j.titre)}</a> · ${esc(LIBELLE_CONTRAT[j.type_contrat] || '')} · ${esc(j.ville)}</li>`).join('')}</ul>`, '0.8', 'daily');

  hub('/carte', 'Carte des orthodontistes en France | OrthoConnect',
    "Les orthodontistes référencés par département, à partir de l'Annuaire Santé, et les postes à pourvoir en orthodontie sur la même carte.",
    `<h1>Carte des orthodontistes en France</h1><p>Les orthodontistes référencés par département et les postes à pourvoir, sur une seule carte. Voir aussi : <a href="/guides/combien-orthodontistes-france">combien y a-t-il d'orthodontistes en France ?</a></p>`, '0.7');

  /* Guides : pages autonomes */
  const ctx = { data, esc, prod, fourn };
  const cartes = guides.map((g) => ({ g, url: `/guides/${g.slug}` }));
  const carteHtml = (g, url) => `<a class="oc-carte" href="${url}"><span class="oc-etiquette">${esc(g.etiquette)}</span><h3>${esc(g.titre)}</h3><p>${esc(court(g.chapo, 150))}</p></a>`;

  for (const g of guides) {
    const url = `/guides/${g.slug}`;
    const suite = cartes.filter((c) => c.g.slug !== g.slug).slice(0, 3).map((c) => carteHtml(c.g, c.url)).join('');
    const ld = [
      {
        '@context': 'https://schema.org', '@type': 'Article',
        headline: g.titre, description: g.description, datePublished: g.publie, dateModified: g.maj,
        inLanguage: 'fr', mainEntityOfPage: ORIGINE + url, image: IMAGE_PARTAGE,
        author: { '@type': 'Organization', name: 'OrthoConnect', url: ORIGINE },
        publisher: { '@type': 'Organization', name: 'OrthoConnect', logo: { '@type': 'ImageObject', url: `${ORIGINE}/favicon-512.png` } },
      },
      fil([['Accueil', '/'], ['Articles', '/guides'], [g.titre, url]]),
    ];
    const html = pageGuide({
      chemin: url, titre: g.metaTitre || g.titre, description: g.description, ogType: 'article', jsonld: ld,
      main: `
<header class="oc-entete"><div class="oc-entete__in">
  <p class="oc-fil"><a href="/">Accueil</a> / <a href="/guides">Articles</a></p>
  <span class="oc-etiquette">${esc(g.etiquette)}</span>
  <h1>${esc(g.titre)}</h1>
  <p class="oc-chapo">${esc(g.chapo)}</p>
  <p class="oc-meta">Mis à jour le <time datetime="${g.maj}">${esc(dateFr(g.maj))}</time> · ${g.lecture} min de lecture</p>
</div></header>
<article class="oc-texte">${g.body(ctx)}</article>
<aside class="oc-bandeau"><div class="oc-bandeau__in">
  <div><h2>Rejoignez les praticiens inscrits</h2><p>Formations, matériel, congrès et offres d'emploi, vérifiés et réunis au même endroit.</p></div>
  <a class="oc-bouton" href="/mon-espace">Créer mon compte</a>
</div></aside>
<section class="oc-suite" aria-labelledby="suite"><h2 id="suite">À lire aussi</h2><div class="oc-cartes">${suite}</div></section>`,
    });
    ajouter(url, html, { lastmod: g.maj, freq: 'monthly', prio: '0.7', direct: true });
  }

  ajouter('/guides', pageGuide({
    chemin: '/guides', titre: "Articles et conseils pour orthodontistes | OrthoConnect",
    description: "Comparatifs de matériel, calendrier des congrès et chiffres de la profession : les guides d'OrthoConnect, sourcés et mis à jour.",
    jsonld: [fil([['Accueil', '/'], ['Articles', '/guides']])],
    main: `
<header class="oc-entete"><div class="oc-entete__in">
  <p class="oc-fil"><a href="/">Accueil</a> / Articles</p>
  <h1>Articles et conseils</h1>
  <p class="oc-chapo">Comparatifs de matériel, calendrier des congrès, chiffres de la profession. Chaque guide cite ses sources et indique sa date de mise à jour.</p>
</div></header>
<div class="oc-suite" style="padding-top:36px"><div class="oc-cartes">${cartes.map((c) => carteHtml(c.g, c.url)).join('')}</div></div>`,
  }), { lastmod: AUJOURDHUI, freq: 'weekly', prio: '0.8', direct: true });
}

/* ── Pages de guide autonomes ────────────────────────────────────── */
function pageGuide({ chemin, titre, description, ogType = 'website', jsonld = [], main }) {
  const url = ORIGINE + chemin;
  return `<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${esc(titre)}</title>
<meta name="description" content="${attr(description)}">
<link rel="canonical" href="${attr(url)}">
<meta name="theme-color" content="#0F2B4D">
<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32.png">
<link rel="apple-touch-icon" sizes="180x180" href="/favicon-180.png">
<meta property="og:site_name" content="OrthoConnect">
<meta property="og:type" content="${attr(ogType)}">
<meta property="og:url" content="${attr(url)}">
<meta property="og:title" content="${attr(titre)}">
<meta property="og:description" content="${attr(description)}">
<meta property="og:image" content="${IMAGE_PARTAGE}">
<meta name="twitter:card" content="summary_large_image">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=Raleway:wght@700;800&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/assets/oc-pages.css">
${jsonld.map((o) => `<script type="application/ld+json">${json(o)}</script>`).join('\n')}
</head>
<body>
<div class="oc-haut"><div class="oc-haut__in">
  <a class="oc-marque" href="/"><img src="/favicon-180.png" alt="" width="32" height="32"><span>Ortho<b>Connect</b></span></a>
  <nav class="oc-nav" aria-label="Navigation principale">
    <a href="/formations">Formations</a><a href="/produits">Matériel</a><a href="/congres">Congrès</a><a href="/emploi">Emploi</a><a href="/carte">Carte</a><a href="/guides"${chemin.startsWith('/guides') ? ' aria-current="page"' : ''}>Articles</a>
    <a class="oc-nav__cta" href="/mon-espace">Connexion</a>
  </nav>
</div></div>
${main}
<footer class="oc-pied"><div class="oc-pied__in">
  <div><p><strong style="color:#fff">OrthoConnect</strong><br>La plateforme des orthodontistes : se former, s'équiper, recruter.</p></div>
  <div><h2>Le site</h2><ul><li><a href="/formations">Formations</a></li><li><a href="/produits">Matériel</a></li><li><a href="/congres">Congrès</a></li><li><a href="/emploi">Emploi</a></li></ul></div>
  <div><h2>Informations</h2><ul><li><a href="/mentions-legales">Mentions légales</a></li><li><a href="/cgu">Conditions d'utilisation</a></li><li><a href="/confidentialite">Confidentialité</a></li><li><a href="mailto:contact@orthoconnect.fr">contact@orthoconnect.fr</a></li></ul></div>
</div></footer>
</body>
</html>
`;
}

/* ── Sitemap ─────────────────────────────────────────────────────── */
function sitemap() {
  const fixes = [
    { chemin: '/', lastmod: AUJOURDHUI, freq: 'weekly', prio: '1.0' },
    { chemin: '/mentions-legales', lastmod: '2026-09-11', freq: 'yearly', prio: '0.3' },
    { chemin: '/cgu', lastmod: '2026-09-11', freq: 'yearly', prio: '0.3' },
    { chemin: '/confidentialite', lastmod: '2026-09-12', freq: 'yearly', prio: '0.3' },
  ];
  const tout = [...fixes, ...entreesSitemap].sort((a, b) => Number(b.prio) - Number(a.prio) || a.chemin.localeCompare(b.chemin));
  const lignes = tout.map((e) => `  <url>
    <loc>${ORIGINE}${e.chemin}</loc>
    <lastmod>${String(e.lastmod || AUJOURDHUI).slice(0, 10)}</lastmod>
    <changefreq>${e.freq}</changefreq>
    <priority>${e.prio}</priority>
  </url>`).join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${lignes}\n</urlset>\n`;
}

/* ── Écriture ────────────────────────────────────────────────────── */
function ecrire() {
  const registre = path.join(RACINE, 'data', '.pages-generees');
  if (fs.existsSync(registre)) {
    for (const rel of fs.readFileSync(registre, 'utf8').split('\n').filter(Boolean)) {
      const f = path.join(PUBLIC, rel);
      if (f.startsWith(PUBLIC + path.sep) && fs.existsSync(f)) fs.rmSync(f);
    }
  }
  const ecrits = [];
  for (const [chemin, html] of sorties) {
    const rel = path.join(chemin.replace(/^\//, ''), 'index.html');
    const f = path.join(PUBLIC, rel);
    fs.mkdirSync(path.dirname(f), { recursive: true });
    fs.writeFileSync(f, html);
    ecrits.push(rel);
  }
  fs.writeFileSync(path.join(PUBLIC, 'sitemap.xml'), sitemap());
  fs.writeFileSync(registre, ecrits.join('\n') + '\n');
  return ecrits.length;
}

const data = await charger();
construire(data);
const n = ecrire();
console.log(`${n} pages générées, ${entreesSitemap.length + 4} URL dans le sitemap.`);
