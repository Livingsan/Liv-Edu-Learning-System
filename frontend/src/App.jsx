import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import { AuthProvider, useAuth } from './context/AuthContext'
import Layout from './components/layout/Layout'
import Login from './pages/auth/Login'
import Register from './pages/auth/Register'
import Dashboard from './pages/dashboard/Dashboard'
import Courses from './pages/courses/Courses'
import CourseDetail from './pages/courses/CourseDetail'
import CourseForum from './pages/courses/CourseForum'
import AiChat from './pages/ai/AiChat'
import AiQuiz from './pages/ai/AiQuiz'
import AiSummarizer from './pages/ai/AiSummarizer'
import RagAssistant from './pages/ai/RagAssistant'
import Documents from './pages/documents/Documents'
import Productivity from './pages/productivity/Productivity'
import Analytics from './pages/analytics/Analytics'
import AdminPanel from './pages/admin/AdminPanel'
import Profile from './pages/profile/Profile'
import LoadingSpinner from './components/shared/LoadingSpinner'

function ProtectedRoute({ children, roles }) {
  const { user, loading } = useAuth()
  if (loading) return <div className="flex items-center justify-center min-h-screen"><LoadingSpinner size="lg" /></div>
  if (!user) return <Navigate to="/login" replace />
  if (roles && !roles.includes(user.role)) return <Navigate to="/dashboard" replace />
  return children
}

function PublicRoute({ children }) {
  const { user, loading } = useAuth()
  if (loading) return <div className="flex items-center justify-center min-h-screen"><LoadingSpinner size="lg" /></div>
  if (user) return <Navigate to="/dashboard" replace />
  return children
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/dashboard" replace />} />
      <Route path="/login" element={<PublicRoute><Login /></PublicRoute>} />
      <Route path="/register" element={<PublicRoute><Register /></PublicRoute>} />
      <Route path="/" element={<ProtectedRoute><Layout /></ProtectedRoute>}>
        <Route path="dashboard" element={<Dashboard />} />
        <Route path="courses" element={<Courses />} />
        <Route path="courses/:id" element={<CourseDetail />} />
        <Route path="courses/:id/forum" element={<CourseForum />} />
        <Route path="ai/chat" element={<AiChat />} />
        <Route path="ai/quiz" element={<AiQuiz />} />
        <Route path="ai/summarizer" element={<AiSummarizer />} />
        <Route path="ai/rag" element={<RagAssistant />} />
        <Route path="documents" element={<Documents />} />
        <Route path="productivity" element={<Productivity />} />
        <Route path="analytics" element={<Analytics />} />
        <Route path="admin" element={<ProtectedRoute roles={['admin', 'lecturer']}><AdminPanel /></ProtectedRoute>} />
        <Route path="profile" element={<Profile />} />
      </Route>
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppRoutes />
        <Toaster
          position="top-right"
          toastOptions={{
            style: {
              background: '#1a1a2e',
              color: '#e2e8f0',
              border: '1px solid rgba(255,255,255,0.1)',
              borderRadius: '12px',
              backdropFilter: 'blur(12px)',
            },
            success: { iconTheme: { primary: '#6366f1', secondary: '#fff' } },
            error: { iconTheme: { primary: '#ef4444', secondary: '#fff' } },
          }}
        />
      </BrowserRouter>
    </AuthProvider>
  )
}

