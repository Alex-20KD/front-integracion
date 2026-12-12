import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarClock, Clock, Filter, PlusCircle, RefreshCw } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  ALLOWED_APPOINTMENT_TIMES,
  SEEDED_DOCTORS,
  SEEDED_PATIENTS,
  formatClinicalDate,
  getDoctorDisplay,
  getPatientDisplay,
  getRoleLabel,
} from '../data/catalogs';
import { apiRequest } from '../services/api';
import AlertBanner from '../components/AlertBanner';

export default function ReceptionPage() {
  const { isAuthenticated, role } = useAuth();

  const [appointments, setAppointments] = useState([]);
  const [loadingList, setLoadingList] = useState(false);
  const [listError, setListError] = useState(null);

  const [statusFilter, setStatusFilter] = useState('');
  const [dateFilter, setDateFilter] = useState('');

  // Formulario nueva cita
  const [userId, setUserId] = useState('1');
  const [cedulaSearch, setCedulaSearch] = useState('');
  const [doctorId, setDoctorId] = useState('1');
  const [appointmentTime, setAppointmentTime] = useState('09:00');
  const [creating, setCreating] = useState(false);
  const [createResult, setCreateResult] = useState(null);
  const [createError, setCreateError] = useState(null);

  const fetchAppointments = useCallback(async () => {
    setLoadingList(true);
    setListError(null);
    try {
      const params = new URLSearchParams();
      if (statusFilter) params.set('status', statusFilter);
      if (dateFilter) params.set('date', dateFilter);
      const qs = params.toString() ? `?${params.toString()}` : '';

      const res = await apiRequest(`/api/reception/appointments${qs}`);
      const list = Array.isArray(res.payload?.data) ? res.payload.data : [];
      setAppointments(list);
    } catch (err) {
      setListError(err);
    } finally {
      setLoadingList(false);
    }
  }, [statusFilter, dateFilter]);

  useEffect(() => {
    if (isAuthenticated && role === 'reception') {
      fetchAppointments();
    }
  }, [isAuthenticated, role, fetchAppointments]);

  const stats = useMemo(() => {
    const total = appointments.length;
    const scheduled = appointments.filter((a) => a.status === 'scheduled').length;
    const completed = appointments.filter((a) => a.status === 'completed').length;
    const withTriage = appointments.filter((a) => Boolean(a.vital_signs_id)).length;
    return { total, scheduled, completed, withTriage };
  }, [appointments]);

  const handleCreateAppointment = async (e) => {
    e.preventDefault();
    setCreating(true);
    setCreateError(null);
    setCreateResult(null);

    try {
      const res = await apiRequest('/api/reception/appointments', {
        method: 'POST',
        body: {
          user_id: Number(userId),
          doctor_id: Number(doctorId),
          appointment_time: appointmentTime,
        },
      });
      setCreateResult({
        message: res.payload?.message,
        requestId: res.requestId,
        upstreamAddr: res.upstreamAddr,
        data: res.payload?.data,
      });
      await fetchAppointments();
    } catch (err) {
      setCreateError(err);
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs">
        <span className="text-xs font-extrabold uppercase tracking-wider text-teal-700">
          Paso 2 del Flujo Clínico · Rol requerido: reception
        </span>
        <h1 className="text-2xl font-extrabold text-slate-900 mt-1">
          Recepción — Agendamiento y Gestión de Citas
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Consume <code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">GET/POST /api/reception/appointments</code>.
          Vincula automáticamente el último triaje pendiente del paciente al confirmar el turno.
        </p>
      </div>

      {(!isAuthenticated || role !== 'reception') && (
        <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 flex flex-wrap items-center justify-between gap-3 text-xs text-amber-900">
          <div>
            <strong>Control de acceso:</strong>{' '}
            {!isAuthenticated
              ? 'Inicia sesión con el rol Recepción para listar y agendar citas.'
              : `Estás autenticado como "${getRoleLabel(role)}" (${role}). Recepción requiere el rol "reception".`}
          </div>
          <Link
            to="/login"
            className="px-3.5 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold"
          >
            Cambiar a Recepción
          </Link>
        </div>
      )}

      {/* KPIs rápidos del listado */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs">
          <p className="text-xs text-slate-500 font-medium">Total Citas</p>
          <p className="text-2xl font-extrabold text-slate-900 mt-0.5">{stats.total}</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs">
          <p className="text-xs text-sky-600 font-semibold">Programadas</p>
          <p className="text-2xl font-extrabold text-sky-700 mt-0.5">{stats.scheduled}</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs">
          <p className="text-xs text-emerald-600 font-semibold">Completadas</p>
          <p className="text-2xl font-extrabold text-emerald-700 mt-0.5">{stats.completed}</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs">
          <p className="text-xs text-teal-600 font-semibold">Con Triaje Vinculado</p>
          <p className="text-2xl font-extrabold text-teal-700 mt-0.5">{stats.withTriage}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Agendar cita para hoy */}
        <form
          onSubmit={handleCreateAppointment}
          className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-4"
        >
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center">
              <PlusCircle className="w-4 h-4" />
            </div>
            <h2 className="font-extrabold text-slate-900">Agendar Cita para Hoy</h2>
          </div>

          {createError && <AlertBanner error={createError} />}
          {createResult && (
            <AlertBanner
              type="success"
              title="Cita médica confirmada"
              message={createResult.message}
              requestId={createResult.requestId}
              upstreamAddr={createResult.upstreamAddr}
            />
          )}

          <div className="space-y-2">
            <label className="block text-xs font-bold text-slate-700">Buscar por Cédula o Seleccionar Paciente</label>
            <input
              type="text"
              value={cedulaSearch}
              onChange={(e) => {
                const val = e.target.value;
                setCedulaSearch(val);
                const match = SEEDED_PATIENTS.find((p) => p.cedula === val.trim());
                if (match) setUserId(String(match.id));
              }}
              placeholder="Filtrar por cédula (ej. 0102030405)"
              className="w-full rounded-xl border border-slate-300 bg-slate-50/50 px-3 py-2 text-xs font-mono"
            />
            <select
              value={SEEDED_PATIENTS.some((p) => String(p.id) === String(userId)) ? userId : 'custom'}
              onChange={(e) => {
                if (e.target.value !== 'custom') setUserId(e.target.value);
              }}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-teal-500"
            >
              {SEEDED_PATIENTS.map((p) => (
                <option key={p.id} value={p.id}>
                  #{p.id} · {p.nombres} ({p.cedula})
                </option>
              ))}
              <option value="custom">Ingresar otro ID manualmente</option>
            </select>
            <input
              type="number"
              min={1}
              required
              value={userId}
              onChange={(e) => setUserId(e.target.value)}
              placeholder="ID del paciente (user_id)"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">Médico Asignado</label>
            <select
              value={SEEDED_DOCTORS.some((d) => String(d.id) === String(doctorId)) ? doctorId : 'custom'}
              onChange={(e) => {
                if (e.target.value !== 'custom') setDoctorId(e.target.value);
              }}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white mb-2 focus:outline-none focus:ring-2 focus:ring-teal-500"
            >
              {SEEDED_DOCTORS.map((d) => (
                <option key={d.id} value={d.id}>
                  #{d.id} · {d.nombres} ({d.especialidad})
                </option>
              ))}
              <option value="custom">Otro ID de médico</option>
            </select>
            <input
              type="number"
              min={1}
              required
              value={doctorId}
              onChange={(e) => setDoctorId(e.target.value)}
              placeholder="ID del médico (doctor_id)"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">Horario disponible hoy</label>
            <div className="grid grid-cols-2 gap-2">
              {ALLOWED_APPOINTMENT_TIMES.map((slot) => (
                <button
                  key={slot}
                  type="button"
                  onClick={() => setAppointmentTime(slot)}
                  className={`flex items-center justify-center gap-1.5 py-2.5 rounded-xl border text-xs font-mono font-bold transition cursor-pointer ${
                    appointmentTime === slot
                      ? 'border-teal-600 bg-teal-600 text-white shadow-xs'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <Clock className="w-3.5 h-3.5" />
                  {slot}
                </button>
              ))}
            </div>
          </div>

          <button
            type="submit"
            disabled={creating}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-gradient-to-r from-teal-600 to-teal-700 hover:from-teal-700 hover:to-teal-800 disabled:opacity-60 text-white text-sm font-bold shadow-xs transition cursor-pointer"
          >
            <CalendarClock className="w-4 h-4" />
            <span>{creating ? 'Agendando...' : 'Confirmar Cita y Vincular Triaje'}</span>
          </button>
        </form>

        {/* Listado y filtros de citas */}
        <div className="lg:col-span-2 bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Filter className="w-4 h-4 text-teal-600" />
              <h2 className="font-extrabold text-slate-900">Listado General de Citas</h2>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="rounded-xl border border-slate-300 px-2.5 py-1.5 text-xs bg-white font-medium"
              >
                <option value="">Todos los estados</option>
                <option value="scheduled">Programadas (scheduled)</option>
                <option value="completed">Completadas (completed)</option>
              </select>

              <input
                type="date"
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
                className="rounded-xl border border-slate-300 px-2.5 py-1.5 text-xs bg-white"
              />

              {dateFilter && (
                <button
                  type="button"
                  onClick={() => setDateFilter('')}
                  className="text-xs text-slate-500 hover:text-slate-800 px-1.5 cursor-pointer"
                >
                  Limpiar fecha
                </button>
              )}

              <button
                type="button"
                onClick={fetchAppointments}
                disabled={loadingList}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loadingList ? 'animate-spin' : ''}`} />
                Actualizar
              </button>
            </div>
          </div>

          {listError && <AlertBanner error={listError} />}

          {appointments.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 p-10 text-center text-xs text-slate-500">
              {loadingList ? 'Cargando citas desde el backend...' : 'No se encontraron citas con los filtros seleccionados.'}
            </div>
          ) : (
            <div className="space-y-3">
              {appointments.map((appt) => (
                <div
                  key={appt.id}
                  className="p-4 rounded-2xl border border-slate-200 bg-slate-50/60 hover:bg-white hover:shadow-2xs transition space-y-2.5 text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-extrabold text-sm text-slate-900">Cita #{appt.id}</span>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${
                          appt.status === 'completed'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-sky-100 text-sky-800'
                        }`}
                      >
                        {appt.status === 'completed' ? 'Completada' : 'Programada'}
                      </span>
                      {appt.vital_signs_id ? (
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-teal-100 text-teal-800">
                          Triaje #{appt.vital_signs_id} vinculado
                        </span>
                      ) : (
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] bg-slate-200 text-slate-600">
                          Sin triaje previo
                        </span>
                      )}
                    </div>
                    <span className="font-mono text-slate-500" title={appt.appointment_date}>
                      {formatClinicalDate(appt.appointment_date)}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-slate-700">
                    <div>
                      <span className="font-bold text-slate-900">Paciente:</span> {getPatientDisplay(appt.user_id)}
                    </div>
                    <div>
                      <span className="font-bold text-slate-900">Médico:</span> {getDoctorDisplay(appt.doctor_id)}
                    </div>
                  </div>

                  {appt.vital_signs && (
                    <div className="mt-2 pt-2.5 border-t border-slate-200/80 text-[11px] text-slate-600 flex flex-wrap gap-x-4 gap-y-1 font-mono bg-white p-2.5 rounded-xl border border-slate-200/60">
                      <span>PA: {appt.vital_signs.blood_pressure}</span>
                      <span>FC: {appt.vital_signs.heart_rate} lpm</span>
                      <span>Temp: {appt.vital_signs.temperature} °C</span>
                      <span>Peso: {appt.vital_signs.weight_kg} kg</span>
                      <span className="font-sans text-slate-700 w-full pt-0.5">
                        <strong>Motivo:</strong> {appt.vital_signs.reason_for_consultation}
                      </span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
