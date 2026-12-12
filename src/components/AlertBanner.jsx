import React from 'react';
import { AlertCircle, CheckCircle2, Info, Server, ShieldAlert } from 'lucide-react';
import { extractValidationErrors } from '../services/api';

export default function AlertBanner({ type = 'info', title, message, error, requestId, upstreamAddr, onClose }) {
  if (!title && !message && !error) return null;

  const validationItems = error ? extractValidationErrors(error) : [];
  const status = error?.status;
  const effectiveReqId = requestId || error?.requestId;
  const effectiveUpstream = upstreamAddr || error?.upstreamAddr;

  let resolvedType = type;
  if (error) {
    resolvedType = status === 401 || status === 403 ? 'warning' : 'error';
  }

  const styles = {
    success: {
      box: 'bg-emerald-50/90 border-emerald-200 text-emerald-950 shadow-xs',
      icon: <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />,
      badge: 'bg-emerald-100 text-emerald-800 border border-emerald-200',
    },
    error: {
      box: 'bg-rose-50/90 border-rose-200 text-rose-950 shadow-xs',
      icon: <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />,
      badge: 'bg-rose-100 text-rose-800 border border-rose-200',
    },
    warning: {
      box: 'bg-amber-50/90 border-amber-200 text-amber-950 shadow-xs',
      icon: <ShieldAlert className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />,
      badge: 'bg-amber-100 text-amber-800 border border-amber-200',
    },
    info: {
      box: 'bg-sky-50/90 border-sky-200 text-sky-950 shadow-xs',
      icon: <Info className="w-5 h-5 text-sky-600 shrink-0 mt-0.5" />,
      badge: 'bg-sky-100 text-sky-800 border border-sky-200',
    },
  }[resolvedType];

  return (
    <div className={`rounded-2xl border p-4 animate-fade-in ${styles.box}`}>
      <div className="flex items-start gap-3">
        {styles.icon}
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-bold text-sm">{title || error?.message || message}</p>
            {status ? (
              <span className={`text-[11px] font-mono font-semibold px-2 py-0.5 rounded-full ${styles.badge}`}>
                HTTP {status}
              </span>
            ) : null}
            {effectiveUpstream ? (
              <span className="inline-flex items-center gap-1 text-[11px] font-mono px-2 py-0.5 rounded-full bg-white/80 border border-current/15">
                <Server className="w-3 h-3" /> {effectiveUpstream}
              </span>
            ) : null}
            {effectiveReqId ? (
              <span className="text-[11px] font-mono opacity-75 truncate max-w-xs" title={effectiveReqId}>
                Req-ID: {effectiveReqId}
              </span>
            ) : null}
          </div>

          {title && (message || error?.message) && (message || error?.message) !== title && (
            <p className="text-xs sm:text-sm mt-1 opacity-90 leading-relaxed">{message || error?.message}</p>
          )}

          {validationItems.length > 0 && (
            <ul className="mt-2.5 space-y-1 text-xs list-disc list-inside bg-white/60 rounded-xl p-2.5 border border-current/10">
              {validationItems.map((item, idx) => (
                <li key={`${item.field}-${idx}`}>
                  <span className="font-mono font-bold">{item.field}:</span> {item.message}
                </li>
              ))}
            </ul>
          )}
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="text-xs font-semibold opacity-70 hover:opacity-100 px-2 py-1 rounded-lg hover:bg-black/5 transition cursor-pointer"
          >
            Cerrar
          </button>
        )}
      </div>
    </div>
  );
}
