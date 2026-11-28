import React, { useState } from 'react';
import { X, Wallet, Check } from 'lucide-react';

function BudgetModalForm({ onClose, currentBudget, onSaveBudget }) {
  const [budgetVal, setBudgetVal] = useState(String(currentBudget || 0));

  const handleSubmit = (e) => {
    e.preventDefault();
    const num = Number(budgetVal);
    if (!isNaN(num) && num >= 0) {
      onSaveBudget(num);
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in">
      <div className="w-full max-w-md rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl p-6 transition-all">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
              <Wallet className="w-5 h-5" />
            </div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">
              Ajustar Presupuesto Total
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
          Define el presupuesto máximo disponible para los últimos detalles y compras de la mudanza. Te avisará automáticamente si la proyección excede este monto.
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Presupuesto en Euros (€)
            </label>
            <div className="relative">
              <input
                type="number"
                min="0"
                step="50"
                required
                value={budgetVal}
                onChange={(e) => setBudgetVal(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-base font-bold focus:ring-2 focus:ring-indigo-500 focus:outline-none"
              />
              <span className="absolute right-4 top-1/2 -translate-y-1/2 font-bold text-slate-400">
                €
              </span>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 active:scale-95 shadow-md shadow-indigo-500/25 transition"
            >
              <Check className="w-3.5 h-3.5" />
              <span>Guardar Presupuesto</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function BudgetModal({ isOpen, onClose, currentBudget, onSaveBudget }) {
  if (!isOpen) return null;
  return (
    <BudgetModalForm
      key={String(currentBudget || 0)}
      onClose={onClose}
      currentBudget={currentBudget}
      onSaveBudget={onSaveBudget}
    />
  );
}
