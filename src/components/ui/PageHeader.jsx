import React from 'react';

/**
 * Cabecera institucional uniforme para todas las áreas asistenciales de la clínica.
 */
export default function PageHeader({ badge, code, title, description, icon: Icon, actions }) {
  return (
    <div className="clinical-panel p-5 sm:p-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-l-4 border-l-teal-700">
      <div className="flex items-start gap-3.5">
        {Icon && (
          <div className="w-11 h-11 rounded-xl bg-teal-50 border border-teal-200/80 text-teal-700 flex items-center justify-center shrink-0 mt-0.5">
            <Icon className="w-5 h-5" />
          </div>
        )}
        <div>
          <div className="flex flex-wrap items-center gap-2">
            {badge && (
              <span className="text-[11px] font-bold uppercase tracking-wider text-teal-800 bg-teal-50 border border-teal-200 px-2.5 py-0.5 rounded-md">
                {badge}
              </span>
            )}
            {code && (
              <span className="text-[11px] font-mono font-semibold text-slate-600 bg-slate-100 px-2 py-0.5 rounded-md">
                {code}
              </span>
            )}
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight mt-1.5">
            {title}
          </h1>
          {description && (
            <p className="text-xs sm:text-sm text-slate-600 mt-1 max-w-3xl leading-relaxed">
              {description}
            </p>
          )}
        </div>
      </div>

      {actions && <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>}
    </div>
  );
}
