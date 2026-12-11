# Audit de lecture publique des supports (11 décembre 2026)

Périmètre : /p/$token, getSharedProject, Presentation, runtime d'interactions, options de partage de l'éditeur. Revue du code, sans test de navigateur ni accès à la production.

## Constats et corrections
- Le jeton exact, le mode de partage, la corbeille, l'expiration et la liste d'adresses sont contrôlés par le serveur. Ajout du contrôle exact du jeton retourné par la recherche ; un contenu vide ou mal formé est refusé.
- Les notes du présentateur et les échantillons de styles enregistrés étaient transmis au visiteur : exclus de la réponse sans modifier le projet source. Les éléments masqués et les instantanés d'étapes restent accessibles car nécessaires aux interactions. Ne jamais placer de contenu confidentiel dans un support partagé.
- La présentation visiteur affichait un bouton de sauvegarde sans enregistrer le projet : mode lecture seule explicite, pas de notes ni sauvegarde de séance. Les annotations et interactions restent temporaires.
- Le changement de jeton ou de compte remonte le lecteur ; retour sur l'onglet : nouvelle vérification serveur. La duplication normale revalide l'autorisation et le contenu avant création dans l'espace du visiteur. Une page déjà ouverte ne peut pas être effacée à distance et la révocation ne retire pas les copies déjà effectuées.
- Les commandes de duplication et de présentation étaient superposées au titre : barre en flux avec retour à la ligne sur petit écran ; labels accessibles des boutons précédent/suivant.
- Navigation interactive : indices non finis ignorés, indices décimaux tronqués ; les champs et boutons actifs ne déclenchent plus la navigation générale au clavier.
- La lecture publique ne peut pas techniquement empêcher les copies manuelles, captures ou récupération du contenu déjà fourni au navigateur. L'option autorise/interdit la fonction intégrée de duplication, pas un DRM. Le mode historique edit est traité comme présentation, sans collaboration. Pas de modification de la politique des partages existants.

## Vérification
11 assertions sur la projection du document (notes, styles, immutabilité, validation, conservation des étapes et éléments masqués) réussies en exécutant les fonctions pures chargées depuis la branche. Aucune validation complète de la sécurité ni des écrans.

## Tests Base44 avant publication
1. Créer un support fictif de deux pages, avec un calque masqué, une note du présentateur, un bouton, un QCM et une animation.
2. En consultation anonyme, contrôler pages et navigation ; en présentation, essayer clic, étapes, quiz, annotations, clavier, zoom et plein écran.
3. Vérifier la lisibilité à 360 px, tablette et ordinateur/vidéoprojecteur. Tester zoom/panoramique tactile, les contrastes et les boutons ; le responsive intégral reste non validé.
4. Activer les adresses autorisées, tester deux comptes différents et un invité. Tester jeton invalide, expiration et révocation, puis retour sur l'onglet.
5. Tester duplication autorisée/interdite, et révocation juste avant duplication ; vérifier que le projet original ne change jamais.
6. Contrôler que les notes et les styles enregistrés ne sont pas dans la réponse réseau. Les données nécessaires aux étapes restent transmises. Ne pas promettre la confidentialité des calques masqués.
7. Tester contenu vide/corrompu, exports, sauvegarde dans l'éditeur et les liens historiques. Compilation nécessaire.
