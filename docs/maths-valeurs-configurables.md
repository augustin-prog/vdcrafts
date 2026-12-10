# Ajustements des outils de mathématiques — retour utilisateur

- Numération : plusieurs valeurs et saisie des puissances (2^3, 10⁻³, 2,5 × 10^-3, 1e3). Exposants bornés de -12 à 12 ; résultat décimal fini uniquement, 28 chiffres maximum pour une puissance. Les expressions composées générales ne sont pas interprétées.
- Droite graduée : 2 à 12 nombres, classement exact, positions graphiques approchées.
- Fractions : 1 à 6, bandes/disques, remplissage proportionnel même pour 65/98. Subdivisions individuelles jusqu'à 60 parts et 4 unités, au-delà représentation agrégée.
- Calcul : 2 à 8 opérandes, opérateur individuel, priorité ×/÷, étapes exactes. Pas de parenthèses arbitraires ni de calcul posé animé.
- Divisibilité : 2 à 8 entiers positifs (jusqu'à 1 000 000), facteurs premiers, PGCD/PPCM exacts, test de divisibilité par le premier nombre.
- Puissances : 1 à 6 couples base/exposant ; racines carrées et notation scientifique comme précédemment.
- Proportionnalité : 2 à 8 colonnes, première colonne de référence non nulle en ligne 1 ; inconnues dans les colonnes suivantes et contrôle de proportionnalité.
- Couleur de texte personnalisable et bouton d'adaptation de la hauteur ; les anciennes valeurs a/b/c sont converties à la lecture sans migration destructive.
- Les nouveaux champs sont vides ; saisir les valeurs avant calcul. Les limites sont choisies pour garder une interface et des calculs bornés.
- 25 assertions du nouveau fichier de tests exécutées sur le code JavaScript récupéré, dans un environnement isolé avec assertions équivalentes. À reproduire avec node tests/math-rows.mjs. Compilation, lint, test de l'éditeur et exports restent à vérifier.
