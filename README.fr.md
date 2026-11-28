# 📦 MudanzaFlow

[![🇪🇸 Español](https://img.shields.io/badge/%F0%9F%87%AA%F0%9F%87%B8%20Espa%C3%B1ol-475569?style=for-the-badge)](./README.md)
[![🇬🇧 English](https://img.shields.io/badge/%F0%9F%87%AC%F0%9F%87%A7%20English-475569?style=for-the-badge)](./README.en.md)
[![🇫🇷 Français](https://img.shields.io/badge/%F0%9F%87%AB%F0%9F%87%B7%20Fran%C3%A7ais-4F46E5?style=for-the-badge)](./README.fr.md)

[![Node.js](https://img.shields.io/badge/Node.js-%3E%3D18-339933?logo=node.js&logoColor=white)](https://nodejs.org/)
[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=000)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)](https://vite.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Express](https://img.shields.io/badge/Express-5-000000?logo=express&logoColor=white)](https://expressjs.com/)
[![Licence : MIT](https://img.shields.io/badge/Licence-MIT-indigo.svg)](#licence)

**MudanzaFlow** est une application web auto-hébergée conçue pour planifier et suivre chaque détail d'un déménagement : achats par pièce, budget mensuel et comparateurs techniques d'électroménager (réfrigérateurs, lave-linge, sèche-linge et lave-vaisselle) dans une seule interface claire, rapide et dotée d'un mode sombre.

---

## ✨ Fonctionnalités Principales

### 1. 🛒 Suivi des Achats par Pièce
- **Organisation par pièce sans défilement horizontal :** Salon, Cuisine, Chambre, Salle de bain, Bureau, Sous-sol, Entrée, Terrasse, Extérieur et Général.
- **Trois vues interchangeables :** Cartes, Tableau et **Tableau Kanban** regroupé par statut (`En attente` → `Dans le panier` → `Acheté` → `En cours de livraison` → `Reçu`).
- **Priorités Jour 1 :** identifiez l'indispensable grâce à un indicateur visuel mis en avant.
- **Indicateurs financiers en temps réel :** budget alloué, dépenses réelles, reste estimé, avancement global et progression par pièce.
- **Export en Facture PDF :** génère un rapport PDF propre regroupant tous les articles par statut.

### 2. 📅 Budget Mensuel de Déménagement
- Planifiez sur plusieurs mois (caution, utilitaire, travaux, abonnements, mobilier, électroménager, cartons, nettoyage…).
- Gestion CRUD complète des mois et dépenses avec bascule en 1 clic entre **Prévu** et **Payé**.
- Indicateurs d'écart, solde restant et alertes automatiques lorsque les dépenses prévues dépassent le plafond mensuel.

### 3. ⚡ Comparateurs Techniques d'Électroménager
Quatre comparateurs dédiés intégrés dans la barre supérieure, chacun avec persistance indépendante sur le serveur et sauvegarde de secours dans `localStorage` :

| Comparateur | Critères principaux | Bonus inclus |
|---|---|---|
| **❄️ Réfrigérateurs (`FrigoCompare Pro`)** | 43 modèles de base, prix, classe énergétique, consommation annuelle (kWh), bruit (dB), volume total/frigo/congélateur, dimensions | Glossaire interactif (*Système de froid*, *Tiroirs*, *Options*) et liens vers des boutiques en Espagne |
| **🫧 Lave-linge (`LavaCompare Pro`)** | Capacité (kg), essorage (tr/min), bruit (dB), énergie (kWh/100 cycles), eau par cycle (L), dimensions | Glossaire (*Moteur & Technologie*, *Programmes*, *Options*) et estimation annuelle (220 cycles/an) |
| **🌬️ Sèche-linge (`SecaCompare Pro`)** | Capacité (kg), bruit (dB), consommation annuelle (kWh/an), classes `A+++`–`E`, dimensions | Glossaire (*Pompe à chaleur*, *Capteurs*, *Options*) |
| **🍽️ Lave-vaisselle (`LavaVajillas Pro`)** | Couverts, bruit (dB), énergie (kWh/100 cycles), eau par cycle (L), dimensions | Glossaire (*Séchage & Technologie*, *Paniers & Programmes*, *Options*) et estimation annuelle (280 cycles/an) |

Tous les comparateurs incluent :
- **Simulateur de tarif électrique (€/kWh)** calculant le coût annuel d'électricité et le **coût total sur 5 ans**.
- **Note technique sur 100** et badge **★ Top P/C** (meilleur rapport qualité/prix), ainsi que des badges automatiques sur la meilleure valeur de chaque critère.
- **Filtres combinables** par recherche texte, marque, classe énergétique, hauteur, largeur, profondeur et prix renseigné.
- **Vue Tableau comparatif** (colonne fixe) et **Vue Cartes**, édition du prix en ligne, masquage/restauration des modèles et formulaire pour ajouter vos propres modèles.
- **Bouton « Choisir pour les Achats » :** transfère le modèle retenu (nom, prix, boutique, URL et caractéristiques) directement dans votre liste d'achats MudanzaFlow.

### 4. 🌙 Design, Confidentialité et Sauvegardes
- **Mode sombre et clair** synchronisé sur toutes les vues.
- **100 % local et privé :** toutes les données sont stockées localement sur disque dans `data/mudanza_data.json` (aucun compte ni service externe) avec sauvegarde automatique dans `localStorage`.
- **Explorateur d'API intégré** et export/import complet de sauvegardes au format JSON.

---

## 📋 Prérequis

- [Node.js](https://nodejs.org/) **v18 ou supérieur** (inclut `npm`).

---

## 🚀 Démarrage Rapide Automatique

Le projet inclut un lanceur automatique (`scripts/start.js`) qui :
1. Vérifie toutes les dépendances du serveur et du frontend et **installe automatiquement** celles qui manquent.
2. Vérifie si `frontend/dist` existe ou si le code source a été modifié, puis **compile automatiquement** le frontend.
3. Démarre le serveur web sur `http://localhost:3001` et ouvre l'application dans votre navigateur.

```bash
# 1. Clonez le dépôt
git clone https://github.com/ddomene/mudanza-flow.git
cd mudanza-flow

# 2. Lancez l'application automatiquement
npm start
```

Des lanceurs directs sont également fournis pour Windows :
- **Double-clic :** exécutez `iniciar.bat`
- **PowerShell :** `.\iniciar.ps1`

### Options CLI du lanceur automatique

```bash
node scripts/start.js --no-open      # Démarre sans ouvrir le navigateur
node scripts/start.js --rebuild      # Force la recompilation du frontend
node scripts/start.js --check-only   # Vérifie/installe les dépendances et compile uniquement
PORT=3005 npm start                  # Utilise un port différent de 3001
```

### Mode Développement (hot-reload)

Pour modifier l'interface React avec rechargement à chaud :

```bash
# Terminal 1 — API Backend sur http://localhost:3001
npm run server

# Terminal 2 — Frontend Vite sur http://localhost:5173 (avec proxy vers /api)
npm run dev:frontend
```

---

## 📡 API REST

Le backend Express expose les endpoints suivants sur `http://localhost:3001` :

| Méthode | Endpoint | Description |
|---|---|---|
| `GET` | `/api/health` | État du serveur et horodatage |
| `GET` | `/api/items` | Liste des achats avec filtres (`?room=&priority=&status=&search=`) |
| `POST` | `/api/items` | Créer un nouvel article d'achat |
| `PUT` | `/api/items/:id` | Modifier un article existant |
| `PATCH` | `/api/items/:id/status` | Mettre à jour le statut et/ou le prix réel d'un article |
| `DELETE` | `/api/items/:id` | Supprimer un article |
| `POST` | `/api/items/seed-templates` | Ajouter un modèle rapide d'indispensables de déménagement |
| `GET` | `/api/stats` | Indicateurs financiers globaux et d'avancement |
| `PUT` | `/api/budget` | Mettre à jour le budget global d'achats |
| `GET` | `/api/monthly-data` | Mois, dépenses mensuelles et bilans calculés |
| `POST` | `/api/monthly-budgets` | Créer ou modifier le budget d'un mois |
| `DELETE` | `/api/monthly-budgets/:month` | Supprimer un mois et ses dépenses associées |
| `POST` | `/api/monthly-expenses` | Ajouter une dépense mensuelle |
| `PUT` | `/api/monthly-expenses/:id` | Modifier une dépense mensuelle |
| `PATCH` | `/api/monthly-expenses/:id/status` | Basculer le statut `paid` / `planned` |
| `DELETE` | `/api/monthly-expenses/:id` | Supprimer une dépense mensuelle |
| `GET` | `/api/fridges` | Récupérer le catalogue et les paramètres du comparateur de réfrigérateurs |
| `PUT` | `/api/fridges` | Enregistrer l'état du comparateur de réfrigérateurs |
| `GET` | `/api/appliances/:category` | Récupérer le comparateur par catégorie (`washers`, `dryers`, `dishwashers`) |
| `PUT` | `/api/appliances/:category` | Enregistrer l'état d'une catégorie d'électroménager |
| `GET` | `/api/export` | Télécharger une sauvegarde complète en JSON |
| `POST` | `/api/import` | Restaurer une sauvegarde depuis un fichier JSON |

---

## 📁 Structure du Projet

```text
mudanza-flow/
├── data/
│   └── mudanza_data.json                  # Base de données locale sur disque (créée automatiquement)
├── frontend/                              # Application cliente React 19 + Vite 8 + Tailwind CSS
│   ├── src/
│   │   ├── components/
│   │   │   ├── Navbar.jsx                 # En-tête fixe avec vues principales et comparateurs
│   │   │   ├── RoomFilter.jsx             # Filtre des pièces multi-lignes sans défilement latéral
│   │   │   ├── StatsCards.jsx             # Cartes KPI financières des achats
│   │   │   ├── ItemCard.jsx               # Cartes d'articles
│   │   │   ├── ItemModal.jsx              # Modale CRUD d'articles
│   │   │   ├── KanbanBoard.jsx            # Tableau Kanban par statut
│   │   │   ├── BudgetModal.jsx            # Configuration du budget global
│   │   │   ├── MonthlyBudgetView.jsx      # Tableau de bord des dépenses et du budget mensuel
│   │   │   ├── MonthlyExpenseModal.jsx    # Modale CRUD des dépenses mensuelles
│   │   │   ├── MonthBudgetConfigModal.jsx # Modale de configuration des mois
│   │   │   ├── FridgeComparatorView.jsx   # Comparateur de réfrigérateurs (FrigoCompare Pro)
│   │   │   ├── ApplianceComparatorView.jsx# Comparateur réutilisable (Lave-linge, Sèche-linge, Lave-vaisselle)
│   │   │   └── ApiExplorerModal.jsx       # Explorateur interactif des endpoints REST
│   │   ├── constants/options.js           # Pièces, priorités, statuts et conseils
│   │   ├── data/
│   │   │   ├── fridgesData.js             # 43 modèles de réfrigérateurs et glossaire technique
│   │   │   └── appliancesData.js          # Catalogues initiaux et glossaires (lave-linge, sèche-linge, lave-vaisselle)
│   │   ├── services/api.js                # Client REST avec repli automatique sur localStorage
│   │   ├── utils/
│   │   │   ├── pdfExport.js               # Générateur de facture PDF (jsPDF)
│   │   │   └── safeUrl.js                 # Validation sécurisée des liens externes (http/https)
│   │   └── App.jsx                        # Orchestrateur principal
│   └── package.json
├── scripts/
│   └── start.js                           # Vérificateur de dépendances, compilateur et lanceur automatique
├── server.js                              # Serveur Express et API REST complète
├── iniciar.bat                            # Lanceur double-clic pour Windows
├── iniciar.ps1                            # Lanceur pour PowerShell
├── package.json
├── LICENSE
├── README.md                              # Documentation en espagnol
├── README.en.md                           # Documentation en anglais
└── README.fr.md                           # Documentation en français
```

---

## 🛠️ Stack Technique

- **Frontend :** React 19, Vite 8, Tailwind CSS 3, Lucide Icons, jsPDF + jspdf-autotable, canvas-confetti
- **Backend :** Node.js, Express 5, CORS, persistance locale en JSON
- **Qualité du code :** Oxlint

---

## 🔒 Données, Sécurité et Publication sur GitHub

- Le fichier `.gitignore` exclut automatiquement `node_modules/`, `frontend/dist/` et `data/*.json` (y compris les sauvegardes) afin d'éviter de publier accidentellement des données personnelles.
- Par sécurité, le serveur écoute uniquement sur `127.0.0.1` (accès local). Si vous avez besoin d'y accéder depuis un autre appareil de votre réseau local, démarrez-le avec `HOST=0.0.0.0 npm start`.
- Si vous supprimez `data/mudanza_data.json`, le serveur recrée automatiquement une base vide au démarrage suivant.

---

## 📄 Licence

Distribué sous licence **MIT**. N'hésitez pas à l'utiliser, l'adapter et l'améliorer pour votre propre déménagement.
