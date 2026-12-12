# Revue Dependabot — Quill

12 décembre 2026. Alerte CVE-2025-15056 / GHSA-v3m3-f69x-jf25, gravité faible dans GitHub. Quill 2.0.3 est installé via react-quill-new 3.8.3. Avis : https://github.com/advisories/GHSA-v3m3-f69x-jf25 . Aucun correctif publié indiqué dans l'avis consulté.

Les recherches GitHub n'ont renvoyé aucun résultat pour react-quill-new, ReactQuill, quill et getSemanticHTML, y compris les manifestes connus : le résultat n'est donc pas une preuve d'absence d'utilisation.

Avant suppression : rechercher les imports statiques/dynamiques, références CSS et usages dans tout le dépôt local ; si inutilisé, exécuter npm uninstall react-quill-new puis npm ci, npm run build, npm audit et tests de l'éditeur et des exports. Si utilisé, examiner une migration ou une version corrigée vérifiée. Ne pas rétrograder uniquement pour faire disparaître l'alerte. Laisser l'alerte ouverte jusqu'à résolution vérifiée.
