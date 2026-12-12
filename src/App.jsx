import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import Layout from './components/Layout';
import HomePage from './pages/HomePage';
import HealthDashboardPage from './pages/HealthDashboardPage';
import SolicitudesPage from './pages/SolicitudesPage';
import LoginPage from './pages/LoginPage';
import NursingPage from './pages/NursingPage';
import ReceptionPage from './pages/ReceptionPage';
import DoctorPage from './pages/DoctorPage';
import ReportsPage from './pages/ReportsPage';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Layout>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/health-check" element={<HealthDashboardPage />} />
            <Route path="/sistema" element={<Navigate to="/health-check" replace />} />
            <Route path="/solicitudes" element={<SolicitudesPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/enfermeria" element={<NursingPage />} />
            <Route path="/recepcion" element={<ReceptionPage />} />
            <Route path="/medico" element={<DoctorPage />} />
            <Route path="/reportes" element={<ReportsPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Layout>
      </BrowserRouter>
    </AuthProvider>
  );
}
