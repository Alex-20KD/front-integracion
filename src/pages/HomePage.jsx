import React from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  FileBarChart2,
  FileText,
  HeartPulse,
  LogIn,
  Send,
  ShieldCheck,
  Stethoscope,
  UserCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getRoleLabel } from '../data/catalogs';

const CLINICAL_STAGES = [
  {
    step: 'Etapa 01',
    title: 'Enfermería y Triaje',
    roleKey: 'nurse',
    roleBadge: 'Enfermería',
    to: '/enfermeria',
    icon: HeartPulse,
    accentBg: 'bg-teal-50 text-teal-700 border-teal-200',
    iconBg: 'from-teal-500 to-emerald-600',
    description:
      'Búsqueda rápida de paciente por cédula, toma de signos vitales con validación fisiológica y cálculo automático de IMC.',
    highlights: ['Presión arterial, FC, FR y temperatura', 'Semáforo fisiológico en tiempo real', 'Estado pendiente para cita'],
  },
  {
    step: 'Etapa 02',
    title: 'Recepción y Citas',
    roleKey: 'reception',
    roleBadge: 'Recepción',
    to: '/recepcion',
    icon: CalendarClock,
    accentBg: 'bg-sky-50 text-sky-700 border-sky-200',
    iconBg: 'from-sky-500 to-blue-600',
    description:
      'Asignación de turno médico por especialidad y vinculación automática del último registro de triaje del paciente.',
    highlights: ['Control de disponibilidad horaria', 'Vinculación automática de triaje', 'Filtros por fecha y estado'],
  },
  {
    step: 'Etapa 03',
    title: 'Consulta Médica',
    roleKey: 'doctor',
    roleBadge: 'Médico',
    to: '/medico',
    icon: Stethoscope,
    accentBg: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    iconBg: 'from-indigo-500 to-violet-600',
    description:
      'Atención clínica integral con catálogo CIE-10, antecedentes, prescripción farmacológica, historial y Formulario 002 en PDF.',
    highlights: ['Validación clínica MSP (3ra persona)', 'Catálogo CIE-10 y vademécum', 'Emisión y vista previa PDF 002'],
  },
];

export default function HomePage() {
  const { isAuthenticated, staff, role, doctorId } = useAuth();

  const primaryRouteForRole =
    role === 'nurse'
      ? { to: '/enfermeria', label: 'Ir a Enfermería y Triaje' }
      : role === 'reception'
      ? { to: '/recepcion', label: 'Ir a Recepción y Citas' }
      : role === 'doctor'
      ? { to: '/medico', label: 'Ir a Consulta Médica' }
      : null;

  return (
    <div className="space-y-8">
      {/* Hero institucional clínico limpio */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-teal-900 via-slate-900 to-slate-900 text-white p-7 sm:p-10 shadow-lg border border-teal-800/40">
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-8">
          <div className="space-y-4 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-teal-400/15 border border-teal-300/25 text-teal-200 text-xs font-bold">
              <ShieldCheck className="w-3.5 h-3.5 text-teal-300" />
              <span>Sistema Clínico de Atención Ambulatoria · Estándar MSP Formulario 002</span>
            </div>

            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight leading-tight">
              Gestión Integral de Triaje, Citas y Consulta Médica
            </h1>

            <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
              Plataforma clínica unificada para coordinar el ingreso por enfermería, el agendamiento en recepción y la
              valoración médica con historial clínico y reportes oficiales en PDF.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              {isAuthenticated && primaryRouteForRole ? (
                <Link
                  to={primaryRouteForRole.to}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-teal-400 hover:bg-teal-300 text-slate-950 text-sm font-extrabold shadow-md transition"
                >
                  <span>{primaryRouteForRole.label}</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              ) : (
                <Link
                  to="/login"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-teal-400 hover:bg-teal-300 text-slate-950 text-sm font-extrabold shadow-md transition"
                >
                  <LogIn className="w-4 h-4" />
                  <span>Iniciar Sesión de Personal</span>
                </Link>
              )}

              <Link
                to="/solicitudes"
                className="inline-flex items-center gap-2 px-4 py-3 rounded-2xl bg-white/10 hover:bg-white/15 border border-white/15 text-white text-sm font-bold transition"
              >
                <Send className="w-4 h-4 text-teal-300" />
                <span>Solicitudes y Seguimiento</span>
              </Link>
            </div>
          </div>

          {/* Tarjeta lateral de estado de turno / acceso */}
          <div className="lg:w-80 shrink-0 rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 p-5 space-y-4">
            {isAuthenticated ? (
              <>
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-2xl bg-teal-400/20 border border-teal-300/30 flex items-center justify-center text-teal-200">
                    <UserCheck className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[11px] uppercase tracking-wider text-teal-300 font-bold">Turno Clínico Activo</p>
                    <p className="font-extrabold text-base text-white truncate">{staff?.name || 'Personal'}</p>
                    <p className="text-xs text-slate-300 truncate">{staff?.email}</p>
                  </div>
                </div>
                <div className="flex items-center justify-between text-xs bg-slate-950/40 rounded-xl px-3.5 py-2.5 border border-white/10">
                  <span className="text-slate-300">Rol autorizado</span>
                  <span className="font-extrabold text-teal-300 uppercase">
                    {getRoleLabel(role)}
                    {doctorId ? ` · #${doctorId}` : ''}
                  </span>
                </div>
                <Link
                  to="/login"
                  className="block text-center text-xs font-semibold text-teal-200 hover:text-white underline underline-offset-4"
                >
                  Cambiar cuenta o rol clínico
                </Link>
              </>
            ) : (
              <>
                <div className="space-y-1">
                  <p className="text-xs uppercase tracking-wider text-teal-300 font-bold">Control de Acceso por Rol</p>
                  <p className="text-sm font-bold text-white">Autenticación Segura para Personal</p>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Ingresa con tus credenciales de Enfermería, Recepción o Médico para habilitar los módulos clínicos
                    protegidos.
                  </p>
                </div>
                <Link
                  to="/login"
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white text-slate-900 hover:bg-slate-100 text-xs font-extrabold transition"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  <span>Acceder al Portal</span>
                </Link>
              </>
            )}

            <div className="pt-3 border-t border-white/10 flex items-center justify-between text-[11px] text-slate-300">
              <span>¿Verificar servidores y red?</span>
              <Link
                to="/health-check"
                className="inline-flex items-center gap-1 font-bold text-teal-300 hover:text-teal-200"
              >
                <Activity className="w-3.5 h-3.5" />
                <span>Abrir Health Check</span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Circuito Clínico Principal (3 Etapas) */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2">
          <div>
            <span className="text-xs font-extrabold uppercase tracking-wider text-teal-700">
              Flujo Operativo de Atención
            </span>
            <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 mt-0.5">
              Módulos Clínicos del Sistema
            </h2>
          </div>
          <p className="text-xs text-slate-500">
            Selecciona el área correspondiente a tu función dentro de la unidad médica.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {CLINICAL_STAGES.map((stage) => {
            const Icon = stage.icon;
            const isMyRole = role === stage.roleKey;
            return (
              <Link
                key={stage.to}
                to={stage.to}
                className={`group rounded-3xl bg-white p-6 border transition flex flex-col justify-between gap-5 shadow-2xs hover:shadow-md ${
                  isMyRole
                    ? 'border-teal-500 ring-2 ring-teal-500/20'
                    : 'border-slate-200 hover:border-teal-300'
                }`}
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div
                      className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${stage.iconBg} text-white flex items-center justify-center shadow-sm group-hover:scale-105 transition`}
                    >
                      <Icon className="w-6 h-6" />
                    </div>
                    <div className="flex items-center gap-1.5">
                      {isMyRole && (
                        <span className="text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                          Tu área activa
                        </span>
                      )}
                      <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${stage.accentBg}`}>
                        {stage.step} · {stage.roleBadge}
                      </span>
                    </div>
                  </div>

                  <div>
                    <h3 className="text-lg font-extrabold text-slate-900 group-hover:text-teal-700 transition">
                      {stage.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-600 mt-1.5 leading-relaxed">{stage.description}</p>
                  </div>

                  <ul className="space-y-1.5 pt-1">
                    {stage.highlights.map((item, idx) => (
                      <li key={idx} className="flex items-center gap-2 text-xs text-slate-700">
                        <CheckCircle2 className="w-3.5 h-3.5 text-teal-600 shrink-0" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-xs font-extrabold text-teal-700">
                  <span>Abrir módulo de {stage.roleBadge}</span>
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition" />
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Servicios adicionales y diagnóstico separado */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <Link
          to="/solicitudes"
          className="group bg-white rounded-3xl border border-slate-200 hover:border-teal-300 p-5 shadow-2xs hover:shadow-sm transition flex items-start gap-4"
        >
          <div className="w-10 h-10 rounded-2xl bg-teal-50 text-teal-700 flex items-center justify-center shrink-0">
            <ClipboardCheck className="w-5 h-5" />
          </div>
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <h3 className="font-extrabold text-sm text-slate-900 group-hover:text-teal-700">
                Solicitudes y Seguimiento
              </h3>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700">
                Público
              </span>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Emite solicitudes clínicas y consulta su estado de auditoría y notificación mediante código de seguimiento.
            </p>
          </div>
        </Link>

        <Link
          to="/reportes"
          className="group bg-white rounded-3xl border border-slate-200 hover:border-teal-300 p-5 shadow-2xs hover:shadow-sm transition flex items-start gap-4"
        >
          <div className="w-10 h-10 rounded-2xl bg-sky-50 text-sky-700 flex items-center justify-center shrink-0">
            <FileBarChart2 className="w-5 h-5" />
          </div>
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <h3 className="font-extrabold text-sm text-slate-900 group-hover:text-teal-700">
                Reportes y Formulario 002
              </h3>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-sky-50 text-sky-700">
                Médico / Rec.
              </span>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Consulta reportes operativos y accede a la descarga de expedientes clínicos PDF desde almacenamiento seguro.
            </p>
          </div>
        </Link>

        <Link
          to="/health-check"
          className="group bg-slate-900 hover:bg-slate-800 text-white rounded-3xl border border-slate-800 p-5 shadow-2xs hover:shadow-sm transition flex items-start gap-4"
        >
          <div className="w-10 h-10 rounded-2xl bg-teal-500/20 text-teal-300 flex items-center justify-center shrink-0">
            <Activity className="w-5 h-5" />
          </div>
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <h3 className="font-extrabold text-sm text-white group-hover:text-teal-300 transition">
                Health Check de Conexiones
              </h3>
              <FileText className="w-3.5 h-3.5 text-slate-400 ml-auto" />
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              Página dedicada para verificar qué servidores (Proxy NGINX, API Laravel, MySQL y Storage) están levantados.
            </p>
          </div>
        </Link>
      </section>
    </div>
  );
}
