import React, { useState } from 'react';
import { X, Calendar, Check } from 'lucide-react';

const MONTH_NAMES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'
];

function getInitialMonthData(editingMonth) {
  if (editingMonth) {
    return {
      month: editingMonth.month || '',
      name: editingMonth.name || '',
      budget: editingMonth.budget !== undefined ? String(editingMonth.budget) : '',
      notes: editingMonth.notes || ''
    };
  }
  const now = new Date();
  const yr = now.getFullYear();
  const mo = String(now.getMonth() + 1).padStart(2, '0');
  return {
    month: `${yr}-${mo}`,
    name: `${MONTH_NAMES[now.getMonth()]} ${yr}`,
    budget: '1200',
    notes: ''
  };
}

function MonthBudgetConfigForm({ onClose, onSave, editingMonth }) {
  const [formData, setFormData] = useState(() => getInitialMonthData(editingMonth));

  const handleMonthChange = (e) => {
    const val = e.target.value;
    let autoName = formData.name;
    if (val && (!editingMonth || !formData.name)) {
      const [year, month] = val.split('-');
      const mIdx = parseInt(month, 10) - 1;
      if (MONTH_NAMES[mIdx]) {
        autoName = `${MONTH_NAMES[mIdx]} ${year}`;
      }
    }
    setFormData({ ...formData, month: val, name: autoName });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!formData.month) return;

    onSave({
      month: formData.month,
      name: formData.name || formData.month,
      budget: Math.max(0, Number(formData.budget) || 0),
      notes: formData.notes || ''
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in">
      <div className="w-full max-w-md rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl p-6 transition-all">
        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
              <Calendar className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                {editingMonth ? 'Modificar Presupuesto del Mes' : 'Nuevo Mes de Gastos'}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Fija un límite mensual para controlar el gasto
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

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Mes (Año y Mes) *
            </label>
            <input
              type="month"
              required
              disabled={!!editingMonth}
              value={formData.month}
              onChange={handleMonthChange}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm font-medium focus:ring-2 focus:ring-indigo-500 focus:outline-none disabled:opacity-60"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Nombre Visible del Mes
            </label>
            <input
              type="text"
              required
              placeholder="Ej: Octubre 2026, Mes de Mudanza..."
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Presupuesto Asignado para este Mes (€) *
            </label>
            <div className="relative">
              <input
                type="number"
                min="0"
                step="50"
                required
                placeholder="0.00"
                value={formData.budget}
                onChange={(e) => setFormData({ ...formData, budget: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-base font-bold focus:ring-2 focus:ring-indigo-500 focus:outline-none"
              />
              <span className="absolute right-4 top-1/2 -translate-y-1/2 font-bold text-slate-400">
                €
              </span>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Objetivo o Notas del Mes
            </label>
            <input
              type="text"
              placeholder="Ej: Fianza y pintura; Mudanza grande; Compras finales..."
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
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
              <span>{editingMonth ? 'Guardar Cambios' : 'Crear Mes'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function MonthBudgetConfigModal({ isOpen, onClose, onSave, editingMonth }) {
  if (!isOpen) return null;
  return (
    <MonthBudgetConfigForm
      key={editingMonth?.month || 'new-month'}
      onClose={onClose}
      onSave={onSave}
      editingMonth={editingMonth}
    />
  );
}
