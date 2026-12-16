# Notos Remake — nouvelle interface NotosApp

Nouvelle interface pour **NotosApp** (gestion de comptes Lords Mobile : Notos Infinity et BotFarm classique).
Ce dépôt contient uniquement le front-end : une application React construite avec Vite.

Le site d'origine (`https://app.notosapp.com`) est une application minifiée sans code source public.
Cette interface a été reconstruite à partir des fichiers publics du site et appelle la même API :
`https://api.cremenormand.fr:3001`.

## Ce que contient l'application

- **Connexion** : e-mail et mot de passe, Google, code Discord à 6 chiffres, inscription, mot de passe oublié.
- **Accueil** : comptes Notos Infinity et comptes BotFarm classique, statistiques, recherche, démarrer / arrêter, suppression, transfert des anciens slots.
- **Notos Infinity** : ajout d'un compte (IGG, Google, lien privé), écran principal piloté par le serveur (panneaux, onglets, tableaux, listes, champs, interrupteurs, journal paginé, images et icônes).
- **BotFarm classique** : ajout d'un compte, configuration complète (23 sections), journal du bot, modification groupée.
- **Outils** : banque, vitesse, statistiques de chasse.
- **Social** : partages de comptes, transferts de propriété.
- **Compte** : paramètres, Discord, notifications, import BotFarm, offres, paiement, commandes.
- **Administration** : utilisateurs, comptes, licences, maintenance, Discord.

L'interface est en français par défaut, avec un sélecteur français / anglais.
Le thème sombre est le défaut ; un thème clair est disponible dans les paramètres.

## Lancer l'application

Prérequis : Node.js 18 ou plus (Node 20 recommandé).

```bash
npm install
npm run dev
```

L'application est servie sur `http://localhost:3001`.

Le fichier `package-lock.json` n'est pas versionné : `npm install` le crée localement à partir de `package.json`.

Autres commandes :

```bash
npm run build           # build de production pour GitHub Pages (/Notos-Remake/)
npm run build:official  # build de production pour le site officiel app.notosapp.com (racine /)
npm run preview         # sert le build sur le port 3001
```

## Déployer sur le site officiel

Le site officiel `https://app.notosapp.com` est servi par un serveur Express derrière Cloudflare.
Pour le remplacer par cette interface :

1. Lancer `npm run build:official`.
2. Copier le contenu de `dist/` (`index.html`, `assets/`, `favicon.svg`) dans le dossier statique servi par le serveur Express de `app.notosapp.com`.
3. Vérifier que le serveur renvoie `index.html` pour les routes inconnues (déjà le cas aujourd'hui).

Sur ce domaine, la connexion Google et l'API fonctionnent sans réglage supplémentaire : l'origine `https://app.notosapp.com` est déjà autorisée.

## Configuration

Copiez `.env.example` vers `.env` si vous devez changer une valeur.

| Variable | Rôle | Défaut |
| --- | --- | --- |
| `VITE_API_URL` | Adresse de l'API NotosApp | `https://api.cremenormand.fr:3001` (sur GitHub Pages : proxy Supabase `https://fjhkgsmxvecnxoocdnbk.supabase.co/functions/v1/notos-api-proxy`) |
| `VITE_GOOGLE_CLIENT_ID` | Identifiant client Google Sign-In | identifiant public du site d'origine |

Aucun secret n'est stocké dans le dépôt. Les jetons de session sont gardés dans le `localStorage` du navigateur.

Sur GitHub Pages, l'API NotosApp refuse les requêtes venant de `https://valtapp.github.io` (CORS). Le build GitHub Pages passe donc par une fonction Supabase (`notos-api-proxy`, projet `fjhkgsmxvecnxoocdnbk`) qui relaie les requêtes vers l'API et ajoute les en-têtes CORS. Son code est dans `supabase/functions/notos-api-proxy/index.ts`.

## Structure du projet

```
src/
  main.jsx                 point d'entrée (fournisseurs : langue, thème, toasts, dialogues, session)
  App.jsx                  routes publiques et protégées
  styles.css               point d'entrée des styles (importe les deux fichiers ci-dessous)
  styles/                  système visuel « Aurore » : base, composants, page Infinity, pages, responsive
  components/              mise en page, composants d'interface, bouton Google
  infinity/                rendu de la page Notos Infinity envoyée par le serveur
  lib/
    api.js                 client HTTP, jetons, rafraîchissement de session
    endpoints.js           tous les appels à l'API
    auth.jsx               session utilisateur
    i18n.jsx               français / anglais
    classicSchema.js       schéma des réglages BotFarm classique
    translations/          textes français et anglais
  pages/                   un fichier par écran ou groupe d'écrans
public/                    icône du site
```

## Limites connues

- L'API réelle n'a pas pu être testée depuis la machine de développement : la connexion et les écrans authentifiés restent à vérifier avec un compte de test.
- La connexion Google dépend du domaine autorisé dans Google Cloud. Sur le site officiel `https://app.notosapp.com`, l'origine est déjà autorisée. Sur un autre domaine (GitHub Pages, prévisualisation), Google renvoie l'erreur 400 `origin_mismatch` : ajoutez l'origine dans le client OAuth `498805840811-5srrl3n2di99ei9j30g9s0h9lo7hrloh.apps.googleusercontent.com` ou définissez `VITE_GOOGLE_CLIENT_ID` avec un autre client. Sur GitHub Pages, le bouton Google est remplacé par un message : connectez-vous avec l'e-mail et le mot de passe (ou « Mot de passe oublié » pour en définir un).
- Les réglages avancés BotFarm (recherche, quêtes GuildFest, missions d'extravagance, familiers) sont signalés dans le formulaire mais se modifient encore dans l'ancienne interface.
- Le paiement et les offres renvoient vers `https://notosapp.com`.
