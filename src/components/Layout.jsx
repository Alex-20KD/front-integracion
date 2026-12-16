import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, Copy, Network, Server, ShieldCheck, Trash2, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { BACKEND_PRESETS } from '../data/catalogs';
import {
  apiRequest,
  clearApiLogs,
  getBackendDisplayLabel,
  getBackendUrl,
  getDefaultBackendUrl,
  getDirectFetchMode,
  setBackendUrl,
  setDirectFetchMode,
  subscribeApiLogs,
} from '../services/api';
import Sidebar from './layout/Sidebar';
import Topbar from './layout/Topbar';

export default function Layout({ children }) {
  const { isAuthenticated, staff, role, doctorId, logout, logoutAll, refreshProfile, loadingProfile } = useAuth();
  const navigate = useNavigate();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeUrl, setActiveUrl] = useState(() => getBackendUrl());
  const [displayLabel, setDisplayLabel] = useState(() => getBackendDisplayLabel());
  const [directMode, setDirectMode] = useState(() => getDirectFetchMode());
  const [showConnModal, setShowConnModal] = useState(false);
  const [customUrlInput, setCustomUrlInput] = useState(() => getBackendUrl() || '/api');
  const [pingTestState, setPingTestState] = useState(null);
  const [quickHealthOk, setQuickHealthOk] = useState(null);

  const [logs, setLogs] = useState([]);
  const [showInspector, setShowInspector] = useState(false);
  const [copiedId, setCopiedId] = useState(null);

  useEffect(() => {
    const unsub = subscribeApiLogs(setLogs);
    const onCfg = () => {
      setActiveUrl(getBackendUrl());
      setDisplayLabel(getBackendDisplayLabel());
      setDirectMode(getDirectFetchMode());
    };
    window.addEventListener('medtriaje:config-changed', onCfg);
    return () => {
      unsub();
      window.removeEventListener('medtriaje:config-changed', onCfg);
    };
  }, []);

  // Sondeo diferido en tiempo ocioso para no competir jamás con el primer render visual
  useEffect(() => {
    let mounted = true;
    const timer = setTimeout(() => {
      apiRequest('/api/ping', { timeoutMs: 4500 })
        .then(() => {
          if (mounted) setQuickHealthOk(true);
        })
        .catch(() => {
          if (mounted) setQuickHealthOk(false);
        });
    }, 1200);

    return () => {
      mounted = false;
      clearTimeout(timer);
    };
  }, [activeUrl]);

  const lastLog = logs[0] || null;
  const effectiveOk = lastLog ? lastLog.ok : quickHealthOk;

  const handleCopyReqId = async (reqId) => {
    try {
      await navigator.clipboard.writeText(reqId);
      setCopiedId(reqId);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // ignore
    }
  };

  const handleApplyBackend = (url) => {
    setBackendUrl(url);
    setCustomUrlInput(url || '/api');
    setPingTestState(null);
  };

  const handleQuickPing = async () => {
    setPingTestState({ loading: true });
    try {
      const res = await apiRequest('/api/ping', { timeoutMs: 5000 });
      const upstreamNote = res.upstreamAddr ? ` · Upstream: ${res.upstreamAddr}` : '';
      setPingTestState({
        ok: true,
        msg: `${res.payload?.message || 'pong'} (${res.durationMs} ms${upstreamNote} · Req-ID: ${res.requestId.slice(0, 8)}...)`,
      });
    } catch (err) {
      setPingTestState({
        ok: false,
        msg: err.message,
      });
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const handleLogoutAll = async () => {
    await logoutAll();
    navigate('/login');
  };

  return (
    <div className="min-h-screen flex bg-[#f3f6f9] text-slate-900">
      {/* Navegación lateral clínica fija */}
      <Sidebar
        role={role}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        effectiveOk={effectiveOk}
        logsCount={logs.length}
        showInspector={showInspector}
        onToggleInspector={() => setShowInspector((v) => !v)}
        onOpenConnModal={() => {
          setCustomUrlInput(activeUrl || '/api');
          setShowConnModal(true);
        }}
      />

      {/* Área principal de trabajo asistencial */}
      <div className="flex-1 flex flex-col min-w-0">
        <Topbar
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          isAuthenticated={isAuthenticated}
          staff={staff}
          role={role}
          doctorId={doctorId}
          loadingProfile={loadingProfile}
          onRefreshProfile={() => refreshProfile()}
          onLogout={handleLogout}
          onLogoutAll={handleLogoutAll}
        />

        <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
          {children}
        </main>

        <footer className="border-t border-slate-200/80 bg-white px-4 sm:px-8 py-3">
          <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-slate-500">
            <span>
              <strong className="text-slate-700">MedTriaje Ecuador</strong> · Módulo de Triaje, Agendamiento y Consulta Externa (Norma MSP Form. 002)
            </span>
            <span className="font-mono text-[11px] text-slate-400">
              Origen API: {displayLabel}
            </span>
          </div>
        </footer>
      </div>

      {/* Panel inferior colapsable de trazabilidad HTTP / X-Request-ID / X-Upstream-Addr */}
      {showInspector && (
        <div className="fixed bottom-0 inset-x-0 lg:left-64 z-40 bg-slate-900 text-slate-100 border-t border-slate-700 shadow-2xl max-h-72 flex flex-col">
          <div className="px-4 py-2.5 bg-slate-950 flex items-center justify-between border-b border-slate-800">
            <div className="flex items-center gap-2 text-xs font-semibold">
              <Network className="w-4 h-4 text-teal-400" />
              <span>Trazabilidad HTTP · X-Request-ID &amp; Balanceo X-Upstream-Addr</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={clearApiLogs}
                className="flex items-center gap-1 text-xs text-slate-400 hover:text-white px-2 py-1 rounded hover:bg-slate-800 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" /> Limpiar
              </button>
              <button
                type="button"
                onClick={() => setShowInspector(false)}
                className="text-slate-400 hover:text-white p-1 rounded hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
          <div className="overflow-y-auto p-3 space-y-1.5 font-mono text-xs">
            {logs.length === 0 ? (
              <p className="text-slate-400 py-6 text-center">
                Sin tráfico HTTP registrado todavía ({displayLabel}).
              </p>
            ) : (
              logs.map((entry) => (
                <div
                  key={entry.id}
                  className="flex flex-wrap items-center gap-2 px-3 py-2 rounded-lg bg-slate-800/90 border border-slate-700/80"
                >
                  <span className="text-slate-400">{entry.timestamp}</span>
                  <span className="px-1.5 py-0.5 rounded bg-slate-700 text-sky-300 font-bold">
                    {entry.method}
                  </span>
                  <span className="text-white font-semibold">{entry.path}</span>
                  <span
                    className={`px-2 py-0.5 rounded font-bold ${
                      entry.ok ? 'bg-emerald-500/20 text-emerald-300' : 'bg-rose-500/20 text-rose-300'
                    }`}
                  >
                    {entry.status === 0 ? 'ERR RED' : `HTTP ${entry.status}`}
                  </span>
                  <span className="text-amber-300">{entry.durationMs} ms</span>
                  {entry.upstreamAddr && (
                    <span className="px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300">
                      Upstream: {entry.upstreamAddr}
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => handleCopyReqId(entry.requestId)}
                    className="inline-flex items-center gap-1 text-teal-300 hover:text-teal-200 bg-teal-950/60 px-2 py-0.5 rounded cursor-pointer"
                    title="Copiar X-Request-ID"
                  >
                    <span className="truncate max-w-[190px]">Req-ID: {entry.requestId}</span>
                    {copiedId === entry.requestId ? (
                      <Check className="w-3 h-3 text-emerald-400 shrink-0" />
                    ) : (
                      <Copy className="w-3 h-3 opacity-75 shrink-0" />
                    )}
                  </button>
                  <span className="text-slate-300 ml-auto truncate max-w-xs font-sans text-xs">
                    {entry.message}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Modal de configuración de Proxy / Nodos Tailscale */}
      {showConnModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/55 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-xl w-full overflow-hidden animate-fade-in">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Server className="w-5 h-5 text-teal-700" />
                <h2 className="font-bold text-slate-900">Parámetros de Red y Proxy NGINX</h2>
              </div>
              <button
                type="button"
                onClick={() => setShowConnModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4 max-h-[80vh] overflow-y-auto">
              <div className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-xl p-3.5 leading-relaxed">
                Origen configurado en <code className="font-mono font-semibold text-slate-800">.env</code>:{' '}
                <code className="font-mono text-teal-700 font-semibold">{getDefaultBackendUrl()}</code>. Todas las
                llamadas a <code className="font-mono">/api</code> viajan por el proxy NGINX conservando balanceo y
                trazabilidad.
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Ruta base de API (<code className="font-mono">/api</code> o URL explícita)
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={customUrlInput}
                    onChange={(e) => setCustomUrlInput(e.target.value)}
                    placeholder="/api o http://100.108.93.56:8088/api"
                    className="flex-1 rounded-xl border border-slate-300 px-3.5 py-2 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-teal-600"
                  />
                  <button
                    type="button"
                    onClick={() => handleApplyBackend(customUrlInput)}
                    className="px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold cursor-pointer"
                  >
                    Guardar
                  </button>
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold text-slate-700 mb-2">Nodos disponibles en Tailscale</p>
                <div className="space-y-2">
                  {BACKEND_PRESETS.map((preset) => {
                    const normalizedPreset =
                      preset.url === '/api' ? '' : preset.url.replace(/\/api$/, '').replace(/\/+$/, '');
                    const selected = activeUrl === normalizedPreset;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => handleApplyBackend(preset.url)}
                        className={`w-full text-left p-3 rounded-xl border transition cursor-pointer ${
                          selected
                            ? 'border-teal-600 bg-teal-50/70'
                            : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-slate-900">{preset.label}</span>
                          <span className="text-xs font-mono px-2 py-0.5 rounded-md bg-white border border-slate-200 text-teal-700">
                            {preset.url}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500 mt-1">{preset.description}</p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-slate-200">
                <div>
                  <p className="text-xs font-semibold text-slate-800">Enrutar mediante Proxy Mismo Origen</p>
                  <p className="text-[11px] text-slate-500">
                    Evita bloqueos CORS y conserva cabeceras X-Upstream-Addr.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={!directMode}
                  onChange={(e) => setDirectFetchMode(!e.target.checked)}
                  className="w-4 h-4 accent-teal-700 cursor-pointer"
                />
              </div>

              {pingTestState && (
                <div
                  className={`p-3 rounded-xl border text-xs font-medium ${
                    pingTestState.loading
                      ? 'bg-slate-50 border-slate-200 text-slate-700'
                      : pingTestState.ok
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                      : 'bg-rose-50 border-rose-200 text-rose-800'
                  }`}
                >
                  {pingTestState.loading ? 'Probando GET /api/ping...' : pingTestState.msg}
                </div>
              )}
            </div>

            <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
              <button
                type="button"
                onClick={() => handleApplyBackend('/api')}
                className="text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
              >
                Restaurar por defecto (/api)
              </button>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleQuickPing}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-xs font-semibold text-slate-800 cursor-pointer"
                >
                  <ShieldCheck className="w-3.5 h-3.5 text-teal-700" />
                  Probar /api/ping
                </button>
                <button
                  type="button"
                  onClick={() => setShowConnModal(false)}
                  className="px-4 py-1.5 rounded-xl bg-slate-900 text-white text-xs font-semibold cursor-pointer"
                >
                  Cerrar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
