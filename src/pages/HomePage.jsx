import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  FileBarChart2,
  HeartPulse,
  LogIn,
  ShieldCheck,
  Stethoscope,
  UserCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getRoleLabel } from '../data/catalogs';
import { prefetchRoute } from '../routes/prefetch';

const CLINICAL_STAGES = [
  {
    step: 'Estación 01',
    title: 'Triaje y Signos Vitales',
    roleKey: 'nurse',
    roleBadge: 'Enfermería',
    to: '/enfermeria',
    icon: HeartPulse,
    topBorder: 'border-t-teal-600',
    iconBox: 'bg-teal-50 text-teal-700 border-teal-200',
    description:
      'Identificación del paciente por cédula, valoración antropométrica (peso, talla, IMC) y control de signos vitales previo a la consulta.',
    items: ['Presión arterial, pulso y temperatura', 'Clasificación fisiológica inmediata', 'Disponible en cola para admisión'],
  },
  {
    step: 'Estación 02',
    title: 'Admisión y Agendamiento',
    roleKey: 'reception',
    roleBadge: 'Admisión',
    to: '/recepcion',
    icon: CalendarClock,
    topBorder: 'border-t-sky-600',
    iconBox: 'bg-sky-50 text-sky-700 border-sky-200',
    description:
      'Asignación de consultorio y médico especialista según disponibilidad horaria del día, vinculando el registro de triaje.',
    items: ['Asignación por especialidad médica', 'Enlace automático de signos vitales', 'Control de agenda diaria'],
  },
  {
    step: 'Estación 03',
    title: 'Consulta Externa (Form. 002)',
    roleKey: 'doctor',
    roleBadge: 'Médico Tratante',
    to: '/medico',
    icon: Stethoscope,
    topBorder: 'border-t-indigo-600',
    iconBox: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    description:
      'Registro de anamnesis, examen físico, codificación diagnóstica CIE-10, receta médica DCI y emisión del Formulario 002 MSP.',
    items: ['Redacción clínica normativa MSP', 'Codificación CIE-10 y vademécum DCI', 'Expediente e impresión PDF 002'],
  },
];

const VITAL_REFERENCES = [
  { label: 'Presión Arterial', range: '90/60 – 120/80 mmHg', note: 'Adulto normotenso' },
  { label: 'Frecuencia Cardíaca', range: '60 – 100 lpm', note: 'En reposo' },
  { label: 'Frec. Respiratoria', range: '12 – 20 rpm', note: 'Eupnea adulto' },
  { label: 'Temperatura Corporal', range: '36.1 – 37.2 °C', note: 'Afebril' },
  { label: 'IMC Nutricional', range: '18.5 – 24.9 kg/m²', note: 'Normopeso OMS/MSP' },
];

export default function HomePage() {
  const { isAuthenticated, staff, role, doctorId } = useAuth();

  const primaryAction =
    role === 'nurse'
      ? { to: '/enfermeria', label: 'Abrir Estación de Triaje' }
      : role === 'reception'
      ? { to: '/recepcion', label: 'Abrir Admisión y Citas' }
      : role === 'doctor'
      ? { to: '/medico', label: 'Abrir Consultorio Médico' }
      : null;

  return (
    <div className="space-y-6">
      {/* Cabecera clínica institucional luminosa y profesional */}
      <section className="clinical-panel p-6 sm:p-8 border-l-4 border-l-teal-700">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-md bg-teal-50 border border-teal-200 text-teal-800 text-xs font-bold">
              <ShieldCheck className="w-3.5 h-3.5 text-teal-700" />
              <span>Unidad de Atención Ambulatoria · Normativa SNS-MSP Ecuador (HCU Form. 002)</span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight leading-snug">
              Sistema Clínico de Triaje, Admisión y Consulta Externa
            </h1>

            <p className="text-sm text-slate-600 leading-relaxed">
              Gestione de forma ordenada el circuito asistencial del paciente desde su ingreso en enfermería hasta el
              cierre de la historia clínica y emisión del respaldo documental médico.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              {isAuthenticated && primaryAction ? (
                <Link
                  to={primaryAction.to}
                  onMouseEnter={() => prefetchRoute(primaryAction.to)}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-bold shadow-xs transition"
                >
                  <span>{primaryAction.label}</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              ) : (
                <Link
                  to="/login"
                  onMouseEnter={() => prefetchRoute('/login')}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-bold shadow-xs transition"
                >
                  <LogIn className="w-4 h-4" />
                  <span>Iniciar Turno Asistencial</span>
                </Link>
              )}

              <Link
                to="/solicitudes"
                onMouseEnter={() => prefetchRoute('/solicitudes')}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200/80 text-slate-800 text-sm font-semibold transition"
              >
                <ClipboardCheck className="w-4 h-4 text-teal-700" />
                <span>Interconsultas y Solicitudes</span>
              </Link>
            </div>
          </div>

          {/* Ficha de turno del profesional */}
          <div className="lg:w-80 shrink-0 rounded-2xl bg-slate-50 border border-slate-200 p-5 space-y-3">
            {isAuthenticated ? (
              <>
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-teal-700 text-white flex items-center justify-center shrink-0">
                    <UserCheck className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-teal-700">Profesional en Turno</p>
                    <p className="text-sm font-extrabold text-slate-900 truncate">{staff?.name || 'Personal Clínico'}</p>
                    <p className="text-xs text-slate-500 truncate">{staff?.email}</p>
                  </div>
                </div>
                <div className="flex items-center justify-between text-xs bg-white rounded-xl px-3 py-2 border border-slate-200">
                  <span className="text-slate-500 font-medium">Perfil habilitado</span>
                  <span className="font-bold text-teal-800">
                    {getRoleLabel(role)}
                    {doctorId ? ` · #${doctorId}` : ''}
                  </span>
                </div>
                <Link
                  to="/login"
                  onMouseEnter={() => prefetchRoute('/login')}
                  className="block text-center text-xs font-semibold text-teal-700 hover:text-teal-900"
                >
                  Cambiar usuario de turno →
                </Link>
              </>
            ) : (
              <>
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Estado de Turno</p>
                <p className="text-sm font-bold text-slate-900">Sin sesión clínica iniciada</p>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Autentíquese con su credencial de Enfermería, Admisión o Médico para operar en las estaciones
                  asistenciales.
                </p>
                <Link
                  to="/login"
                  onMouseEnter={() => prefetchRoute('/login')}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  <span>Ingresar Credenciales</span>
                </Link>
              </>
            )}
          </div>
        </div>
      </section>

      {/* Las 3 Estaciones Asistenciales */}
      <section className="space-y-3">
        <div className="flex items-center justify-between px-0.5">
          <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
            Circuito de Atención al Paciente
          </h2>
          <span className="text-xs text-slate-500 hidden sm:inline">
            Flujo secuencial estandarizado para consulta ambulatoria
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {CLINICAL_STAGES.map((stage) => {
            const Icon = stage.icon;
            const isActiveRole = role === stage.roleKey;

            return (
              <Link
                key={stage.to}
                to={stage.to}
                onMouseEnter={() => prefetchRoute(stage.to)}
                className={`group clinical-panel border-t-4 ${stage.topBorder} p-6 flex flex-col justify-between gap-5 hover:shadow-md transition ${
                  isActiveRole ? 'ring-2 ring-teal-600/25' : ''
                }`}
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <div className={`w-10 h-10 rounded-xl border flex items-center justify-center ${stage.iconBox}`}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="flex items-center gap-1.5">
                      {isActiveRole && (
                        <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">
                          Su Estación
                        </span>
                      )}
                      <span className="text-[11px] font-bold text-slate-600 bg-slate-100 px-2.5 py-0.5 rounded-md">
                        {stage.step}
                      </span>
                    </div>
                  </div>

                  <div>
                    <h3 className="text-base font-extrabold text-slate-900 group-hover:text-teal-700 transition">
                      {stage.title}
                    </h3>
                    <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">{stage.description}</p>
                  </div>

                  <ul className="space-y-1.5 pt-1">
                    {stage.items.map((it, idx) => (
                      <li key={idx} className="flex items-center gap-2 text-xs text-slate-700">
                        <CheckCircle2 className="w-3.5 h-3.5 text-teal-600 shrink-0" />
                        <span>{it}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="pt-3.5 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-teal-700">
                  <span>Ingresar a {stage.roleBadge}</span>
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition" />
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Guía clínica rápida de referencia MSP + Gestión */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 clinical-panel p-5 sm:p-6 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-extrabold text-slate-900">
                Valores de Referencia · Triaje Adulto en Reposo
              </h3>
              <p className="text-xs text-slate-500">
                Parámetros clínicos orientativos empleados en la validación automática de enfermería
              </p>
            </div>
            <span className="text-[11px] font-mono font-semibold text-teal-800 bg-teal-50 border border-teal-200 px-2 py-0.5 rounded">
              Guía MSP
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-5 gap-2.5 pt-1">
            {VITAL_REFERENCES.map((ref) => (
              <div key={ref.label} className="rounded-xl bg-slate-50 border border-slate-200/80 p-3">
                <p className="text-[11px] font-semibold text-slate-500">{ref.label}</p>
                <p className="text-xs font-mono font-extrabold text-slate-900 mt-1">{ref.range}</p>
                <p className="text-[10px] text-teal-700 font-medium mt-0.5">{ref.note}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="clinical-panel p-5 sm:p-6 flex flex-col justify-between gap-4">
          <div className="space-y-1.5">
            <div className="w-9 h-9 rounded-xl bg-sky-50 border border-sky-200 text-sky-700 flex items-center justify-center">
              <FileBarChart2 className="w-4 h-4" />
            </div>
            <h3 className="text-sm font-extrabold text-slate-900 pt-1">Reportes y Productividad</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Consulte el consolidado de atención médica y descargue respaldos PDF del Formulario 002 desde los
              expedientes finalizados.
            </p>
          </div>
          <Link
            to="/reportes"
            onMouseEnter={() => prefetchRoute('/reportes')}
            className="inline-flex items-center justify-between px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200/70 text-xs font-bold text-slate-800 transition"
          >
            <span>Abrir Reportes Clínicos</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </section>
    </div>
  );
}
