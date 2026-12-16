import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FileBarChart2, FileText, RefreshCw, ShieldAlert, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getRoleLabel } from '../data/catalogs';
import { apiRequest } from '../services/api';
import AlertBanner from '../components/AlertBanner';
import PageHeader from '../components/ui/PageHeader';

export default function ReportsPage() {
  const { isAuthenticated, role } = useAuth();
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  const allowed = role === 'doctor' || role === 'reception';

  const fetchReports = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiRequest('/api/reports');
      setResult({
        message: res.payload?.message,
        requestId: res.requestId,
        upstreamAddr: res.upstreamAddr,
        data: res.payload?.data,
      });
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isAuthenticated && allowed) {
      fetchReports();
    }
  }, [isAuthenticated, allowed, fetchReports]);

  return (
    <div className="space-y-5 animate-fade-in">
      <PageHeader
        badge="Gestión Clínica y Estadística"
        code="PERFILES: MÉDICO / ADMISIÓN"
        title="Reportes Operativos de Consulta Externa"
        description="Consolidado institucional de productividad ambulatoria, control de admisiones y verificación de políticas de acceso por rol asistencial."
        icon={FileBarChart2}
        actions={
          <>
            {role === 'doctor' && (
              <Link
                to="/medico"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs font-bold transition"
              >
                <FileText className="w-4 h-4 text-teal-700" />
                Formularios 002
              </Link>
            )}
            <button
              type="button"
              onClick={fetchReports}
              disabled={loading}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 disabled:opacity-60 text-white text-xs font-bold shadow-xs cursor-pointer transition"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Actualizar reporte</span>
            </button>
          </>
        }
      />

      {(!isAuthenticated || !allowed) && (
        <div className="clinical-panel p-4 border-l-4 border-l-amber-500 bg-amber-50/70 flex flex-wrap items-center justify-between gap-3 text-xs text-amber-950">
          <div className="flex items-center gap-2.5">
            <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0" />
            <span>
              <strong>Perfil autorizado requerido:</strong>{' '}
              {!isAuthenticated
                ? 'Inicie sesión con perfil de Médico Tratante o Admisión/Recepción para consultar los reportes clínicos.'
                : `Su sesión activa "${getRoleLabel(role)}" (${role}) no cuenta con privilegios para el módulo estadístico.`}
            </span>
          </div>
          <Link
            to="/login"
            className="px-3.5 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-bold transition"
          >
            Cambiar credencial
          </Link>
        </div>
      )}

      {error && <AlertBanner error={error} />}

      {loading && !result && (
        <div className="clinical-panel p-6 space-y-3">
          <div className="h-5 w-56 rounded skeleton-pulse" />
          <div className="h-32 w-full rounded-xl skeleton-pulse" />
        </div>
      )}

      {result && (
        <div className="clinical-panel p-5 sm:p-6 space-y-3.5 animate-fade-in">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <FileBarChart2 className="w-5 h-5 text-teal-700" />
              <h2 className="font-bold text-sm sm:text-base text-slate-900">
                Consolidado Emitido ({result.message || 'OK'})
              </h2>
            </div>
            <div className="flex items-center gap-2 text-[11px] font-mono">
              {result.upstreamAddr && (
                <span className="px-2 py-0.5 rounded bg-teal-50 border border-teal-200 text-teal-800 font-semibold">
                  Nodo: {result.upstreamAddr}
                </span>
              )}
              <span className="text-slate-400">ID: {result.requestId}</span>
            </div>
          </div>

          <pre className="text-xs font-mono bg-slate-50 border border-slate-200 rounded-xl p-4 overflow-x-auto text-slate-800 leading-relaxed">
            {JSON.stringify(result.data, null, 2)}
          </pre>
        </div>
      )}

      {/* Matriz institucional de perfiles clínicos */}
      <div className="clinical-panel p-5 sm:p-6 space-y-3.5">
        <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
          <ShieldCheck className="w-4 h-4 text-teal-700" />
          <h2 className="font-bold text-sm text-slate-900">
            Niveles de Acceso Asistencial (Control de Roles Clínicos)
          </h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 text-xs">
          <div className="p-4 rounded-xl bg-slate-50/80 border border-slate-200">
            <p className="font-extrabold text-slate-900">01 · Enfermería de Triaje</p>
            <p className="text-[11px] font-mono text-teal-700 mt-0.5">Rol: nurse</p>
            <p className="text-slate-600 mt-1.5 leading-relaxed">
              Toma y validación de constantes vitales, antropometría e ingreso inicial del motivo de consulta.
            </p>
          </div>
          <div className="p-4 rounded-xl bg-slate-50/80 border border-slate-200">
            <p className="font-extrabold text-slate-900">02 · Admisión y Recepción</p>
            <p className="text-[11px] font-mono text-teal-700 mt-0.5">Rol: reception</p>
            <p className="text-slate-600 mt-1.5 leading-relaxed">
              Asignación de turnos médicos por franja horaria, control de agenda ambulatoria y acceso a reportes.
            </p>
          </div>
          <div className="p-4 rounded-xl bg-slate-50/80 border border-slate-200">
            <p className="font-extrabold text-slate-900">03 · Médico Tratante</p>
            <p className="text-[11px] font-mono text-teal-700 mt-0.5">Rol: doctor</p>
            <p className="text-slate-600 mt-1.5 leading-relaxed">
              Agenda propia del facultativo, cierre clínico CIE-10, emisión PDF del Formulario 002, expediente HCU y reportes.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
