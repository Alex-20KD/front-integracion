import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CalendarClock, Eye, EyeOff, HeartPulse, KeyRound, LogIn, ShieldCheck, Stethoscope } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { DEMO_STAFF, getRoleLabel } from '../data/catalogs';
import AlertBanner from '../components/AlertBanner';
import PageHeader from '../components/ui/PageHeader';

const ROLE_STYLES = {
  nurse: {
    icon: HeartPulse,
    accent: 'text-teal-700 bg-teal-50 border-teal-200',
    badge: 'bg-teal-100 text-teal-800',
    step: 'Estación 01',
  },
  reception: {
    icon: CalendarClock,
    accent: 'text-sky-700 bg-sky-50 border-sky-200',
    badge: 'bg-sky-100 text-sky-800',
    step: 'Estación 02',
  },
  doctor: {
    icon: Stethoscope,
    accent: 'text-indigo-700 bg-indigo-50 border-indigo-200',
    badge: 'bg-indigo-100 text-indigo-800',
    step: 'Estación 03',
  },
};

export default function LoginPage() {
  const { login, isAuthenticated, staff, role } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('medico@medtriaje.test');
  const [password, setPassword] = useState('password123');
  const [showPwd, setShowPwd] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  const redirectByRole = (targetRole) => {
    if (targetRole === 'nurse') navigate('/enfermeria');
    else if (targetRole === 'reception') navigate('/recepcion');
    else if (targetRole === 'doctor') navigate('/medico');
    else navigate('/');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const data = await login(email.trim(), password);
      redirectByRole(data?.role);
    } catch (err) {
      setError(err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleQuickDemo = async (demoAccount) => {
    setEmail(demoAccount.email);
    setPassword(demoAccount.password);
    setSubmitting(true);
    setError(null);
    try {
      const data = await login(demoAccount.email, demoAccount.password);
      redirectByRole(data?.role);
    } catch (err) {
      setError(err);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        badge="Control de Acceso Asistencial"
        code="RBAC Clínico"
        title="Autenticación de Personal en Turno"
        description="Ingrese con su cuenta institucional asignada para habilitar las funciones clínicas de su área."
        icon={ShieldCheck}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 clinical-panel p-6 sm:p-8 space-y-5">
          <h2 className="text-base font-extrabold text-slate-900">Credenciales Institucionales</h2>

          {isAuthenticated && (
            <div className="rounded-xl bg-teal-50 border border-teal-200 p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs text-teal-950">
                <p className="font-bold text-sm">
                  Turno activo: {staff?.name || staff?.email || 'Personal'} ({getRoleLabel(role)})
                </p>
                <p className="text-teal-700 mt-0.5">
                  Puede dirigirse a su estación actual o iniciar turno con otro perfil.
                </p>
              </div>
              <button
                type="button"
                onClick={() => redirectByRole(role)}
                className="px-3.5 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold shrink-0 cursor-pointer"
              >
                Ir a mi estación →
              </button>
            </div>
          )}

          {error && <AlertBanner error={error} />}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">Correo institucional</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="usuario@medtriaje.test"
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">Contraseña</label>
              <div className="relative">
                <input
                  type={showPwd ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-xl border border-slate-300 bg-white pl-3.5 pr-10 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
                />
                <button
                  type="button"
                  onClick={() => setShowPwd((v) => !v)}
                  className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-700 p-0.5 cursor-pointer"
                  title={showPwd ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                >
                  {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-teal-700 hover:bg-teal-800 disabled:opacity-60 text-white text-sm font-bold shadow-xs transition cursor-pointer"
            >
              <LogIn className="w-4 h-4" />
              <span>{submitting ? 'Validando credenciales...' : 'Iniciar Turno Clínico'}</span>
            </button>
          </form>
        </div>

        {/* Perfiles demostrativos de la unidad */}
        <div className="lg:col-span-5 clinical-panel p-6 space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-teal-50 border border-teal-200 text-teal-700 flex items-center justify-center">
              <KeyRound className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-extrabold text-sm text-slate-900">Perfiles Habilitados de Prueba</h2>
              <p className="text-[11px] text-slate-500">Seleccione un rol clínico para ingresar directamente:</p>
            </div>
          </div>

          <div className="space-y-2.5">
            {DEMO_STAFF.map((acc) => {
              const meta = ROLE_STYLES[acc.role] || ROLE_STYLES.doctor;
              const RoleIcon = meta.icon;
              return (
                <button
                  key={acc.role}
                  type="button"
                  disabled={submitting}
                  onClick={() => handleQuickDemo(acc)}
                  className="w-full text-left p-3.5 rounded-xl border border-slate-200 hover:border-teal-600 bg-slate-50/50 hover:bg-white transition cursor-pointer"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <div className={`w-9 h-9 rounded-lg border flex items-center justify-center ${meta.accent}`}>
                        <RoleIcon className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="text-xs font-extrabold text-slate-900">
                          {acc.roleLabel} · {acc.name}
                        </div>
                        <div className="text-[11px] text-teal-700 font-medium">{acc.area}</div>
                      </div>
                    </div>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${meta.badge}`}>
                      {meta.step}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-2 pl-11">{acc.description}</p>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
