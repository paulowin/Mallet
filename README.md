# Mallet

Application web de finances personnelles, en français, pensée pour l'iPhone et installable comme une PWA.
Montants en dollars canadiens (format québécois : `1 234,56 $`), compte Wave en FCFA avec conversion approximative.

**Stack :** React, Vite, TypeScript, Tailwind CSS, Firebase (Firestore et connexion Google), Vitest.
Firestore garde une copie locale des données : l'app fonctionne hors ligne et se synchronise au retour du réseau.

## Avancement

- [x] 1. Transactions : ajout rapide, ajout, modification, suppression, conversion FCFA
- [x] 2. Vue mensuelle : graphique, budgets, comparaison avec le mois précédent
- [x] 3. Dépenses fixes
- [x] 4. Prêts
- [x] 5. Objectifs d'épargne
- [x] 6. Import CSV Desjardins
- [x] 7. PWA, déploiement Vercel, installation sur iPhone
- [ ] 8. Sauvegarde JSON

## Lancer le projet en local (Windows)

Prérequis : [Node.js](https://nodejs.org) 20 ou plus récent, et Git.

```powershell
git clone <url-du-depot> mallet
cd mallet
npm install
```

Il faut ensuite choisir avec quoi l'app se connecte : les émulateurs (sans compte) ou ton vrai projet Firebase.

### Option A : avec les émulateurs Firebase (sans compte, données de test)

Les émulateurs font tourner Firestore et la connexion Google sur ton PC. Ils demandent Java 11 ou plus récent (`java -version` pour vérifier).

1. Crée le fichier `.env.local` à la racine avec une seule ligne :
   ```
   VITE_USE_EMULATORS=true
   ```
2. Dans un premier terminal :
   ```powershell
   npm run emulateurs
   ```
3. Dans un second terminal :
   ```powershell
   npm run dev
   ```
4. Ouvre http://localhost:5173 et clique sur « Continuer avec Google ». L'émulateur affiche une fausse page Google : clique sur « Add new account » puis « Auto-generate user information ».

L'interface des émulateurs (http://localhost:4000) permet de voir les documents créés. Les données disparaissent quand tu arrêtes les émulateurs.

### Option B : avec ton projet Firebase

Suis d'abord la section suivante pour créer le projet, puis :

```powershell
copy .env.example .env.local
```

Remplis `.env.local` avec les valeurs de ton projet (laisse `VITE_USE_EMULATORS=false`), puis lance `npm run dev`.

## Créer le projet Firebase (gratuit)

1. Va sur https://console.firebase.google.com et clique sur **Créer un projet**. Google Analytics n'est pas nécessaire.
2. **Firestore :** menu **Build → Firestore Database → Créer une base de données**. Choisis la région `northamerica-northeast1` (Montréal) et démarre en **mode production**.
3. **Connexion Google :** **Build → Authentication → Commencer → Sign-in method → Google → Activer**. Choisis ton adresse comme e-mail d'assistance.
4. **Application web :** **⚙️ Paramètres du projet → Vos applications → icône `</>`**. Donne-lui le nom « Mallet » (pas besoin de Firebase Hosting). Copie les valeurs de `firebaseConfig` dans `.env.local` :

   | Champ de `firebaseConfig` | Variable de `.env.local` |
   |---|---|
   | `apiKey` | `VITE_FIREBASE_API_KEY` |
   | `authDomain` | `VITE_FIREBASE_AUTH_DOMAIN` |
   | `projectId` | `VITE_FIREBASE_PROJECT_ID` |
   | `storageBucket` | `VITE_FIREBASE_STORAGE_BUCKET` |
   | `messagingSenderId` | `VITE_FIREBASE_MESSAGING_SENDER_ID` |
   | `appId` | `VITE_FIREBASE_APP_ID` |

5. Déploie les règles de sécurité (section suivante).

Le plan gratuit Spark suffit largement (50 000 lectures et 20 000 écritures par jour) et ne demande pas de carte de crédit.

> Ces clés ne sont pas des secrets : elles se retrouvent dans le JavaScript envoyé au navigateur, c'est normal avec Firebase. Ce sont les règles Firestore qui protègent tes données. On garde quand même `.env.local` hors de Git.

## Règles de sécurité Firestore

Le fichier [`firestore.rules`](firestore.rules) n'autorise un utilisateur connecté qu'à lire et écrire sous `users/{son uid}/…`. Tout le reste est refusé. Il vérifie aussi la forme des transactions : montant entier positif, date valide, compte connu.

**Méthode 1 (la plus simple) :** dans la console, ouvre **Firestore Database → Règles**, colle le contenu de `firestore.rules`, puis clique sur **Publier**.

**Méthode 2 (en ligne de commande) :** `firebase-tools` est déjà installé dans le projet.

```powershell
npx firebase login
npx firebase deploy --only firestore:rules --project ton-id-de-projet
```

Republie les règles chaque fois que `firestore.rules` change.

## Tests

```powershell
npm test
```

Les tests unitaires (Vitest) couvrent les calculs, dans `src/domain/*.test.ts`.

## Structure du code

```
src/
├─ domain/        logique pure, sans React ni Firebase : montants, dates, totaux (testée)
├─ data/          seul endroit qui parle à Firebase : init, connexion, données de départ, repositories/
├─ hooks/         état React : utilisateur connecté, catégories, transactions du mois
├─ components/    ui/ (éléments génériques), transactions/, layout/
├─ pages/         un fichier par écran
└─ lib/           mise en forme (1 234,56 $, dates en français), préférences de l'appareil
```

Toutes les données d'un utilisateur sont dans `users/{uid}/` : `transactions`, `categories`, `parametres/general`, puis `depensesFixes`, `prets` (personnes), `pretsMouvements` (prêts et remboursements), `objectifs`, `objectifsVersements` et `reglesImport`.

## Déployer sur Vercel (gratuit)

Il faut avoir créé le projet Firebase et publié les règles (sections plus haut).

1. **Relie la connexion à ton projet.** Dans [`vercel.json`](vercel.json), remplace `TON-PROJET` par ton `projectId`, puis envoie le changement :
   ```powershell
   git commit -am "Configuration Vercel"
   git push
   ```
2. **Importe le dépôt.** Sur https://vercel.com, connecte-toi avec GitHub, puis **Add New → Project** et choisis `mallet`. Vercel reconnaît Vite tout seul.
3. **Ajoute les variables.** Avant de cliquer sur **Deploy**, ouvre **Environment Variables** et colle le contenu de ton `.env.local` (les six variables `VITE_FIREBASE_…`). N'ajoute pas `VITE_USE_EMULATORS`.
4. Clique sur **Deploy**. S'il manque quelque chose, le déploiement s'arrête et le message dit quoi corriger.
5. **Autorise l'adresse de l'app.** Note ton domaine, par exemple `mallet-abc.vercel.app`, puis :
   - Firebase : **Authentication → Settings → Authorized domains → Add domain**, et colle `mallet-abc.vercel.app`.
   - Google Cloud : https://console.cloud.google.com/apis/credentials, choisis ton projet, ouvre **Web client (auto created by Google Service)** et ajoute `https://mallet-abc.vercel.app/__/auth/handler` dans **URI de redirection autorisés**.

   Google peut prendre quelques minutes avant d'accepter la nouvelle adresse.

Ensuite, chaque `git push` sur `main` met l'app à jour. Utilise toujours l'adresse principale : la connexion Google est refusée sur les adresses de prévisualisation de Vercel.

Si tu changes une variable, relance un déploiement (**Deployments → ⋯ → Redeploy**).

## Installer sur l'iPhone

1. Ouvre l'adresse de l'app dans **Safari**.
2. Touche **Partager** (le carré avec une flèche), puis **Sur l'écran d'accueil**, puis **Ajouter**.
3. Ouvre Mallet depuis l'écran d'accueil et connecte-toi. Il faut se connecter même si tu l'étais dans Safari : iOS sépare les deux.

Ouvre l'app une première fois avec du réseau. Elle marche ensuite hors ligne, et envoie tes changements au retour du réseau. Quand une nouvelle version est en ligne, un message propose de recharger.

### Tester la version installable sur le PC

Le mode hors ligne n'existe que dans la version de production :

```powershell
npm run build
```
```powershell
npm run preview
```

Ouvre http://localhost:4173.

## Confidentialité

Aucun relevé bancaire ni aucune donnée personnelle ne doit aller dans le dépôt Git : `.gitignore` exclut `.env*`, `*.csv` et les fichiers de sauvegarde `mallet-sauvegarde-*.json`.
