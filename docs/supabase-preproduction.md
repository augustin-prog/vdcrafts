# Supabase : préparation de la préproduction

Proposition issue des schémas `base44/entities`. Aucun transfert de données ni changement d'hébergement n'est inclus.

## Préparer le projet
1. Créer un projet Supabase de préproduction vide au nom de VDCrafts, avec une région précise dans l'UE (Paris si proposée, sinon Francfort). Conserver le mot de passe de base de données dans un gestionnaire de mots de passe; ne partager aucune clé secrète.
2. Appliquer `supabase/migrations/20261218000100_initial_schema.sql` seulement dans ce projet isolé. Le script crée les 12 tables métier et le profil applicatif lié à Supabase Auth. Il ne contient pas de données réelles.
3. Exécuter `supabase/tests/initial_schema_access.sql` dans le même projet (SQL Editor). Il doit réussir sans exception. Tester séparément la connexion avec les deux rôles côté API avant le portage.
4. Utiliser uniquement des comptes fictifs pour les premiers tests. Ne pas importer les vraies données à cette étape.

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
