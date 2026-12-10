# Quota de stockage des supports — 11 décembre 2026

- Quotas par défaut inchangés : Free 200 Mo, Pro 5 000 Mo. 1 Mo = 1 000 000 octets.
- Le serveur mesure le JSON UTF-8 et stocke content_bytes avec le contenu dans la même écriture. Le client ne fixe jamais la mesure. Un support historique sans mesure est mesuré depuis son contenu original.
- Plafond technique choisi : 10 Mo de JSON par support. Les nouveaux enregistrements et les sauvegardes sont contrôlés dès la validation serveur, puis dans le service commun. Un support historique de plus de 10 Mo reste consultable/exportable mais doit être réduit sous ce plafond avant sauvegarde. Aucun support n'est supprimé.
- Le quota cumulé inclut la corbeille interne de VDCrafts ; l'effacement Base44 peut néanmoins laisser une copie dans sa corbeille technique. Les modifications de taille égale ou inférieure restent autorisées sous le plafond technique même au-dessus du quota.
- Le calcul compte les JSON de Project uniquement, pas les fichiers du service d'upload, les copies communautaires, les sauvegardes internes ou les métadonnées. L'interface de stockage existante n'est pas modifiée.
- La vérification est non transactionnelle : deux écritures concurrentes peuvent dépasser le plafond de compte. Les écritures admin hors de ce service doivent maintenir la mesure. Prévoir une transaction lors de la migration. Le plafond de validation ne limite pas le corps HTTP avant désérialisation ; ajouter une limite d'ingress et un rate limiter.

## Déploiement
Déployer la définition Project et le code ensemble. Sauvegarder les données, tester dans Preview. Ne pas publier si la projection/pagination SDK ou les écritures échouent. Tester création vierge, sauvegarde, duplication, import et modèle communautaire, puis un compte de test avec un petit quota temporaire. Vérifier le refus du dépassement et l'export des anciens supports. Aucun test de charge en production.
