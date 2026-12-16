import React, { useMemo } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Calendar, LogIn, LogOut, Menu, RefreshCw } from 'lucide-react';
import { getRoleLabel } from '../../data/catalogs';
import { prefetchRoute } from '../../routes/prefetch';

const ROUTE_TITLES = {
  '/': { area: 'Dirección Asistencial', title: 'Tablero Clínico Ambulatorio' },
  '/enfermeria': { area: 'Estación 01 · Enfermería', title: 'Admisión de Triaje y Signos Vitales' },
  '/recepcion': { area: 'Estación 02 · Admisión', title: 'Agendamiento de Consulta Externa' },
  '/medico': { area: 'Estación 03 · Consultorio Médico', title: 'Historia Clínica · Formulario 002 MSP' },
  '/solicitudes': { area: 'Coordinación Clínica', title: 'Interconsultas y Trazabilidad' },
  '/reportes': { area: 'Estadística Médica', title: 'Reportes Operativos de Consulta' },
  '/health-check': { area: 'Soporte de Infraestructura', title: 'Health Check de Nodos y Servicios' },
  '/login': { area: 'Control de Personal', title: 'Credenciales de Turno Clínico' },
};

export default function Topbar({
  onOpenMobileMenu,
  isAuthenticated,
  staff,
  role,
  doctorId,
  loadingProfile,
  onRefreshProfile,
  onLogout,
  onLogoutAll,
}) {
  const location = useLocation();
  const currentMeta = ROUTE_TITLES[location.pathname] || ROUTE_TITLES['/'];

  const todayLabel = useMemo(() => {
    return new Date().toLocaleDateString('es-EC', {
      weekday: 'short',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  }, []);

  const initials = useMemo(() => {
    const base = staff?.name || getRoleLabel(role) || 'MT';
    return base
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase())
      .join('');
  }, [staff?.name, role]);

  return (
    <header className="sticky top-0 z-20 h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-3">
      {/* Izquierda: botón menú móvil + área clínica activa */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="lg:hidden p-2 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 cursor-pointer"
          aria-label="Abrir menú clínico"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="min-w-0">
          <p className="text-[11px] font-bold uppercase tracking-wider text-teal-700 truncate">
            {currentMeta.area}
          </p>
          <h2 className="text-sm sm:text-base font-extrabold text-slate-900 truncate">
            {currentMeta.title}
          </h2>
        </div>
      </div>

      {/* Derecha: fecha institucional + credencial del profesional en turno */}
      <div className="flex items-center gap-2.5 shrink-0">
        <div className="hidden xl:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-medium text-slate-600 capitalize">
          <Calendar className="w-3.5 h-3.5 text-teal-700" />
          <span>{todayLabel}</span>
        </div>

        {isAuthenticated ? (
          <div className="flex items-center gap-2 pl-1">
            <div className="flex items-center gap-2.5 px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200">
              <div className="w-8 h-8 rounded-lg bg-teal-700 text-white font-extrabold text-xs flex items-center justify-center shrink-0">
                {initials}
              </div>
              <div className="hidden sm:block text-left">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-bold text-slate-900 max-w-[150px] truncate">
                    {staff?.name || 'Personal en turno'}
                  </span>
                  <span className="px-1.5 py-0.5 text-[10px] rounded bg-teal-100 text-teal-800 font-extrabold uppercase">
                    {getRoleLabel(role)}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-[11px] text-slate-500">
                  <span className="font-mono truncate max-w-[160px]">{staff?.email}</span>
                  {doctorId && <span className="font-mono text-teal-700">· Cód. #{doctorId}</span>}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={onRefreshProfile}
              disabled={loadingProfile}
              className="p-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 transition cursor-pointer"
              title="Sincronizar credencial de turno (GET /api/auth/me)"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingProfile ? 'animate-spin' : ''}`} />
            </button>

            <button
              type="button"
              onClick={onLogout}
              onContextMenu={(e) => {
                e.preventDefault();
                onLogoutAll();
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold transition cursor-pointer"
              title="Finalizar turno actual (clic derecho para cerrar en todos los equipos)"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Cerrar Turno</span>
            </button>
          </div>
        ) : (
          <Link
            to="/login"
            onMouseEnter={() => prefetchRoute('/login')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold shadow-xs transition"
          >
            <LogIn className="w-3.5 h-3.5" />
            <span>Iniciar Turno</span>
          </Link>
        )}
      </div>
    </header>
  );
}
