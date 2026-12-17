import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router';
import { MotionConfig } from 'motion/react';
import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import { ToastProvider } from './context/ToastContext.jsx';
import { Layout } from './components/Layout.jsx';
import { LandingPage } from './pages/LandingPage.jsx';
import { LoginPage } from './pages/LoginPage.jsx';
import { RegisterPage } from './pages/RegisterPage.jsx';
import { ExplorePage } from './pages/ExplorePage.jsx';
import { ResourceDetailPage } from './pages/ResourceDetailPage.jsx';
import { ResourceFormPage } from './pages/ResourceFormPage.jsx';
import { DashboardPage } from './pages/DashboardPage.jsx';
import { ProfilePage } from './pages/ProfilePage.jsx';
import { ImpactPage } from './pages/ImpactPage.jsx';
import { NotFoundPage } from './pages/NotFoundPage.jsx';

function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="w-8 h-8 rounded-full border-3 border-emerald-600 border-t-transparent animate-spin" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return children;
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <AuthProvider>
        <ToastProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/" element={<LandingPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />

              <Route
                path="/explore"
                element={
                  <Layout>
                    <ExplorePage />
                  </Layout>
                }
              />
              <Route
                path="/resources/new"
                element={
                  <Layout>
                    <ProtectedRoute>
                      <ResourceFormPage />
                    </ProtectedRoute>
                  </Layout>
                }
              />
              <Route
                path="/resources/:id/edit"
                element={
                  <Layout>
                    <ProtectedRoute>
                      <ResourceFormPage />
                    </ProtectedRoute>
                  </Layout>
                }
              />
              <Route
                path="/resources/:id"
                element={
                  <Layout>
                    <ResourceDetailPage />
                  </Layout>
                }
              />
              <Route
                path="/dashboard"
                element={
                  <Layout>
                    <ProtectedRoute>
                      <DashboardPage />
                    </ProtectedRoute>
                  </Layout>
                }
              />
              <Route
                path="/profile/:id"
                element={
                  <Layout>
                    <ProfilePage />
                  </Layout>
                }
              />
              <Route
                path="/impact"
                element={
                  <Layout>
                    <ImpactPage />
                  </Layout>
                }
              />
              <Route
                path="*"
                element={
                  <Layout>
                    <NotFoundPage />
                  </Layout>
                }
              />
            </Routes>
          </BrowserRouter>
        </ToastProvider>
      </AuthProvider>
    </MotionConfig>
  );
}
