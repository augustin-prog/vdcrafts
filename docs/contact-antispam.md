# Contact anti-spam — configuration obligatoire avant fusion/publication

1. Créer un widget Managed dans Cloudflare Turnstile. Autoriser vdcrafts.com, www.vdcrafts.com et vdcrafts.base44.app (selon les domaines réellement utilisés). Aucun domaine wildcard. La prévisualisation intégrée Base44 peut nécessiter un hôte distinct explicitement autorisé et ajouté à la liste serveur ; tester sur le site publié.
2. Dans Base44 > Dashboard > Secrets, définir TURNSTILE_SITE_KEY (publique) et TURNSTILE_SECRET_KEY (privée). Ne jamais mettre la clé privée dans GitHub ou le navigateur.
3. Déployer ensemble le formulaire et le serveur. Sans clés valides, le formulaire bloque volontairement les envois.
4. Tester un envoi anonyme légitime, la réception du message dans l'administration et la notification. Vérifier qu'un jeton absent, invalide ou réutilisé ne crée aucun message et ne déclenche aucun email. Ne pas effectuer de test de charge en production.
5. Les plafonds choisis sont 5 messages/adresse/24 h, 30 messages/heure et 100 messages/24 h globalement. Ce sont des contrôles de comptage non transactionnels : les requêtes simultanées peuvent dépasser les plafonds. Une limitation atomique à la périphérie ou un stockage transactionnel est à prévoir. Turnstile réduit les abus sans les éliminer. Le scanner peut toujours signaler la fonction publique ; vérifier les protections avant de reconnaître ce signalement.
6. Ajouter l'information sur Turnstile et le traitement de ses données à la politique de confidentialité avant publication.

Tests purs : node --test tests/contact-security.test.js. Le build Base44 et la vérification réelle du fournisseur restent à faire.
