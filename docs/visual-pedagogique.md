# Règles visuelles des outils pédagogiques — VDCrafts

Décisions suite aux captures du lot 1 : calculs corrects mais cartes trop vides, disques trop petits et légendes qui chevauchent les dessins, résultat entier répété, puissances mal contextualisées.

À appliquer à chaque prochain outil (mathématiques, sciences, autres disciplines) :
- Laisser la visualisation au premier plan. Adapter la hauteur au contenu et le nombre de données ; pas de grandes zones vides imposées. Ne pas redimensionner silencieusement les anciens projets.
- Hiérarchiser le contenu : titre facultatif, données, représentation, étapes, résultat. Ne pas répéter un résultat identique.
- Exploiter la largeur disponible, aligner les nombres, respecter des marges régulières et réserver un espace propre aux légendes ; aucune superposition avec les graphiques.
- Privilégier des schémas lisibles, des fractions verticales, des puissances en exposant, des décimaux français et des signes explicites. Distinguer une valeur exacte d'une approximation.
- Les couleurs donnent une information et restent personnalisables ; accompagner l'information d'un symbole/texte si nécessaire. Cadre et titre désactivables. Pas de cadre supplémentaire obligatoire.
- Pour chaque nombre de valeurs autorisé, tester les valeurs courtes et longues, zéro, négatifs, fractions et cas limites, ainsi que l'affichage FR/EN.
- Tester la taille minimale, le zoom, l'export, le mobile, le fond clair/foncé et l'éditeur réel. Un test numérique ne valide pas le rendu.
- Conserver les fonctionnalités de correction masquée et de sauvegarde ; aucune création imposée.

Cette PR améliore les sept outils existants, sans lancer le lot 2. La notation scientifique s'applique désormais au résultat de la puissance ; la racine de la base est explicitement identifiée. Pour la proportionnalité, les valeurs décimales finies sont affichées exactement par défaut, avec option fractions. Les valeurs calculées restent en bleu. Le modèle d'enregistrement n'est pas modifié : les captures comportent « Failed to fetch », qui nécessite une vérification réelle du réseau et de la sauvegarde, sans cause établie.
