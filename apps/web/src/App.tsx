import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ProtectedRoute } from './components/ProtectedRoute';
import { LoginPage } from './pages/auth/LoginPage';
import { GuruDashboardPage } from './pages/guru/GuruDashboardPage';
import { GuruMataUjianPage } from './pages/guru/GuruMataUjianPage';
import { GuruInputSoalPage } from './pages/guru/GuruInputSoalPage';
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage';
import { AdminMasterDataPage } from './pages/admin/AdminMasterDataPage';
import { AdminPenugasanPage } from './pages/admin/AdminPenugasanPage';
import { AdminSiswaPage } from './pages/admin/AdminSiswaPage';
import { AdminMataUjianPage } from './pages/admin/AdminMataUjianPage';
import { AdminPelaksanaanPage } from './pages/admin/AdminPelaksanaanPage';
import { AdminMonitoringPage } from './pages/admin/AdminMonitoringPage';
import { AdminHasilPage } from './pages/admin/AdminHasilPage';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />

          {/* Route Admin */}
          <Route path="/admin" element={<ProtectedRoute allowedRoles={['ADMIN']}><AdminDashboardPage /></ProtectedRoute>} />
          <Route path="/admin/master-data" element={<ProtectedRoute allowedRoles={['ADMIN']}><AdminMasterDataPage /></ProtectedRoute>} />
          <Route path="/admin/penugasan" element={<ProtectedRoute allowedRoles={['ADMIN']}><AdminPenugasanPage /></ProtectedRoute>} />
          <Route path="/admin/siswa" element={<ProtectedRoute allowedRoles={['ADMIN']}><AdminSiswaPage /></ProtectedRoute>} />
          <Route path="/admin/mata-ujian" element={<ProtectedRoute allowedRoles={['ADMIN']}><AdminMataUjianPage /></ProtectedRoute>} />
          <Route path="/admin/pelaksanaan" element={<ProtectedRoute allowedRoles={['ADMIN']}><AdminPelaksanaanPage /></ProtectedRoute>} />
          <Route path="/admin/monitoring" element={<ProtectedRoute allowedRoles={['ADMIN']}><AdminMonitoringPage /></ProtectedRoute>} />
          <Route path="/admin/hasil" element={<ProtectedRoute allowedRoles={['ADMIN']}><AdminHasilPage /></ProtectedRoute>} />

          {/* Route Guru */}
          <Route path="/guru" element={<ProtectedRoute allowedRoles={['GURU']}><GuruDashboardPage /></ProtectedRoute>} />
          <Route path="/guru/mata-ujian" element={<ProtectedRoute allowedRoles={['GURU']}><GuruMataUjianPage /></ProtectedRoute>} />
          <Route path="/guru/mata-ujian/:mataUjianId/soal" element={<ProtectedRoute allowedRoles={['GURU']}><GuruInputSoalPage /></ProtectedRoute>} />

          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}