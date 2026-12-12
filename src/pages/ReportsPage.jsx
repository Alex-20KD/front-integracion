import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FileBarChart2, FileText, RefreshCw, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getRoleLabel } from '../data/catalogs';
import { apiRequest } from '../services/api';
import AlertBanner from '../components/AlertBanner';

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
    <div className="space-y-6">
      <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <span className="text-xs font-extrabold uppercase tracking-wider text-teal-700">
            Módulo de Reportes · Roles permitidos: doctor, reception
          </span>
          <h1 className="text-2xl font-extrabold text-slate-900 mt-1">Consulta de Reportes Clínicos</h1>
          <p className="text-sm text-slate-600 mt-1">
            Consume el endpoint protegido{' '}
            <code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">GET /api/reports</code> y verifica
            autorización multi-rol en Laravel Sanctum.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {role === 'doctor' && (
            <Link
              to="/medico"
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-indigo-800 text-xs font-bold"
            >
              <FileText className="w-4 h-4" />
              PDFs Formulario 002
            </Link>
          )}
          <button
            type="button"
            onClick={fetchReports}
            disabled={loading}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 disabled:opacity-60 text-white text-xs font-bold shadow-xs cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            <span>Consultar /api/reports</span>
          </button>
        </div>
      </div>

      {(!isAuthenticated || !allowed) && (
        <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 flex flex-wrap items-center justify-between gap-3 text-xs text-amber-900">
          <div>
            <strong>Control de acceso:</strong>{' '}
            {!isAuthenticated
              ? 'Inicia sesión como Médico o Recepción para acceder a reportes.'
              : `Tu rol actual "${getRoleLabel(role)}" (${role}) no tiene acceso a /api/reports.`}
          </div>
          <Link to="/login" className="px-3.5 py-1.5 rounded-xl bg-amber-600 text-white font-bold">
            Cambiar sesión
          </Link>
        </div>
      )}

      {error && <AlertBanner error={error} />}

      {result && (
        <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-3 animate-fade-in">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <FileBarChart2 className="w-5 h-5 text-teal-600" />
              <h2 className="font-extrabold text-slate-900">Respuesta del Servidor ({result.message})</h2>
            </div>
            <div className="flex items-center gap-2 text-xs font-mono">
              {result.upstreamAddr && (
                <span className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-700">
                  Upstream: {result.upstreamAddr}
                </span>
              )}
              <span className="text-slate-400">Req-ID: {result.requestId}</span>
            </div>
          </div>
          <pre className="text-xs font-mono bg-slate-50 border border-slate-200 rounded-2xl p-4 overflow-x-auto text-slate-800">
            {JSON.stringify(result.data, null, 2)}
          </pre>
        </div>
      )}

      {/* Matriz rápida de permisos RBAC verificables */}
      <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-3">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-teal-600" />
          <h2 className="font-extrabold text-sm text-slate-900">Matriz de Autorización RBAC del Backend</h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
            <p className="font-bold text-slate-900">Enfermería (<code className="font-mono">nurse</code>)</p>
            <p className="text-slate-600 mt-1">Acceso exclusivo a registro de signos vitales (<code className="font-mono">POST /api/triage/vital-signs</code>).</p>
          </div>
          <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
            <p className="font-bold text-slate-900">Recepción (<code className="font-mono">reception</code>)</p>
            <p className="text-slate-600 mt-1">Listado, filtros y agendamiento de citas (<code className="font-mono">/api/reception/appointments</code>) y <code className="font-mono">/api/reports</code>.</p>
          </div>
          <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
            <p className="font-bold text-slate-900">Médico (<code className="font-mono">doctor</code>)</p>
            <p className="text-slate-600 mt-1">Agenda propia (Policy), cierre clínico CIE-10, streaming PDF Formulario 002, historial y reportes.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
