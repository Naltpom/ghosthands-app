# Essai sur un vrai Android

`.github/workflows/essai-android.yml` construit l'app (x86_64, mode release) et ouvre la fenêtre « Bravo » sur un
émulateur, films et captures à la clé (artefact `essai`). La partie native est gardée en cache : seul le JavaScript est
refait tant que les dépendances ne changent pas.

- `preparer.mjs` : réglages du seul essai (pas de serveur, pas de mise à jour, compte fictif admin). Ne jamais le lancer
  sur une copie à committer.
- `empaqueter.sh` : remet le JavaScript courant dans l'app déjà construite.
- `film.sh` : lance l'app normalement, puis avec les animations coupées, et filme l'écran.
