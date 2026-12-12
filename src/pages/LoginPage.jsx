import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Eye, EyeOff, HeartPulse, CalendarClock, KeyRound, LogIn, Shield, Stethoscope } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { DEMO_STAFF, getRoleLabel } from '../data/catalogs';
import AlertBanner from '../components/AlertBanner';

const ROLE_STYLES = {
  nurse: {
    icon: HeartPulse,
    accent: 'text-teal-600 bg-teal-50 border-teal-200',
    badge: 'bg-teal-100 text-teal-800',
    step: 'Paso 1 del Flujo',
  },
  reception: {
    icon: CalendarClock,
    accent: 'text-sky-600 bg-sky-50 border-sky-200',
    badge: 'bg-sky-100 text-sky-800',
    step: 'Paso 2 del Flujo',
  },
  doctor: {
    icon: Stethoscope,
    accent: 'text-indigo-600 bg-indigo-50 border-indigo-200',
    badge: 'bg-indigo-100 text-indigo-800',
    step: 'Paso 3 del Flujo',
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
    <div className="max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Formulario de acceso */}
      <div className="lg:col-span-7 bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-xs space-y-6">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-teal-700 bg-teal-50 px-3 py-1 rounded-full border border-teal-200">
            <Shield className="w-3.5 h-3.5" /> Seguridad Laravel Sanctum (RBAC)
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-3 tracking-tight">
            Ingreso de Personal Clínico
          </h1>
          <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
            Autenticación por token Bearer contra{' '}
            <code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">POST /api/auth/login</code> y
            sincronización de perfil con{' '}
            <code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">GET /api/auth/me</code>.
          </p>
        </div>

        {isAuthenticated && (
          <div className="rounded-2xl bg-gradient-to-r from-teal-50 to-emerald-50 border border-teal-200 p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs text-teal-950">
              <p className="font-bold text-sm">
                Sesión activa: {staff?.name || staff?.email || 'Personal'} ({getRoleLabel(role)})
              </p>
              <p className="text-teal-700 mt-0.5">
                Puedes ir directamente a tu área asignada o cambiar de rol con las tarjetas laterales.
              </p>
            </div>
            <button
              type="button"
              onClick={() => redirectByRole(role)}
              className="px-3.5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold shrink-0 shadow-2xs cursor-pointer"
            >
              Ir a mi módulo →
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
              placeholder="medico@medtriaje.test"
              className="w-full rounded-xl border border-slate-300 bg-slate-50/50 focus:bg-white px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 transition"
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
                className="w-full rounded-xl border border-slate-300 bg-slate-50/50 focus:bg-white pl-3.5 pr-10 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 transition"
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
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-gradient-to-r from-teal-600 to-teal-700 hover:from-teal-700 hover:to-teal-800 disabled:opacity-60 text-white text-sm font-bold shadow-sm transition cursor-pointer"
          >
            <LogIn className="w-4 h-4" />
            <span>{submitting ? 'Autenticando con el backend...' : 'Iniciar Sesión'}</span>
          </button>
        </form>
      </div>

      {/* Tarjetas de acceso rápido en 1 clic según StaffSeeder.php */}
      <div className="lg:col-span-5 bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-4">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center">
            <KeyRound className="w-4 h-4" />
          </div>
          <div>
            <h2 className="font-extrabold text-sm text-slate-900">Acceso Rápido por Rol (StaffSeeder)</h2>
            <p className="text-[11px] text-slate-500">Haz clic para iniciar sesión en 1 paso:</p>
          </div>
        </div>

        <div className="space-y-3">
          {DEMO_STAFF.map((acc) => {
            const meta = ROLE_STYLES[acc.role] || ROLE_STYLES.doctor;
            const RoleIcon = meta.icon;
            return (
              <button
                key={acc.role}
                type="button"
                disabled={submitting}
                onClick={() => handleQuickDemo(acc)}
                className="w-full text-left p-4 rounded-2xl border border-slate-200 hover:border-teal-500 hover:shadow-sm bg-slate-50/40 hover:bg-white transition group cursor-pointer"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className={`w-9 h-9 rounded-xl border flex items-center justify-center ${meta.accent}`}>
                      <RoleIcon className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-xs font-extrabold text-slate-900">
                        {acc.roleLabel} · {acc.name}
                      </div>
                      <div className="text-[11px] font-mono text-teal-700">{acc.email}</div>
                    </div>
                  </div>
                  <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full ${meta.badge}`}>
                    {meta.step}
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 mt-2.5 pl-11">{acc.description}</p>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
