# Dream Event — React + Vite

Prototype frontend en français, inspiré de la capture fournie.

## Démarrer

Node.js 22 recommandé. Dans ce dossier :

```bash
npm install
npm run dev
```

Ouvrir l'URL affichée par Vite (généralement http://localhost:5173).
`npm run build` crée le dossier `dist/`.

## Tester

L'application s'ouvre sur le dashboard administrateur. Cliquez sur le profil en haut à droite pour changer de compte de démonstration, ou sur Déconnexion pour voir le catalogue public. Aucun mot de passe n'est demandé.

- Organisateur : créer un événement, le modifier, l'annuler, consulter participants et réservations.
- Administrateur : valider/refuser l'événement, modifier les utilisateurs, gérer les catégories, consulter les statistiques.
- Participant : réserver un événement validé, annuler, télécharger un billet texte fictif.
- Les comptes organisateur et participant peuvent être créés dans la fenêtre de connexion.
- Les données sont conservées dans localStorage. Le compte courant est conservé dans sessionStorage. Effacez les données du site dans votre navigateur pour réinitialiser le prototype.

## Limites

Ce projet est un frontend de démonstration, sans serveur ni base de données réelle. L'accès par rôle n'est pas sécurisé : ne pas déployer tel quel pour un usage réel. Les événements sont gratuits dans cette version. Les paiements, billets QR, authentification réelle, notifications réseau et API restent à intégrer. Les vignettes sont des illustrations CSS sans images externes. Les dates et personnes sont fictives.
