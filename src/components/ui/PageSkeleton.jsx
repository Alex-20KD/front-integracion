import React from 'react';

export default function PageSkeleton({ cards = 3 }) {
  return (
    <div className="space-y-5 animate-fade-in" aria-busy="true" aria-label="Cargando módulo clínico">
      <div className="clinical-panel p-6 space-y-3">
        <div className="skeleton-pulse h-3.5 w-44" />
        <div className="skeleton-pulse h-7 w-80 max-w-full" />
        <div className="skeleton-pulse h-4 w-96 max-w-full" />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {Array.from({ length: cards }).map((_, i) => (
          <div key={i} className="clinical-panel p-5 space-y-3">
            <div className="skeleton-pulse h-9 w-9 rounded-xl" />
            <div className="skeleton-pulse h-5 w-40" />
            <div className="skeleton-pulse h-3.5 w-full" />
            <div className="skeleton-pulse h-3.5 w-4/5" />
          </div>
        ))}
      </div>
    </div>
  );
}
