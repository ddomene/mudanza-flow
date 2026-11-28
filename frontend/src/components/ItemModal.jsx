import React, { useState } from 'react';
import { X } from 'lucide-react';
import { ROOMS } from '../constants/options';

const POPULAR_STORES = ['IKEA', 'Amazon', 'Leroy Merlin', 'Zara Home', 'El Corte Inglés', 'Brico Depot', 'Mercadona'];

function getInitialItemData(editingItem) {
  if (editingItem) {
    return {
      title: editingItem.title || '',
      room: editingItem.room || 'Salón',
      category: editingItem.category || 'General',
      priority: editingItem.priority || 'medium',
      status: editingItem.status || 'pending',
      estimatedPrice: editingItem.estimatedPrice !== undefined ? String(editingItem.estimatedPrice) : '',
      actualPrice: editingItem.actualPrice !== undefined ? String(editingItem.actualPrice) : '',
      store: editingItem.store || '',
      url: editingItem.url || '',
      assignee: editingItem.assignee || '',
      notes: editingItem.notes || ''
    };
  }
  return {
    title: '',
    room: 'Salón',
    category: 'General',
    priority: 'medium',
    status: 'pending',
    estimatedPrice: '',
    actualPrice: '',
    store: '',
    url: '',
    assignee: '',
    notes: ''
  };
}

function ItemModalForm({ onClose, onSave, editingItem }) {
  const [formData, setFormData] = useState(() => getInitialItemData(editingItem));

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!formData.title.trim()) return;

    onSave({
      ...formData,
      estimatedPrice: Math.max(0, Number(formData.estimatedPrice) || 0),
      actualPrice: Math.max(0, Number(formData.actualPrice) || 0),
      category: formData.room
    });
    onClose();
  };

  const selectableRooms = ROOMS.filter((r) => r.id !== 'all');
  const isEditingExisting = Boolean(editingItem?.id);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in overflow-y-auto">
      <div className="w-full max-w-xl my-8 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden transition-all">
        <div className="px-6 py-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">
              {isEditingExisting ? 'Editar Artículo' : 'Nuevo Artículo para la Mudanza'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Registra los detalles, medidas y coste de tu compra
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Nombre del Artículo / Compra *
            </label>
            <input
              type="text"
              required
              placeholder="Ej: Lámpara de techo, Cortina de ducha, Juego de toallas..."
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none transition"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Estancia / Habitación
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {selectableRooms.map((r) => (
                <button
                  type="button"
                  key={r.id}
                  onClick={() => setFormData({ ...formData, room: r.id })}
                  className={`flex items-center gap-1.5 p-2 rounded-xl border text-xs font-medium text-left transition ${
                    formData.room === r.id
                      ? 'border-indigo-600 bg-indigo-50/60 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 ring-1 ring-indigo-500'
                      : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  <span>{r.emoji}</span>
                  <span className="truncate">{r.label.split('/')[0]}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Prioridad
              </label>
              <select
                value={formData.priority}
                onChange={(e) => setFormData({ ...formData, priority: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none"
              >
                <option value="urgent">🔴 Urgente (Día 1 de mudanza)</option>
                <option value="high">🟡 Alta prioridad</option>
                <option value="medium">🔵 Media prioridad</option>
                <option value="low">⚪ Deseable / Más adelante</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Estado Actual
              </label>
              <select
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none"
              >
                <option value="pending">⏳ Pendiente</option>
                <option value="cart">🛒 En Carrito</option>
                <option value="purchased">💳 Comprado (pagado)</option>
                <option value="shipped">🚚 En Camino</option>
                <option value="received">✅ Recibido en casa</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Precio Estimado (€)
              </label>
              <input
                type="number"
                min="0"
                step="0.01"
                placeholder="0.00"
                value={formData.estimatedPrice}
                onChange={(e) => setFormData({ ...formData, estimatedPrice: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Precio Real Pagado (€)
              </label>
              <input
                type="number"
                min="0"
                step="0.01"
                placeholder="Solo si ya se ha pagado"
                value={formData.actualPrice}
                onChange={(e) => setFormData({ ...formData, actualPrice: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Tienda / Proveedor
              </label>
              <input
                type="text"
                placeholder="Ej: IKEA, Amazon, Leroy Merlin..."
                value={formData.store}
                onChange={(e) => setFormData({ ...formData, store: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                Responsable (opcional)
              </label>
              <input
                type="text"
                placeholder="Ej: Persona encargada"
                value={formData.assignee}
                onChange={(e) => setFormData({ ...formData, assignee: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {POPULAR_STORES.map((s) => (
              <button
                type="button"
                key={s}
                onClick={() => setFormData({ ...formData, store: s })}
                className="px-2 py-0.5 rounded-md text-[11px] bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 transition"
              >
                {s}
              </button>
            ))}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Enlace Web / URL del Producto
            </label>
            <input
              type="url"
              placeholder="https://..."
              value={formData.url}
              onChange={(e) => setFormData({ ...formData, url: e.target.value })}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Notas, Medidas o Especificaciones
            </label>
            <textarea
              rows="2"
              placeholder="Ej: Medidas máximas 120x60cm, color blanco mate, broca de 6mm necesaria..."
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
              {isEditingExisting ? 'Guardar Cambios' : 'Añadir a la Lista'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function ItemModal({ isOpen, onClose, onSave, editingItem }) {
  if (!isOpen) return null;
  const formKey = editingItem?.id || `${editingItem?.title || 'new'}-${editingItem?.status || ''}`;
  return <ItemModalForm key={formKey} onClose={onClose} onSave={onSave} editingItem={editingItem} />;
}
