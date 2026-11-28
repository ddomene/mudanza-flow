import React from 'react';
import { PRIORITIES, STATUSES, ROOMS } from '../constants/options';
import { getSafeHttpUrl } from '../utils/safeUrl';
import {
  ExternalLink,
  Edit2,
  Trash2,
  Clock,
  ShoppingCart,
  CreditCard,
  Truck,
  CheckCircle2,
  Store,
  ArrowRight
} from 'lucide-react';
import confetti from 'canvas-confetti';

const STATUS_ICONS = {
  pending: Clock,
  cart: ShoppingCart,
  purchased: CreditCard,
  shipped: Truck,
  received: CheckCircle2
};

export default function ItemCard({ item, onEdit, onDelete, onUpdateStatus }) {
  const priorityInfo = PRIORITIES[item.priority] || PRIORITIES.medium;
  const statusInfo = STATUSES[item.status] || STATUSES.pending;
  const StatusIcon = STATUS_ICONS[item.status] || Clock;

  const roomObj = ROOMS.find(r => r.id === item.room) || { emoji: '📦', label: item.room || 'General' };

  const handleNextStatus = () => {
    if (statusInfo.nextStatus) {
      if (statusInfo.nextStatus === 'received') {
        try {
          confetti({
            particleCount: 50,
            spread: 60,
            origin: { y: 0.7 }
          });
        } catch {}
      }
      const isPaidStep = ['purchased', 'shipped', 'received'].includes(statusInfo.nextStatus);
      const nextActual = isPaidStep ? (Number(item.actualPrice) > 0 ? Number(item.actualPrice) : Number(item.estimatedPrice) || 0) : undefined;
      onUpdateStatus(item.id, statusInfo.nextStatus, nextActual);
    }
  };

  const actualPrice = Number(item.actualPrice) || 0;
  const estimatedPrice = Number(item.estimatedPrice) || 0;
  const hasSavings = actualPrice > 0 && estimatedPrice > 0 && actualPrice < estimatedPrice;
  const priceDiff = actualPrice > 0 ? (estimatedPrice - actualPrice) : 0;
  const safeStoreUrl = getSafeHttpUrl(item.url);

  return (
    <div className={`group relative rounded-2xl bg-white dark:bg-slate-900 border transition-all duration-200 hover:shadow-lg flex flex-col justify-between ${
      item.status === 'received'
        ? 'border-emerald-200/60 dark:border-emerald-950/60 opacity-90'
        : 'border-slate-200/80 dark:border-slate-800 hover:border-indigo-300 dark:hover:border-indigo-800'
    }`}>
      {/* Top Banner & Chips */}
      <div className="p-4 sm:p-5 pb-3">
        <div className="flex items-center justify-between gap-2 mb-3">
          {/* Room Chip */}
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
            <span>{roomObj.emoji}</span>
            <span>{item.room || 'General'}</span>
          </span>

          <div className="flex items-center gap-1.5">
            {/* Priority Badge */}
            <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-semibold border ${priorityInfo.badge}`}>
              <span className={`w-1.5 h-1.5 rounded-full ${priorityInfo.dot}`} />
              <span>{priorityInfo.label}</span>
            </span>

            {/* Status Badge */}
            <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${statusInfo.badge}`}>
              <StatusIcon className="w-3 h-3" />
              <span>{statusInfo.label}</span>
            </span>
          </div>
        </div>

        {/* Title */}
        <h3 className={`text-base font-bold text-slate-900 dark:text-white leading-snug ${
          item.status === 'received' ? 'line-through text-slate-400 dark:text-slate-500' : ''
        }`}>
          {item.title}
        </h3>

        {/* Notes & Measurements */}
        {item.notes && (
          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400 line-clamp-2 bg-slate-50 dark:bg-slate-800/50 p-2 rounded-lg border border-slate-100 dark:border-slate-800/80">
            {item.notes}
          </p>
        )}

        {/* Store & Assignee */}
        <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
          {item.store && (
            <div className="flex items-center gap-1">
              <Store className="w-3.5 h-3.5 text-slate-400" />
              {safeStoreUrl ? (
                <a
                  href={safeStoreUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-medium text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-0.5"
                >
                  <span>{item.store}</span>
                  <ExternalLink className="w-2.5 h-2.5" />
                </a>
              ) : (
                <span className="font-medium text-slate-700 dark:text-slate-300">{item.store}</span>
              )}
            </div>
          )}

          {item.assignee && (
            <div className="flex items-center gap-1">
              <span className="w-4 h-4 rounded-full bg-slate-200 dark:bg-slate-700 text-[10px] font-bold flex items-center justify-center text-slate-600 dark:text-slate-300">
                {item.assignee.charAt(0).toUpperCase()}
              </span>
              <span>{item.assignee}</span>
            </div>
          )}
        </div>
      </div>

      {/* Pricing & Footer Actions */}
      <div className="px-4 sm:px-5 py-3 border-t border-slate-100 dark:border-slate-800/80 bg-slate-50/50 dark:bg-slate-900/50 rounded-b-2xl">
        <div className="flex items-center justify-between mb-3">
          <div>
            <div className="text-[11px] font-medium text-slate-400 dark:text-slate-500 uppercase tracking-wider">
              {actualPrice > 0 ? 'Precio Pagado' : 'Precio Estimado'}
            </div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-lg font-black text-slate-900 dark:text-white">
                {(actualPrice > 0 ? actualPrice : estimatedPrice).toFixed(2)} €
              </span>
              {actualPrice > 0 && estimatedPrice > 0 && (
                <span className="text-xs text-slate-400 line-through">
                  {estimatedPrice.toFixed(2)} €
                </span>
              )}
            </div>
          </div>

          {hasSavings && (
            <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/50 px-2 py-0.5 rounded-full border border-emerald-200/60 dark:border-emerald-800">
              Ahorro {priceDiff.toFixed(2)} €
            </span>
          )}
        </div>

        {/* Action Bar */}
        <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200/60 dark:border-slate-800">
          {/* Quick status button */}
          {statusInfo.nextStatus ? (
            <button
              onClick={handleNextStatus}
              className="flex-1 inline-flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-xl text-xs font-semibold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/40 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 active:scale-95 transition"
            >
              <span>{statusInfo.actionText}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          ) : (
            <div className="flex-1 text-center py-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400 flex items-center justify-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Listo en nueva casa</span>
            </div>
          )}

          {/* Quick status dropdown selector */}
          <select
            value={item.status}
            onChange={(e) => onUpdateStatus(item.id, e.target.value)}
            className="text-xs py-1.5 px-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 focus:outline-none"
            title="Cambiar estado"
          >
            {Object.keys(STATUSES).map((stKey) => (
              <option key={stKey} value={stKey}>
                {STATUSES[stKey].label}
              </option>
            ))}
          </select>

          {/* Edit & Delete */}
          <div className="flex items-center gap-1">
            <button
              onClick={() => onEdit(item)}
              title="Editar artículo"
              className="p-1.5 text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition"
            >
              <Edit2 className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => onDelete(item.id)}
              title="Eliminar artículo"
              className="p-1.5 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 rounded-lg transition"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

