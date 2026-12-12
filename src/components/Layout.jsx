import React, { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  Activity,
  CalendarClock,
  Check,
  ClipboardPlus,
  Copy,
  FileBarChart2,
  HeartPulse,
  Home,
  LogIn,
  LogOut,
  Network,
  RefreshCw,
  Send,
  Server,
  ShieldCheck,
  Stethoscope,
  Terminal,
  Trash2,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { BACKEND_PRESETS, getRoleLabel } from '../data/catalogs';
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

export default function Layout({ children }) {
  const { isAuthenticated, staff, role, doctorId, logout, logoutAll, refreshProfile, loadingProfile } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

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

  // Sondeo silencioso ligero al iniciar para iluminar el indicador del botón Health Check
  useEffect(() => {
    let mounted = true;
    apiRequest('/api/ping')
      .then(() => {
        if (mounted) setQuickHealthOk(true);
      })
      .catch(() => {
        if (mounted) setQuickHealthOk(false);
      });
    return () => {
      mounted = false;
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
      const res = await apiRequest('/api/ping');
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

  const navItems = [
    {
      to: '/',
      end: true,
      label: 'Inicio',
      icon: Home,
      badge: null,
      allowed: true,
    },
    {
      to: '/enfermeria',
      label: '1. Enfermería (Triaje)',
      icon: HeartPulse,
      badge: 'nurse',
      allowed: role === 'nurse',
    },
    {
      to: '/recepcion',
      label: '2. Recepción (Citas)',
      icon: CalendarClock,
      badge: 'reception',
      allowed: role === 'reception',
    },
    {
      to: '/medico',
      label: '3. Consulta Médica',
      icon: Stethoscope,
      badge: 'doctor',
      allowed: role === 'doctor',
    },
    {
      to: '/solicitudes',
      label: 'Solicitudes',
      icon: Send,
      badge: 'Público',
      allowed: true,
    },
    {
      to: '/reportes',
      label: 'Reportes',
      icon: FileBarChart2,
      badge: 'doc / rec',
      allowed: role === 'doctor' || role === 'reception',
    },
  ];

  const isOnHealthPage = location.pathname === '/health-check';

  return (
    <div className="min-h-screen flex flex-col text-slate-900">
      {/* Barra superior institucional limpia */}
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-slate-200/90 shadow-2xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link to="/" className="flex items-center gap-3 group">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-teal-500 to-teal-700 text-white flex items-center justify-center shadow-sm group-hover:shadow-md group-hover:scale-[1.02] transition">
                <ClipboardPlus className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-extrabold text-slate-900 tracking-tight text-base">MedTriaje</span>
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-teal-50 text-teal-700 border border-teal-200">
                    Portal Clínico
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 hidden sm:block">
                  Triaje, Agendamiento y Consulta Médica · MSP Ecuador
                </p>
              </div>
            </Link>
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5">
            {/* Acceso dedicado a la página de Health Check de Conexiones */}
            <Link
              to="/health-check"
              className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-bold transition ${
                isOnHealthPage
                  ? 'bg-teal-600 text-white border-teal-600 shadow-xs'
                  : 'bg-slate-50 hover:bg-teal-50/70 text-slate-700 hover:text-teal-800 border-slate-200 hover:border-teal-300'
              }`}
              title="Abrir página dedicada de Health Check para verificar qué conexiones están levantadas"
            >
              <span
                className={`w-2 h-2 rounded-full shrink-0 ${
                  isOnHealthPage
                    ? 'bg-white'
                    : effectiveOk === null
                    ? 'bg-slate-400'
                    : effectiveOk
                    ? 'bg-emerald-500 animate-pulse'
                    : 'bg-rose-500'
                }`}
              />
              <Activity className="w-3.5 h-3.5 shrink-0" />
              <span>Health Check</span>
            </Link>

            {/* Botón compacto de configuración de origen API */}
            <button
              type="button"
              onClick={() => {
                setCustomUrlInput(activeUrl || '/api');
                setShowConnModal(true);
              }}
              className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-600 transition cursor-pointer"
              title={`Origen API activo: ${displayLabel}`}
            >
              <Server className="w-3.5 h-3.5 text-teal-600 shrink-0" />
              <span className="hidden lg:inline font-mono text-[11px] truncate max-w-[150px]">{displayLabel}</span>
            </button>

            {/* Botón Inspector HTTP / X-Request-ID */}
            <button
              type="button"
              onClick={() => setShowInspector((v) => !v)}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-xs font-semibold transition cursor-pointer ${
                showInspector
                  ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
              title="Ver trazabilidad HTTP, X-Request-ID y X-Upstream-Addr"
            >
              <Terminal className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Trazas</span>
              <span
                className={`px-1.5 py-0.5 rounded-full text-[10px] font-mono ${
                  showInspector ? 'bg-teal-500/25 text-teal-300' : 'bg-teal-50 text-teal-700'
                }`}
              >
                {logs.length}
              </span>
            </button>

            {/* Estado de sesión Sanctum */}
            {isAuthenticated ? (
              <div className="flex items-center gap-2 pl-2 border-l border-slate-200">
                <div className="hidden lg:block text-right">
                  <div className="text-xs font-bold text-slate-800 flex items-center justify-end gap-1.5">
                    <span>{staff?.name || 'Personal autenticado'}</span>
                    <span className="px-2 py-0.5 text-[10px] rounded-full bg-teal-100 text-teal-800 uppercase font-extrabold">
                      {getRoleLabel(role)}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 font-mono">
                    {staff?.email || 'Token Sanctum activo'}
                    {doctorId ? ` · Doc #${doctorId}` : ''}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => refreshProfile()}
                  disabled={loadingProfile}
                  className="p-1.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 transition cursor-pointer"
                  title="Refrescar perfil (GET /api/auth/me)"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loadingProfile ? 'animate-spin' : ''}`} />
                </button>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-semibold transition cursor-pointer"
                  title="Cerrar sesión actual (POST /api/auth/logout)"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Salir</span>
                </button>
              </div>
            ) : (
              <Link
                to="/login"
                className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-teal-600 to-teal-700 hover:from-teal-700 hover:to-teal-800 text-white text-xs font-bold shadow-xs transition"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Iniciar Sesión</span>
              </Link>
            )}
          </div>
        </div>

        {/* Barra de navegación de módulos clínicos */}
        <div className="bg-slate-50/85 border-t border-slate-200/75">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 flex items-center gap-1.5 overflow-x-auto py-2">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isPublic = item.badge === 'Público';
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition ${
                      isActive
                        ? 'bg-slate-900 text-white shadow-xs'
                        : item.allowed
                        ? 'text-slate-700 hover:bg-white hover:shadow-2xs'
                        : 'text-slate-400 hover:bg-white/60 hover:text-slate-600'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <Icon className={`w-3.5 h-3.5 shrink-0 ${isActive ? 'text-teal-400' : ''}`} />
                      <span>{item.label}</span>
                      {item.badge && (
                        <span
                          className={`text-[10px] px-1.5 py-0.5 rounded-md font-mono ${
                            isActive
                              ? 'bg-white/15 text-teal-200'
                              : isPublic
                              ? 'bg-emerald-500/15 text-emerald-700'
                              : item.allowed
                              ? 'bg-teal-500/15 text-teal-800'
                              : 'bg-slate-200/80 text-slate-500'
                          }`}
                        >
                          {item.badge}
                        </span>
                      )}
                    </>
                  )}
                </NavLink>
              );
            })}

            {isAuthenticated && (
              <button
                type="button"
                onClick={handleLogoutAll}
                className="ml-auto text-[11px] font-medium text-slate-500 hover:text-rose-600 whitespace-nowrap px-2.5 py-1 rounded-lg hover:bg-rose-50 transition cursor-pointer"
                title="Revocar todos los tokens en todos los dispositivos (POST /api/auth/logout-all)"
              >
                Revocar todas las sesiones
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Contenido principal */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 animate-fade-in">{children}</main>

      {/* Pie de página limpio con acceso discreto al Health Check */}
      <footer className="border-t border-slate-200/80 bg-white/70 mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3.5 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-slate-500">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-slate-700">MedTriaje · Sistema Clínico Ambulatorio</span>
            <span>·</span>
            <span>Estándar MSP Ecuador (Formulario 002)</span>
          </div>
          <div className="flex items-center gap-3">
            <Link to="/health-check" className="font-semibold text-teal-700 hover:text-teal-800 flex items-center gap-1">
              <Activity className="w-3.5 h-3.5" />
              <span>Estado de Conexiones (Health Check)</span>
            </Link>
            <button
              type="button"
              onClick={() => setShowConnModal(true)}
              className="text-slate-500 hover:text-slate-800 underline underline-offset-2 cursor-pointer sm:hidden"
            >
              Configurar API
            </button>
          </div>
        </div>
      </footer>

      {/* Panel inferior colapsable de trazabilidad HTTP / X-Request-ID / X-Upstream-Addr */}
      {showInspector && (
        <div className="fixed bottom-0 inset-x-0 z-40 bg-slate-900 text-slate-100 border-t border-slate-700 shadow-2xl max-h-80 flex flex-col">
          <div className="px-4 py-2.5 bg-slate-950 flex items-center justify-between border-b border-slate-800">
            <div className="flex items-center gap-2 text-xs font-semibold">
              <Network className="w-4 h-4 text-teal-400" />
              <span>Inspector de Telemetría HTTP en Vivo · X-Request-ID &amp; X-Upstream-Addr</span>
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
                Aún no se han registrado peticiones hacia {displayLabel}.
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
                      entry.ok
                        ? 'bg-emerald-500/20 text-emerald-300'
                        : 'bg-rose-500/20 text-rose-300'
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
                    title="Copiar X-Request-ID al portapapeles"
                  >
                    <span className="truncate max-w-[210px]">Req-ID: {entry.requestId}</span>
                    {copiedId === entry.requestId ? (
                      <Check className="w-3 h-3 text-emerald-400 shrink-0" />
                    ) : (
                      <Copy className="w-3 h-3 opacity-75 shrink-0" />
                    )}
                  </button>
                  <span className="text-slate-300 ml-auto truncate max-w-sm font-sans text-xs">
                    {entry.message}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Modal de configuración de URL del Proxy / Nodos Tailscale */}
      {showConnModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-xl w-full overflow-hidden animate-fade-in">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Server className="w-5 h-5 text-teal-600" />
                <h2 className="font-bold text-slate-900">Enrutamiento Tailscale &amp; Proxy NGINX (:8088)</h2>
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
                Valor predeterminado (<code className="font-mono font-semibold text-slate-800">frontend/.env</code>):{' '}
                <code className="font-mono text-teal-700 font-semibold">{getDefaultBackendUrl()}</code>. Al acceder por{' '}
                <code className="font-mono">http://100.108.93.56:8088</code> o{' '}
                <code className="font-mono">http://localhost:8088</code>, NGINX unifica Frontend y{' '}
                <code className="font-mono">/api</code> bajo el mismo origen.
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  VITE_API_BASE_URL activa (<code className="font-mono">/api</code> o URL explícita)
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={customUrlInput}
                    onChange={(e) => setCustomUrlInput(e.target.value)}
                    placeholder="/api o http://100.108.93.56:8088/api"
                    className="flex-1 rounded-xl border border-slate-300 px-3.5 py-2 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                  <button
                    type="button"
                    onClick={() => handleApplyBackend(customUrlInput)}
                    className="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold cursor-pointer"
                  >
                    Aplicar
                  </button>
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold text-slate-700 mb-2">Nodos de nuestra Red Tailscale</p>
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
                            ? 'border-teal-600 bg-teal-50/70 ring-1 ring-teal-500/30'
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
                  <p className="text-xs font-semibold text-slate-800">Enrutar por Proxy Mismo Origen (Recomendado)</p>
                  <p className="text-[11px] text-slate-500">
                    Evita bloqueos CORS y conserva X-Request-ID / X-Upstream-Addr.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={!directMode}
                  onChange={(e) => setDirectFetchMode(!e.target.checked)}
                  className="w-4 h-4 accent-teal-600 cursor-pointer"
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
                Restaurar Mismo Origen (/api)
              </button>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleQuickPing}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-xs font-semibold text-slate-800 cursor-pointer"
                >
                  <ShieldCheck className="w-3.5 h-3.5 text-teal-600" />
                  Probar /api/ping
                </button>
                <button
                  type="button"
                  onClick={() => setShowConnModal(false)}
                  className="px-4 py-1.5 rounded-xl bg-slate-900 text-white text-xs font-semibold cursor-pointer"
                >
                  Listo
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
