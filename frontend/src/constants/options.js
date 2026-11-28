export const ROOMS = [
  { id: 'all', label: 'Todas las Estancias', icon: 'Home', emoji: '🏠' },
  { id: 'Salón', label: 'Salón / Comedor', icon: 'Tv', emoji: '🛋️', color: 'text-sky-500 bg-sky-500/10' },
  { id: 'Cocina', label: 'Cocina', icon: 'UtensilsCrossed', emoji: '🍳', color: 'text-amber-500 bg-amber-500/10' },
  { id: 'Dormitorio', label: 'Dormitorio', icon: 'BedDouble', emoji: '🛏️', color: 'text-purple-500 bg-purple-500/10' },
  { id: 'Baño', label: 'Baño(s)', icon: 'Bath', emoji: '🚿', color: 'text-cyan-500 bg-cyan-500/10' },
  { id: 'Despacho', label: 'Despacho / Estudio', icon: 'Laptop', emoji: '💼', color: 'text-violet-500 bg-violet-500/10' },
  { id: 'Sótano', label: 'Sótano', icon: 'Warehouse', emoji: '🏚️', color: 'text-stone-500 bg-stone-500/10' },
  { id: 'Entrada', label: 'Recibidor / Pasillos', icon: 'DoorClosed', emoji: '🚪', color: 'text-emerald-500 bg-emerald-500/10' },
  { id: 'Terraza', label: 'Terraza / Balcón', icon: 'Palmtree', emoji: '🌿', color: 'text-lime-500 bg-lime-500/10' },
  { id: 'Calle', label: 'Calle / Exterior', icon: 'Trees', emoji: '🛣️', color: 'text-teal-500 bg-teal-500/10' },
  { id: 'General', label: 'General & Bricolaje', icon: 'Wrench', emoji: '📦', color: 'text-indigo-500 bg-indigo-500/10' },
];

export const PRIORITIES = {
  urgent: {
    label: 'Urgente (Día 1)',
    badge: 'bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300 border-rose-200/80 dark:border-rose-900',
    dot: 'bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.6)] animate-pulse',
    level: 4
  },
  high: {
    label: 'Alta',
    badge: 'bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300 border-amber-200/80 dark:border-amber-900',
    dot: 'bg-amber-500',
    level: 3
  },
  medium: {
    label: 'Media',
    badge: 'bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300 border-blue-200/80 dark:border-blue-900',
    dot: 'bg-blue-500',
    level: 2
  },
  low: {
    label: 'Deseable / Secundario',
    badge: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border-slate-200 dark:border-slate-700',
    dot: 'bg-slate-400',
    level: 1
  }
};

export const STATUSES = {
  pending: {
    key: 'pending',
    label: 'Pendiente',
    icon: 'Clock',
    badge: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border-slate-200 dark:border-slate-700',
    actionText: 'Pasar a Carrito',
    nextStatus: 'cart'
  },
  cart: {
    key: 'cart',
    label: 'En Carrito',
    icon: 'ShoppingCart',
    badge: 'bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300 border-amber-200 dark:border-amber-800',
    actionText: 'Marcar Comprado',
    nextStatus: 'purchased'
  },
  purchased: {
    key: 'purchased',
    label: 'Comprado',
    icon: 'CreditCard',
    badge: 'bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300 border-blue-200 dark:border-blue-800',
    actionText: 'Enviado / Camino',
    nextStatus: 'shipped'
  },
  shipped: {
    key: 'shipped',
    label: 'En Camino',
    icon: 'Truck',
    badge: 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800',
    actionText: 'Marcar Recibido',
    nextStatus: 'received'
  },
  received: {
    key: 'received',
    label: 'Recibido en Casa',
    icon: 'CheckCircle2',
    badge: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800',
    actionText: 'Completado',
    nextStatus: null
  }
};

export const MONTHLY_EXPENSE_CATEGORIES = [
  { id: 'Vivienda & Contrato', emoji: '🏠', color: 'bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300 border-rose-200' },
  { id: 'Transporte & Furgoneta', emoji: '🚚', color: 'bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300 border-amber-200' },
  { id: 'Bricolaje & Reforma', emoji: '🎨', color: 'bg-purple-50 text-purple-700 dark:bg-purple-950/50 dark:text-purple-300 border-purple-200' },
  { id: 'Suministros', emoji: '⚡', color: 'bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300 border-blue-200' },
  { id: 'Electrodomésticos', emoji: '🔌', color: 'bg-sky-50 text-sky-700 dark:bg-sky-950/50 dark:text-sky-300 border-sky-200' },
  { id: 'Muebles & Descanso', emoji: '🛏️', color: 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300 border-indigo-200' },
  { id: 'Textil & Hogar', emoji: '🪟', color: 'bg-pink-50 text-pink-700 dark:bg-pink-950/50 dark:text-pink-300 border-pink-200' },
  { id: 'Embalaje', emoji: '📦', color: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300 border-emerald-200' },
  { id: 'Limpieza', emoji: '🧹', color: 'bg-teal-50 text-teal-700 dark:bg-teal-950/50 dark:text-teal-300 border-teal-200' },
  { id: 'Varios', emoji: '✨', color: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border-slate-200' }
];

export const PAYMENT_METHODS = [
  'Tarjeta',
  'Transferencia',
  'Domiciliación',
  'Efectivo',
  'Bizum'
];

export const MOVING_TIPS = [
  "💡 Prepara la 'Caja Día 1': sábanas limpias, toallas, cargadores de móvil, papel higiénico y jabón.",
  "📦 Pon pegatinas de color o etiqueta con rotulador cada caja con el nombre de su habitación de destino.",
  "🔌 Saca fotos del cableado detrás de la TV y el router antes de desconectarlos para montarlo en 2 minutos.",
  "🧰 Guarda tornillos, tacos y llaves allen en bolsitas zip etiquetadas pegadas al propio mueble con cinta.",
  "🚪 Mide siempre el ancho del ascensor, escaleras y marcos de puertas antes de pedir muebles grandes."
];
