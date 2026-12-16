import React, { Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import Layout from './components/Layout';
import PageSkeleton from './components/ui/PageSkeleton';
import HomePage from './pages/HomePage';
import {
  LazyDoctorPage,
  LazyHealthPage,
  LazyLoginPage,
  LazyNursingPage,
  LazyReceptionPage,
  LazyReportsPage,
  LazySolicitudesPage,
} from './routes/prefetch';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Layout>
          <Suspense fallback={<PageSkeleton cards={3} />}>
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/health-check" element={<LazyHealthPage />} />
              <Route path="/sistema" element={<Navigate to="/health-check" replace />} />
              <Route path="/solicitudes" element={<LazySolicitudesPage />} />
              <Route path="/login" element={<LazyLoginPage />} />
              <Route path="/enfermeria" element={<LazyNursingPage />} />
              <Route path="/recepcion" element={<LazyReceptionPage />} />
              <Route path="/medico" element={<LazyDoctorPage />} />
              <Route path="/reportes" element={<LazyReportsPage />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
        </Layout>
      </BrowserRouter>
    </AuthProvider>
  );
}
