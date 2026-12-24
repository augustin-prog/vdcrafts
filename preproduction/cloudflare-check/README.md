# Vérification Cloudflare + Supabase (préproduction uniquement)

Ce Worker autonome ne déploie pas l'application VDCrafts, ne modifie aucun fichier Base44 et ne nécessite aucune clé serveur. Il sert à vérifier les connexions réelles des deux comptes fictifs et le refus de lecture directe par les clients. Ne jamais le relier au domaine public.

## Cloudflare Workers & Pages

- Créer un nouveau Worker GitHub nommé `vdcrafts-preproduction-check`.
- Accorder l'accès uniquement au dépôt VDCrafts.
- Branche de déploiement de ce Worker isolé : `migration/supabase-auth-storage` tant que la PR est en brouillon.
- Root directory : `preproduction/cloudflare-check`.
- Build command : vide. Deploy command : `npx --yes wrangler@4.171.0 deploy`.
- Conserver uniquement l'adresse `workers.dev`, sans route ni domaine personnalisé.
- Régler les variables **runtime** après création : `SUPABASE_URL` (URL HTTPS du projet de préproduction, sans slash final), puis `SUPABASE_PUBLISHABLE_KEY` (commence par `sb_publishable_`). Ne pas utiliser `service_role`, `sb_secret_`, ni une clé Stripe. Ne rien inscrire dans le dépôt.
- `/health` doit répondre avec `ok: true` et `supabaseConfigured: true`. La page racine propose les deux comptes fictifs; leurs mots de passe vont directement du navigateur à Supabase. Ils ne sont jamais requis pour configurer le Worker.

## Tests

`node --test tests/cloudflare-preproduction-check.test.mjs`

Les tests locaux utilisent exclusivement un environnement synthétique et des réponses HTTP simulées. Exécuter ensuite la page sur workers.dev avec chaque compte fictif. Vérifier la connexion, la confirmation d'identité, les trois refus d'accès direct en tant que visiteur et connecté, et la fin de session. Un résultat HTTP autre que 401/403 n'est pas automatiquement déclaré réussi. Les jetons restent en mémoire, et la session locale est révoquée à la fin si la requête réussit.

Ce test n'est pas un backend de production : aucune autorisation serveur métier, aucun accès fichier, aucune récupération de mot de passe, aucune gestion de rôle réel, aucun paiement. Il ne faut pas y saisir des identifiants réels. Après validation, retirer le Worker de diagnostic et les comptes de test de façon contrôlée. Pas de changement DNS ni de suppression Base44 avant les vérifications complètes.

Documentation : [Workers Builds](https://developers.cloudflare.com/workers/ci-cd/builds/configuration/), [Supabase API keys](https://supabase.com/docs/guides/getting-started/api-keys).

## Résultat de la vérification du 19 décembre 2026

Le Worker a répondu sur `/health` avec la configuration Supabase reconnue. Les deux comptes fictifs ont réussi les 18 contrôles observés dans les captures de l'opérateur. Ce résultat valide les connexions HTTP, les refus d'accès direct aux trois tables testées et la déconnexion, pas les fonctionnalités métier ni les accès fichiers. Conserver le Worker et les comptes jusqu'à la fin des tests de migration. La configuration Wrangler préserve les variables de tableau de bord avec `keep_vars: true`.
