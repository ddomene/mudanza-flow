import {
  PackageOpen,
  Plus,
  Moon,
  Sun,
  FileText,
  Calendar,
  ShoppingBag,
  Refrigerator,
  WashingMachine,
  Wind,
  Utensils
} from 'lucide-react';

const CORE_TABS = [
  { id: 'items', label: 'Compras', icon: ShoppingBag },
  { id: 'monthly', label: 'Presupuesto Mensual', shortLabel: 'Meses', icon: Calendar }
];

const APPLIANCE_TABS = [
  { id: 'fridges', label: 'Frigoríficos', shortLabel: 'Frigos', icon: Refrigerator },
  { id: 'washers', label: 'Lavadoras', icon: WashingMachine },
  { id: 'dryers', label: 'Secadoras', icon: Wind },
  { id: 'dishwashers', label: 'Lavavajillas', icon: Utensils }
];

const PRIMARY_ACTION_LABELS = {
  items: 'Añadir Artículo',
  monthly: 'Añadir Gasto',
  fridges: 'Añadir Frigorífico',
  washers: 'Añadir Lavadora',
  dryers: 'Añadir Secadora',
  dishwashers: 'Añadir Lavavajillas'
};

export default function Navbar({
  activeView,
  setActiveView,
  onOpenNewModal,
  onExport,
  isOnline,
  darkMode,
  setDarkMode
}) {
  const renderTab = (tab) => {
    const Icon = tab.icon;
    const isActive = activeView === tab.id;
    return (
      <button
        key={tab.id}
        onClick={() => setActiveView(tab.id)}
        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs sm:text-sm font-semibold transition whitespace-nowrap ${
          isActive
            ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-300 shadow-sm ring-1 ring-slate-200/80 dark:ring-slate-700'
            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-white/60 dark:hover:bg-slate-800/80'
        }`}
      >
        <Icon className="w-4 h-4 shrink-0" />
        {tab.shortLabel ? (
          <>
            <span className="hidden sm:inline">{tab.label}</span>
            <span className="sm:hidden">{tab.shortLabel}</span>
          </>
        ) : (
          <span>{tab.label}</span>
        )}
      </button>
    );
  };

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 dark:border-slate-800/80 bg-white/85 dark:bg-slate-900/85 backdrop-blur-md transition-colors">
      <div className="page-shell">
        {/* Fila superior: marca y acciones */}
        <div className="flex items-center justify-between min-h-[4rem] py-2.5 gap-3">
          {/* Logo & Title */}
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl bg-gradient-to-tr from-indigo-600 via-indigo-500 to-purple-500 flex items-center justify-center text-white shadow-lg shadow-indigo-500/25 ring-2 ring-indigo-500/20 flex-shrink-0">
              <PackageOpen className="w-5 h-5 sm:w-6 sm:h-6" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="text-lg sm:text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-700 dark:from-white dark:via-indigo-200 dark:to-slate-300 truncate">
                  MudanzaFlow
                </h1>
                <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300 border border-indigo-200/60 dark:border-indigo-800 shrink-0">
                  <span className={`w-1.5 h-1.5 rounded-full ${isOnline ? 'bg-emerald-500 animate-pulse' : 'bg-amber-400'}`} />
                  {isOnline ? 'API Conectada' : 'Modo Local'}
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 hidden md:block truncate">
                Gestión de compras, presupuesto mensual y comparadores de electrodomésticos
              </p>
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            <button
              onClick={onExport}
              title="Exportar Factura PDF con todos los artículos por estado"
              className="p-2 sm:px-3 sm:py-2 rounded-xl text-xs font-semibold text-indigo-700 dark:text-indigo-300 bg-indigo-50/80 hover:bg-indigo-100 dark:bg-indigo-950/50 dark:hover:bg-indigo-900/60 border border-indigo-200/70 dark:border-indigo-800 transition flex items-center gap-1.5"
            >
              <FileText className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              <span className="hidden sm:inline">Exportar Factura PDF</span>
            </button>

            <button
              onClick={() => setDarkMode(!darkMode)}
              title={darkMode ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
              className="p-2 sm:p-2.5 rounded-xl text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 transition"
            >
              {darkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-slate-600" />}
            </button>

            <button
              onClick={onOpenNewModal}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 sm:px-4 sm:py-2.5 rounded-xl text-xs sm:text-sm font-semibold text-white bg-gradient-to-r from-indigo-600 to-indigo-500 hover:from-indigo-500 hover:to-indigo-600 active:scale-95 shadow-md shadow-indigo-500/25 transition-all"
            >
              <Plus className="w-4 h-4" />
              <span className="hidden sm:inline">
                {PRIMARY_ACTION_LABELS[activeView] || 'Añadir Artículo'}
              </span>
              <span className="sm:hidden">Añadir</span>
            </button>
          </div>
        </div>

        {/* Fila de navegación: vistas principales + comparadores de electrodomésticos */}
        <nav
          aria-label="Navegación principal"
          className="pb-2.5 pt-1 flex flex-wrap items-center gap-1.5 border-t border-slate-100 dark:border-slate-800/80"
        >
          <div className="flex flex-wrap items-center gap-1 p-1 rounded-2xl bg-slate-100/90 dark:bg-slate-800/90 border border-slate-200/80 dark:border-slate-700/80">
            {CORE_TABS.map(renderTab)}
          </div>

          <span className="hidden sm:block h-5 w-px bg-slate-200 dark:bg-slate-700 mx-1" aria-hidden="true" />

          <div className="flex flex-wrap items-center gap-1 p-1 rounded-2xl bg-slate-100/90 dark:bg-slate-800/90 border border-slate-200/80 dark:border-slate-700/80">
            {APPLIANCE_TABS.map(renderTab)}
          </div>
        </nav>
      </div>
    </header>
  );
}
