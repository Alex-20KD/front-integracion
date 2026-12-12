/**
 * Catálogos sincronizados con los Seeders y reglas de validación del backend MedTriaje.
 */

export const BACKEND_PRESETS = [
  {
    id: 'same-origin-nginx',
    label: 'Mismo Origen · Proxy Unificado NGINX (/api)',
    url: '/api',
    description: 'Recomendado: usa el mismo origen del Proxy NGINX (:8088) sin bloqueos CORS ni de cookies',
  },
  {
    id: 'tailscale-proxy',
    label: 'lenovo-ipslim3-c · Proxy NGINX en Tailscale',
    url: 'http://100.114.63.6:8088/api',
    description: 'Entrada unificada en Tailscale (balancea hacia 100.123.155.113:8080 y :8081)',
  },
  {
    id: 'localhost-proxy',
    label: 'lenovo-ipslim3-c · Fallback Local Proxy NGINX',
    url: 'http://localhost:8088/api',
    description: 'Acceso local al proxy NGINX en puerto 8088 en esta máquina',
  },
  {
    id: 'cachyos-inst1',
    label: 'cachyos-x8664 · Backend Laravel Instancia 1 (:8080)',
    url: 'http://100.123.155.113:8080',
    description: 'Diagnóstico directo contra la réplica 1 del backend en Tailscale',
  },
  {
    id: 'cachyos-inst2',
    label: 'cachyos-x8664 · Backend Laravel Instancia 2 (:8081)',
    url: 'http://100.123.155.113:8081',
    description: 'Diagnóstico directo contra la réplica 2 del backend en Tailscale',
  },
];

export const DEMO_STAFF = [
  {
    role: 'nurse',
    roleLabel: 'Enfermería',
    name: 'Enfermera Demo',
    email: 'enfermera@medtriaje.test',
    password: 'password123',
    description: 'Registro de triaje y signos vitales de pacientes',
  },
  {
    role: 'reception',
    roleLabel: 'Recepción',
    name: 'Recepcionista Demo',
    email: 'recepcion@medtriaje.test',
    password: 'password123',
    description: 'Agendamiento de citas, listado general y reportes',
  },
  {
    role: 'doctor',
    roleLabel: 'Médico',
    name: 'Dr. Carlos Mendoza',
    email: 'medico@medtriaje.test',
    password: 'password123',
    description: 'Atención clínica, cierre de cita, historial y PDF Formulario 002',
  },
];

export const SEEDED_PATIENTS = [
  { id: 1, cedula: '0102030405', nombres: 'María García López', edad: 34, sexo: 'Femenino', contacto: '0991234567' },
  { id: 2, cedula: '0605040302', nombres: 'Juan Pérez Martínez', edad: 45, sexo: 'Masculino', contacto: '0987654321' },
  { id: 3, cedula: '1710203040', nombres: 'Ana Torres Ruiz', edad: 28, sexo: 'Femenino', contacto: '0976543210' },
];

export const SEEDED_DOCTORS = [
  { id: 1, nombres: 'Dr. Carlos Mendoza', especialidad: 'Medicina General' },
  { id: 2, nombres: 'Dra. Lucía Ramírez', especialidad: 'Medicina Interna' },
];

export const ALLOWED_APPOINTMENT_TIMES = ['09:00', '09:30', '10:00', '10:30'];

export const DIAGNOSIS_TYPES = [
  { value: 'presuntivo_ingreso', label: 'Presuntivo de ingreso' },
  { value: 'definitivo_ingreso', label: 'Definitivo de ingreso' },
  { value: 'presuntivo_alta', label: 'Presuntivo de alta' },
  { value: 'definitivo_alta', label: 'Definitivo de alta' },
];

export const CHRONIC_CONDITIONS = [
  { value: 'tiroides', label: 'Enfermedad tiroidea' },
  { value: 'cardiopatia', label: 'Cardiopatía' },
  { value: 'cancer', label: 'Cáncer / Neoplasia' },
  { value: 'psiquiatrica', label: 'Patología psiquiátrica' },
  { value: 'vih', label: 'VIH' },
  { value: 'ets', label: 'ETS' },
  { value: 'otra', label: 'Otra patología crónica' },
];

export const CIE10_CATALOG = [
  { code: 'A09', description: 'Diarrea y gastroenteritis de presunto origen infeccioso' },
  { code: 'A15', description: 'Tuberculosis respiratoria confirmada bacteriológicamente' },
  { code: 'A90', description: 'Fiebre del dengue (dengue clásico)' },
  { code: 'A91', description: 'Fiebre del dengue hemorrágico' },
  { code: 'B34', description: 'Infección viral no especificada' },
  { code: 'B37', description: 'Candidiasis' },
  { code: 'B82', description: 'Parasitosis intestinal sin otra especificación' },
  { code: 'D50', description: 'Anemia por deficiencia de hierro' },
  { code: 'E03', description: 'Hipotiroidismo no especificado' },
  { code: 'E04', description: 'Bocio no tóxico no especificado' },
  { code: 'E10', description: 'Diabetes mellitus tipo 1' },
  { code: 'E11', description: 'Diabetes mellitus tipo 2' },
  { code: 'E44', description: 'Desnutrición proteico-calórica leve a moderada' },
  { code: 'E46', description: 'Desnutrición proteico-calórica no especificada' },
  { code: 'E55', description: 'Deficiencia de vitamina D' },
  { code: 'E66', description: 'Obesidad' },
  { code: 'E78', description: 'Trastornos del metabolismo de lipoproteínas (dislipidemia)' },
  { code: 'F32', description: 'Episodio depresivo' },
  { code: 'F41', description: 'Trastorno de ansiedad generalizada' },
  { code: 'F51', description: 'Trastornos no orgánicos del sueño (insomnio)' },
  { code: 'G43', description: 'Migraña' },
  { code: 'G44', description: 'Otros síndromes de cefalea' },
  { code: 'G47', description: 'Trastornos del sueño' },
  { code: 'H10', description: 'Conjuntivitis' },
  { code: 'H52', description: 'Trastornos de la refracción y de la acomodación' },
  { code: 'H60', description: 'Otitis externa' },
  { code: 'H65', description: 'Otitis media no supurativa' },
  { code: 'H66', description: 'Otitis media supurativa y no especificada' },
  { code: 'I10', description: 'Hipertensión esencial (primaria)' },
  { code: 'I11', description: 'Enfermedad cardíaca hipertensiva' },
  { code: 'I20', description: 'Angina de pecho' },
  { code: 'I25', description: 'Enfermedad isquémica crónica del corazón' },
  { code: 'I50', description: 'Insuficiencia cardíaca' },
  { code: 'I64', description: 'Accidente cerebrovascular no especificado' },
  { code: 'I84', description: 'Hemorroides' },
  { code: 'J00', description: 'Rinofaringitis aguda (resfriado común)' },
  { code: 'J01', description: 'Sinusitis aguda' },
  { code: 'J02', description: 'Faringitis aguda' },
  { code: 'J03', description: 'Amigdalitis aguda' },
  { code: 'J04', description: 'Laringitis y traqueítis agudas' },
  { code: 'J06', description: 'Infecciones agudas de las vías respiratorias superiores' },
  { code: 'J11', description: 'Influenza (gripe) con virus no identificado' },
  { code: 'J15', description: 'Neumonía bacteriana no clasificada' },
  { code: 'J18', description: 'Neumonía sin especificar organismo causal' },
  { code: 'J20', description: 'Bronquitis aguda' },
  { code: 'J30', description: 'Rinitis alérgica y vasomotora' },
  { code: 'J31', description: 'Rinitis, nasofaringitis y faringitis crónica' },
  { code: 'J40', description: 'Bronquitis no especificada como aguda o crónica' },
  { code: 'J42', description: 'Bronquitis crónica no especificada' },
  { code: 'J44', description: 'Enfermedad pulmonar obstructiva crónica (EPOC)' },
  { code: 'J45', description: 'Asma' },
  { code: 'K02', description: 'Caries dental' },
  { code: 'K04', description: 'Enfermedades de la pulpa y tejidos periapicales' },
  { code: 'K05', description: 'Gingivitis y enfermedades periodontales' },
  { code: 'K21', description: 'Enfermedad de reflujo gastroesofágico' },
  { code: 'K25', description: 'Úlcera gástrica' },
  { code: 'K26', description: 'Úlcera duodenal' },
  { code: 'K29', description: 'Gastritis y duodenitis' },
  { code: 'K30', description: 'Dispepsia funcional' },
  { code: 'K35', description: 'Apendicitis aguda' },
  { code: 'K40', description: 'Hernia inguinal' },
  { code: 'K59', description: 'Otros trastornos funcionales del intestino (estreñimiento)' },
  { code: 'K76', description: 'Hígado graso no alcohólico (esteatosis hepática)' },
  { code: 'K80', description: 'Colelitiasis (cálculos biliares)' },
  { code: 'K92', description: 'Otras enfermedades del sistema digestivo' },
  { code: 'L02', description: 'Absceso cutáneo, furúnculo y ántrax' },
  { code: 'L20', description: 'Dermatitis atópica' },
  { code: 'L23', description: 'Dermatitis alérgica de contacto' },
  { code: 'L30', description: 'Dermatitis no especificada' },
  { code: 'L50', description: 'Urticaria' },
  { code: 'L60', description: 'Trastornos de las uñas (onicomicosis)' },
  { code: 'L70', description: 'Acné' },
  { code: 'M13', description: 'Artritis no especificada' },
  { code: 'M15', description: 'Poliartrosis' },
  { code: 'M25', description: 'Trastornos articulares no clasificados' },
  { code: 'M42', description: 'Osteocondrosis de la columna vertebral' },
  { code: 'M54', description: 'Dorsalgia (dolor de espalda / lumbalgia)' },
  { code: 'M62', description: 'Otros trastornos de los músculos (espasmo muscular)' },
  { code: 'M79', description: 'Otros trastornos de tejidos blandos (mialgia)' },
  { code: 'N12', description: 'Nefritis tubulointersticial no especificada' },
  { code: 'N30', description: 'Cistitis' },
  { code: 'N39', description: 'Infección de vías urinarias, sitio no especificado' },
  { code: 'N72', description: 'Enfermedad inflamatoria del cuello uterino (cervicitis)' },
  { code: 'N76', description: 'Otras afecciones inflamatorias de la vagina (vaginitis)' },
  { code: 'N92', description: 'Menstruación excesiva, frecuente e irregular' },
  { code: 'N94', description: 'Dolor y otras afecciones del aparato genital femenino (dismenorrea)' },
  { code: 'O23', description: 'Infecciones de las vías genitourinarias en el embarazo' },
  { code: 'O80', description: 'Parto único espontáneo' },
  { code: 'R05', description: 'Tos' },
  { code: 'R10', description: 'Dolor abdominal y pélvico' },
  { code: 'R11', description: 'Náusea y vómito' },
  { code: 'R42', description: 'Mareo y desvanecimiento (vértigo)' },
  { code: 'R50', description: 'Fiebre de origen desconocido' },
  { code: 'R51', description: 'Cefalea' },
  { code: 'R53', description: 'Malestar y fatiga' },
  { code: 'S00', description: 'Traumatismo superficial de la cabeza' },
  { code: 'S61', description: 'Herida de la muñeca y de la mano' },
  { code: 'S93', description: 'Luxación, esguince y torcedura del tobillo' },
  { code: 'T14', description: 'Traumatismo de región no especificada' },
  { code: 'T78', description: 'Efectos adversos no clasificados (reacción alérgica)' },
  { code: 'Z00', description: 'Examen general e investigación de personas sin quejas' },
  { code: 'Z01', description: 'Otros exámenes especiales e investigaciones' },
  { code: 'Z30', description: 'Atención para anticoncepción (planificación familiar)' },
  { code: 'Z34', description: 'Supervisión de embarazo normal' },
  { code: 'Z71', description: 'Personas en contacto con servicios de salud para consejería' },
  { code: 'Z76', description: 'Personas en contacto con servicios de salud por otras circunstancias' },
];

export const MEDICATIONS_CATALOG = [
  { generic_name: 'Paracetamol', concentration: '500 mg', form: 'Tableta', route: 'Oral', category: 'Analgésico / Antipirético' },
  { generic_name: 'Paracetamol', concentration: '120 mg/5 ml', form: 'Jarabe', route: 'Oral', category: 'Analgésico / Antipirético' },
  { generic_name: 'Ibuprofeno', concentration: '400 mg', form: 'Tableta', route: 'Oral', category: 'AINE' },
  { generic_name: 'Ibuprofeno', concentration: '200 mg/5 ml', form: 'Suspensión', route: 'Oral', category: 'AINE' },
  { generic_name: 'Ácido acetilsalicílico', concentration: '100 mg', form: 'Tableta', route: 'Oral', category: 'Antiagregante plaquetario' },
  { generic_name: 'Metamizol', concentration: '500 mg', form: 'Tableta', route: 'Oral', category: 'Analgésico / Antipirético' },
  { generic_name: 'Diclofenaco', concentration: '50 mg', form: 'Tableta', route: 'Oral', category: 'AINE' },
  { generic_name: 'Naproxeno', concentration: '250 mg', form: 'Tableta', route: 'Oral', category: 'AINE' },
  { generic_name: 'Amoxicilina', concentration: '500 mg', form: 'Cápsula', route: 'Oral', category: 'Antibiótico' },
  { generic_name: 'Amoxicilina + Ácido clavulánico', concentration: '875 mg/125 mg', form: 'Tableta', route: 'Oral', category: 'Antibiótico' },
  { generic_name: 'Azitromicina', concentration: '500 mg', form: 'Tableta', route: 'Oral', category: 'Antibiótico' },
  { generic_name: 'Ciprofloxacino', concentration: '500 mg', form: 'Tableta', route: 'Oral', category: 'Antibiótico' },
  { generic_name: 'Metronidazol', concentration: '500 mg', form: 'Tableta', route: 'Oral', category: 'Antibiótico / Antiparasitario' },
  { generic_name: 'Cefalexina', concentration: '500 mg', form: 'Cápsula', route: 'Oral', category: 'Antibiótico' },
  { generic_name: 'Ceftriaxona', concentration: '1 g', form: 'Polvo para solución inyectable', route: 'IV / IM', category: 'Antibiótico' },
  { generic_name: 'Losartán', concentration: '50 mg', form: 'Tableta', route: 'Oral', category: 'Antihipertensivo' },
  { generic_name: 'Enalapril', concentration: '10 mg', form: 'Tableta', route: 'Oral', category: 'Antihipertensivo' },
  { generic_name: 'Amlodipino', concentration: '5 mg', form: 'Tableta', route: 'Oral', category: 'Antihipertensivo' },
  { generic_name: 'Hidroclorotiazida', concentration: '25 mg', form: 'Tableta', route: 'Oral', category: 'Diurético / Antihipertensivo' },
  { generic_name: 'Metformina', concentration: '850 mg', form: 'Tableta', route: 'Oral', category: 'Antidiabético' },
  { generic_name: 'Glibenclamida', concentration: '5 mg', form: 'Tableta', route: 'Oral', category: 'Antidiabético' },
  { generic_name: 'Insulina NPH', concentration: '100 UI/ml', form: 'Suspensión inyectable', route: 'SC', category: 'Antidiabético' },
  { generic_name: 'Omeprazol', concentration: '20 mg', form: 'Cápsula', route: 'Oral', category: 'Antiulceroso' },
  { generic_name: 'Metoclopramida', concentration: '10 mg', form: 'Tableta', route: 'Oral', category: 'Antiemético' },
  { generic_name: 'Sales de rehidratación oral', concentration: 'Polvo', form: 'Polvo para solución oral', route: 'Oral', category: 'Rehidratación' },
  { generic_name: 'Salbutamol', concentration: '100 mcg/dosis', form: 'Inhalador', route: 'Inhalatoria', category: 'Broncodilatador' },
  { generic_name: 'Loratadina', concentration: '10 mg', form: 'Tableta', route: 'Oral', category: 'Antihistamínico' },
  { generic_name: 'Cetirizina', concentration: '10 mg', form: 'Tableta', route: 'Oral', category: 'Antihistamínico' },
  { generic_name: 'Prednisona', concentration: '20 mg', form: 'Tableta', route: 'Oral', category: 'Corticosteroide' },
  { generic_name: 'Sulfato ferroso', concentration: '300 mg', form: 'Tableta', route: 'Oral', category: 'Hierro / Antianémico' },
  { generic_name: 'Ácido fólico', concentration: '1 mg', form: 'Tableta', route: 'Oral', category: 'Vitamina' },
  { generic_name: 'Albendazol', concentration: '400 mg', form: 'Tableta', route: 'Oral', category: 'Antiparasitario' },
];

/**
 * Réplica exacta de App\Rules\NoFirstPerson en el cliente para advertir en tiempo real.
 */
export function checkFirstPersonAnamnesis(text) {
  if (!text || !text.trim()) return null;
  const patterns = [
    /^\s*(yo\s)/i,
    /^\s*tengo\s/i,
    /^\s*me\s+(duele|duelen|siento|encuentro|molesta|molestan)\s/i,
    /^\s*siento\s/i,
    /^\s*sufro\s/i,
    /^\s*estoy\s/i,
    /\btengo\b/i,
    /\bme duele\b/i,
    /\bme siento\b/i,
    /\bsufro de\b/i,
    /\bmi enfermedad\b/i,
    /\byo tengo\b/i,
  ];
  for (const pattern of patterns) {
    if (pattern.test(text)) {
      return 'La anamnesis debe redactarse en tercera persona (ej: "Paciente refiere dolor de cabeza") o como síntoma ("Cefalea intensa"). El backend rechaza primera persona.';
    }
  }
  return null;
}

export function getPatientDisplay(userId) {
  const found = SEEDED_PATIENTS.find((p) => Number(p.id) === Number(userId));
  return found ? `${found.nombres} (C.I. ${found.cedula})` : `Paciente ID #${userId}`;
}

export function getDoctorDisplay(doctorId) {
  const found = SEEDED_DOCTORS.find((d) => Number(d.id) === Number(doctorId));
  return found ? `${found.nombres} · ${found.especialidad}` : `Médico ID #${doctorId}`;
}

export function getRoleLabel(role) {
  const map = {
    nurse: 'Enfermería',
    reception: 'Recepción',
    doctor: 'Médico',
  };
  return map[role] || role || 'Sin rol';
}

export function formatClinicalDate(isoString) {
  if (!isoString) return 'Sin fecha';
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return String(isoString);
  return d.toLocaleString('es-EC', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}
