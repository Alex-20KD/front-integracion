import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, HeartPulse, Phone, Scale, Sparkles, Thermometer, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { SEEDED_PATIENTS, getPatientDisplay, getRoleLabel } from '../data/catalogs';
import { apiRequest } from '../services/api';
import AlertBanner from '../components/AlertBanner';

function evalRange(value, min, max, normalMin, normalMax, unit) {
  const num = parseFloat(value);
  if (value === '' || Number.isNaN(num)) return { tone: 'neutral', text: `Rango válido: ${min}–${max} ${unit}` };
  if (num < min || num > max) {
    return { tone: 'error', text: `Fuera de rango fisiológico (${min}–${max} ${unit})` };
  }
  if (normalMin !== undefined && (num < normalMin || num > normalMax)) {
    return { tone: 'warn', text: `Alerta clínica (normal: ${normalMin}–${normalMax} ${unit})` };
  }
  return { tone: 'ok', text: `Parámetro normal (${normalMin ?? min}–${normalMax ?? max} ${unit})` };
}

export default function NursingPage() {
  const { isAuthenticated, role } = useAuth();

  const [userId, setUserId] = useState('1');
  const [cedulaQuery, setCedulaQuery] = useState('');
  const [cedulaFeedback, setCedulaFeedback] = useState(null);
  const [bloodPressure, setBloodPressure] = useState('120/80');
  const [heartRate, setHeartRate] = useState('74');
  const [respiratoryRate, setRespiratoryRate] = useState('16');
  const [temperature, setTemperature] = useState('36.7');
  const [weightKg, setWeightKg] = useState('68.5');
  const [heightCm, setHeightCm] = useState('165');
  const [reason, setReason] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [lastCreated, setLastCreated] = useState(null);
  const [sessionRecords, setSessionRecords] = useState([]);

  const selectedSeededPatient = useMemo(
    () => SEEDED_PATIENTS.find((p) => String(p.id) === String(userId)) || null,
    [userId]
  );

  const bmiInfo = useMemo(() => {
    const w = parseFloat(weightKg);
    const h = parseFloat(heightCm);
    if (!w || !h || h < 30) return null;
    const bmi = w / Math.pow(h / 100, 2);
    let label = 'Peso normal';
    let color = 'bg-emerald-500 text-emerald-800 bg-emerald-50 border-emerald-200';
    if (bmi < 18.5) {
      label = 'Bajo peso';
      color = 'bg-sky-500 text-sky-800 bg-sky-50 border-sky-200';
    } else if (bmi >= 25 && bmi < 30) {
      label = 'Sobrepeso';
      color = 'bg-amber-500 text-amber-800 bg-amber-50 border-amber-200';
    } else if (bmi >= 30) {
      label = 'Obesidad';
      color = 'bg-rose-500 text-rose-800 bg-rose-50 border-rose-200';
    }
    const pct = Math.min(100, Math.max(8, Math.round(((bmi - 14) / 26) * 100)));
    return { value: bmi.toFixed(1), label, color, pct };
  }, [weightKg, heightCm]);

  const bpStatus = useMemo(() => {
    if (!bloodPressure) return { tone: 'neutral', text: 'Sistólica 60–250 / Diastólica 40–150' };
    const match = bloodPressure.match(/^(\d{2,3})\/(\d{2,3})$/);
    if (!match) return { tone: 'error', text: 'Usa formato sistólica/diastólica (ej. 120/80).' };
    const sys = Number(match[1]);
    const dia = Number(match[2]);
    if (sys < 60 || sys > 250) return { tone: 'error', text: 'Sistólica fuera de rango (60–250 mmHg).' };
    if (dia < 40 || dia > 150) return { tone: 'error', text: 'Diastólica fuera de rango (40–150 mmHg).' };
    if (sys <= dia) return { tone: 'error', text: 'La sistólica debe ser mayor que la diastólica.' };
    if (sys >= 140 || dia >= 90) return { tone: 'warn', text: 'Valores compatibles con hipertensión.' };
    return { tone: 'ok', text: 'Presión arterial dentro del rango normal.' };
  }, [bloodPressure]);

  const hrStatus = useMemo(() => evalRange(heartRate, 30, 250, 60, 100, 'lpm'), [heartRate]);
  const rrStatus = useMemo(() => evalRange(respiratoryRate, 8, 40, 12, 20, 'rpm'), [respiratoryRate]);
  const tempStatus = useMemo(() => evalRange(temperature, 34, 42, 36.1, 37.3, '°C'), [temperature]);

  const fillClinicalSample = () => {
    setBloodPressure('118/76');
    setHeartRate('72');
    setRespiratoryRate('16');
    setTemperature('36.6');
    setWeightKg('66.5');
    setHeightCm('164');
    setReason('Cefalea frontal persistente de 48 horas de evolución acompañada de fotofobia leve sin fiebre.');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    setLastCreated(null);

    try {
      const res = await apiRequest('/api/triage/vital-signs', {
        method: 'POST',
        body: {
          user_id: Number(userId),
          blood_pressure: bloodPressure.trim(),
          heart_rate: Number(heartRate),
          respiratory_rate: Number(respiratoryRate),
          temperature: Number(temperature),
          weight_kg: Number(weightKg),
          height_cm: Number(heightCm),
          reason_for_consultation: reason.trim(),
        },
      });

      const created = res.payload?.data;
      setLastCreated({
        message: res.payload?.message,
        requestId: res.requestId,
        upstreamAddr: res.upstreamAddr,
        data: created,
      });
      if (created) {
        setSessionRecords((prev) => [created, ...prev]);
      }
      setReason('');
    } catch (err) {
      setError(err);
    } finally {
      setSubmitting(false);
    }
  };

  const toneInputClass = (tone) => {
    if (tone === 'error') return 'border-rose-400 bg-rose-50/40 focus:ring-rose-500';
    if (tone === 'warn') return 'border-amber-400 bg-amber-50/40 focus:ring-amber-500';
    if (tone === 'ok') return 'border-emerald-300 bg-white focus:ring-teal-500';
    return 'border-slate-300 bg-white focus:ring-teal-500';
  };

  const toneHintClass = (tone) => {
    if (tone === 'error') return 'text-rose-700 font-semibold';
    if (tone === 'warn') return 'text-amber-700 font-semibold';
    if (tone === 'ok') return 'text-emerald-700 font-medium';
    return 'text-slate-500';
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <span className="text-xs font-extrabold uppercase tracking-wider text-teal-700">
            Paso 1 del Flujo Clínico · Rol requerido: nurse
          </span>
          <h1 className="text-2xl font-extrabold text-slate-900 mt-1">
            Enfermería — Triaje y Signos Vitales
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Registra signos vitales validados en{' '}
            <code className="font-mono text-xs bg-slate-100 px-1.5 py-0.5 rounded">POST /api/triage/vital-signs</code>{' '}
            en estado <code className="font-mono text-xs">pending</code> para su vinculación automática en Recepción.
          </p>
        </div>

        <button
          type="button"
          onClick={fillClinicalSample}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-teal-200 bg-teal-50 hover:bg-teal-100 text-teal-800 text-xs font-bold transition cursor-pointer shrink-0"
        >
          <Sparkles className="w-3.5 h-3.5" />
          Autocompletar ejemplo clínico
        </button>
      </div>

      {(!isAuthenticated || role !== 'nurse') && (
        <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 flex flex-wrap items-center justify-between gap-3 text-xs text-amber-900">
          <div>
            <strong>Control de acceso por rol (RBAC):</strong>{' '}
            {!isAuthenticated
              ? 'No has iniciado sesión. El backend responderá 401 Unauthorized si envías el formulario.'
              : `Tu rol actual es "${getRoleLabel(role)}" (${role}), y este endpoint exige el rol "nurse".`}
          </div>
          <Link
            to="/login"
            className="px-3.5 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold"
          >
            Cambiar a Enfermería
          </Link>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Formulario clínico de signos vitales */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-2 bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-5"
        >
          {error && <AlertBanner error={error} />}
          {lastCreated && (
            <AlertBanner
              type="success"
              title={lastCreated.message}
              message={`Triaje #${lastCreated.data?.id} creado en estado "${lastCreated.data?.status}" para ${getPatientDisplay(lastCreated.data?.user_id)}.`}
              requestId={lastCreated.requestId}
              upstreamAddr={lastCreated.upstreamAddr}
            />
          )}

          {/* Búsqueda rápida por Cédula + Ficha visual del paciente */}
          <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4 space-y-3">
            <div className="flex flex-wrap items-end gap-2">
              <div className="flex-1 min-w-[200px]">
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Buscar paciente por número de cédula
                </label>
                <input
                  type="text"
                  value={cedulaQuery}
                  onChange={(e) => {
                    setCedulaQuery(e.target.value);
                    setCedulaFeedback(null);
                  }}
                  placeholder="Ej: 0102030405, 0605040302 o 1710203040"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-mono"
                />
              </div>
              <button
                type="button"
                onClick={() => {
                  const found = SEEDED_PATIENTS.find((p) => p.cedula === cedulaQuery.trim());
                  if (found) {
                    setUserId(String(found.id));
                    setCedulaFeedback({ ok: true, msg: `Paciente localizado: ${found.nombres}` });
                  } else {
                    setCedulaFeedback({
                      ok: false,
                      msg: 'Cédula no encontrada en catálogo semilla; puedes ingresar el user_id directo abajo.',
                    });
                  }
                }}
                className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
              >
                Buscar Cédula
              </button>
            </div>

            {cedulaFeedback && (
              <p className={`text-xs font-semibold ${cedulaFeedback.ok ? 'text-emerald-700' : 'text-amber-700'}`}>
                {cedulaFeedback.msg}
              </p>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end pt-1">
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-slate-700 mb-1">Seleccionar paciente registrado</label>
                <select
                  value={selectedSeededPatient ? userId : 'custom'}
                  onChange={(e) => {
                    if (e.target.value !== 'custom') setUserId(e.target.value);
                  }}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                >
                  {SEEDED_PATIENTS.map((p) => (
                    <option key={p.id} value={p.id}>
                      #{p.id} · {p.nombres} (C.I. {p.cedula})
                    </option>
                  ))}
                  <option value="custom">Otro ID de paciente en BD...</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  ID Paciente (<code className="font-mono">user_id</code>)
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="number"
                    min={1}
                    required
                    value={userId}
                    onChange={(e) => setUserId(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-white pl-9 pr-3 py-2 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-teal-500"
                  />
                </div>
              </div>
            </div>

            {/* Ficha visual del paciente seleccionado */}
            {selectedSeededPatient && (
              <div className="mt-2 rounded-xl bg-white border border-teal-200/80 p-3.5 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-teal-100 text-teal-800 font-extrabold text-sm flex items-center justify-center">
                    {selectedSeededPatient.nombres
                      .split(' ')
                      .slice(0, 2)
                      .map((w) => w[0])
                      .join('')}
                  </div>
                  <div>
                    <p className="text-sm font-extrabold text-slate-900">{selectedSeededPatient.nombres}</p>
                    <p className="text-xs text-slate-500">
                      C.I. <span className="font-mono font-semibold text-slate-700">{selectedSeededPatient.cedula}</span>{' '}
                      · {selectedSeededPatient.edad} años · {selectedSeededPatient.sexo}
                    </p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-mono text-teal-700 bg-teal-50 px-2.5 py-1 rounded-lg">
                  <Phone className="w-3 h-3" /> {selectedSeededPatient.contacto}
                </span>
              </div>
            )}
          </div>

          {/* Parámetros fisiológicos con semáforo clínico en tiempo real */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Presión Arterial (mmHg) *</label>
              <input
                type="text"
                required
                value={bloodPressure}
                onChange={(e) => setBloodPressure(e.target.value)}
                placeholder="120/80"
                className={`w-full rounded-xl border px-3 py-2 text-sm font-mono focus:outline-none focus:ring-2 ${toneInputClass(
                  bpStatus.tone
                )}`}
              />
              <p className={`text-[11px] mt-1 ${toneHintClass(bpStatus.tone)}`}>{bpStatus.text}</p>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Frecuencia Cardíaca (lpm) *</label>
              <input
                type="number"
                min={30}
                max={250}
                required
                value={heartRate}
                onChange={(e) => setHeartRate(e.target.value)}
                className={`w-full rounded-xl border px-3 py-2 text-sm font-mono focus:outline-none focus:ring-2 ${toneInputClass(
                  hrStatus.tone
                )}`}
              />
              <p className={`text-[11px] mt-1 ${toneHintClass(hrStatus.tone)}`}>{hrStatus.text}</p>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Frec. Respiratoria (rpm) *</label>
              <input
                type="number"
                min={8}
                max={40}
                required
                value={respiratoryRate}
                onChange={(e) => setRespiratoryRate(e.target.value)}
                className={`w-full rounded-xl border px-3 py-2 text-sm font-mono focus:outline-none focus:ring-2 ${toneInputClass(
                  rrStatus.tone
                )}`}
              />
              <p className={`text-[11px] mt-1 ${toneHintClass(rrStatus.tone)}`}>{rrStatus.text}</p>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Temperatura (°C) *</label>
              <div className="relative">
                <Thermometer className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="number"
                  step="0.1"
                  min={34}
                  max={42}
                  required
                  value={temperature}
                  onChange={(e) => setTemperature(e.target.value)}
                  className={`w-full rounded-xl border pl-9 pr-3 py-2 text-sm font-mono focus:outline-none focus:ring-2 ${toneInputClass(
                    tempStatus.tone
                  )}`}
                />
              </div>
              <p className={`text-[11px] mt-1 ${toneHintClass(tempStatus.tone)}`}>{tempStatus.text}</p>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Peso (kg) *</label>
              <div className="relative">
                <Scale className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="number"
                  step="0.1"
                  min={1}
                  max={300}
                  required
                  value={weightKg}
                  onChange={(e) => setWeightKg(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 pl-9 pr-3 py-2 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>
              <p className="text-[11px] text-slate-500 mt-1">Rango: 1 – 300 kg</p>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Talla (cm) *</label>
              <input
                type="number"
                step="0.1"
                min={30}
                max={250}
                required
                value={heightCm}
                onChange={(e) => setHeightCm(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-teal-500"
              />
              <p className="text-[11px] text-slate-500 mt-1">Rango: 30 – 250 cm</p>
            </div>
          </div>

          {/* Indicador visual de IMC */}
          {bmiInfo && (
            <div className="rounded-2xl bg-slate-50 border border-slate-200 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="text-xs">
                <span className="text-slate-500 font-medium">Índice de Masa Corporal (IMC): </span>
                <strong className="font-mono text-sm text-slate-900">{bmiInfo.value} kg/m²</strong>
                <span className="ml-2 px-2 py-0.5 rounded-full text-[11px] font-bold bg-teal-100 text-teal-800">
                  {bmiInfo.label}
                </span>
              </div>
              <div className="w-full sm:w-48 h-2 rounded-full bg-slate-200 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-sky-500 via-emerald-500 to-amber-500 transition-all duration-300"
                  style={{ width: `${bmiInfo.pct}%` }}
                />
              </div>
            </div>
          )}

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-bold text-slate-700">Motivo de consulta *</label>
              <span className="text-[11px] font-mono text-slate-400">{reason.length}/1000</span>
            </div>
            <textarea
              rows={3}
              maxLength={1000}
              required
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Ej: Cefalea frontal intensa de 48 horas de evolución acompañada de mareo leve."
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-2xl bg-gradient-to-r from-teal-600 to-teal-700 hover:from-teal-700 hover:to-teal-800 disabled:opacity-60 text-white text-sm font-bold shadow-sm transition cursor-pointer"
          >
            <HeartPulse className="w-4 h-4" />
            <span>{submitting ? 'Guardando signos vitales...' : 'Guardar Triaje (Estado: Pending)'}</span>
          </button>
        </form>

        {/* Panel lateral de registros creados en sesión */}
        <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-extrabold text-sm text-slate-900">Triajes Registrados en Sesión</h2>
            <span className="text-xs font-mono px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-bold">
              {sessionRecords.length}
            </span>
          </div>
          {sessionRecords.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 p-8 text-center text-xs text-slate-500 leading-relaxed">
              Los signos vitales guardados aparecerán aquí con su ID asignado por MySQL (<code className="font-mono">void</code>).
            </div>
          ) : (
            <div className="space-y-3 max-h-[520px] overflow-y-auto pr-1">
              {sessionRecords.map((rec) => (
                <div key={rec.id} className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2 text-xs animate-fade-in">
                  <div className="flex items-center justify-between">
                    <span className="font-extrabold text-slate-900 flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      Triaje #{rec.id}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 font-mono text-[10px] uppercase font-extrabold">
                      {rec.status}
                    </span>
                  </div>
                  <p className="font-bold text-teal-800">{getPatientDisplay(rec.user_id)}</p>
                  <div className="grid grid-cols-2 gap-1.5 font-mono text-[11px] text-slate-600 bg-white p-2.5 rounded-xl border border-slate-200/70">
                    <span>PA: {rec.blood_pressure}</span>
                    <span>FC: {rec.heart_rate} lpm</span>
                    <span>Temp: {rec.temperature} °C</span>
                    <span>FR: {rec.respiratory_rate} rpm</span>
                    <span>Peso: {rec.weight_kg} kg</span>
                    <span>Talla: {rec.height_cm} cm</span>
                  </div>
                  <p className="text-slate-700 pt-1">{rec.reason_for_consultation}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
