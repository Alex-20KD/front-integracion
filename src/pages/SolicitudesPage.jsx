import React, { useState } from 'react';
import {
  ArrowRight,
  BellRing,
  Check,
  CheckCircle2,
  Copy,
  FileSearch,
  History,
  Send,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { apiRequest } from '../services/api';
import { formatClinicalDate } from '../data/catalogs';
import AlertBanner from '../components/AlertBanner';
import PageHeader from '../components/ui/PageHeader';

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

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchTracking(correlationInput);
  };

  return (
    <div className="space-y-5 animate-fade-in">
      <PageHeader
        badge="Coordinación Asistencial e Interconsultas"
        code="AUDITORÍA · CORRELATION_ID"
        title="Solicitudes Clínicas y Seguimiento de Auditoría"
        description="Emisión de requerimientos interdepartamentales con trazabilidad completa de eventos clínicos, registro inmutable de auditoría y notificación automática al área responsable."
        icon={Send}
      />

      {/* Flujo institucional del evento */}
      <div className="clinical-panel px-5 py-3.5 flex flex-wrap items-center gap-2 text-xs">
        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mr-1">
          Flujo de procesamiento:
        </span>
        <span className="px-2.5 py-1 rounded-md bg-teal-700 text-white font-bold">
          1. Registro de Solicitud
        </span>
        <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
        <span className="px-2.5 py-1 rounded-md bg-slate-100 border border-slate-200 text-slate-800 font-mono font-semibold">
          2. Evento SolicitudCreada
        </span>
        <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
        <span className="px-2.5 py-1 rounded-md bg-sky-50 border border-sky-200 text-sky-900 font-semibold">
          Auditoría Clínica (RegistrarAuditoria)
        </span>
        <span className="text-slate-400 font-bold">+</span>
        <span className="px-2.5 py-1 rounded-md bg-amber-50 border border-amber-200 text-amber-900 font-semibold">
          Alerta a Jefatura (NotificarResponsable)
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Crear solicitud */}
        <div className="clinical-panel p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
            <div className="w-8 h-8 rounded-lg bg-teal-50 border border-teal-200/80 text-teal-700 flex items-center justify-center">
              <Send className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-bold text-sm sm:text-base text-slate-900">Emitir Requerimiento Clínico</h2>
              <p className="text-xs text-slate-500">Genera un código único de correlación para auditoría.</p>
            </div>
          </div>

          {/* Plantillas rápidas */}
          <div className="space-y-1.5">
            <p className="text-[11px] font-bold text-slate-500 flex items-center gap-1">
              <Sparkles className="w-3 h-3 text-teal-700" /> Motivos frecuentes de coordinación:
            </p>
            <div className="flex flex-wrap gap-1.5">
              {QUICK_TOPICS.map((topic, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setAsunto(topic)}
                  className="text-[11px] px-2.5 py-1 rounded-lg bg-slate-50 hover:bg-teal-50 hover:text-teal-900 hover:border-teal-200 text-slate-700 border border-slate-200 font-medium transition cursor-pointer"
                >
                  {topic.slice(0, 40)}...
                </button>
              ))}
            </div>
          </div>

          <form onSubmit={handleCreate} className="space-y-4">
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-bold text-slate-700">
                  Detalle o asunto del requerimiento <span className="text-rose-600">*</span>
                </label>
                <span className="text-[11px] text-slate-400 font-mono">{asunto.length}/180</span>
              </div>
              <textarea
                rows={3}
                maxLength={180}
                required
                value={asunto}
                onChange={(e) => setAsunto(e.target.value)}
                placeholder="Ej: Interconsulta prioritaria para valoración cardiológica prequirúrgica"
                className="w-full rounded-xl border border-slate-300 bg-slate-50/40 focus:bg-white px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600 transition"
              />
            </div>

            <button
              type="submit"
              disabled={creating || !asunto.trim()}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-teal-700 hover:bg-teal-800 disabled:opacity-60 text-white text-sm font-bold shadow-xs transition cursor-pointer"
            >
              <Send className="w-4 h-4" />
              <span>{creating ? 'Registrando solicitud...' : 'Emitir Solicitud y Registrar Auditoría'}</span>
            </button>
          </form>

          {createError && <AlertBanner error={createError} />}

          {createResult?.data && (
            <div className="rounded-xl bg-emerald-50/80 border border-emerald-200 p-4 space-y-2 text-xs animate-fade-in">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-emerald-900 font-bold">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{createResult.message}</span>
                </div>
                <button
                  type="button"
                  onClick={() => copyText(createResult.data.correlation_id)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-emerald-200 text-emerald-800 text-[11px] font-bold cursor-pointer hover:bg-emerald-50"
                >
                  {copiedCorr ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                  {copiedCorr ? 'Copiado' : 'Copiar ID'}
                </button>
              </div>
              <div className="grid grid-cols-1 gap-1 text-emerald-950 font-mono text-[11px]">
                <div>
                  <span className="text-emerald-800 font-bold">N.º Solicitud:</span> #{createResult.data.solicitud_id}
                </div>
                <div className="break-all">
                  <span className="text-emerald-800 font-bold">correlation_id:</span> {createResult.data.correlation_id}
                </div>
                <div>
                  <span className="text-emerald-800 font-bold">Fecha emisión:</span>{' '}
                  {formatClinicalDate(createResult.data.fecha)}
                </div>
              </div>
            </div>
          )}

          {/* Historial rápido local */}
          {recentList.length > 0 && (
            <div className="pt-3 border-t border-slate-100 space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-600">
                <History className="w-3.5 h-3.5 text-slate-500" />
                <span>Requerimientos recientes en esta estación</span>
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
        <div className="clinical-panel p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
            <div className="w-8 h-8 rounded-lg bg-slate-100 border border-slate-200 text-slate-700 flex items-center justify-center">
              <FileSearch className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-bold text-sm sm:text-base text-slate-900">Verificación de Trazabilidad y Eventos</h2>
              <p className="text-xs text-slate-500">Consulta las reacciones registradas por identificador único.</p>
            </div>
          </div>

          <form onSubmit={handleSearchSubmit} className="flex gap-2">
            <input
              type="text"
              required
              value={correlationInput}
              onChange={(e) => setCorrelationInput(e.target.value)}
              placeholder="Ingrese UUID correlation_id (ej. 550e8400-e29b-...)"
              className="flex-1 rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-teal-600"
            />
            <button
              type="submit"
              disabled={searching || !correlationInput.trim()}
              className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white text-xs font-bold cursor-pointer transition"
            >
              {searching ? 'Consultando...' : 'Rastrear'}
            </button>
          </form>

          {trackingError && <AlertBanner error={trackingError} />}

          {searching && !trackingResult ? (
            <div className="space-y-3 pt-2">
              <div className="h-20 rounded-xl skeleton-pulse" />
              <div className="h-28 rounded-xl skeleton-pulse" />
            </div>
          ) : trackingResult?.data ? (
            <div className="space-y-3.5 pt-1 animate-fade-in">
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-1.5 text-xs">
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
              <div className="rounded-xl border border-sky-200 bg-sky-50/50 p-4 space-y-2">
                <div className="flex items-center gap-2 text-sky-950 font-bold text-xs">
                  <ShieldCheck className="w-4 h-4 text-sky-700" />
                  <span>Constancia 1 · Bitácora de Auditoría (RegistrarAuditoria)</span>
                </div>
                {trackingResult.data.reacciones?.auditoria ? (
                  <pre className="text-[11px] font-mono bg-white border border-sky-100 rounded-lg p-3 overflow-x-auto text-slate-800">
                    {JSON.stringify(trackingResult.data.reacciones.auditoria, null, 2)}
                  </pre>
                ) : (
                  <p className="text-xs text-slate-500">Sin registro de auditoría asociado.</p>
                )}
              </div>

              {/* Notificación simulada */}
              <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-4 space-y-2">
                <div className="flex items-center gap-2 text-amber-950 font-bold text-xs">
                  <BellRing className="w-4 h-4 text-amber-700" />
                  <span>Constancia 2 · Despacho de Notificación (NotificarResponsable)</span>
                </div>
                {trackingResult.data.reacciones?.notificacion_simulada ? (
                  <pre className="text-[11px] font-mono bg-white border border-amber-100 rounded-lg p-3 overflow-x-auto text-slate-800">
                    {JSON.stringify(trackingResult.data.reacciones.notificacion_simulada, null, 2)}
                  </pre>
                ) : (
                  <p className="text-xs text-slate-500">Sin registro de notificación asociado.</p>
                )}
              </div>
            </div>
          ) : (
            !trackingError && (
              <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/50 p-10 text-center text-xs text-slate-500">
                Emita un requerimiento en el panel izquierdo o ingrese un código{' '}
                <code className="font-mono font-semibold text-slate-700">correlation_id</code> para verificar las constancias de auditoría y notificación.
              </div>
            )
          )}
        </div>
      </div>
    </div>
  );
}
