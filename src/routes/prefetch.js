import { lazy } from 'react';

const loaders = {
  '/health-check': () => import('../pages/HealthDashboardPage'),
  '/solicitudes': () => import('../pages/SolicitudesPage'),
  '/login': () => import('../pages/LoginPage'),
  '/enfermeria': () => import('../pages/NursingPage'),
  '/recepcion': () => import('../pages/ReceptionPage'),
  '/medico': () => import('../pages/DoctorPage'),
  '/reportes': () => import('../pages/ReportsPage'),
};

export const LazyHealthPage = lazy(loaders['/health-check']);
export const LazySolicitudesPage = lazy(loaders['/solicitudes']);
export const LazyLoginPage = lazy(loaders['/login']);
export const LazyNursingPage = lazy(loaders['/enfermeria']);
export const LazyReceptionPage = lazy(loaders['/recepcion']);
export const LazyDoctorPage = lazy(loaders['/medico']);
export const LazyReportsPage = lazy(loaders['/reportes']);

const prefetched = new Set();

export function prefetchRoute(path) {
  const fn = loaders[path];
  if (fn && !prefetched.has(path)) {
    prefetched.add(path);
    fn().catch(() => {
      prefetched.delete(path);
    });
  }
}
