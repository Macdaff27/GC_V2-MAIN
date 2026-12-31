# GC_V2 — Gestion Clientes

**Version du dépôt** : `package.json` `0.0.1` • Android `1.0` (`versionCode 1`, `applicationId "com.monprojet"`)  
**Statut** : Application locale offline-first (Android / iOS) • SQLite local • UI « cards-only »

## Objectif
Application mobile React Native pour gérer les commandes clientes d'une boutique de robes. **Toutes les informations sont visibles sur la carte** d'une cliente — **aucune page de détail ni navigation**.

## Fonctionnalités implémentées
- CRUD clientes, téléphones et frais (validation basique dans `useClientActions`)
- Statut : **en cours** (`0`) / **terminée** (`1`) avec codes couleur (jaune / vert)
- **Double base SQLite** : **Actives** (`monprojet.db`) et **Archives** (`monprojet_archive.db`), avec transfert **Archiver / Désarchiver** (vérification d'unicité `nom` / `page` et rollback en cas d'échec de suppression source)
- Recherche (nom, page, note), filtres par statut et tri croissant/décroissant par numéro de page
- Statistiques temps réel (Total / En cours / Terminées)
- Export / Import JSON (préserve `dateAjout` ; import en mode remplacement complet avec confirmation et rafraîchissement automatique de la liste)
- Thème clair/sombre (automatique via le système ou manuel)
- Connexions SQLite uniques gérées par `App.tsx` et partagées avec `useClientActions`
- Tests Jest avec mocks natifs (`jest.setup.js`)

## Stack technologique
- **React Native `0.81.4`** / **React `19.1.0`** / **TypeScript `5.8.3`**
- **New Architecture** et **Hermes** activés (`android/gradle.properties`)
- **SQLite** : `react-native-quick-sqlite` (`^8.2.7`)
- **Fichiers** : `react-native-fs` (`^2.20.0`)
- **Sélecteur de documents** : `@react-native-documents/picker` (`^10.1.7`)
- **Sélecteur de date** : `@react-native-community/datetimepicker` (`^8.5.0`)
- **Safe Area** : `react-native-safe-area-context` (`^5.5.2`)

## Installation, vérifications & build
```bash
npm install

# Vérifications qualité
npx tsc --noEmit
npm run lint
npm test -- --watchAll=false

# Lancer en développement
npx react-native run-android
# iOS (sur macOS)
cd ios && pod install && cd .. && npx react-native run-ios

# Build APK release
cd android && ./gradlew assembleRelease
# ou
npx react-native build-android --mode=release
```

> **Note release Android** : dans [`android/app/build.gradle`](android/app/build.gradle), le build `release` est actuellement signé avec `debug.keystore` et `enableProguardInReleaseBuilds` est à `false`. Pour une distribution en production, configurez votre propre keystore de release.

> **Note export JSON (Android 10+)** : `useClientData.ts` écrit directement dans `RNFS.DownloadDirectoryPath` sans passer par MediaStore/SAF, ce qui peut être restreint par le Scoped Storage selon la version d'Android.

## Architecture
```text
App.tsx                     # Orchestrateur principal (370 lignes) : état, 2 connexions SQLite, rendu
AppText.tsx                 # Wrapper Text unifié (police monospace)
jest.setup.js               # Mocks Jest des modules natifs (SQLite, FS, Picker, DateTimePicker, SafeArea)
__tests__/App.test.tsx      # Test de rendu vérifiant l'ouverture unique des bases et l'absence de boucle

src/
  ├─ components/            # 5 composants UI
  │   ├─ AppControls.tsx    # Sélecteur de base, recherche, export/import, stats, thème, tri
  │   ├─ ClientCard.tsx     # Carte cliente mémoïsée (React.memo)
  │   ├─ ClientFormModal.tsx# Modal plein écran création / édition (frais, téléphones, date)
  │   ├─ FloatingActionButton.tsx # Bouton flottant d'ajout (+)
  │   └─ Stats.tsx          # Compteurs et filtres par statut
  │
  ├─ hooks/                 # 8 hooks (6 actifs + 2 préparés)
  │   ├─ useAppState.ts     # État global + thème (mémoïsé)
  │   ├─ useClientActions.ts# CRUD + transfert archive/désarchive avec rollback
  │   ├─ useClientData.ts   # Export / Import JSON + rafraîchissement via onLoadClients
  │   ├─ useClientFilters.ts# Recherche + filtres + compteurs + tri
  │   ├─ useDatabase.ts     # Gestion d'une connexion SQLite unique + assertNoDuplicate
  │   ├─ useSmartScroll.ts  # Scroll différé / restauration d'offset
  │   ├─ useErrorHandler.ts # (préparé, non branché)
  │   └─ useStableCallbacks.ts # (préparé, non branché)
  │
  ├─ types/                 # Types domaine (index.ts) et utilitaires (utils.ts)
  ├─ utils/
  │   ├─ format.ts          # Actif : dates, montants, statuts, normalisation JSON, nom d'export
  │   ├─ validation.ts      # (préparé, non branché)
  │   └─ logger.ts          # (préparé, non branché)
  ├─ constants/             # colors.ts, dimensions.ts (préparés, non branchés)
  ├─ i18n/                  # index.ts FR/EN/AR (préparé, non branché)
  └─ config/                # bundle.ts (documentation/config non branchée)
```

## Schéma SQL
Appliqué à l'identique sur les deux bases locales (`monprojet.db` et `monprojet_archive.db`), avec `PRAGMA foreign_keys = ON` :

```sql
CREATE TABLE IF NOT EXISTS clients (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nom TEXT NOT NULL UNIQUE,
  page INTEGER NOT NULL UNIQUE,
  note TEXT,
  montant_total REAL NOT NULL DEFAULT 0,
  montant_restant REAL NOT NULL DEFAULT 0,
  date_ajout TEXT NOT NULL, -- JJ/MM/AAAA
  statut INTEGER NOT NULL DEFAULT 0 CHECK (statut IN (0, 1)) -- 0 en cours, 1 terminée
);
CREATE TABLE IF NOT EXISTS frais (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  client_id INTEGER NOT NULL,
  type TEXT NOT NULL,
  montant REAL NOT NULL DEFAULT 0,
  FOREIGN KEY (client_id) REFERENCES clients(id) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS telephones (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  client_id INTEGER NOT NULL,
  numero TEXT NOT NULL,
  FOREIGN KEY (client_id) REFERENCES clients(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_frais_client ON frais(client_id);
CREATE INDEX IF NOT EXISTS idx_tel_client ON telephones(client_id);
```

## Schéma entité-relation (ER)

### En image
![Schéma ER](er_diagram.png)

### En Mermaid
```mermaid
erDiagram
    clients ||--o{ frais : a
    clients ||--o{ telephones : a

    clients {
        int id PK
        string nom "Nom de la cliente (UNIQUE)"
        int page "Numéro de page (UNIQUE)"
        string note
        real montant_total
        real montant_restant
        string date_ajout "JJ/MM/AAAA"
        int statut "0=En cours, 1=Terminée"
    }

    frais {
        int id PK
        int client_id FK "Référence au client (ON DELETE CASCADE)"
        string type
        real montant
    }

    telephones {
        int id PK
        int client_id FK "Référence au client (ON DELETE CASCADE)"
        string numero
    }
```

## Import / Export JSON
- **Export** : `exportedAt`, `total`, `clients[]` (conserve `dateAjout`)
- **Import** : accepte un tableau direct, `{ clients }`, `{ clientes }`, `{ results }`, `{ data }` ou `{ data: { items } }`
- **Mode remplacement complet** : l'import demande confirmation, vide la base active, réinsère les enregistrements valides puis recharge la liste affichée

## Vérification rapide
1. Ajouter une cliente → visible immédiatement dans la liste
2. Basculer son statut → couleur de carte change (jaune ↔ vert)
3. Archiver / désarchiver → déplacée entre `monprojet.db` et `monprojet_archive.db` sans doublon
4. Exporter → le JSON contient `dateAjout` d'origine
5. Importer → confirmation, remplacement complet, dates respectées et liste rafraîchie

---

© Boutique — usage interne
