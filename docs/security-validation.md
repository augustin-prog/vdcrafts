# Vérification sécurité — décembre 2026

Le webhook Stripe inactif est retiré (aucun secret fictif, aucun paiement réel activé). Pour réactiver Stripe, configurer un vrai endpoint signé, le secret dans Base44 et l'idempotence transactionnelle avant activation. Le paiement simulé administrateur reste indépendant.

Project devient une entité réservée au rôle admin/service. Les comptes ordinaires utilisent des fonctions authentifiées qui vérifient explicitement le propriétaire et les quotas. Les anciens enregistrements conservent created_by_id ; les nouveaux reçoivent owner_id côté serveur. Les administrateurs restent des acteurs de confiance. Les contrôles de nombre de projets ne sont pas transactionnels : des créations/restaurations concurrentes peuvent encore dépasser la limite. Le stockage n'est pas mesuré. Aucun de ces points n'est déclaré corrigé par ce patch.

## Avant déploiement
- Exécuter node --test tests/*.test.js puis npm ci et npm run build dans un environnement Base44 compatible.
- Déployer la définition de l'entité Project ET le code serveur ensemble. Tester d'abord dans un environnement de prévisualisation isolé, avec sauvegarde des données. Ne pas publier si le rôle service est bloqué ou si les projets historiques ne sont plus visibles.
- Avec deux comptes ordinaires A et B : créer, lister, ouvrir et modifier les supports ; vérifier que B ne peut ni lire, ni modifier, ni supprimer les supports d'A, y compris via les fonctions serveur.
- Depuis un compte ordinaire, vérifier que les opérations SDK directes create/update/delete/read sont refusées. Tester les chemins normaux de création, duplication, modèles communautaires, partage, favoris, déplacements, corbeille et restauration.
- Atteindre la limite du plan Free, puis vérifier les refus de création, duplication, restauration, pages, objets, calques et dossiers. Tester une ancienne création hors quota sans suppression des données.
- Tester les deux cas de mise en forme IA : petit support et support à plusieurs pages. Vérifier les codes DESIGN-V2-PROVIDER/DESIGN-V2-LAYOUT en cas d'échec. Ne pas relancer automatiquement.
- Vérifier les liens publics valides, révoqués, expirés et restreints ; le formulaire de contact et le catalogue public doivent rester accessibles. Les fonctions publiques intentionnelles peuvent rester signalées.
- Relancer le scan Base44 après synchronisation et vérifier les nouveaux journaux. Les alertes historiques ne constituent pas une preuve d'échec après déploiement.
