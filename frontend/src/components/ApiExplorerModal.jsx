import React, { useState } from 'react';
import { X, Terminal, Copy, Check, Play } from 'lucide-react';

const ENDPOINTS = [
  {
    method: 'GET',
    path: '/api/items',
    description: 'Obtiene todos los artículos con soporte de filtros (?room=Salón&priority=urgent&status=pending&search=)',
    sampleCurl: 'curl http://localhost:3001/api/items'
  },
  {
    method: 'GET',
    path: '/api/stats',
    description: 'Calcula métricas financieras, presupuesto, total gastado, estimado pendiente y progreso',
    sampleCurl: 'curl http://localhost:3001/api/stats'
  },
  {
    method: 'POST',
    path: '/api/items',
    description: 'Crea un nuevo artículo para la mudanza',
    sampleCurl: `curl -X POST http://localhost:3001/api/items \\
  -H "Content-Type: application/json" \\
  -d '{"title":"Lámpara mesa","room":"Salón","priority":"high","estimatedPrice":35,"store":"IKEA"}'`
  },
  {
    method: 'PATCH',
    path: '/api/items/:id/status',
    description: 'Actualización rápida de estado (pending, cart, purchased, shipped, received)',
    sampleCurl: `curl -X PATCH http://localhost:3001/api/items/item-1/status \\
  -H "Content-Type: application/json" \\
  -d '{"status":"purchased","actualPrice":22.50}'`
  },
  {
    method: 'PUT',
    path: '/api/budget',
    description: 'Actualiza el límite de presupuesto total asignado',
    sampleCurl: `curl -X PUT http://localhost:3001/api/budget \\
  -H "Content-Type: application/json" \\
  -d '{"budget": 1000}'`
  },
  {
    method: 'GET',
    path: '/api/monthly-data',
    description: 'Obtiene todos los meses configurados, sus gastos asociados y cálculos de balance/desviación',
    sampleCurl: 'curl http://localhost:3001/api/monthly-data'
  },
  {
    method: 'POST',
    path: '/api/monthly-budgets',
    description: 'Fija o actualiza el presupuesto asignado a un mes',
    sampleCurl: `curl -X POST http://localhost:3001/api/monthly-budgets \\
  -H "Content-Type: application/json" \\
  -d '{"month":"2026-10","name":"Octubre 2026","budget":1600}'`
  },
  {
    method: 'POST',
    path: '/api/monthly-expenses',
    description: 'Añade un nuevo gasto a un mes (fianza, furgoneta, pintura, suministros, etc.)',
    sampleCurl: `curl -X POST http://localhost:3001/api/monthly-expenses \\
  -H "Content-Type: application/json" \\
  -d '{"month":"2026-10","title":"Alquiler furgoneta","category":"Transporte & Furgoneta","estimatedAmount":150,"status":"planned"}'`
  },
  {
    method: 'GET',
    path: '/api/fridges',
    description: 'Obtiene el catálogo y configuración guardada del comparador de frigoríficos',
    sampleCurl: 'curl http://localhost:3001/api/fridges'
  },
  {
    method: 'PUT',
    path: '/api/fridges',
    description: 'Guarda los modelos, precios, tarifa de luz y descartados del comparador',
    sampleCurl: `curl -X PUT http://localhost:3001/api/fridges \\
  -H "Content-Type: application/json" \\
  -d '{"models":[],"kwhPrice":0.18,"hiddenIds":[]}'`
  },
  {
    method: 'GET',
    path: '/api/appliances/:category',
    description: 'Obtiene el comparador guardado de una categoría (washers, dryers o dishwashers)',
    sampleCurl: 'curl http://localhost:3001/api/appliances/washers'
  },
  {
    method: 'PUT',
    path: '/api/appliances/:category',
    description: 'Guarda los modelos, precios, tarifa eléctrica y ocultos de una categoría',
    sampleCurl: `curl -X PUT http://localhost:3001/api/appliances/washers \\
  -H "Content-Type: application/json" \\
  -d '{"models":[],"kwhPrice":0.18,"hiddenIds":[]}'`
  },
  {
    method: 'GET',
    path: '/api/export',
    description: 'Descarga un volcado JSON completo de los datos',
    sampleCurl: 'curl http://localhost:3001/api/export'
  }
];

export default function ApiExplorerModal({ isOpen, onClose }) {
  const [selectedEndpoint, setSelectedEndpoint] = useState(ENDPOINTS[0]);
  const [liveResponse, setLiveResponse] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [copiedIndex, setCopiedIndex] = useState(null);

  if (!isOpen) return null;

  const handleTestLive = async () => {
    setIsLoading(true);
    try {
      let url = selectedEndpoint.path;
      if (url.includes(':id')) {
        url = url.replace(':id', 'item-1');
      }
      if (url.includes(':category')) {
        url = url.replace(':category', 'washers');
      }
      const res = await fetch(url);
      const json = await res.json();
      setLiveResponse({
        status: res.status,
        ok: res.ok,
        data: json
      });
    } catch (e) {
      setLiveResponse({
        status: 500,
        ok: false,
        error: e.message,
        hint: 'Si estás en modo offline/preview, el backend de Node está escuchando en el puerto 3001.'
      });
    } finally {
      setIsLoading(false);
    }
  };

  const copyToClipboard = async (text, idx) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedIndex(idx);
      setTimeout(() => setCopiedIndex(null), 2000);
    } catch {
      // Ignora error si el navegador bloquea el portapapeles
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in">
      <div className="w-full max-w-3xl rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden flex flex-col max-h-[85vh]">
        {/* Header */}
        <div className="px-6 py-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
              <Terminal className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <span>Endpoints Web de MudanzaFlow</span>
                <span className="text-[11px] font-mono font-medium px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200">
                  REST API v1
                </span>
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Acceso programático para integraciones, atajos de iOS/Android o automatizaciones
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 grid grid-cols-1 md:grid-cols-5 gap-6 overflow-y-auto">
          {/* Endpoint List */}
          <div className="md:col-span-2 space-y-2">
            <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
              Endpoints Disponibles
            </div>
            {ENDPOINTS.map((ep, idx) => (
              <button
                key={idx}
                onClick={() => {
                  setSelectedEndpoint(ep);
                  setLiveResponse(null);
                }}
                className={`w-full text-left p-3 rounded-xl border text-xs transition ${
                  selectedEndpoint.path === ep.path && selectedEndpoint.method === ep.method
                    ? 'border-indigo-500 bg-indigo-50/50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300'
                    : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/60 text-slate-700 dark:text-slate-300'
                }`}
              >
                <div className="flex items-center gap-2 mb-1">
                  <span className={`px-1.5 py-0.5 rounded font-mono font-bold text-[10px] ${
                    ep.method === 'GET' ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/60 dark:text-blue-300' :
                    ep.method === 'POST' ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/60 dark:text-emerald-300' :
                    ep.method === 'PATCH' ? 'bg-purple-100 text-purple-700 dark:bg-purple-900/60 dark:text-purple-300' :
                    'bg-amber-100 text-amber-700 dark:bg-amber-900/60 dark:text-amber-300'
                  }`}>
                    {ep.method}
                  </span>
                  <span className="font-mono font-semibold truncate">{ep.path}</span>
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-1">
                  {ep.description}
                </div>
              </button>
            ))}
          </div>

          {/* Details & Live Runner */}
          <div className="md:col-span-3 space-y-4">
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  {selectedEndpoint.description}
                </span>
                {selectedEndpoint.method === 'GET' && (
                  <button
                    onClick={handleTestLive}
                    disabled={isLoading}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 active:scale-95 disabled:opacity-50 transition"
                  >
                    <Play className="w-3 h-3 fill-current" />
                    <span>{isLoading ? 'Probando...' : 'Probar En Vivo'}</span>
                  </button>
                )}
              </div>

              {/* cURL Snippet */}
              <div>
                <div className="flex items-center justify-between text-[11px] text-slate-400 font-medium mb-1">
                  <span>Ejemplo cURL</span>
                  <button
                    onClick={() => copyToClipboard(selectedEndpoint.sampleCurl, 100)}
                    className="flex items-center gap-1 hover:text-indigo-500"
                  >
                    {copiedIndex === 100 ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
                    <span>{copiedIndex === 100 ? 'Copiado' : 'Copiar'}</span>
                  </button>
                </div>
                <pre className="p-3 rounded-xl bg-slate-900 text-slate-200 text-xs font-mono overflow-x-auto">
                  {selectedEndpoint.sampleCurl}
                </pre>
              </div>

              {/* Live Response Box */}
              {liveResponse && (
                <div>
                  <div className="flex items-center justify-between text-[11px] text-slate-400 font-medium mb-1">
                    <span className="flex items-center gap-1.5">
                      <span className={`w-2 h-2 rounded-full ${liveResponse.ok ? 'bg-emerald-500' : 'bg-rose-500'}`} />
                      <span>Respuesta en vivo ({liveResponse.status})</span>
                    </span>
                  </div>
                  <pre className="p-3 rounded-xl bg-slate-950 text-emerald-400 text-xs font-mono max-h-48 overflow-y-auto border border-slate-800">
                    {JSON.stringify(liveResponse.data || liveResponse, null, 2)}
                  </pre>
                </div>
              )}
            </div>

            <div className="p-3 rounded-xl bg-indigo-50/50 dark:bg-indigo-950/20 border border-indigo-100 dark:border-indigo-900/50 text-xs text-indigo-800 dark:text-indigo-300">
              💡 <strong>Consejo pro:</strong> Puedes conectar estos endpoints a <em>Apple Shortcuts (Atajos de iPhone)</em> o <em>Tasker en Android</em> para dictarle por voz: "Oye Siri, añade bombillas LED a la mudanza en el salón con precio estimado 15 euros".
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

