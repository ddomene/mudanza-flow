# 📦 MudanzaFlow

[![🇪🇸 Español](https://img.shields.io/badge/%F0%9F%87%AA%F0%9F%87%B8%20Espa%C3%B1ol-4F46E5?style=for-the-badge)](./README.md)
[![🇬🇧 English](https://img.shields.io/badge/%F0%9F%87%AC%F0%9F%87%A7%20English-475569?style=for-the-badge)](./README.en.md)
[![🇫🇷 Français](https://img.shields.io/badge/%F0%9F%87%AB%F0%9F%87%B7%20Fran%C3%A7ais-475569?style=for-the-badge)](./README.fr.md)

[![Node.js](https://img.shields.io/badge/Node.js-%3E%3D18-339933?logo=node.js&logoColor=white)](https://nodejs.org/)
[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=000)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)](https://vite.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Express](https://img.shields.io/badge/Express-5-000000?logo=express&logoColor=white)](https://expressjs.com/)
[![Licencia: MIT](https://img.shields.io/badge/Licencia-MIT-indigo.svg)](#licencia)

**MudanzaFlow** es una aplicación web autohospedable para planificar y controlar todos los detalles de una mudanza: compras por estancia, presupuesto mensual y comparadores técnicos de electrodomésticos (frigoríficos, lavadoras, secadoras y lavavajillas) en una sola interfaz limpia, rápida y con modo oscuro.

---

## ✨ Características Principales

### 1. 🛒 Control de Compras por Estancia
- **Organización por estancias sin scroll lateral:** Salón, Cocina, Dormitorio, Baño, Despacho, Sótano, Entrada, Terraza, Calle y General.
- **Tres vistas intercambiables:** Tarjetas, Tabla y **Tablero Kanban** agrupado por estado (`Pendiente` → `En Carrito` → `Comprado` → `En Camino` → `Recibido`).
- **Prioridades Día 1:** identifica lo imprescindible con indicador visual destacado.
- **KPIs financieros en tiempo real:** presupuesto asignado, gastado real, pendiente estimado, avance global y progreso por habitación.
- **Exportación a Factura PDF:** genera un informe PDF limpio con los artículos agrupados por estado.

### 2. 📅 Presupuesto Mensual de Mudanza
- Planifica varios meses (fianza, furgoneta, reforma, suministros, mobiliario, electrodomésticos, embalaje, limpieza…).
- CRUD completo de meses y gastos con alternador rápido entre **Previsto** y **Pagado**.
- Métricas de desviación, saldo restante y alertas automáticas si los gastos previstos superan el límite mensual.

### 3. ⚡ Comparadores Técnicos de Electrodomésticos
Cuatro comparadores dedicados e integrados en la barra superior, cada uno con persistencia independiente en el servidor y respaldo en `localStorage`:

| Comparador | Métricas principales | Extras incluidos |
|---|---|---|
| **❄️ Frigoríficos (`FrigoCompare Pro`)** | 43 modelos base, precio, clase energética, consumo anual (kWh), ruido (dB), capacidad total/frigo/congelador, medidas | Glosario interactivo (*Sistema de Frío*, *Cajones*, *Extras*) y enlaces a tiendas en España |
| **🫧 Lavadoras (`LavaCompare Pro`)** | Capacidad (kg), centrifugado (rpm), ruido (dB), consumo (kWh/100 ciclos), agua por ciclo (L), medidas | Glosario (*Motor y Tecnología*, *Programas*, *Extras*) y cálculo anual (220 ciclos/año) |
| **🌬️ Secadoras (`SecaCompare Pro`)** | Capacidad (kg), ruido (dB), consumo anual (kWh/año), clases `A+++`–`E`, medidas | Glosario (*Bomba de calor*, *Sensores*, *Extras*) |
| **🍽️ Lavavajillas (`LavaVajillas Pro`)** | Cubiertos, ruido (dB), consumo (kWh/100 ciclos), agua por ciclo (L), medidas | Glosario (*Secado y Tecnología*, *Cestos y Programas*, *Extras*) y cálculo anual (280 ciclos/año) |

Todos los comparadores incluyen:
- **Simulador de tarifa de luz (€/kWh)** con cálculo de gasto eléctrico anual y **coste total a 5 años**.
- **Puntuación técnica sobre 100** y badge **★ Top P/C** (mejor relación calidad/precio), además de badges automáticos al mejor valor de cada criterio.
- **Filtros combinables** por texto, marca, clase energética, alto, ancho, fondo y precio conocido.
- **Vista Tabla comparativa** (columna fija) y **Vista Tarjetas**, edición inline de precios, ocultado/restauración de modelos y formulario para añadir modelos propios.
- **Botón «Elegir para Compras»:** envía el modelo seleccionado (nombre, precio, tienda, URL y especificaciones) directamente a tu lista de compras de MudanzaFlow.

### 4. 🌙 Diseño, Privacidad y Copias de Seguridad
- **Modo oscuro y claro** sincronizado en todas las vistas.
- **100 % local y privado:** todos los datos se guardan en disco en `data/mudanza_data.json` (sin cuentas ni servicios externos) con respaldo automático en `localStorage`.
- **Explorador de API integrado** y exportación/importación de copias de seguridad en JSON.

---

## 📋 Requisitos Previos

- [Node.js](https://nodejs.org/) **v18 o superior** (incluye `npm`).

---

## 🚀 Inicio Rápido Automático

El proyecto incluye un lanzador automático (`scripts/start.js`) que:
1. Comprueba todas las librerías del servidor y del frontend e **instala automáticamente** las que falten.
2. Verifica si `frontend/dist` existe o si hay cambios en el código fuente y **compila el frontend** automáticamente.
3. Arranca el servidor web en `http://localhost:3001` y abre la aplicación en el navegador.

```bash
# 1. Clona el repositorio
git clone https://github.com/ddomene/mudanza-flow.git
cd mudanza-flow

# 2. Arranca la aplicación automáticamente
npm start
```

También dispones de lanzadores directos en Windows:
- **Doble clic:** ejecuta `iniciar.bat`
- **PowerShell:** `.\iniciar.ps1`

### Opciones del lanzador automático

```bash
node scripts/start.js --no-open      # Arranca sin abrir el navegador
node scripts/start.js --rebuild      # Fuerza la recompilación del frontend
node scripts/start.js --check-only   # Solo comprueba/instala dependencias y compila
PORT=3005 npm start                  # Usa un puerto distinto al 3001
```

### Modo Desarrollo (hot-reload)

Si vas a modificar la interfaz React con recarga en caliente:

```bash
# Terminal 1 — Backend API en http://localhost:3001
npm run server

# Terminal 2 — Frontend Vite en http://localhost:5173 (con proxy a /api)
npm run dev:frontend
```

---

## 📡 API REST

El backend Express expone los siguientes endpoints en `http://localhost:3001`:

| Método | Endpoint | Descripción |
|---|---|---|
| `GET` | `/api/health` | Estado del servidor y marca de tiempo |
| `GET` | `/api/items` | Listado de compras con filtros (`?room=&priority=&status=&search=`) |
| `POST` | `/api/items` | Crear nuevo artículo de compra |
| `PUT` | `/api/items/:id` | Editar un artículo existente |
| `PATCH` | `/api/items/:id/status` | Cambiar estado y/o precio real de un artículo |
| `DELETE` | `/api/items/:id` | Eliminar artículo |
| `POST` | `/api/items/seed-templates` | Añadir plantilla rápida de imprescindibles |
| `GET` | `/api/stats` | Métricas globales financieras y de avance |
| `PUT` | `/api/budget` | Actualizar presupuesto global de compras |
| `GET` | `/api/monthly-data` | Meses, gastos mensuales y resumen de balances |
| `POST` | `/api/monthly-budgets` | Crear o modificar el presupuesto de un mes |
| `DELETE` | `/api/monthly-budgets/:month` | Eliminar un mes |
| `POST` | `/api/monthly-expenses` | Añadir un gasto mensual |
| `PUT` | `/api/monthly-expenses/:id` | Modificar un gasto mensual |
| `PATCH` | `/api/monthly-expenses/:id/status` | Alternar estado `paid` / `planned` |
| `DELETE` | `/api/monthly-expenses/:id` | Eliminar un gasto mensual |
| `GET` | `/api/fridges` | Obtener catálogo y ajustes del comparador de frigoríficos |
| `PUT` | `/api/fridges` | Guardar estado del comparador de frigoríficos |
| `GET` | `/api/appliances/:category` | Obtener comparador por categoría (`washers`, `dryers`, `dishwashers`) |
| `PUT` | `/api/appliances/:category` | Guardar estado de una categoría de electrodomésticos |
| `GET` | `/api/export` | Descargar copia de seguridad completa en JSON |
| `POST` | `/api/import` | Restaurar copia de seguridad desde JSON |

---

## 📁 Estructura del Proyecto

```text
mudanza-flow/
├── data/
│   └── mudanza_data.json                  # Base de datos local en disco (creada automáticamente)
├── frontend/                              # Aplicación cliente React 19 + Vite 8 + Tailwind CSS
│   ├── src/
│   │   ├── components/
│   │   │   ├── Navbar.jsx                 # Cabecera sticky con vistas principales y comparadores
│   │   │   ├── RoomFilter.jsx             # Filtro de estancias multi-fila sin scroll lateral
│   │   │   ├── StatsCards.jsx             # Tarjetas KPI financieras de compras
│   │   │   ├── ItemCard.jsx               # Tarjetas de artículos
│   │   │   ├── ItemModal.jsx              # Modal CRUD de artículos
│   │   │   ├── KanbanBoard.jsx            # Tablero Kanban por estados
│   │   │   ├── BudgetModal.jsx            # Configuración del presupuesto global
│   │   │   ├── MonthlyBudgetView.jsx      # Dashboard de gastos y presupuesto mensual
│   │   │   ├── MonthlyExpenseModal.jsx    # Modal CRUD de gastos mensuales
│   │   │   ├── MonthBudgetConfigModal.jsx # Modal de configuración de meses
│   │   │   ├── FridgeComparatorView.jsx   # Comparador de frigoríficos (FrigoCompare Pro)
│   │   │   ├── ApplianceComparatorView.jsx# Comparador reutilizable (Lavadoras, Secadoras, Lavavajillas)
│   │   │   └── ApiExplorerModal.jsx       # Explorador interactivo de endpoints REST
│   │   ├── constants/options.js           # Estancias, prioridades, estados y consejos
│   │   ├── data/
│   │   │   ├── fridgesData.js             # 43 modelos y diccionario técnico de frigoríficos
│   │   │   └── appliancesData.js          # Catálogos base y glosarios de lavadoras, secadoras y lavavajillas
│   │   ├── services/api.js                # Cliente REST con fallback automático a localStorage
│   │   ├── utils/
│   │   │   ├── pdfExport.js               # Generador de factura PDF (jsPDF)
│   │   │   └── safeUrl.js                 # Validación segura de enlaces externos (http/https)
│   │   └── App.jsx                        # Orquestador principal
│   └── package.json
├── scripts/
│   └── start.js                           # Comprobador de librerías, compilador y lanzador automático
├── server.js                              # Servidor Express y API REST completa
├── iniciar.bat                            # Lanzador de doble clic para Windows
├── iniciar.ps1                            # Lanzador para PowerShell
├── package.json
├── LICENSE
├── README.md                              # Documentación en español
├── README.en.md                           # Documentación en inglés
└── README.fr.md                           # Documentación en francés
```

---

## 🛠️ Stack Tecnológico

- **Frontend:** React 19, Vite 8, Tailwind CSS 3, Lucide Icons, jsPDF + jspdf-autotable, canvas-confetti
- **Backend:** Node.js, Express 5, CORS, almacenamiento local en JSON
- **Calidad de código:** Oxlint

---

## 🔒 Datos, Seguridad y Publicación en GitHub

- El archivo `.gitignore` excluye automáticamente `node_modules/`, `frontend/dist/` y `data/*.json` (incluidas copias de seguridad) para evitar subir datos privados por accidente.
- Por seguridad, el servidor escucha solo en `127.0.0.1` (acceso local). Si necesitas acceder desde otro dispositivo en tu red local, arranca con `HOST=0.0.0.0 npm start`.
- Si borras `data/mudanza_data.json`, el servidor lo recrea vacío automáticamente en el siguiente arranque.

---

## 📄 Licencia

Distribuido bajo licencia **MIT**. Siéntete libre de usarlo, adaptarlo y mejorarlo para tu propia mudanza.
