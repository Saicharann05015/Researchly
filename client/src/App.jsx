import { Routes, Route, Navigate } from 'react-router-dom'
import { useAuthStore } from './store/authStore'
import { useAuthHydration } from './hooks/useAuthHydration'
import Spinner from './components/ui/Spinner'

// Public pages
import LandingPage from './pages/public/LandingPage'
import SurveyPage from './pages/public/SurveyPage'
import CompletePage from './pages/public/CompletePage'

// Auth pages
import LoginPage from './pages/auth/LoginPage'
import RegisterPage from './pages/auth/RegisterPage'
import ForgotPasswordPage from './pages/auth/ForgotPasswordPage'
import ResetPasswordPage from './pages/auth/ResetPasswordPage'

// Creator pages
import DashboardPage from './pages/creator/DashboardPage'
import SurveyNewPage from './pages/creator/SurveyNewPage'
import SurveyEditPage from './pages/creator/SurveyEditPage'
import SurveyPreviewPage from './pages/creator/SurveyPreviewPage'
import ResultsPage from './pages/creator/ResultsPage'
import ResponseDetailPage from './pages/creator/ResponseDetailPage'
import SettingsPage from './pages/creator/SettingsPage'

// Protected route wrapper
const ProtectedRoute = ({ children }) => {
  const { user, hydrated } = useAuthStore()
  if (!hydrated) return null // Wait for auth check to complete
  return user ? children : <Navigate to="/login" replace />
}

// Redirect logged-in users away from auth pages
const GuestRoute = ({ children }) => {
  const { user, hydrated } = useAuthStore()
  if (!hydrated) return null
  return !user ? children : <Navigate to="/dashboard" replace />
}

export default function App() {
  const hydrated = useAuthHydration()

  if (!hydrated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
        <Spinner size="lg" />
      </div>
    )
  }

  return (
    <Routes>
      {/* Public */}
      <Route path="/" element={<LandingPage />} />
      <Route path="/s/:slug" element={<SurveyPage />} />
      <Route path="/s/:slug/complete" element={<CompletePage />} />

      {/* Auth */}
      <Route path="/login" element={<GuestRoute><LoginPage /></GuestRoute>} />
      <Route path="/register" element={<GuestRoute><RegisterPage /></GuestRoute>} />
      <Route path="/forgot-password" element={<GuestRoute><ForgotPasswordPage /></GuestRoute>} />
      <Route path="/reset-password/:token" element={<GuestRoute><ResetPasswordPage /></GuestRoute>} />

      {/* Creator — protected */}
      <Route path="/dashboard" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
      <Route path="/surveys/new" element={<ProtectedRoute><SurveyNewPage /></ProtectedRoute>} />
      <Route path="/surveys/:id/edit" element={<ProtectedRoute><SurveyEditPage /></ProtectedRoute>} />
      <Route path="/surveys/:id/preview" element={<ProtectedRoute><SurveyPreviewPage /></ProtectedRoute>} />
      <Route path="/surveys/:id/results" element={<ProtectedRoute><ResultsPage /></ProtectedRoute>} />
      <Route path="/surveys/:id/responses/:responseId" element={<ProtectedRoute><ResponseDetailPage /></ProtectedRoute>} />
      <Route path="/settings" element={<ProtectedRoute><SettingsPage /></ProtectedRoute>} />

      {/* Fallback */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
