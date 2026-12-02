import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './contexts/AuthContext'
import AuthPage from './pages/AuthPage'
import OnboardingPage from './pages/OnboardingPage'
import HomePage from './pages/customer/HomePage'
import KitchenPage from './pages/customer/KitchenPage'
import CookTonightPage from './pages/customer/CookTonightPage'
import RecommendationResultsPage from './pages/customer/RecommendationResultsPage'
import MealPlanPage from './pages/customer/MealPlanPage'
import ShoppingPage from './pages/customer/ShoppingPage'
import ProfilePage from './pages/customer/ProfilePage'
import FeedbackPage from './pages/customer/FeedbackPage'
import AdminDashboardPage from './pages/admin/AdminDashboardPage'
import AdminRequestsPage from './pages/admin/AdminRequestsPage'
import AdminCustomersPage from './pages/admin/AdminCustomersPage'
import AdminAnalyticsPage from './pages/admin/AdminAnalyticsPage'
import AdminRespondMealPage from './pages/admin/AdminRespondMealPage'
import AdminRespondPhotoPage from './pages/admin/AdminRespondPhotoPage'
import AdminRespondPlanPage from './pages/admin/AdminRespondPlanPage'

function PendingPage() {
  const { user } = useAuth()
  return (
    <div className="min-h-screen bg-cream-50 flex items-center justify-center px-4">
      <div className="text-center">
        <div className="w-16 h-16 bg-sage-100 rounded-3xl flex items-center justify-center mx-auto mb-4 animate-pulse">
          <span className="text-2xl">🌿</span>
        </div>
        <h2 className="font-bold text-sage-800 text-lg">Request submitted!</h2>
        <p className="text-sage-500 text-sm mt-1 max-w-xs mx-auto">Our team is working on your request. We'll notify you when it's ready.</p>
        <a href="/" className="inline-block mt-4 px-6 py-3 bg-sage-600 text-white rounded-2xl font-semibold text-sm">Back to home</a>
      </div>
    </div>
  )
}

function AppRoutes() {
  const { session, profile, loading, isAdmin } = useAuth()

  if (loading) {
    return (
      <div className="min-h-screen bg-cream-50 flex items-center justify-center">
        <div className="w-12 h-12 bg-sage-600 rounded-2xl flex items-center justify-center animate-pulse">
          <span className="text-white text-xl">🌿</span>
        </div>
      </div>
    )
  }

  if (!session) return <AuthPage />
  if (!profile?.onboarding_completed) return <OnboardingPage />

  if (isAdmin) {
    return (
      <Routes>
        <Route path="/admin" element={<AdminDashboardPage />} />
        <Route path="/admin/requests" element={<AdminRequestsPage />} />
        <Route path="/admin/customers" element={<AdminCustomersPage />} />
        <Route path="/admin/analytics" element={<AdminAnalyticsPage />} />
        <Route path="/admin/respond/meal/:requestId" element={<AdminRespondMealPage />} />
        <Route path="/admin/respond/photo/:requestId" element={<AdminRespondPhotoPage />} />
        <Route path="/admin/respond/plan/:requestId" element={<AdminRespondPlanPage />} />
        <Route path="*" element={<Navigate to="/admin" replace />} />
      </Routes>
    )
  }

  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/kitchen" element={<KitchenPage />} />
      <Route path="/meals" element={<MealPlanPage />} />
      <Route path="/meals/cook" element={<CookTonightPage />} />
      <Route path="/meals/results/:requestId" element={<RecommendationResultsPage />} />
      <Route path="/meals/pending/:requestId" element={<PendingPage />} />
      <Route path="/meals/plan" element={<MealPlanPage />} />
      <Route path="/shopping" element={<ShoppingPage />} />
      <Route path="/profile" element={<ProfilePage />} />
      <Route path="/feedback/:type/:id" element={<FeedbackPage />} />
      <Route path="/notifications" element={<HomePage />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  )
}
