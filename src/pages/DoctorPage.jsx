import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  ClipboardCheck,
  Download,
  Eye,
  FileText,
  History,
  Pill,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Stethoscope,
  Trash2,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  CHRONIC_CONDITIONS,
  CIE10_CATALOG,
  DIAGNOSIS_TYPES,
  MEDICATIONS_CATALOG,
  SEEDED_PATIENTS,
  checkFirstPersonAnamnesis,
  formatClinicalDate,
  getPatientDisplay,
  getRoleLabel,
} from '../data/catalogs';
import { apiDownloadPdf, apiRequest } from '../services/api';
import AlertBanner from '../components/AlertBanner';

export default function DoctorPage() {
  const { isAuthenticated, role, doctorId } = useAuth();

  const [activeTab, setActiveTab] = useState('agenda'); // 'agenda' | 'attend' | 'history'

  // 1. Agenda del día (GET /api/doctor/appointments)
  const [appointments, setAppointments] = useState([]);
  const [loadingAgenda, setLoadingAgenda] = useState(false);
  const [agendaError, setAgendaError] = useState(null);

  // 2. Formulario de atención clínica (POST /api/doctor/appointments/{id}/complete)
  const [selectedApptId, setSelectedApptId] = useState('');
  const [anamnesis, setAnamnesis] = useState('');
  const [physicalExam, setPhysicalExam] = useState('');

  const [diagnoses, setDiagnoses] = useState([
    { cie10_code: 'R51', diagnosis_type: 'presuntivo_ingreso', is_primary: true },
  ]);
  const [cieSearch, setCieSearch] = useState('');
  const [remoteCie10, setRemoteCie10] = useState([]);

  const [antHta, setAntHta] = useState(false);
  const [antHtaYears, setAntHtaYears] = useState('');
  const [antHtaTreatment, setAntHtaTreatment] = useState(false);
  const [antHtaMedication, setAntHtaMedication] = useState('');

  const [antDm, setAntDm] = useState(false);
  const [antDmYears, setAntDmYears] = useState('');
  const [antDmTreatment, setAntDmTreatment] = useState(false);
  const [antDmMedication, setAntDmMedication] = useState('');

  const [antChronic, setAntChronic] = useState([]);
  const [antChronicOther, setAntChronicOther] = useState('');
  const [antObservations, setAntObservations] = useState('');

  const [prescriptions, setPrescriptions] = useState([]);
  const [medSearch, setMedSearch] = useState('');
  const [remoteMedications, setRemoteMedications] = useState([]);

  const [completing, setCompleting] = useState(false);
  const [completeError, setCompleteError] = useState(null);
  const [completedResponse, setCompletedResponse] = useState(null);

  // 3. Historial clínico (GET /api/patients/{user_id}/history)
  const [historyPatientId, setHistoryPatientId] = useState('1');
  const [historyList, setHistoryList] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [historyError, setHistoryError] = useState(null);

  // 4. Visor / descarga de PDF Formulario 002 (GET /api/doctor/pdf/{appointment})
  const [pdfLoadingId, setPdfLoadingId] = useState(null);
  const [pdfError, setPdfError] = useState(null);
  const [pdfModal, setPdfModal] = useState(null); // { appointmentId, objectUrl, requestId }

  const fetchAgenda = useCallback(async () => {
    setLoadingAgenda(true);
    setAgendaError(null);
    try {
      const res = await apiRequest('/api/doctor/appointments');
      const data = Array.isArray(res.payload?.data) ? res.payload.data : [];
      setAppointments(data);
      const firstScheduled = data.find((a) => a.status === 'scheduled');
      if (firstScheduled) {
        setSelectedApptId((prev) => prev || String(firstScheduled.id));
      }
    } catch (err) {
      setAgendaError(err);
    } finally {
      setLoadingAgenda(false);
    }
  }, []);

  useEffect(() => {
    if (isAuthenticated && role === 'doctor') {
      fetchAgenda();
    }
  }, [isAuthenticated, role, fetchAgenda]);

  useEffect(() => {
    return () => {
      if (pdfModal?.objectUrl) {
        URL.revokeObjectURL(pdfModal.objectUrl);
      }
    };
  }, [pdfModal]);

  const firstPersonWarning = useMemo(() => checkFirstPersonAnamnesis(anamnesis), [anamnesis]);

  // Consulta en vivo opcional contra el catálogo remoto en MySQL (void) vía backend Laravel
  useEffect(() => {
    const q = cieSearch.trim();
    if (q.length < 2) {
      setRemoteCie10([]);
      return undefined;
    }
    const timer = setTimeout(async () => {
      try {
        const res = await apiRequest(`/triage/doctor/cie10?q=${encodeURIComponent(q)}`);
        if (Array.isArray(res.payload)) {
          setRemoteCie10(res.payload);
        }
      } catch {
        setRemoteCie10([]);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [cieSearch]);

  useEffect(() => {
    const q = medSearch.trim();
    if (q.length < 2) {
      setRemoteMedications([]);
      return undefined;
    }
    const timer = setTimeout(async () => {
      try {
        const res = await apiRequest(`/triage/doctor/medications?q=${encodeURIComponent(q)}`);
        if (Array.isArray(res.payload)) {
          setRemoteMedications(res.payload);
        }
      } catch {
        setRemoteMedications([]);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [medSearch]);

  const filteredCie10 = useMemo(() => {
    const q = cieSearch.trim().toLowerCase();
    if (!q) return CIE10_CATALOG;
    const localMatches = CIE10_CATALOG.filter(
      (c) => c.code.toLowerCase().includes(q) || c.description.toLowerCase().includes(q)
    );
    const merged = new Map();
    [...remoteCie10, ...localMatches].forEach((item) => {
      if (item?.code) merged.set(item.code, item);
    });
    return Array.from(merged.values());
  }, [cieSearch, remoteCie10]);

  const filteredMedications = useMemo(() => {
    const q = medSearch.trim().toLowerCase();
    if (!q) return MEDICATIONS_CATALOG.slice(0, 8);
    const localMatches = MEDICATIONS_CATALOG.filter(
      (m) =>
        m.generic_name.toLowerCase().includes(q) ||
        (m.category || '').toLowerCase().includes(q) ||
        m.form.toLowerCase().includes(q)
    );
    const combined = [...remoteMedications, ...localMatches];
    const seen = new Set();
    const unique = [];
    for (const m of combined) {
      const key = `${m.generic_name}|${m.concentration}|${m.form}`;
      if (!seen.has(key)) {
        seen.add(key);
        unique.push(m);
      }
      if (unique.length >= 12) break;
    }
    return unique;
  }, [medSearch, remoteMedications]);

  const startAttendAppointment = (appt) => {
    setSelectedApptId(String(appt.id));
    setCompleteError(null);
    setCompletedResponse(null);
    setActiveTab('attend');
  };

  const openPatientHistory = async (userId) => {
    setHistoryPatientId(String(userId));
    setActiveTab('history');
    await fetchPatientHistory(userId);
  };

  const fetchPatientHistory = async (explicitUserId) => {
    const targetId = explicitUserId || historyPatientId;
    if (!targetId) return;
    setLoadingHistory(true);
    setHistoryError(null);
    try {
      const res = await apiRequest(`/api/patients/${encodeURIComponent(targetId)}/history`);
      setHistoryList(Array.isArray(res.payload?.data) ? res.payload.data : []);
    } catch (err) {
      setHistoryList([]);
      setHistoryError(err);
    } finally {
      setLoadingHistory(false);
    }
  };

  const handleOpenPdf = async (appointmentId, downloadOnly = false) => {
    setPdfLoadingId(appointmentId);
    setPdfError(null);
    try {
      const { blob, requestId } = await apiDownloadPdf(`/api/doctor/pdf/${appointmentId}`);
      const objectUrl = URL.createObjectURL(blob);

      if (downloadOnly) {
        const a = document.createElement('a');
        a.href = objectUrl;
        a.download = `formulario002_cita_${appointmentId}.pdf`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(objectUrl), 5000);
      } else {
        if (pdfModal?.objectUrl) URL.revokeObjectURL(pdfModal.objectUrl);
        setPdfModal({ appointmentId, objectUrl, requestId });
      }
    } catch (err) {
      setPdfError(err);
    } finally {
      setPdfLoadingId(null);
    }
  };

  // Gestión de diagnósticos
  const addDiagnosis = () => {
    if (diagnoses.length >= 10) return;
    setDiagnoses((prev) => [
      ...prev,
      { cie10_code: 'I10', diagnosis_type: 'presuntivo_ingreso', is_primary: false },
    ]);
  };

  const updateDiagnosis = (index, patch) => {
    setDiagnoses((prev) =>
      prev.map((item, idx) => {
        if (patch.is_primary) {
          return { ...item, ...(idx === index ? patch : { is_primary: false }) };
        }
        return idx === index ? { ...item, ...patch } : item;
      })
    );
  };

  const removeDiagnosis = (index) => {
    if (diagnoses.length <= 1) return;
    setDiagnoses((prev) => {
      const next = prev.filter((_, idx) => idx !== index);
      if (!next.some((d) => d.is_primary) && next.length > 0) {
        next[0].is_primary = true;
      }
      return next;
    });
  };

  // Gestión de recetas
  const addPrescriptionFromCatalog = (med) => {
    if (prescriptions.length >= 20) return;
    setPrescriptions((prev) => [
      ...prev,
      {
        generic_name: med.generic_name,
        concentration: med.concentration,
        form: med.form,
        quantity: 10,
        indications: 'Tomar 1 cada 8 horas por 5 días después de las comidas.',
      },
    ]);
  };

  const addBlankPrescription = () => {
    if (prescriptions.length >= 20) return;
    setPrescriptions((prev) => [
      ...prev,
      { generic_name: '', concentration: '', form: 'Tableta', quantity: 10, indications: '' },
    ]);
  };

  const updatePrescription = (index, patch) => {
    setPrescriptions((prev) => prev.map((p, idx) => (idx === index ? { ...p, ...patch } : p)));
  };

  const removePrescription = (index) => {
    setPrescriptions((prev) => prev.filter((_, idx) => idx !== index));
  };

  const toggleChronic = (val) => {
    setAntChronic((prev) => (prev.includes(val) ? prev.filter((x) => x !== val) : [...prev, val]));
  };

  const fillClinicalTemplate = () => {
    setAnamnesis(
      'Paciente refiere cefalea pulsátil hemicraneal de 48 horas de evolución acompañada de fotofobia leve y malestar general, sin presencia de náuseas ni fiebre.'
    );
    setPhysicalExam(
      'Paciente consciente, orientado en tiempo, espacio y persona. Mucosas orales húmedas, ruidos cardíacos rítmicos sin soplos, murmullo vesicular conservado.'
    );
    setDiagnoses([
      { cie10_code: 'G43', diagnosis_type: 'definitivo_ingreso', is_primary: true },
    ]);
    setPrescriptions([
      {
        generic_name: 'Paracetamol',
        concentration: '500 mg',
        form: 'Tableta',
        quantity: 12,
        indications: 'Tomar 1 tableta por vía oral cada 8 horas por 4 días después de los alimentos.',
      },
    ]);
  };

  const handleCompleteSubmit = async (e) => {
    e.preventDefault();
    if (!selectedApptId) return;

    setCompleting(true);
    setCompleteError(null);
    setCompletedResponse(null);

    const payload = {
      anamnesis: anamnesis.trim(),
      physical_exam: physicalExam.trim() || null,
      diagnoses: diagnoses.map((d) => ({
        cie10_code: d.cie10_code.trim().toUpperCase(),
        diagnosis_type: d.diagnosis_type,
        is_primary: Boolean(d.is_primary),
      })),
      ant_hta: Boolean(antHta),
      ant_hta_years: antHta && antHtaYears ? Number(antHtaYears) : null,
      ant_hta_treatment: antHta ? Boolean(antHtaTreatment) : null,
      ant_hta_medication: antHta && antHtaMedication.trim() ? antHtaMedication.trim() : null,
      ant_dm: Boolean(antDm),
      ant_dm_years: antDm && antDmYears ? Number(antDmYears) : null,
      ant_dm_treatment: antDm ? Boolean(antDmTreatment) : null,
      ant_dm_medication: antDm && antDmMedication.trim() ? antDmMedication.trim() : null,
      ant_chronic: antChronic,
      ant_chronic_other: antChronic.includes('otra') && antChronicOther.trim() ? antChronicOther.trim() : null,
      ant_observations: antObservations.trim() || null,
      prescriptions: prescriptions.map((p) => ({
        generic_name: p.generic_name.trim(),
        concentration: p.concentration.trim(),
        form: p.form.trim(),
        quantity: Number(p.quantity),
        indications: p.indications.trim(),
      })),
    };

    try {
      const res = await apiRequest(`/api/doctor/appointments/${encodeURIComponent(selectedApptId)}/complete`, {
        method: 'POST',
        body: payload,
      });
      setCompletedResponse({
        message: res.payload?.message,
        requestId: res.requestId,
        data: res.payload?.data,
      });
      await fetchAgenda();
    } catch (err) {
      setCompleteError(err);
    } finally {
      setCompleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <span className="text-xs font-extrabold uppercase tracking-wider text-teal-700">
            Paso 3 del Flujo Clínico · Rol requerido: doctor {doctorId ? `(Doctor #${doctorId})` : ''}
          </span>
          <h1 className="text-2xl font-extrabold text-slate-900 mt-1">
            Consulta Médica, Formulario 002 (PDF) e Historial
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Agenda del día, atención clínica con CIE-10 y vademécum, evento{' '}
            <code className="font-mono text-xs">CitaCompletada</code>, streaming PDF e historial del paciente.
          </p>
        </div>

        {/* Pestañas internas */}
        <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl self-start">
          <button
            type="button"
            onClick={() => setActiveTab('agenda')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
              activeTab === 'agenda' ? 'bg-white text-teal-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Mis Citas Hoy
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('attend')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
              activeTab === 'attend' ? 'bg-white text-teal-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Atender Cita
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('history')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
              activeTab === 'history' ? 'bg-white text-teal-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Historial Clínico
          </button>
        </div>
      </div>

      {(!isAuthenticated || role !== 'doctor') && (
        <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 flex flex-wrap items-center justify-between gap-3 text-xs text-amber-900">
          <div>
            <strong>Control de acceso:</strong>{' '}
            {!isAuthenticated
              ? 'Inicia sesión como Médico para acceder a tus citas, cerrar consultas y descargar el PDF.'
              : `Tu sesión actual tiene rol "${getRoleLabel(role)}" (${role}). Este módulo requiere el rol "doctor".`}
          </div>
          <Link to="/login" className="px-3 py-1.5 rounded-lg bg-amber-600 text-white font-semibold">
            Cambiar a Médico
          </Link>
        </div>
      )}

      {pdfError && <AlertBanner error={pdfError} onClose={() => setPdfError(null)} />}

      {/* TAB 1: AGENDA DEL DÍA */}
      {activeTab === 'agenda' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Stethoscope className="w-5 h-5 text-teal-600" />
              <h2 className="font-bold text-slate-900">Agenda Médica de Hoy (GET /api/doctor/appointments)</h2>
            </div>
            <button
              type="button"
              onClick={fetchAgenda}
              disabled={loadingAgenda}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingAgenda ? 'animate-spin' : ''}`} />
              Actualizar
            </button>
          </div>

          {agendaError && <AlertBanner error={agendaError} />}

          {appointments.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 p-10 text-center text-xs text-slate-500">
              {loadingAgenda
                ? 'Consultando tus citas asignadas para hoy...'
                : 'No tienes citas agendadas para hoy. Puedes crear una desde Recepción asignándola a tu médico.'}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {appointments.map((appt) => {
                const vitals = appt.vital_signs || appt.vitalSigns;
                const patientName = appt.user?.nombres
                  ? `${appt.user.nombres} (C.I. ${appt.user.cedula})`
                  : getPatientDisplay(appt.user_id);

                return (
                  <div
                    key={appt.id}
                    className="rounded-2xl border border-slate-200 p-5 bg-slate-50/60 flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono font-bold text-sm text-slate-900">Cita #{appt.id}</span>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase ${
                            appt.status === 'completed'
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-sky-100 text-sky-800'
                          }`}
                        >
                          {appt.status}
                        </span>
                      </div>
                      <p className="font-bold text-slate-900 text-sm">{patientName}</p>
                      <p className="text-xs font-mono text-slate-500" title={appt.appointment_date}>
                        {formatClinicalDate(appt.appointment_date)}
                      </p>

                      {vitals ? (
                        <div className="rounded-xl bg-white border border-slate-200 p-3 text-xs space-y-1">
                          <p className="font-semibold text-teal-800">Signos Vitales de Triaje</p>
                          <div className="grid grid-cols-3 gap-1 font-mono text-[11px] text-slate-600">
                            <span>PA: {vitals.blood_pressure}</span>
                            <span>FC: {vitals.heart_rate} lpm</span>
                            <span>Temp: {vitals.temperature} °C</span>
                            <span>FR: {vitals.respiratory_rate} rpm</span>
                            <span>Peso: {vitals.weight_kg} kg</span>
                            <span>Talla: {vitals.height_cm} cm</span>
                          </div>
                          <p className="text-slate-700 pt-1 border-t border-slate-100">
                            <strong>Motivo:</strong> {vitals.reason_for_consultation}
                          </p>
                        </div>
                      ) : (
                        <p className="text-xs text-slate-400 italic">Sin signos vitales previos asociados.</p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-200/80">
                      {appt.status === 'scheduled' && (
                        <button
                          type="button"
                          onClick={() => startAttendAppointment(appt)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold cursor-pointer"
                        >
                          <ClipboardCheck className="w-3.5 h-3.5" />
                          Atender y Cerrar Cita
                        </button>
                      )}

                      {appt.status === 'completed' && (
                        <>
                          <button
                            type="button"
                            disabled={pdfLoadingId === appt.id}
                            onClick={() => handleOpenPdf(appt.id, false)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-xs font-semibold cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            {pdfLoadingId === appt.id ? 'Generando...' : 'Ver PDF 002'}
                          </button>
                          <button
                            type="button"
                            disabled={pdfLoadingId === appt.id}
                            onClick={() => handleOpenPdf(appt.id, true)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-xs font-semibold cursor-pointer"
                          >
                            <Download className="w-3.5 h-3.5" />
                            Descargar
                          </button>
                        </>
                      )}

                      <button
                        type="button"
                        onClick={() => openPatientHistory(appt.user_id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-600 hover:bg-slate-200/70 ml-auto cursor-pointer"
                      >
                        <History className="w-3.5 h-3.5" />
                        Historial
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: FORMULARIO DE ATENCIÓN CLÍNICA (POST /api/doctor/appointments/{id}/complete) */}
      {activeTab === 'attend' && (
        <form onSubmit={handleCompleteSubmit} className="space-y-6">
          {completeError && <AlertBanner error={completeError} />}

          {completedResponse?.data && (
            <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-emerald-900 font-bold">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                  <span>{completedResponse.message}</span>
                </div>
                <button
                  type="button"
                  onClick={() => handleOpenPdf(completedResponse.data.id, false)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5" />
                  Abrir PDF Formulario 002 (SFTP PC5)
                </button>
              </div>
              {completedResponse.data.evento && (
                <div className="rounded-xl bg-white/90 border border-emerald-200 p-3 text-xs font-mono text-slate-800">
                  <p className="font-sans font-semibold text-emerald-800 mb-1">
                    Evento de Dominio Emitido: {completedResponse.data.evento.nombre}
                  </p>
                  <div>
                    Transición: {completedResponse.data.evento.estado_anterior} →{' '}
                    <strong>{completedResponse.data.evento.estado_nuevo}</strong> · correlation_id:{' '}
                    {completedResponse.data.evento.correlation_id}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Selección de cita a cerrar */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Seleccionar cita programada (scheduled) de hoy
              </label>
              <select
                value={
                  appointments.some((a) => String(a.id) === String(selectedApptId) && a.status === 'scheduled')
                    ? selectedApptId
                    : ''
                }
                onChange={(e) => {
                  if (e.target.value) setSelectedApptId(e.target.value);
                }}
                className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm bg-white"
              >
                <option value="">-- Seleccionar de mi agenda o escribir ID a la derecha --</option>
                {appointments
                  .filter((a) => a.status === 'scheduled')
                  .map((a) => (
                    <option key={a.id} value={a.id}>
                      Cita #{a.id} · {a.user?.nombres || getPatientDisplay(a.user_id)} ({a.appointment_date})
                    </option>
                  ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">ID de Cita *</label>
              <input
                type="number"
                min={1}
                required
                value={selectedApptId}
                onChange={(e) => setSelectedApptId(e.target.value)}
                placeholder="Ej. 1"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-mono"
              />
            </div>
          </div>

          {/* Anamnesis y Examen Físico */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-extrabold text-slate-900">1. Anamnesis y Examen Físico</h2>
              <button
                type="button"
                onClick={fillClinicalTemplate}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-teal-50 hover:bg-teal-100 border border-teal-200 text-teal-800 text-xs font-bold transition cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Autocompletar plantilla clínica MSP
              </button>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-semibold text-slate-700">
                  Anamnesis (tercera persona, mín. 10 caracteres) *
                </label>
                <span className="text-[11px] font-mono text-slate-400">{anamnesis.length}/5000</span>
              </div>
              <textarea
                rows={4}
                minLength={10}
                maxLength={5000}
                required
                value={anamnesis}
                onChange={(e) => setAnamnesis(e.target.value)}
                placeholder='Ej: Paciente refiere cefalea pulsátil hemicraneal de 72 horas de evolución acompañada de fotofobia leve.'
                className={`w-full rounded-xl border px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 ${
                  firstPersonWarning
                    ? 'border-rose-400 bg-rose-50/40 focus:ring-rose-500'
                    : 'border-slate-300 focus:ring-teal-500'
                }`}
              />
              {firstPersonWarning ? (
                <p className="text-xs text-rose-700 font-medium mt-1">{firstPersonWarning}</p>
              ) : (
                <p className="text-[11px] text-slate-500 mt-1">
                  Validación activa <code className="font-mono">NoFirstPerson</code>: redactar en tercera persona.
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Examen Físico (opcional)</label>
              <textarea
                rows={3}
                maxLength={2000}
                value={physicalExam}
                onChange={(e) => setPhysicalExam(e.target.value)}
                placeholder="Ej: Paciente consciente, orientado, mucosas húmedas, ruidos cardíacos rítmicos sin soplos."
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
            </div>
          </div>

          {/* Diagnósticos CIE-10 */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-bold text-slate-900">2. Diagnósticos CIE-10 (1 a 10) *</h2>
                <p className="text-xs text-slate-500">Filtra el catálogo semilla CIE-10 o ingresa el código exacto.</p>
              </div>
              <button
                type="button"
                onClick={addDiagnosis}
                disabled={diagnoses.length >= 10}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-teal-50 hover:bg-teal-100 text-teal-800 text-xs font-semibold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Agregar diagnóstico
              </button>
            </div>

            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={cieSearch}
                onChange={(e) => setCieSearch(e.target.value)}
                placeholder="Filtrar opciones del selector CIE-10 por código o descripción (ej. migraña, J00, I10)..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 py-2 text-xs"
              />
            </div>

            <div className="space-y-3">
              {diagnoses.map((diag, idx) => (
                <div
                  key={idx}
                  className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 grid grid-cols-1 md:grid-cols-12 gap-3 items-center"
                >
                  <div className="md:col-span-5">
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Catálogo CIE-10</label>
                    <select
                      value={filteredCie10.some((c) => c.code === diag.cie10_code) ? diag.cie10_code : ''}
                      onChange={(e) => {
                        if (e.target.value) updateDiagnosis(idx, { cie10_code: e.target.value });
                      }}
                      className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs bg-white"
                    >
                      <option value="">-- Código manual ({diag.cie10_code || 'N/D'}) --</option>
                      {filteredCie10.map((c) => (
                        <option key={c.code} value={c.code}>
                          {c.code} — {c.description}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="md:col-span-2">
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Código *</label>
                    <input
                      type="text"
                      required
                      value={diag.cie10_code}
                      onChange={(e) => updateDiagnosis(idx, { cie10_code: e.target.value.toUpperCase() })}
                      className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-mono uppercase bg-white"
                    />
                  </div>

                  <div className="md:col-span-3">
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Tipo *</label>
                    <select
                      value={diag.diagnosis_type}
                      onChange={(e) => updateDiagnosis(idx, { diagnosis_type: e.target.value })}
                      className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs bg-white"
                    >
                      {DIAGNOSIS_TYPES.map((t) => (
                        <option key={t.value} value={t.value}>
                          {t.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="md:col-span-2 flex items-center justify-between gap-2 pt-4">
                    <label className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 cursor-pointer">
                      <input
                        type="radio"
                        name="primary_diagnosis"
                        checked={diag.is_primary}
                        onChange={() => updateDiagnosis(idx, { is_primary: true })}
                        className="accent-teal-600"
                      />
                      Principal
                    </label>
                    {diagnoses.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeDiagnosis(idx)}
                        className="p-1 text-rose-500 hover:text-rose-700 cursor-pointer"
                        title="Eliminar diagnóstico"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Antecedentes Patológicos */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-5">
            <h2 className="font-bold text-slate-900">3. Antecedentes Patológicos Personales</h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* HTA */}
              <div className="p-4 rounded-xl border border-slate-200 space-y-3">
                <label className="flex items-center justify-between cursor-pointer">
                  <span className="text-sm font-semibold text-slate-800">Hipertensión Arterial (HTA)</span>
                  <input
                    type="checkbox"
                    checked={antHta}
                    onChange={(e) => setAntHta(e.target.checked)}
                    className="w-4 h-4 accent-teal-600"
                  />
                </label>
                {antHta && (
                  <div className="space-y-2 pt-2 border-t border-slate-100 text-xs">
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-slate-600 mb-1">Años de evolución</label>
                        <input
                          type="number"
                          min={1}
                          max={100}
                          value={antHtaYears}
                          onChange={(e) => setAntHtaYears(e.target.value)}
                          className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5"
                        />
                      </div>
                      <label className="flex items-center gap-2 pt-5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={antHtaTreatment}
                          onChange={(e) => setAntHtaTreatment(e.target.checked)}
                          className="accent-teal-600"
                        />
                        <span>En tratamiento</span>
                      </label>
                    </div>
                    <input
                      type="text"
                      maxLength={200}
                      value={antHtaMedication}
                      onChange={(e) => setAntHtaMedication(e.target.value)}
                      placeholder="Medicación habitual HTA (ej. Losartán 50 mg)"
                      className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5"
                    />
                  </div>
                )}
              </div>

              {/* Diabetes Mellitus */}
              <div className="p-4 rounded-xl border border-slate-200 space-y-3">
                <label className="flex items-center justify-between cursor-pointer">
                  <span className="text-sm font-semibold text-slate-800">Diabetes Mellitus (DM)</span>
                  <input
                    type="checkbox"
                    checked={antDm}
                    onChange={(e) => setAntDm(e.target.checked)}
                    className="w-4 h-4 accent-teal-600"
                  />
                </label>
                {antDm && (
                  <div className="space-y-2 pt-2 border-t border-slate-100 text-xs">
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-slate-600 mb-1">Años de evolución</label>
                        <input
                          type="number"
                          min={1}
                          max={100}
                          value={antDmYears}
                          onChange={(e) => setAntDmYears(e.target.value)}
                          className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5"
                        />
                      </div>
                      <label className="flex items-center gap-2 pt-5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={antDmTreatment}
                          onChange={(e) => setAntDmTreatment(e.target.checked)}
                          className="accent-teal-600"
                        />
                        <span>En tratamiento</span>
                      </label>
                    </div>
                    <input
                      type="text"
                      maxLength={200}
                      value={antDmMedication}
                      onChange={(e) => setAntDmMedication(e.target.value)}
                      placeholder="Medicación habitual DM (ej. Metformina 850 mg)"
                      className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5"
                    />
                  </div>
                )}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-2">Otras condiciones crónicas</label>
              <div className="flex flex-wrap gap-2">
                {CHRONIC_CONDITIONS.map((cond) => {
                  const checked = antChronic.includes(cond.value);
                  return (
                    <button
                      key={cond.value}
                      type="button"
                      onClick={() => toggleChronic(cond.value)}
                      className={`px-3 py-1.5 rounded-full border text-xs font-medium transition cursor-pointer ${
                        checked
                          ? 'bg-teal-600 border-teal-600 text-white'
                          : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      {cond.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {antChronic.includes('otra') && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Especificar otra patología crónica
                </label>
                <input
                  type="text"
                  maxLength={300}
                  value={antChronicOther}
                  onChange={(e) => setAntChronicOther(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Observaciones de antecedentes</label>
              <textarea
                rows={2}
                maxLength={2000}
                value={antObservations}
                onChange={(e) => setAntObservations(e.target.value)}
                placeholder="Alergias medicamentosas, cirugías previas u observaciones relevantes..."
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          {/* Prescripciones / Receta médica */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Pill className="w-5 h-5 text-teal-600" />
                <div>
                  <h2 className="font-bold text-slate-900">4. Prescripción Farmacológica (Opcional, máx. 20)</h2>
                  <p className="text-xs text-slate-500">
                    Haz clic en un medicamento del vademécum para añadirlo o agrega una fila manual.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={addBlankPrescription}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-300 hover:bg-slate-50 text-xs font-semibold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Fila manual
              </button>
            </div>

            <div className="space-y-2">
              <input
                type="text"
                value={medSearch}
                onChange={(e) => setMedSearch(e.target.value)}
                placeholder="Buscar medicamento rápido (ej. Paracetamol, Amoxicilina, Losartán, Omeprazol)..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs"
              />
              <div className="flex flex-wrap gap-1.5">
                {filteredMedications.map((m, idx) => (
                  <button
                    key={`${m.generic_name}-${m.concentration}-${idx}`}
                    type="button"
                    onClick={() => addPrescriptionFromCatalog(m)}
                    className="px-2.5 py-1 rounded-lg bg-teal-50 hover:bg-teal-100 border border-teal-200 text-[11px] font-medium text-teal-900 cursor-pointer"
                  >
                    + {m.generic_name} {m.concentration} ({m.form})
                  </button>
                ))}
              </div>
            </div>

            {prescriptions.length > 0 && (
              <div className="space-y-3 pt-2">
                {prescriptions.map((p, idx) => (
                  <div
                    key={idx}
                    className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 space-y-3 text-xs"
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                      <div className="sm:col-span-2">
                        <label className="block font-semibold text-slate-600 mb-1">Nombre genérico *</label>
                        <input
                          type="text"
                          required
                          value={p.generic_name}
                          onChange={(e) => updatePrescription(idx, { generic_name: e.target.value })}
                          className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 bg-white"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-600 mb-1">Concentración *</label>
                        <input
                          type="text"
                          required
                          value={p.concentration}
                          onChange={(e) => updatePrescription(idx, { concentration: e.target.value })}
                          className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 bg-white"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-slate-600 mb-1">Forma / Cantidad *</label>
                        <div className="flex gap-1.5">
                          <input
                            type="text"
                            required
                            value={p.form}
                            onChange={(e) => updatePrescription(idx, { form: e.target.value })}
                            placeholder="Tableta"
                            className="w-2/3 rounded-lg border border-slate-300 px-2 py-1.5 bg-white"
                          />
                          <input
                            type="number"
                            min={1}
                            max={1000}
                            required
                            value={p.quantity}
                            onChange={(e) => updatePrescription(idx, { quantity: e.target.value })}
                            className="w-1/3 rounded-lg border border-slate-300 px-2 py-1.5 font-mono bg-white"
                          />
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        required
                        value={p.indications}
                        onChange={(e) => updatePrescription(idx, { indications: e.target.value })}
                        placeholder="Indicaciones posológicas detalladas..."
                        className="flex-1 rounded-lg border border-slate-300 px-2.5 py-1.5 bg-white"
                      />
                      <button
                        type="button"
                        onClick={() => removePrescription(idx)}
                        className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={completing || Boolean(firstPersonWarning)}
            className="w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl bg-teal-600 hover:bg-teal-700 disabled:opacity-60 text-white text-sm font-bold shadow-sm transition cursor-pointer"
          >
            <ClipboardCheck className="w-5 h-5" />
            <span>{completing ? 'Cerrando atención clínica...' : 'Completar Atención Médica y Emitir CitaCompletada'}</span>
          </button>
        </form>
      )}

      {/* TAB 3: HISTORIAL CLÍNICO (GET /api/patients/{user_id}/history) */}
      {activeTab === 'history' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-5">
          <div className="flex flex-wrap items-end gap-3">
            <div className="flex-1 min-w-[220px]">
              <label className="block text-xs font-semibold text-slate-700 mb-1">Paciente</label>
              <select
                value={SEEDED_PATIENTS.some((p) => String(p.id) === String(historyPatientId)) ? historyPatientId : 'custom'}
                onChange={(e) => {
                  if (e.target.value !== 'custom') {
                    setHistoryPatientId(e.target.value);
                    fetchPatientHistory(e.target.value);
                  }
                }}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
              >
                {SEEDED_PATIENTS.map((p) => (
                  <option key={p.id} value={p.id}>
                    #{p.id} · {p.nombres} (C.I. {p.cedula})
                  </option>
                ))}
                <option value="custom">Otro ID de paciente</option>
              </select>
            </div>
            <div className="w-36">
              <label className="block text-xs font-semibold text-slate-700 mb-1">user_id</label>
              <input
                type="number"
                min={1}
                value={historyPatientId}
                onChange={(e) => setHistoryPatientId(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-mono"
              />
            </div>
            <button
              type="button"
              onClick={() => fetchPatientHistory(historyPatientId)}
              disabled={loadingHistory}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer"
            >
              <History className="w-4 h-4" />
              {loadingHistory ? 'Consultando...' : 'Ver Historial'}
            </button>
          </div>

          {historyError && <AlertBanner error={historyError} />}

          {historyList.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 p-8 text-center text-xs text-slate-500">
              {loadingHistory
                ? 'Cargando expediente clínico...'
                : 'Selecciona un paciente y pulsa "Ver Historial" para listar sus atenciones registradas.'}
            </div>
          ) : (
            <div className="space-y-4">
              {historyList.map((entry) => {
                const vitals = entry.vital_signs || entry.vitalSigns;
                const diags = Array.isArray(entry.diagnoses) ? entry.diagnoses : [];
                const rx = Array.isArray(entry.prescriptions) ? entry.prescriptions : [];

                return (
                  <div key={entry.id} className="p-5 rounded-2xl border border-slate-200 bg-slate-50/60 space-y-3 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-sm text-slate-900">Cita #{entry.id}</span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                            entry.status === 'completed'
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-sky-100 text-sky-800'
                          }`}
                        >
                          {entry.status}
                        </span>
                        <span className="font-mono text-slate-500" title={entry.appointment_date}>
                          {formatClinicalDate(entry.appointment_date)}
                        </span>
                      </div>

                      {entry.status === 'completed' && (
                        <button
                          type="button"
                          onClick={() => handleOpenPdf(entry.id, false)}
                          className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-semibold cursor-pointer"
                        >
                          <FileText className="w-3.5 h-3.5" /> Formulario 002 (PDF)
                        </button>
                      )}
                    </div>

                    {entry.anamnesis && (
                      <div>
                        <span className="font-bold text-slate-800">Anamnesis:</span>{' '}
                        <span className="text-slate-700">{entry.anamnesis}</span>
                      </div>
                    )}

                    {vitals && (
                      <div className="font-mono text-[11px] text-slate-600 flex flex-wrap gap-3">
                        <span>PA: {vitals.blood_pressure}</span>
                        <span>FC: {vitals.heart_rate} lpm</span>
                        <span>Temp: {vitals.temperature} °C</span>
                        <span>Peso: {vitals.weight_kg} kg</span>
                      </div>
                    )}

                    {diags.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {diags.map((d, i) => (
                          <span
                            key={i}
                            className="px-2 py-0.5 rounded bg-teal-100 text-teal-900 font-medium"
                          >
                            {d.cie10_code} · {d.cie10_description || d.diagnosis_type}
                          </span>
                        ))}
                      </div>
                    )}

                    {rx.length > 0 && (
                      <div className="pt-2 border-t border-slate-200/80 space-y-1">
                        <p className="font-semibold text-slate-700">Prescripciones:</p>
                        {rx.map((r, i) => (
                          <p key={i} className="text-slate-600">
                            • <strong>{r.generic_name}</strong> {r.concentration} ({r.form}) × {r.quantity} — {r.indications}
                          </p>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Modal de Vista Previa del PDF Formulario 002 */}
      {pdfModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-4xl w-full h-[85vh] flex flex-col overflow-hidden">
            <div className="px-5 py-3 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h3 className="font-bold text-sm text-slate-900">
                  Formulario 002 · Cita #{pdfModal.appointmentId} (Streaming desde SFTP PC5)
                </h3>
                <p className="text-[11px] font-mono text-slate-500">X-Request-ID: {pdfModal.requestId}</p>
              </div>
              <div className="flex items-center gap-2">
                <a
                  href={pdfModal.objectUrl}
                  download={`formulario002_cita_${pdfModal.appointmentId}.pdf`}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-semibold"
                >
                  <Download className="w-3.5 h-3.5" /> Descargar PDF
                </a>
                <button
                  type="button"
                  onClick={() => {
                    URL.revokeObjectURL(pdfModal.objectUrl);
                    setPdfModal(null);
                  }}
                  className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>
            <iframe
              title="Formulario 002 PDF"
              src={pdfModal.objectUrl}
              className="flex-1 w-full bg-slate-100"
            />
          </div>
        </div>
      )}
    </div>
  );
}
