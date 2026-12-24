# Supabase : préparation de la préproduction

Proposition issue des schémas `base44/entities`. Aucun transfert de données ni changement d'hébergement n'est inclus.

## Préparer le projet
1. Créer un projet Supabase de préproduction vide au nom de VDCrafts, avec une région précise dans l'UE (Paris si proposée, sinon Francfort). Conserver le mot de passe de base de données dans un gestionnaire de mots de passe; ne partager aucune clé secrète.
2. Appliquer `supabase/migrations/20261218000100_initial_schema.sql` seulement dans ce projet isolé. Le script crée les 13 tables métier et le profil applicatif lié à Supabase Auth. Il ne contient pas de données réelles.
3. Exécuter `supabase/tests/initial_schema_access.sql` dans le même projet (SQL Editor). Il doit réussir sans exception. Tester séparément la connexion avec les deux rôles côté API avant le portage.
4. Utiliser uniquement des comptes fictifs pour les premiers tests. Ne pas importer les vraies données à cette étape.

## Validation de la structure
Le 19 décembre 2026, l'opérateur a exécuté le script de création dans la préproduction Supabase et vérifié la présence des 14 tables. Le script SQL de contrôle des privilèges et de RLS a terminé sans exception (« Success. No rows returned »). L'authentification par API, les opérations sur les fichiers et les vérifications fonctionnelles restent à faire. Le schéma initial a été appliqué manuellement : ne pas le rejouer sur ce projet, ni lancer un reset. Les migrations Auth et privilèges ont ensuite été enregistrées par Supabase.

## Authentification et stockage (préproduction)
- Vérifier dans Authentication > Sign In / Providers que le fournisseur e-mail et la confirmation d'e-mail sont activés. Désactiver temporairement l'inscription publique, la connexion anonyme et la liaison manuelle de comptes. L'opérateur a confirmé avoir désactivé l'inscription publique. L'état final du tableau Auth n'a pas été vérifié indépendamment via le connecteur. Aucun compte réel importé avant validation des parcours sur des identités de test.
- Renseigner les URLs de redirection exactes une fois le domaine de test Cloudflare disponible; ne pas autoriser de redirections ouvertes. Google OAuth et MFA feront l'objet d'un portage et de tests spécifiques.
- Créer un bucket privé `project-files` dans Storage. Limite d'image : 10 Mo; types PNG, JPEG, WebP, conformément à l'éditeur existant. Les SVG statiques restent traités par le code de validation, pas par ce bucket.
- Ne pas créer de politique publique sur les objets; le futur backend devra vérifier la propriété et les droits de partage avant chaque accès ou URL signée. Tester l'accès de deux comptes distincts et d'un visiteur anonyme.
- Les nouveaux utilisateurs doivent recevoir des profils avec le rôle user par défaut; la promotion d'un rôle est une action administrative explicite. Aucun secret serveur ni mot de passe dans le dépôt ou le navigateur.

### État vérifié le 19 décembre 2026
- Bucket privé créé via SQL, configuration relue et conforme; aucune politique sur storage.objects. Le script reproductible est `supabase/setup/private-project-files.sql`.
- Les deux migrations Auth/privilèges ont été appliquées dans Supabase (versions 20261219010350 et 20261219010602). Le trigger Auth crée uniquement un profil user, sans lire les métadonnées fournies par le client. Le trigger automatique RLS est conservé, son exécution directe par les clients est révoquée.
- `supabase/tests/auth-storage-access.sql` a réussi sur la base de préproduction. L'analyse Supabase (seuil warning) a terminé ses trois vérifications sans remontée.
- Les deux comptes Auth fictifs ont été créés et confirmés dans le tableau de bord. Le trigger a produit deux profils user sans privilèges administratifs. Aucun compte réel, projet ou fichier importé. Les tests de véritable connexion HTTP, d'isolation via le backend et de fichiers restent à faire. Vérifier également l'activation automatique de RLS lors d'une nouvelle migration.
- Avant la migration finale, récupérer et vérifier les octets de chaque fichier référencé, puis réconcilier le journal de migrations avec le schéma effectivement présent. Ne jamais copier d'informations privées ou de secrets dans ce dépôt public.

Le test SQL supplémentaire `supabase/tests/client-role-read-denial.sql` a été exécuté avec succès : les deux rôles de base de données anon/authenticated ne peuvent lire aucune des 14 tables. Ce contrôle utilise SET LOCAL ROLE sans simuler une connexion HTTP ni créer un compte.

Après la création des comptes fictifs, `supabase/tests/fictitious-auth-account-access.sql` a également réussi : insertion temporaire de deux projets, lecture par le service côté serveur, refus de lecture et de modification directe par les clients, et refus d'auto-promotion. La transaction a été annulée; aucun projet de test persistant. Les claims JWT sont simulés par SQL, pas reçus d'une connexion Auth réelle.

Le nouvel audit après création des comptes signale uniquement la protection contre les mots de passe compromis désactivée. Cette fonctionnalité nécessite le plan Supabase Pro : conserver Free pour le test, exiger des mots de passe forts et uniques, puis réévaluer la protection avant ouverture publique. [Documentation](https://supabase.com/docs/guides/auth/password-security#password-strength-and-leaked-password-protection).

## Répétition de conversion hors ligne

`scripts/rehearse-base44-conversion.py` convertit les champs des exports selon les types du schéma initial, vérifie les clés uniques et les références, et utilise uniquement des UUID fictifs en mémoire. Aucun import, aucun fichier de données généré, aucune connexion réseau. Les tests synthétiques s'exécutent avec :

```bash
python3 -m unittest discover -s tests -p test_rehearse_base44_conversion.py
```

La répétition stricte doit échouer en présence de dates sans fuseau ou de clés uniques dupliquées. En préproduction seulement, on peut explorer les hypothèses suivantes :

```bash
python3 scripts/rehearse-base44-conversion.py /chemin/prive/backup \
  --confirmed-empty CommunityProfile --confirmed-empty CommunityReaction \
  --confirmed-empty CommunityTemplate --assume-naive-utc \
  --coalesce-identical-learning-progress
```

- Les dates sans fuseau sont testées sous hypothèse UTC, jamais corrigées silencieusement. La concordance avec les dates encodées dans les anciens identifiants est un indice, pas une preuve : confirmer le fuseau de l'export source avant l'import réel.
- Le regroupement de LearningProgress ne concerne que des doublons de contenu strictement identique; conserve l'identifiant et la création les plus anciens, ainsi que la dernière date de mise à jour. Tout conflit métier est bloquant. La sauvegarde brute et la traçabilité des doublons doivent rester privées et conservées.
- Les relevés sandbox sont préservés pour l'audit et la validation; ils ne doivent jamais attribuer un abonnement payant en production.
- Ce script ne valide pas les contraintes PostgreSQL par insertion réelle, l'authentification, les fichiers binaires, les droits de partage ni les paiements. Il ne modifie pas les données sources.

## Choix de modèle
- Identifiants de projets et autres objets = anciens IDs texte, pour préserver les références. Les nouveaux objets reçoivent un UUID stocké comme texte.
- Comptes = UUID Supabase Auth et table profiles. La colonne legacy_id, unique, relie chaque compte à son ID Base44 vérifié. Le rôle admin n'est pas déduit de métadonnées modifiables par l'utilisateur; il est confirmé par l'administrateur.
- Propriétaire explicite requis pour les projets; lors de l'import, utiliser owner_id ou, pour les anciens projets, created_by_id, puis convertir via la correspondance d'identité. Le created_by_id historique reste une métadonnée d'audit, jamais un droit d'accès. Les autres user_id/owner_id/author_id sont convertis vers les UUID.
- Les compteurs globaux ont user_id NULL (le code actuel utilise une valeur spéciale, à adapter dans le nouveau backend).
- Le JSON métier reste JSONB, les dates deviennent timestamptz, les montants restent des entiers en centimes; les crédits IA peuvent être numériques. Les champs non remplis ne doivent pas être inventés. Le plan interne plus est conservé; les paiements sandbox ne deviennent pas des abonnements réels.
- Tout accès direct par les rôles anon/authenticated est désactivé (RLS activé et privilèges retirés). Les contrôles serveur et politiques adaptées devront être testés avant d'ouvrir un accès client; service_role ne doit jamais être exposée au navigateur.
- La suppression de données liées et les partages doivent être portés et testés explicitement; les liens de partage existants ne sont pas validés par ce seul schéma.

## Vérification des exports
Le script `scripts/verify-base44-backups.py` est à exécuter localement sur la sauvegarde privée. Il ne transmet pas les fichiers, n'imprime pas les identifiants, les e-mails ni le contenu des projets et ne modifie rien.

Exemple pour trois tables explicitement confirmées vides :
```bash
python3 scripts/verify-base44-backups.py /chemin/prive/backup \
  --confirmed-empty CommunityProfile --confirmed-empty CommunityReaction \
  --confirmed-empty CommunityTemplate
```

Le contrôle des fichiers référencés ne suffit pas à en garantir la sauvegarde : télécharger et vérifier leurs octets séparément avant la bascule. Les données principales, les comptes et les sauvegardes de fichiers doivent être revérifiés immédiatement avant la migration finale. Le script n'est pas un importeur et ne prouve pas la compatibilité des mots de passe/MFA.

## Documentation de référence
- [Supabase — User Management](https://supabase.com/docs/guides/auth/managing-user-data)
- [Supabase — RLS](https://supabase.com/docs/guides/database/postgres/row-level-security)
- [Supabase — API grants et RLS](https://supabase.com/docs/guides/api/securing-your-api)
- [Supabase — régions](https://supabase.com/docs/guides/platform/regions)

- [Supabase — réglages Auth](https://supabase.com/docs/guides/auth/general-configuration)
- [Supabase — redirections Auth](https://supabase.com/docs/guides/auth/redirect-urls)
- [Supabase — création de buckets](https://supabase.com/docs/guides/storage/buckets/creating-buckets)
- [Supabase — sécurité des fichiers](https://supabase.com/docs/guides/storage/security/access-control)

## Validation HTTP Cloudflare (19 décembre 2026)

- Le Worker isolé est déployé via GitHub sur la branche de préproduction; `/health` a répondu `{"ok":true,"supabaseConfigured":true}`. Les deux variables publiques sont gérées dans Cloudflare; le fichier Wrangler conserve les variables de tableau de bord (`keep_vars`).
- L'opérateur a testé les comptes fictifs A et B depuis la page de diagnostic. Les deux connexions et identités, les six refus d'accès direct aux trois tables testées pour chaque compte, puis les deux déconnexions ont tous réussi (18 contrôles sur 18). Les deux captures reçues ne contenaient pas de mot de passe.
- Contrôle SQL après les tests : 2 utilisateurs Auth, 2 profils, 0 projet, 0 fichier dans le bucket privé, 14 tables publiques avec RLS active, aucune politique sur storage.objects. Aucun compte réel importé.
- Les tests HTTP des fichiers (lecture, écriture, accès signé et séparation des utilisateurs) et les parcours métier restent à réaliser. Conserver Base44, le DNS actuel et les deux comptes fictifs jusqu'à leur validation.

## Portage serveur : première brique d'identité

`src/lib/supabase-auth.server.js` vérifie un bearer auprès de Supabase Auth avec la clé publiable; il ne décode pas les claims non vérifiés, ne fait pas confiance aux métadonnées pour les rôles, et distingue les refus d'authentification des pannes. Aucun secret serveur n'est ajouté. Huit tests synthétiques dédiés couvrent les identités valides, invalides, anonymes, les configurations incorrectes et les erreurs réseau. Le module n'est pas encore raccordé à l'application : l'autorisation via profiles, le middleware, l'adaptateur de données, les quotas, le stockage et tous les parcours réels restent à porter et valider.

## Vérification du fuseau horaire des exports (20 décembre 2026)

Le support Base44 n'a pas confirmé le fuseau dans sa documentation. Un support de test a été créé le 20 décembre vers 00 h 22–00 h 23, heure de Paris (UTC+1). Dans le CSV Project exporté après création, les deux dates `created_date` et `updated_date` valent `2026-12-19T23:23:19.623000`, cohérentes avec UTC. Cette vérification empirique confirme le comportement de l'export Project actuel ; elle ne constitue pas un engagement du fournisseur pour tous les champs et toutes les versions. Utiliser l'option explicite `--assume-naive-utc` pour la répétition de conversion, en conservant les valeurs sources, et revérifier les autres entités avant import définitif. Exclure le document de test du périmètre de migration, même s'il est mis en corbeille. L'image privée manquante reste à récupérer.


## Portage serveur : lecture des supports du propriétaire (20 décembre 2026)

`src/lib/supabase-project-read.server.js` vérifie l'identité Supabase, lit le rôle depuis `profiles`, puis permet uniquement la lecture du détail et la liste paginée des supports dont `owner_id` correspond à l'identité vérifiée. Le rôle admin ne contourne pas cette restriction. Les refus et les pannes restent distincts, les requêtes ne sont pas génériques, une clé secrète moderne est réservée à l'en-tête `apikey` côté serveur et n'est jamais transmise au navigateur. La liste ne retourne ni contenu intégral ni jetons de partage; son contrat devra être raccordé aux besoins réels de l'éditeur. Les comptes sans profil ou les données incohérentes sont refusés. Onze tests synthétiques nouveaux (24 tests JavaScript de préproduction au total) et six tests Python de conversion passent localement. Les requêtes réelles avec une clé serveur et le raccordement au middleware restent à tester; aucune modification de schéma, aucun endpoint ouvert, aucune clé ajoutée et aucun import réel.

La récupération CLI de l'image privée est bloquée : ChromeOS indique que Linux n'est pas compatible avec le Chromebook. Demander au support une méthode sûre depuis le navigateur (sans rendre le fichier public ni modifier l'application). Ce fichier doit être conservé dans la sauvegarde et vérifié avant le basculement; poursuivre les étapes indépendantes en attendant.


## Préparation du diagnostic HTTP des supports (20 décembre 2026)

L'archive privée du fichier manquant a été reçue et décodée, le code temporaire Base44 a été retiré et le Preview ne présente plus le bloc d'export. Conserver les sauvegardes hors dépôt. La répétition hors ligne des exports a réussi (99 lignes sources, 97 cibles après regroupement de deux doublons de progression strictement identiques). Les 99 dates de création correspondent aux horodatages contenus dans les identifiants historiques; l'hypothèse UTC reste explicite. Aucun enregistrement réel importé.

Deux supports fictifs persistants ont été insérés dans la préproduction, un par compte de test, marqués is_sample et non partagés. Le Worker isolé dispose d'un diagnostic GET /owner-check qui n'accepte aucun paramètre, exige un bearer vérifié et un compte fictif, vérifie la propriété via le module serveur, puis retourne des booléens uniquement. 27 tests JavaScript synthétiques passent localement. La clé secrète Supabase de préproduction devra être configurée uniquement en tant que secret runtime `SUPABASE_SECRET_KEY` du Worker de test, jamais dans le navigateur, les logs ou GitHub. Les essais HTTP avec cette clé, le stockage et le nettoyage des fixtures restent à valider. Ne pas rattacher ce Worker au domaine public.


### Compatibilité HTTP Cloudflare (20 décembre 2026)

Les essais réels A/B ont confirmé l'authentification, les refus d'accès direct et le refus backend sans session, mais le diagnostic connecté a retourné 503. Le journal agrégé Supabase montre seulement les appels directs du navigateur (aucune requête d'identité supplémentaire du Worker). D'après la documentation Cloudflare, `redirect: 'error'` échoue avant l'envoi sans le flag `fetch_redirect_error` avec une date de compatibilité antérieure au 22 décembre 2026. Activer explicitement ce flag dans Wrangler, conserver `keep_vars` et la date existante; aucun affaiblissement des protections ni modification des clés ou des droits SQL. 28 tests locaux passent, dont un contrôle de configuration. Le déploiement et les essais réels suivants restent à confirmer.


### Résultat réel HTTP et préparation Storage (20 décembre 2026)

Les captures des deux comptes fictifs fournies après le déploiement du flag Cloudflare confirment 14 contrôles réussis chacun (28/28) : connexion, identité, refus directs des trois tables pour visiteur et utilisateur, refus backend visiteur, détail et liste propriétaire, refus du support d'autrui et inexistant, fin de session. Cela ne valide pas les écritures, l'ensemble des routes ni les données réelles.

Le bucket `project-files` est privé, vide au moment du contrôle SQL, limité à 10 Mo et aux types PNG/JPEG/WebP; aucune policy de stockage ouverte. Le diagnostic POST `/storage-check` est limité à la préproduction, aux deux identités fictives vérifiées, à leur profil user et aux fixtures existantes. Il ne reçoit aucune donnée, aucun chemin et aucun identifiant de l'appelant. Il crée deux PNG synthétiques distincts de 69 octets sous un préfixe dédié et un UUID aléatoire, contrôle leurs octets par accès serveur, teste les refus public, visiteur, connecté et autre compte, autorise la signature de 60 secondes seulement après contrôle de propriété, télécharge ce lien côté serveur sans clé puis vérifie la suppression des deux objets par l'API Storage. Les réponses ne contiennent que des statuts et booléens; aucun lien signé ni clé n'est renvoyé. Le nettoyage est tenté même en cas d'échec; un arrêt imprévu peut laisser un objet résiduel, d'où le contrôle SQL après les essais. Aucun projet ni donnée réelle n'est modifié. Aucun endpoint d'upload de fichier arbitraire ou de signature générique n'est créé. 33 tests JavaScript synthétiques passent localement. Les essais HTTP réels A/B, la vérification d'expiration effective, le nettoyage final et l'intégration de stockage dans l'application restent à valider. Ne pas utiliser ce diagnostic comme API de production.


### Correction des POST vides (20 décembre 2026)

Les nouvelles captures A/B confirment les 28 contrôles précédents; les appels POST de stockage renvoient tous 400, même sans authentification. Ce statut est émis par la validation d'entrée avant l'accès Supabase (la présence d'un ReadableStream ne prouve pas l'existence d'octets). La reproduction locale avec une requête à flux vide confirme l'erreur de validation. Désormais, le diagnostic accepte uniquement une fin de flux sans octets (ou aucun flux), contrôle Content-Length sans lui faire confiance pour prouver l'absence de données, refuse les flux non vides, défaillants ou bloqués en deux secondes et n'accumule aucun contenu. Les vérifications d'identité, de propriété et les refus d'accès restent inchangés. Le contrôle SQL confirme zéro objet, zéro policy de stockage ouverte et un bucket privé. 37 tests locaux réussissent, dont quatre tests de régression pour les POST vides, les données interdites et les flux défaillants. La correction doit encore être confirmée sur le Worker déployé par les deux comptes fictifs; tests de stockage et expiration effective non validés.


### Tests réels du stockage validés (20 décembre 2026)

Les captures des deux comptes A et B confirment 50/50 contrôles HTTP réussis : les 28 précédents, les accès privés et signés aux images synthétiques, les refus d'accès direct et de signature étrangère, et leur suppression. La lecture SQL après les essais confirme 0 objet Storage, bucket privé, 0 policy d'objets, 2 comptes Auth, 2 profils et exactement 2 projets fictifs non partagés. Aucun compte ou projet réel importé.

### Préparation du diagnostic des écritures et de l'expiration (20 décembre 2026)

Le diagnostic POST `/project-write-check` est isolé en préproduction, sans paramètres ni contenu fourni par l'utilisateur. Il vérifie l'identité, le profil utilisateur et le support fictif propriétaire avant toute écriture. Il crée deux supports temporaires aux identifiants générés aléatoirement (dont un rattaché à l'autre fixture de test), puis effectue une modification de titre et contenu, teste les refus directs visiteur et connecté, le refus par filtrage combiné ID/propriétaire/version d'une écriture étrangère, le maintien du projet étranger et le refus d'une écriture basée sur une ancienne révision. Il teste la corbeille et la restauration sans modifier les fixtures persistantes. Suppression exacte par ID, propriétaire, statut fictif et partage none, suivie d'un contrôle de disparition; nettoyage tenté aussi si une réponse d'insertion est perdue. Aucune API générique de mutation de supports ni routage de production n'est créée. Les quotas, le contrôle du modèle métier et les droits de partage restent à porter.

Le diagnostic de stockage ajoute un lien signé de 10 secondes jamais téléchargé avant son expiration, attend 12 secondes, puis exige un refus associé à un jeton expiré alors que le fichier est encore lisible côté serveur. Un accès signé préalablement réussi peut rester en cache CDN au-delà de son expiration, comme l'indique la [documentation Smart CDN](https://supabase.com/docs/guides/storage/cdn/smart-cdn#signed-urls-and-cdn-caching). Le test porte donc sur un lien non mis en cache et non sur la révocation immédiate d'un lien déjà utilisé. Pour les fichiers réellement privés de VDCrafts, préférer une livraison par backend avec contrôle des droits à chaque demande, réponse no-store et contrôle de session adapté; ne pas exposer de lien signé permanent ni promettre la révocation immédiate de liens remis au navigateur.

42 tests JavaScript synthétiques passent localement. Les premiers tests réels d'écriture, de restauration et d'expiration doivent être réalisés avec les deux comptes fictifs; revérifier ensuite le nombre de projets et d'objets résiduels. Aucun changement de schéma, de droit SQL, de clé ni de DNS. Les importations réelles, les sessions de production, le portage des routes de l'éditeur et les contrôles métier demeurent bloqués jusqu'à validation.


### Tests réels d'écriture et de stockage validés (20 décembre 2026)

Les deux enregistrements d'écran de l'opérateur (23 h 46 et 23 h 49, heure de Paris) montrent les 74/74 contrôles réussis, notamment le refus du lien expiré hors cache, les créations et modifications temporaires, les refus d'écriture directe et étrangère, la protection de révision, la corbeille, la restauration et le nettoyage. Un contrôle SQL indépendant confirme : 0 objet Storage, bucket privé, 0 policy d'objets, 2 comptes Auth, 2 profils, exactement 2 projets fictifs initiaux intacts, 14 tables publiques avec RLS. Les tests portent sur des fixtures, non sur l'éditeur complet ni les données migrées.

### Première brique réutilisable pour servir les images privées

`src/lib/supabase-project-file-reference.js` définit le format opaque `vdcrafts-file:<projectId>/<uuid>.<png|jpg|webp>` et son chemin exclusivement sous `projects/<projectId>/<uuid>.<extension>` dans le bucket privé. Aucun URI Base44, chemin libre, URL externe ou lien signé n'est accepté. Choix de conception : les fichiers seront isolés par projet, ce qui nécessitera une correspondance explicite lors de la conversion des références et des copies/duplications, y compris les anciens projets partageant un fichier. Les fichiers ne sont pas encore importés.

`src/lib/supabase-project-file.server.js` vérifie l'identité, le profil, le projet demandé et sa propriété, refuse la corbeille, les identifiants incompatibles et l'usage de la clé publiable pour une lecture privilégiée. Il exige un contrôle de session active fourni par un composant exclusivement serveur et refuse toute lecture en son absence; le contrôle de session réel n'est pas encore implémenté. Le stockage est appelé uniquement sur l'origine Supabase validée, sans redirection ni bearer utilisateur. Seuls PNG/JPEG/WebP avec MIME et signature binaire concordants sont admis, maximum 10 Mo, sans recopier les headers de cache, cookie ou redirection du fournisseur. Réponse binaire private/no-store et same-origin; aucun lien signé au navigateur. La lecture autorise seulement le propriétaire de l'espace projet (pas de partage, ni contournement admin, ni upload). Cette brique n'est raccordée à aucune route publique et ne promet pas d'effacer des octets déjà en possession du client. Contrôle SQL de schéma : `auth.sessions` possède id, user_id, not_after; service_role n'a pas SELECT sur cette table. Préparer un mécanisme minimal de vérification de session qui ne révèle que le booléen d'existence/validité, sans ouvrir auth.sessions aux clients ni donner accès aux colonnes sensibles. Tester le jeton après déconnexion avant ouverture. 48 tests JavaScript synthétiques passent localement.

### Portage de la persistance métier : contraintes à conserver

Audit des contrats actuels `project-fns.js`, `project-access.server.js`, `project-security.js`, `billing/entitlements.server.js`, `editor/image-import.js` et `editor/useFileUrl.js`. La création et la restauration doivent respecter les quotas actifs de supports et dossiers; création et sauvegarde doivent recalculer page_count et content_bytes côté serveur, appliquer la limite technique de 10 Mo de JSON, vérifier pages/objets/calques, conserver la possibilité de réduire un ancien projet au-dessus d'un quota, inclure la corbeille dans le quota de stockage et garantir des opérations transactionnelles par compte. Une vérification hors transaction n'est pas suffisante (course concurrente documentée dans `docs/project-storage-quota.md`). Prévoir un RPC ou une transaction strictement côté serveur, avec filtrage owner_id et contrôle de révision, validation du plan et de l'état réel de l'abonnement sous verrou, révocation du partage à la corbeille, et les règles de copie/partage avant raccordement des fonctions existantes. Ne pas substituer le diagnostic fictif aux routes de l'éditeur. Pour les images, adapter le hook à un téléchargement backend authentifié et un blob local sans stockage persistant; gérer l'annulation, la déconnexion et la révocation des URLs blob. Les données existantes et l'application en production restent inchangées.

### Vérification stricte des sessions (21 décembre 2026, heure de Paris)

Migration appliquée uniquement au projet Supabase de préproduction : `20261220232147_vdcrafts_active_session_check.sql`. RPC `public.vdcrafts_active_session(uuid,uuid)` en SECURITY INVOKER, search_path vide, EXECUTE réservé au service_role. Celui-ci n'a que le SELECT des trois colonnes id/user_id/not_after de auth.sessions, aucun SELECT de table et aucun accès à la clé HMAC de refresh. Tests SQL sous service_role : null et session inconnue refusés. Vérification des droits : anon/authenticated ne peuvent pas exécuter le RPC. Advisor : 14 informations RLS sans policy intentionnelles (modèle backend-only) et un avertissement préexistant sur la protection des mots de passe compromis. Aucun autre avertissement nouveau observé.

`supabase-active-session.server.js` vérifie le bearer exact auprès d'Auth avant d'en extraire les claims authentifiés sub/session_id/role/exp. Le RPC reçoit l'identité vérifiée et l'UUID de session, exclusivement via la clé serveur et une origine HTTPS fixe, sans transfert du JWT vers la Data API. Erreur, réponse non booléenne, expiration ou session absente : aucun accès. Le nouveau diagnostic préproduction `/session-file-check` teste deux PNG fictifs sous leurs espaces de projet, la réponse privée sans cache, les refus entre comptes, la déconnexion locale de la session fictive et le refus du jeton précédent tant que le fichier existe, puis supprime les deux fichiers. Un mode séparé « Session et lecture privée (nouveau) » évite de répéter les tests précédents. 58 tests locaux réussis, y compris simulations complètes A/B et échec de nettoyage. La vérification HTTP réelle du nouveau diagnostic reste à faire par l'opérateur avec les deux comptes fictifs; elle ne constitue pas un raccordement de l'éditeur réel. Aucun import réel, DNS, ni branche main modifiés.

### Sessions et livraison privée : validation HTTP réelle (21 décembre 2026)

Les captures de l'opérateur montrent **30/30** contrôles réussis (15 par compte, hors lignes de compte et de bilan). L'image étrangère et la référence croisée sont refusées, la réponse privée sans cache est correcte, l'ancien jeton et l'image après déconnexion sont refusés alors que l'image existe encore côté serveur, puis les fichiers temporaires sont supprimés. SQL indépendant : 0 objet Storage, 0 session, 2 comptes, 2 profils, 2 projets fictifs initiaux intacts. Les précédentes captures de 74 contrôles restent valides ; cumul 104 contrôles HTTP. Ce n'est pas encore la validation de l'application complète.

### Persistance transactionnelle et quotas

Migration `20261221004809_vdcrafts_transactional_project_writes.sql` appliquée à **Supabase préproduction uniquement**. Le RPC public est SECURITY INVOKER, avec search_path vide, EXECUTE réservé au service_role et contrôle de session active avant et après l'opération. Les fonctions internes sont dans un schéma privé distinct sans USAGE ni EXECUTE pour anon/authenticated. Les identifiants de compte/session viennent du serveur après validation Auth, pas du corps utilisateur. Les écritures sont limitées à create/save/metadata/trash/restore, avec filtrage owner_id, révision exacte en microsecondes, verrou de la ligne profil, verrou partagé de configuration et d'abonnement. Les quotas sont calculés à partir des offres Free/Plus existantes, du statut et de l'expiration réels, du mode sandbox autorisé et des valeurs administrateur. Les limites pages/objets/calques sont recalculées ; les dimensions du stockage sont mesurées à partir du JSON UTF-8 compact sérialisé par le serveur. Les anciens content_bytes manquants empêchent une écriture croissante : leur recalcul exact est obligatoire à l'import. Les deux fixtures existantes sont mesurées à 35 octets chacune, sans changement de leur contenu. La corbeille compte dans le stockage ; les réductions restent possibles, le partage est révoqué à la mise en corbeille. Le choix de verrouillage suppose que **toutes** les futures écritures, y compris admin/communauté/import, utilisent le même verrou par compte; config et facturation doivent respecter l'ordre des verrous. La vérification de session ne révoque pas une requête déjà terminée ni les octets déjà copiés.

Tests SQL : `supabase/tests/project_write_transaction.sql` a réussi intégralement avec rollback, sous service_role. Tests de concurrence sur deux appels simultanés : neuf projets avant le test, une création acceptée, une refusée PROJECT_QUOTA, exactement dix projets après, puis nettoyage confirmé (2 fixtures, 0 objet). Vérification des privilèges du RPC et du schéma privé réussie. Advisor : 14 informations RLS intentionnellement sans policy ; avertissement préexistant sur la protection mots de passe compromis. Aucun nouveau résultat d'alerte observé.

Adaptateur `supabase-project-write.server.js` : allowlist stricte, document sécurisé avec les contrôles existants, révision sans arrondi, pas de owner/session/plan/quota/partage fournis par navigateur ; réponses et erreurs bornées. Diagnostic `/transaction-check` utilise le véritable adaptateur avec un projet temporaire propre et un autre fictif, vérifie le refus d'un contenu hors quota, les écritures, ancienne révision, accès étranger, direct RPC, corbeille et restauration, puis nettoie. **68 tests Node locaux réussis**. Le diagnostic HTTP reste à exécuter. Ne pas monter les diagnostics fictifs comme API publique. L'adaptateur n'est pas encore raccordé aux composants de l'éditeur ni aux autres routes; partage, duplication, suppression définitive et cycle de vie des médias restent à porter. L'importation réelle, la vérification end-to-end de l'éditeur, l'authentification de l'application complète, les autres services métier et la bascule restent à faire. Aucun changement de main, DNS ni production Base44.


### 21 décembre — écritures transactionnelles HTTP

Les comptes fictifs A et B ont validé tous les contrôles d'écriture (création, compteurs, quotas, sauvegarde, révision obsolète, isolation, métadonnées, corbeille, restauration, RPC direct interdit). Le diagnostic affichait HTTP 409 uniquement sur le contrôle de nettoyage. Les journaux Data API confirment 5 DELETE HTTP 200 par compte ; seuls deux GET de vérification étaient exécutés par session de diagnostic, ce qui correspond à la limite de 50 sous-requêtes externes du Worker gratuit. La requête SQL indépendante après les deux tests confirme exactement les deux supports initiaux, zéro projet temporaire, zéro session et zéro objet Storage. Pas de modification des données réelles. Correctif : regrouper les titres générés par propriétaire, deux DELETE et deux GET séquentiels, vérification de l'absence sans condition de partage ; test de régression simulant la limite de 50 appels et conservant un échec en cas de refus réel. 69 tests Node passent. Le code correctif doit encore être confirmé sur le Worker déployé ; inutile de refaire les anciens contrôles déjà validés.


### Liaison de l'éditeur (préparation non exposée)

Nouveau module serveur `supabase-project-api.server.js` : point de montage futur fixe `/api/vdcrafts/projects`, POST JSON borné à 10 050 000 octets, même origine, bearer obligatoire, réponse sans cache, admission de compte explicitement fournie et validation de session active. Actions explicites list/get/write/file uniquement. Les lectures réévaluent la session immédiatement avant réponse, les écritures passent par le RPC transactionnel. Le serveur fixe les tables et filtres et ne transmet aucun secret au navigateur. Les erreurs sont mappées sur des codes connus. Aucun montage sur le Worker public ni sur l'application Base44 à ce stade.

`supabase-project-client.js` : transport navigateur même origine, token fourni par le futur fournisseur d'identité, pas de suivi de redirection ni de stockage de token. `createSupabaseEditorSaveSession` adapte le contrat de sauvegarde existant de `EditorApp`, conserve exactement la révision PostgreSQL, sérialise les écritures, capture le document à l'appel, ignore le page_count client et bloque les nouvelles écritures après un conflit de révision sans effacer le contenu local. Test du transport et des serveurs ensemble avec faux upstream, y compris révocation pendant une lecture, accès croisés, image privée, session invalide, conflit, capture de snapshot et indétermination réseau. 75 tests Node et 6 tests Python réussis. L'adaptateur doit encore être raccordé à l'interface et au fournisseur de sessions, aux imports de l'éditeur, au cycle de vie des médias et aux fonctions de partage/IA. Aucune construction complète Vite ni validation dans l'éditeur réel n'a encore été effectuée. Ne pas monter la route générique dans le Worker de diagnostic; créer un staging séparé avec les comptes fictifs avant migration des données. Aucun changement de production.
