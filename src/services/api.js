/**
 * Servicio HTTP centralizado para MedTriaje sobre Tailscale.
 *
 * Topología:
 * - desktop-9bjbvoa (100.108.93.56): Proxy Inverso NGINX (:8088) + Frontend (:8080)
 * - cachyos-x8664    (100.123.155.113): Backend Laravel (:8080 y :8081)
 * - void             (100.90.47.78): Base de Datos MySQL (:3306)
 *
 * Características:
 * - Por defecto utiliza VITE_API_BASE_URL=/api (mismo origen a través de NGINX :8088)
 *   para evitar cualquier bloqueo CORS o de cookies con Laravel Sanctum.
 * - Soporta también URLs explícitas (http://100.108.93.56:8088/api o http://localhost:8088/api).
 * - Inyecta siempre X-Request-ID (crypto.randomUUID()) y captura X-Upstream-Addr / X-Upstream-Status.
 */

const STORAGE_TARGET_OVERRIDE = 'medtriaje_tailscale_target';
const STORAGE_DIRECT_MODE = 'medtriaje_tailscale_direct';
const STORAGE_TOKEN = 'medtriaje_token';

// Limpiar cualquier clave heredada de versiones previas en localStorage
try {
  if (typeof localStorage !== 'undefined') {
    localStorage.removeItem('medtriaje_backend_url');
    localStorage.removeItem('medtriaje_direct_fetch');
  }
} catch {
  // ignore
}

const RAW_ENV_BASE = (import.meta.env.VITE_API_BASE_URL || '/api').trim();
const DEFAULT_DIRECT_FETCH = String(import.meta.env.VITE_DIRECT_FETCH || 'false').toLowerCase() === 'true';

/**
 * Normaliza un valor de base URL:
 * - '/api' o '' -> '' (mismo origen relativo)
 * - 'http://100.108.93.56:8088/api' -> 'http://100.108.93.56:8088'
 * - 'http://localhost:8088/api' -> 'http://localhost:8088'
 */
function normalizeOriginTarget(value) {
  if (!value) return '';
  const trimmed = value.trim().replace(/\/+$/, '');
  if (trimmed === '' || trimmed === '/api') return '';
  if (trimmed.endsWith('/api')) {
    return trimmed.slice(0, -4);
  }
  return trimmed;
}

const DEFAULT_ENV_ORIGIN = normalizeOriginTarget(RAW_ENV_BASE);

let apiLogs = [];
const listeners = new Set();

function emitLogs() {
  const snapshot = [...apiLogs];
  listeners.forEach((fn) => fn(snapshot));
}

export function subscribeApiLogs(callback) {
  listeners.add(callback);
  callback([...apiLogs]);
  return () => listeners.delete(callback);
}

export function clearApiLogs() {
  apiLogs = [];
  emitLogs();
}

function pushApiLog(entry) {
  apiLogs = [entry, ...apiLogs].slice(0, 50);
  emitLogs();
}

export function getDefaultBackendUrl() {
  return DEFAULT_ENV_ORIGIN || '/api (Mismo Origen NGINX :8088)';
}

/**
 * Devuelve '' cuando está en modo mismo origen (/api relativo al proxy NGINX :8088),
 * o una URL base explícita (ej. 'http://100.108.93.56:8088') si se sobreescribió.
 */
export function getBackendUrl() {
  const saved = localStorage.getItem(STORAGE_TARGET_OVERRIDE);
  if (saved !== null) {
    return normalizeOriginTarget(saved);
  }
  return DEFAULT_ENV_ORIGIN;
}

export function getBackendDisplayLabel() {
  const active = getBackendUrl();
  if (!active) {
    if (typeof window !== 'undefined' && window.location?.origin) {
      return `${window.location.origin} (/api)`;
    }
    return 'Mismo Origen (/api)';
  }
  return active;
}

export function setBackendUrl(url) {
  if (!url || !url.trim() || url.trim() === '/api') {
    localStorage.removeItem(STORAGE_TARGET_OVERRIDE);
  } else {
    localStorage.setItem(STORAGE_TARGET_OVERRIDE, normalizeOriginTarget(url));
  }
  window.dispatchEvent(new CustomEvent('medtriaje:config-changed'));
}

export function getDirectFetchMode() {
  const saved = localStorage.getItem(STORAGE_DIRECT_MODE);
  if (saved === null) return DEFAULT_DIRECT_FETCH;
  return saved === 'true';
}

export function setDirectFetchMode(enabled) {
  localStorage.setItem(STORAGE_DIRECT_MODE, enabled ? 'true' : 'false');
  window.dispatchEvent(new CustomEvent('medtriaje:config-changed'));
}

export function getStoredToken() {
  return localStorage.getItem(STORAGE_TOKEN);
}

export function setStoredToken(token) {
  if (!token) {
    localStorage.removeItem(STORAGE_TOKEN);
  } else {
    localStorage.setItem(STORAGE_TOKEN, token);
  }
}

export function generateRequestId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `req-${Date.now()}-${Math.random().toString(16).slice(2, 10)}`;
}

/**
 * Resuelve la URL de fetch manteniendo siempre mismo origen por defecto
 * a través del Proxy NGINX (:8088) o del proxy local de Vite (:8080 -> :8088).
 */
function buildTransportTarget(path) {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const explicitOrigin = getBackendUrl();
  const direct = getDirectFetchMode();

  // Caso principal (Recomendado): VITE_API_BASE_URL=/api -> ruta relativa mismo origen
  if (!explicitOrigin) {
    const currentOrigin = typeof window !== 'undefined' ? window.location.origin : 'http://100.108.93.56:8088';
    return {
      fetchUrl: normalizedPath,
      extraHeaders: {},
      targetBase: currentOrigin,
      viaProxy: true,
    };
  }

  // Si la URL explícita coincide con el origen actual del navegador, es mismo origen directo
  if (typeof window !== 'undefined' && window.location.origin === explicitOrigin) {
    return {
      fetchUrl: normalizedPath,
      extraHeaders: {},
      targetBase: explicitOrigin,
      viaProxy: true,
    };
  }

  // Si se eligió otro nodo de Tailscale en el selector y no se forzó fetch directo,
  // usar el middleware local para evitar CORS
  if (!direct) {
    return {
      fetchUrl: `/__medtriaje_proxy${normalizedPath}`,
      extraHeaders: { 'x-medtriaje-target': explicitOrigin },
      targetBase: explicitOrigin,
      viaProxy: true,
    };
  }

  return {
    fetchUrl: `${explicitOrigin}${normalizedPath}`,
    extraHeaders: {},
    targetBase: explicitOrigin,
    viaProxy: false,
  };
}

export class ApiError extends Error {
  constructor(
    message,
    { status = 0, data = null, requestId = null, upstreamAddr = null, upstreamStatus = null } = {}
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
    this.requestId = requestId;
    this.upstreamAddr = upstreamAddr;
    this.upstreamStatus = upstreamStatus;
  }
}

/**
 * Petición HTTP estándar con trazabilidad X-Request-ID y lectura de X-Upstream-Addr.
 */
export async function apiRequest(
  path,
  { method = 'GET', body, token, headers = {}, expectText = false, timeoutMs = 15000 } = {}
) {
  const clientReqId = headers['X-Request-ID'] || headers['x-request-id'] || generateRequestId();
  const { fetchUrl, extraHeaders, targetBase, viaProxy } = buildTransportTarget(path);
  const authToken = token !== undefined ? token : getStoredToken();

  const reqHeaders = {
    Accept: expectText ? 'text/plain, text/html, */*' : 'application/json',
    'X-Requested-With': 'XMLHttpRequest',
    ...extraHeaders,
    ...headers,
    'X-Request-ID': clientReqId,
  };

  if (authToken) {
    reqHeaders.Authorization = `Bearer ${authToken}`;
  }

  let serializedBody;
  if (body !== undefined && body !== null) {
    reqHeaders['Content-Type'] = 'application/json';
    serializedBody = JSON.stringify(body);
  }

  const started = performance.now();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(fetchUrl, {
      method,
      headers: reqHeaders,
      body: serializedBody,
      credentials: 'same-origin',
      signal: controller.signal,
    });
    clearTimeout(timer);

    const elapsedMs = Math.round(performance.now() - started);
    const echoedReqId = res.headers.get('x-request-id') || clientReqId;
    const upstreamAddr = res.headers.get('x-upstream-addr') || null;
    const upstreamStatus = res.headers.get('x-upstream-status') || null;
    const contentType = res.headers.get('content-type') || '';

    let parsed = null;
    if (expectText || !contentType.includes('application/json')) {
      const rawText = await res.text();
      try {
        parsed = JSON.parse(rawText);
      } catch {
        parsed = rawText;
      }
    } else {
      parsed = await res.json();
    }

    const summaryMsg =
      typeof parsed === 'object' && parsed !== null && parsed.message
        ? parsed.message
        : res.ok
        ? 'Respuesta recibida'
        : `HTTP ${res.status}`;

    pushApiLog({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      timestamp: new Date().toLocaleTimeString(),
      method,
      path,
      targetBase,
      upstreamAddr,
      upstreamStatus,
      viaProxy,
      status: res.status,
      ok: res.ok,
      durationMs: elapsedMs,
      requestId: echoedReqId,
      message: summaryMsg,
    });

    if (!res.ok) {
      throw new ApiError(summaryMsg, {
        status: res.status,
        data: typeof parsed === 'object' && parsed !== null ? parsed.data ?? parsed : null,
        requestId: echoedReqId,
        upstreamAddr,
        upstreamStatus,
      });
    }

    return {
      httpStatus: res.status,
      requestId: echoedReqId,
      upstreamAddr,
      upstreamStatus,
      durationMs: elapsedMs,
      payload: parsed,
    };
  } catch (err) {
    clearTimeout(timer);
    if (err instanceof ApiError) {
      throw err;
    }

    const elapsedMs = Math.round(performance.now() - started);
    const networkMsg = `Sin conexión con ${targetBase} (${err?.message || 'Error de red Tailscale / NGINX'})`;

    pushApiLog({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      timestamp: new Date().toLocaleTimeString(),
      method,
      path,
      targetBase,
      upstreamAddr: null,
      upstreamStatus: null,
      viaProxy,
      status: 0,
      ok: false,
      durationMs: elapsedMs,
      requestId: clientReqId,
      message: networkMsg,
    });

    throw new ApiError(networkMsg, { status: 0, data: null, requestId: clientReqId });
  }
}

/**
 * Descarga en streaming del PDF clínico (Formulario 002) vía Proxy NGINX -> Backend Laravel.
 */
export async function apiDownloadPdf(path) {
  const clientReqId = generateRequestId();
  const { fetchUrl, extraHeaders, targetBase, viaProxy } = buildTransportTarget(path);
  const authToken = getStoredToken();

  const reqHeaders = {
    Accept: 'application/pdf, application/json',
    'X-Requested-With': 'XMLHttpRequest',
    'X-Request-ID': clientReqId,
    ...extraHeaders,
  };

  if (authToken) {
    reqHeaders.Authorization = `Bearer ${authToken}`;
  }

  const started = performance.now();
  const res = await fetch(fetchUrl, {
    method: 'GET',
    headers: reqHeaders,
    credentials: 'same-origin',
  });
  const elapsedMs = Math.round(performance.now() - started);
  const echoedReqId = res.headers.get('x-request-id') || clientReqId;
  const upstreamAddr = res.headers.get('x-upstream-addr') || null;
  const upstreamStatus = res.headers.get('x-upstream-status') || null;
  const contentType = res.headers.get('content-type') || '';

  if (!res.ok || contentType.includes('application/json')) {
    let errPayload = null;
    try {
      errPayload = await res.json();
    } catch {
      errPayload = { message: `No se pudo obtener el PDF (HTTP ${res.status})` };
    }
    const msg = errPayload?.message || `Error HTTP ${res.status}`;
    pushApiLog({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      timestamp: new Date().toLocaleTimeString(),
      method: 'GET',
      path,
      targetBase,
      upstreamAddr,
      upstreamStatus,
      viaProxy,
      status: res.status,
      ok: false,
      durationMs: elapsedMs,
      requestId: echoedReqId,
      message: msg,
    });
    throw new ApiError(msg, {
      status: res.status,
      data: errPayload?.data,
      requestId: echoedReqId,
      upstreamAddr,
      upstreamStatus,
    });
  }

  const blob = await res.blob();
  pushApiLog({
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    timestamp: new Date().toLocaleTimeString(),
    method: 'GET',
    path,
    targetBase,
    upstreamAddr,
    upstreamStatus,
    viaProxy,
    status: res.status,
    ok: true,
    durationMs: elapsedMs,
    requestId: echoedReqId,
    message: `PDF Formulario 002 recibido (${Math.round(blob.size / 1024)} KB)`,
  });

  return { blob, requestId: echoedReqId, upstreamAddr, durationMs: elapsedMs };
}

/**
 * Extrae lista legible de errores de validación 422 de Laravel.
 */
export function extractValidationErrors(error) {
  if (!error || !error.data || typeof error.data !== 'object') return [];
  const entries = [];
  for (const [field, messages] of Object.entries(error.data)) {
    if (Array.isArray(messages)) {
      messages.forEach((m) => entries.push({ field, message: m }));
    } else if (typeof messages === 'string') {
      entries.push({ field, message: messages });
    }
  }
  return entries;
}
