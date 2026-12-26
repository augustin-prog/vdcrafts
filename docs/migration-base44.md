# Sortie de Base44 — inventaire et procédure de migration VDCrafts

> Inventaire historique du 18 décembre, conservé pour la traçabilité. Mise à jour du 24 décembre : la sauvegarde privée a été réalisée (50 projets, 8 comptes, 101 lignes métier), la préproduction Supabase et le Worker Cloudflare isolé existent, et la PR #83 a été fusionnée avec les contrôles GitHub réussis. Aucun transfert des données réelles ni bascule de production n'a eu lieu. Pour l'état actuel et les étapes restantes, consulter `docs/migration-cutover-gates.md` et `docs/supabase-preproduction.md`. Les cases et recommandations ci-dessous décrivent le plan initial ; elles ne sont pas un statut actualisé.

État au 18 décembre 2026. Inventaire de code au commit `1e676e31eabd777530729b1797ef28eba7463e25`. Ce document est une préparation, pas un constat de migration réalisée. Aucune donnée réelle, configuration de production ni clé n'a été lue ou déplacée.

## Décision de travail
Conserver React 19, TanStack Start, les routes, les composants et la logique de l'éditeur existants. Préparer Supabase (Postgres, Auth, Storage) et un environnement de préproduction distinct. Cloudflare Workers est un candidat d'hébergement SSR cohérent avec le build actuel; OVH reste une alternative à vérifier. Ne modifier aucun domaine ni abonnement pour l'instant.

## Inventaire des données
Les 13 schémas présents dans `base44/entities/` ne prouvent pas que les tables contiennent des enregistrements.

| Entité | Destination proposée | Contrôle d'import |
|---|---|---|
| User | Supabase Auth + profil applicatif + table privée de correspondance d'identités | Identité vérifiée, ID historique, rôle administrateur explicitement validé |
| Project | projects | Propriétaire (owner_id sinon created_by_id historique), contenu JSON, métadonnées, octets, corbeille, partages |
| PersonalComponent | personal_components | owner_id, contenu, nombre d'objets |
| LearningProgress | learning_progress | user_id, slug, favoris, visites |
| CommunityProfile | community_profiles | user_id, alias, activation |
| CommunityTemplate | community_templates | author_id, source_project_id, contenu, publication |
| CommunityReaction | community_reactions | user_id, template_id, type et unicité |
| Ressource | resources | URLs, niveaux, matières, ordre |
| ContactMessage | contact_messages | Périmètre administratif, état et historique de traitement |
| PlatformConfig | platform_config | Paramètres et quotas, aucune écriture publique |
| Subscription | subscriptions | user_id, état, dates, plan, sandbox; ne pas transformer un test en réel |
| Invoice | invoices | user_id, montants en centimes, devises, sandbox |
| UsageCounter | usage_counters | user_id, périodes, compteurs et garde-fous |
| BillingEvent | billing_events | événement, idempotence, statut; aucun événement rejoué sans contrôle |

Conserver les identifiants historiques des objets, par exemple dans une colonne legacy_id unique. Les utilisateurs Supabase ayant un identifiant UUID, établir une correspondance univoque et remapper toutes les références utilisateur (dont les administrateurs, les destinataires de partage et l'ancienne propriété des projets). Ne jamais fusionner automatiquement deux comptes sur une simple ressemblance d'adresse. Les références non résolues doivent provoquer un arrêt et un rapport sans contenu personnel.

Importer les objets et tableaux en JSONB lorsque pertinent, les dates validées en timestamptz, les montants en centimes entiers, les compteurs entiers. Conserver les champs historiques facultatifs, les dates de création/modification, les valeurs nulles et les différences entre chaîne vide et valeur absente lorsque le format le permet. Valider chaque champ selon son schéma source, les références et les contraintes avant de promouvoir la copie.

## Dépendances à remplacer
| Couche | Fichiers de référence | Travail |
|---|---|---|
| Runtime et build | package.json, vite.config.js, wrangler.jsonc, src/start.js, src/server.js, src/routes/__root.jsx | Créer une configuration hors Base44 isolée; remplacer le plugin, les modules virtuels et l'observabilité spécifique dans la branche de migration seulement |
| Auth | src/api/base44Client.js, src/lib/AuthContext.jsx, src/lib/auth-middleware.js, src/lib/authMfa.js, src/lib/authMfaFlow.js, src/components/auth/ | Sessions et vérification serveur, inscription, confirmation, récupération, Google/OAuth et MFA; adapter et tester, pas de simple substitution de SDK |
| Projets | src/lib/project-fns.js, src/lib/project-access.server.js, src/lib/server-fns.js, src/lib/editor/save-coordinator.js | Reproduire autorisations, quotas, sauvegarde concurrente, corbeille, accès par partage et expiration |
| Données | src/lib/community-fns.js, src/lib/learning-fns.js, src/lib/personal-component-fns.js, src/lib/admin-messages-fns.js, src/lib/billing-fns.js, src/lib/billing/entitlements.server.js | Adaptateur de persistance et requêtes; conserver contrats existants et opérations multi-étapes atomiques si nécessaire |
| Fichiers | src/lib/editor/image-import.js, src/lib/editor/useFileUrl.js | Recenser les références stockées dans le contenu; copier les octets, vérifier taille et somme de contrôle; réécrire les références avec URLs signées adaptées |
| IA | src/lib/ai.server.js, src/lib/assistant-fns.js, src/lib/ai-presentation-fns.js | Remplacer le gateway Base44 par un fournisseur serveur avec budget, limites, suivi des coûts avant de rouvrir l'IA |
| Email / anti-spam | src/lib/server-fns.js, src/lib/contact-guard.server.js | Remplacer l'envoi Base44, configurer les secrets Turnstile dans le nouvel environnement; vérifier délivrabilité et anti-spam |
| Commercial | src/lib/billing/plans.js, src/lib/billing-fns.js, src/routes/tarifs.jsx, base44/entities/Subscription.jsonc | Conserver tarifs validés, tester les droits d'accès; traiter les paiements sandbox comme sandbox; déploiement commercial séparé |

Les tarifs affichés sont Free gratuit; Pro 2,99 €/mois, 16 € / 6 mois, 29,88 € / an; Premium en préparation 6,99 €/mois, 39 € / 6 mois, 71,88 € / an. Le schéma Subscription actuel utilise historiquement `free` et `plus`; ne pas remplacer les valeurs en masse sans migration explicite des droits ni prétendre que Premium est déjà commercialisé.

## Procédure de sauvegarde (à exécuter avant résiliation)
1. Dans Base44 > Dashboard > Data, sélectionner la base de production, retirer tout filtre ou recherche et exporter en CSV chaque table, y compris les tables vides. Dans App Users, exporter aussi la liste des utilisateurs séparément. Conserver les fichiers dans un emplacement privé et chiffré, hors GitHub (le dépôt de code est public).
2. Consigner, sans données personnelles, les noms de tables, le nombre de lignes, la date d'export et les champs d'identifiants disponibles. Comparer à l'état de production. Inventorier les fichiers téléchargés et leurs références; vérifier qu'ils sont accessibles. Les fichiers ne sont pas inclus dans le CSV.
3. Vérifier avec Base44 s'il existe une exportation compatible des identités de connexion (pas seulement des profils). Ne pas supposer que les mots de passe, les sessions ou les facteurs MFA sont transférables. Si les mécanismes ne sont pas disponibles, prévoir réactivation par e-mail vérifié, nouvelle session et réinscription MFA, en gardant les projets rattachés au bon compte. Ne jamais collecter de mots de passe.
4. Sauvegarder la configuration (noms des secrets, intégrations, redirections OAuth, domaine, règles de sécurité, quotas). Réinstaller/renouveler les secrets par une voie sécurisée; ne pas les exporter en clair dans ce dépôt.
5. Conserver un instantané du code et les exports jusqu'à réussite de l'exercice de restauration.

## Migration et validation
- Préproduction isolée, pas de DNS public principal, aucun paiement réel, données fictives au début. Conserver le code Base44 actuel sur main pendant le chantier.
- Recréer les tables et contraintes; refuser l'accès par défaut, valider les politiques RLS et les privilèges SQL, garder les secrets de service côté serveur. Les opérations sensibles (rôles, quotas, factures) restent contrôlées côté serveur. Stockage privé par défaut; politiques distinctes sur les objets; partage via vérification d'autorisation et URL temporaire plutôt qu'accès anonyme large.
- Tester l'identité, puis importer les données en copie. Vérifier compteurs, références, identifiants et contenus JSON, ouvrir une sélection de projets réels uniquement dans un environnement privé autorisé, et vérifier les fichiers.
- Passer les tests existants et nouveaux tests à deux comptes plus un visiteur anonyme: lecture/écriture d'un projet d'autrui interdites, édition et partage selon droits, favoris, bibliothèque personnelle, progression Learn, suppression/restauration, import/export d'images, sauvegarde après reconnexion, quotas sans contournement, contact/anti-spam, admin, IA avec budget, facturation test, FR/EN et mobile. Vérifier aussi 404, sitemap, robots, redirections et liens publics.
- Avant bascule, effectuer un export de référence et une synchronisation finale contrôlée (pause d'écriture annoncée si nécessaire), vérifier l'absence de nouvelles divergences, puis seulement basculer le trafic après validation explicite. Garder l'ancien backend disponible tant que le rollback est requis. Établir la procédure de récupération des nouvelles écritures avant d'autoriser celles-ci sur la nouvelle plateforme.

### Feux de décision
- [x] Code identifié, inventaire des 13 schémas, dépendances principales et procédure.
- [ ] Export complet des données et fichier/identités, vérification des volumes réels.
- [ ] Base Supabase de préproduction + sécurité + tests fictifs.
- [ ] Portage des services avec tests.
- [ ] Import d'essai et vérification chiffrée.
- [ ] Comparaison fonctionnelle et sécurité, décision de bascule.
- [ ] Bascule puis observation et validation de retour arrière.
- [ ] Décision de résiliation Base44, uniquement après validation.

## Sources officielles consultées
- Base44 : [export des données](https://docs.base44.com/Building-your-app/Managing-your-app-data) et [export App Users](https://docs.base44.com/Community-and-support/Deleting-user-data)
- Supabase : [migration des utilisateurs et contraintes d'identité](https://supabase.com/kb/guides/migrate-from-auth0), [RLS](https://supabase.com/docs/guides/database/postgres/row-level-security), [contrôle d'accès aux fichiers](https://supabase.com/docs/guides/storage/security/access-control)
- Cloudflare : [hébergement TanStack Start](https://developers.cloudflare.com/workers/framework-guides/web-apps/tanstack-start/)

Le volume réel, la configuration des comptes, la compatibilité des exports, le fournisseur IA/email et la capacité effective du nouvel hébergement restent à confirmer. Ce document n'autorise ni transfert de données personnelles ni bascule de production.
