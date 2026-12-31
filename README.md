# OVALIA — Progressive Web App Rugby Français & Européen (Masculin & Féminin)

**OVALIA** est une Progressive Web App (PWA) de production clé en main conçue pour **GitHub Pages + GitHub Actions**, dédiée au rugby français et européen masculin et féminin (**Top 14**, **Pro D2**, **Élite 1**, **Élite 2**, **Champions Cup**, **Challenge Cup**, **Équipes de France** et clubs de terroir dont **Stade Montois** et **SASS Saint-Sever**).

## Fonctionnalités clés
- **Identité visuelle Twitch / Pays basque** : thème sombre haute lisibilité (bleu électrique `#00A8FF` & jaune `#FFD600`), logo ballon futuriste **OVALIA** sans marque tierce, lettrage traditionnel basque lapidaire.
- **PWA complète & Accessibilité** : `manifest.webmanifest`, Service Worker offline/Push, bouton **Installation rapide** (`beforeinstallprompt`), **Web Share API** (+ panneau de secours PC), **Accessibilité vocale** Web Speech API (délai 250 ms, annulation immédiate de l’annonce précédente, survol / clavier / appui long).
- **Authentification sécurisée & Compte Administrateur** : hachage PBKDF2-SHA256 salé (mots de passe et réponses secrètes), protection anti-brute-force, compte Administrateur pré-configuré (`thierry.marteau.1973@gmail.com`) avec favoris **Stade Montois** et **SASS Saint-Sever (40500)**, cloisonnement strict des favoris pour les nouveaux inscrits.
- **Onglet Compteur Administrateur (Style Aéroport Split-Flap)** : strictement invisible hors session Admin, affichage purement numérique animé en direct, ouvrant le tableau de bord statistique (compteurs en direct, courbe cumulée, histogramme Jour/Semaine/Mois, répartition des favoris).
- **Flux 100 % réels & Résilience** :
  - Cycle RSS / YouTube Atom / Podcasts / Sports / Livres toutes les **2 heures** (`.github/workflows/update-feeds.yml`)
  - Veille **Breaking News** indépendante toutes les 15 min (`.github/workflows/breaking-news.yml`)
  - Gestion de coupure : relance immédiate, puis 3 tentatives espacées de 4 heures, puis reprise le lendemain (`public/data/feed-health.json`)
  - **100 % vignettes YouTube cliquables** (jamais de lien texte seul)
  - **Zéro hallucination / zéro mock** : mention explicite *« Information non disponible »* ou *« Pas de boutique en ligne »* si une donnée source est absente.
- **Mise à jour saisonnière modulaire** : il suffit d'éditer `src/data/clubsCatalog.ts` (`CURRENT_SEASON` et divisions) pour basculer les montées/descentes chaque début de saison.

## Commandes
```bash
npm install
npm run collect:all   # Collecte RSS, YouTube, Podcasts, Sports & Livres réels
npm run dev           # Lancement local
npm run build         # Build production (dossier dist/)
npm run audit:security
```

## Déploiement GitHub Pages
1. Poussez ce dossier sur un dépôt GitHub (`main`).
2. Activez **Settings → Pages → Source: GitHub Actions**.
3. Les workflows `.github/workflows/deploy-pages.yml`, `update-feeds.yml` (2h) et `breaking-news.yml` (15 min) déploient et actualisent automatiquement la PWA en HTTPS.
