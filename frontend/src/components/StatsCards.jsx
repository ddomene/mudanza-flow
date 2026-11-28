import React from 'react';
import { Wallet, CreditCard, ShoppingBag, CheckCircle, TrendingUp, AlertTriangle, Edit3 } from 'lucide-react';

export default function StatsCards({ stats, onEditBudget }) {
  if (!stats) return null;

  const {
    budget = 0,
    spentTotal = 0,
    estimatedPending = 0,
    totalEstimatedOverall = 0,
    remainingBudget = 0,
    completionPercentage = 0,
    totalItems = 0,
    statusCounts = { pending: 0, cart: 0, purchased: 0, shipped: 0, received: 0 }
  } = stats;

  const completedCount = (statusCounts.purchased || 0) + (statusCounts.shipped || 0) + (statusCounts.received || 0);
  const pendingCount = (statusCounts.pending || 0) + (statusCounts.cart || 0);
  const isOverBudget = totalEstimatedOverall > budget && budget > 0;
  const budgetUsagePercent = budget > 0 ? Math.min(Math.round((spentTotal / budget) * 100), 100) : 0;

  return (
    <div className="space-y-4">
      {/* 4 Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Presupuesto Total */}
        <div className="relative group p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm hover:shadow-md transition-all">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Presupuesto Total
            </span>
            <div className="w-9 h-9 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
              <Wallet className="w-5 h-5" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
              {budget > 0 ? `${budget.toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €` : '0,00 €'}
            </span>
            <button
              onClick={onEditBudget}
              title="Modificar límite de presupuesto"
              className="opacity-70 group-hover:opacity-100 text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 transition p-1"
            >
              <Edit3 className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="mt-3 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            {budget > 0 ? (
              <>
                <span>Margen restante:</span>
                <span className={`font-semibold ${remainingBudget >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
                  {remainingBudget.toFixed(2)} €
                </span>
              </>
            ) : (
              <span className="text-slate-400 italic">Pulsa en el lápiz para fijar presupuesto</span>
            )}
          </div>
        </div>

        {/* Card 2: Gastado Real */}
        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm hover:shadow-md transition-all">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Gastado Pagado
            </span>
            <div className="w-9 h-9 rounded-xl bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 flex items-center justify-center">
              <CreditCard className="w-5 h-5" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
              {spentTotal.toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €
            </span>
            {budget > 0 && (
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                ({budgetUsagePercent}% pres.)
              </span>
            )}
          </div>
          <div className="mt-3">
            <div className="w-full bg-slate-100 dark:bg-slate-800 h-1.5 rounded-full overflow-hidden">
              <div
                className="bg-blue-500 h-full rounded-full transition-all duration-500"
                style={{ width: `${budgetUsagePercent}%` }}
              />
            </div>
          </div>
        </div>

        {/* Card 3: Pendiente Estimado */}
        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm hover:shadow-md transition-all">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Pendiente Estimado
            </span>
            <div className="w-9 h-9 rounded-xl bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 flex items-center justify-center">
              <ShoppingBag className="w-5 h-5" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
              {estimatedPending.toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €
            </span>
            <span className="text-xs font-medium text-amber-600 dark:text-amber-400">
              {pendingCount} items
            </span>
          </div>
          <div className="mt-3 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Total proyectado:</span>
            <span className="font-semibold text-slate-700 dark:text-slate-300">
              {totalEstimatedOverall.toFixed(2)} €
            </span>
          </div>
        </div>

        {/* Card 4: Progreso Global */}
        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-sm hover:shadow-md transition-all">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Progreso Mudanza
            </span>
            <div className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <CheckCircle className="w-5 h-5" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
              {completionPercentage}%
            </span>
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {completedCount} de {totalItems} listos
            </span>
          </div>
          <div className="mt-3">
            <div className="w-full bg-slate-100 dark:bg-slate-800 h-1.5 rounded-full overflow-hidden">
              <div
                className="bg-emerald-500 h-full rounded-full transition-all duration-500"
                style={{ width: `${completionPercentage}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Financial Health Banner */}
      {budget === 0 ? (
        <div className="p-3.5 rounded-xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 flex items-center justify-between text-xs sm:text-sm text-slate-700 dark:text-slate-300">
          <div className="flex items-center gap-2">
            <Wallet className="w-4 h-4 text-indigo-500 flex-shrink-0" />
            <span>
              <strong>Presupuesto sin definir:</strong> Aún no has fijado un límite de gasto global.
            </span>
          </div>
          <button
            onClick={onEditBudget}
            className="ml-2 font-semibold text-indigo-600 dark:text-indigo-400 underline hover:no-underline flex-shrink-0"
          >
            Fijar Presupuesto
          </button>
        </div>
      ) : isOverBudget ? (
        <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200/80 dark:border-rose-900 flex items-center justify-between text-xs sm:text-sm text-rose-700 dark:text-rose-300">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-500 flex-shrink-0" />
            <span>
              <strong>Alerta de presupuesto:</strong> El gasto total proyectado ({totalEstimatedOverall.toFixed(2)} €) supera tu límite fijado de {budget} € por <strong>{(totalEstimatedOverall - budget).toFixed(2)} €</strong>.
            </span>
          </div>
          <button
            onClick={onEditBudget}
            className="ml-2 font-semibold underline hover:no-underline flex-shrink-0"
          >
            Ajustar
          </button>
        </div>
      ) : (
        <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200/80 dark:border-emerald-900 flex items-center justify-between text-xs sm:text-sm text-emerald-800 dark:text-emerald-300">
          <div className="flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-emerald-600 dark:text-emerald-400 flex-shrink-0" />
            <span>
              <strong>Finanzas saludables:</strong> Proyección de ahorro de <strong>{(budget - totalEstimatedOverall).toFixed(2)} €</strong> sobre tu presupuesto inicial.
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
