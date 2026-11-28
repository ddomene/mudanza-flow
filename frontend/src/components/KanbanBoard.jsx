import React from 'react';
import { STATUSES, PRIORITIES, ROOMS } from '../constants/options';
import {
  Clock,
  ShoppingCart,
  CreditCard,
  Truck,
  CheckCircle2,
  ArrowLeft,
  ArrowRight,
  Edit2,
  Trash2,
  Plus
} from 'lucide-react';
import confetti from 'canvas-confetti';

const STATUS_ICONS = {
  pending: Clock,
  cart: ShoppingCart,
  purchased: CreditCard,
  shipped: Truck,
  received: CheckCircle2
};

const KANBAN_COLUMNS = [
  { id: 'pending', label: 'Pendiente', prev: null, next: 'cart', color: 'border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/60' },
  { id: 'cart', label: 'En Carrito', prev: 'pending', next: 'purchased', color: 'border-amber-300 dark:border-amber-900/60 bg-amber-50/40 dark:bg-amber-950/20' },
  { id: 'purchased', label: 'Comprado', prev: 'cart', next: 'shipped', color: 'border-blue-300 dark:border-blue-900/60 bg-blue-50/40 dark:bg-blue-950/20' },
  { id: 'shipped', label: 'En Camino', prev: 'purchased', next: 'received', color: 'border-indigo-300 dark:border-indigo-900/60 bg-indigo-50/40 dark:bg-indigo-950/20' },
  { id: 'received', label: 'Recibido', prev: 'shipped', next: null, color: 'border-emerald-300 dark:border-emerald-900/60 bg-emerald-50/40 dark:bg-emerald-950/20' }
];

export default function KanbanBoard({ items, onEdit, onDelete, onUpdateStatus, onAddNewInStatus }) {
  const handleMove = (item, newStatus) => {
    if (newStatus === 'received') {
      try {
        confetti({
          particleCount: 50,
          spread: 60,
          origin: { y: 0.7 }
        });
      } catch {}
    }
    const isPaidStep = ['purchased', 'shipped', 'received'].includes(newStatus);
    const nextActual = isPaidStep ? (Number(item.actualPrice) > 0 ? Number(item.actualPrice) : Number(item.estimatedPrice) || 0) : undefined;
    onUpdateStatus(item.id, newStatus, nextActual);
  };

  return (
    <div className="w-full overflow-x-auto pb-4">
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4 min-w-[1000px]">
        {KANBAN_COLUMNS.map((col) => {
          const colItems = items.filter(i => (i.status || 'pending') === col.id);
          const Icon = STATUS_ICONS[col.id] || Clock;

          const colTotal = colItems.reduce((acc, curr) => {
            const val = curr.actualPrice > 0 ? curr.actualPrice : (curr.estimatedPrice || 0);
            return acc + Number(val);
          }, 0);

          return (
            <div
              key={col.id}
              className={`rounded-3xl border ${col.color} p-3.5 flex flex-col min-h-[480px] shadow-sm`}
            >
              {/* Column Header */}
              <div className="flex items-center justify-between gap-1 pb-3 mb-2 border-b border-slate-200/60 dark:border-slate-800">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-xl bg-white dark:bg-slate-800 flex items-center justify-center text-slate-700 dark:text-slate-300 shadow-sm">
                    <Icon className="w-3.5 h-3.5" />
                  </div>
                  <div>
                    <h3 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                      {col.label}
                    </h3>
                    <div className="text-[10px] text-slate-400">
                      Total: <strong>{colTotal.toFixed(2)} €</strong>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1">
                  <span className="w-5 h-5 rounded-full bg-slate-200 dark:bg-slate-800 text-[11px] font-bold text-slate-700 dark:text-slate-300 flex items-center justify-center">
                    {colItems.length}
                  </span>
                  {onAddNewInStatus && (
                    <button
                      onClick={() => onAddNewInStatus(col.id)}
                      title={`Añadir artículo en estado ${col.label}`}
                      className="p-1 rounded-lg text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-white dark:hover:bg-slate-800 transition"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {/* Column Cards */}
              <div className="flex-1 space-y-2.5 overflow-y-auto max-h-[620px] pr-0.5">
                {colItems.length === 0 ? (
                  <div className="h-32 border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl flex flex-col items-center justify-center text-slate-400 text-xs text-center p-3">
                    <span>Sin artículos aquí</span>
                  </div>
                ) : (
                  colItems.map((item) => {
                    const priorityInfo = PRIORITIES[item.priority] || PRIORITIES.medium;
                    const roomObj = ROOMS.find(r => r.id === item.room) || { emoji: '📦', label: item.room || 'General' };

                    return (
                      <div
                        key={item.id}
                        className="p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-sm hover:shadow-md transition-all group"
                      >
                        {/* Top: Room & Priority */}
                        <div className="flex items-center justify-between gap-1.5 mb-2">
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                            <span>{roomObj.emoji}</span>
                            <span className="truncate max-w-[80px]">{item.room || 'General'}</span>
                          </span>

                          <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[10px] font-semibold border ${priorityInfo.badge}`}>
                            <span className={`w-1 h-1 rounded-full ${priorityInfo.dot}`} />
                            <span className="truncate">{priorityInfo.label.split(' ')[0]}</span>
                          </span>
                        </div>

                        {/* Title */}
                        <h4 className={`text-xs font-bold text-slate-900 dark:text-white line-clamp-2 leading-snug mb-1.5 ${
                          item.status === 'received' ? 'line-through text-slate-400 dark:text-slate-500' : ''
                        }`}>
                          {item.title}
                        </h4>

                        {/* Notes */}
                        {item.notes && (
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-1 bg-slate-50 dark:bg-slate-800/40 px-2 py-1 rounded-md mb-2">
                            {item.notes}
                          </p>
                        )}

                        {/* Price & Store */}
                        <div className="flex items-center justify-between text-xs mb-2.5">
                          <span className="font-extrabold text-slate-900 dark:text-white">
                            {(Number(item.actualPrice) > 0 ? Number(item.actualPrice) : Number(item.estimatedPrice) || 0).toFixed(2)} €
                          </span>
                          {item.store && (
                            <span className="text-[10px] text-slate-400 truncate max-w-[90px]">
                              {item.store}
                            </span>
                          )}
                        </div>

                        {/* Footer: Quick Move and Edit/Delete */}
                        <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800">
                          {/* Move Left */}
                          {col.prev ? (
                            <button
                              onClick={() => handleMove(item, col.prev)}
                              title={`Mover a ${STATUSES[col.prev]?.label || col.prev}`}
                              className="p-1 rounded-lg text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
                            >
                              <ArrowLeft className="w-3.5 h-3.5" />
                            </button>
                          ) : <div className="w-5" />}

                          {/* Edit / Delete */}
                          <div className="flex items-center gap-1">
                            <button
                              onClick={() => onEdit(item)}
                              title="Editar"
                              className="p-1 rounded-lg text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition"
                            >
                              <Edit2 className="w-3 h-3" />
                            </button>
                            <button
                              onClick={() => onDelete(item.id)}
                              title="Borrar"
                              className="p-1 rounded-lg text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 transition"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>

                          {/* Move Right */}
                          {col.next ? (
                            <button
                              onClick={() => handleMove(item, col.next)}
                              title={`Mover a ${STATUSES[col.next]?.label || col.next}`}
                              className="p-1 rounded-lg text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 transition"
                            >
                              <ArrowRight className="w-3.5 h-3.5" />
                            </button>
                          ) : <div className="w-5" />}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

