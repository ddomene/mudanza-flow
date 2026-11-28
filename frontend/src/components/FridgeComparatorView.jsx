import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import {
  Refrigerator,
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
  ShoppingBag
} from 'lucide-react';
import {
  DICCIONARIO_TECNICO,
  INITIAL_FRIDGES,
  DEFAULT_KWH_PRICE
} from '../data/fridgesData';
import { api } from '../services/api';
import { getSafeHttpUrl } from '../utils/safeUrl';

function formatearMoneda(valor) {
  return Number(valor).toLocaleString('es-ES', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
}

function getStoreNameFromUrl(url) {
  if (!url) return 'tienda';
  if (url.includes('carrefour.es')) return 'Carrefour';
  if (url.includes('pccomponentes.com')) return 'PcComponentes';
  if (url.includes('leroymerlin.es')) return 'Leroy Merlin';
  if (url.includes('electroprecio.com')) return 'Electroprecio';
  if (url.includes('mediamarkt.es')) return 'MediaMarkt';
  if (url.includes('elcorteingles.es')) return 'El Corte Inglés';
  return 'la tienda';
}

function calcularPrecioFinal(modelo) {
  if (modelo.price === null || modelo.price === undefined || Number(modelo.price) <= 0) {
    return null;
  }
  return Number(modelo.price);
}

function evaluarModelo(m) {
  const coolingTxt = (m.cooling || '').toLowerCase();
  let coolingScore = 1;
  if (
    coolingTxt.includes('twin cooling') ||
    coolingTxt.includes('doble circuito') ||
    coolingTxt.includes('dual no frost')
  ) {
    coolingScore = 3;
  } else if (
    coolingTxt.includes('doorcooling') ||
    coolingTxt.includes('metal cooling') ||
    coolingTxt.includes('linearcooling') ||
    coolingTxt.includes('6th sense')
  ) {
    coolingScore = 2;
  }

  const drawersTxt = (m.drawers || '').toLowerCase();
  let drawersScore = 1;
  if (
    (drawersTxt.includes('optimal fresh+') ||
      drawersTxt.includes('freshconverter') ||
      drawersTxt.includes('vitafresh') ||
      drawersTxt.includes('extracold') ||
      drawersTxt.includes('activ0')) &&
    (drawersTxt.includes('humidity') ||
      drawersTxt.includes('freshbalancer') ||
      drawersTxt.includes('xxl') ||
      drawersTxt.includes('extrafresh') ||
      drawersTxt.includes('fresh box'))
  ) {
    drawersScore = 3;
  } else if (
    drawersTxt.includes('0°c') ||
    drawersTxt.includes('0°') ||
    drawersTxt.includes('freshconverter') ||
    drawersTxt.includes('optimal fresh') ||
    drawersTxt.includes('vitafresh')
  ) {
    drawersScore = 2;
  }

  const extrasTxt = (m.extras || '').toLowerCase();
  let extrasScore = 1;
  let puntosExtras = 0;
  if (extrasTxt.includes('spacemax')) puntosExtras += 2;
  if (extrasTxt.includes('ai energy')) puntosExtras += 2;
  if (extrasTxt.includes('wi-fi')) puntosExtras += 1;
  if (
    extrasTxt.includes('metal cooling') ||
    extrasTxt.includes('flexinterior') ||
    extrasTxt.includes('display') ||
    extrasTxt.includes('cristal')
  ) {
    puntosExtras += 2;
  }
  if (extrasTxt.includes('botellero') || extrasTxt.includes('plegable')) puntosExtras += 1;
  if (puntosExtras >= 4) extrasScore = 3;
  else if (puntosExtras >= 2) extrasScore = 2;

  const classPoints = { A: 25, B: 18, C: 12, D: 6, E: 3 }[m.energyClass] || 10;
  const capPoints = Math.min(22, Math.max(0, ((Number(m.capTotal) - 340) / 75) * 22));
  const noisePoints = Math.min(18, Math.max(0, ((38 - Number(m.noise)) / 9) * 18));
  const energyPoints = Math.min(15, Math.max(0, ((185 - Number(m.consumption)) / 80) * 15));
  const techPoints = ((coolingScore + drawersScore + extrasScore) / 9) * 20;

  const qualityScore = Math.round(classPoints + capPoints + noisePoints + energyPoints + techPoints);
  const precioFinal = calcularPrecioFinal(m);
  const valueRatio = precioFinal !== null && precioFinal > 0 ? (qualityScore / precioFinal) * 100 : null;

  return { coolingScore, drawersScore, extrasScore, qualityScore, valueRatio };
}

function calcularGanadores(lista) {
  if (lista.length <= 1) {
    return {
      minPrice: null,
      minNoise: null,
      maxCapTotal: null,
      maxCapFridge: null,
      maxCapFreezer: null,
      minConsumption: null,
      maxCoolingScore: null,
      maxDrawersScore: null,
      maxExtrasScore: null,
      maxValueRatio: null
    };
  }
  const preciosFinales = lista.map((m) => calcularPrecioFinal(m)).filter((p) => p !== null);
  const evals = lista.map((m) => evaluarModelo(m));
  const ratiosValidos = evals.map((e) => e.valueRatio).filter((r) => r !== null);

  return {
    minPrice: preciosFinales.length > 0 ? Math.min(...preciosFinales) : null,
    minNoise: Math.min(...lista.map((m) => Number(m.noise))),
    maxCapTotal: Math.max(...lista.map((m) => Number(m.capTotal))),
    maxCapFridge: Math.max(...lista.map((m) => Number(m.capFridge))),
    maxCapFreezer: Math.max(...lista.map((m) => Number(m.capFreezer))),
    minConsumption: Math.min(...lista.map((m) => Number(m.consumption))),
    maxCoolingScore: Math.max(...evals.map((e) => e.coolingScore)),
    maxDrawersScore: Math.max(...evals.map((e) => e.drawersScore)),
    maxExtrasScore: Math.max(...evals.map((e) => e.extrasScore)),
    maxValueRatio: ratiosValidos.length > 0 ? Math.max(...ratiosValidos) : null
  };
}

function EnergyBadge({ energyClass }) {
  const styles = {
    A: 'bg-emerald-600 text-white',
    B: 'bg-emerald-500 text-white',
    C: 'bg-lime-500 text-slate-950',
    D: 'bg-amber-400 text-slate-950',
    E: 'bg-orange-500 text-white'
  };
  const cls = styles[energyClass] || 'bg-slate-200 text-slate-800';
  return (
    <span className={`inline-flex items-center justify-center w-6 h-6 rounded-md font-extrabold text-xs shadow-sm ${cls}`}>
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

const INITIAL_NEW_MODEL = {
  name: '',
  brand: '',
  price: '',
  url: '',
  energyClass: 'C',
  consumption: '',
  noise: '',
  color: '',
  capFridge: '',
  capFreezer: '',
  height: '203',
  width: '60.0',
  depth: '66.5',
  cooling: '',
  drawers: '',
  extras: ''
};

export default function FridgeComparatorView({
  isAddModalOpen,
  setIsAddModalOpen,
  onSelectFridgeForMudanza
}) {
  // Core persisted data
  const [models, setModels] = useState(() => JSON.parse(JSON.stringify(INITIAL_FRIDGES)));
  const [kwhInput, setKwhInput] = useState(String(DEFAULT_KWH_PRICE));
  const [hiddenIds, setHiddenIds] = useState([]);
  const [isLoaded, setIsLoaded] = useState(false);

  // Filters & view state
  const [searchQuery, setSearchQuery] = useState('');
  const [brandFilter, setBrandFilter] = useState('ALL');
  const [energyFilter, setEnergyFilter] = useState('ALL');
  const [heightFilter, setHeightFilter] = useState('ALL');
  const [widthFilter, setWidthFilter] = useState('ALL');
  const [depthFilter, setDepthFilter] = useState('ALL');
  const [sortBy, setSortBy] = useState('default');
  const [onlyPriced, setOnlyPriced] = useState(false);
  const [viewMode, setViewMode] = useState('table'); // 'table' | 'cards'

  // Inline price editor
  const [editingPriceId, setEditingPriceId] = useState(null);
  const [editingPriceValue, setEditingPriceValue] = useState('');

  // Modals & Toast
  const [techModal, setTechModal] = useState(null); // { category: 'cooling'|'drawers'|'extras', modelId: number|null }
  const [isConfirmRestoreOpen, setIsConfirmRestoreOpen] = useState(false);
  const [newModelForm, setNewModelForm] = useState(INITIAL_NEW_MODEL);
  const [toastMsg, setToastMsg] = useState('');
  const toastTimerRef = useRef(null);
  const saveTimerRef = useRef(null);

  const showToast = useCallback((text) => {
    setToastMsg(text);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setToastMsg('');
    }, 2600);
  }, []);

  // Load persisted comparator state from backend (or localStorage fallback)
  useEffect(() => {
    let mounted = true;
    api.getFridgeComparator(INITIAL_FRIDGES).then((res) => {
      if (!mounted) return;
      if (res?.data) {
        if (Array.isArray(res.data.models) && res.data.models.length > 0) {
          setModels(res.data.models);
        }
        if (res.data.kwhPrice !== undefined && !isNaN(Number(res.data.kwhPrice))) {
          setKwhInput(String(res.data.kwhPrice));
        }
        if (Array.isArray(res.data.hiddenIds)) {
          setHiddenIds(res.data.hiddenIds);
        }
      }
      setIsLoaded(true);
    });
    return () => {
      mounted = false;
    };
  }, []);

  const kwhPrice = useMemo(() => {
    const val = parseFloat(kwhInput);
    return !isNaN(val) && val > 0 ? val : DEFAULT_KWH_PRICE;
  }, [kwhInput]);

  // Persist changes to backend + localStorage (debounced)
  useEffect(() => {
    if (!isLoaded) return;
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(() => {
      api.saveFridgeComparator({
        models,
        kwhPrice,
        hiddenIds
      });
    }, 250);
    return () => {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    };
  }, [models, kwhPrice, hiddenIds, isLoaded]);

  // Escape key closes open modals
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (techModal) setTechModal(null);
        else if (isAddModalOpen) setIsAddModalOpen(false);
        else if (isConfirmRestoreOpen) setIsConfirmRestoreOpen(false);
        else if (editingPriceId !== null) setEditingPriceId(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [techModal, isAddModalOpen, isConfirmRestoreOpen, editingPriceId, setIsAddModalOpen]);

  const hiddenSet = useMemo(() => new Set(hiddenIds), [hiddenIds]);

  // Dynamic select options
  const brandOptions = useMemo(() => {
    const base = ['Samsung', 'LG', 'Bosch', 'Balay', 'Whirlpool', 'Siemens'];
    const fromModels = models.map((m) => m.brand).filter(Boolean);
    return [...new Set([...base, ...fromModels])].sort((a, b) => a.localeCompare(b));
  }, [models]);

  const dimensionOptions = useMemo(() => {
    const getUnique = (prop) =>
      [...new Set(models.map((m) => Number(m[prop])).filter((v) => !isNaN(v) && v > 0))].sort((a, b) => a - b);
    return {
      heights: getUnique('height'),
      widths: getUnique('width'),
      depths: getUnique('depth')
    };
  }, [models]);

  // Filtered & sorted models
  const visibleModels = useMemo(() => {
    const query = searchQuery.toLowerCase().trim();
    const filtrados = models.filter((m) => {
      if (hiddenSet.has(m.id)) return false;
      if (brandFilter !== 'ALL' && (m.brand || '').toLowerCase() !== brandFilter.toLowerCase()) return false;
      if (energyFilter !== 'ALL' && m.energyClass !== energyFilter) return false;
      if (heightFilter !== 'ALL' && Number(m.height) !== Number(heightFilter)) return false;
      if (widthFilter !== 'ALL' && Number(m.width) !== Number(widthFilter)) return false;
      if (depthFilter !== 'ALL' && Number(m.depth) !== Number(depthFilter)) return false;
      if (onlyPriced && (m.price === null || m.price === undefined || Number(m.price) <= 0)) return false;

      if (query) {
        const tiendasTxt = (m.otherStores || []).map((s) => s.store).join(' ');
        const textoCompleto = `${m.name} ${m.brand} ${m.color} ${m.cooling} ${m.drawers} ${m.extras} ${tiendasTxt}`.toLowerCase();
        if (!textoCompleto.includes(query)) return false;
      }
      return true;
    });

    const pesoClase = { A: 1, B: 2, C: 3, D: 4, E: 5, F: 6 };

    return [...filtrados].sort((a, b) => {
      if (sortBy === 'value-desc') {
        const va = evaluarModelo(a).valueRatio;
        const vb = evaluarModelo(b).valueRatio;
        if (va === null && vb === null) return a.id - b.id;
        if (va === null) return 1;
        if (vb === null) return -1;
        return vb - va;
      }
      if (sortBy === 'price-asc') {
        const pa = calcularPrecioFinal(a);
        const pb = calcularPrecioFinal(b);
        const valA = pa !== null ? pa : Number.MAX_SAFE_INTEGER;
        const valB = pb !== null ? pb : Number.MAX_SAFE_INTEGER;
        return valA - valB;
      }
      if (sortBy === 'noise-asc') return a.noise - b.noise || a.consumption - b.consumption;
      if (sortBy === 'energy-asc') return a.consumption - b.consumption || a.noise - b.noise;
      if (sortBy === 'cap-desc') return b.capTotal - a.capTotal || b.capFridge - a.capFridge;
      if (sortBy === 'class-asc') {
        return (pesoClase[a.energyClass] || 99) - (pesoClase[b.energyClass] || 99) || a.consumption - b.consumption;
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
    sortBy
  ]);

  const winners = useMemo(() => calcularGanadores(visibleModels), [visibleModels]);

  const kpis = useMemo(() => {
    if (visibleModels.length === 0) {
      return {
        priceVal: '-- €',
        priceName: 'Sin modelos visibles',
        noiseVal: '-- dB',
        noiseName: 'Sin modelos visibles',
        capVal: '-- L',
        capName: 'Sin modelos visibles',
        energyVal: '-- kWh/año',
        energyName: 'Sin modelos visibles'
      };
    }

    const conPrecio = visibleModels
      .map((m) => ({ m, finalPrice: calcularPrecioFinal(m) }))
      .filter((item) => item.finalPrice !== null)
      .sort((a, b) => a.finalPrice - b.finalPrice);

    const priceVal = conPrecio.length > 0 ? `${formatearMoneda(conPrecio[0].finalPrice)} €` : 'Sin precio';
    const priceName =
      conPrecio.length > 0 ? conPrecio[0].m.name : 'Añade un precio para comparar';

    const topNoise = [...visibleModels].sort((a, b) => a.noise - b.noise)[0];
    const topCap = [...visibleModels].sort((a, b) => b.capTotal - a.capTotal)[0];
    const topEnergy = [...visibleModels].sort((a, b) => a.consumption - b.consumption)[0];
    const costeAnual = formatearMoneda(topEnergy.consumption * kwhPrice);

    return {
      priceVal,
      priceName,
      noiseVal: `${topNoise.noise} dB`,
      noiseName: `${topNoise.name} (Clase ${topNoise.energyClass})`,
      capVal: `${topCap.capTotal} L`,
      capName: `${topCap.name} (${topCap.capFridge}L + ${topCap.capFreezer}L)`,
      energyVal: `${topEnergy.consumption} kWh/año`,
      energyName: `${topEnergy.name} (≈ ${costeAnual} €/año)`
    };
  }, [visibleModels, kwhPrice]);

  // Actions
  const hideModel = (id) => {
    setHiddenIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
    showToast('Modelo ocultado de la comparativa');
  };

  const restoreHidden = () => {
    setHiddenIds([]);
    showToast('Todos los modelos ocultos restaurados');
  };

  const startPriceEdit = (model) => {
    setEditingPriceId(model.id);
    setEditingPriceValue(model.price !== null && model.price !== undefined ? String(model.price) : '');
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
        showToast(`Precio actualizado: ${formatearMoneda(num)} €`);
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

  const handleAddModelSubmit = (e) => {
    e.preventDefault();
    const capFridge = parseInt(newModelForm.capFridge, 10) || 260;
    const capFreezer = parseInt(newModelForm.capFreezer, 10) || 103;
    const rawPrice = newModelForm.price.trim();
    const maxId = models.reduce((max, m) => Math.max(max, m.id), 0);
    const nombreModelo = newModelForm.name.trim();

    const nuevo = {
      id: maxId + 1,
      name: nombreModelo,
      brand: newModelForm.brand.trim(),
      price: rawPrice !== '' && Number(rawPrice) > 0 ? parseFloat(rawPrice) : null,
      energyClass: newModelForm.energyClass,
      height: parseFloat(newModelForm.height) || 203,
      width: parseFloat(newModelForm.width) || 60,
      depth: parseFloat(newModelForm.depth) || 66.5,
      capTotal: capFridge + capFreezer,
      capFridge,
      capFreezer,
      consumption: parseInt(newModelForm.consumption, 10) || 162,
      noise: parseInt(newModelForm.noise, 10) || 35,
      color: newModelForm.color.trim() || 'Inox',
      cooling: newModelForm.cooling.trim() || 'Total No Frost',
      drawers: newModelForm.drawers.trim() || 'Zona fresca estándar',
      extras: newModelForm.extras.trim() || '-',
      url: newModelForm.url.trim(),
      otherStores: [
        {
          store: 'Electroprecio',
          price: null,
          url: `https://www.electroprecio.com/catalogsearch/result/?q=${encodeURIComponent(nombreModelo)}`
        },
        {
          store: 'MediaMarkt',
          price: null,
          url: `https://www.mediamarkt.es/es/search.html?query=${encodeURIComponent(nombreModelo)}`
        },
        {
          store: 'El Corte Inglés',
          price: null,
          url: `https://www.elcorteingles.es/search/?s=${encodeURIComponent(nombreModelo)}`
        },
        {
          store: 'Carrefour',
          price: null,
          url: `https://www.carrefour.es/?q=${encodeURIComponent(nombreModelo)}`
        }
      ]
    };

    setModels((prev) => [...prev, nuevo]);
    setNewModelForm(INITIAL_NEW_MODEL);
    setIsAddModalOpen(false);
    showToast(`Modelo "${nuevo.name}" añadido`);
  };

  const handleRestoreAllBase = () => {
    setModels(JSON.parse(JSON.stringify(INITIAL_FRIDGES)));
    setHiddenIds([]);
    resetFilters();
    setIsConfirmRestoreOpen(false);
    showToast(`Los ${INITIAL_FRIDGES.length} modelos base han sido restaurados`);
  };

  const handleChooseForMudanza = (model) => {
    if (!onSelectFridgeForMudanza) return;
    const finalPrice = calcularPrecioFinal(model);
    const storeName = getStoreNameFromUrl(model.url);
    onSelectFridgeForMudanza(model, finalPrice, storeName);
  };

  // Tech Modal derived data
  const techModalData = useMemo(() => {
    if (!techModal) return null;
    const titles = {
      cooling: 'Sistema de Frío y Conservación Térmica',
      drawers: 'Cajones Especiales y Control de Humedad / 0 °C',
      extras: 'Extras Destacados y Equipamiento Interior'
    };
    const dictItems = DICCIONARIO_TECNICO[techModal.category] || [];
    if (techModal.modelId !== null) {
      const m = models.find((x) => x.id === techModal.modelId);
      if (!m) return null;
      const fieldText =
        techModal.category === 'cooling'
          ? m.cooling
          : techModal.category === 'drawers'
            ? m.drawers
            : m.extras;
      const matches = dictItems.filter((item) =>
        (fieldText || '').toLowerCase().includes(item.key.toLowerCase())
      );
      return {
        title: titles[techModal.category] || 'Guía Técnica',
        subtitle: `Análisis aplicado al modelo: ${m.name}`,
        fieldText,
        matches,
        isSingleModel: true
      };
    }
    return {
      title: titles[techModal.category] || 'Guía Técnica',
      subtitle: 'Glosario completo de todas las tecnologías presentes en los modelos',
      fieldText: null,
      matches: dictItems,
      isSingleModel: false
    };
  }, [techModal, models]);

  return (
    <div className="space-y-6">
      {/* Cabecera Superior del Comparador */}
      <section className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-sm p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          {/* Logo y Contador */}
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-blue-600 via-indigo-600 to-cyan-500 flex items-center justify-center text-white shadow-md shadow-indigo-500/20 shrink-0">
              <Refrigerator className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2.5 flex-wrap">
                <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                  FrigoCompare <span className="text-indigo-600 dark:text-indigo-400">Pro</span>
                </h2>
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
                  Mostrando {visibleModels.length} de {models.length} modelos
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Comparador técnico, simulador eléctrico y precios en España
              </p>
            </div>
          </div>

          {/* Simulador Tarifa + Acciones */}
          <div className="flex flex-wrap items-center gap-2.5">
            {/* Tarifa Luz */}
            <div className="flex items-center gap-2 bg-amber-50 dark:bg-amber-950/40 border border-amber-200/90 dark:border-amber-800/70 px-3 py-1.5 rounded-xl">
              <Zap className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
              <label htmlFor="kwhPriceInput" className="text-xs font-semibold text-amber-900 dark:text-amber-200 whitespace-nowrap">
                Luz:
              </label>
              <input
                type="number"
                id="kwhPriceInput"
                step="0.01"
                min="0.01"
                value={kwhInput}
                onChange={(e) => setKwhInput(e.target.value)}
                className="w-16 px-2 py-0.5 text-xs font-bold text-amber-950 dark:text-amber-100 bg-white dark:bg-slate-900 border border-amber-300 dark:border-amber-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-amber-500 text-center"
              />
              <span className="text-xs font-semibold text-amber-800 dark:text-amber-300">€/kWh</span>
            </div>

            {hiddenIds.length > 0 && (
              <button
                onClick={restoreHidden}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-amber-800 dark:text-amber-200 bg-amber-100 dark:bg-amber-900/50 hover:bg-amber-200 dark:hover:bg-amber-900/80 border border-amber-300 dark:border-amber-700 rounded-xl transition"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Mostrar ocultos ({hiddenIds.length})</span>
              </button>
            )}

            <button
              onClick={() => {
                setNewModelForm(INITIAL_NEW_MODEL);
                setIsAddModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-semibold text-white bg-indigo-600 rounded-xl hover:bg-indigo-700 shadow-sm transition active:scale-95"
            >
              <Plus className="w-4 h-4" />
              <span>Añadir modelo</span>
            </button>
          </div>
        </div>
      </section>

      {/* 4 Tarjetas KPI Destacadas */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200/80 dark:border-slate-800 shadow-sm flex flex-col justify-between hover:border-emerald-300 dark:hover:border-emerald-700 transition">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
              Más Económico
            </span>
            <span className="p-2 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 rounded-xl">
              <Tag className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-extrabold text-slate-900 dark:text-white">{kpis.priceVal}</div>
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400 truncate mt-1" title={kpis.priceName}>
              {kpis.priceName}
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200/80 dark:border-slate-800 shadow-sm flex flex-col justify-between hover:border-purple-300 dark:hover:border-purple-700 transition">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
              Más Silencioso
            </span>
            <span className="p-2 bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 rounded-xl">
              <Volume1 className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-extrabold text-slate-900 dark:text-white">{kpis.noiseVal}</div>
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400 truncate mt-1" title={kpis.noiseName}>
              {kpis.noiseName}
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200/80 dark:border-slate-800 shadow-sm flex flex-col justify-between hover:border-blue-300 dark:hover:border-blue-700 transition">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
              Mayor Capacidad
            </span>
            <span className="p-2 bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 rounded-xl">
              <Box className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-extrabold text-slate-900 dark:text-white">{kpis.capVal}</div>
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400 truncate mt-1" title={kpis.capName}>
              {kpis.capName}
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200/80 dark:border-slate-800 shadow-sm flex flex-col justify-between hover:border-amber-300 dark:hover:border-amber-700 transition">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
              Menor Consumo
            </span>
            <span className="p-2 bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 rounded-xl">
              <Leaf className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-3">
            <div className="text-2xl font-extrabold text-slate-900 dark:text-white">{kpis.energyVal}</div>
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400 truncate mt-1" title={kpis.energyName}>
              {kpis.energyName}
            </div>
          </div>
        </div>
      </section>

      {/* Barra de Controles, Filtros y Selector de Vista */}
      <section className="bg-white dark:bg-slate-900 rounded-2xl p-4 border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-3">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
          {/* Filtros y Ordenación */}
          <div className="flex flex-wrap items-center gap-2.5 flex-1">
            <div className="relative min-w-[200px] flex-1 sm:flex-initial sm:w-52">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar modelo, color, extra..."
                className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 placeholder-slate-400 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white dark:focus:bg-slate-800 transition"
              />
            </div>

            <select
              value={brandFilter}
              onChange={(e) => setBrandFilter(e.target.value)}
              className="px-3 py-2 text-xs sm:text-sm font-medium bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="ALL">Marca: Todas</option>
              {brandOptions.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>

            <select
              value={energyFilter}
              onChange={(e) => setEnergyFilter(e.target.value)}
              className="px-3 py-2 text-xs sm:text-sm font-medium bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="ALL">Clase: Todas</option>
              <option value="A">Clase A</option>
              <option value="B">Clase B</option>
              <option value="C">Clase C</option>
              <option value="D">Clase D</option>
              <option value="E">Clase E</option>
            </select>

            <select
              value={heightFilter}
              onChange={(e) => setHeightFilter(e.target.value)}
              className="px-3 py-2 text-xs sm:text-sm font-medium bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="ALL">Alto: Todos</option>
              {dimensionOptions.heights.map((v) => (
                <option key={v} value={String(v)}>
                  Alto: {String(v).replace('.', ',')} cm
                </option>
              ))}
            </select>

            <select
              value={widthFilter}
              onChange={(e) => setWidthFilter(e.target.value)}
              className="px-3 py-2 text-xs sm:text-sm font-medium bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="ALL">Ancho: Todos</option>
              {dimensionOptions.widths.map((v) => (
                <option key={v} value={String(v)}>
                  Ancho: {String(v).replace('.', ',')} cm
                </option>
              ))}
            </select>

            <select
              value={depthFilter}
              onChange={(e) => setDepthFilter(e.target.value)}
              className="px-3 py-2 text-xs sm:text-sm font-medium bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="ALL">Fondo: Todos</option>
              {dimensionOptions.depths.map((v) => (
                <option key={v} value={String(v)}>
                  Fondo: {String(v).replace('.', ',')} cm
                </option>
              ))}
            </select>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="px-3 py-2 text-xs sm:text-sm font-medium bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="default">Orden: Original (1-{models.length})</option>
              <option value="value-desc">Mejor Precio / Calidad</option>
              <option value="price-asc">Más barato (precio €)</option>
              <option value="noise-asc">Más silencioso (dB)</option>
              <option value="energy-asc">Menor consumo (kWh)</option>
              <option value="cap-desc">Mayor capacidad (L)</option>
              <option value="class-asc">Mejor clase energética (A → E)</option>
            </select>

            <label className="inline-flex items-center gap-2 px-3 py-2 text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-700 transition select-none">
              <input
                type="checkbox"
                checked={onlyPriced}
                onChange={(e) => setOnlyPriced(e.target.checked)}
                className="w-4 h-4 text-indigo-600 rounded border-slate-300 focus:ring-indigo-500"
              />
              <span>Solo con precio conocido</span>
            </label>

            {hasActiveFilters && (
              <button
                onClick={resetFilters}
                className="px-3 py-2 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 rounded-xl transition"
              >
                Limpiar filtros
              </button>
            )}
          </div>

          {/* Selector de Vista */}
          <div className="flex items-center justify-between sm:justify-end gap-2 pt-2 xl:pt-0 border-t xl:border-t-0 border-slate-100 dark:border-slate-800 shrink-0">
            <span className="text-xs text-slate-400 xl:hidden">Modo de visualización:</span>
            <div className="inline-flex rounded-xl bg-slate-100 dark:bg-slate-800 p-1 border border-slate-200 dark:border-slate-700">
              <button
                onClick={() => setViewMode('table')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition ${
                  viewMode === 'table'
                    ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-300 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Table className="w-3.5 h-3.5" />
                <span>Tabla</span>
              </button>
              <button
                onClick={() => setViewMode('cards')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition ${
                  viewMode === 'cards'
                    ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-300 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                <span>Tarjetas</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Contenido Principal: Tabla / Tarjetas / Vacío */}
      <section>
        {visibleModels.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-12 text-center">
            <div className="w-12 h-12 bg-slate-100 dark:bg-slate-800 text-slate-400 rounded-2xl flex items-center justify-center mx-auto mb-3">
              <FilterX className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              No hay modelos visibles con estos filtros
            </h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-md mx-auto">
              Prueba a limpiar los filtros o restaurar los modelos que hayas ocultado.
            </p>
            <div className="mt-4 flex items-center justify-center gap-3">
              <button
                onClick={resetFilters}
                className="px-4 py-2 text-xs sm:text-sm font-semibold text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 rounded-xl hover:bg-indigo-100 transition"
              >
                Limpiar filtros
              </button>
              {hiddenIds.length > 0 && (
                <button
                  onClick={restoreHidden}
                  className="px-4 py-2 text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 rounded-xl hover:bg-slate-200 dark:hover:bg-slate-700 transition"
                >
                  Mostrar ocultos
                </button>
              )}
            </div>
          </div>
        ) : viewMode === 'table' ? (
          /* VISTA TABLA COMPARATIVA */
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-sm overflow-hidden">
            <div className="overflow-x-auto custom-scrollbar">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-100/90 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-700">
                    <th className="py-4 px-4 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 w-52 min-w-[205px] sticky left-0 bg-slate-100 dark:bg-slate-800 z-20 border-r border-slate-200 dark:border-slate-700 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.06)]">
                      Criterio / Modelo
                    </th>
                    {visibleModels.map((m) => {
                      const ev = evaluarModelo(m);
                      const esTopPC =
                        winners.maxValueRatio !== null &&
                        ev.valueRatio !== null &&
                        ev.valueRatio === winners.maxValueRatio;
                      const tiendaPrincipal = getStoreNameFromUrl(m.url);

                      return (
                        <th
                          key={m.id}
                          className="py-3.5 px-4 min-w-[245px] max-w-[265px] align-top border-r border-slate-200/80 dark:border-slate-800 last:border-r-0 bg-white dark:bg-slate-900 font-normal"
                        >
                          <div className="flex items-center justify-between gap-2 mb-1.5">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-bold uppercase tracking-wide bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                                #{m.id} · {m.brand}
                              </span>
                              <span
                                className="inline-flex items-center px-1.5 py-0.5 rounded-md text-[10px] font-semibold bg-slate-50 dark:bg-slate-800/70 text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-700"
                                title="Puntuación técnica sobre 100"
                              >
                                Calidad {ev.qualityScore}/100
                              </span>
                              {esTopPC && (
                                <span className="inline-flex items-center px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-700">
                                  ★ Top P/C
                                </span>
                              )}
                            </div>
                            <button
                              onClick={() => hideModel(m.id)}
                              title="Ocultar este modelo para descartar"
                              className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 rounded-lg transition shrink-0"
                            >
                              <EyeOff className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          {getSafeHttpUrl(m.url) ? (
                            <a
                              href={getSafeHttpUrl(m.url)}
                              target="_blank"
                              rel="noopener noreferrer"
                              title={`Abrir ficha de ${m.name} en ${tiendaPrincipal} (nueva pestaña)`}
                              className="group inline-flex items-start gap-1.5 text-sm font-bold text-indigo-700 dark:text-indigo-400 hover:text-indigo-900 dark:hover:text-indigo-300 leading-snug transition"
                            >
                              <span className="underline decoration-indigo-300 dark:decoration-indigo-700 group-hover:decoration-indigo-600 underline-offset-4">
                                {m.name}
                              </span>
                              <ExternalLink className="w-3.5 h-3.5 shrink-0 mt-0.5 text-indigo-500 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                            </a>
                          ) : (
                            <span className="text-sm font-bold text-slate-900 dark:text-white leading-snug">{m.name}</span>
                          )}

                          {onSelectFridgeForMudanza && (
                            <div className="mt-2.5 pt-2 border-t border-slate-100 dark:border-slate-800 flex flex-col gap-2">
                              <button
                                onClick={() => handleChooseForMudanza(m)}
                                title="Enviar este frigorífico a tu lista de Compras de MudanzaFlow"
                                className="inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/50 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 border border-indigo-200/80 dark:border-indigo-800 transition"
                              >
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
                  {/* 1. Precio Compra */}
                  <tr className="hover:bg-slate-50/80 dark:hover:bg-slate-800/30 transition-colors">
                    <td className="py-3 px-4 text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wide sticky left-0 bg-white dark:bg-slate-900 z-10 border-r border-slate-200 dark:border-slate-700 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.06)]">
                      Precio Compra
                    </td>
                    {visibleModels.map((m) => {
                      const precioFinal = calcularPrecioFinal(m);
                      const esMejor = precioFinal !== null && winners.minPrice !== null && precioFinal === winners.minPrice;

                      return (
                        <td
                          key={m.id}
                          className="py-3 px-4 border-r border-slate-100 dark:border-slate-800 last:border-r-0 align-top"
                        >
                          {editingPriceId === m.id ? (
                            <div className="flex items-center gap-1">
                              <input
                                type="number"
                                step="0.01"
                                min="0"
                                autoFocus
                                value={editingPriceValue}
                                onChange={(e) => setEditingPriceValue(e.target.value)}
                                placeholder="Ej: 799"
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    e.preventDefault();
                                    savePriceEdit(m.id);
                                  } else if (e.key === 'Escape') {
                                    setEditingPriceId(null);
                                  }
                                }}
                                className="w-24 px-2 py-1 text-xs font-bold bg-white dark:bg-slate-800 text-slate-900 dark:text-white border border-indigo-400 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                              />
                              <button
                                onClick={() => savePriceEdit(m.id)}
                                title="Guardar"
                                className="p-1 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700"
                              >
                                <Check className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => setEditingPriceId(null)}
                                title="Cancelar"
                                className="p-1 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ) : precioFinal === null ? (
                            <div className="flex flex-col items-start gap-1.5">
                              <span className="text-xs font-medium text-slate-400 italic">Precio pendiente</span>
                              <button
                                onClick={() => startPriceEdit(m)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/60 hover:bg-indigo-100 border border-indigo-200 dark:border-indigo-800 rounded-lg transition"
                              >
                                <Pencil className="w-3 h-3" />
                                <span>Añadir precio</span>
                              </button>
                            </div>
                          ) : (
                            <div className="flex items-start justify-between gap-1.5">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="text-base font-extrabold text-slate-900 dark:text-white">
                                  {formatearMoneda(precioFinal)} €
                                </span>
                                {esMejor && <BestBadge />}
                              </div>
                              <button
                                onClick={() => startPriceEdit(m)}
                                title="Editar precio"
                                className="p-1 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 rounded-md transition shrink-0"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          )}
                        </td>
                      );
                    })}
                  </tr>

                  {/* 2. Clase Energética */}
                  <tr className="hover:bg-slate-50/80 dark:hover:bg-slate-800/30 transition-colors">
                    <td className="py-3 px-4 text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wide sticky left-0 bg-white dark:bg-slate-900 z-10 border-r border-slate-200 dark:border-slate-700 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.06)]">
                      Clase Energética
                    </td>
                    {visibleModels.map((m) => (
                      <td
                        key={m.id}
                        className="py-3 px-4 border-r border-slate-100 dark:border-slate-800 last:border-r-0 align-top"
                      >
                        <div className="flex items-center gap-2">
                          <EnergyBadge energyClass={m.energyClass} />
                          <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                            Clase {m.energyClass}
                          </span>
                        </div>
                      </td>
                    ))}
                  </tr>

                  {/* 3. Consumo y Luz / Año */}
                  <tr className="hover:bg-slate-50/80 dark:hover:bg-slate-800/30 transition-colors">
                    <td className="py-3 px-4 text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wide sticky left-0 bg-white dark:bg-slate-900 z-10 border-r border-slate-200 dark:border-slate-700 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.06)]">
                      Consumo y Luz / Año
                    </td>
                    {visibleModels.map((m) => {
                      const esMejor =
                        winners.minConsumption !== null && Number(m.consumption) === winners.minConsumption;
                      const costeAnual = formatearMoneda(m.consumption * kwhPrice);
                      return (
                        <td
                          key={m.id}
                          className="py-3 px-4 border-r border-slate-100 dark:border-slate-800 last:border-r-0 align-top"
                        >
                          <div className="flex items-center gap-1.5">
                            <span className="text-sm font-bold text-slate-900 dark:text-white">
                              {m.consumption} kWh/año
                            </span>
                            {esMejor && <BestBadge />}
                          </div>
                          <div className="text-xs font-medium text-amber-700 dark:text-amber-400 mt-0.5">
                            ≈ {costeAnual} € / año
                          </div>
                        </td>
                      );
                    })}
                  </tr>

                  {/* 4. Coste Total a 5 Años */}
                  <tr className="hover:bg-slate-50/80 dark:hover:bg-slate-800/30 transition-colors">
                    <td className="py-3 px-4 text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wide sticky left-0 bg-white dark:bg-slate-900 z-10 border-r border-slate-200 dark:border-slate-700 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.06)]">
                      Coste Total a 5 Años
                    </td>
                    {visibleModels.map((m) => {
                      const costeLuz5Anos = m.consumption * kwhPrice * 5;
                      const precioFinal = calcularPrecioFinal(m);
                      return (
                        <td
                          key={m.id}
                          className="py-3 px-4 border-r border-slate-100 dark:border-slate-800 last:border-r-0 align-top"
                        >
                          {precioFinal === null ? (
                            <div className="text-xs text-slate-400">
                              <span className="block">Añade precio compra</span>
                              <span className="text-[11px] text-amber-700 dark:text-amber-400">
                                (Luz 5 años: {formatearMoneda(costeLuz5Anos)} €)
                              </span>
                            </div>
                          ) : (
                            <div>
                              <span className="text-sm font-bold text-slate-800 dark:text-slate-100">
                                {formatearMoneda(precioFinal + costeLuz5Anos)} €
                              </span>
                              <span className="block text-[11px] text-slate-400">
                                Compra + {formatearMoneda(costeLuz5Anos)} € luz
                              </span>
                            </div>
                          )}
                        </td>
                      );
                    })}
                  </tr>

                  {/* 5. Nivel de Ruido */}
                  <tr className="hover:bg-slate-50/80 dark:hover:bg-slate-800/30 transition-colors">
                    <td className="py-3 px-4 text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wide sticky left-0 bg-white dark:bg-slate-900 z-10 border-r border-slate-200 dark:border-slate-700 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.06)]">
                      Nivel de Ruido
                    </td>
                    {visibleModels.map((m) => {
                      const esMejor = winners.minNoise !== null && Number(m.noise) === winners.minNoise;
                      return (
                        <td
                          key={m.id}
                          className="py-3 px-4 border-r border-slate-100 dark:border-slate-800 last:border-r-0 align-top"
                        >
                          <div className="flex items-center gap-1.5">
                            <span className="text-sm font-bold text-slate-900 dark:text-white">{m.noise} dB</span>
                            {esMejor && <BestBadge />}
                          </div>
                        </td>
                      );
                    })}
                  </tr>

                  {/* 6. Capacidad Total */}
                  <tr className="hover:bg-slate-50/80 dark:hover:bg-slate-800/30 transition-colors">
                    <td className="py-3 px-4 text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wide sticky left-0 bg-white dark:bg-slate-900 z-10 border-r border-slate-200 dark:border-slate-700 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.06)]">
                      Capacidad Total
                    </td>
                    {visibleModels.map((m) => {
                      const esMejor = winners.maxCapTotal !== null && Number(m.capTotal) === winners.maxCapTotal;
                      return (
                        <td
                          key={m.id}
                          className="py-3 px-4 border-r border-slate-100 dark:border-slate-800 last:border-r-0 align-top"
                        >
                          <div className="flex items-center gap-1.5">
                            <span className="text-sm font-bold text-slate-900 dark:text-white">{m.capTotal} L</span>
                            {esMejor && <BestBadge />}
                          </div>
                        </td>
                      );
                    })}
                  </tr>

                  {/* 7. Cap. Frigorífico */}
                  <tr className="hover:bg-slate-50/80 dark:hover:bg-slate-800/30 transition-colors">
                    <td className="py-3 px-4 text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wide sticky left-0 bg-white dark:bg-slate-900 z-10 border-r border-slate-200 dark:border-slate-700 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.06)]">
                      Cap. Frigorífico
                    </td>
                    {visibleModels.map((m) => {
                      const esMejor = winners.maxCapFridge !== null && Number(m.capFridge) === winners.maxCapFridge;
                      return (
                        <td
                          key={m.id}
                          className="py-3 px-4 border-r border-slate-100 dark:border-slate-800 last:border-r-0 align-top"
                        >
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                              {m.capFridge} L
                            </span>
                            {esMejor && <BestBadge />}
                          </div>
                        </td>
                      );
                    })}
                  </tr>

                  {/* 8. Cap. Congelador */}
                  <tr className="hover:bg-slate-50/80 dark:hover:bg-slate-800/30 transition-colors">
                    <td className="py-3 px-4 text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wide sticky left-0 bg-white dark:bg-slate-900 z-10 border-r border-slate-200 dark:border-slate-700 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.06)]">
                      Cap. Congelador
                    </td>
                    {visibleModels.map((m) => {
                      const esMejor =
                        winners.maxCapFreezer !== null && Number(m.capFreezer) === winners.maxCapFreezer;
                      return (
                        <td
                          key={m.id}
                          className="py-3 px-4 border-r border-slate-100 dark:border-slate-800 last:border-r-0 align-top"
                        >
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                              {m.capFreezer} L
                            </span>
                            {esMejor && <BestBadge />}
                          </div>
                        </td>
                      );
                    })}
                  </tr>

                  {/* 9. Dimensiones */}
                  <tr className="hover:bg-slate-50/80 dark:hover:bg-slate-800/30 transition-colors">
                    <td className="py-3 px-4 text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wide sticky left-0 bg-white dark:bg-slate-900 z-10 border-r border-slate-200 dark:border-slate-700 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.06)]">
                      Dimensiones (Al×An×Fo)
                    </td>
                    {visibleModels.map((m) => (
                      <td
                        key={m.id}
                        className="py-3 px-4 border-r border-slate-100 dark:border-slate-800 last:border-r-0 align-top"
                      >
                        <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                          {m.height} × {m.width} × {m.depth} cm
                        </span>
                      </td>
                    ))}
                  </tr>

                  {/* 10. Acabado / Color */}
                  <tr className="hover:bg-slate-50/80 dark:hover:bg-slate-800/30 transition-colors">
                    <td className="py-3 px-4 text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wide sticky left-0 bg-white dark:bg-slate-900 z-10 border-r border-slate-200 dark:border-slate-700 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.06)]">
                      Acabado / Color
                    </td>
                    {visibleModels.map((m) => (
                      <td
                        key={m.id}
                        className="py-3 px-4 border-r border-slate-100 dark:border-slate-800 last:border-r-0 align-top"
                      >
                        <span className="text-xs font-medium text-slate-800 dark:text-slate-200">{m.color}</span>
                      </td>
                    ))}
                  </tr>

                  {/* 11. Sistema de Frío */}
                  <tr className="hover:bg-slate-50/80 dark:hover:bg-slate-800/30 transition-colors">
                    <td className="py-3 px-4 text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wide sticky left-0 bg-white dark:bg-slate-900 z-10 border-r border-slate-200 dark:border-slate-700 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.06)]">
                      <div className="flex items-center justify-between gap-1">
                        <span>Sistema de Frío</span>
                        <button
                          onClick={() => setTechModal({ category: 'cooling', modelId: null })}
                          title="Ver glosario de sistemas de frío"
                          className="p-1 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/60 rounded-md transition"
                        >
                          <HelpCircle className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                    {visibleModels.map((m) => {
                      const ev = evaluarModelo(m);
                      const esTop =
                        winners.maxCoolingScore !== null && ev.coolingScore === winners.maxCoolingScore;
                      return (
                        <td
                          key={m.id}
                          className={`py-3 px-4 border-r border-slate-100 dark:border-slate-800 last:border-r-0 align-top ${
                            esTop ? 'bg-emerald-50/70 dark:bg-emerald-950/25' : ''
                          }`}
                        >
                          <div
                            onClick={() => setTechModal({ category: 'cooling', modelId: m.id })}
                            title="Haz clic para ver qué significa cada tecnología de frío"
                            className="cursor-pointer group rounded-lg p-1 -m-1 hover:bg-white/80 dark:hover:bg-slate-800/70 transition"
                          >
                            <div className="flex items-start justify-between gap-1.5">
                              <span className="text-xs text-slate-700 dark:text-slate-300 group-hover:text-indigo-700 dark:group-hover:text-indigo-300 leading-relaxed underline decoration-dotted decoration-slate-300 dark:decoration-slate-600 group-hover:decoration-indigo-400 underline-offset-4">
                                {m.cooling}
                              </span>
                              <Info className="w-3.5 h-3.5 text-slate-400 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 shrink-0 mt-0.5" />
                            </div>
                            {esTop && (
                              <div className="mt-1.5">
                                <BestBadge text="Top Frío" />
                              </div>
                            )}
                          </div>
                        </td>
                      );
                    })}
                  </tr>

                  {/* 12. Cajones Especiales */}
                  <tr className="hover:bg-slate-50/80 dark:hover:bg-slate-800/30 transition-colors">
                    <td className="py-3 px-4 text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wide sticky left-0 bg-white dark:bg-slate-900 z-10 border-r border-slate-200 dark:border-slate-700 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.06)]">
                      <div className="flex items-center justify-between gap-1">
                        <span>Cajones Especiales</span>
                        <button
                          onClick={() => setTechModal({ category: 'drawers', modelId: null })}
                          title="Ver glosario de cajones especiales"
                          className="p-1 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/60 rounded-md transition"
                        >
                          <HelpCircle className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                    {visibleModels.map((m) => {
                      const ev = evaluarModelo(m);
                      const esTop =
                        winners.maxDrawersScore !== null && ev.drawersScore === winners.maxDrawersScore;
                      return (
                        <td
                          key={m.id}
                          className={`py-3 px-4 border-r border-slate-100 dark:border-slate-800 last:border-r-0 align-top ${
                            esTop ? 'bg-emerald-50/70 dark:bg-emerald-950/25' : ''
                          }`}
                        >
                          <div
                            onClick={() => setTechModal({ category: 'drawers', modelId: m.id })}
                            title="Haz clic para ver qué significa cada cajón"
                            className="cursor-pointer group rounded-lg p-1 -m-1 hover:bg-white/80 dark:hover:bg-slate-800/70 transition"
                          >
                            <div className="flex items-start justify-between gap-1.5">
                              <span className="text-xs text-slate-700 dark:text-slate-300 group-hover:text-indigo-700 dark:group-hover:text-indigo-300 leading-relaxed underline decoration-dotted decoration-slate-300 dark:decoration-slate-600 group-hover:decoration-indigo-400 underline-offset-4">
                                {m.drawers}
                              </span>
                              <Info className="w-3.5 h-3.5 text-slate-400 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 shrink-0 mt-0.5" />
                            </div>
                            {esTop && (
                              <div className="mt-1.5">
                                <BestBadge text="Top Cajones" />
                              </div>
                            )}
                          </div>
                        </td>
                      );
                    })}
                  </tr>

                  {/* 13. Extras Destacados */}
                  <tr className="hover:bg-slate-50/80 dark:hover:bg-slate-800/30 transition-colors">
                    <td className="py-3 px-4 text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wide sticky left-0 bg-white dark:bg-slate-900 z-10 border-r border-slate-200 dark:border-slate-700 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.06)]">
                      <div className="flex items-center justify-between gap-1">
                        <span>Extras Destacados</span>
                        <button
                          onClick={() => setTechModal({ category: 'extras', modelId: null })}
                          title="Ver glosario de extras"
                          className="p-1 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/60 rounded-md transition"
                        >
                          <HelpCircle className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                    {visibleModels.map((m) => {
                      const ev = evaluarModelo(m);
                      const esTop =
                        winners.maxExtrasScore !== null && ev.extrasScore === winners.maxExtrasScore;
                      return (
                        <td
                          key={m.id}
                          className={`py-3 px-4 border-r border-slate-100 dark:border-slate-800 last:border-r-0 align-top ${
                            esTop ? 'bg-emerald-50/70 dark:bg-emerald-950/25' : ''
                          }`}
                        >
                          <div
                            onClick={() => setTechModal({ category: 'extras', modelId: m.id })}
                            title="Haz clic para ver el detalle de cada extra"
                            className="cursor-pointer group rounded-lg p-1 -m-1 hover:bg-white/80 dark:hover:bg-slate-800/70 transition"
                          >
                            <div className="flex items-start justify-between gap-1.5">
                              <span className="text-xs text-slate-600 dark:text-slate-300 group-hover:text-indigo-700 dark:group-hover:text-indigo-300 leading-relaxed underline decoration-dotted decoration-slate-300 dark:decoration-slate-600 group-hover:decoration-indigo-400 underline-offset-4">
                                {m.extras}
                              </span>
                              <Info className="w-3.5 h-3.5 text-slate-400 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 shrink-0 mt-0.5" />
                            </div>
                            {esTop && (
                              <div className="mt-1.5">
                                <BestBadge text="Más Completo" />
                              </div>
                            )}
                          </div>
                        </td>
                      );
                    })}
                  </tr>

                  {/* 14. Otras Tiendas */}
                  <tr className="hover:bg-slate-50/80 dark:hover:bg-slate-800/30 transition-colors">
                    <td className="py-3 px-4 text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wide sticky left-0 bg-white dark:bg-slate-900 z-10 border-r border-slate-200 dark:border-slate-700 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.06)]">
                      Otras Tiendas (España)
                    </td>
                    {visibleModels.map((m) => {
                      const tiendas = m.otherStores || [];
                      return (
                        <td
                          key={m.id}
                          className="py-3 px-4 border-r border-slate-100 dark:border-slate-800 last:border-r-0 align-top"
                        >
                          {tiendas.length === 0 ? (
                            <span className="text-xs text-slate-400 italic">Sin enlaces alternativos</span>
                          ) : (
                            <div className="space-y-1.5">
                              {tiendas.map((t, idx) => {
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
                                    <span className="font-medium text-slate-700 dark:text-slate-300 group-hover:text-indigo-700 dark:group-hover:text-indigo-300 truncate">
                                      {t.store}
                                    </span>
                                    <span className="inline-flex items-center gap-1 font-bold text-slate-900 dark:text-white group-hover:text-indigo-700 dark:group-hover:text-indigo-300 shrink-0">
                                      {t.price ? `${formatearMoneda(t.price)} €` : 'Ver'}
                                      <ArrowUpRight className="w-3 h-3 text-slate-400 group-hover:text-indigo-600" />
                                    </span>
                                  </a>
                                );
                              })}
                            </div>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          /* VISTA TARJETAS */
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {visibleModels.map((m) => {
              const precioFinal = calcularPrecioFinal(m);
              const tienePrecio = precioFinal !== null;
              const costeAnual = formatearMoneda(m.consumption * kwhPrice);
              const coste5Anos = tienePrecio ? formatearMoneda(precioFinal + m.consumption * kwhPrice * 5) : null;

              const ev = evaluarModelo(m);
              const esMejorPrecio = tienePrecio && winners.minPrice !== null && precioFinal === winners.minPrice;
              const esMejorRuido = winners.minNoise !== null && Number(m.noise) === winners.minNoise;
              const esMejorCap = winners.maxCapTotal !== null && Number(m.capTotal) === winners.maxCapTotal;
              const esMejorConsumo =
                winners.minConsumption !== null && Number(m.consumption) === winners.minConsumption;
              const esTopFrio = winners.maxCoolingScore !== null && ev.coolingScore === winners.maxCoolingScore;
              const esTopCajones = winners.maxDrawersScore !== null && ev.drawersScore === winners.maxDrawersScore;
              const esTopExtras = winners.maxExtrasScore !== null && ev.extrasScore === winners.maxExtrasScore;
              const esTopPC =
                winners.maxValueRatio !== null &&
                ev.valueRatio !== null &&
                ev.valueRatio === winners.maxValueRatio;
              const tiendaPrincipal = getStoreNameFromUrl(m.url);

              return (
                <div
                  key={m.id}
                  className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-sm hover:shadow-md transition flex flex-col justify-between overflow-hidden"
                >
                  <div className="p-4 space-y-3">
                    {/* Top Meta */}
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-[11px] font-bold uppercase tracking-wide px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                          #{m.id} · {m.brand}
                        </span>
                        <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-md bg-slate-50 dark:bg-slate-800/70 text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-700">
                          Calidad {ev.qualityScore}/100
                        </span>
                        {esTopPC && (
                          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-700">
                            ★ Top P/C
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <EnergyBadge energyClass={m.energyClass} />
                        <button
                          onClick={() => hideModel(m.id)}
                          title="Ocultar modelo"
                          className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 rounded-lg transition"
                        >
                          <EyeOff className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Nombre Enlazado */}
                    <h3 className="text-base font-bold leading-snug">
                      {getSafeHttpUrl(m.url) ? (
                        <a
                          href={getSafeHttpUrl(m.url)}
                          target="_blank"
                          rel="noopener noreferrer"
                          title={`Abrir ficha de ${m.name} en ${tiendaPrincipal} (nueva pestaña)`}
                          className="group inline-flex items-start gap-1.5 text-indigo-700 dark:text-indigo-400 hover:text-indigo-900 dark:hover:text-indigo-300 transition"
                        >
                          <span className="underline decoration-indigo-300 dark:decoration-indigo-700 group-hover:decoration-indigo-600 underline-offset-4">
                            {m.name}
                          </span>
                          <ExternalLink className="w-3.5 h-3.5 shrink-0 mt-1 text-indigo-500" />
                        </a>
                      ) : (
                        <span className="text-slate-900 dark:text-white">{m.name}</span>
                      )}
                    </h3>

                    {/* Precio */}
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
                            } else if (e.key === 'Escape') {
                              setEditingPriceId(null);
                            }
                          }}
                          className="w-full px-2.5 py-1 text-xs font-bold bg-white dark:bg-slate-900 text-slate-900 dark:text-white border border-indigo-400 rounded-lg focus:outline-none"
                        />
                        <button
                          onClick={() => savePriceEdit(m.id)}
                          className="px-2.5 py-1 text-xs font-bold bg-emerald-600 text-white rounded-lg"
                        >
                          OK
                        </button>
                        <button
                          onClick={() => setEditingPriceId(null)}
                          className="px-2 py-1 text-xs bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 rounded-lg"
                        >
                          X
                        </button>
                      </div>
                    ) : !tienePrecio ? (
                      <div className="bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 rounded-xl p-3 flex items-center justify-between gap-2">
                        <span className="text-xs font-medium text-slate-400 italic block">Precio pendiente</span>
                        <button
                          onClick={() => startPriceEdit(m)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/60 hover:bg-indigo-100 border border-indigo-200 dark:border-indigo-800 rounded-lg transition"
                        >
                          <Pencil className="w-3 h-3" />
                          <span>Añadir</span>
                        </button>
                      </div>
                    ) : (
                      <div className="bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 rounded-xl p-3 flex items-center justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-xl font-extrabold text-slate-900 dark:text-white">
                              {formatearMoneda(precioFinal)} €
                            </span>
                            {esMejorPrecio && <BestBadge />}
                          </div>
                          <span className="text-[11px] text-slate-500 dark:text-slate-400 block mt-0.5">
                            Total 5 años: <strong>{coste5Anos} €</strong>
                          </span>
                        </div>
                        <button
                          onClick={() => startPriceEdit(m)}
                          title="Editar precio"
                          className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-white dark:hover:bg-slate-800 rounded-lg transition"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}

                    {/* Métricas Grid */}
                    <div className="grid grid-cols-3 gap-1.5 text-center">
                      <div
                        className={`p-2 rounded-xl border ${
                          esMejorCap
                            ? 'border-emerald-200 dark:border-emerald-800 bg-emerald-50/60 dark:bg-emerald-950/30'
                            : 'border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/50'
                        }`}
                      >
                        <span className="text-[10px] uppercase font-semibold text-slate-400 block">Capacidad</span>
                        <span className="text-xs font-extrabold text-slate-800 dark:text-slate-100">
                          {m.capTotal} L
                        </span>
                        {esMejorCap && (
                          <span className="block text-[9px] font-bold text-emerald-700 dark:text-emerald-400">
                            Mejor
                          </span>
                        )}
                      </div>
                      <div
                        className={`p-2 rounded-xl border ${
                          esMejorRuido
                            ? 'border-emerald-200 dark:border-emerald-800 bg-emerald-50/60 dark:bg-emerald-950/30'
                            : 'border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/50'
                        }`}
                      >
                        <span className="text-[10px] uppercase font-semibold text-slate-400 block">Ruido</span>
                        <span className="text-xs font-extrabold text-slate-800 dark:text-slate-100">
                          {m.noise} dB
                        </span>
                        {esMejorRuido && (
                          <span className="block text-[9px] font-bold text-emerald-700 dark:text-emerald-400">
                            Mejor
                          </span>
                        )}
                      </div>
                      <div
                        className={`p-2 rounded-xl border ${
                          esMejorConsumo
                            ? 'border-emerald-200 dark:border-emerald-800 bg-emerald-50/60 dark:bg-emerald-950/30'
                            : 'border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/50'
                        }`}
                      >
                        <span className="text-[10px] uppercase font-semibold text-slate-400 block">Consumo</span>
                        <span className="text-xs font-extrabold text-slate-800 dark:text-slate-100">
                          {m.consumption} kWh
                        </span>
                        {esMejorConsumo && (
                          <span className="block text-[9px] font-bold text-emerald-700 dark:text-emerald-400">
                            Mejor
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Ficha resumida */}
                    <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300 pt-1 border-t border-slate-100 dark:border-slate-800">
                      <li className="flex justify-between gap-2">
                        <span className="text-slate-400">Desglose:</span>
                        <span className="font-semibold text-slate-800 dark:text-slate-200">
                          {m.capFridge}L frigo / {m.capFreezer}L cong.
                        </span>
                      </li>
                      <li className="flex justify-between gap-2">
                        <span className="text-slate-400">Medidas:</span>
                        <span className="font-medium text-slate-700 dark:text-slate-300">
                          {m.height}×{m.width}×{m.depth} cm
                        </span>
                      </li>
                      <li className="flex justify-between gap-2">
                        <span className="text-slate-400">Acabado:</span>
                        <span className="font-medium text-slate-700 dark:text-slate-300 text-right">{m.color}</span>
                      </li>
                      <li className="flex justify-between gap-2">
                        <span className="text-slate-400">Luz / año:</span>
                        <span className="font-semibold text-amber-700 dark:text-amber-400">≈ {costeAnual} €/año</span>
                      </li>

                      <li
                        onClick={() => setTechModal({ category: 'cooling', modelId: m.id })}
                        className={`cursor-pointer p-1.5 rounded-lg border text-[11px] transition ${
                          esTopFrio
                            ? 'bg-emerald-50/80 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800'
                            : 'border-transparent hover:bg-slate-50 dark:hover:bg-slate-800/60'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-1">
                          <span>
                            <strong className="text-slate-700 dark:text-slate-200">Frío:</strong> {m.cooling}
                          </span>
                          <Info className="w-3.5 h-3.5 text-indigo-500 shrink-0 mt-0.5" />
                        </div>
                        {esTopFrio && (
                          <div className="mt-1">
                            <BestBadge text="Top Frío" />
                          </div>
                        )}
                      </li>

                      <li
                        onClick={() => setTechModal({ category: 'drawers', modelId: m.id })}
                        className={`cursor-pointer p-1.5 rounded-lg border text-[11px] transition ${
                          esTopCajones
                            ? 'bg-emerald-50/80 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800'
                            : 'border-transparent hover:bg-slate-50 dark:hover:bg-slate-800/60'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-1">
                          <span>
                            <strong className="text-slate-700 dark:text-slate-200">Cajones:</strong> {m.drawers}
                          </span>
                          <Info className="w-3.5 h-3.5 text-indigo-500 shrink-0 mt-0.5" />
                        </div>
                        {esTopCajones && (
                          <div className="mt-1">
                            <BestBadge text="Top Cajones" />
                          </div>
                        )}
                      </li>

                      <li
                        onClick={() => setTechModal({ category: 'extras', modelId: m.id })}
                        className={`cursor-pointer p-1.5 rounded-lg border text-[11px] transition ${
                          esTopExtras
                            ? 'bg-emerald-50/80 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800'
                            : 'border-transparent hover:bg-slate-50 dark:hover:bg-slate-800/60'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-1">
                          <span>
                            <strong className="text-slate-700 dark:text-slate-200">Extras:</strong> {m.extras}
                          </span>
                          <Info className="w-3.5 h-3.5 text-indigo-500 shrink-0 mt-0.5" />
                        </div>
                        {esTopExtras && (
                          <div className="mt-1">
                            <BestBadge text="Más Completo" />
                          </div>
                        )}
                      </li>
                    </ul>

                    {/* Otras Tiendas España */}
                    <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1.5">
                        Otras tiendas en España:
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {(m.otherStores || []).map((t, idx) => {
                          const safeUrl = getSafeHttpUrl(t.url);
                          if (!safeUrl) return null;
                          return (
                            <a
                              key={idx}
                              href={safeUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-50 dark:bg-slate-800 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 border border-slate-200 dark:border-slate-700 text-[11px] text-slate-700 dark:text-slate-300 hover:text-indigo-700 dark:hover:text-indigo-300 transition"
                            >
                              <span>{t.store}</span>
                              {t.price && (
                                <strong className="text-slate-900 dark:text-white">{formatearMoneda(t.price)}€</strong>
                              )}
                            </a>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {/* Card Footer */}
                  <div className="px-4 py-2.5 bg-slate-50 dark:bg-slate-800/60 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-3">
                      {getSafeHttpUrl(m.url) && (
                        <a
                          href={getSafeHttpUrl(m.url)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:text-indigo-800 dark:hover:text-indigo-300 inline-flex items-center gap-1"
                        >
                          <span>Ver en {tiendaPrincipal}</span>
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </a>
                      )}
                      {onSelectFridgeForMudanza && (
                        <button
                          onClick={() => handleChooseForMudanza(m)}
                          className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:underline inline-flex items-center gap-1"
                          title="Enviar este frigorífico a tu lista de Compras"
                        >
                          <ShoppingBag className="w-3 h-3" />
                          <span>Elegir</span>
                        </button>
                      )}
                    </div>
                    <button
                      onClick={() => hideModel(m.id)}
                      className="text-[11px] font-medium text-slate-400 hover:text-rose-600 transition"
                    >
                      Descartar
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Pie informativo y botón de restauración */}
      <div className="bg-white/80 dark:bg-slate-900/80 rounded-2xl border border-slate-200/80 dark:border-slate-800 px-5 py-3.5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
        <p>
          <strong className="text-slate-700 dark:text-slate-200">FrigoCompare Pro</strong> · Pulsa sobre{' '}
          <em>Sistema de Frío</em>, <em>Cajones</em> o <em>Extras</em> para ver la explicación de cada tecnología.
        </p>
        <button
          onClick={() => setIsConfirmRestoreOpen(true)}
          className="text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 underline transition shrink-0"
        >
          Restaurar los {INITIAL_FRIDGES.length} modelos base
        </button>
      </div>

      {/* Modal Explicación Técnica */}
      {techModalData && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
          onClick={() => setTechModal(null)}
        >
          <div
            className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-2xl overflow-hidden my-8"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/80 dark:bg-slate-800/50">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 rounded-xl">
                  <Sparkles className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                    {techModalData.title}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{techModalData.subtitle}</p>
                </div>
              </div>
              <button
                onClick={() => setTechModal(null)}
                className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 max-h-[72vh] overflow-y-auto text-sm text-slate-700 dark:text-slate-300">
              {techModalData.isSingleModel && (
                <div className="p-3.5 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-300 block mb-1">
                    Equipamiento en este frigorífico
                  </span>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">{techModalData.fieldText}</p>
                </div>
              )}

              {techModalData.matches.length > 0 ? (
                <div className="space-y-3">
                  {techModalData.matches.map((c, i) => (
                    <div
                      key={i}
                      className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 shadow-sm"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                        <h4 className="font-bold text-slate-900 dark:text-white text-sm">{c.title}</h4>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                            techModalData.isSingleModel
                              ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                          }`}
                        >
                          {c.level}
                        </span>
                      </div>
                      <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">{c.desc}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
                  Este modelo incorpora el equipamiento estándar de su gama para mantener la temperatura homogénea y
                  conservar los alimentos frescos.
                </p>
              )}
            </div>

            <div className="px-6 py-3.5 bg-slate-50 dark:bg-slate-800/50 border-t border-slate-100 dark:border-slate-800 flex justify-end">
              <button
                onClick={() => setTechModal(null)}
                className="px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-indigo-600 rounded-xl hover:bg-indigo-700 transition"
              >
                Entendido
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Añadir Nuevo Frigorífico */}
      {isAddModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
          onClick={() => setIsAddModalOpen(false)}
        >
          <div
            className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-2xl overflow-hidden my-8"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/70 dark:bg-slate-800/50">
              <div className="flex items-center gap-2">
                <div className="p-1.5 bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 rounded-lg">
                  <PlusCircle className="w-4 h-4" />
                </div>
                <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
                  Añadir Nuevo Frigorífico
                </h2>
              </div>
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddModelSubmit} className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Nombre / Modelo completo *
                  </label>
                  <input
                    type="text"
                    required
                    value={newModelForm.name}
                    onChange={(e) => setNewModelForm({ ...newModelForm, name: e.target.value })}
                    placeholder="Ej: Bosch KGN39AIAT Serie 6"
                    className="w-full px-3.5 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-white border border-slate-300 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Marca *</label>
                  <input
                    type="text"
                    required
                    value={newModelForm.brand}
                    onChange={(e) => setNewModelForm({ ...newModelForm, brand: e.target.value })}
                    placeholder="Ej: Bosch, Samsung, LG..."
                    className="w-full px-3.5 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-white border border-slate-300 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Precio (€) <span className="font-normal text-slate-400">(opcional)</span>
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={newModelForm.price}
                    onChange={(e) => setNewModelForm({ ...newModelForm, price: e.target.value })}
                    placeholder="Ej: 849.00"
                    className="w-full px-3.5 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-white border border-slate-300 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Enlace directo al producto (URL) *
                  </label>
                  <input
                    type="url"
                    required
                    value={newModelForm.url}
                    onChange={(e) => setNewModelForm({ ...newModelForm, url: e.target.value })}
                    placeholder="https://www.leroymerlin.es/productos/..."
                    className="w-full px-3.5 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-white border border-slate-300 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Clase Energética *
                  </label>
                  <select
                    required
                    value={newModelForm.energyClass}
                    onChange={(e) => setNewModelForm({ ...newModelForm, energyClass: e.target.value })}
                    className="w-full px-3.5 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-white border border-slate-300 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                  >
                    <option value="A">A</option>
                    <option value="B">B</option>
                    <option value="C">C</option>
                    <option value="D">D</option>
                    <option value="E">E</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Consumo Anual (kWh/año) *
                  </label>
                  <input
                    type="number"
                    min="50"
                    max="1000"
                    required
                    value={newModelForm.consumption}
                    onChange={(e) => setNewModelForm({ ...newModelForm, consumption: e.target.value })}
                    placeholder="162"
                    className="w-full px-3.5 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-white border border-slate-300 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Nivel de Ruido (dB) *
                  </label>
                  <input
                    type="number"
                    min="20"
                    max="60"
                    required
                    value={newModelForm.noise}
                    onChange={(e) => setNewModelForm({ ...newModelForm, noise: e.target.value })}
                    placeholder="35"
                    className="w-full px-3.5 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-white border border-slate-300 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Acabado / Color
                  </label>
                  <input
                    type="text"
                    value={newModelForm.color}
                    onChange={(e) => setNewModelForm({ ...newModelForm, color: e.target.value })}
                    placeholder="Acero Inoxidable"
                    className="w-full px-3.5 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-white border border-slate-300 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Capacidad Frigorífico (L) *
                  </label>
                  <input
                    type="number"
                    min="50"
                    max="600"
                    required
                    value={newModelForm.capFridge}
                    onChange={(e) => setNewModelForm({ ...newModelForm, capFridge: e.target.value })}
                    placeholder="260"
                    className="w-full px-3.5 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-white border border-slate-300 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Capacidad Congelador (L) *
                  </label>
                  <input
                    type="number"
                    min="20"
                    max="400"
                    required
                    value={newModelForm.capFreezer}
                    onChange={(e) => setNewModelForm({ ...newModelForm, capFreezer: e.target.value })}
                    placeholder="103"
                    className="w-full px-3.5 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-white border border-slate-300 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-3 gap-2 sm:col-span-2">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Alto (cm)</label>
                    <input
                      type="number"
                      step="0.1"
                      value={newModelForm.height}
                      onChange={(e) => setNewModelForm({ ...newModelForm, height: e.target.value })}
                      className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-white border border-slate-300 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Ancho (cm)</label>
                    <input
                      type="number"
                      step="0.1"
                      value={newModelForm.width}
                      onChange={(e) => setNewModelForm({ ...newModelForm, width: e.target.value })}
                      className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-white border border-slate-300 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Fondo (cm)</label>
                    <input
                      type="number"
                      step="0.1"
                      value={newModelForm.depth}
                      onChange={(e) => setNewModelForm({ ...newModelForm, depth: e.target.value })}
                      className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-white border border-slate-300 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Sistema de Frío
                  </label>
                  <input
                    type="text"
                    value={newModelForm.cooling}
                    onChange={(e) => setNewModelForm({ ...newModelForm, cooling: e.target.value })}
                    placeholder="Total No Frost (MultiAirFlow)"
                    className="w-full px-3.5 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-white border border-slate-300 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Cajones Especiales
                  </label>
                  <input
                    type="text"
                    value={newModelForm.drawers}
                    onChange={(e) => setNewModelForm({ ...newModelForm, drawers: e.target.value })}
                    placeholder="Zona 0°C y regulador de humedad"
                    className="w-full px-3.5 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-white border border-slate-300 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Extras Destacados
                  </label>
                  <input
                    type="text"
                    value={newModelForm.extras}
                    onChange={(e) => setNewModelForm({ ...newModelForm, extras: e.target.value })}
                    placeholder="Botellero, Wi-Fi, Super Cool..."
                    className="w-full px-3.5 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-white border border-slate-300 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-700 transition"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-sm font-semibold text-white bg-indigo-600 rounded-xl hover:bg-indigo-700 shadow-sm transition"
                >
                  Guardar en comparador
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Confirmación Restaurar Base */}
      {isConfirmRestoreOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setIsConfirmRestoreOpen(false)}
        >
          <div
            className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-md p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-3">
              <div className="p-2 bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300 rounded-xl shrink-0">
                <RotateCcw className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Restaurar los {INITIAL_FRIDGES.length} modelos base
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                  Se volverán a cargar los {INITIAL_FRIDGES.length} frigoríficos con sus precios iniciales y tiendas de
                  referencia en España. ¿Continuar?
                </p>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                onClick={() => setIsConfirmRestoreOpen(false)}
                className="px-4 py-2 text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-700 transition"
              >
                Cancelar
              </button>
              <button
                onClick={handleRestoreAllBase}
                className="px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-indigo-600 rounded-xl hover:bg-indigo-700 transition"
              >
                Sí, restaurar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Notificación Toast */}
      {toastMsg && (
        <div className="fixed bottom-5 right-5 z-50 transition-all duration-300 pointer-events-none">
          <div className="bg-slate-900 dark:bg-slate-800 text-white px-4 py-3 rounded-xl shadow-lg border border-slate-700 flex items-center gap-2.5 text-xs sm:text-sm font-medium">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{toastMsg}</span>
          </div>
        </div>
      )}
    </div>
  );
}
