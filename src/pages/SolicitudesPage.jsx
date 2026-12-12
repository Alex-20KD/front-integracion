import React, { useState } from 'react';
import { ArrowRight, BellRing, Check, CheckCircle2, Copy, FileSearch, History, Send, ShieldCheck, Sparkles } from 'lucide-react';
import { apiRequest } from '../services/api';
import { formatClinicalDate } from '../data/catalogs';
import AlertBanner from '../components/AlertBanner';

const STORAGE_RECENT_CORRELATIONS = 'medtriaje_recent_solicitudes';

const QUICK_TOPICS = [
  'Interconsulta prioritaria para valoración cardiológica',
  'Solicitud urgente de perfil bioquímico en laboratorio clínico',
  'Autorización de referencia hospitalaria de segundo nivel',
];

function loadRecentSolicitudes() {
  try {
    const raw = localStorage.getItem(STORAGE_RECENT_CORRELATIONS);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export default function SolicitudesPage() {
  const [asunto, setAsunto] = useState('');
  const [creating, setCreating] = useState(false);
  const [createResult, setCreateResult] = useState(null);
  const [createError, setCreateError] = useState(null);

  const [correlationInput, setCorrelationInput] = useState('');
  const [searching, setSearching] = useState(false);
  const [trackingResult, setTrackingResult] = useState(null);
  const [trackingError, setTrackingError] = useState(null);
  const [copiedCorr, setCopiedCorr] = useState(false);

  const [recentList, setRecentList] = useState(() => loadRecentSolicitudes());

  const saveRecent = (item) => {
    const next = [item, ...recentList.filter((x) => x.correlation_id !== item.correlation_id)].slice(0, 10);
    setRecentList(next);
    localStorage.setItem(STORAGE_RECENT_CORRELATIONS, JSON.stringify(next));
  };

  const copyText = async (txt) => {
    try {
      await navigator.clipboard.writeText(txt);
      setCopiedCorr(true);
      setTimeout(() => setCopiedCorr(false), 1800);
    } catch {
      // ignore
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    setCreating(true);
    setCreateError(null);
    setCreateResult(null);

    try {
      const res = await apiRequest('/api/solicitudes', {
        method: 'POST',
        body: { asunto: asunto.trim() },
      });
      const data = res.payload?.data;
      setCreateResult({
        message: res.payload?.message,
        requestId: res.requestId,
        upstreamAddr: res.upstreamAddr,
        data,
      });
      setAsunto('');
      if (data?.correlation_id) {
        saveRecent(data);
        setCorrelationInput(data.correlation_id);
        await fetchTracking(data.correlation_id);
      }
    } catch (err) {
      setCreateError(err);
    } finally {
      setCreating(false);
    }
  };

  const fetchTracking = async (corrId) => {
    const cleanId = (corrId || correlationInput).trim();
    if (!cleanId) return;

    setSearching(true);
    setTrackingError(null);
    try {
      const res = await apiRequest(`/api/solicitudes/seguimiento/${encodeURIComponent(cleanId)}`);
      setTrackingResult({
        message: res.payload?.message,
        requestId: res.requestId,
        upstreamAddr: res.upstreamAddr,
        data: res.payload?.data,
      });
    } catch (err) {
      setTrackingResult(null);
      setTrackingError(err);
    } finally {
      setSearching(false);
    }
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchTracking(correlationInput);
  };

  return (
    <div className="space-y-6">
      {/* Encabezado con flujo visual del evento */}
      <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-4">
        <div>
          <span className="text-xs font-extrabold uppercase tracking-wider text-teal-700">
            Arquitectura Orientada a Eventos · Endpoints Públicos
          </span>
          <h1 className="text-2xl font-extrabold text-slate-900 mt-1">
            Solicitudes y Trazabilidad Distribuida (<code className="font-mono text-xl text-teal-700">correlation_id</code>)
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Demuestra cómo un evento de dominio en Laravel desencadena consumidores desacoplados de auditoría y notificación.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs bg-slate-50 border border-slate-200 rounded-2xl p-3">
          <span className="px-2.5 py-1 rounded-lg bg-teal-600 text-white font-bold">
            1. POST /api/solicitudes
          </span>
          <ArrowRight className="w-4 h-4 text-slate-400" />
          <span className="px-2.5 py-1 rounded-lg bg-indigo-100 text-indigo-900 font-mono font-semibold">
            2. Evento SolicitudCreada
          </span>
          <ArrowRight className="w-4 h-4 text-slate-400" />
          <span className="px-2.5 py-1 rounded-lg bg-sky-100 text-sky-900 font-semibold">
            Listener: RegistrarAuditoria
          </span>
          <span className="text-slate-400">+</span>
          <span className="px-2.5 py-1 rounded-lg bg-amber-100 text-amber-900 font-semibold">
            Listener: NotificarResponsable
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Crear solicitud */}
        <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center">
                <Send className="w-4 h-4" />
              </div>
              <h2 className="font-extrabold text-slate-900">Emitir Nueva Solicitud</h2>
            </div>
          </div>

          {/* Plantillas rápidas en 1 clic */}
          <div className="space-y-1.5">
            <p className="text-[11px] font-semibold text-slate-500 flex items-center gap-1">
              <Sparkles className="w-3 h-3 text-teal-600" /> Ejemplos rápidos para pruebas:
            </p>
            <div className="flex flex-wrap gap-1.5">
              {QUICK_TOPICS.map((topic, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setAsunto(topic)}
                  className="text-[11px] px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-teal-50 hover:text-teal-800 text-slate-700 border border-slate-200 transition cursor-pointer"
                >
                  {topic.slice(0, 36)}...
                </button>
              ))}
            </div>
          </div>

          <form onSubmit={handleCreate} className="space-y-4">
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-bold text-slate-700">
                  Asunto de la solicitud <span className="text-rose-500">*</span>
                </label>
                <span className="text-[11px] text-slate-400 font-mono">{asunto.length}/180</span>
              </div>
              <textarea
                rows={3}
                maxLength={180}
                required
                value={asunto}
                onChange={(e) => setAsunto(e.target.value)}
                placeholder="Ej: Solicitud de interconsulta prioritaria para valoración cardiológica"
                className="w-full rounded-xl border border-slate-300 bg-slate-50/40 focus:bg-white px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 transition"
              />
            </div>

            <button
              type="submit"
              disabled={creating || !asunto.trim()}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-gradient-to-r from-teal-600 to-teal-700 hover:from-teal-700 hover:to-teal-800 disabled:opacity-60 text-white text-sm font-bold shadow-xs transition cursor-pointer"
            >
              <Send className="w-4 h-4" />
              <span>{creating ? 'Procesando evento...' : 'Crear Solicitud y Disparar Consumidores'}</span>
            </button>
          </form>

          {createError && <AlertBanner error={createError} />}

          {createResult?.data && (
            <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4 space-y-2 text-xs animate-fade-in">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-emerald-800 font-bold">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{createResult.message}</span>
                </div>
                <button
                  type="button"
                  onClick={() => copyText(createResult.data.correlation_id)}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white border border-emerald-200 text-emerald-800 text-[11px] font-semibold cursor-pointer"
                >
                  {copiedCorr ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                  {copiedCorr ? 'Copiado' : 'Copiar UUID'}
                </button>
              </div>
              <div className="grid grid-cols-1 gap-1 text-emerald-950 font-mono text-[11px]">
                <div>
                  <span className="text-emerald-700 font-bold">solicitud_id:</span> #{createResult.data.solicitud_id}
                </div>
                <div className="break-all">
                  <span className="text-emerald-700 font-bold">correlation_id:</span> {createResult.data.correlation_id}
                </div>
                <div>
                  <span className="text-emerald-700 font-bold">fecha:</span> {formatClinicalDate(createResult.data.fecha)}
                </div>
              </div>
            </div>
          )}

          {/* Historial rápido local */}
          {recentList.length > 0 && (
            <div className="pt-3 border-t border-slate-100 space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-600">
                <History className="w-3.5 h-3.5" />
                <span>Solicitudes recientes en este navegador</span>
              </div>
              <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                {recentList.map((item) => (
                  <button
                    key={item.correlation_id}
                    type="button"
                    onClick={() => {
                      setCorrelationInput(item.correlation_id);
                      fetchTracking(item.correlation_id);
                    }}
                    className="w-full text-left p-2.5 rounded-xl border border-slate-200 hover:border-teal-400 hover:bg-teal-50/40 transition cursor-pointer"
                  >
                    <p className="text-xs font-bold text-slate-800 truncate">{item.asunto}</p>
                    <p className="text-[11px] font-mono text-teal-700 truncate">{item.correlation_id}</p>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Seguimiento por correlation_id */}
        <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-4">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <FileSearch className="w-4 h-4" />
            </div>
            <h2 className="font-extrabold text-slate-900">Seguimiento de Reacciones (Consumidores)</h2>
          </div>

          <form onSubmit={handleSearchSubmit} className="flex gap-2">
            <input
              type="text"
              required
              value={correlationInput}
              onChange={(e) => setCorrelationInput(e.target.value)}
              placeholder="UUID correlation_id (ej. 550e8400-e29b-...)"
              className="flex-1 rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <button
              type="submit"
              disabled={searching || !correlationInput.trim()}
              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-xs font-bold cursor-pointer"
            >
              {searching ? 'Buscando...' : 'Consultar'}
            </button>
          </form>

          {trackingError && <AlertBanner error={trackingError} />}

          {trackingResult?.data ? (
            <div className="space-y-4 pt-1 animate-fade-in">
              <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4 space-y-1.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-extrabold text-slate-900">
                    Solicitud #{trackingResult.data.solicitud_id}
                  </span>
                  <span className="font-mono text-[11px] text-slate-500">
                    {formatClinicalDate(trackingResult.data.fecha)}
                  </span>
                </div>
                <p className="text-slate-800 text-sm font-semibold">{trackingResult.data.asunto}</p>
                <p className="font-mono text-[11px] text-teal-700 break-all">
                  correlation_id: {trackingResult.data.correlation_id}
                </p>
              </div>

              {/* Auditoría */}
              <div className="rounded-2xl border border-sky-200 bg-sky-50/60 p-4 space-y-2">
                <div className="flex items-center gap-2 text-sky-900 font-bold text-xs">
                  <ShieldCheck className="w-4 h-4 text-sky-600" />
                  <span>Consumidor 1 · Registro de Auditoría (RegistrarAuditoria)</span>
                </div>
                {trackingResult.data.reacciones?.auditoria ? (
                  <pre className="text-[11px] font-mono bg-white border border-sky-100 rounded-xl p-3 overflow-x-auto text-slate-800">
                    {JSON.stringify(trackingResult.data.reacciones.auditoria, null, 2)}
                  </pre>
                ) : (
                  <p className="text-xs text-slate-500">Sin registro de auditoría.</p>
                )}
              </div>

              {/* Notificación simulada */}
              <div className="rounded-2xl border border-amber-200 bg-amber-50/60 p-4 space-y-2">
                <div className="flex items-center gap-2 text-amber-900 font-bold text-xs">
                  <BellRing className="w-4 h-4 text-amber-600" />
                  <span>Consumidor 2 · Notificación al Responsable (NotificarResponsable)</span>
                </div>
                {trackingResult.data.reacciones?.notificacion_simulada ? (
                  <pre className="text-[11px] font-mono bg-white border border-amber-100 rounded-xl p-3 overflow-x-auto text-slate-800">
                    {JSON.stringify(trackingResult.data.reacciones.notificacion_simulada, null, 2)}
                  </pre>
                ) : (
                  <p className="text-xs text-slate-500">Sin registro de notificación.</p>
                )}
              </div>
            </div>
          ) : (
            !trackingError && (
              <div className="rounded-2xl border border-dashed border-slate-200 p-10 text-center text-xs text-slate-500">
                Emite una solicitud a la izquierda o pega un <code className="font-mono">correlation_id</code> para
                inspeccionar las reacciones de auditoría y notificación procesadas en el backend.
              </div>
            )
          )}
        </div>
      </div>
    </div>
  );
}
