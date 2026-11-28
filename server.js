const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const app = express();
const PORT = Number(process.env.PORT) || 3001;
const HOST = process.env.HOST || '127.0.0.1';

app.disable('x-powered-by');
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'no-referrer');
  next();
});
app.use(cors());
app.use(express.json({ limit: '5mb' }));

const DATA_DIR = path.join(__dirname, 'data');
const DB_FILE = path.join(DATA_DIR, 'mudanza_data.json');

const VALID_PRIORITIES = new Set(['urgent', 'high', 'medium', 'low']);
const VALID_ITEM_STATUSES = new Set(['pending', 'cart', 'purchased', 'shipped', 'received']);
const VALID_EXPENSE_STATUSES = new Set(['planned', 'paid']);
const APPLIANCE_CATEGORIES = ['washers', 'dryers', 'dishwashers'];

// Ensure data folder exists
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const DEFAULT_DATA = {
  budget: 0,
  items: [],
  monthlyBudgets: [],
  monthlyExpenses: [],
  fridgeComparator: null,
  appliances: {}
};

function generateId(prefix) {
  return `${prefix}-${Date.now()}-${crypto.randomUUID().slice(0, 8)}`;
}

function toNonNegativeNumber(value, fallback = 0) {
  const num = Number(value);
  return Number.isFinite(num) && num >= 0 ? num : fallback;
}

function toSafeString(value, fallback = '') {
  return typeof value === 'string' ? value.trim() : fallback;
}

function sanitizeUrl(value) {
  if (typeof value !== 'string') return '';
  const trimmed = value.trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.href;
    }
    return '';
  } catch {
    return '';
  }
}

function readDb() {
  try {
    if (!fs.existsSync(DB_FILE)) {
      writeDb(DEFAULT_DATA);
      return JSON.parse(JSON.stringify(DEFAULT_DATA));
    }
    const content = fs.readFileSync(DB_FILE, 'utf-8');
    const parsed = JSON.parse(content);
    if (parsed.budget === undefined || !Number.isFinite(Number(parsed.budget))) {
      parsed.budget = 0;
    }
    if (!Array.isArray(parsed.items)) {
      parsed.items = [];
    }
    if (!Array.isArray(parsed.monthlyBudgets)) {
      parsed.monthlyBudgets = [];
    }
    if (!Array.isArray(parsed.monthlyExpenses)) {
      parsed.monthlyExpenses = [];
    }
    if (parsed.fridgeComparator === undefined) {
      parsed.fridgeComparator = null;
    }
    if (!parsed.appliances || typeof parsed.appliances !== 'object' || Array.isArray(parsed.appliances)) {
      parsed.appliances = {};
    }
    return parsed;
  } catch (error) {
    console.error('Error reading database file:', error);
    return JSON.parse(JSON.stringify(DEFAULT_DATA));
  }
}

function writeDb(data) {
  try {
    const tmpFile = `${DB_FILE}.tmp`;
    fs.writeFileSync(tmpFile, JSON.stringify(data, null, 2), 'utf-8');
    fs.renameSync(tmpFile, DB_FILE);
    return true;
  } catch (error) {
    console.error('Error writing to database file:', error);
    return false;
  }
}

// ----------------------------------------------------
// REST API ROUTES: Health & Items
// ----------------------------------------------------

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', service: 'MudanzaFlow API', time: new Date().toISOString() });
});

app.get('/api/items', (req, res) => {
  const db = readDb();
  let items = db.items || [];
  const { room, priority, status, search } = req.query;

  if (room && room !== 'all') {
    items = items.filter((i) => (i.room || '').toLowerCase() === String(room).toLowerCase());
  }
  if (priority && priority !== 'all') {
    items = items.filter((i) => i.priority === priority);
  }
  if (status && status !== 'all') {
    items = items.filter((i) => i.status === status);
  }
  if (search) {
    const q = String(search).toLowerCase();
    items = items.filter(
      (i) =>
        (i.title || '').toLowerCase().includes(q) ||
        (i.notes && i.notes.toLowerCase().includes(q)) ||
        (i.store && i.store.toLowerCase().includes(q)) ||
        (i.room && i.room.toLowerCase().includes(q))
    );
  }

  res.json({
    total: items.length,
    items
  });
});

app.get('/api/stats', (req, res) => {
  const db = readDb();
  const items = db.items || [];
  const budget = toNonNegativeNumber(db.budget, 0);

  let spentTotal = 0;
  let estimatedPending = 0;
  const statusCounts = { pending: 0, cart: 0, purchased: 0, shipped: 0, received: 0 };
  const priorityCounts = { urgent: 0, high: 0, medium: 0, low: 0 };
  const roomStats = {};

  items.forEach((item) => {
    statusCounts[item.status] = (statusCounts[item.status] || 0) + 1;
    priorityCounts[item.priority] = (priorityCounts[item.priority] || 0) + 1;

    const isCompleted =
      item.status === 'purchased' || item.status === 'shipped' || item.status === 'received';
    const actual = toNonNegativeNumber(item.actualPrice, 0);
    const estimated = toNonNegativeNumber(item.estimatedPrice, 0);

    if (isCompleted) {
      spentTotal += actual > 0 ? actual : estimated;
    } else {
      estimatedPending += estimated;
    }

    const r = item.room || 'General';
    if (!roomStats[r]) {
      roomStats[r] = { count: 0, spent: 0, pendingCount: 0 };
    }
    roomStats[r].count += 1;
    if (isCompleted) {
      roomStats[r].spent += actual > 0 ? actual : estimated;
    } else {
      roomStats[r].pendingCount += 1;
    }
  });

  const totalEstimatedOverall = spentTotal + estimatedPending;
  const remainingBudget = budget - spentTotal;
  const completionPercentage =
    items.length > 0
      ? Math.round(
          ((statusCounts.purchased + statusCounts.shipped + statusCounts.received) / items.length) *
            100
        )
      : 0;

  res.json({
    budget,
    spentTotal: Number(spentTotal.toFixed(2)),
    estimatedPending: Number(estimatedPending.toFixed(2)),
    totalEstimatedOverall: Number(totalEstimatedOverall.toFixed(2)),
    remainingBudget: Number(remainingBudget.toFixed(2)),
    completionPercentage,
    totalItems: items.length,
    statusCounts,
    priorityCounts,
    roomStats
  });
});

app.post('/api/items', (req, res) => {
  const db = readDb();
  const body = req.body || {};
  const title = toSafeString(body.title);

  if (!title) {
    return res.status(400).json({ error: 'El título del artículo es obligatorio' });
  }

  const room = toSafeString(body.room, 'General') || 'General';
  const newItem = {
    id: generateId('item'),
    title,
    category: toSafeString(body.category, room) || room,
    room,
    priority: VALID_PRIORITIES.has(body.priority) ? body.priority : 'medium',
    status: VALID_ITEM_STATUSES.has(body.status) ? body.status : 'pending',
    estimatedPrice: toNonNegativeNumber(body.estimatedPrice, 0),
    actualPrice: toNonNegativeNumber(body.actualPrice, 0),
    store: toSafeString(body.store),
    url: sanitizeUrl(body.url),
    assignee: toSafeString(body.assignee),
    notes: toSafeString(body.notes),
    createdAt: new Date().toISOString()
  };

  db.items.unshift(newItem);
  writeDb(db);

  res.status(201).json(newItem);
});

app.put('/api/items/:id', (req, res) => {
  const db = readDb();
  const index = db.items.findIndex((i) => i.id === req.params.id);

  if (index === -1) {
    return res.status(404).json({ error: 'Artículo no encontrado' });
  }

  const current = db.items[index];
  const body = req.body || {};
  const nextTitle = body.title !== undefined ? toSafeString(body.title) : current.title;

  if (!nextTitle) {
    return res.status(400).json({ error: 'El título del artículo es obligatorio' });
  }

  const nextRoom = body.room !== undefined ? toSafeString(body.room, 'General') || 'General' : current.room;
  const updated = {
    id: current.id,
    title: nextTitle,
    room: nextRoom,
    category: body.category !== undefined ? toSafeString(body.category, nextRoom) || nextRoom : current.category,
    priority: VALID_PRIORITIES.has(body.priority) ? body.priority : current.priority,
    status: VALID_ITEM_STATUSES.has(body.status) ? body.status : current.status,
    estimatedPrice:
      body.estimatedPrice !== undefined
        ? toNonNegativeNumber(body.estimatedPrice, 0)
        : toNonNegativeNumber(current.estimatedPrice, 0),
    actualPrice:
      body.actualPrice !== undefined
        ? toNonNegativeNumber(body.actualPrice, 0)
        : toNonNegativeNumber(current.actualPrice, 0),
    store: body.store !== undefined ? toSafeString(body.store) : current.store || '',
    url: body.url !== undefined ? sanitizeUrl(body.url) : current.url || '',
    assignee: body.assignee !== undefined ? toSafeString(body.assignee) : current.assignee || '',
    notes: body.notes !== undefined ? toSafeString(body.notes) : current.notes || '',
    createdAt: current.createdAt,
    updatedAt: new Date().toISOString()
  };

  db.items[index] = updated;
  writeDb(db);

  res.json(updated);
});

app.patch('/api/items/:id/status', (req, res) => {
  const db = readDb();
  const item = db.items.find((i) => i.id === req.params.id);

  if (!item) {
    return res.status(404).json({ error: 'Artículo no encontrado' });
  }

  const { status, actualPrice } = req.body || {};
  if (status && VALID_ITEM_STATUSES.has(status)) {
    item.status = status;
  }
  if (actualPrice !== undefined) {
    item.actualPrice = toNonNegativeNumber(actualPrice, item.actualPrice || 0);
  }
  item.updatedAt = new Date().toISOString();

  writeDb(db);
  res.json(item);
});

app.delete('/api/items/:id', (req, res) => {
  const db = readDb();
  const beforeCount = db.items.length;
  db.items = db.items.filter((i) => i.id !== req.params.id);

  if (db.items.length === beforeCount) {
    return res.status(404).json({ error: 'Artículo no encontrado' });
  }

  writeDb(db);
  res.json({ message: 'Artículo eliminado correctamente', id: req.params.id });
});

app.put('/api/budget', (req, res) => {
  const db = readDb();
  const { budget } = req.body || {};
  const num = Number(budget);
  if (budget === undefined || !Number.isFinite(num) || num < 0) {
    return res.status(400).json({ error: 'Presupuesto inválido' });
  }
  db.budget = num;
  writeDb(db);
  res.json({ budget: db.budget });
});

app.post('/api/items/seed-templates', (req, res) => {
  const db = readDb();
  const templates = [
    { title: 'Escalera tijera de aluminio (3-4 peldaños)', room: 'General', priority: 'urgent', estimatedPrice: 38, store: 'Leroy Merlin' },
    { title: 'Pack perchas antideslizantes terciopelo (x30)', room: 'Dormitorio', priority: 'high', estimatedPrice: 20, store: 'Amazon' },
    { title: 'Escobilla y portarrollos de baño', room: 'Baño', priority: 'urgent', estimatedPrice: 15, store: 'IKEA' },
    { title: 'Fregona de microfibra y cubo con escurridor', room: 'Cocina', priority: 'urgent', estimatedPrice: 14, store: 'Mercadona' },
    { title: 'Juego de sábanas y funda nórdica de repuesto', room: 'Dormitorio', priority: 'medium', estimatedPrice: 40, store: 'Zara Home' },
    { title: 'Lámpara de pie para luz indirecta', room: 'Salón', priority: 'low', estimatedPrice: 35, store: 'IKEA' }
  ];

  let added = 0;
  templates.forEach((t) => {
    const exists = db.items.some((i) => (i.title || '').toLowerCase() === t.title.toLowerCase());
    if (!exists) {
      db.items.push({
        id: generateId('seed'),
        title: t.title,
        room: t.room,
        category: t.room,
        priority: t.priority,
        status: 'pending',
        estimatedPrice: t.estimatedPrice,
        actualPrice: 0,
        store: t.store,
        url: '',
        assignee: '',
        notes: 'Añadido desde plantilla de mudanza',
        createdAt: new Date().toISOString()
      });
      added++;
    }
  });

  writeDb(db);
  res.json({ message: `Se añadieron ${added} artículos sugeridos para mudanza`, added });
});

// ----------------------------------------------------
// REST API ROUTES: Monthly Budgets & Expenses
// ----------------------------------------------------

app.get('/api/monthly-data', (req, res) => {
  const db = readDb();
  const monthlyBudgets = db.monthlyBudgets || [];
  const monthlyExpenses = db.monthlyExpenses || [];

  const summaryByMonth = {};

  monthlyBudgets.forEach((b) => {
    const budgetVal = toNonNegativeNumber(b.budget, 0);
    summaryByMonth[b.month] = {
      month: b.month,
      name: b.name,
      budget: budgetVal,
      notes: b.notes || '',
      paidTotal: 0,
      plannedTotal: 0,
      totalForecast: 0,
      remainingBudget: budgetVal,
      balanceForecast: budgetVal,
      expenseCount: 0,
      paidCount: 0,
      plannedCount: 0,
      executionPercent: 0
    };
  });

  monthlyExpenses.forEach((exp) => {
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

    const actual = toNonNegativeNumber(exp.actualAmount, 0);
    const estimated = toNonNegativeNumber(exp.estimatedAmount, 0);

    if (exp.status === 'paid') {
      const amount = actual > 0 ? actual : estimated;
      item.paidTotal += amount;
      item.paidCount += 1;
    } else {
      item.plannedTotal += estimated;
      item.plannedCount += 1;
    }
  });

  Object.values(summaryByMonth).forEach((s) => {
    s.paidTotal = Number(s.paidTotal.toFixed(2));
    s.plannedTotal = Number(s.plannedTotal.toFixed(2));
    s.totalForecast = Number((s.paidTotal + s.plannedTotal).toFixed(2));
    s.remainingBudget = Number((s.budget - s.paidTotal).toFixed(2));
    s.balanceForecast = Number((s.budget - s.totalForecast).toFixed(2));
    s.executionPercent = s.budget > 0 ? Math.min(Math.round((s.paidTotal / s.budget) * 100), 100) : 0;
  });

  res.json({
    monthlyBudgets,
    monthlyExpenses,
    summaryByMonth
  });
});

app.post('/api/monthly-budgets', (req, res) => {
  const db = readDb();
  if (!db.monthlyBudgets) db.monthlyBudgets = [];

  const body = req.body || {};
  const month = toSafeString(body.month);
  if (!month || !/^\d{4}-\d{2}$/.test(month)) {
    return res.status(400).json({ error: 'El identificador del mes es obligatorio con formato AAAA-MM (ej: 2026-10)' });
  }

  const existingIndex = db.monthlyBudgets.findIndex((b) => b.month === month);
  const budgetRecord = {
    month,
    name: toSafeString(body.name, month) || month,
    budget: toNonNegativeNumber(body.budget, 0),
    notes: toSafeString(body.notes),
    updatedAt: new Date().toISOString()
  };

  if (existingIndex >= 0) {
    db.monthlyBudgets[existingIndex] = { ...db.monthlyBudgets[existingIndex], ...budgetRecord };
  } else {
    db.monthlyBudgets.push(budgetRecord);
    db.monthlyBudgets.sort((a, b) => a.month.localeCompare(b.month));
  }

  writeDb(db);
  res.json(budgetRecord);
});

app.delete('/api/monthly-budgets/:month', (req, res) => {
  const db = readDb();
  if (!db.monthlyBudgets) db.monthlyBudgets = [];
  if (!db.monthlyExpenses) db.monthlyExpenses = [];

  const month = req.params.month;
  db.monthlyBudgets = db.monthlyBudgets.filter((b) => b.month !== month);
  db.monthlyExpenses = db.monthlyExpenses.filter((e) => e.month !== month);
  writeDb(db);

  res.json({ message: 'Mes y sus gastos asociados eliminados correctamente', month });
});

app.post('/api/monthly-expenses', (req, res) => {
  const db = readDb();
  if (!db.monthlyExpenses) db.monthlyExpenses = [];

  const body = req.body || {};
  const title = toSafeString(body.title);
  const month = toSafeString(body.month);
  if (!title) {
    return res.status(400).json({ error: 'El concepto del gasto es obligatorio' });
  }
  if (!month) {
    return res.status(400).json({ error: 'El mes es obligatorio' });
  }

  const newExpense = {
    id: generateId('mexp'),
    month,
    title,
    category: toSafeString(body.category, 'General') || 'General',
    estimatedAmount: toNonNegativeNumber(body.estimatedAmount, 0),
    actualAmount: toNonNegativeNumber(body.actualAmount, 0),
    status: VALID_EXPENSE_STATUSES.has(body.status) ? body.status : 'planned',
    dueDate: toSafeString(body.dueDate),
    paymentMethod: toSafeString(body.paymentMethod, 'Tarjeta') || 'Tarjeta',
    notes: toSafeString(body.notes),
    createdAt: new Date().toISOString()
  };

  db.monthlyExpenses.unshift(newExpense);
  writeDb(db);

  res.status(201).json(newExpense);
});

app.put('/api/monthly-expenses/:id', (req, res) => {
  const db = readDb();
  if (!db.monthlyExpenses) db.monthlyExpenses = [];

  const index = db.monthlyExpenses.findIndex((e) => e.id === req.params.id);
  if (index === -1) {
    return res.status(404).json({ error: 'Gasto mensual no encontrado' });
  }

  const current = db.monthlyExpenses[index];
  const body = req.body || {};
  const nextTitle = body.title !== undefined ? toSafeString(body.title) : current.title;
  if (!nextTitle) {
    return res.status(400).json({ error: 'El concepto del gasto es obligatorio' });
  }

  const updated = {
    id: current.id,
    month: body.month !== undefined ? toSafeString(body.month, current.month) || current.month : current.month,
    title: nextTitle,
    category: body.category !== undefined ? toSafeString(body.category, 'General') || 'General' : current.category,
    estimatedAmount:
      body.estimatedAmount !== undefined
        ? toNonNegativeNumber(body.estimatedAmount, 0)
        : toNonNegativeNumber(current.estimatedAmount, 0),
    actualAmount:
      body.actualAmount !== undefined
        ? toNonNegativeNumber(body.actualAmount, 0)
        : toNonNegativeNumber(current.actualAmount, 0),
    status: VALID_EXPENSE_STATUSES.has(body.status) ? body.status : current.status,
    dueDate: body.dueDate !== undefined ? toSafeString(body.dueDate) : current.dueDate || '',
    paymentMethod:
      body.paymentMethod !== undefined
        ? toSafeString(body.paymentMethod, 'Tarjeta') || 'Tarjeta'
        : current.paymentMethod || 'Tarjeta',
    notes: body.notes !== undefined ? toSafeString(body.notes) : current.notes || '',
    createdAt: current.createdAt,
    updatedAt: new Date().toISOString()
  };

  db.monthlyExpenses[index] = updated;
  writeDb(db);

  res.json(updated);
});

app.patch('/api/monthly-expenses/:id/status', (req, res) => {
  const db = readDb();
  if (!db.monthlyExpenses) db.monthlyExpenses = [];

  const expense = db.monthlyExpenses.find((e) => e.id === req.params.id);
  if (!expense) {
    return res.status(404).json({ error: 'Gasto mensual no encontrado' });
  }

  const { status, actualAmount } = req.body || {};
  if (status && VALID_EXPENSE_STATUSES.has(status)) {
    expense.status = status;
  }
  if (actualAmount !== undefined) {
    expense.actualAmount = toNonNegativeNumber(actualAmount, expense.actualAmount || 0);
  }
  if (expense.status === 'paid' && (!expense.actualAmount || expense.actualAmount === 0)) {
    expense.actualAmount = toNonNegativeNumber(expense.estimatedAmount, 0);
  }
  expense.updatedAt = new Date().toISOString();

  writeDb(db);
  res.json(expense);
});

app.delete('/api/monthly-expenses/:id', (req, res) => {
  const db = readDb();
  if (!db.monthlyExpenses) db.monthlyExpenses = [];

  const beforeCount = db.monthlyExpenses.length;
  db.monthlyExpenses = db.monthlyExpenses.filter((e) => e.id !== req.params.id);

  if (db.monthlyExpenses.length === beforeCount) {
    return res.status(404).json({ error: 'Gasto mensual no encontrado' });
  }

  writeDb(db);
  res.json({ message: 'Gasto eliminado correctamente', id: req.params.id });
});

// ----------------------------------------------------
// REST API ROUTES: Fridge Comparator (FrigoCompare Pro)
// ----------------------------------------------------

app.get('/api/fridges', (req, res) => {
  const db = readDb();
  res.json({
    configured: Boolean(db.fridgeComparator && Array.isArray(db.fridgeComparator.models)),
    data: db.fridgeComparator || null
  });
});

app.put('/api/fridges', (req, res) => {
  const db = readDb();
  const { models, kwhPrice, hiddenIds } = req.body || {};

  if (!Array.isArray(models)) {
    return res.status(400).json({ error: 'El listado de modelos de frigoríficos debe ser un array válido' });
  }

  db.fridgeComparator = {
    models,
    kwhPrice: Number.isFinite(Number(kwhPrice)) && Number(kwhPrice) > 0 ? Number(kwhPrice) : 0.18,
    hiddenIds: Array.isArray(hiddenIds) ? hiddenIds : [],
    updatedAt: new Date().toISOString()
  };

  writeDb(db);
  res.json({ configured: true, data: db.fridgeComparator });
});

// ----------------------------------------------------
// REST API ROUTES: Appliance comparators (washers, dryers, dishwashers)
// ----------------------------------------------------

function validateApplianceCategory(req, res, next) {
  if (!APPLIANCE_CATEGORIES.includes(req.params.category)) {
    return res.status(404).json({
      error: `Categoría no válida. Usa una de: ${APPLIANCE_CATEGORIES.join(', ')}`
    });
  }
  next();
}

app.get('/api/appliances/:category', validateApplianceCategory, (req, res) => {
  const db = readDb();
  const data = db.appliances[req.params.category] || null;
  res.json({
    category: req.params.category,
    configured: Boolean(data && Array.isArray(data.models)),
    data
  });
});

app.put('/api/appliances/:category', validateApplianceCategory, (req, res) => {
  const db = readDb();
  const { models, kwhPrice, hiddenIds } = req.body || {};

  if (!Array.isArray(models)) {
    return res.status(400).json({ error: 'El listado de modelos debe ser un array válido' });
  }

  db.appliances[req.params.category] = {
    models,
    kwhPrice: Number.isFinite(Number(kwhPrice)) && Number(kwhPrice) > 0 ? Number(kwhPrice) : 0.18,
    hiddenIds: Array.isArray(hiddenIds) ? hiddenIds : [],
    updatedAt: new Date().toISOString()
  };

  writeDb(db);
  res.json({ category: req.params.category, configured: true, data: db.appliances[req.params.category] });
});

// Backup export and import
app.get('/api/export', (req, res) => {
  const db = readDb();
  res.setHeader('Content-Disposition', 'attachment; filename=mudanza-backup.json');
  res.setHeader('Content-Type', 'application/json');
  res.send(JSON.stringify(db, null, 2));
});

app.post('/api/import', (req, res) => {
  const { data } = req.body || {};
  if (!data || typeof data !== 'object' || Array.isArray(data) || (!Array.isArray(data.items) && !Array.isArray(data.monthlyExpenses))) {
    return res.status(400).json({ error: 'Formato de importación inválido' });
  }

  const sanitizedAppliances = {};
  if (data.appliances && typeof data.appliances === 'object' && !Array.isArray(data.appliances)) {
    for (const cat of APPLIANCE_CATEGORIES) {
      if (data.appliances[cat] && Array.isArray(data.appliances[cat].models)) {
        sanitizedAppliances[cat] = {
          models: data.appliances[cat].models,
          kwhPrice:
            Number.isFinite(Number(data.appliances[cat].kwhPrice)) && Number(data.appliances[cat].kwhPrice) > 0
              ? Number(data.appliances[cat].kwhPrice)
              : 0.18,
          hiddenIds: Array.isArray(data.appliances[cat].hiddenIds) ? data.appliances[cat].hiddenIds : []
        };
      }
    }
  }

  const sanitized = {
    budget: toNonNegativeNumber(data.budget, 0),
    items: Array.isArray(data.items) ? data.items : [],
    monthlyBudgets: Array.isArray(data.monthlyBudgets) ? data.monthlyBudgets : [],
    monthlyExpenses: Array.isArray(data.monthlyExpenses) ? data.monthlyExpenses : [],
    fridgeComparator:
      data.fridgeComparator && Array.isArray(data.fridgeComparator.models)
        ? {
            models: data.fridgeComparator.models,
            kwhPrice:
              Number.isFinite(Number(data.fridgeComparator.kwhPrice)) && Number(data.fridgeComparator.kwhPrice) > 0
                ? Number(data.fridgeComparator.kwhPrice)
                : 0.18,
            hiddenIds: Array.isArray(data.fridgeComparator.hiddenIds) ? data.fridgeComparator.hiddenIds : []
          }
        : null,
    appliances: sanitizedAppliances
  };

  writeDb(sanitized);
  res.json({ message: 'Datos importados correctamente' });
});

// Serve frontend in production if built
const frontendDist = path.join(__dirname, 'frontend', 'dist');
if (fs.existsSync(frontendDist)) {
  app.use(express.static(frontendDist));
  app.use((req, res, next) => {
    if (req.method === 'GET' && !req.path.startsWith('/api')) {
      return res.sendFile(path.join(frontendDist, 'index.html'));
    }
    next();
  });
}

app.listen(PORT, HOST, () => {
  const displayHost = HOST === '127.0.0.1' ? 'localhost' : HOST;
  console.log(`🚀 Servidor de MudanzaFlow corriendo en http://${displayHost}:${PORT}`);
  console.log(`📡 Endpoints disponibles en http://${displayHost}:${PORT}/api/items`);
  console.log(`📅 Presupuesto mensual en http://${displayHost}:${PORT}/api/monthly-data`);
  console.log(`📊 Estadísticas en http://${displayHost}:${PORT}/api/stats`);
});
