import React, { useState, useMemo } from 'react';
import {
  Calendar,
  Plus,
  Edit2,
  Trash2,
  Wallet,
  CreditCard,
  Clock,
  CheckCircle2,
  AlertTriangle,
  TrendingUp,
  Search,
  Receipt
} from 'lucide-react';
import { MONTHLY_EXPENSE_CATEGORIES } from '../constants/options';

export default function MonthlyBudgetView({
  monthlyData,
  onOpenAddExpense,
  onOpenEditExpense,
  onDeleteExpense,
  onToggleExpenseStatus,
  onOpenAddMonth,
  onOpenEditMonth,
  onDeleteMonth
}) {
  const { monthlyBudgets = [], monthlyExpenses = [], summaryByMonth = {} } = monthlyData || {};

  // Selected month
  const [selectedMonth, setSelectedMonth] = useState(() => {
    return monthlyBudgets[0]?.month || '2026-10';
  });

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedStatus, setSelectedStatus] = useState('all'); // all, paid, planned

  // Keep selectedMonth valid
  const activeMonth = monthlyBudgets.some(b => b.month === selectedMonth)
    ? selectedMonth
    : (monthlyBudgets[0]?.month || '');

  const currentMonthSummary = summaryByMonth[activeMonth] || {
    month: activeMonth,
    name: activeMonth,
    budget: 0,
    notes: '',
    paidTotal: 0,
    plannedTotal: 0,
    totalForecast: 0,
    remainingBudget: 0,
    balanceForecast: 0,
    executionPercent: 0
  };

  const currentMonthExpenses = useMemo(() => {
    let list = monthlyExpenses.filter(e => e.month === activeMonth);

    if (selectedCategory !== 'all') {
      list = list.filter(e => e.category === selectedCategory);
    }
    if (selectedStatus !== 'all') {
      list = list.filter(e => e.status === selectedStatus);
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter(e =>
        e.title.toLowerCase().includes(q) ||
        (e.notes && e.notes.toLowerCase().includes(q)) ||
        (e.category && e.category.toLowerCase().includes(q))
      );
    }
    return list;
  }, [monthlyExpenses, activeMonth, selectedCategory, selectedStatus, searchQuery]);

  if (monthlyBudgets.length === 0) {
    return (
      <div className="p-12 text-center rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-4">
        <div className="w-16 h-16 mx-auto rounded-3xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-500 flex items-center justify-center">
          <Calendar className="w-8 h-8" />
        </div>
        <div>
          <h3 className="text-xl font-bold text-slate-900 dark:text-white">
            Sin presupuestos mensuales configurados
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto mt-1">
            Tu presupuesto inicia completamente vacío. Crea tu primer mes de mudanza y fija su importe para empezar a controlar gastos.
          </p>
        </div>
        <button
          onClick={onOpenAddMonth}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 shadow-md shadow-indigo-500/25 transition active:scale-95"
        >
          <Plus className="w-4 h-4" />
          <span>+ Crear mi Primer Mes</span>
        </button>
      </div>
    );
  }

  const isOverBudget = currentMonthSummary.totalForecast > currentMonthSummary.budget && currentMonthSummary.budget > 0;

  return (
    <div className="space-y-6">
      {/* Month Switcher Tabs Bar */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
          {monthlyBudgets.map((b) => {
            const isSelected = activeMonth === b.month;
            const s = summaryByMonth[b.month];
            const isOver = s && s.totalForecast > s.budget && s.budget > 0;

            return (
              <button
                key={b.month}
                onClick={() => setSelectedMonth(b.month)}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs sm:text-sm font-semibold whitespace-nowrap transition-all duration-200 ${
                  isSelected
                    ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/25 scale-[1.02]'
                    : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border border-slate-200/80 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                <Calendar className="w-4 h-4 opacity-75" />
                <span>{b.name || b.month}</span>
                <span
                  className={`px-2 py-0.5 rounded-full text-xs font-bold ${
                    isSelected
                      ? 'bg-white/20 text-white'
                      : isOver
                      ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                      : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                  }`}
                >
                  {b.budget} €
                </span>
              </button>
            );
          })}
        </div>

        {/* Add new Month button */}
        <button
          onClick={onOpenAddMonth}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 transition"
        >
          <Plus className="w-3.5 h-3.5 text-indigo-500" />
          <span>+ Nuevo Mes</span>
        </button>
      </div>

      {/* Selected Month Header & Actions */}
      <div className="p-5 sm:p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
              {currentMonthSummary.name || currentMonthSummary.month}
            </h2>
            <span className="text-xs px-2.5 py-0.5 rounded-full font-semibold bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300 border border-indigo-200">
              Presupuesto: {currentMonthSummary.budget.toLocaleString('es-ES')} €
            </span>
          </div>
          {currentMonthSummary.notes && (
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {currentMonthSummary.notes}
            </p>
          )}
        </div>

        {/* Month actions: Add expense, Edit Month, Delete Month */}
        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={() => onOpenAddExpense(activeMonth)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 active:scale-95 shadow-md shadow-indigo-500/25 transition"
          >
            <Plus className="w-4 h-4" />
            <span>Añadir Gasto</span>
          </button>

          <button
            onClick={() => {
              const currentB = monthlyBudgets.find(b => b.month === activeMonth);
              onOpenEditMonth(currentB || { month: activeMonth, budget: currentMonthSummary.budget });
            }}
            title="Modificar límite de presupuesto de este mes"
            className="p-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 transition"
          >
            <Edit2 className="w-4 h-4" />
          </button>

          <button
            onClick={() => onDeleteMonth(activeMonth)}
            title="Eliminar este mes del presupuesto"
            className="p-2 rounded-xl text-xs font-semibold text-rose-600 dark:text-rose-400 bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/40 dark:hover:bg-rose-900/50 transition"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* 4 Financial KPI Cards for the Month */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Presupuesto del Mes */}
        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
              Presupuesto Mes
            </span>
            <div className="w-9 h-9 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
              <Wallet className="w-5 h-5" />
            </div>
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
            {currentMonthSummary.budget.toFixed(2)} €
          </div>
          <div className="mt-3 text-xs text-slate-500 dark:text-slate-400">
            Fijado para {currentMonthSummary.name}
          </div>
        </div>

        {/* Card 2: Pagado Real */}
        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
              Pagado Real
            </span>
            <div className="w-9 h-9 rounded-xl bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 flex items-center justify-center">
              <CreditCard className="w-5 h-5" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
              {currentMonthSummary.paidTotal.toFixed(2)} €
            </span>
            <span className="text-xs font-medium text-slate-500">
              ({currentMonthSummary.executionPercent}%)
            </span>
          </div>
          <div className="mt-3 w-full bg-slate-100 dark:bg-slate-800 h-1.5 rounded-full overflow-hidden">
            <div
              className="bg-blue-500 h-full rounded-full transition-all duration-500"
              style={{ width: `${currentMonthSummary.executionPercent}%` }}
            />
          </div>
        </div>

        {/* Card 3: Previsto Pendiente */}
        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
              Previsto Pendiente
            </span>
            <div className="w-9 h-9 rounded-xl bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 flex items-center justify-center">
              <Clock className="w-5 h-5" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
              {currentMonthSummary.plannedTotal.toFixed(2)} €
            </span>
            <span className="text-xs font-medium text-amber-600 dark:text-amber-400">
              {currentMonthSummary.plannedCount} pendientes
            </span>
          </div>
          <div className="mt-3 text-xs text-slate-500 dark:text-slate-400">
            Total proyectado: <strong>{currentMonthSummary.totalForecast.toFixed(2)} €</strong>
          </div>
        </div>

        {/* Card 4: Balance / Margen Previsto */}
        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
              Margen / Balance
            </span>
            <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${
              currentMonthSummary.balanceForecast >= 0
                ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400'
                : 'bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400'
            }`}>
              {currentMonthSummary.balanceForecast >= 0 ? (
                <TrendingUp className="w-5 h-5" />
              ) : (
                <AlertTriangle className="w-5 h-5" />
              )}
            </div>
          </div>
          <div className={`text-2xl sm:text-3xl font-extrabold ${
            currentMonthSummary.balanceForecast >= 0
              ? 'text-emerald-600 dark:text-emerald-400'
              : 'text-rose-600 dark:text-rose-400'
          }`}>
            {currentMonthSummary.balanceForecast.toFixed(2)} €
          </div>
          <div className="mt-3 text-xs text-slate-500 dark:text-slate-400">
            {currentMonthSummary.balanceForecast >= 0 ? 'Ahorro proyectado' : 'Supera presupuesto'}
          </div>
        </div>
      </div>

      {/* Financial Health Banner */}
      {isOverBudget ? (
        <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200/80 dark:border-rose-900 flex items-center justify-between text-xs sm:text-sm text-rose-700 dark:text-rose-300">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-500 flex-shrink-0" />
            <span>
              <strong>Atención en este mes:</strong> El gasto total proyectado ({currentMonthSummary.totalForecast.toFixed(2)} €) excede el presupuesto fijado de {currentMonthSummary.budget.toFixed(2)} € por <strong>{(currentMonthSummary.totalForecast - currentMonthSummary.budget).toFixed(2)} €</strong>.
            </span>
          </div>
        </div>
      ) : (
        <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200/80 dark:border-emerald-900 flex items-center justify-between text-xs sm:text-sm text-emerald-800 dark:text-emerald-300">
          <div className="flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-emerald-600 dark:text-emerald-400 flex-shrink-0" />
            <span>
              <strong>Dentro de presupuesto:</strong> Tienes un margen positivo proyectado de <strong>{currentMonthSummary.balanceForecast.toFixed(2)} €</strong> para {currentMonthSummary.name}.
            </span>
          </div>
        </div>
      )}

      {/* Filters & Search for this Month */}
      <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        {/* Search */}
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Buscar por concepto, furgoneta, fianza, notas..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 rounded-xl text-xs sm:text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 text-slate-800 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        {/* Category filter */}
        <select
          value={selectedCategory}
          onChange={(e) => setSelectedCategory(e.target.value)}
          className="px-3 py-2 rounded-xl text-xs font-medium bg-slate-50 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-indigo-500"
        >
          <option value="all">Todas las Categorías</option>
          {MONTHLY_EXPENSE_CATEGORIES.map((c) => (
            <option key={c.id} value={c.id}>
              {c.emoji} {c.id}
            </option>
          ))}
        </select>

        {/* Status filter */}
        <select
          value={selectedStatus}
          onChange={(e) => setSelectedStatus(e.target.value)}
          className="px-3 py-2 rounded-xl text-xs font-medium bg-slate-50 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-indigo-500"
        >
          <option value="all">Todos los Estados</option>
          <option value="paid">💳 Pagados</option>
          <option value="planned">⏳ Previstos</option>
        </select>
      </div>

      {/* Expenses Table / Cards */}
      {currentMonthExpenses.length === 0 ? (
        <div className="p-12 text-center rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-4">
          <div className="w-14 h-14 mx-auto rounded-3xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-500 flex items-center justify-center">
            <Receipt className="w-7 h-7" />
          </div>
          <div>
            <h4 className="text-base font-bold text-slate-900 dark:text-white">
              No hay gastos registrados en este mes con los filtros actuales
            </h4>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto mt-1">
              Añade partidas como fianza, furgoneta de mudanza, suministros, pintura o compras programadas.
            </p>
          </div>
          <button
            onClick={() => onOpenAddExpense(activeMonth)}
            className="px-4 py-2 rounded-xl text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 shadow-md shadow-indigo-500/20 transition"
          >
            + Añadir Primer Gasto
          </button>
        </div>
      ) : (
        <div className="overflow-hidden rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200/80 dark:border-slate-800 text-slate-400 uppercase font-semibold">
                <tr>
                  <th className="py-3 px-4">Concepto del Gasto</th>
                  <th className="py-3 px-4">Categoría</th>
                  <th className="py-3 px-4">Estado</th>
                  <th className="py-3 px-4">Fecha / Método</th>
                  <th className="py-3 px-4 text-right">Importe Estimado</th>
                  <th className="py-3 px-4 text-right">Importe Pagado</th>
                  <th className="py-3 px-4 text-center">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {currentMonthExpenses.map((exp) => {
                  const catObj = MONTHLY_EXPENSE_CATEGORIES.find(c => c.id === exp.category) || { emoji: '✨', color: 'bg-slate-100' };
                  const isPaid = exp.status === 'paid';

                  return (
                    <tr key={exp.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition">
                      <td className="py-3.5 px-4">
                        <div className={`font-bold text-slate-900 dark:text-white ${isPaid ? 'text-slate-700 dark:text-slate-200' : ''}`}>
                          {exp.title}
                        </div>
                        {exp.notes && (
                          <div className="text-[11px] text-slate-400 truncate max-w-xs">
                            {exp.notes}
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                          <span>{catObj.emoji}</span>
                          <span>{exp.category}</span>
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <button
                          onClick={() =>
                            onToggleExpenseStatus(
                              exp.id,
                              isPaid ? 'planned' : 'paid',
                              isPaid ? undefined : (Number(exp.actualAmount) > 0 ? Number(exp.actualAmount) : Number(exp.estimatedAmount) || 0)
                            )
                          }
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border transition ${
                            isPaid
                              ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300 border-emerald-200'
                              : 'bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300 border-amber-200'
                          }`}
                          title="Haz clic para alternar entre Pagado y Previsto"
                        >
                          {isPaid ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Clock className="w-3.5 h-3.5" />}
                          <span>{isPaid ? 'Pagado' : 'Previsto'}</span>
                        </button>
                      </td>
                      <td className="py-3.5 px-4 text-slate-600 dark:text-slate-300">
                        <div>{exp.dueDate || 'Sin fecha fija'}</div>
                        <div className="text-[10px] text-slate-400">{exp.paymentMethod || 'Tarjeta'}</div>
                      </td>
                      <td className="py-3.5 px-4 text-right font-medium text-slate-500 dark:text-slate-400">
                        {(Number(exp.estimatedAmount) || 0).toFixed(2)} €
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="font-extrabold text-slate-900 dark:text-white">
                          {(Number(exp.actualAmount) > 0
                            ? Number(exp.actualAmount)
                            : isPaid
                              ? Number(exp.estimatedAmount) || 0
                              : 0
                          ).toFixed(2)}{' '}
                          €
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <div className="flex items-center justify-center gap-1">
                          <button
                            onClick={() => onOpenEditExpense(exp)}
                            title="Editar gasto"
                            className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => onDeleteExpense(exp.id)}
                            title="Eliminar gasto"
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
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
    </div>
  );
}

