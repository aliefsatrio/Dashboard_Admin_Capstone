import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider } from './contexts/AuthContext'
import { ToastProvider } from './contexts/ToastContext'
import ProtectedRoute from './components/ProtectedRoute'
import LoginPage from './pages/LoginPage'
import DashboardPage from './pages/DashboardPage'
import FeedPage from './pages/FeedPage'
import VerifikasiPage from './pages/VerifikasiPage'
import KelolaNomorLayananPage from './pages/KelolaNomorLayananPage'
import NationalHotlinesPage from './pages/NationalHotlinesPage'
import UsersPage from './pages/UsersPage'
import RolesPage from './pages/RolesPage'
import PermissionsPage from './pages/PermissionsPage'
import ModerasiLaporanPage from './pages/ModerasiLaporanPage'
import SentimenUlasanPage from './pages/SentimenUlasanPage'
import PengaturanPage from './pages/PengaturanPage'
import LupaSandiPage from './pages/LupaSandiPage'
import DaftarPage from './pages/DaftarPage'
import './index.css'

function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <Routes>
            <Route path="/" element={<Navigate to="/login" replace />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/lupa-sandi" element={<LupaSandiPage />} />
            <Route path="/daftar" element={<DaftarPage />} />

            <Route
              path="/dashboard"
              element={
                <ProtectedRoute>
                  <DashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/moderasi"
              element={
                <ProtectedRoute>
                  <ModerasiLaporanPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/nomor-layanan"
              element={
                <ProtectedRoute>
                  <KelolaNomorLayananPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/national-hotlines"
              element={
                <ProtectedRoute>
                  <NationalHotlinesPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/users"
              element={
                <ProtectedRoute>
                  <UsersPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/roles"
              element={
                <ProtectedRoute>
                  <RolesPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/permissions"
              element={
                <ProtectedRoute>
                  <PermissionsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/feed"
              element={
                <ProtectedRoute>
                  <FeedPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/sentimen-ulasan"
              element={
                <ProtectedRoute>
                  <SentimenUlasanPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/verifikasi-warga"
              element={
                <ProtectedRoute>
                  <VerifikasiPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/pengaturan"
              element={
                <ProtectedRoute>
                  <PengaturanPage />
                </ProtectedRoute>
              }
            />

            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  )
}

export default App
