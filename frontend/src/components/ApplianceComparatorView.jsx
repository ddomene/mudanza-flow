import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import {
  WashingMachine,
  Wind,
  Utensils,
  Zap,
  Eye,
  EyeOff,
  Plus,
  PlusCircle,
  Tag,
  Volume1,
  Box,
  Leaf,
  Search,
  Table,
  LayoutGrid,
  FilterX,
  Sparkles,
  X,
  RotateCcw,
  CheckCircle2,
  HelpCircle,
  Info,
  ExternalLink,
  ArrowUpRight,
  Pencil,
  Check,
  ShoppingBag,
  AlertCircle
} from 'lucide-react';
import { api } from '../services/api';
import { getSafeHttpUrl } from '../utils/safeUrl';

// ---------------------------------------------------------------------------
// Constantes de presentación
// ---------------------------------------------------------------------------
const CATEGORY_ICONS = { washers: WashingMachine, dryers: Wind, dishwashers: Utensils };

const KPI_STYLES = {
  price: { icon: Tag, hover: 'hover:border-emerald-300 dark:hover:border-emerald-700', chip: 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400' },
  capacity: { icon: Box, hover: 'hover:border-blue-300 dark:hover:border-blue-700', chip: 'bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400' },
  noise: { icon: Volume1, hover: 'hover:border-purple-300 dark:hover:border-purple-700', chip: 'bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400' },
  consumption: { icon: Leaf, hover: 'hover:border-amber-300 dark:hover:border-amber-700', chip: 'bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400' }
};

const CLASS_STYLES = {
  'A+++': 'bg-emerald-700 text-white',
  'A++': 'bg-emerald-600 text-white',
  'A+': 'bg-emerald-500 text-white',
  A: 'bg-emerald-600 text-white',
  B: 'bg-emerald-500 text-white',
  C: 'bg-lime-500 text-slate-950',
  D: 'bg-amber-400 text-slate-950',
  E: 'bg-orange-500 text-white',
  F: 'bg-orange-600 text-white',
  G: 'bg-rose-600 text-white'
};

const LABEL_TD =
  'py-3 px-4 text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wide sticky left-0 bg-white dark:bg-slate-900 z-10 border-r border-slate-200 dark:border-slate-700 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.06)]';
const CELL_TD = 'py-3 px-4 border-r border-slate-100 dark:border-slate-800 last:border-r-0 align-top';
const INPUT_CLS =
  'w-full px-3.5 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-white border border-slate-300 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none';
const SELECT_CLS =
  'px-3 py-2 text-xs sm:text-sm font-medium bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500';
const TOP_CELL = 'bg-emerald-50/70 dark:bg-emerald-950/25';

// ---------------------------------------------------------------------------
// Utilidades
// ---------------------------------------------------------------------------
const clone = (v) => JSON.parse(JSON.stringify(v));
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

function formatMoney(value) {
  return Number(value).toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function formatNum(value) {
  return String(value).replace('.', ',');
}

function getStoreName(url) {
  if (!url) return 'tienda';
  const map = [
    ['carrefour.es', 'Carrefour'],
    ['pccomponentes.com', 'PcComponentes'],
    ['leroymerlin.es', 'Leroy Merlin'],
    ['electroprecio.com', 'Electroprecio'],
    ['mediamarkt.es', 'MediaMarkt'],
    ['elcorteingles.es', 'El Corte Inglés']
  ];
  const found = map.find(([host]) => url.includes(host));
  return found ? found[1] : 'la tienda';
}

function finalPrice(m) {
  if (m.price === null || m.price === undefined || Number(m.price) <= 0) return null;
  return Number(m.price);
}

function tierScore(group, text) {
  const t = (text || '').toLowerCase();
  for (const rule of group.tiers) {
    if (rule.any.some((k) => t.includes(k))) return rule.score;
  }
  return 1;
}

function evaluate(config, m) {
  const tiers = {};
  config.textGroups.forEach((g) => {
    tiers[g.key] = tierScore(g, m[g.key]);
  });

  const classes = config.energyClasses;
  const idx = classes.indexOf(m.energyClass);
  let points =
    idx < 0 ? config.scoring.classMax * 0.4 : config.scoring.classMax * (1 - idx / (classes.length - 1));

  config.scoring.metrics.forEach((s) => {
    const v = Number(m[s.key]);
    if (isNaN(v)) return;
    points += clamp((v - s.lo) / (s.hi - s.lo), 0, 1) * s.max;
  });

  const tierSum = Object.values(tiers).reduce((a, b) => a + b, 0);
  points += (tierSum / (config.textGroups.length * 3)) * config.scoring.tierMax;

  const quality = Math.round(points);
  const price = finalPrice(m);
  const valueRatio = price !== null && price > 0 ? (quality / price) * 100 : null;
  return { tiers, quality, valueRatio };
}

function computeWinners(config, list, evals) {
  const empty = { price: null, metrics: {}, tiers: {}, valueRatio: null };
  if (list.length <= 1) return empty;

  const prices = list.map((m) => finalPrice(m)).filter((p) => p !== null);
  const metrics = {};
  config.metrics.forEach((metric) => {
    const values = list.map((m) => Number(m[metric.key])).filter((v) => !isNaN(v));
    if (values.length === 0) return;
    metrics[metric.key] = metric.better === 'min' ? Math.min(...values) : Math.max(...values);
  });
  const tiers = {};
  config.textGroups.forEach((g) => {
    tiers[g.key] = Math.max(...list.map((m) => evals[m.id].tiers[g.key]));
  });
  const ratios = list.map((m) => evals[m.id].valueRatio).filter((r) => r !== null);

  return {
    price: prices.length > 0 ? Math.min(...prices) : null,
    metrics,
    tiers,
    valueRatio: ratios.length > 0 ? Math.max(...ratios) : null
  };
}

function buildEmptyForm(config) {
  const form = {
    name: '',
    brand: '',
    price: '',
    url: '',
    energyClass: config.energyClasses[config.defaultClassIndex ?? 0],
    height: String(config.defaultDims.height),
    width: String(config.defaultDims.width),
    depth: String(config.defaultDims.depth),
    color: ''
  };
  config.metrics.forEach((m) => {
    form[m.key] = '';
  });
  config.textGroups.forEach((g) => {
    form[g.key] = '';
  });
  return form;
}

function EnergyBadge({ energyClass }) {
  const cls = CLASS_STYLES[energyClass] || 'bg-slate-200 text-slate-800';
  const long = String(energyClass).length > 1;
  return (
    <span
      className={`inline-flex items-center justify-center ${long ? 'px-1.5 min-w-[1.75rem]' : 'w-6'} h-6 rounded-md font-extrabold text-xs shadow-sm ${cls}`}
    >
      {energyClass}
    </span>
  );
}

function BestBadge({ text = 'Mejor' }) {
  return (
    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 shrink-0">
      {text}
    </span>
  );
}

// ---------------------------------------------------------------------------
// Componente principal (genérico para cualquier categoría de electrodoméstico)
// ---------------------------------------------------------------------------
export default function ApplianceComparatorView({
  config,
  isAddModalOpen,
  setIsAddModalOpen,
  onSelectForMudanza
}) {
  const CategoryIcon = CATEGORY_ICONS[config.id] || WashingMachine;
  const emptyForm = useMemo(() => buildEmptyForm(config), [config]);

  // Datos persistidos
  const [models, setModels] = useState(() => clone(config.models));
  const [kwhInput, setKwhInput] = useState(String(config.defaultKwh));
  const [hiddenIds, setHiddenIds] = useState([]);
  const [isLoaded, setIsLoaded] = useState(false);

  // Filtros y vista
  const [searchQuery, setSearchQuery] = useState('');
  const [brandFilter, setBrandFilter] = useState('ALL');
  const [energyFilter, setEnergyFilter] = useState('ALL');
  const [heightFilter, setHeightFilter] = useState('ALL');
  const [widthFilter, setWidthFilter] = useState('ALL');
  const [depthFilter, setDepthFilter] = useState('ALL');
  const [sortBy, setSortBy] = useState('default');
  const [onlyPriced, setOnlyPriced] = useState(false);
  const [viewMode, setViewMode] = useState('table');

  // Edición de precio, modales y toast
  const [editingPriceId, setEditingPriceId] = useState(null);
  const [editingPriceValue, setEditingPriceValue] = useState('');
  const [techModal, setTechModal] = useState(null); // { group, modelId }
  const [isConfirmRestoreOpen, setIsConfirmRestoreOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [toastMsg, setToastMsg] = useState('');
  const toastTimerRef = useRef(null);
  const saveTimerRef = useRef(null);

  const showToast = useCallback((text) => {
    setToastMsg(text);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToastMsg(''), 2600);
  }, []);

  // Carga desde el servidor (o localStorage si no hay API)
  useEffect(() => {
    let mounted = true;
    api
      .getApplianceComparator(config.id, config.models, {
        kwhPrice: config.defaultKwh
      })
      .then((res) => {
        if (!mounted || !res?.data) return;
        const d = res.data;
        if (Array.isArray(d.models) && d.models.length > 0) setModels(d.models);
        if (d.kwhPrice !== undefined && !isNaN(Number(d.kwhPrice))) setKwhInput(String(d.kwhPrice));
        if (Array.isArray(d.hiddenIds)) setHiddenIds(d.hiddenIds);
        setIsLoaded(true);
      });
    return () => {
      mounted = false;
    };
  }, [config]);

  const kwhPrice = useMemo(() => {
    const v = parseFloat(kwhInput);
    return !isNaN(v) && v > 0 ? v : config.defaultKwh;
  }, [kwhInput, config.defaultKwh]);

  // Guardado con debounce (servidor + localStorage)
  useEffect(() => {
    if (!isLoaded) return;
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(() => {
      api.saveApplianceComparator(config.id, { models, kwhPrice, hiddenIds });
    }, 250);
    return () => {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    };
  }, [models, kwhPrice, hiddenIds, isLoaded, config.id]);

  // Escape cierra modales
  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== 'Escape') return;
      if (techModal) setTechModal(null);
      else if (isAddModalOpen) setIsAddModalOpen(false);
      else if (isConfirmRestoreOpen) setIsConfirmRestoreOpen(false);
      else if (editingPriceId !== null) setEditingPriceId(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [techModal, isAddModalOpen, isConfirmRestoreOpen, editingPriceId, setIsAddModalOpen]);

  const hiddenSet = useMemo(() => new Set(hiddenIds), [hiddenIds]);

  const brandOptions = useMemo(
    () => [...new Set(models.map((m) => m.brand).filter(Boolean))].sort((a, b) => a.localeCompare(b)),
    [models]
  );

  const dimOptions = useMemo(() => {
    const uniq = (prop) =>
      [...new Set(models.map((m) => Number(m[prop])).filter((v) => !isNaN(v) && v > 0))].sort((a, b) => a - b);
    return { height: uniq('height'), width: uniq('width'), depth: uniq('depth') };
  }, [models]);

  const evalMap = useMemo(() => {
    const map = {};
    models.forEach((m) => {
      map[m.id] = evaluate(config, m);
    });
    return map;
  }, [models, config]);

  const visibleModels = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    const list = models.filter((m) => {
      if (hiddenSet.has(m.id)) return false;
      if (brandFilter !== 'ALL' && (m.brand || '').toLowerCase() !== brandFilter.toLowerCase()) return false;
      if (energyFilter !== 'ALL' && m.energyClass !== energyFilter) return false;
      if (heightFilter !== 'ALL' && Number(m.height) !== Number(heightFilter)) return false;
      if (widthFilter !== 'ALL' && Number(m.width) !== Number(widthFilter)) return false;
      if (depthFilter !== 'ALL' && Number(m.depth) !== Number(depthFilter)) return false;
      if (onlyPriced && (m.price === null || m.price === undefined || Number(m.price) <= 0)) return false;
      if (q) {
        const stores = (m.otherStores || []).map((s) => s.store).join(' ');
        const groupsTxt = config.textGroups.map((g) => m[g.key]).join(' ');
        if (!`${m.name} ${m.brand} ${m.color} ${groupsTxt} ${stores}`.toLowerCase().includes(q)) return false;
      }
      return true;
    });

    const classRank = (c) => {
      const i = config.energyClasses.indexOf(c);
      return i < 0 ? 99 : i;
    };

    return [...list].sort((a, b) => {
      if (sortBy === 'value-desc') {
        const va = evalMap[a.id].valueRatio;
        const vb = evalMap[b.id].valueRatio;
        if (va === null && vb === null) return a.id - b.id;
        if (va === null) return 1;
        if (vb === null) return -1;
        return vb - va;
      }
      if (sortBy === 'price-asc') {
        const pa = finalPrice(a);
        const pb = finalPrice(b);
        return (pa !== null ? pa : Number.MAX_SAFE_INTEGER) - (pb !== null ? pb : Number.MAX_SAFE_INTEGER);
      }
      if (sortBy === 'class-asc') return classRank(a.energyClass) - classRank(b.energyClass) || a.id - b.id;
      if (sortBy.startsWith('metric:')) {
        const metric = config.metrics.find((x) => x.key === sortBy.slice(7));
        if (metric) {
          const diff = Number(a[metric.key]) - Number(b[metric.key]);
          return (metric.better === 'min' ? diff : -diff) || a.id - b.id;
        }
      }
      return a.id - b.id;
    });
  }, [
    models,
    hiddenSet,
    brandFilter,
    energyFilter,
    heightFilter,
    widthFilter,
    depthFilter,
    onlyPriced,
    searchQuery,
    sortBy,
    config,
    evalMap
  ]);

  const winners = useMemo(
    () => computeWinners(config, visibleModels, evalMap),
    [config, visibleModels, evalMap]
  );

  const annualCost = useCallback((m) => config.annualEnergy(m) * kwhPrice, [config, kwhPrice]);

  // KPIs
  const kpis = useMemo(() => {
    const cards = [];
    const priced = visibleModels
      .map((m) => ({ m, p: finalPrice(m) }))
      .filter((x) => x.p !== null)
      .sort((a, b) => a.p - b.p);

    cards.push({
      type: 'price',
      title: 'Más Económico',
      value: visibleModels.length === 0 ? '-- €' : priced.length > 0 ? `${formatMoney(priced[0].p)} €` : 'Sin precio',
      name:
        visibleModels.length === 0
          ? 'Sin modelos visibles'
          : priced.length > 0
            ? priced[0].m.name
            : 'Añade un precio para comparar'
    });

    config.metrics
      .filter((metric) => metric.kpi)
      .forEach((metric) => {
        if (visibleModels.length === 0) {
          cards.push({ type: metric.kpi.type, title: metric.kpi.title, value: `-- ${metric.unit}`, name: 'Sin modelos visibles' });
          return;
        }
        const sorted = [...visibleModels].sort((a, b) =>
          metric.better === 'min'
            ? Number(a[metric.key]) - Number(b[metric.key])
            : Number(b[metric.key]) - Number(a[metric.key])
        );
        const top = sorted[0];
        let detail = `Clase ${top.energyClass}`;
        if (metric.kpi.type === 'consumption') detail = `≈ ${formatMoney(annualCost(top))} €/año`;
        cards.push({
          type: metric.kpi.type,
          title: metric.kpi.title,
          value: `${formatNum(top[metric.key])} ${metric.unit}`,
          name: `${top.name} (${detail})`
        });
      });
    return cards;
  }, [visibleModels, config, annualCost]);

  // Acciones
  const hideModel = (id) => {
    setHiddenIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
    showToast('Modelo ocultado de la comparativa');
  };

  const restoreHidden = () => {
    setHiddenIds([]);
    showToast('Todos los modelos ocultos restaurados');
  };

  const startPriceEdit = (m) => {
    setEditingPriceId(m.id);
    setEditingPriceValue(m.price !== null && m.price !== undefined ? String(m.price) : '');
  };

  const savePriceEdit = (id) => {
    const raw = editingPriceValue.trim();
    if (raw === '' || Number(raw) <= 0) {
      setModels((prev) => prev.map((m) => (m.id === id ? { ...m, price: null } : m)));
      showToast('Precio eliminado (marcado como pendiente)');
    } else {
      const num = parseFloat(raw);
      if (!isNaN(num) && num > 0) {
        setModels((prev) => prev.map((m) => (m.id === id ? { ...m, price: num } : m)));
        showToast(`Precio actualizado: ${formatMoney(num)} €`);
      }
    }
    setEditingPriceId(null);
  };

  const resetFilters = () => {
    setSearchQuery('');
    setBrandFilter('ALL');
    setEnergyFilter('ALL');
    setHeightFilter('ALL');
    setWidthFilter('ALL');
    setDepthFilter('ALL');
    setSortBy('default');
    setOnlyPriced(false);
  };

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    brandFilter !== 'ALL' ||
    energyFilter !== 'ALL' ||
    heightFilter !== 'ALL' ||
    widthFilter !== 'ALL' ||
    depthFilter !== 'ALL' ||
    sortBy !== 'default' ||
    onlyPriced;

  const handleAddSubmit = (e) => {
    e.preventDefault();
    const name = form.name.trim();
    const rawPrice = form.price.trim();
    const maxId = models.reduce((max, m) => Math.max(max, m.id), 0);

    const next = {
      id: maxId + 1,
      name,
      brand: form.brand.trim(),
      price: rawPrice !== '' && Number(rawPrice) > 0 ? parseFloat(rawPrice) : null,
      energyClass: form.energyClass,
      height: parseFloat(form.height) || config.defaultDims.height,
      width: parseFloat(form.width) || config.defaultDims.width,
      depth: parseFloat(form.depth) || config.defaultDims.depth,
      color: form.color.trim() || 'Blanco',
      url: form.url.trim(),
      otherStores: [
        { store: 'PcComponentes', price: null, url: `https://www.pccomponentes.com/buscar/?query=${encodeURIComponent(name)}` },
        { store: 'MediaMarkt', price: null, url: `https://www.mediamarkt.es/es/search.html?query=${encodeURIComponent(name)}` },
        { store: 'El Corte Inglés', price: null, url: `https://www.elcorteingles.es/search/?s=${encodeURIComponent(name)}` },
        { store: 'Carrefour', price: null, url: `https://www.carrefour.es/?q=${encodeURIComponent(name)}` }
      ]
    };
    config.metrics.forEach((metric) => {
      const v = parseFloat(form[metric.key]);
      next[metric.key] = isNaN(v) ? 0 : v;
    });
    config.textGroups.forEach((g) => {
      next[g.key] = form[g.key].trim() || g.defaultText;
    });

    setModels((prev) => [...prev, next]);
    setForm(emptyForm);
    setIsAddModalOpen(false);
    showToast(`Modelo "${next.name}" añadido`);
  };

  const handleRestoreBase = () => {
    setModels(clone(config.models));
    setHiddenIds([]);
    resetFilters();
    setIsConfirmRestoreOpen(false);
    showToast(`Los ${config.models.length} modelos base han sido restaurados`);
  };

  const handleChoose = (m) => {
    if (!onSelectForMudanza) return;
    onSelectForMudanza(config, m, finalPrice(m), getStoreName(m.url));
  };

  // Modal glosario
  const techModalData = useMemo(() => {
    if (!techModal) return null;
    const group = config.textGroups.find((g) => g.key === techModal.group);
    if (!group) return null;
    if (techModal.modelId !== null) {
      const m = models.find((x) => x.id === techModal.modelId);
      if (!m) return null;
      const text = m[group.key] || '';
      const lower = text.toLowerCase();
      return {
        title: group.modalTitle,
        subtitle: `Análisis aplicado al modelo: ${m.name}`,
        fieldText: text,
        matches: group.glossary.filter((g) => g.keys.some((k) => lower.includes(k))),
        isSingleModel: true
      };
    }
    return {
      title: group.modalTitle,
      subtitle: 'Glosario completo de todas las tecnologías presentes en los modelos',
      fieldText: null,
      matches: group.glossary,
      isSingleModel: false
    };
  }, [techModal, models, config]);

  // -------------------------------------------------------------------------
  // Celdas de la tabla
  // -------------------------------------------------------------------------
  const renderPriceCell = (m) => {
    const price = finalPrice(m);
    const isBest = price !== null && winners.price !== null && price === winners.price;

    if (editingPriceId === m.id) {
      return (
        <div className="flex items-center gap-1">
          <input
            type="number"
            step="0.01"
            min="0"
            autoFocus
            value={editingPriceValue}
            onChange={(e) => setEditingPriceValue(e.target.value)}
            placeholder="Ej: 599"
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                savePriceEdit(m.id);
              } else if (e.key === 'Escape') setEditingPriceId(null);
            }}
            className="w-24 px-2 py-1 text-xs font-bold bg-white dark:bg-slate-800 text-slate-900 dark:text-white border border-indigo-400 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
          <button onClick={() => savePriceEdit(m.id)} title="Guardar" className="p-1 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700">
            <Check className="w-3.5 h-3.5" />
          </button>
          <button onClick={() => setEditingPriceId(null)} title="Cancelar" className="p-1 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      );
    }

    if (price === null) {
      return (
        <div className="flex flex-col items-start gap-1.5">
          <span className="text-xs font-medium text-slate-400 italic">Precio pendiente</span>
          <button onClick={() => startPriceEdit(m)} className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/60 hover:bg-indigo-100 border border-indigo-200 dark:border-indigo-800 rounded-lg transition">
            <Pencil className="w-3 h-3" />
            <span>Añadir precio</span>
          </button>
        </div>
      );
    }

    return (
      <div className="flex items-start justify-between gap-1.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-base font-extrabold text-slate-900 dark:text-white">{formatMoney(price)} €</span>
          {isBest && <BestBadge />}
        </div>
        <button onClick={() => startPriceEdit(m)} title="Editar precio" className="p-1 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 rounded-md transition shrink-0">
          <Pencil className="w-3.5 h-3.5" />
        </button>
      </div>
    );
  };

  const consumptionMetric = config.metrics.find((x) => x.key === 'consumption');
  const otherMetrics = config.metrics.filter((x) => x.key !== 'consumption');

  const tableRows = [
    { key: 'price', label: 'Precio Compra', render: renderPriceCell },
    {
      key: 'class',
      label: 'Clase Energética',
      render: (m) => (
        <div className="flex items-center gap-2">
          <EnergyBadge energyClass={m.energyClass} />
          <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">Clase {m.energyClass}</span>
        </div>
      )
    },
    consumptionMetric && {
      key: 'consumption',
      label: 'Consumo y Luz / Año',
      render: (m) => {
        const isBest = winners.metrics.consumption !== undefined && Number(m.consumption) === winners.metrics.consumption;
        return (
          <div>
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-sm font-bold text-slate-900 dark:text-white">
                {formatNum(m.consumption)} {consumptionMetric.unit}
              </span>
              {isBest && <BestBadge />}
            </div>
            <div className="text-xs font-medium text-amber-700 dark:text-amber-400 mt-0.5">
              ≈ {formatMoney(annualCost(m))} € / año
            </div>
            <div className="text-[10px] text-slate-400">{formatNum(Math.round(config.annualEnergy(m)))} kWh/año · {config.usageNote}</div>
          </div>
        );
      }
    },
    {
      key: 'five',
      label: 'Coste Total a 5 Años',
      render: (m) => {
        const energy5 = annualCost(m) * 5;
        const price = finalPrice(m);
        if (price === null) {
          return (
            <div className="text-xs text-slate-400">
              <span className="block">Añade precio compra</span>
              <span className="text-[11px] text-amber-700 dark:text-amber-400">(Luz 5 años: {formatMoney(energy5)} €)</span>
            </div>
          );
        }
        return (
          <div>
            <span className="text-sm font-bold text-slate-800 dark:text-slate-100">{formatMoney(price + energy5)} €</span>
            <span className="block text-[11px] text-slate-400">Compra + {formatMoney(energy5)} € luz</span>
          </div>
        );
      }
    },
    ...otherMetrics.map((metric) => ({
      key: metric.key,
      label: metric.label,
      render: (m) => {
        const isBest = winners.metrics[metric.key] !== undefined && Number(m[metric.key]) === winners.metrics[metric.key];
        return (
          <div className="flex items-center gap-1.5">
            <span className="text-sm font-bold text-slate-900 dark:text-white">
              {formatNum(m[metric.key])} {metric.unit}
            </span>
            {isBest && <BestBadge />}
          </div>
        );
      }
    })),
    {
      key: 'dims',
      label: 'Dimensiones (Al×An×Fo)',
      render: (m) => (
        <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
          {formatNum(m.height)} × {formatNum(m.width)} × {formatNum(m.depth)} cm
        </span>
      )
    },
    {
      key: 'color',
      label: 'Acabado / Color',
      render: (m) => <span className="text-xs font-medium text-slate-800 dark:text-slate-200">{m.color}</span>
    },
    ...config.textGroups.map((g) => ({
      key: g.key,
      labelNode: (
        <div className="flex items-center justify-between gap-1">
          <span>{g.label}</span>
          <button
            onClick={() => setTechModal({ group: g.key, modelId: null })}
            title={`Ver glosario: ${g.label}`}
            className="p-1 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/60 rounded-md transition"
          >
            <HelpCircle className="w-3.5 h-3.5" />
          </button>
        </div>
      ),
      cellClass: (m) =>
        winners.tiers[g.key] !== undefined && evalMap[m.id].tiers[g.key] === winners.tiers[g.key] ? TOP_CELL : '',
      render: (m) => {
        const isTop = winners.tiers[g.key] !== undefined && evalMap[m.id].tiers[g.key] === winners.tiers[g.key];
        return (
          <div
            onClick={() => setTechModal({ group: g.key, modelId: m.id })}
            title="Haz clic para ver qué significa cada tecnología"
            className="cursor-pointer group rounded-lg p-1 -m-1 hover:bg-white/80 dark:hover:bg-slate-800/70 transition"
          >
            <div className="flex items-start justify-between gap-1.5">
              <span className="text-xs text-slate-700 dark:text-slate-300 group-hover:text-indigo-700 dark:group-hover:text-indigo-300 leading-relaxed underline decoration-dotted decoration-slate-300 dark:decoration-slate-600 group-hover:decoration-indigo-400 underline-offset-4">
                {m[g.key]}
              </span>
              <Info className="w-3.5 h-3.5 text-slate-400 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 shrink-0 mt-0.5" />
            </div>
            {isTop && (
              <div className="mt-1.5">
                <BestBadge text={`Top ${g.label.split(' ')[0]}`} />
              </div>
            )}
          </div>
        );
      }
    })),
    {
      key: 'stores',
      label: 'Otras Tiendas (España)',
      render: (m) => {
        const stores = m.otherStores || [];
        if (stores.length === 0) return <span className="text-xs text-slate-400 italic">Sin enlaces alternativos</span>;
        return (
          <div className="space-y-1.5">
            {stores.map((t, idx) => {
              const safeUrl = getSafeHttpUrl(t.url);
              if (!safeUrl) return null;
              return (
                <a
                  key={idx}
                  href={safeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between gap-2 px-2 py-1 rounded-lg bg-slate-50 dark:bg-slate-800/70 hover:bg-indigo-50 dark:hover:bg-indigo-950/60 border border-slate-200/80 dark:border-slate-700 hover:border-indigo-200 dark:hover:border-indigo-700 text-xs transition group"
                >
                  <span className="font-medium text-slate-700 dark:text-slate-300 group-hover:text-indigo-700 dark:group-hover:text-indigo-300 truncate">{t.store}</span>
                  <span className="inline-flex items-center gap-1 font-bold text-slate-900 dark:text-white group-hover:text-indigo-700 dark:group-hover:text-indigo-300 shrink-0">
                    {t.price ? `${formatMoney(t.price)} €` : 'Ver'}
                    <ArrowUpRight className="w-3 h-3 text-slate-400 group-hover:text-indigo-600" />
                  </span>
                </a>
              );
            })}
          </div>
        );
      }
    }
  ].filter(Boolean);

  const kpiMetrics = config.metrics.filter((x) => x.kpi);

  // -------------------------------------------------------------------------
  // Render
  // -------------------------------------------------------------------------
  return (
    <div className="space-y-6">
      {/* Cabecera */}
      <section className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-sm p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-blue-600 via-indigo-600 to-cyan-500 flex items-center justify-center text-white shadow-md shadow-indigo-500/20 shrink-0">
              <CategoryIcon className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2.5 flex-wrap">
                <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                  {config.brandPrefix} <span className="text-indigo-600 dark:text-indigo-400">Pro</span>
                </h2>
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
                  Mostrando {visibleModels.length} de {models.length} modelos
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{config.subtitle}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-2 bg-amber-50 dark:bg-amber-950/40 border border-amber-200/90 dark:border-amber-800/70 px-3 py-1.5 rounded-xl">
              <Zap className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
              <label htmlFor="applianceKwh" className="text-xs font-semibold text-amber-900 dark:text-amber-200 whitespace-nowrap">Luz:</label>
              <input
                type="number"
                id="applianceKwh"
                step="0.01"
                min="0.01"
                value={kwhInput}
                onChange={(e) => setKwhInput(e.target.value)}
                className="w-16 px-2 py-0.5 text-xs font-bold text-amber-950 dark:text-amber-100 bg-white dark:bg-slate-900 border border-amber-300 dark:border-amber-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500 text-center"
              />
              <span className="text-xs font-semibold text-amber-800 dark:text-amber-300">€/kWh</span>
            </div>

            {hiddenIds.length > 0 && (
              <button onClick={restoreHidden} className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-amber-800 dark:text-amber-200 bg-amber-100 dark:bg-amber-900/50 hover:bg-amber-200 dark:hover:bg-amber-900/80 border border-amber-300 dark:border-amber-700 rounded-xl transition">
                <Eye className="w-3.5 h-3.5" />
                <span>Mostrar ocultos ({hiddenIds.length})</span>
              </button>
            )}

            <button
              onClick={() => {
                setForm(emptyForm);
                setIsAddModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-semibold text-white bg-indigo-600 rounded-xl hover:bg-indigo-700 shadow-sm transition active:scale-95"
            >
              <Plus className="w-4 h-4" />
              <span>{config.addLabel}</span>
            </button>
          </div>
        </div>

        {config.dataNote && (
          <div className="flex items-start gap-2 text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700/70 rounded-xl px-3 py-2">
            <AlertCircle className="w-3.5 h-3.5 mt-0.5 shrink-0 text-slate-400" />
            <span>{config.dataNote}</span>
          </div>
        )}
      </section>

      {/* KPIs */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((k) => {
          const style = KPI_STYLES[k.type] || KPI_STYLES.price;
          const KpiIcon = style.icon;
          return (
            <div key={k.title} className={`bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200/80 dark:border-slate-800 shadow-sm flex flex-col justify-between transition ${style.hover}`}>
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">{k.title}</span>
                <span className={`p-2 rounded-xl ${style.chip}`}>
                  <KpiIcon className="w-4 h-4" />
                </span>
              </div>
              <div className="mt-3">
                <div className="text-2xl font-extrabold text-slate-900 dark:text-white">{k.value}</div>
                <div className="text-xs font-medium text-slate-500 dark:text-slate-400 truncate mt-1" title={k.name}>{k.name}</div>
              </div>
            </div>
          );
        })}
      </section>

      {/* Filtros */}
      <section className="bg-white dark:bg-slate-900 rounded-2xl p-4 border border-slate-200/80 dark:border-slate-800 shadow-sm">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2.5 flex-1">
            <div className="relative min-w-[200px] flex-1 sm:flex-initial sm:w-52">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar modelo, marca, extra..."
                className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 placeholder-slate-400 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 transition"
              />
            </div>

            <select value={brandFilter} onChange={(e) => setBrandFilter(e.target.value)} className={SELECT_CLS}>
              <option value="ALL">Marca: Todas</option>
              {brandOptions.map((b) => (
                <option key={b} value={b}>{b}</option>
              ))}
            </select>

            <select value={energyFilter} onChange={(e) => setEnergyFilter(e.target.value)} className={SELECT_CLS}>
              <option value="ALL">Clase: Todas</option>
              {config.energyClasses.map((c) => (
                <option key={c} value={c}>Clase {c}</option>
              ))}
            </select>

            <select value={heightFilter} onChange={(e) => setHeightFilter(e.target.value)} className={SELECT_CLS}>
              <option value="ALL">Alto: Todos</option>
              {dimOptions.height.map((v) => (
                <option key={v} value={String(v)}>Alto: {formatNum(v)} cm</option>
              ))}
            </select>

            <select value={widthFilter} onChange={(e) => setWidthFilter(e.target.value)} className={SELECT_CLS}>
              <option value="ALL">Ancho: Todos</option>
              {dimOptions.width.map((v) => (
                <option key={v} value={String(v)}>Ancho: {formatNum(v)} cm</option>
              ))}
            </select>

            <select value={depthFilter} onChange={(e) => setDepthFilter(e.target.value)} className={SELECT_CLS}>
              <option value="ALL">Fondo: Todos</option>
              {dimOptions.depth.map((v) => (
                <option key={v} value={String(v)}>Fondo: {formatNum(v)} cm</option>
              ))}
            </select>

            <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} className={SELECT_CLS}>
              <option value="default">Orden: Original (1-{models.length})</option>
              <option value="value-desc">Mejor Precio / Calidad</option>
              <option value="price-asc">Más barato (precio €)</option>
              {config.metrics.map((metric) => (
                <option key={metric.key} value={`metric:${metric.key}`}>{metric.sortLabel}</option>
              ))}
              <option value="class-asc">Mejor clase energética</option>
            </select>

            <label className="inline-flex items-center gap-2 px-3 py-2 text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-700 transition select-none">
              <input type="checkbox" checked={onlyPriced} onChange={(e) => setOnlyPriced(e.target.checked)} className="w-4 h-4 text-indigo-600 rounded border-slate-300 focus:ring-indigo-500" />
              <span>Solo con precio conocido</span>
            </label>

            {hasActiveFilters && (
              <button onClick={resetFilters} className="px-3 py-2 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 rounded-xl transition">
                Limpiar filtros
              </button>
            )}
          </div>

          <div className="flex items-center justify-between sm:justify-end gap-2 pt-2 xl:pt-0 border-t xl:border-t-0 border-slate-100 dark:border-slate-800 shrink-0">
            <span className="text-xs text-slate-400 xl:hidden">Modo de visualización:</span>
            <div className="inline-flex rounded-xl bg-slate-100 dark:bg-slate-800 p-1 border border-slate-200 dark:border-slate-700">
              {[
                { id: 'table', label: 'Tabla', icon: Table },
                { id: 'cards', label: 'Tarjetas', icon: LayoutGrid }
              ].map((v) => {
                const ViewIcon = v.icon;
                return (
                  <button
                    key={v.id}
                    onClick={() => setViewMode(v.id)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition ${
                      viewMode === v.id
                        ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-300 shadow-sm'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    <ViewIcon className="w-3.5 h-3.5" />
                    <span>{v.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Contenido */}
      <section>
        {visibleModels.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-12 text-center">
            <div className="w-12 h-12 bg-slate-100 dark:bg-slate-800 text-slate-400 rounded-2xl flex items-center justify-center mx-auto mb-3">
              <FilterX className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">No hay modelos visibles con estos filtros</h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-md mx-auto">
              Prueba a limpiar los filtros o restaurar los modelos que hayas ocultado.
            </p>
            <div className="mt-4 flex items-center justify-center gap-3">
              <button onClick={resetFilters} className="px-4 py-2 text-xs sm:text-sm font-semibold text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 rounded-xl hover:bg-indigo-100 transition">
                Limpiar filtros
              </button>
              {hiddenIds.length > 0 && (
                <button onClick={restoreHidden} className="px-4 py-2 text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 rounded-xl hover:bg-slate-200 dark:hover:bg-slate-700 transition">
                  Mostrar ocultos
                </button>
              )}
            </div>
          </div>
        ) : viewMode === 'table' ? (
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-sm overflow-hidden">
            <div className="overflow-x-auto custom-scrollbar">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-100/90 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-700">
                    <th className="py-4 px-4 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 w-52 min-w-[205px] sticky left-0 bg-slate-100 dark:bg-slate-800 z-20 border-r border-slate-200 dark:border-slate-700 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.06)]">
                      Criterio / Modelo
                    </th>
                    {visibleModels.map((m) => {
                      const ev = evalMap[m.id];
                      const isTopPC = winners.valueRatio !== null && ev.valueRatio !== null && ev.valueRatio === winners.valueRatio;
                      const store = getStoreName(m.url);
                      return (
                        <th key={m.id} className="py-3.5 px-4 min-w-[245px] max-w-[265px] align-top border-r border-slate-200/80 dark:border-slate-800 last:border-r-0 bg-white dark:bg-slate-900 font-normal">
                          <div className="flex items-center justify-between gap-2 mb-1.5">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-bold uppercase tracking-wide bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                                #{m.id} · {m.brand}
                              </span>
                              <span className="inline-flex items-center px-1.5 py-0.5 rounded-md text-[10px] font-semibold bg-slate-50 dark:bg-slate-800/70 text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-700" title="Puntuación técnica sobre 100">
                                Calidad {ev.quality}/100
                              </span>
                              {isTopPC && (
                                <span className="inline-flex items-center px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-700">
                                  ★ Top P/C
                                </span>
                              )}
                            </div>
                            <button onClick={() => hideModel(m.id)} title="Ocultar este modelo para descartar" className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 rounded-lg transition shrink-0">
                              <EyeOff className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          {getSafeHttpUrl(m.url) ? (
                            <a href={getSafeHttpUrl(m.url)} target="_blank" rel="noopener noreferrer" title={`Abrir ${m.name} en ${store} (nueva pestaña)`} className="group inline-flex items-start gap-1.5 text-sm font-bold text-indigo-700 dark:text-indigo-400 hover:text-indigo-900 dark:hover:text-indigo-300 leading-snug transition">
                              <span className="underline decoration-indigo-300 dark:decoration-indigo-700 group-hover:decoration-indigo-600 underline-offset-4">{m.name}</span>
                              <ExternalLink className="w-3.5 h-3.5 shrink-0 mt-0.5 text-indigo-500 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                            </a>
                          ) : (
                            <span className="text-sm font-bold text-slate-900 dark:text-white leading-snug">{m.name}</span>
                          )}

                          {onSelectForMudanza && (
                            <div className="mt-2.5 pt-2 border-t border-slate-100 dark:border-slate-800 flex flex-col gap-2">
                              <button onClick={() => handleChoose(m)} title="Enviar a tu lista de Compras de MudanzaFlow" className="inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/50 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 border border-indigo-200/80 dark:border-indigo-800 transition">
                                <ShoppingBag className="w-3 h-3" />
                                <span>Elegir para Compras</span>
                              </button>
                            </div>
                          )}
                        </th>
                      );
                    })}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {tableRows.map((row) => (
                    <tr key={row.key} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/30 transition-colors">
                      <td className={LABEL_TD}>{row.labelNode || row.label}</td>
                      {visibleModels.map((m) => (
                        <td key={m.id} className={`${CELL_TD} ${row.cellClass ? row.cellClass(m) : ''}`}>
                          {row.render(m)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {visibleModels.map((m) => {
              const price = finalPrice(m);
              const hasPrice = price !== null;
              const energy5 = annualCost(m) * 5;
              const ev = evalMap[m.id];
              const isBestPrice = hasPrice && winners.price !== null && price === winners.price;
              const isTopPC = winners.valueRatio !== null && ev.valueRatio !== null && ev.valueRatio === winners.valueRatio;
              const store = getStoreName(m.url);
              const isBestMetric = (metric) =>
                winners.metrics[metric.key] !== undefined && Number(m[metric.key]) === winners.metrics[metric.key];

              return (
                <div key={m.id} className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-sm hover:shadow-md transition flex flex-col justify-between overflow-hidden">
                  <div className="p-4 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-[11px] font-bold uppercase tracking-wide px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                          #{m.id} · {m.brand}
                        </span>
                        <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-md bg-slate-50 dark:bg-slate-800/70 text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-700">
                          Calidad {ev.quality}/100
                        </span>
                        {isTopPC && (
                          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-700">★ Top P/C</span>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <EnergyBadge energyClass={m.energyClass} />
                        <button onClick={() => hideModel(m.id)} title="Ocultar modelo" className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 rounded-lg transition">
                          <EyeOff className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <h3 className="text-base font-bold leading-snug">
                      {getSafeHttpUrl(m.url) ? (
                        <a href={getSafeHttpUrl(m.url)} target="_blank" rel="noopener noreferrer" title={`Abrir ${m.name} en ${store} (nueva pestaña)`} className="group inline-flex items-start gap-1.5 text-indigo-700 dark:text-indigo-400 hover:text-indigo-900 dark:hover:text-indigo-300 transition">
                          <span className="underline decoration-indigo-300 dark:decoration-indigo-700 group-hover:decoration-indigo-600 underline-offset-4">{m.name}</span>
                          <ExternalLink className="w-3.5 h-3.5 shrink-0 mt-1 text-indigo-500" />
                        </a>
                      ) : (
                        <span className="text-slate-900 dark:text-white">{m.name}</span>
                      )}
                    </h3>

                    {editingPriceId === m.id ? (
                      <div className="bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 rounded-xl p-2.5 flex items-center gap-1.5">
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          autoFocus
                          value={editingPriceValue}
                          onChange={(e) => setEditingPriceValue(e.target.value)}
                          placeholder="Precio €"
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              savePriceEdit(m.id);
                            } else if (e.key === 'Escape') setEditingPriceId(null);
                          }}
                          className="w-full px-2.5 py-1 text-xs font-bold bg-white dark:bg-slate-900 text-slate-900 dark:text-white border border-indigo-400 rounded-lg focus:outline-none"
                        />
                        <button onClick={() => savePriceEdit(m.id)} className="px-2.5 py-1 text-xs font-bold bg-emerald-600 text-white rounded-lg">OK</button>
                        <button onClick={() => setEditingPriceId(null)} className="px-2 py-1 text-xs bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 rounded-lg">X</button>
                      </div>
                    ) : !hasPrice ? (
                      <div className="bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 rounded-xl p-3 flex items-center justify-between gap-2">
                        <span className="text-xs font-medium text-slate-400 italic block">Precio pendiente</span>
                        <button onClick={() => startPriceEdit(m)} className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/60 hover:bg-indigo-100 border border-indigo-200 dark:border-indigo-800 rounded-lg transition">
                          <Pencil className="w-3 h-3" />
                          <span>Añadir</span>
                        </button>
                      </div>
                    ) : (
                      <div className="bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 rounded-xl p-3 flex items-center justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-xl font-extrabold text-slate-900 dark:text-white">{formatMoney(price)} €</span>
                            {isBestPrice && <BestBadge />}
                          </div>
                          <span className="text-[11px] text-slate-500 dark:text-slate-400 block mt-0.5">
                            Total 5 años: <strong>{formatMoney(price + energy5)} €</strong>
                          </span>
                        </div>
                        <button onClick={() => startPriceEdit(m)} title="Editar precio" className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-white dark:hover:bg-slate-800 rounded-lg transition">
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}

                    {kpiMetrics.length > 0 && (
                      <div className="grid grid-cols-3 gap-1.5 text-center">
                        {kpiMetrics.map((metric) => {
                          const best = isBestMetric(metric);
                          return (
                            <div key={metric.key} className={`p-2 rounded-xl border ${best ? 'border-emerald-200 dark:border-emerald-800 bg-emerald-50/60 dark:bg-emerald-950/30' : 'border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/50'}`}>
                              <span className="text-[10px] uppercase font-semibold text-slate-400 block truncate">{metric.label.split(' ')[0]}</span>
                              <span className="text-xs font-extrabold text-slate-800 dark:text-slate-100 block">
                                {formatNum(m[metric.key])}
                                <span className="font-semibold text-[10px] text-slate-400"> {metric.unit.split('/')[0]}</span>
                              </span>
                              {best && <span className="block text-[9px] font-bold text-emerald-700 dark:text-emerald-400">Mejor</span>}
                            </div>
                          );
                        })}
                      </div>
                    )}

                    <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300 pt-1 border-t border-slate-100 dark:border-slate-800">
                      {config.metrics
                        .filter((metric) => !metric.kpi)
                        .map((metric) => (
                          <li key={metric.key} className="flex justify-between gap-2">
                            <span className="text-slate-400">{metric.label}:</span>
                            <span className="font-semibold text-slate-800 dark:text-slate-200">
                              {formatNum(m[metric.key])} {metric.unit}
                              {isBestMetric(metric) && <span className="ml-1 text-[9px] font-bold text-emerald-700 dark:text-emerald-400">Mejor</span>}
                            </span>
                          </li>
                        ))}
                      <li className="flex justify-between gap-2">
                        <span className="text-slate-400">Medidas:</span>
                        <span className="font-medium text-slate-700 dark:text-slate-300">{formatNum(m.height)}×{formatNum(m.width)}×{formatNum(m.depth)} cm</span>
                      </li>
                      <li className="flex justify-between gap-2">
                        <span className="text-slate-400">Acabado:</span>
                        <span className="font-medium text-slate-700 dark:text-slate-300 text-right">{m.color}</span>
                      </li>
                      <li className="flex justify-between gap-2">
                        <span className="text-slate-400">Luz / año:</span>
                        <span className="font-semibold text-amber-700 dark:text-amber-400">≈ {formatMoney(annualCost(m))} €/año</span>
                      </li>

                      {config.textGroups.map((g) => {
                        const isTop = winners.tiers[g.key] !== undefined && ev.tiers[g.key] === winners.tiers[g.key];
                        return (
                          <li
                            key={g.key}
                            onClick={() => setTechModal({ group: g.key, modelId: m.id })}
                            className={`cursor-pointer p-1.5 rounded-lg border text-[11px] transition ${isTop ? 'bg-emerald-50/80 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800' : 'border-transparent hover:bg-slate-50 dark:hover:bg-slate-800/60'}`}
                          >
                            <div className="flex items-start justify-between gap-1">
                              <span>
                                <strong className="text-slate-700 dark:text-slate-200">{g.label}:</strong> {m[g.key]}
                              </span>
                              <Info className="w-3.5 h-3.5 text-indigo-500 shrink-0 mt-0.5" />
                            </div>
                            {isTop && (
                              <div className="mt-1">
                                <BestBadge text={`Top ${g.label.split(' ')[0]}`} />
                              </div>
                            )}
                          </li>
                        );
                      })}
                    </ul>

                    <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1.5">Otras tiendas en España:</span>
                      <div className="flex flex-wrap gap-1.5">
                        {(m.otherStores || []).map((t, idx) => {
                          const safeUrl = getSafeHttpUrl(t.url);
                          if (!safeUrl) return null;
                          return (
                            <a key={idx} href={safeUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-50 dark:bg-slate-800 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 border border-slate-200 dark:border-slate-700 text-[11px] text-slate-700 dark:text-slate-300 hover:text-indigo-700 dark:hover:text-indigo-300 transition">
                              <span>{t.store}</span>
                              {t.price && <strong className="text-slate-900 dark:text-white">{formatMoney(t.price)}€</strong>}
                            </a>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  <div className="px-4 py-2.5 bg-slate-50 dark:bg-slate-800/60 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-3">
                      {getSafeHttpUrl(m.url) && (
                        <a href={getSafeHttpUrl(m.url)} target="_blank" rel="noopener noreferrer" className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:text-indigo-800 dark:hover:text-indigo-300 inline-flex items-center gap-1">
                          <span>Ver en {store}</span>
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </a>
                      )}
                      {onSelectForMudanza && (
                        <button onClick={() => handleChoose(m)} className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:underline inline-flex items-center gap-1" title="Enviar a tu lista de Compras">
                          <ShoppingBag className="w-3 h-3" />
                          <span>Elegir</span>
                        </button>
                      )}
                    </div>
                    <button onClick={() => hideModel(m.id)} className="text-[11px] font-medium text-slate-400 hover:text-rose-600 transition">Descartar</button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Pie */}
      <div className="bg-white/80 dark:bg-slate-900/80 rounded-2xl border border-slate-200/80 dark:border-slate-800 px-5 py-3.5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
        <p>
          <strong className="text-slate-700 dark:text-slate-200">{config.brandPrefix} Pro</strong> · Pulsa sobre{' '}
          {config.textGroups.map((g, i) => (
            <React.Fragment key={g.key}>
              {i > 0 && (i === config.textGroups.length - 1 ? ' o ' : ', ')}
              <em>{g.label}</em>
            </React.Fragment>
          ))}{' '}
          para ver la explicación de cada tecnología.
        </p>
        <button onClick={() => setIsConfirmRestoreOpen(true)} className="text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 underline transition shrink-0">
          Restaurar los {config.models.length} modelos base
        </button>
      </div>

      {/* Modal glosario */}
      {techModalData && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto" onClick={() => setTechModal(null)}>
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-2xl overflow-hidden my-8" onClick={(e) => e.stopPropagation()}>
            <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/80 dark:bg-slate-800/50">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 rounded-xl">
                  <Sparkles className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">{techModalData.title}</h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{techModalData.subtitle}</p>
                </div>
              </div>
              <button onClick={() => setTechModal(null)} className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 max-h-[72vh] overflow-y-auto text-sm text-slate-700 dark:text-slate-300">
              {techModalData.isSingleModel && (
                <div className="p-3.5 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-300 block mb-1">Equipamiento en este modelo</span>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">{techModalData.fieldText}</p>
                </div>
              )}

              {techModalData.matches.length > 0 ? (
                <div className="space-y-3">
                  {techModalData.matches.map((c, i) => (
                    <div key={i} className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 shadow-sm">
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                        <h4 className="font-bold text-slate-900 dark:text-white text-sm">{c.title}</h4>
                        <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${techModalData.isSingleModel ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800' : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'}`}>
                          {c.level}
                        </span>
                      </div>
                      <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">{c.desc}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
                  Este modelo incorpora el equipamiento estándar de su gama sin tecnologías específicas destacadas.
                </p>
              )}
            </div>

            <div className="px-6 py-3.5 bg-slate-50 dark:bg-slate-800/50 border-t border-slate-100 dark:border-slate-800 flex justify-end">
              <button onClick={() => setTechModal(null)} className="px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-indigo-600 rounded-xl hover:bg-indigo-700 transition">
                Entendido
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal añadir */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto" onClick={() => setIsAddModalOpen(false)}>
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-2xl overflow-hidden my-8" onClick={(e) => e.stopPropagation()}>
            <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/70 dark:bg-slate-800/50">
              <div className="flex items-center gap-2">
                <div className="p-1.5 bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 rounded-lg">
                  <PlusCircle className="w-4 h-4" />
                </div>
                <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">{config.addModalTitle}</h2>
              </div>
              <button onClick={() => setIsAddModalOpen(false)} className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddSubmit} className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Nombre / Modelo completo *</label>
                  <input type="text" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Ej: Bosch Serie 6 ..." className={INPUT_CLS} />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Marca *</label>
                  <input type="text" required value={form.brand} onChange={(e) => setForm({ ...form, brand: e.target.value })} placeholder="Ej: Bosch, Samsung, LG..." className={INPUT_CLS} />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Precio (€) <span className="font-normal text-slate-400">(opcional)</span>
                  </label>
                  <input type="number" step="0.01" min="0" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} placeholder="Ej: 549.00" className={INPUT_CLS} />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Enlace directo al producto (URL) *</label>
                  <input type="url" required value={form.url} onChange={(e) => setForm({ ...form, url: e.target.value })} placeholder="https://www.pccomponentes.com/..." className={INPUT_CLS} />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Clase Energética *</label>
                  <select required value={form.energyClass} onChange={(e) => setForm({ ...form, energyClass: e.target.value })} className={INPUT_CLS}>
                    {config.energyClasses.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>

                {config.metrics.map((metric) => (
                  <div key={metric.key}>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      {metric.label} ({metric.unit}) *
                    </label>
                    <input
                      type="number"
                      required
                      min={metric.form.min}
                      max={metric.form.max}
                      step={metric.form.step}
                      value={form[metric.key]}
                      onChange={(e) => setForm({ ...form, [metric.key]: e.target.value })}
                      placeholder={metric.form.placeholder}
                      className={INPUT_CLS}
                    />
                  </div>
                ))}

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Acabado / Color</label>
                  <input type="text" value={form.color} onChange={(e) => setForm({ ...form, color: e.target.value })} placeholder="Blanco" className={INPUT_CLS} />
                </div>

                <div className="grid grid-cols-3 gap-2 sm:col-span-2">
                  {[
                    { k: 'height', l: 'Alto (cm)' },
                    { k: 'width', l: 'Ancho (cm)' },
                    { k: 'depth', l: 'Fondo (cm)' }
                  ].map((d) => (
                    <div key={d.k}>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">{d.l}</label>
                      <input type="number" step="0.1" value={form[d.k]} onChange={(e) => setForm({ ...form, [d.k]: e.target.value })} className={INPUT_CLS} />
                    </div>
                  ))}
                </div>

                {config.textGroups.map((g) => (
                  <div key={g.key} className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">{g.label}</label>
                    <input type="text" value={form[g.key]} onChange={(e) => setForm({ ...form, [g.key]: e.target.value })} placeholder={g.placeholder} className={INPUT_CLS} />
                  </div>
                ))}
              </div>

              <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-3">
                <button type="button" onClick={() => setIsAddModalOpen(false)} className="px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-700 transition">
                  Cancelar
                </button>
                <button type="submit" className="px-5 py-2 text-sm font-semibold text-white bg-indigo-600 rounded-xl hover:bg-indigo-700 shadow-sm transition">
                  Guardar en comparador
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Confirmar restaurar */}
      {isConfirmRestoreOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4" onClick={() => setIsConfirmRestoreOpen(false)}>
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-md p-6 space-y-4" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start gap-3">
              <div className="p-2 bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300 rounded-xl shrink-0">
                <RotateCcw className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">Restaurar los {config.models.length} modelos base</h3>
                <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                  Se volverá al catálogo inicial de {config.title.toLowerCase()}. Se perderán los precios que hayas editado y los modelos que hayas añadido. ¿Continuar?
                </p>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button onClick={() => setIsConfirmRestoreOpen(false)} className="px-4 py-2 text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-700 transition">
                Cancelar
              </button>
              <button onClick={handleRestoreBase} className="px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-indigo-600 rounded-xl hover:bg-indigo-700 transition">
                Sí, restaurar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast */}
      {toastMsg && (
        <div className="fixed bottom-5 right-5 z-50 pointer-events-none">
          <div className="bg-slate-900 dark:bg-slate-800 text-white px-4 py-3 rounded-xl shadow-lg border border-slate-700 flex items-center gap-2.5 text-xs sm:text-sm font-medium">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{toastMsg}</span>
          </div>
        </div>
      )}
    </div>
  );
}
