// Configuración y catálogo de arranque de los comparadores de electrodomésticos
// (Lavadoras, Secadoras y Lavavajillas) integrados en MudanzaFlow.
//
// Cada categoría es una "config" declarativa que consume el componente genérico
// ApplianceComparatorView: métricas comparables, grupos de texto con glosario,
// puntuación de calidad, catálogo inicial, etc.
//
// IMPORTANTE: las especificaciones del catálogo inicial son orientativas (referencias
// de gama muy conocidas) y los precios se dejan vacíos a propósito. Contrasta siempre
// con la ficha oficial del fabricante/tienda y rellena los precios reales desde la app.

const enc = (s) => encodeURIComponent(s);

function storeLinks(name) {
  return [
    { store: 'PcComponentes', price: null, url: `https://www.pccomponentes.com/buscar/?query=${enc(name)}` },
    { store: 'MediaMarkt', price: null, url: `https://www.mediamarkt.es/es/search.html?query=${enc(name)}` },
    { store: 'El Corte Inglés', price: null, url: `https://www.elcorteingles.es/search/?s=${enc(name)}` },
    { store: 'Carrefour', price: null, url: `https://www.carrefour.es/?q=${enc(name)}` },
    { store: 'Electroprecio', price: null, url: `https://www.electroprecio.com/catalogsearch/result/?q=${enc(name)}` }
  ];
}

function model(id, base) {
  return {
    price: null,
    ...base,
    id,
    url: `https://www.pccomponentes.com/buscar/?query=${enc(base.name)}`,
    otherStores: storeLinks(base.name)
  };
}

const DATA_NOTE =
  'Catálogo de partida con datos orientativos y sin precios: contrasta las especificaciones con la ficha oficial y añade los precios reales con el lápiz de cada modelo.';

// ---------------------------------------------------------------------------
// LAVADORAS
// ---------------------------------------------------------------------------
const WASHERS = {
  id: 'washers',
  brandPrefix: 'LavaCompare',
  title: 'Lavadoras',
  singular: 'lavadora',
  addLabel: 'Añadir lavadora',
  addModalTitle: 'Añadir Nueva Lavadora',
  subtitle: 'Comparador técnico de lavadoras: capacidad, ruido, consumo de energía y agua',
  dataNote: DATA_NOTE,
  mudanzaRoom: 'Baño',
  itemLabel: 'Lavadora',
  itemMatch: /lavadora/i,
  defaultKwh: 0.18,
  usageNote: '220 ciclos/año',
  energyClasses: ['A', 'B', 'C', 'D', 'E', 'F', 'G'],
  defaultClassIndex: 1,
  defaultDims: { height: 85, width: 60, depth: 56 },
  annualEnergy: (m) => (Number(m.consumption) / 100) * 220,
  metrics: [
    { key: 'capacity', label: 'Capacidad de carga', unit: 'kg', better: 'max', kpi: { type: 'capacity', title: 'Mayor Capacidad' }, sortLabel: 'Mayor capacidad (kg)', form: { min: 4, max: 14, step: 0.5, placeholder: '9' } },
    { key: 'spin', label: 'Centrifugado', unit: 'rpm', better: 'max', sortLabel: 'Mayor centrifugado (rpm)', form: { min: 600, max: 2000, step: 100, placeholder: '1400' } },
    { key: 'noise', label: 'Ruido (centrifugado)', unit: 'dB', better: 'min', kpi: { type: 'noise', title: 'Más Silencioso' }, sortLabel: 'Más silenciosa (dB)', form: { min: 40, max: 90, step: 1, placeholder: '74' } },
    { key: 'consumption', label: 'Consumo', unit: 'kWh/100 ciclos', better: 'min', kpi: { type: 'consumption', title: 'Menor Consumo' }, sortLabel: 'Menor consumo energético', form: { min: 20, max: 150, step: 1, placeholder: '49' } },
    { key: 'water', label: 'Agua por ciclo', unit: 'L', better: 'min', sortLabel: 'Menos agua (L/ciclo)', form: { min: 20, max: 120, step: 1, placeholder: '45' } }
  ],
  scoring: {
    classMax: 25,
    tierMax: 20,
    metrics: [
      { key: 'capacity', lo: 6, hi: 10, max: 20 },
      { key: 'noise', lo: 80, hi: 68, max: 15 },
      { key: 'consumption', lo: 80, hi: 45, max: 10 },
      { key: 'water', lo: 70, hi: 40, max: 10 }
    ]
  },
  textGroups: [
    {
      key: 'tech',
      label: 'Motor y Tecnología',
      modalTitle: 'Motor y Tecnología de Lavado',
      placeholder: 'Motor Direct Drive Inverter, AI DD...',
      defaultText: 'Motor estándar',
      tiers: [
        { score: 3, any: ['autodose', 'i-dos', 'ai dd', 'ai direct', 'ecobubble'] },
        { score: 2, any: ['direct drive', 'inverter', 'ecosilence', 'turbowash'] }
      ],
      glossary: [
        { keys: ['ai dd', 'ai direct'], title: 'AI Direct Drive (LG)', level: 'Tecnología Top · Lavado inteligente', desc: 'Motor de accionamiento directo con inteligencia artificial: detecta el tipo de tejido y el peso de la colada y ajusta los movimientos del tambor y el tiempo de lavado para cuidar la ropa y ahorrar energía.' },
        { keys: ['direct drive'], title: 'Motor Direct Drive (accionamiento directo)', level: 'Silencio y durabilidad', desc: 'El motor se acopla directamente al tambor, sin correa. Reduce ruido y vibraciones, tiene menos piezas de desgaste y suele llevar garantía ampliada del motor.' },
        { keys: ['ecosilence'], title: 'EcoSilence Drive (Bosch / Siemens)', level: 'Silencio y durabilidad', desc: 'Motor sin escobillas (brushless) de alta eficiencia. Funciona con muy poco ruido, ahorra energía y no sufre el desgaste de las escobillas de carbón.' },
        { keys: ['inverter'], title: 'Motor Inverter', level: 'Eficiencia y bajo ruido', desc: 'Ajusta la velocidad del motor según la carga. Menos ruido, menos consumo y menos desgaste que un motor convencional con escobillas.' },
        { keys: ['autodose', 'i-dos'], title: 'Dosificación automática (i-DOS / AutoDose)', level: 'Ahorro de detergente', desc: 'La lavadora calcula y dosifica sola el detergente y el suavizante según la carga y la suciedad, evitando excesos y manteniendo la ropa más limpia.' },
        { keys: ['ecobubble'], title: 'EcoBubble (Samsung)', level: 'Lavado en frío eficaz', desc: 'Genera burbujas de aire con detergente antes de que el agua llegue al tambor para que el detergente penetre mejor en el tejido, incluso a baja temperatura.' },
        { keys: ['turbowash'], title: 'TurboWash (LG)', level: 'Lavado rápido', desc: 'Combina chorros de agua desde varios ángulos con el sistema inverter para lavar una carga completa en unos 39 minutos con buen rendimiento.' }
      ]
    },
    {
      key: 'programs',
      label: 'Programas y Cuidado',
      modalTitle: 'Programas Especiales y Cuidado de la Ropa',
      placeholder: 'Vapor, Antialérgico, Rápido 15 min...',
      defaultText: 'Programas estándar',
      tiers: [
        { score: 3, any: ['vapor', 'steam', 'antialérgico', 'antialergico', 'allergy'] },
        { score: 2, any: ['rápido', 'rapido', 'rapid', 'mix', 'eco 40-60', 'antimanchas', 'camisas'] }
      ],
      glossary: [
        { keys: ['vapor', 'steam'], title: 'Programas con Vapor', level: 'Higiene y antiarrugas', desc: 'Inyectan vapor para eliminar bacterias y alérgenos, refrescar prendas y reducir las arrugas, usando menos agua que un lavado convencional.' },
        { keys: ['antialérgico', 'antialergico', 'allergy'], title: 'Programa Antialérgico', level: 'Higiene profunda', desc: 'Lavado a alta temperatura con aclarados extra para eliminar ácaros, polen y restos de alérgenos. Certificado por organismos como Allergy UK en algunos modelos.' },
        { keys: ['rápido', 'rapido', 'rapid'], title: 'Programa Rápido (14–30 min)', level: 'Comodidad', desc: 'Ciclo corto para pequeñas cargas poco sucias o ropa que necesitas con urgencia. Ahorra tiempo, pero lava con menos intensidad que un ciclo normal.' },
        { keys: ['mix'], title: 'Programa Mix', level: 'Versatilidad', desc: 'Permite lavar tejidos distintos (algodón y sintéticos) en la misma carga con una temperatura y un movimiento de compromiso.' },
        { keys: ['eco 40-60'], title: 'Programa Eco 40-60', level: 'Programa de referencia de la etiqueta', desc: 'Es el programa con el que se mide el consumo de la etiqueta energética. Es el más eficiente, aunque también el más largo.' },
        { keys: ['antimanchas'], title: 'Programa Antimanchas', level: 'Limpieza intensiva', desc: 'Añade fases de remojo y mayor tiempo de lavado para tratar manchas difíciles como grasa, vino o hierba.' },
        { keys: ['camisas'], title: 'Programa Camisas', level: 'Cuidado de prendas', desc: 'Ciclo suave con centrifugado reducido para evitar arrugas en camisas y prendas delicadas.' }
      ]
    },
    {
      key: 'extras',
      label: 'Extras Destacados',
      modalTitle: 'Extras y Equipamiento',
      placeholder: 'Wi-Fi, AquaStop, Display táctil...',
      defaultText: '-',
      tiers: [
        { score: 3, any: ['wi-fi', 'wifi', 'thinq', 'smartthings', 'home connect'] },
        { score: 2, any: ['display', 'pantalla', 'aquastop', 'autodiagn', 'smart diagnosis', 'añadir prenda', 'add item'] }
      ],
      glossary: [
        { keys: ['wi-fi', 'wifi', 'thinq', 'smartthings', 'home connect'], title: 'Conectividad Wi-Fi (ThinQ / SmartThings / Home Connect)', level: 'Control remoto', desc: 'Permite iniciar, pausar y programar ciclos desde el móvil, recibir avisos de fin de lavado y ejecutar diagnósticos de mantenimiento.' },
        { keys: ['aquastop'], title: 'AquaStop', level: 'Seguridad', desc: 'Sistema antifugas que corta el suministro de agua si detecta una fuga en la manguera o en la propia máquina.' },
        { keys: ['display', 'pantalla'], title: 'Display digital', level: 'Control directo', desc: 'Muestra el tiempo restante, la temperatura y las opciones seleccionadas, y permite ajustar el ciclo con precisión.' },
        { keys: ['autodiagn', 'smart diagnosis'], title: 'Autodiagnóstico', level: 'Mantenimiento', desc: 'Detecta fallos de funcionamiento y los comunica por códigos o por la app para agilizar la reparación.' },
        { keys: ['añadir prenda', 'add item'], title: 'Añadir prenda durante el ciclo', level: 'Comodidad', desc: 'Una puerta o compuerta adicional permite añadir una prenda olvidada una vez iniciado el lavado.' }
      ]
    }
  ],
  specsNote: (m) =>
    `Clase ${m.energyClass} · ${m.capacity} kg · ${m.spin} rpm · ${m.noise} dB · ${m.consumption} kWh/100 ciclos · ${m.water} L/ciclo · ${m.height}×${m.width}×${m.depth} cm`,
  models: [
    model(1, { name: 'LG F4WV709S1E', brand: 'LG', energyClass: 'A', height: 85, width: 60, depth: 56.5, capacity: 9, spin: 1400, noise: 74, consumption: 49, water: 45, color: 'Blanco', tech: 'Motor Direct Drive Inverter (AI DD), TurboWash 360°', programs: 'Vapor (Steam), Antialérgico, Rápido 14 min, Mix', extras: 'Wi-Fi ThinQ, Autodiagnóstico, Display digital' }),
    model(2, { name: 'Bosch WGG244A0ES Serie 6', brand: 'Bosch', energyClass: 'A', height: 84.8, width: 59.8, depth: 59, capacity: 9, spin: 1400, noise: 72, consumption: 49, water: 48, color: 'Blanco', tech: 'Motor EcoSilence Drive', programs: 'Rápido 15 min, Mix, Antimanchas, Camisas', extras: 'Display digital, AquaStop' }),
    model(3, { name: 'Siemens WG44G2F0ES iQ500', brand: 'Siemens', energyClass: 'A', height: 84.8, width: 59.8, depth: 59, capacity: 9, spin: 1400, noise: 71, consumption: 50, water: 47, color: 'Blanco', tech: 'Motor EcoSilence Drive (iQdrive)', programs: 'Antimanchas, Rápido 15 min, Mix, Camisas', extras: 'Display digital, AquaStop' }),
    model(4, { name: 'Samsung WW90T534DAW/S3', brand: 'Samsung', energyClass: 'B', height: 85, width: 60, depth: 55, capacity: 9, spin: 1400, noise: 74, consumption: 56, water: 52, color: 'Blanco', tech: 'Motor Digital Inverter, EcoBubble', programs: 'Rápido 15 min, Antialérgico, Mix', extras: 'Display digital, Autodiagnóstico' }),
    model(5, { name: 'Whirlpool FFB 9469 BV SP', brand: 'Whirlpool', energyClass: 'B', height: 85, width: 59.5, depth: 60, capacity: 9, spin: 1400, noise: 76, consumption: 56, water: 52, color: 'Blanco', tech: 'Motor Inverter, tecnología FreshCare+', programs: 'Rápido 15 min, Mix, Eco 40-60', extras: 'Display digital' }),
    model(6, { name: 'Bosch WAN28295ES Serie 4', brand: 'Bosch', energyClass: 'B', height: 84.8, width: 59.8, depth: 55, capacity: 8, spin: 1400, noise: 74, consumption: 58, water: 48, color: 'Blanco', tech: 'Motor EcoSilence Drive', programs: 'Rápido 15 min, Mix, Camisas', extras: 'Display digital, AquaStop' }),
    model(7, { name: 'Hisense WFQA9014EVJM', brand: 'Hisense', energyClass: 'B', height: 85, width: 59.5, depth: 58.5, capacity: 9, spin: 1400, noise: 76, consumption: 57, water: 50, color: 'Blanco', tech: 'Motor Inverter', programs: 'Vapor (Steam), Rápido 15 min, Mix', extras: 'Display digital, AquaStop' })
  ]
};

// ---------------------------------------------------------------------------
// SECADORAS
// ---------------------------------------------------------------------------
const DRYERS = {
  id: 'dryers',
  brandPrefix: 'SecaCompare',
  title: 'Secadoras',
  singular: 'secadora',
  addLabel: 'Añadir secadora',
  addModalTitle: 'Añadir Nueva Secadora',
  subtitle: 'Comparador técnico de secadoras: bomba de calor, capacidad, ruido y consumo anual',
  dataNote: DATA_NOTE,
  mudanzaRoom: 'Baño',
  itemLabel: 'Secadora',
  itemMatch: /secadora/i,
  defaultKwh: 0.18,
  usageNote: 'Consumo anual de la etiqueta (160 ciclos)',
  energyClasses: ['A+++', 'A++', 'A+', 'A', 'B', 'C', 'D', 'E'],
  defaultClassIndex: 1,
  defaultDims: { height: 85, width: 60, depth: 62 },
  annualEnergy: (m) => Number(m.consumption),
  metrics: [
    { key: 'capacity', label: 'Capacidad de carga', unit: 'kg', better: 'max', kpi: { type: 'capacity', title: 'Mayor Capacidad' }, sortLabel: 'Mayor capacidad (kg)', form: { min: 4, max: 14, step: 0.5, placeholder: '9' } },
    { key: 'noise', label: 'Nivel de ruido', unit: 'dB', better: 'min', kpi: { type: 'noise', title: 'Más Silenciosa' }, sortLabel: 'Más silenciosa (dB)', form: { min: 50, max: 80, step: 1, placeholder: '65' } },
    { key: 'consumption', label: 'Consumo anual', unit: 'kWh/año', better: 'min', kpi: { type: 'consumption', title: 'Menor Consumo' }, sortLabel: 'Menor consumo anual (kWh)', form: { min: 80, max: 900, step: 1, placeholder: '240' } }
  ],
  scoring: {
    classMax: 25,
    tierMax: 20,
    metrics: [
      { key: 'capacity', lo: 7, hi: 10, max: 20 },
      { key: 'noise', lo: 70, hi: 60, max: 10 },
      { key: 'consumption', lo: 600, hi: 180, max: 25 }
    ]
  },
  textGroups: [
    {
      key: 'tech',
      label: 'Sistema de Secado',
      modalTitle: 'Sistema de Secado y Eficiencia',
      placeholder: 'Bomba de calor con compresor inverter...',
      defaultText: 'Condensación',
      tiers: [
        { score: 3, any: ['bomba de calor', 'heat pump'] },
        { score: 2, any: ['condensaci', 'inverter', 'autoclean'] }
      ],
      glossary: [
        { keys: ['bomba de calor', 'heat pump'], title: 'Bomba de calor', level: 'Tecnología Top · Máximo ahorro', desc: 'Recicla el calor del aire en un circuito cerrado, sin resistencia eléctrica directa. Consume hasta un 50-60 % menos que una secadora de condensación convencional y seca a menor temperatura, cuidando más los tejidos.' },
        { keys: ['condensaci'], title: 'Condensación', level: 'Estándar básico', desc: 'Calienta el aire con una resistencia y condensa la humedad en un depósito. Es más económica de compra pero consume bastante más electricidad.' },
        { keys: ['inverter'], title: 'Compresor Inverter', level: 'Eficiencia y bajo ruido', desc: 'El compresor modula su velocidad según la demanda, reduciendo el ruido, el desgaste y el consumo.' },
        { keys: ['autoclean', 'autolimpieza'], title: 'AutoClean / Autolimpieza del condensador', level: 'Mantenimiento mínimo', desc: 'Limpia automáticamente el condensador durante el secado, evitando que se obstruya con pelusa y manteniendo el rendimiento en el tiempo.' }
      ]
    },
    {
      key: 'care',
      label: 'Sensores y Cuidado',
      modalTitle: 'Sensores y Cuidado de los Tejidos',
      placeholder: 'Sensor de humedad, Antiarrugas, Vapor...',
      defaultText: 'Programas estándar',
      tiers: [
        { score: 3, any: ['vapor', 'steam'] },
        { score: 2, any: ['sensor', 'autodry', 'sensing', 'antiarrugas', 'anti-arrugas', 'lana'] }
      ],
      glossary: [
        { keys: ['sensor', 'autodry', 'sensing'], title: 'Sensor de humedad (AutoDry / Sensing)', level: 'Secado a medida', desc: 'Mide la humedad de la colada y detiene el ciclo en el punto exacto, evitando prendas encogidas, sobresecadas o consumos innecesarios.' },
        { keys: ['antiarrugas', 'anti-arrugas'], title: 'Programa Antiarrugas', level: 'Comodidad', desc: 'Mantiene el tambor girando de forma intermitente tras el secado para evitar arrugas si no puedes sacar la ropa de inmediato.' },
        { keys: ['vapor', 'steam'], title: 'Refresco con Vapor', level: 'Higiene y antiarrugas', desc: 'Inyecta vapor para refrescar prendas ya usadas, eliminar olores y reducir arrugas sin necesidad de un lavado completo.' },
        { keys: ['lana'], title: 'Programa Lana', level: 'Cuidado de prendas delicadas', desc: 'Secado suave a baja temperatura para prendas de lana certificadas, evitando que se encojan o apelmacen.' }
      ]
    },
    {
      key: 'extras',
      label: 'Extras Destacados',
      modalTitle: 'Extras y Equipamiento',
      placeholder: 'Wi-Fi, Display, Puerta reversible...',
      defaultText: '-',
      tiers: [
        { score: 3, any: ['wi-fi', 'wifi', 'thinq', 'smartthings', 'home connect'] },
        { score: 2, any: ['display', 'pantalla', 'reversible', 'iluminación', 'iluminacion'] }
      ],
      glossary: [
        { keys: ['wi-fi', 'wifi', 'thinq', 'smartthings', 'home connect'], title: 'Conectividad Wi-Fi', level: 'Control remoto', desc: 'Permite controlar y programar la secadora desde el móvil, recibir avisos de fin de ciclo y descargar programas adicionales.' },
        { keys: ['display', 'pantalla'], title: 'Display digital', level: 'Control directo', desc: 'Muestra el tiempo restante, el nivel de secado y los avisos de depósito lleno o filtro sucio.' },
        { keys: ['reversible'], title: 'Puerta reversible', level: 'Instalación flexible', desc: 'Permite cambiar el sentido de apertura de la puerta para adaptarla al espacio disponible de tu lavadero.' },
        { keys: ['iluminación', 'iluminacion'], title: 'Iluminación interior LED', level: 'Comodidad', desc: 'Ilumina el tambor para ver la colada y evitar dejar prendas olvidadas.' }
      ]
    }
  ],
  specsNote: (m) =>
    `Clase ${m.energyClass} · ${m.capacity} kg · ${m.noise} dB · ${m.consumption} kWh/año · ${m.height}×${m.width}×${m.depth} cm`,
  models: [
    model(1, { name: 'Bosch WQG24509ES Serie 6', brand: 'Bosch', energyClass: 'A++', height: 84.2, width: 59.8, depth: 61.3, capacity: 9, noise: 65, consumption: 252, color: 'Blanco', tech: 'Bomba de calor, AutoClean', care: 'Sensor de humedad, Antiarrugas, Lana', extras: 'Display digital, Puerta reversible' }),
    model(2, { name: 'Bosch WQG233D0ES Serie 6', brand: 'Bosch', energyClass: 'A++', height: 84.2, width: 59.8, depth: 61.3, capacity: 8, noise: 65, consumption: 232, color: 'Blanco', tech: 'Bomba de calor, AutoClean', care: 'Sensor de humedad, Antiarrugas', extras: 'Display digital, Puerta reversible' }),
    model(3, { name: 'Samsung DV90BB5245AW/S3', brand: 'Samsung', energyClass: 'A+++', height: 85, width: 60, depth: 60, capacity: 9, noise: 65, consumption: 193, color: 'Blanco', tech: 'Bomba de calor, compresor Inverter', care: 'Sensor de humedad (Sensing), Antiarrugas', extras: 'Wi-Fi SmartThings, Display digital' }),
    model(4, { name: 'LG RH90V9AV6N', brand: 'LG', energyClass: 'A+++', height: 85, width: 60, depth: 69, capacity: 9, noise: 64, consumption: 196, color: 'Blanco', tech: 'Bomba de calor, compresor Dual Inverter', care: 'Sensor de humedad, Vapor, Antiarrugas', extras: 'Wi-Fi ThinQ, Display digital' }),
    model(5, { name: 'Siemens WQ45G2F0ES iQ500', brand: 'Siemens', energyClass: 'A++', height: 84.2, width: 59.8, depth: 61.3, capacity: 9, noise: 65, consumption: 242, color: 'Blanco', tech: 'Bomba de calor, AutoClean', care: 'Sensor de humedad, Antiarrugas, Lana', extras: 'Display digital, Puerta reversible' }),
    model(6, { name: 'Whirlpool FFT M22 9X2 SPT', brand: 'Whirlpool', energyClass: 'A++', height: 85, width: 59.5, depth: 63, capacity: 9, noise: 65, consumption: 230, color: 'Blanco', tech: 'Bomba de calor', care: 'Sensor de humedad, Antiarrugas', extras: 'Display digital' })
  ]
};

// ---------------------------------------------------------------------------
// LAVAVAJILLAS
// ---------------------------------------------------------------------------
const DISHWASHERS = {
  id: 'dishwashers',
  brandPrefix: 'LavaVajillas',
  title: 'Lavavajillas',
  singular: 'lavavajillas',
  addLabel: 'Añadir lavavajillas',
  addModalTitle: 'Añadir Nuevo Lavavajillas',
  subtitle: 'Comparador técnico de lavavajillas: cubiertos, ruido, consumo de energía y agua',
  dataNote: DATA_NOTE,
  mudanzaRoom: 'Cocina',
  itemLabel: 'Lavavajillas',
  itemMatch: /lavavajillas/i,
  defaultKwh: 0.18,
  usageNote: '280 ciclos/año',
  energyClasses: ['A', 'B', 'C', 'D', 'E', 'F', 'G'],
  defaultClassIndex: 3,
  defaultDims: { height: 84.5, width: 60, depth: 60 },
  annualEnergy: (m) => (Number(m.consumption) / 100) * 280,
  metrics: [
    { key: 'capacity', label: 'Capacidad', unit: 'cubiertos', better: 'max', kpi: { type: 'capacity', title: 'Mayor Capacidad' }, sortLabel: 'Mayor capacidad (cubiertos)', form: { min: 6, max: 16, step: 1, placeholder: '13' } },
    { key: 'noise', label: 'Nivel de ruido', unit: 'dB', better: 'min', kpi: { type: 'noise', title: 'Más Silencioso' }, sortLabel: 'Más silencioso (dB)', form: { min: 35, max: 60, step: 1, placeholder: '46' } },
    { key: 'consumption', label: 'Consumo', unit: 'kWh/100 ciclos', better: 'min', kpi: { type: 'consumption', title: 'Menor Consumo' }, sortLabel: 'Menor consumo energético', form: { min: 30, max: 150, step: 1, placeholder: '83' } },
    { key: 'water', label: 'Agua por ciclo', unit: 'L', better: 'min', sortLabel: 'Menos agua (L/ciclo)', form: { min: 6, max: 20, step: 0.1, placeholder: '9.5' } }
  ],
  scoring: {
    classMax: 25,
    tierMax: 20,
    metrics: [
      { key: 'capacity', lo: 9, hi: 15, max: 15 },
      { key: 'noise', lo: 52, hi: 40, max: 15 },
      { key: 'consumption', lo: 100, hi: 50, max: 15 },
      { key: 'water', lo: 14, hi: 8, max: 10 }
    ]
  },
  textGroups: [
    {
      key: 'tech',
      label: 'Secado y Tecnología',
      modalTitle: 'Secado, Motor y Tecnología',
      placeholder: 'Secado Zeolita, motor EcoSilence...',
      defaultText: 'Secado por condensación',
      tiers: [
        { score: 3, any: ['zeolit', 'openassist', 'autoopen', 'auto open'] },
        { score: 2, any: ['extra secado', 'extradry', 'extra dry', 'inverter', 'ecosilence', 'brushless', 'sensor'] }
      ],
      glossary: [
        { keys: ['zeolit'], title: 'Secado con Zeolita', level: 'Tecnología Top · Mejor secado', desc: 'La zeolita es un mineral que absorbe la humedad y libera calor al hacerlo, secando la vajilla (incluido el plástico) con menos energía y sin dejar gotas.' },
        { keys: ['openassist', 'autoopen', 'auto open'], title: 'Apertura automática de puerta (OpenAssist / AutoOpen)', level: 'Secado mejorado', desc: 'Al terminar el ciclo la puerta se entreabre sola para dejar salir el vapor y mejorar el secado, sin tiradores ni necesidad de abrir a mano.' },
        { keys: ['extra secado', 'extradry', 'extra dry'], title: 'Extra Secado', level: 'Mejor secado', desc: 'Eleva la temperatura del aclarado final y prolonga la fase de secado para que la vajilla salga más seca, a costa de algo más de consumo.' },
        { keys: ['ecosilence', 'brushless', 'inverter'], title: 'Motor sin escobillas (EcoSilence / Inverter)', level: 'Silencio y durabilidad', desc: 'Motor de alta eficiencia con muy poco ruido y desgaste. Es una de las claves para tener un lavavajillas silencioso.' },
        { keys: ['sensor'], title: 'Sensores de carga y suciedad', level: 'Ahorro automático', desc: 'Miden la suciedad y la cantidad de carga para ajustar el consumo de agua, la temperatura y la duración del ciclo.' }
      ]
    },
    {
      key: 'programs',
      label: 'Cestos y Programas',
      modalTitle: 'Cestos, Bandejas y Programas',
      placeholder: '3ª bandeja, VarioFlex, Eco 50°...',
      defaultText: 'Programas estándar',
      tiers: [
        { score: 3, any: ['3ª bandeja', 'tercera bandeja', 'third rack', 'variodrawer', 'varioflex pro'] },
        { score: 2, any: ['varioflex', 'flex', 'rápido', 'rapido', 'intensivo', 'media carga', 'half load', 'eco 50'] }
      ],
      glossary: [
        { keys: ['3ª bandeja', 'tercera bandeja', 'third rack', 'variodrawer'], title: 'Tercera bandeja para cubiertos', level: 'Tecnología Top · Más espacio', desc: 'Una bandeja superior para cubiertos y utensilios que libera sitio en el cesto inferior para ollas y platos grandes.' },
        { keys: ['varioflex', 'flex'], title: 'Cestos flexibles (VarioFlex)', level: 'Versatilidad', desc: 'Cestos con baldas abatibles y alturas regulables para adaptar el interior a copas, ollas y bandejas de distinto tamaño.' },
        { keys: ['eco 50'], title: 'Programa Eco 50°', level: 'Programa de referencia de la etiqueta', desc: 'Es el programa con el que se mide la etiqueta energética. Es el más eficiente en energía y agua, aunque su duración es larga.' },
        { keys: ['rápido', 'rapido'], title: 'Programa Rápido (30–60 min)', level: 'Comodidad', desc: 'Ciclo corto para vajilla poco sucia, con mayor temperatura para compensar el menor tiempo.' },
        { keys: ['intensivo'], title: 'Programa Intensivo 70°', level: 'Limpieza profunda', desc: 'Alta temperatura y más tiempo de lavado para ollas, sartenes y vajilla muy sucia.' },
        { keys: ['media carga', 'half load'], title: 'Media carga', level: 'Ahorro', desc: 'Permite lavar con solo uno de los cestos o con poca vajilla, reduciendo el consumo de agua y energía.' }
      ]
    },
    {
      key: 'extras',
      label: 'Extras Destacados',
      modalTitle: 'Extras y Equipamiento',
      placeholder: 'Wi-Fi, AquaStop, InfoLight...',
      defaultText: '-',
      tiers: [
        { score: 3, any: ['wi-fi', 'wifi', 'home connect', 'smartthings'] },
        { score: 2, any: ['aquastop', 'infolight', 'timelight', 'beam', 'display'] }
      ],
      glossary: [
        { keys: ['wi-fi', 'wifi', 'home connect', 'smartthings'], title: 'Conectividad Wi-Fi (Home Connect / SmartThings)', level: 'Control remoto', desc: 'Inicia, programa y supervisa el lavado desde el móvil y avisa del fin del ciclo o de la falta de sal o abrillantador.' },
        { keys: ['aquastop'], title: 'AquaStop', level: 'Seguridad', desc: 'Protección antifugas con válvula de corte automático que evita inundaciones.' },
        { keys: ['infolight', 'timelight', 'beam'], title: 'InfoLight / TimeLight (luz en el suelo)', level: 'Información sin ruido', desc: 'Proyecta un punto o el tiempo restante sobre el suelo de la cocina, útil en modelos completamente silenciosos o integrados.' },
        { keys: ['display'], title: 'Display digital', level: 'Control directo', desc: 'Muestra el tiempo restante, el programa activo y los avisos de sal o abrillantador.' }
      ]
    }
  ],
  specsNote: (m) =>
    `Clase ${m.energyClass} · ${m.capacity} cubiertos · ${m.noise} dB · ${m.consumption} kWh/100 ciclos · ${m.water} L/ciclo · ${m.height}×${m.width}×${m.depth} cm`,
  models: [
    model(1, { name: 'Bosch SMS4HVW33E Serie 4', brand: 'Bosch', energyClass: 'E', height: 84.5, width: 60, depth: 60, capacity: 13, noise: 48, consumption: 92, water: 11.7, color: 'Blanco', tech: 'Motor EcoSilence Drive, secado por condensación', programs: 'VarioFlex, Eco 50°, Rápido, Intensivo', extras: 'AquaStop, InfoLight, Home Connect' }),
    model(2, { name: 'Bosch SMS6ZCI49E Serie 6', brand: 'Bosch', energyClass: 'C', height: 84.5, width: 60, depth: 60, capacity: 14, noise: 42, consumption: 73, water: 9.5, color: 'Inox', tech: 'Motor EcoSilence Drive, Extra Secado', programs: 'VarioDrawer (3ª bandeja), VarioFlex, Eco 50°, Rápido', extras: 'Home Connect, InfoLight, AquaStop' }),
    model(3, { name: 'Siemens SN23HI60CE iQ300', brand: 'Siemens', energyClass: 'D', height: 84.5, width: 60, depth: 60, capacity: 13, noise: 46, consumption: 83, water: 11.7, color: 'Inox', tech: 'Motor EcoSilence Drive, sensores de carga', programs: 'VarioFlex, Eco 50°, Rápido, Media carga', extras: 'AquaStop, InfoLight, Home Connect' }),
    model(4, { name: 'Balay 3VS5330BA', brand: 'Balay', energyClass: 'E', height: 84.5, width: 60, depth: 60, capacity: 12, noise: 49, consumption: 92, water: 11.7, color: 'Blanco', tech: 'Secado por condensación, sensores de carga', programs: 'Eco 50°, Rápido, Intensivo', extras: 'AquaStop, Display digital' }),
    model(5, { name: 'Samsung DW60M6050FS', brand: 'Samsung', energyClass: 'E', height: 85, width: 60, depth: 60, capacity: 14, noise: 44, consumption: 91, water: 9.5, color: 'Inox', tech: 'Motor Digital Inverter, sensores de carga', programs: 'Cesto flexible, Eco 50°, Rápido, Intensivo', extras: 'Display digital, AquaStop' }),
    model(6, { name: 'Whirlpool WFC 3C26 P X', brand: 'Whirlpool', energyClass: 'E', height: 85, width: 60, depth: 60, capacity: 14, noise: 46, consumption: 91, water: 9.5, color: 'Inox', tech: 'Motor Inverter, secado por condensación', programs: 'Cestos flexibles, Eco 50°, Rápido, Intensivo, Media carga', extras: 'Display digital, AquaStop' })
  ]
};

export const APPLIANCE_CATEGORIES = {
  washers: WASHERS,
  dryers: DRYERS,
  dishwashers: DISHWASHERS
};
