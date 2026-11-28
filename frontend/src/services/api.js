const API_BASE = '/api';
const LOCAL_STORAGE_KEY = 'mudanza_items_v2';
const LOCAL_STORAGE_BUDGET_KEY = 'mudanza_budget_v2';
const LOCAL_STORAGE_MONTHS_KEY = 'mudanza_months_v2';
const LOCAL_STORAGE_MEXP_KEY = 'mudanza_mexp_v2';
const FRIDGE_MODELS_KEY = 'frigocompare_43_modelos_v1';
const FRIDGE_PREV_KEYS = [
  'frigocompare_20_modelos_v1',
  'frigocompare_17_modelos_v1',
  'frigocompare_13_modelos_v1',
  'frigocompare_10_modelos_v1',
  'frigocompare_5_finalistas_v1',
  'frigocompare_14_modelos_v1'
];
const FRIDGE_KWH_KEY = 'frigocompare_kwh_valor_v1';
const FRIDGE_HIDDEN_KEY = 'frigocompare_ocultos_v1';

function getLocalItems() {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify([]));
      return [];
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    // Remove legacy sample items if present
    return parsed.filter(i => !/^item-[1-9]$/.test(i.id));
  } catch {
    return [];
  }
}

function saveLocalItems(items) {
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(items));
  } catch (e) {
    console.error('Error saving local storage:', e);
  }
}

function getLocalBudget() {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_BUDGET_KEY);
    return raw ? Number(raw) : 0;
  } catch {
    return 0;
  }
}

function saveLocalBudget(budget) {
  try {
    localStorage.setItem(LOCAL_STORAGE_BUDGET_KEY, String(budget));
  } catch (e) {
    console.error('Error saving local budget:', e);
  }
}

function getLocalMonthlyBudgets() {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_MONTHS_KEY);
    if (!raw) {
      localStorage.setItem(LOCAL_STORAGE_MONTHS_KEY, JSON.stringify([]));
      return [];
    }
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

function saveLocalMonthlyBudgets(months) {
  try {
    localStorage.setItem(LOCAL_STORAGE_MONTHS_KEY, JSON.stringify(months));
  } catch (e) {
    console.error('Error saving local monthly budgets:', e);
  }
}

function getLocalMonthlyExpenses() {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_MEXP_KEY);
    if (!raw) {
      localStorage.setItem(LOCAL_STORAGE_MEXP_KEY, JSON.stringify([]));
      return [];
    }
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

function saveLocalMonthlyExpenses(expenses) {
  try {
    localStorage.setItem(LOCAL_STORAGE_MEXP_KEY, JSON.stringify(expenses));
  } catch (e) {
    console.error('Error saving local monthly expenses:', e);
  }
}

export const api = {
  // Check backend availability
  async checkConnection() {
    try {
      const res = await fetch(`${API_BASE}/health`, { signal: AbortSignal.timeout(1800) });
      return res.ok;
    } catch {
      return false;
    }
  },

  // -------------------------
  // ITEMS & MAIN STATS
  // -------------------------
  async getItems() {
    try {
      const res = await fetch(`${API_BASE}/items`, { signal: AbortSignal.timeout(2500) });
      if (res.ok) {
        const data = await res.json();
        saveLocalItems(data.items);
        return { isOnline: true, items: data.items };
      }
    } catch (e) {
      console.warn('API unavailable, using local storage cache', e);
    }
    return { isOnline: false, items: getLocalItems() };
  },

  async getStats() {
    try {
      const res = await fetch(`${API_BASE}/stats`, { signal: AbortSignal.timeout(2500) });
      if (res.ok) {
        const data = await res.json();
        return { isOnline: true, stats: data };
      }
    } catch (e) {
      console.warn('Stats API unavailable, calculating locally', e);
    }

    const items = getLocalItems();
    const budget = getLocalBudget();
    let spentTotal = 0;
    let estimatedPending = 0;
    const statusCounts = { pending: 0, cart: 0, purchased: 0, shipped: 0, received: 0 };
    const priorityCounts = { urgent: 0, high: 0, medium: 0, low: 0 };
    const roomStats = {};

    items.forEach(item => {
      statusCounts[item.status] = (statusCounts[item.status] || 0) + 1;
      priorityCounts[item.priority] = (priorityCounts[item.priority] || 0) + 1;
      const isCompleted = item.status === 'purchased' || item.status === 'shipped' || item.status === 'received';
      if (isCompleted) {
        spentTotal += (Number(item.actualPrice) || Number(item.estimatedPrice) || 0);
      } else {
        estimatedPending += (Number(item.estimatedPrice) || 0);
      }

      const r = item.room || 'General';
      if (!roomStats[r]) roomStats[r] = { count: 0, spent: 0, pendingCount: 0 };
      roomStats[r].count += 1;
      if (isCompleted) {
        roomStats[r].spent += (Number(item.actualPrice) || Number(item.estimatedPrice) || 0);
      } else {
        roomStats[r].pendingCount += 1;
      }
    });

    return {
      isOnline: false,
      stats: {
        budget,
        spentTotal: Number(spentTotal.toFixed(2)),
        estimatedPending: Number(estimatedPending.toFixed(2)),
        totalEstimatedOverall: Number((spentTotal + estimatedPending).toFixed(2)),
        remainingBudget: Number((budget - spentTotal).toFixed(2)),
        completionPercentage: items.length > 0
          ? Math.round(((statusCounts.purchased + statusCounts.shipped + statusCounts.received) / items.length) * 100)
          : 0,
        totalItems: items.length,
        statusCounts,
        priorityCounts,
        roomStats
      }
    };
  },

  async createItem(itemData) {
    try {
      const res = await fetch(`${API_BASE}/items`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(itemData),
        signal: AbortSignal.timeout(3000)
      });
      if (res.ok) {
        const created = await res.json();
        const items = getLocalItems();
        saveLocalItems([created, ...items]);
        return created;
      }
    } catch (e) {
      console.warn('API create item failed, storing in localStorage', e);
    }

    const newItem = {
      ...itemData,
      id: `local-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      createdAt: new Date().toISOString()
    };
    const items = getLocalItems();
    saveLocalItems([newItem, ...items]);
    return newItem;
  },

  async updateItem(id, itemData) {
    try {
      const res = await fetch(`${API_BASE}/items/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(itemData),
        signal: AbortSignal.timeout(3000)
      });
      if (res.ok) {
        const updated = await res.json();
        const items = getLocalItems().map(i => i.id === id ? updated : i);
        saveLocalItems(items);
        return updated;
      }
    } catch (e) {
      console.warn('API update failed, updating locally', e);
    }

    const items = getLocalItems();
    const updated = { ...itemData, id, updatedAt: new Date().toISOString() };
    saveLocalItems(items.map(i => i.id === id ? updated : i));
    return updated;
  },

  async toggleStatus(id, newStatus, actualPrice) {
    try {
      const res = await fetch(`${API_BASE}/items/${id}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus, actualPrice }),
        signal: AbortSignal.timeout(3000)
      });
      if (res.ok) {
        const updated = await res.json();
        const items = getLocalItems().map(i => i.id === id ? updated : i);
        saveLocalItems(items);
        return updated;
      }
    } catch (e) {
      console.warn('API status patch failed, updating locally', e);
    }

    const items = getLocalItems();
    const item = items.find(i => i.id === id);
    if (item) {
      item.status = newStatus;
      if (actualPrice !== undefined) item.actualPrice = actualPrice;
      saveLocalItems(items);
    }
    return item;
  },

  async deleteItem(id) {
    try {
      const res = await fetch(`${API_BASE}/items/${id}`, {
        method: 'DELETE',
        signal: AbortSignal.timeout(3000)
      });
      if (res.ok) {
        saveLocalItems(getLocalItems().filter(i => i.id !== id));
        return true;
      }
    } catch (e) {
      console.warn('API delete failed, removing locally', e);
    }

    saveLocalItems(getLocalItems().filter(i => i.id !== id));
    return true;
  },

  async updateBudget(budget) {
    saveLocalBudget(budget);
    try {
      await fetch(`${API_BASE}/budget`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ budget }),
        signal: AbortSignal.timeout(2000)
      });
    } catch {}
    return budget;
  },

  async seedTemplates() {
    try {
      const res = await fetch(`${API_BASE}/items/seed-templates`, {
        method: 'POST',
        signal: AbortSignal.timeout(3000)
      });
      if (res.ok) return await res.json();
    } catch {}

    const extra = [
      { id: `seed-${Date.now()}-1`, title: "Escalera tijera de aluminio (3-4 peldaños)", room: "General", priority: "urgent", status: "pending", estimatedPrice: 38, store: "Leroy Merlin", notes: "Imprescindible para montar plafones y cortinas" },
      { id: `seed-${Date.now()}-2`, title: "Pack perchas antideslizantes terciopelo (x30)", room: "Dormitorio", priority: "high", status: "pending", estimatedPrice: 20, store: "Amazon", notes: "Para el armario principal" },
      { id: `seed-${Date.now()}-3`, title: "Escobilla y portarrollos de baño", room: "Baño", priority: "urgent", status: "pending", estimatedPrice: 15, store: "IKEA", notes: "Sin taladro (adhesivo o de pie)" }
    ];
    const items = getLocalItems();
    saveLocalItems([...extra, ...items]);
    return { message: "Plantillas añadidas", added: extra.length };
  },

  // ------------------------------------
  // MONTHLY BUDGETS & EXPENSES METHODS
  // ------------------------------------
  async getMonthlyData() {
    try {
      const res = await fetch(`${API_BASE}/monthly-data`, { signal: AbortSignal.timeout(2500) });
      if (res.ok) {
        const data = await res.json();
        saveLocalMonthlyBudgets(data.monthlyBudgets);
        saveLocalMonthlyExpenses(data.monthlyExpenses);
        return { isOnline: true, data };
      }
    } catch (e) {
      console.warn('Monthly API unavailable, using local calculation', e);
    }

    const monthlyBudgets = getLocalMonthlyBudgets();
    const monthlyExpenses = getLocalMonthlyExpenses();
    const summaryByMonth = {};

    monthlyBudgets.forEach(b => {
      summaryByMonth[b.month] = {
        month: b.month,
        name: b.name,
        budget: Number(b.budget) || 0,
        notes: b.notes || '',
        paidTotal: 0,
        plannedTotal: 0,
        totalForecast: 0,
        remainingBudget: Number(b.budget) || 0,
        balanceForecast: Number(b.budget) || 0,
        expenseCount: 0,
        paidCount: 0,
        plannedCount: 0,
        executionPercent: 0
      };
    });

    monthlyExpenses.forEach(exp => {
      const m = exp.month;
      if (!summaryByMonth[m]) {
        summaryByMonth[m] = {
          month: m,
          name: m,
          budget: 0,
          notes: '',
          paidTotal: 0,
          plannedTotal: 0,
          totalForecast: 0,
          remainingBudget: 0,
          balanceForecast: 0,
          expenseCount: 0,
          paidCount: 0,
          plannedCount: 0,
          executionPercent: 0
        };
      }
      const item = summaryByMonth[m];
      item.expenseCount += 1;
      const actual = Number(exp.actualAmount) || 0;
      const estimated = Number(exp.estimatedAmount) || 0;
      if (exp.status === 'paid') {
        const amount = actual > 0 ? actual : estimated;
        item.paidTotal += amount;
        item.paidCount += 1;
      } else {
        item.plannedTotal += estimated;
        item.plannedCount += 1;
      }
    });

    Object.values(summaryByMonth).forEach(s => {
      s.paidTotal = Number(s.paidTotal.toFixed(2));
      s.plannedTotal = Number(s.plannedTotal.toFixed(2));
      s.totalForecast = Number((s.paidTotal + s.plannedTotal).toFixed(2));
      s.remainingBudget = Number((s.budget - s.paidTotal).toFixed(2));
      s.balanceForecast = Number((s.budget - s.totalForecast).toFixed(2));
      s.executionPercent = s.budget > 0 ? Math.min(Math.round((s.paidTotal / s.budget) * 100), 100) : 0;
    });

    return {
      isOnline: false,
      data: {
        monthlyBudgets,
        monthlyExpenses,
        summaryByMonth
      }
    };
  },

  async saveMonthlyBudget(budgetData) {
    try {
      const res = await fetch(`${API_BASE}/monthly-budgets`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(budgetData),
        signal: AbortSignal.timeout(3000)
      });
      if (res.ok) {
        const saved = await res.json();
        const list = getLocalMonthlyBudgets();
        const idx = list.findIndex(b => b.month === saved.month);
        if (idx >= 0) list[idx] = saved;
        else list.push(saved);
        list.sort((a, b) => a.month.localeCompare(b.month));
        saveLocalMonthlyBudgets(list);
        return saved;
      }
    } catch (e) {
      console.warn('API save monthly budget failed, saving locally', e);
    }

    const list = getLocalMonthlyBudgets();
    const idx = list.findIndex(b => b.month === budgetData.month);
    if (idx >= 0) list[idx] = budgetData;
    else list.push(budgetData);
    list.sort((a, b) => a.month.localeCompare(b.month));
    saveLocalMonthlyBudgets(list);
    return budgetData;
  },

  async deleteMonthlyBudget(month) {
    try {
      await fetch(`${API_BASE}/monthly-budgets/${month}`, {
        method: 'DELETE',
        signal: AbortSignal.timeout(3000)
      });
    } catch (e) {
      console.warn('API delete month failed, deleting locally', e);
    }
    const list = getLocalMonthlyBudgets().filter(b => b.month !== month);
    saveLocalMonthlyBudgets(list);
    saveLocalMonthlyExpenses(getLocalMonthlyExpenses().filter(e => e.month !== month));
    return true;
  },

  async createMonthlyExpense(expenseData) {
    try {
      const res = await fetch(`${API_BASE}/monthly-expenses`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(expenseData),
        signal: AbortSignal.timeout(3000)
      });
      if (res.ok) {
        const created = await res.json();
        const list = getLocalMonthlyExpenses();
        saveLocalMonthlyExpenses([created, ...list]);
        return created;
      }
    } catch (e) {
      console.warn('API create monthly expense failed, saving locally', e);
    }

    const newExp = {
      ...expenseData,
      id: `local-mexp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      createdAt: new Date().toISOString()
    };
    const list = getLocalMonthlyExpenses();
    saveLocalMonthlyExpenses([newExp, ...list]);
    return newExp;
  },

  async updateMonthlyExpense(id, expenseData) {
    try {
      const res = await fetch(`${API_BASE}/monthly-expenses/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(expenseData),
        signal: AbortSignal.timeout(3000)
      });
      if (res.ok) {
        const updated = await res.json();
        const list = getLocalMonthlyExpenses().map(e => e.id === id ? updated : e);
        saveLocalMonthlyExpenses(list);
        return updated;
      }
    } catch (e) {
      console.warn('API update monthly expense failed, updating locally', e);
    }

    const list = getLocalMonthlyExpenses().map(e => e.id === id ? { ...e, ...expenseData } : e);
    saveLocalMonthlyExpenses(list);
    return { ...expenseData, id };
  },

  async toggleMonthlyExpenseStatus(id, newStatus, actualAmount) {
    try {
      const res = await fetch(`${API_BASE}/monthly-expenses/${id}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus, actualAmount }),
        signal: AbortSignal.timeout(3000)
      });
      if (res.ok) {
        const updated = await res.json();
        const list = getLocalMonthlyExpenses().map(e => e.id === id ? updated : e);
        saveLocalMonthlyExpenses(list);
        return updated;
      }
    } catch (e) {
      console.warn('API toggle monthly status failed, updating locally', e);
    }

    const list = getLocalMonthlyExpenses();
    const item = list.find(e => e.id === id);
    if (item) {
      item.status = newStatus;
      if (actualAmount !== undefined) item.actualAmount = actualAmount;
      if (newStatus === 'paid' && (!item.actualAmount || item.actualAmount === 0)) {
        item.actualAmount = item.estimatedAmount;
      }
      saveLocalMonthlyExpenses(list);
    }
    return item;
  },

  async deleteMonthlyExpense(id) {
    try {
      await fetch(`${API_BASE}/monthly-expenses/${id}`, {
        method: 'DELETE',
        signal: AbortSignal.timeout(3000)
      });
    } catch (e) {
      console.warn('API delete monthly expense failed, removing locally', e);
    }

    const list = getLocalMonthlyExpenses().filter(e => e.id !== id);
    saveLocalMonthlyExpenses(list);
    return true;
  },

  // ------------------------------------
  // FRIDGE COMPARATOR METHODS
  // ------------------------------------
  async getFridgeComparator(initialFridges = []) {
    try {
      const res = await fetch(`${API_BASE}/fridges`, { signal: AbortSignal.timeout(2500) });
      if (res.ok) {
        const payload = await res.json();
        if (payload.configured && payload.data && Array.isArray(payload.data.models) && payload.data.models.length > 0) {
          saveLocalFridgeData(payload.data);
          return { isOnline: true, data: payload.data };
        }
        // Server not configured yet: migrate from localStorage if present
        const local = getLocalFridgeData(initialFridges);
        return { isOnline: true, data: local };
      }
    } catch (e) {
      console.warn('Fridge API unavailable, using local storage', e);
    }
    return { isOnline: false, data: getLocalFridgeData(initialFridges) };
  },

  async saveFridgeComparator(fridgeState) {
    saveLocalFridgeData(fridgeState);
    try {
      const res = await fetch(`${API_BASE}/fridges`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(fridgeState),
        signal: AbortSignal.timeout(3000)
      });
      if (res.ok) {
        const payload = await res.json();
        return { isOnline: true, data: payload.data };
      }
    } catch (e) {
      console.warn('Fridge API save failed, saved locally', e);
    }
    return { isOnline: false, data: fridgeState };
  },

  // ------------------------------------
  // APPLIANCE COMPARATORS (washers, dryers, dishwashers)
  // ------------------------------------
  async getApplianceComparator(category, initialModels = [], defaults = {}) {
    try {
      const res = await fetch(`${API_BASE}/appliances/${category}`, { signal: AbortSignal.timeout(2500) });
      if (res.ok) {
        const payload = await res.json();
        if (payload.configured && payload.data && Array.isArray(payload.data.models) && payload.data.models.length > 0) {
          saveLocalApplianceData(category, payload.data);
          return { isOnline: true, data: payload.data };
        }
        return { isOnline: true, data: getLocalApplianceData(category, initialModels, defaults) };
      }
    } catch (e) {
      console.warn(`Appliance API (${category}) unavailable, using local storage`, e);
    }
    return { isOnline: false, data: getLocalApplianceData(category, initialModels, defaults) };
  },

  async saveApplianceComparator(category, state) {
    saveLocalApplianceData(category, state);
    try {
      const res = await fetch(`${API_BASE}/appliances/${category}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(state),
        signal: AbortSignal.timeout(3000)
      });
      if (res.ok) {
        const payload = await res.json();
        return { isOnline: true, data: payload.data };
      }
    } catch (e) {
      console.warn(`Appliance API (${category}) save failed, saved locally`, e);
    }
    return { isOnline: false, data: state };
  }
};

function getLocalFridgeData(initialFridges = []) {
  let kwhPrice = 0.18;
  let hiddenIds = [];
  let models = null;

  try {
    const rawKwh = localStorage.getItem(FRIDGE_KWH_KEY);
    if (rawKwh !== null && !isNaN(parseFloat(rawKwh)) && parseFloat(rawKwh) > 0) {
      kwhPrice = parseFloat(rawKwh);
    }
    const rawHidden = localStorage.getItem(FRIDGE_HIDDEN_KEY);
    if (rawHidden) {
      const parsedHidden = JSON.parse(rawHidden);
      if (Array.isArray(parsedHidden)) hiddenIds = parsedHidden;
    }

    const rawModels = localStorage.getItem(FRIDGE_MODELS_KEY);
    if (rawModels) {
      const parsed = JSON.parse(rawModels);
      if (Array.isArray(parsed) && parsed.length > 0) {
        models = parsed.map(m => {
          const ref = initialFridges.find(d => d.name === m.name);
          return {
            ...m,
            otherStores: Array.isArray(m.otherStores) && m.otherStores.length > 0
              ? m.otherStores
              : (ref ? ref.otherStores : [])
          };
        });
      }
    }

    if (!models) {
      for (const oldKey of FRIDGE_PREV_KEYS) {
        const prevRaw = localStorage.getItem(oldKey);
        if (prevRaw) {
          const prevList = JSON.parse(prevRaw);
          if (Array.isArray(prevList) && prevList.length > 0) {
            models = initialFridges.map(base => {
              const match = prevList.find(p => p.name === base.name);
              if (match) {
                return {
                  ...base,
                  price: match.price !== undefined ? match.price : base.price
                };
              }
              return { ...base };
            });
            break;
          }
        }
      }
    }
  } catch (e) {
    console.error('Error reading local fridge comparator state:', e);
  }

  return {
    models: models || JSON.parse(JSON.stringify(initialFridges)),
    kwhPrice,
    hiddenIds
  };
}

function saveLocalFridgeData(state) {
  try {
    if (Array.isArray(state.models)) {
      localStorage.setItem(FRIDGE_MODELS_KEY, JSON.stringify(state.models));
    }
    if (state.kwhPrice !== undefined && !isNaN(Number(state.kwhPrice))) {
      localStorage.setItem(FRIDGE_KWH_KEY, String(state.kwhPrice));
    }
    if (Array.isArray(state.hiddenIds)) {
      localStorage.setItem(FRIDGE_HIDDEN_KEY, JSON.stringify(state.hiddenIds));
    }
  } catch (e) {
    console.error('Error saving local fridge comparator state:', e);
  }
}

function applianceStorageKey(category) {
  return `mudanza_appliance_${category}_v1`;
}

function getLocalApplianceData(category, initialModels = [], defaults = {}) {
  const fallback = {
    models: JSON.parse(JSON.stringify(initialModels)),
    kwhPrice: defaults.kwhPrice ?? 0.18,
    hiddenIds: []
  };
  try {
    const raw = localStorage.getItem(applianceStorageKey(category));
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.models) || parsed.models.length === 0) return fallback;
    return {
      models: parsed.models,
      kwhPrice: parsed.kwhPrice ?? fallback.kwhPrice,
      hiddenIds: Array.isArray(parsed.hiddenIds) ? parsed.hiddenIds : []
    };
  } catch (e) {
    console.error('Error reading local appliance comparator state:', e);
    return fallback;
  }
}

function saveLocalApplianceData(category, state) {
  try {
    localStorage.setItem(applianceStorageKey(category), JSON.stringify(state));
  } catch (e) {
    console.error('Error saving local appliance comparator state:', e);
  }
}
