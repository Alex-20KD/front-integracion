import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Clock,
  Database,
  HardDrive,
  Layers,
  Monitor,
  Play,
  RefreshCw,
  Server,
  Wifi,
  XCircle,
} from 'lucide-react';
import { apiRequest, getBackendDisplayLabel } from '../services/api';

export default function HealthDashboardPage() {
  const [targetLabel, setTargetLabel] = useState(() => getBackendDisplayLabel());
  const [checking, setChecking] = useState(false);
  const [lastCheckedAt, setLastCheckedAt] = useState(null);
  const [autoRefresh, setAutoRefresh] = useState(false);

  const [pingState, setPingState] = useState(null);
  const [healthState, setHealthState] = useState(null);
  const [upState, setUpState] = useState(null);
  const [lbState, setLbState] = useState(null);

  const [burstRunning, setBurstRunning] = useState(false);
  const [burstResults, setBurstResults] = useState([]);

  const checkAllEndpoints = useCallback(async () => {
    setChecking(true);
    setTargetLabel(getBackendDisplayLabel());

    const p1 = apiRequest('/api/ping')
      .then((res) =>
        setPingState({
          ok: true,
          status: res.httpStatus,
          ms: res.durationMs,
          requestId: res.requestId,
          upstreamAddr: res.upstreamAddr,
          message: res.payload?.message || 'pong',
        })
      )
      .catch((err) =>
        setPingState({
          ok: false,
          status: err.status,
          requestId: err.requestId,
          upstreamAddr: err.upstreamAddr,
          message: err.message,
        })
      );

    const p2 = apiRequest('/health')
      .catch(async (primaryErr) => {
        if (primaryErr.status === 404) {
          return apiRequest('/api/health');
        }
        throw primaryErr;
      })
      .then((res) =>
        setHealthState({
          ok: true,
          status: res.httpStatus,
          ms: res.durationMs,
          requestId: res.requestId,
          upstreamAddr: res.upstreamAddr,
          message: res.payload?.message,
          components: res.payload?.data?.components || {},
        })
      )
      .catch((err) =>
        setHealthState({
          ok: false,
          status: err.status,
          requestId: err.requestId,
          upstreamAddr: err.upstreamAddr,
          message: err.message,
          components: err.data?.components || {},
        })
      );

    const p3 = apiRequest('/up', { expectText: true })
      .then((res) =>
        setUpState({
          ok: true,
          status: res.httpStatus,
          ms: res.durationMs,
          requestId: res.requestId,
          upstreamAddr: res.upstreamAddr,
          message: 'Proceso Laravel respondiendo (HTTP 200)',
        })
      )
      .catch((err) =>
        setUpState({
          ok: false,
          status: err.status,
          requestId: err.requestId,
          upstreamAddr: err.upstreamAddr,
          message: err.message,
        })
      );

    const p4 = apiRequest('/lb-health', { expectText: true })
      .then((res) => {
        const raw = typeof res.payload === 'string' ? res.payload.trim() : '';
        setLbState({
          ok: true,
          status: res.httpStatus,
          ms: res.durationMs,
          requestId: res.requestId,
          directBypass: false,
          message: raw === 'OK' ? 'Balanceador NGINX activo y respondiendo OK' : `Respuesta HTTP ${res.httpStatus}`,
        });
      })
      .catch((err) =>
        setLbState({
          ok: false,
          status: err.status,
          requestId: err.requestId,
          directBypass: err.status === 404,
          message:
            err.status === 404
              ? 'Conectado directo al backend (sin pasar por NGINX :8088)'
              : err.message,
        })
      );

    await Promise.allSettled([p1, p2, p3, p4]);
    setLastCheckedAt(new Date().toLocaleTimeString('es-EC'));
    setChecking(false);
  }, []);

  useEffect(() => {
    checkAllEndpoints();
    const onCfg = () => checkAllEndpoints();
    window.addEventListener('medtriaje:config-changed', onCfg);
    return () => window.removeEventListener('medtriaje:config-changed', onCfg);
  }, [checkAllEndpoints]);

  useEffect(() => {
    if (!autoRefresh) return undefined;
    const timer = setInterval(() => {
      checkAllEndpoints();
    }, 15000);
    return () => clearInterval(timer);
  }, [autoRefresh, checkAllEndpoints]);

  // Construcción estructurada de cada conexión del sistema para mostrar "Conectado / Desconectado"
  const connectionItems = useMemo(() => {
    const dbStatus = healthState?.components?.database;
    const storageStatus = healthState?.components?.pc5;

    return [
      {
        id: 'frontend',
        name: '1. Servidor Frontend Web (Interfaz React)',
        host: typeof window !== 'undefined' ? window.location.host : 'localhost',
        endpoint: 'Cliente local activo en navegador',
        icon: Monitor,
        state: 'connected', // Siempre conectado porque está renderizando esta vista
        latencyMs: 1,
        detail: 'Aplicación web cargada correctamente y lista para enviar peticiones.',
        fixHint: null,
      },
      {
        id: 'nginx',
        name: '2. Proxy Inverso y Balanceador NGINX',
        host: 'desktop-9bjbvoa · 100.108.93.56:8088',
        endpoint: 'GET /lb-health',
        icon: Layers,
        state: !lbState
          ? 'loading'
          : lbState.ok
          ? 'connected'
          : lbState.directBypass
          ? 'warning'
          : 'disconnected',
        latencyMs: lbState?.ms,
        httpStatus: lbState?.status,
        requestId: lbState?.requestId,
        detail: lbState?.message || 'Verificando proceso NGINX local en puerto 8088...',
        fixHint: 'Ejecuta Start-Process .\\nginx.exe dentro de la carpeta de NGINX (puerto 8088).',
      },
      {
        id: 'backend',
        name: '3. Servidor Backend API Laravel (2 Réplicas)',
        host: 'cachyos-x8664 · 100.123.155.113:8080 / :8081',
        endpoint: 'GET /api/ping & GET /up',
        icon: Wifi,
        state: !pingState ? 'loading' : pingState.ok ? 'connected' : 'disconnected',
        latencyMs: pingState?.ms,
        httpStatus: pingState?.status,
        upstreamAddr: pingState?.upstreamAddr || upState?.upstreamAddr,
        requestId: pingState?.requestId,
        detail: pingState?.ok
          ? `API Laravel respondiendo "${pingState.message}"${
              pingState.upstreamAddr ? ` desde instancia ${pingState.upstreamAddr}` : ''
            }. Liveness /up: ${upState?.ok ? 'OK' : 'pendiente'}.`
          : pingState?.message || 'Comprobando conexión por Tailscale con cachyos-x8664...',
        fixHint: 'Verifica que Tailscale esté conectado y que los contenedores/procesos en 100.123.155.113 (:8080/:8081) estén encendidos.',
      },
      {
        id: 'mysql',
        name: '4. Servidor Base de Datos MySQL',
        host: 'void · 100.90.47.78:3306',
        endpoint: 'GET /health (SELECT 1 real en BD)',
        icon: Database,
        state: !healthState
          ? 'loading'
          : dbStatus === 'up'
          ? 'connected'
          : 'disconnected',
        latencyMs: healthState?.ms,
        httpStatus: healthState?.status,
        upstreamAddr: healthState?.upstreamAddr,
        requestId: healthState?.requestId,
        detail:
          dbStatus === 'up'
            ? 'Conexión TCP :3306 establecida y consulta SELECT 1 respondida con éxito.'
            : !healthState
            ? 'Verificando conexión entre Laravel y MySQL...'
            : pingState?.ok
            ? 'El backend Laravel está activo, pero no logra conectarse a MySQL en 100.90.47.78:3306.'
            : 'No se pudo comprobar MySQL porque el backend Laravel aún no responde.',
        fixHint: 'Confirma que el servicio MySQL en el nodo void (100.90.47.78:3306) esté levantado y aceptando conexiones de Tailscale.',
      },
      {
        id: 'storage',
        name: '5. Almacenamiento SFTP de Reportes PDF (Formulario 002)',
        host: 'Servidor SFTP de Archivos Clínicos',
        endpoint: 'GET /health (componente pc5)',
        icon: HardDrive,
        state: !healthState
          ? 'loading'
          : storageStatus === 'up'
          ? 'connected'
          : storageStatus === 'disabled'
          ? 'warning'
          : 'disconnected',
        latencyMs: healthState?.ms,
        detail:
          storageStatus === 'up'
            ? 'Servidor SFTP conectado y listo para almacenar/transmitir PDFs del Formulario 002.'
            : storageStatus === 'disabled'
            ? 'Almacenamiento SFTP marcado como deshabilitado (disabled) en la configuración del backend; el resto de la API opera con normalidad.'
            : !healthState
            ? 'Consultando disponibilidad del servidor de archivos...'
            : 'El almacenamiento SFTP no está disponible en este momento (la descarga de PDF devolverá 503 temporalmente).',
        fixHint: 'Verifica el servicio SFTP (puerto 2222) si necesitas probar generación y descarga del PDF Formulario 002.',
      },
    ];
  }, [lbState, pingState, upState, healthState]);

  const summary = useMemo(() => {
    const criticalIds = ['frontend', 'nginx', 'backend', 'mysql'];
    const criticalItems = connectionItems.filter((i) => criticalIds.includes(i.id));
    const loadingAny = criticalItems.some((i) => i.state === 'loading');
    const connectedCount = connectionItems.filter((i) => i.state === 'connected').length;
    const criticalUpCount = criticalItems.filter((i) => i.state === 'connected' || i.state === 'warning').length;

    let overall = 'loading';
    if (!loadingAny) {
      if (criticalUpCount === criticalItems.length) {
        const storageItem = connectionItems.find((i) => i.id === 'storage');
        overall = storageItem?.state === 'disconnected' ? 'partial' : 'healthy';
      } else if (criticalUpCount >= 2) {
        overall = 'partial';
      } else {
        overall = 'down';
      }
    }

    return {
      overall,
      connectedCount,
      totalCount: connectionItems.length,
      criticalUpCount,
      criticalTotal: criticalItems.length,
    };
  }, [connectionItems]);

  const runBurstTest = async () => {
    setBurstRunning(true);
    setBurstResults([]);
    const acc = [];
    for (let i = 1; i <= 6; i += 1) {
      try {
        const res = await apiRequest('/api/ping');
        acc.push({
          seq: i,
          ok: true,
          status: res.httpStatus,
          ms: res.durationMs,
          upstreamAddr: res.upstreamAddr || 'Directo / N/D',
          requestId: res.requestId,
          message: res.payload?.message || 'pong',
        });
      } catch (err) {
        acc.push({
          seq: i,
          ok: false,
          status: err.status,
          ms: 0,
          upstreamAddr: err.upstreamAddr || 'Sin upstream',
          requestId: err.requestId,
          message: err.message,
        });
      }
      setBurstResults([...acc]);
    }
    setBurstRunning(false);
  };

  const burstStats = useMemo(() => {
    if (burstResults.length === 0) return null;
    const okItems = burstResults.filter((r) => r.ok);
    const avgMs =
      okItems.length > 0 ? Math.round(okItems.reduce((sum, item) => sum + item.ms, 0) / okItems.length) : 0;
    const counts = {};
    okItems.forEach((item) => {
      counts[item.upstreamAddr] = (counts[item.upstreamAddr] || 0) + 1;
    });
    return { okCount: okItems.length, total: burstResults.length, avgMs, counts };
  }, [burstResults]);

  const renderStatePill = (state) => {
    if (state === 'connected') {
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold bg-emerald-100 text-emerald-800 border border-emerald-300">
          <span className="w-2 h-2 rounded-full bg-emerald-600 animate-pulse" />
          LEVANTADO · CONECTADO
        </span>
      );
    }
    if (state === 'warning') {
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold bg-amber-100 text-amber-800 border border-amber-300">
          <span className="w-2 h-2 rounded-full bg-amber-600" />
          DESHABILITADO / DIRECTO
        </span>
      );
    }
    if (state === 'disconnected') {
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold bg-rose-100 text-rose-800 border border-rose-300">
          <span className="w-2 h-2 rounded-full bg-rose-600" />
          CAÍDO · SIN CONEXIÓN
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-600 border border-slate-200">
        VERIFICANDO...
      </span>
    );
  };

  const bannerTheme = {
    healthy: {
      bg: 'from-emerald-900 via-teal-900 to-slate-900 border-emerald-700/50',
      pill: 'bg-emerald-400/20 text-emerald-200 border-emerald-400/30',
      title: 'Todas las conexiones principales están levantadas',
      subtitle: 'El Frontend, el Proxy NGINX, el Backend Laravel y la Base de Datos MySQL responden correctamente.',
      Icon: CheckCircle2,
    },
    partial: {
      bg: 'from-amber-900 via-slate-900 to-slate-900 border-amber-700/50',
      pill: 'bg-amber-400/20 text-amber-200 border-amber-400/30',
      title: 'Conectividad parcial detectada',
      subtitle: 'Algunos nodos están levantados, pero al menos una dependencia reporta caída o advertencia.',
      Icon: AlertTriangle,
    },
    down: {
      bg: 'from-rose-950 via-slate-900 to-slate-900 border-rose-700/50',
      pill: 'bg-rose-400/20 text-rose-200 border-rose-400/30',
      title: 'Servicios principales desconectados o apagados',
      subtitle: 'Revisa en la lista inferior exactamente qué nodo aún no está levantado en la red Tailscale.',
      Icon: XCircle,
    },
    loading: {
      bg: 'from-slate-900 via-slate-900 to-teal-950 border-slate-800',
      pill: 'bg-teal-400/20 text-teal-200 border-teal-400/30',
      title: 'Verificando estado de las conexiones...',
      subtitle: 'Comprobando Proxy NGINX, Backend Laravel, Base de Datos MySQL y Storage.',
      Icon: Activity,
    },
  }[summary.overall];

  const BannerIcon = bannerTheme.Icon;

  return (
    <div className="space-y-6">
      {/* Navegación rápida de regreso al portal principal */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-xs font-bold text-slate-600 hover:text-teal-700 bg-white px-3.5 py-2 rounded-xl border border-slate-200 shadow-2xs transition"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Volver a la Pantalla Principal</span>
        </Link>

        <div className="flex items-center gap-3">
          <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 bg-white px-3.5 py-2 rounded-xl border border-slate-200 cursor-pointer">
            <input
              type="checkbox"
              checked={autoRefresh}
              onChange={(e) => setAutoRefresh(e.target.checked)}
              className="accent-teal-600 cursor-pointer"
            />
            <span>Auto-verificar cada 15s</span>
          </label>

          {lastCheckedAt && (
            <span className="hidden sm:inline-flex items-center gap-1.5 text-xs text-slate-500 font-mono">
              <Clock className="w-3.5 h-3.5" /> {lastCheckedAt}
            </span>
          )}
        </div>
      </div>

      {/* Semáforo Global Superior */}
      <div className={`rounded-3xl bg-gradient-to-br ${bannerTheme.bg} text-white p-6 sm:p-8 shadow-lg border space-y-5`}>
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-5">
          <div className="space-y-2">
            <div className={`inline-flex items-center gap-2 px-3 py-1 rounded-full border text-xs font-extrabold ${bannerTheme.pill}`}>
              <BannerIcon className="w-4 h-4" />
              <span>
                HEALTH CHECK DEDICADO · {summary.connectedCount} DE {summary.totalCount} COMPONENTES CONECTADOS
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">{bannerTheme.title}</h1>
            <p className="text-xs sm:text-sm text-slate-300 max-w-2xl">
              {bannerTheme.subtitle} Origen consultado:{' '}
              <code className="font-mono text-teal-300 bg-white/10 px-1.5 py-0.5 rounded">{targetLabel}</code>.
            </p>
          </div>

          <button
            type="button"
            onClick={checkAllEndpoints}
            disabled={checking}
            className="inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-2xl bg-white hover:bg-slate-100 disabled:opacity-60 text-slate-950 text-sm font-extrabold shadow-md transition cursor-pointer shrink-0"
          >
            <RefreshCw className={`w-4 h-4 text-teal-700 ${checking ? 'animate-spin' : ''}`} />
            <span>{checking ? 'Verificando nodos...' : 'Verificar Conexiones Ahora'}</span>
          </button>
        </div>

        {/* Cadena visual rápida extremo a extremo */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 pt-3 border-t border-white/10">
          {connectionItems.map((item) => {
            const up = item.state === 'connected';
            const warn = item.state === 'warning';
            return (
              <div
                key={item.id}
                className={`rounded-2xl p-3 border ${
                  up
                    ? 'bg-emerald-500/15 border-emerald-400/30'
                    : warn
                    ? 'bg-amber-500/15 border-amber-400/30'
                    : item.state === 'loading'
                    ? 'bg-white/5 border-white/10'
                    : 'bg-rose-500/15 border-rose-400/30'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[11px] font-bold text-white truncate">{item.name.replace(/^\d+\.\s*/, '')}</span>
                  <span
                    className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                      up ? 'bg-emerald-400' : warn ? 'bg-amber-400' : item.state === 'loading' ? 'bg-slate-400' : 'bg-rose-400'
                    }`}
                  />
                </div>
                <p className="text-[10px] font-mono text-slate-300 mt-1 truncate">
                  {up ? 'CONECTADO' : warn ? 'OPCIONAL / DIRECTO' : item.state === 'loading' ? 'SONDEANDO...' : 'SIN CONEXIÓN'}
                </p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Checklist Detallado de Cada Conexión */}
      <div className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <h2 className="text-lg font-extrabold text-slate-900">
            Detalle de Conexiones por Nodo y Servicio
          </h2>
          <span className="text-xs text-slate-500">Estado verificado en tiempo real</span>
        </div>

        <div className="space-y-3">
          {connectionItems.map((item) => {
            const Icon = item.icon;
            const isDown = item.state === 'disconnected';
            const isUp = item.state === 'connected';

            return (
              <div
                key={item.id}
                className={`rounded-3xl bg-white p-5 border shadow-2xs transition ${
                  isUp
                    ? 'border-emerald-200/90'
                    : isDown
                    ? 'border-rose-300 bg-rose-50/20'
                    : 'border-slate-200'
                }`}
              >
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="flex items-start gap-3.5">
                    <div
                      className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${
                        isUp
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : isDown
                          ? 'bg-rose-100 text-rose-700 border border-rose-200'
                          : 'bg-amber-50 text-amber-700 border border-amber-200'
                      }`}
                    >
                      <Icon className="w-5 h-5" />
                    </div>

                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-extrabold text-sm sm:text-base text-slate-900">{item.name}</h3>
                        <span className="text-xs font-mono px-2 py-0.5 rounded-md bg-slate-100 text-slate-700">
                          {item.host}
                        </span>
                      </div>

                      <p className="text-xs sm:text-sm text-slate-600">{item.detail}</p>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-1 text-[11px] font-mono text-slate-500">
                        <span>Prueba: {item.endpoint}</span>
                        {item.httpStatus ? <span>HTTP {item.httpStatus}</span> : null}
                        {item.latencyMs !== undefined && item.latencyMs !== null ? (
                          <span>Latencia: {item.latencyMs} ms</span>
                        ) : null}
                        {item.upstreamAddr ? (
                          <span className="text-indigo-700 font-semibold">Réplica: {item.upstreamAddr}</span>
                        ) : null}
                        {item.requestId ? (
                          <span className="truncate max-w-xs" title={item.requestId}>
                            Req-ID: {item.requestId}
                          </span>
                        ) : null}
                      </div>

                      {isDown && item.fixHint && (
                        <div className="mt-2 rounded-xl bg-rose-50 border border-rose-200 px-3 py-2 text-xs text-rose-900">
                          <strong>Cómo levantarlo:</strong> {item.fixHint}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="md:self-center shrink-0">{renderStatePill(item.state)}</div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Prueba de Balanceo de Carga entre las 2 instancias del Backend */}
      <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
              <Server className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-extrabold text-base text-slate-900">
                Prueba de Balanceo entre Réplicas (<code className="font-mono text-sm">100.123.155.113:8080</code> y{' '}
                <code className="font-mono text-sm">:8081</code>)
              </h2>
              <p className="text-xs text-slate-600 mt-0.5">
                Envía 6 peticiones seguidas a <code className="font-mono">/api/ping</code> para comprobar si ambas
                instancias del backend están levantadas y recibiendo tráfico desde NGINX.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={runBurstTest}
            disabled={burstRunning}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white text-xs font-bold shadow-xs cursor-pointer shrink-0"
          >
            <Play className="w-3.5 h-3.5 text-teal-400" />
            <span>{burstRunning ? 'Probando réplicas...' : 'Probar Balanceo (6 Pings)'}</span>
          </button>
        </div>

        {burstStats && (
          <div className="flex flex-wrap items-center gap-2 p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs">
            <span className="font-bold text-slate-800">
              Respuestas exitosas: {burstStats.okCount}/{burstStats.total}
            </span>
            <span className="text-slate-400">·</span>
            <span className="text-slate-700">
              Promedio: <strong className="font-mono">{burstStats.avgMs} ms</strong>
            </span>
            {Object.entries(burstStats.counts).map(([addr, count]) => (
              <span
                key={addr}
                className="px-2.5 py-0.5 rounded-full bg-indigo-100 text-indigo-800 font-mono text-[11px] font-bold"
              >
                {addr} → {count} req
              </span>
            ))}
          </div>
        )}

        {burstResults.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2.5 pr-3">#</th>
                  <th className="py-2.5 px-3">Resultado</th>
                  <th className="py-2.5 px-3">Instancia que respondió</th>
                  <th className="py-2.5 px-3">Latencia</th>
                  <th className="py-2.5 px-3">X-Request-ID</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-mono">
                {burstResults.map((r) => (
                  <tr key={r.seq} className="hover:bg-slate-50/80">
                    <td className="py-2.5 pr-3 font-bold text-slate-700">{r.seq}</td>
                    <td className="py-2.5 px-3">
                      <span
                        className={`px-2 py-0.5 rounded-md font-bold ${
                          r.ok ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                        }`}
                      >
                        {r.ok ? `CONECTADO (HTTP ${r.status})` : `FALLÓ (${r.status || 'RED'})`}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-indigo-700 font-bold">{r.upstreamAddr}</td>
                    <td className="py-2.5 px-3 text-slate-700">{r.ms} ms</td>
                    <td className="py-2.5 px-3 text-teal-700">{r.requestId}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
