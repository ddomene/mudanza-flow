import React, { useState } from 'react';
import { X, Receipt } from 'lucide-react';
import { MONTHLY_EXPENSE_CATEGORIES, PAYMENT_METHODS } from '../constants/options';

function getInitialExpenseData(editingExpense, currentMonthKey, availableMonths) {
  if (editingExpense) {
    return {
      month: editingExpense.month || currentMonthKey || '',
      title: editingExpense.title || '',
      category: editingExpense.category || 'Vivienda & Contrato',
      estimatedAmount: editingExpense.estimatedAmount !== undefined ? String(editingExpense.estimatedAmount) : '',
      actualAmount: editingExpense.actualAmount !== undefined ? String(editingExpense.actualAmount) : '',
      status: editingExpense.status || 'planned',
      dueDate: editingExpense.dueDate || '',
      paymentMethod: editingExpense.paymentMethod || 'Tarjeta',
      notes: editingExpense.notes || ''
    };
  }
  return {
    month: currentMonthKey || availableMonths[0]?.month || '',
    title: '',
    category: 'Vivienda & Contrato',
    estimatedAmount: '',
    actualAmount: '',
    status: 'planned',
    dueDate: '',
    paymentMethod: 'Tarjeta',
    notes: ''
  };
}

function MonthlyExpenseForm({ onClose, onSave, editingExpense, availableMonths, currentMonthKey }) {
  const [formData, setFormData] = useState(() =>
    getInitialExpenseData(editingExpense, currentMonthKey, availableMonths)
  );

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!formData.title.trim() || !formData.month) return;

    onSave({
      ...formData,
      estimatedAmount: Math.max(0, Number(formData.estimatedAmount) || 0),
      actualAmount: Math.max(0, Number(formData.actualAmount) || 0)
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in overflow-y-auto">
      <div className="w-full max-w-lg my-8 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden transition-all">
        <div className="px-6 py-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
              <Receipt className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                {editingExpense ? 'Editar Gasto del Mes' : 'Nuevo Gasto / Partida'}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Registra un gasto previsto o pagado para este mes
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Mes Asignado *
            </label>
            <select
              required
              value={formData.month}
              onChange={(e) => setFormData({ ...formData, month: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none"
            >
              {availableMonths.map((m) => (
                <option key={m.month} value={m.month}>
                  {m.name || m.month} ({m.budget} € pres.)
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Concepto / Nombre del Gasto *
            </label>
            <input
              type="text"
              required
              placeholder="Ej: Fianza piso, Furgoneta, Alta luz y agua, Colchón..."
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Categoría del Gasto
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {MONTHLY_EXPENSE_CATEGORIES.map((cat) => (
                <button
                  type="button"
                  key={cat.id}
                  onClick={() => setFormData({ ...formData, category: cat.id })}
                  className={`flex items-center gap-1.5 p-2 rounded-xl border text-xs font-medium text-left transition ${
                    formData.category === cat.id
                      ? 'border-indigo-600 bg-indigo-50/60 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 ring-1 ring-indigo-500'
                      : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  <span>{cat.emoji}</span>
                  <span className="truncate">{cat.id}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Importe Estimado (€) *
              </label>
              <input
                type="number"
                min="0"
                step="0.01"
                required
                placeholder="0.00"
                value={formData.estimatedAmount}
                onChange={(e) => setFormData({ ...formData, estimatedAmount: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Importe Real Pagado (€)
              </label>
              <input
                type="number"
                min="0"
                step="0.01"
                placeholder="Solo si ya se ha pagado"
                value={formData.actualAmount}
                onChange={(e) => setFormData({ ...formData, actualAmount: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Estado
              </label>
              <select
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none"
              >
                <option value="planned">⏳ Previsto (Por pagar)</option>
                <option value="paid">💳 Pagado (Desembolsado)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Método de Pago
              </label>
              <select
                value={formData.paymentMethod}
                onChange={(e) => setFormData({ ...formData, paymentMethod: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none"
              >
                {PAYMENT_METHODS.map((pm) => (
                  <option key={pm} value={pm}>
                    {pm}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Fecha de Pago / Límite
            </label>
            <input
              type="date"
              value={formData.dueDate}
              onChange={(e) => setFormData({ ...formData, dueDate: e.target.value })}
              className="w-full px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Notas, Justificante o Detalles
            </label>
            <textarea
              rows="2"
              placeholder="Ej: Número de cuenta, incluye fianza retornable, seguro contratado..."
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none resize-none"
            />
          </div>

          <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 active:scale-95 shadow-md shadow-indigo-500/25 transition"
            >
              {editingExpense ? 'Guardar Cambios' : 'Añadir Gasto'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function MonthlyExpenseModal({
  isOpen,
  onClose,
  onSave,
  editingExpense,
  availableMonths = [],
  currentMonthKey
}) {
  if (!isOpen) return null;
  return (
    <MonthlyExpenseForm
      key={editingExpense?.id || `new-${currentMonthKey}`}
      onClose={onClose}
      onSave={onSave}
      editingExpense={editingExpense}
      availableMonths={availableMonths}
      currentMonthKey={currentMonthKey}
    />
  );
}
