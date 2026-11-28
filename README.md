# Lune Mobile — Application native iOS & Android (Expo / React Native)

Application mobile native de suivi de cycle menstruel synchronisée en temps réel pour un couple, connectée directement à l'API sécurisée du projet web **[suivi](../suivi)** (base MySQL Laragon en local ou serveur HTTPS en ligne).

---

## Fonctionnalités natives incluses

- **Sécurité native** : token de session Bearer stocké dans le trousseau chiffré du téléphone (`expo-secure-store` — Keychain iOS / Keystore Android), révocation multi-appareils, notes chiffrées côté serveur en AES-256-GCM.
- **Deux rôles stricts** : Partenaire principale (édition complète) & Partenaire / Copain (lecture seule).
- **Appairage par code 6 caractères** + copie en 1 clic (`expo-clipboard`).
- **Calendrier mensuel fluide avec retours haptiques** (`expo-haptics`) : jours de règles corail (3 intensités), prédictions en pointillés, icône flamme 🔥 pour les rapports, point discret pour notes/symptômes.
- **Bandeau de résumé** : jour du cycle, phase estimée, compte à rebours, barre de cycle et indications du jour.
- **Bottom sheet natif** : saisie fluide pour la partenaire principale, consultation claire en lecture seule pour le partenaire.
- **Synchronisation en direct** : actualisation automatique toutes les 4 secondes + au retour premier plan (`AppState`) + *Pull-to-Refresh*.
- **Mode Démo hors ligne** intégré pour tester immédiatement les deux vues sur téléphone.

---

## Tester sur votre téléphone en 30 secondes (Expo Go)

### 1. Démarrer le serveur backend (`suivi`) sur votre Wi-Fi local
Dans le dossier `C:\Users\noahd\Documents\suivi` (avec MySQL démarré dans Laragon) :

```bash
npx next dev -H 0.0.0.0 -p 3000
```

> L'option `-H 0.0.0.0` permet à votre iPhone ou Android connecté au même Wi-Fi d'accéder au serveur local.

### 2. Lancer l'application mobile (`suivi-mobile`)
Dans ce dossier (`C:\Users\noahd\Documents\suivi-mobile`) :

```bash
npm start
```

1. Installez **Expo Go** (gratuit) sur votre iPhone (App Store) ou Android (Play Store).
2. Scannez le **QR Code** affiché dans le terminal.
3. L'app détecte **automatiquement** l'IP locale de votre PC (`http://<IP-PC>:3000`) et se connecte à votre base Laragon !

---

## Connecter à votre serveur en ligne (Railway / Render / Alwaysdata)

Une fois le backend `suivi` déployé en HTTPS (voir `suivi/DEPLOY.md`) :

1. Créez un fichier `.env` dans `suivi-mobile` à partir de `.env.example` :
   ```env
   EXPO_PUBLIC_API_URL=https://votre-serveur-lune.up.railway.app
   ```
2. Ou modifiez directement l'adresse du serveur depuis l'écran de connexion ou l'onglet **Couple → Serveur API connecté**.

---

## Générer un APK Android installable directement (sans Play Store)

Le fichier `eas.json` est déjà configuré pour **Expo Application Services (EAS Build)** :

```bash
npm install -g eas-cli
eas login
eas build --platform android --profile preview
```

À la fin du build (gratuit sur le plan Free d'Expo), vous recevez un lien/QR Code pour installer directement l'APK **Lune** sur votre téléphone Android. Pour iOS, lancez `eas build --platform ios --profile production` (compte Apple Developer requis).
