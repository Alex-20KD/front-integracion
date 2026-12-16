import React from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import {
  Activity,
  CalendarClock,
  FileBarChart2,
  HeartPulse,
  LayoutDashboard,
  Send,
  Server,
  Stethoscope,
  Terminal,
  X,
} from 'lucide-react';
import { prefetchRoute } from '../../routes/prefetch';

const CLINICAL_FLOW_ITEMS = [
  {
    to: '/',
    end: true,
    label: 'Tablero Clínico',
    sub: 'Vista general de unidad',
    icon: LayoutDashboard,
    roleReq: null,
  },
  {
    to: '/enfermeria',
    label: '01 · Triaje y Signos',
    sub: 'Estación de Enfermería',
    icon: HeartPulse,
    roleReq: 'nurse',
  },
  {
    to: '/recepcion',
    label: '02 · Admisión y Citas',
    sub: 'Agendamiento ambulatorio',
    icon: CalendarClock,
    roleReq: 'reception',
  },
  {
    to: '/medico',
    label: '03 · Consulta Externa',
    sub: 'Historia Clínica · Form. 002',
    icon: Stethoscope,
    roleReq: 'doctor',
  },
];

const MANAGEMENT_ITEMS = [
  {
    to: '/solicitudes',
    label: 'Interconsultas',
    sub: 'Solicitudes y auditoría',
    icon: Send,
    roleReq: null,
  },
  {
    to: '/reportes',
    label: 'Reportes Clínicos',
    sub: 'Consolidado asistencial',
    icon: FileBarChart2,
    roleReq: 'doctor_or_reception',
  },
];

function isRoleMatch(role, roleReq) {
  if (!roleReq) return true;
  if (roleReq === 'doctor_or_reception') return role === 'doctor' || role === 'reception';
  return role === roleReq;
}

export default function Sidebar({
  role,
  mobileOpen,
  onCloseMobile,
  effectiveOk,
  logsCount,
  showInspector,
  onToggleInspector,
  onOpenConnModal,
}) {
  const location = useLocation();
  const isHealthActive = location.pathname === '/health-check';

  const renderLink = (item) => {
    const Icon = item.icon;
    const allowed = isRoleMatch(role, item.roleReq);

    return (
      <NavLink
        key={item.to}
        to={item.to}
        end={item.end}
        onMouseEnter={() => prefetchRoute(item.to)}
        onFocus={() => prefetchRoute(item.to)}
        onClick={onCloseMobile}
        className={({ isActive }) =>
          `group flex items-center gap-3 px-3 py-2.5 rounded-xl transition ${
            isActive
              ? 'bg-teal-600 text-white shadow-xs'
              : allowed
              ? 'text-slate-300 hover:bg-slate-800/90 hover:text-white'
              : 'text-slate-400/75 hover:bg-slate-800/60 hover:text-slate-200'
          }`
        }
      >
        {({ isActive }) => (
          <>
            <div
              className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 transition ${
                isActive
                  ? 'bg-white/15 text-white'
                  : 'bg-slate-800 text-teal-400 group-hover:bg-slate-700'
              }`}
            >
              <Icon className="w-4 h-4" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-1.5">
                <span className="text-xs font-bold truncate">{item.label}</span>
                {item.roleReq && role && allowed && (
                  <span
                    className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                      isActive ? 'bg-white' : 'bg-emerald-400'
                    }`}
                    title="Habilitado para tu turno actual"
                  />
                )}
              </div>
              <p
                className={`text-[11px] truncate ${
                  isActive ? 'text-teal-100' : 'text-slate-400 group-hover:text-slate-300'
                }`}
              >
                {item.sub}
              </p>
            </div>
          </>
        )}
      </NavLink>
    );
  };

  const sidebarContent = (
    <aside className="w-64 bg-slate-900 text-slate-100 flex flex-col h-full border-r border-slate-800 select-none">
      {/* Micro-franja institucional tricolor Ecuador (2.5px) */}
      <div className="h-1 w-full flex shrink-0">
        <div className="w-1/2 bg-amber-400" />
        <div className="w-1/4 bg-blue-600" />
        <div className="w-1/4 bg-red-600" />
      </div>

      {/* Marca clínica institucional */}
      <div className="px-4 py-4 border-b border-slate-800 flex items-center justify-between gap-2">
        <Link to="/" onClick={onCloseMobile} className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-teal-600 flex items-center justify-center shadow-sm shrink-0">
            {/* Emblema médico vectorial limpio */}
            <svg viewBox="0 0 24 24" className="w-5 h-5 text-white" fill="none" stroke="currentColor" strokeWidth="2.2">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16M4 12h16" />
            </svg>
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="font-extrabold text-sm tracking-tight text-white">MedTriaje</span>
              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-teal-500/20 text-teal-300 border border-teal-500/30">
                EC
              </span>
            </div>
            <p className="text-[11px] text-slate-400 truncate">Clínica de Consulta Externa</p>
          </div>
        </Link>

        {mobileOpen && (
          <button
            type="button"
            onClick={onCloseMobile}
            className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
            aria-label="Cerrar menú"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Navegación principal */}
      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
        <div className="space-y-1">
          <p className="px-3 text-[10px] font-extrabold uppercase tracking-wider text-slate-400 mb-2">
            Flujo Asistencial MSP
          </p>
          {CLINICAL_FLOW_ITEMS.map(renderLink)}
        </div>

        <div className="space-y-1">
          <p className="px-3 text-[10px] font-extrabold uppercase tracking-wider text-slate-400 mb-2">
            Gestión y Derivación
          </p>
          {MANAGEMENT_ITEMS.map(renderLink)}
        </div>
      </div>

      {/* Bloque inferior discreto de conectividad y soporte técnico */}
      <div className="p-3 border-t border-slate-800 bg-slate-950/60 space-y-2">
        <Link
          to="/health-check"
          onMouseEnter={() => prefetchRoute('/health-check')}
          onClick={onCloseMobile}
          className={`flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold transition ${
            isHealthActive
              ? 'bg-teal-600 text-white'
              : 'bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800'
          }`}
        >
          <span className="flex items-center gap-2">
            <Activity className="w-3.5 h-3.5 text-teal-400" />
            <span>Estado de Conexiones</span>
          </span>
          <span
            className={`w-2 h-2 rounded-full ${
              effectiveOk === null
                ? 'bg-slate-500'
                : effectiveOk
                ? 'bg-emerald-400'
                : 'bg-rose-500'
            }`}
            title={
              effectiveOk === null
                ? 'Estado pendiente de verificación'
                : effectiveOk
                ? 'Servicios respondiendo'
                : 'Verificar conexión en Health Check'
            }
          />
        </Link>

        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={() => {
              onCloseMobile();
              onOpenConnModal();
            }}
            className="flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-[11px] font-medium text-slate-300 cursor-pointer"
          >
            <Server className="w-3 h-3 text-teal-400" />
            <span>Red / Proxy</span>
          </button>

          <button
            type="button"
            onClick={onToggleInspector}
            className={`flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-[11px] font-medium cursor-pointer ${
              showInspector
                ? 'bg-teal-500/20 border-teal-500/40 text-teal-200'
                : 'bg-slate-900 hover:bg-slate-800 border-slate-800 text-slate-300'
            }`}
          >
            <Terminal className="w-3 h-3 text-teal-400" />
            <span>Trazas ({logsCount})</span>
          </button>
        </div>
      </div>
    </aside>
  );

  return (
    <>
      {/* Sidebar fijo en escritorio */}
      <div className="hidden lg:block w-64 shrink-0">
        <div className="fixed inset-y-0 left-0 w-64 z-30">{sidebarContent}</div>
      </div>

      {/* Drawer deslizable en móvil / tablet */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/60"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 w-64 max-w-[82vw] h-full">{sidebarContent}</div>
        </div>
      )}
    </>
  );
}
