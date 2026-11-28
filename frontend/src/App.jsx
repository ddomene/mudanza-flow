import React, { useState, useEffect, useMemo } from 'react';
import Navbar from './components/Navbar';
import StatsCards from './components/StatsCards';
import RoomFilter from './components/RoomFilter';
import ItemCard from './components/ItemCard';
import ItemModal from './components/ItemModal';
import BudgetModal from './components/BudgetModal';
import ApiExplorerModal from './components/ApiExplorerModal';
import MonthlyBudgetView from './components/MonthlyBudgetView';
import MonthlyExpenseModal from './components/MonthlyExpenseModal';
import MonthBudgetConfigModal from './components/MonthBudgetConfigModal';
import KanbanBoard from './components/KanbanBoard';
import FridgeComparatorView from './components/FridgeComparatorView';
import ApplianceComparatorView from './components/ApplianceComparatorView';
import { APPLIANCE_CATEGORIES } from './data/appliancesData';
import { exportItemsInvoicePdf } from './utils/pdfExport';
import { getSafeHttpUrl } from './utils/safeUrl';
import { api } from './services/api';
import { PRIORITIES, STATUSES, MOVING_TIPS } from './constants/options';
import {
  Search,
  LayoutGrid,
  Kanban,
  List,
  Sparkles,
  Plus,
  PackageCheck,
  Lightbulb,
  ExternalLink
} from 'lucide-react';

export default function App() {
  // Navigation View: 'items' | 'monthly' | 'fridges' | 'washers' | 'dryers' | 'dishwashers'
  const [activeView, setActiveView] = useState('items');
  const [isAddFridgeModalOpen, setIsAddFridgeModalOpen] = useState(false);
  const [isAddApplianceModalOpen, setIsAddApplianceModalOpen] = useState(false);

  const handleChangeView = (view) => {
    setActiveView(view);
    setIsAddFridgeModalOpen(false);
    setIsAddApplianceModalOpen(false);
  };

  // Items State
  const [items, setItems] = useState([]);
  const [stats, setStats] = useState(null);
  const [isOnline, setIsOnline] = useState(false);

  // Monthly Budget & Expenses State
  const [monthlyData, setMonthlyData] = useState({
    monthlyBudgets: [],
    monthlyExpenses: [],
    summaryByMonth: {}
  });

  // Filters & View state for Items
  const [selectedRoom, setSelectedRoom] = useState('all');
  const [selectedPriority, setSelectedPriority] = useState('all');
  const [selectedStatus, setSelectedStatus] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('priority');
  const [viewMode, setViewMode] = useState('grid'); // 'grid' | 'table'

  // Modals for Items
  const [isItemModalOpen, setIsItemModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [isBudgetModalOpen, setIsBudgetModalOpen] = useState(false);
  const [isApiModalOpen, setIsApiModalOpen] = useState(false);

  // Modals for Monthly View
  const [isExpenseModalOpen, setIsExpenseModalOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState(null);
  const [targetExpenseMonth, setTargetExpenseMonth] = useState('');

  const [isMonthConfigModalOpen, setIsMonthConfigModalOpen] = useState(false);
  const [editingMonth, setEditingMonth] = useState(null);

  // Tips
  const [currentTipIndex, setCurrentTipIndex] = useState(0);

  // Dark mode
  const [darkMode, setDarkMode] = useState(() => {
    return localStorage.getItem('mudanza_theme') === 'dark' ||
      (!('mudanza_theme' in localStorage) && window.matchMedia('(prefers-color-scheme: dark)').matches);
  });

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('mudanza_theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('mudanza_theme', 'light');
    }
  }, [darkMode]);

  // Load data helper
  const refreshData = async () => {
    try {
      const [itemsRes, statsRes, monthlyRes] = await Promise.all([
        api.getItems(),
        api.getStats(),
        api.getMonthlyData()
      ]);
      setItems(itemsRes.items || []);
      setStats(statsRes.stats || null);
      if (monthlyRes?.data) {
        setMonthlyData(monthlyRes.data);
      }
      setIsOnline(itemsRes.isOnline || statsRes.isOnline || monthlyRes?.isOnline);
    } catch (e) {
      console.error('Error refreshing data:', e);
    }
  };

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [itemsRes, statsRes, monthlyRes] = await Promise.all([
          api.getItems(),
          api.getStats(),
          api.getMonthlyData()
        ]);
        if (cancelled) return;
        setItems(itemsRes.items || []);
        setStats(statsRes.stats || null);
        if (monthlyRes?.data) {
          setMonthlyData(monthlyRes.data);
        }
        setIsOnline(itemsRes.isOnline || statsRes.isOnline || monthlyRes?.isOnline);
      } catch (e) {
        console.error('Error loading initial data:', e);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Filtered & Sorted items
  const filteredItems = useMemo(() => {
    let result = [...items];

    // Room
    if (selectedRoom !== 'all') {
      result = result.filter(i => (i.room || 'General') === selectedRoom);
    }

    // Priority
    if (selectedPriority !== 'all') {
      result = result.filter(i => i.priority === selectedPriority);
    }

    // Status
    if (selectedStatus !== 'all') {
      result = result.filter(i => i.status === selectedStatus);
    }

    // Search query
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(i =>
        i.title.toLowerCase().includes(q) ||
        (i.notes && i.notes.toLowerCase().includes(q)) ||
        (i.store && i.store.toLowerCase().includes(q)) ||
        (i.room && i.room.toLowerCase().includes(q)) ||
        (i.assignee && i.assignee.toLowerCase().includes(q))
      );
    }

    // Sorting
    result.sort((a, b) => {
      if (sortBy === 'priority') {
        const pA = PRIORITIES[a.priority]?.level || 0;
        const pB = PRIORITIES[b.priority]?.level || 0;
        return pB - pA;
      }
      if (sortBy === 'price-desc') {
        const valA = a.actualPrice || a.estimatedPrice || 0;
        const valB = b.actualPrice || b.estimatedPrice || 0;
        return valB - valA;
      }
      if (sortBy === 'price-asc') {
        const valA = a.actualPrice || a.estimatedPrice || 0;
        const valB = b.actualPrice || b.estimatedPrice || 0;
        return valA - valB;
      }
      if (sortBy === 'title') {
        return a.title.localeCompare(b.title);
      }
      return 0;
    });

    return result;
  }, [items, selectedRoom, selectedPriority, selectedStatus, searchQuery, sortBy]);

  // -------------------------
  // Handlers for Items
  // -------------------------
  const handleSaveItem = async (itemData) => {
    if (editingItem && editingItem.id) {
      await api.updateItem(editingItem.id, itemData);
    } else {
      await api.createItem(itemData);
    }
    setEditingItem(null);
    refreshData();
  };

  // Send a chosen fridge from FrigoCompare Pro straight into Mudanza Compras
  const handleSelectFridgeForMudanza = (fridge, finalPrice, storeName) => {
    const existingFridge = items.find((i) => /frigor[ií]fico/i.test(i.title || ''));
    const specsNote = `Clase ${fridge.energyClass} · ${fridge.capTotal}L (${fridge.capFridge}L+${fridge.capFreezer}L) · ${fridge.noise} dB · ${fridge.height}×${fridge.width}×${fridge.depth} cm`;

    if (existingFridge) {
      setEditingItem({
        ...existingFridge,
        title: `Frigorífico — ${fridge.name}`,
        room: existingFridge.room || 'Cocina',
        estimatedPrice: finalPrice !== null ? Number(finalPrice.toFixed(2)) : existingFridge.estimatedPrice,
        store: storeName !== 'la tienda' && storeName !== 'tienda' ? storeName : existingFridge.store,
        url: fridge.url || existingFridge.url,
        notes: specsNote
      });
    } else {
      setEditingItem({
        title: `Frigorífico — ${fridge.name}`,
        room: 'Cocina',
        category: 'Cocina',
        priority: 'high',
        status: 'pending',
        estimatedPrice: finalPrice !== null ? Number(finalPrice.toFixed(2)) : 0,
        actualPrice: 0,
        store: storeName !== 'la tienda' && storeName !== 'tienda' ? storeName : '',
        url: fridge.url || '',
        assignee: '',
        notes: specsNote
      });
    }
    setIsItemModalOpen(true);
  };

  // Send a chosen appliance (washer, dryer, dishwasher) straight into Mudanza Compras
  const handleSelectApplianceForMudanza = (config, appliance, finalPrice, storeName) => {
    const existingItem = items.find((i) => config.itemMatch.test(i.title || ''));
    const specsNote = config.specsNote(appliance);
    const cleanStore = storeName !== 'la tienda' && storeName !== 'tienda' ? storeName : '';

    if (existingItem) {
      setEditingItem({
        ...existingItem,
        title: `${config.itemLabel} — ${appliance.name}`,
        room: existingItem.room || config.mudanzaRoom,
        estimatedPrice: finalPrice !== null ? Number(finalPrice.toFixed(2)) : existingItem.estimatedPrice,
        store: cleanStore || existingItem.store,
        url: appliance.url || existingItem.url,
        notes: specsNote
      });
    } else {
      setEditingItem({
        title: `${config.itemLabel} — ${appliance.name}`,
        room: config.mudanzaRoom,
        category: config.mudanzaRoom,
        priority: 'high',
        status: 'pending',
        estimatedPrice: finalPrice !== null ? Number(finalPrice.toFixed(2)) : 0,
        actualPrice: 0,
        store: cleanStore,
        url: appliance.url || '',
        assignee: '',
        notes: specsNote
      });
    }
    setIsItemModalOpen(true);
  };

  const handleEditItem = (item) => {
    setEditingItem(item);
    setIsItemModalOpen(true);
  };

  const handleDeleteItem = async (id) => {
    if (window.confirm('¿Seguro que deseas eliminar este artículo de la lista de mudanza?')) {
      await api.deleteItem(id);
      refreshData();
    }
  };

  const handleUpdateStatus = async (id, newStatus, actualPrice) => {
    await api.toggleStatus(id, newStatus, actualPrice);
    refreshData();
  };

  const handleSaveBudget = async (newBudget) => {
    await api.updateBudget(newBudget);
    refreshData();
  };

  const handleSeedTemplates = async () => {
    const res = await api.seedTemplates();
    alert(res.message || 'Artículos sugeridos añadidos con éxito');
    refreshData();
  };

  // -------------------------
  // Handlers for Monthly View
  // -------------------------
  const handleSaveMonthlyExpense = async (expenseData) => {
    if (editingExpense) {
      await api.updateMonthlyExpense(editingExpense.id, expenseData);
    } else {
      await api.createMonthlyExpense(expenseData);
    }
    setEditingExpense(null);
    refreshData();
  };

  const handleOpenAddExpense = (monthKey) => {
    setEditingExpense(null);
    setTargetExpenseMonth(monthKey || monthlyData.monthlyBudgets[0]?.month || '2026-10');
    setIsExpenseModalOpen(true);
  };

  const handleOpenEditExpense = (expense) => {
    setEditingExpense(expense);
    setTargetExpenseMonth(expense.month);
    setIsExpenseModalOpen(true);
  };

  const handleDeleteMonthlyExpense = async (id) => {
    if (window.confirm('¿Deseas eliminar este gasto del presupuesto mensual?')) {
      await api.deleteMonthlyExpense(id);
      refreshData();
    }
  };

  const handleToggleMonthlyExpenseStatus = async (id, newStatus, actualAmount) => {
    await api.toggleMonthlyExpenseStatus(id, newStatus, actualAmount);
    refreshData();
  };

  const handleSaveMonthConfig = async (budgetData) => {
    await api.saveMonthlyBudget(budgetData);
    setEditingMonth(null);
    refreshData();
  };

  const handleOpenAddMonth = () => {
    setEditingMonth(null);
    setIsMonthConfigModalOpen(true);
  };

  const handleOpenEditMonth = (monthObj) => {
    setEditingMonth(monthObj);
    setIsMonthConfigModalOpen(true);
  };

  const handleDeleteMonth = async (monthKey) => {
    if (window.confirm(`¿Estás seguro de que deseas eliminar el mes ${monthKey} y sus gastos asociados del presupuesto?`)) {
      await api.deleteMonthlyBudget(monthKey);
      refreshData();
    }
  };

  // Primary action button in Navbar
  const handlePrimaryNavAction = () => {
    if (activeView === 'monthly') {
      if (monthlyData.monthlyBudgets.length === 0) {
        handleOpenAddMonth();
      } else {
        handleOpenAddExpense();
      }
    } else if (activeView === 'fridges') {
      setIsAddFridgeModalOpen(true);
    } else if (APPLIANCE_CATEGORIES[activeView]) {
      setIsAddApplianceModalOpen(true);
    } else {
      setEditingItem(null);
      setIsItemModalOpen(true);
    }
  };

  // Export PDF Invoice with items grouped by status
  const handleExport = () => {
    exportItemsInvoicePdf({
      items,
      stats,
      monthlyExpenses: monthlyData?.monthlyExpenses || []
    });
  };

  const handleNextTip = () => {
    setCurrentTipIndex((prev) => (prev + 1) % MOVING_TIPS.length);
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 transition-colors">
      {/* Top Navbar with View Switcher */}
      <Navbar
        activeView={activeView}
        setActiveView={handleChangeView}
        onOpenNewModal={handlePrimaryNavAction}
        onOpenBudgetModal={() => setIsBudgetModalOpen(true)}
        onOpenApiModal={() => setIsApiModalOpen(true)}
        onSeedTemplates={handleSeedTemplates}
        onExport={handleExport}
        isOnline={isOnline}
        darkMode={darkMode}
        setDarkMode={setDarkMode}
      />

      {/* Main Container */}
      <main className="page-shell py-6 sm:py-8 space-y-6 sm:space-y-8">
        {/* VIEW 1: MONTHLY BUDGET VIEW */}
        {activeView === 'monthly' ? (
          <MonthlyBudgetView
            monthlyData={monthlyData}
            onOpenAddExpense={handleOpenAddExpense}
            onOpenEditExpense={handleOpenEditExpense}
            onDeleteExpense={handleDeleteMonthlyExpense}
            onToggleExpenseStatus={handleToggleMonthlyExpenseStatus}
            onOpenAddMonth={handleOpenAddMonth}
            onOpenEditMonth={handleOpenEditMonth}
            onDeleteMonth={handleDeleteMonth}
          />
        ) : activeView === 'fridges' ? (
          /* VIEW 2: FRIDGE COMPARATOR VIEW */
          <FridgeComparatorView
            isAddModalOpen={isAddFridgeModalOpen}
            setIsAddModalOpen={setIsAddFridgeModalOpen}
            onSelectFridgeForMudanza={handleSelectFridgeForMudanza}
          />
        ) : APPLIANCE_CATEGORIES[activeView] ? (
          /* VIEW 3: APPLIANCE COMPARATORS (WASHERS / DRYERS / DISHWASHERS) */
          <ApplianceComparatorView
            key={activeView}
            config={APPLIANCE_CATEGORIES[activeView]}
            isAddModalOpen={isAddApplianceModalOpen}
            setIsAddModalOpen={setIsAddApplianceModalOpen}
            onSelectForMudanza={handleSelectApplianceForMudanza}
          />
        ) : (
          /* VIEW 4: ITEMS & MOVING PURCHASES VIEW */
          <>
            {/* Hero & Moving Tip Banner */}
            <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-indigo-900 via-indigo-800 to-slate-900 text-white p-6 sm:p-8 shadow-xl">
              <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div className="max-w-2xl space-y-2">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-white/10 text-indigo-200 backdrop-blur-sm border border-white/10">
                    <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                    <span>Gestor Inteligente de Mudanza</span>
                  </span>
                  <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                    Control de Compras & Últimos Detalles
                  </h2>
                  <p className="text-sm text-indigo-100/90 leading-relaxed">
                    Organiza cada compra por estancia, vigila el presupuesto en tiempo real y asegúrate de no olvidar lo urgente para el Día 1.
                  </p>
                </div>

                {/* Interactive Moving Tip Card */}
                <div className="bg-white/10 backdrop-blur-md rounded-2xl p-4 border border-white/15 max-w-sm w-full space-y-2">
                  <div className="flex items-center justify-between text-xs font-semibold text-indigo-200">
                    <span className="flex items-center gap-1.5">
                      <Lightbulb className="w-4 h-4 text-amber-300" />
                      <span>Tip de Mudanza</span>
                    </span>
                    <button
                      onClick={handleNextTip}
                      className="text-[11px] underline hover:text-white transition"
                    >
                      Siguiente tip →
                    </button>
                  </div>
                  <p className="text-xs text-white/95 leading-snug">
                    {MOVING_TIPS[currentTipIndex]}
                  </p>
                </div>
              </div>

              {/* Decorative background blurs */}
              <div className="absolute -right-10 -bottom-10 w-72 h-72 bg-indigo-500/20 rounded-full blur-3xl pointer-events-none" />
              <div className="absolute left-1/3 -top-10 w-56 h-56 bg-purple-500/20 rounded-full blur-3xl pointer-events-none" />
            </div>

            {/* Financial & Status KPI Cards */}
            <StatsCards stats={stats} onEditBudget={() => setIsBudgetModalOpen(true)} />

            {/* Room / Estancias Category Bar */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                  Filtrar por Estancia
                </h3>
                {selectedRoom !== 'all' && (
                  <button
                    onClick={() => setSelectedRoom('all')}
                    className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
                  >
                    Ver todas ({items.length})
                  </button>
                )}
              </div>
              <RoomFilter
                selectedRoom={selectedRoom}
                onSelectRoom={setSelectedRoom}
                roomStats={stats?.roomStats}
                totalItems={items.length}
              />
            </div>

            {/* Controls Bar: Search, Priority, Status, Sort & Layout Switch */}
            <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
              {/* Search Box */}
              <div className="relative flex-1">
                <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="Buscar artículo, tienda (IKEA, Leroy...), notas o responsable..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 rounded-xl text-xs sm:text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 text-slate-800 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              {/* Filters Row */}
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={selectedPriority}
                  onChange={(e) => setSelectedPriority(e.target.value)}
                  className="px-3 py-2 rounded-xl text-xs font-medium bg-slate-50 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                >
                  <option value="all">Todas las Prioridades</option>
                  <option value="urgent">🔴 Urgente (Día 1)</option>
                  <option value="high">🟡 Alta Prioridad</option>
                  <option value="medium">🔵 Media</option>
                  <option value="low">⚪ Deseable</option>
                </select>

                <select
                  value={selectedStatus}
                  onChange={(e) => setSelectedStatus(e.target.value)}
                  className="px-3 py-2 rounded-xl text-xs font-medium bg-slate-50 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                >
                  <option value="all">Todos los Estados</option>
                  <option value="pending">⏳ Pendiente</option>
                  <option value="cart">🛒 En Carrito</option>
                  <option value="purchased">💳 Comprado</option>
                  <option value="shipped">🚚 En Camino</option>
                  <option value="received">✅ Recibido</option>
                </select>

                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="px-3 py-2 rounded-xl text-xs font-medium bg-slate-50 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                >
                  <option value="priority">Ordenar: Mayor Prioridad</option>
                  <option value="price-desc">Ordenar: Mayor Precio</option>
                  <option value="price-asc">Ordenar: Menor Precio</option>
                  <option value="title">Ordenar: Alfabético</option>
                </select>

                <div className="flex items-center rounded-xl border border-slate-200 dark:border-slate-700 p-0.5 bg-slate-50 dark:bg-slate-800">
                  <button
                    onClick={() => setViewMode('kanban')}
                    className={`p-1.5 rounded-lg transition ${
                      viewMode === 'kanban'
                        ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-300 shadow-sm'
                        : 'text-slate-400 hover:text-slate-600'
                    }`}
                    title="Vista tablero Kanban por estados"
                  >
                    <Kanban className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => setViewMode('grid')}
                    className={`p-1.5 rounded-lg transition ${
                      viewMode === 'grid'
                        ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-300 shadow-sm'
                        : 'text-slate-400 hover:text-slate-600'
                    }`}
                    title="Vista en tarjetas"
                  >
                    <LayoutGrid className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => setViewMode('table')}
                    className={`p-1.5 rounded-lg transition ${
                      viewMode === 'table'
                        ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-300 shadow-sm'
                        : 'text-slate-400 hover:text-slate-600'
                    }`}
                    title="Vista en tabla"
                  >
                    <List className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>

            {/* Items Content: Kanban, Grid or Table */}
            {viewMode === 'kanban' ? (
              <KanbanBoard
                items={filteredItems}
                onEdit={handleEditItem}
                onDelete={handleDeleteItem}
                onUpdateStatus={handleUpdateStatus}
                onAddNewInStatus={(st) => {
                  setEditingItem({ status: st });
                  setIsItemModalOpen(true);
                }}
              />
            ) : items.length === 0 ? (
              <div className="p-12 text-center rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-4">
                <div className="w-16 h-16 mx-auto rounded-3xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-500 flex items-center justify-center">
                  <PackageCheck className="w-8 h-8" />
                </div>
                <div>
                  <h4 className="text-lg font-bold text-slate-900 dark:text-white">
                    Tu lista de compras está lista y vacía
                  </h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto mt-1">
                    Solo se mostrarán los artículos que tú añadas. Pulsa en el botón para registrar tu primera compra.
                  </p>
                </div>
                <button
                  onClick={() => {
                    setEditingItem(null);
                    setIsItemModalOpen(true);
                  }}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 shadow-md shadow-indigo-500/25 transition active:scale-95"
                >
                  <Plus className="w-4 h-4" />
                  <span>Añadir mi Primer Artículo</span>
                </button>
              </div>
            ) : filteredItems.length === 0 ? (
              <div className="p-12 text-center rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-4">
                <div className="w-16 h-16 mx-auto rounded-3xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-500 flex items-center justify-center">
                  <PackageCheck className="w-8 h-8" />
                </div>
                <div>
                  <h4 className="text-lg font-bold text-slate-900 dark:text-white">
                    No hay artículos con estos filtros
                  </h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto mt-1">
                    Prueba a limpiar la búsqueda o cambia de estancia para ver más elementos.
                  </p>
                </div>
                <div className="flex items-center justify-center gap-3">
                  <button
                    onClick={() => {
                      setSearchQuery('');
                      setSelectedRoom('all');
                      setSelectedPriority('all');
                      setSelectedStatus('all');
                    }}
                    className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 transition"
                  >
                    Restablecer Filtros
                  </button>
                  <button
                    onClick={() => {
                      setEditingItem(null);
                      setIsItemModalOpen(true);
                    }}
                    className="px-4 py-2 rounded-xl text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 shadow-md shadow-indigo-500/20 transition"
                  >
                    + Añadir Artículo
                  </button>
                </div>
              </div>
            ) : viewMode === 'grid' ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {filteredItems.map((item) => (
                  <ItemCard
                    key={item.id}
                    item={item}
                    onEdit={handleEditItem}
                    onDelete={handleDeleteItem}
                    onUpdateStatus={handleUpdateStatus}
                  />
                ))}
              </div>
            ) : (
              /* Table View */
              <div className="overflow-hidden rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200/80 dark:border-slate-800 text-slate-400 uppercase font-semibold">
                      <tr>
                        <th className="py-3 px-4">Artículo</th>
                        <th className="py-3 px-4">Estancia</th>
                        <th className="py-3 px-4">Prioridad</th>
                        <th className="py-3 px-4">Estado</th>
                        <th className="py-3 px-4">Tienda</th>
                        <th className="py-3 px-4 text-right">Precio Est. / Real</th>
                        <th className="py-3 px-4 text-center">Acciones</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                      {filteredItems.map((item) => {
                        const pInfo = PRIORITIES[item.priority] || PRIORITIES.medium;
                        const sInfo = STATUSES[item.status] || STATUSES.pending;
                        const safeStoreUrl = getSafeHttpUrl(item.url);
                        const actualVal = Number(item.actualPrice) || 0;
                        const estimatedVal = Number(item.estimatedPrice) || 0;
                        return (
                          <tr key={item.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition">
                            <td className="py-3 px-4">
                              <div className={`font-bold text-slate-900 dark:text-white ${item.status === 'received' ? 'line-through text-slate-400' : ''}`}>
                                {item.title}
                              </div>
                              {item.notes && <div className="text-[11px] text-slate-400 truncate max-w-xs">{item.notes}</div>}
                            </td>
                            <td className="py-3 px-4 font-medium text-slate-600 dark:text-slate-300">
                              {item.room}
                            </td>
                            <td className="py-3 px-4">
                              <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold border ${pInfo.badge}`}>
                                <span className={`w-1 h-1 rounded-full ${pInfo.dot}`} />
                                <span>{pInfo.label}</span>
                              </span>
                            </td>
                            <td className="py-3 px-4">
                              <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold border ${sInfo.badge}`}>
                                {sInfo.label}
                              </span>
                            </td>
                            <td className="py-3 px-4 text-slate-600 dark:text-slate-300">
                              {item.store ? (
                                safeStoreUrl ? (
                                  <a href={safeStoreUrl} target="_blank" rel="noopener noreferrer" className="text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1">
                                    {item.store} <ExternalLink className="w-2.5 h-2.5" />
                                  </a>
                                ) : item.store
                              ) : '—'}
                            </td>
                            <td className="py-3 px-4 text-right">
                              <div className="font-bold text-slate-900 dark:text-white">
                                {(actualVal > 0 ? actualVal : estimatedVal).toFixed(2)} €
                              </div>
                              {actualVal > 0 && estimatedVal > 0 && (
                                <div className="text-[10px] text-slate-400 line-through">
                                  Est: {estimatedVal.toFixed(2)} €
                                </div>
                              )}
                            </td>
                            <td className="py-3 px-4 text-center">
                              <div className="flex items-center justify-center gap-1">
                                <button
                                  onClick={() => handleEditItem(item)}
                                  className="px-2 py-1 rounded bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 font-medium"
                                >
                                  Editar
                                </button>
                                <button
                                  onClick={() => handleDeleteItem(item.id)}
                                  className="px-2 py-1 rounded bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 font-medium"
                                >
                                  Borrar
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </>
        )}
      </main>

      {/* Footer */}
      <footer className="mt-12 py-8 border-t border-slate-200/80 dark:border-slate-800 bg-white/50 dark:bg-slate-900/50 text-center text-xs text-slate-500 dark:text-slate-400">
        <div className="page-shell flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <span className="font-bold text-slate-700 dark:text-slate-300">MudanzaFlow</span>
            <span>— Control de Compras & Presupuesto por Meses</span>
          </div>
          <div className="flex items-center gap-4">
            <button
              onClick={() => setIsApiModalOpen(true)}
              className="hover:text-indigo-600 dark:hover:text-indigo-400 transition underline"
            >
              Documentación Endpoints Web
            </button>
            <span>•</span>
            <span>Almacenamiento Local & REST API</span>
          </div>
        </div>
      </footer>

      {/* Modals for Items */}
      <ItemModal
        isOpen={isItemModalOpen}
        onClose={() => {
          setIsItemModalOpen(false);
          setEditingItem(null);
        }}
        onSave={handleSaveItem}
        editingItem={editingItem}
      />

      <BudgetModal
        isOpen={isBudgetModalOpen}
        onClose={() => setIsBudgetModalOpen(false)}
        currentBudget={stats?.budget || 0}
        onSaveBudget={handleSaveBudget}
      />

      {/* Modals for Monthly View */}
      <MonthlyExpenseModal
        isOpen={isExpenseModalOpen}
        onClose={() => {
          setIsExpenseModalOpen(false);
          setEditingExpense(null);
        }}
        onSave={handleSaveMonthlyExpense}
        editingExpense={editingExpense}
        availableMonths={monthlyData.monthlyBudgets}
        currentMonthKey={targetExpenseMonth}
      />

      <MonthBudgetConfigModal
        isOpen={isMonthConfigModalOpen}
        onClose={() => {
          setIsMonthConfigModalOpen(false);
          setEditingMonth(null);
        }}
        onSave={handleSaveMonthConfig}
        editingMonth={editingMonth}
      />

      <ApiExplorerModal
        isOpen={isApiModalOpen}
        onClose={() => setIsApiModalOpen(false)}
      />
    </div>
  );
}
