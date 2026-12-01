# Données du pré-rendu

- catalogue.json : produits, fournisseurs, catégories (table produits et liées, lignes visibles).
- public.json : formations_publiques, sessions actives, organismes, congrès publiés, offres_emploi_publiques.
  Jamais de tarif_prefere, de nom de cabinet ni de coordonnée.
- Régénérer : `node scripts/build-seo.mjs` (ou `--live` pour relire Supabase avec la clé publique).
- Après chaque mise à jour du contenu : relancer le script, puis déposer public/ sur Netlify.
