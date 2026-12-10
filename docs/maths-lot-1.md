# Lot 1 — première version des outils numériques

Sept objets SVG insérables explicitement dans l'éditeur (catégorie Mathématiques), avec paramètres persistants, couleurs, correction masquable et FR/EN. Calcul local, rationnels exacts BigInt et stockage de chaînes JSON. Tests : node tests/math-models.mjs. Les 936 assertions ont été exécutées sur les mêmes fonctions JavaScript dans un environnement isolé ; pas encore de build/lint ni de test navigateur.

## Limites
- Numération et calculs : entiers et décimaux bornés, opérations exactes ; calcul posé avec retenues et animations séquentielles, visualisation de la division euclidienne, comparaison multiple et exercices à compléter.
- Fractions : bandes jusqu'à quatre unités et 24 parts ; pas encore de disque, pas de manipulation directe sur le dessin.
- Droite graduée : deux nombres saisis dans Propriétés ; positions graphiques approchées, comparaison exacte ; pas de glisser-déposer.
- Divisibilité : entiers positifs 1 à 1 000 000, décomposition, PGCD/PPCM ; algorithme d'Euclide détaillé à venir.
- Puissances : exposants −12 à 12 ; racine carrée approchée si nécessaire, notation scientifique des décimaux ; pas encore de construction animée.
- Proportionnalité : coefficient et quatrième proportionnelle, variation en % ; ratios, échelles et représentations supplémentaires à compléter.
- Les exemples préremplis sont uniquement insérés à la demande ; aucun objet ajouté au projet vierge.
- Aucun changement des abonnements ou du backend. Le lot 1 n'est pas terminé.

## Validation avant fusion
Lancer npm run lint, npm run build et node tests/math-models.mjs. Tester les sept objets, entrées invalides, masquage des réponses, FR/EN, sauvegarde/reouverture, annulation, duplication, export et mobile. Vérifier les autres objets existants. Ne pas publier avant ces contrôles.
