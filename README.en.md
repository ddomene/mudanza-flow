# 📦 MudanzaFlow

[![🇪🇸 Español](https://img.shields.io/badge/%F0%9F%87%AA%F0%9F%87%B8%20Espa%C3%B1ol-475569?style=for-the-badge)](./README.md)
[![🇬🇧 English](https://img.shields.io/badge/%F0%9F%87%AC%F0%9F%87%A7%20English-4F46E5?style=for-the-badge)](./README.en.md)
[![🇫🇷 Français](https://img.shields.io/badge/%F0%9F%87%AB%F0%9F%87%B7%20Fran%C3%A7ais-475569?style=for-the-badge)](./README.fr.md)

[![Node.js](https://img.shields.io/badge/Node.js-%3E%3D18-339933?logo=node.js&logoColor=white)](https://nodejs.org/)
[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=000)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)](https://vite.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Express](https://img.shields.io/badge/Express-5-000000?logo=express&logoColor=white)](https://expressjs.com/)
[![License: MIT](https://img.shields.io/badge/License-MIT-indigo.svg)](#license)

**MudanzaFlow** is a self-hosted web application to plan and track every detail of a home move: room-by-room purchases, monthly budgets, and technical home-appliance comparators (refrigerators, washing machines, dryers, and dishwashers) in a single clean, fast interface with dark mode.

---

## ✨ Key Features

### 1. 🛒 Room-by-Room Shopping Tracker
- **Multi-row room organization with no horizontal scrolling:** Living Room, Kitchen, Bedroom, Bathroom, Office, Basement, Entryway, Terrace, Exterior, and General.
- **Three switchable views:** Cards, Table, and a **Kanban Board** grouped by status (`Pending` → `In Cart` → `Purchased` → `Shipped` → `Received`).
- **Day-1 Priorities:** highlight essential items with a prominent visual indicator.
- **Real-time financial KPIs:** total budget, actual spent, estimated pending, overall progress, and per-room breakdown.
- **PDF Invoice Export:** generates a clean PDF report grouping all items by status.

### 2. 📅 Monthly Moving Budget
- Plan across multiple months (deposit, moving van, renovations, utilities, furniture, appliances, packing, cleaning…).
- Full CRUD for months and expenses with a 1-click toggle between **Planned** and **Paid**.
- Variance metrics, remaining balance, and automatic alerts when planned expenses exceed the monthly limit.

### 3. ⚡ Technical Home Appliance Comparators
Four dedicated comparators built into the top navigation bar, each with independent server persistence and automatic `localStorage` fallback:

| Comparator | Key Metrics | Included Extras |
|---|---|---|
| **❄️ Refrigerators (`FrigoCompare Pro`)** | 43 base models, price, energy class, annual consumption (kWh), noise (dB), total/fridge/freezer capacity, dimensions | Interactive glossary (*Cooling System*, *Drawers*, *Extras*) and links to stores in Spain |
| **🫧 Washing Machines (`LavaCompare Pro`)** | Capacity (kg), spin speed (rpm), noise (dB), energy (kWh/100 cycles), water per cycle (L), dimensions | Glossary (*Motor & Tech*, *Programs*, *Extras*) and annual estimate (220 cycles/year) |
| **🌬️ Dryers (`SecaCompare Pro`)** | Capacity (kg), noise (dB), annual consumption (kWh/year), classes `A+++`–`E`, dimensions | Glossary (*Heat Pump*, *Sensors*, *Extras*) |
| **🍽️ Dishwashers (`LavaVajillas Pro`)** | Place settings, noise (dB), energy (kWh/100 cycles), water per cycle (L), dimensions | Glossary (*Drying & Tech*, *Racks & Programs*, *Extras*) and annual estimate (280 cycles/year) |

Every comparator includes:
- **Electricity rate simulator (€/kWh)** calculating annual electricity cost and **5-year total cost of ownership**.
- **Technical score out of 100** and **★ Top P/C** badge (best price-to-quality ratio), plus automatic *Best* badges for every metric.
- **Combinable filters** by search query, brand, energy class, height, width, depth, and known price.
- **Comparison Table view** (sticky first column) and **Cards view**, inline price editing, model hiding/restoring, and a form to add custom models.
- **“Choose for Shopping” button:** sends the selected appliance (name, price, store, URL, and specs) directly into your MudanzaFlow shopping list.

### 4. 🌙 Design, Privacy & Backups
- **Light and dark mode** synchronized across all views.
- **100% local and private:** all data is saved locally on disk in `data/mudanza_data.json` (no accounts or external services) with automatic `localStorage` fallback.
- **Built-in API Explorer** and full JSON backup export/import.

---

## 📋 Prerequisites

- [Node.js](https://nodejs.org/) **v18 or higher** (includes `npm`).

---

## 🚀 Automatic Quick Start

The project includes an automatic launcher (`scripts/start.js`) that:
1. Checks all backend and frontend libraries and **automatically installs** any missing packages.
2. Checks whether `frontend/dist` exists or if source files changed, and **automatically builds** the frontend.
3. Starts the web server on `http://localhost:3001` and opens the app in your browser.

```bash
# 1. Clone the repository
git clone https://github.com/ddomene/mudanza-flow.git
cd mudanza-flow

# 2. Launch automatically
npm start
```

Direct launchers are also included for Windows:
- **Double-click:** run `iniciar.bat`
- **PowerShell:** `.\iniciar.ps1`

### Automatic Launcher CLI Options

```bash
node scripts/start.js --no-open      # Start without opening the browser
node scripts/start.js --rebuild      # Force a frontend rebuild
node scripts/start.js --check-only   # Only check/install dependencies and build
PORT=3005 npm start                  # Use a custom port instead of 3001
```

### Development Mode (hot-reload)

To develop the React UI with live hot-reload:

```bash
# Terminal 1 — Backend API on http://localhost:3001
npm run server

# Terminal 2 — Vite frontend on http://localhost:5173 (proxied to /api)
npm run dev:frontend
```

---

## 📡 REST API

The Express backend exposes the following endpoints on `http://localhost:3001`:

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/health` | Server health status and timestamp |
| `GET` | `/api/items` | List shopping items with filters (`?room=&priority=&status=&search=`) |
| `POST` | `/api/items` | Create a new shopping item |
| `PUT` | `/api/items/:id` | Update an existing shopping item |
| `PATCH` | `/api/items/:id/status` | Update status and/or actual price of an item |
| `DELETE` | `/api/items/:id` | Delete a shopping item |
| `POST` | `/api/items/seed-templates` | Add quick starter moving essentials |
| `GET` | `/api/stats` | Global financial and progress metrics |
| `PUT` | `/api/budget` | Update the overall shopping budget |
| `GET` | `/api/monthly-data` | Months, monthly expenses, and calculated balances |
| `POST` | `/api/monthly-budgets` | Create or update a month's budget |
| `DELETE` | `/api/monthly-budgets/:month` | Delete a month and its associated expenses |
| `POST` | `/api/monthly-expenses` | Add a monthly expense |
| `PUT` | `/api/monthly-expenses/:id` | Update a monthly expense |
| `PATCH` | `/api/monthly-expenses/:id/status` | Toggle `paid` / `planned` status |
| `DELETE` | `/api/monthly-expenses/:id` | Delete a monthly expense |
| `GET` | `/api/fridges` | Fetch saved refrigerator comparator catalog & settings |
| `PUT` | `/api/fridges` | Save refrigerator comparator state |
| `GET` | `/api/appliances/:category` | Fetch comparator by category (`washers`, `dryers`, `dishwashers`) |
| `PUT` | `/api/appliances/:category` | Save state for an appliance category |
| `GET` | `/api/export` | Download a full JSON backup |
| `POST` | `/api/import` | Restore a backup from JSON |

---

## 📁 Project Structure

```text
mudanza-flow/
├── data/
│   └── mudanza_data.json                  # Local JSON database on disk (created automatically)
├── frontend/                              # React 19 + Vite 8 + Tailwind CSS client app
│   ├── src/
│   │   ├── components/
│   │   │   ├── Navbar.jsx                 # Sticky header with core views and appliance comparators
│   │   │   ├── RoomFilter.jsx             # Multi-row room filter without horizontal scroll
│   │   │   ├── StatsCards.jsx             # Financial shopping KPI cards
│   │   │   ├── ItemCard.jsx               # Shopping item cards
│   │   │   ├── ItemModal.jsx              # Shopping item CRUD modal
│   │   │   ├── KanbanBoard.jsx            # Status-based Kanban board
│   │   │   ├── BudgetModal.jsx            # Global budget configuration modal
│   │   │   ├── MonthlyBudgetView.jsx      # Monthly expenses & budget dashboard
│   │   │   ├── MonthlyExpenseModal.jsx    # Monthly expense CRUD modal
│   │   │   ├── MonthBudgetConfigModal.jsx # Month budget configuration modal
│   │   │   ├── FridgeComparatorView.jsx   # Refrigerator comparator (FrigoCompare Pro)
│   │   │   ├── ApplianceComparatorView.jsx# Reusable comparator (Washers, Dryers, Dishwashers)
│   │   │   └── ApiExplorerModal.jsx       # Interactive REST endpoint explorer
│   │   ├── constants/options.js           # Rooms, priorities, statuses, and moving tips
│   │   ├── data/
│   │   │   ├── fridgesData.js             # 43 base refrigerator models and technical glossary
│   │   │   └── appliancesData.js          # Starter catalogs and glossaries for washers, dryers & dishwashers
│   │   ├── services/api.js                # REST client with automatic localStorage fallback
│   │   ├── utils/
│   │   │   ├── pdfExport.js               # PDF invoice generator (jsPDF)
│   │   │   └── safeUrl.js                 # Safe external URL validation (http/https)
│   │   └── App.jsx                        # Main application orchestrator
│   └── package.json
├── scripts/
│   └── start.js                           # Dependency checker, auto-builder, and launcher
├── server.js                              # Express server and complete REST API
├── iniciar.bat                            # Windows double-click launcher
├── iniciar.ps1                            # PowerShell launcher
├── package.json
├── LICENSE
├── README.md                              # Spanish documentation
├── README.en.md                           # English documentation
└── README.fr.md                           # French documentation
```

---

## 🛠️ Tech Stack

- **Frontend:** React 19, Vite 8, Tailwind CSS 3, Lucide Icons, jsPDF + jspdf-autotable, canvas-confetti
- **Backend:** Node.js, Express 5, CORS, local JSON persistence
- **Code Quality:** Oxlint

---

## 🔒 Data, Security & GitHub Publishing

- `.gitignore` automatically excludes `node_modules/`, `frontend/dist/`, and `data/*.json` (including backups) to prevent accidentally committing personal data.
- For security, the server binds to `127.0.0.1` (local access only) by default. If you need to access it from another device on your local network, start it with `HOST=0.0.0.0 npm start`.
- If you delete `data/mudanza_data.json`, the server automatically recreates an empty database on the next startup.

---

## 📄 License

Distributed under the **MIT** license. Feel free to use, adapt, and improve it for your own move.
