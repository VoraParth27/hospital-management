// client/src/App.jsx
import { BrowserRouter, Routes, Route, Navigate, useNavigate, useLocation } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { useEffect } from 'react';
import { useAuth } from './context/AuthContext';

// ── Lazy load pages ───────────────────────────────────────────────────────────
import HomePage           from './pages/HomePage';
import ServicesPage       from './pages/ServicesPage';
import DoctorsPage        from './pages/DoctorsPage';
import DoctorDetailPage   from './pages/DoctorDetailPage';
import DoctorBookingPage  from './pages/DoctorBookingPage';
import TestimonialsPage from './pages/TestimonialsPage';
import ContactPage        from './pages/ContactPage';
import LoginPage          from './pages/auth/LoginPage';
import RegisterPage       from './pages/auth/RegisterPage';
import ForgotPasswordPage from './pages/auth/ForgotPasswordPage';
import ResetPasswordPage  from './pages/auth/ResetPasswordPage';
import AdminDashboard     from './pages/admin/AdminDashboard';
import DoctorDashboard    from './pages/doctor/DoctorDashboard';
import PatientDashboard   from './pages/patient/PatientDashboard';
import ReceptionistDashboard from './pages/receptionist/ReceptionistDashboard';
import PublicLayout       from './components/common/PublicLayout';

// ── Back button guard ─────────────────────────────────────────────────────────
function BackButtonGuard() {
  const location = useLocation();

  useEffect(() => {
    const DASHBOARD_ROUTES = ['/admin', '/doctor', '/receptionist', '/patient'];
    // Exact match or a "/" boundary — NOT a bare prefix check. A bare
    // `.startsWith('/doctor')` incorrectly matches the public `/doctors`
    // and `/doctors/:id` pages too (since "/doctors" starts with "/doctor"),
    // which trapped the browser back button on those public pages as if
    // they were the doctor dashboard — exactly the "back button doesn't
    // return to the homepage" bug this was causing.
    const inDashboard = DASHBOARD_ROUTES.some(r =>
      location.pathname === r || location.pathname.startsWith(r + '/')
    );
    if (!inDashboard) return;

    // Push a dummy history entry so first "back" lands here
    window.history.pushState(null, '', window.location.href);

    const handler = () => {
      window.history.pushState(null, '', window.location.href);
    };
    window.addEventListener('popstate', handler);
    return () => window.removeEventListener('popstate', handler);
  }, [location.pathname]);

  return null;
}

// ── Protected route ───────────────────────────────────────────────────────────
function ProtectedRoute({ children, roles }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-4 border-teal-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-sm text-gray-500">Loading...</p>
        </div>
      </div>
    );
  }

  if (!user) return <Navigate to="/login" replace />;

  if (roles && !roles.includes(user.role)) {
    const redirects = {
      admin: '/admin', doctor: '/doctor',
      receptionist: '/receptionist', patient: '/patient',
    };
    return <Navigate to={redirects[user.role] || '/login'} replace />;
  }

  return children;
}

// ── Role redirect ─────────────────────────────────────────────────────────────
function RoleRedirect() {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (!user)   return <Navigate to="/login" replace />;
  const map = { admin:'/admin', doctor:'/doctor', receptionist:'/receptionist' };
  return <Navigate to={map[user.role] || '/patient'} replace />;
}

// ── Routes ─────────────────────────────────────────────────────────────────────
function AppRoutes() {
  return (
    <>
      <BackButtonGuard />
      <Routes>
        {/* Public — all share one Navbar/Footer via PublicLayout, so there's
            always a way back to the homepage no matter which page you're on */}
        <Route element={<PublicLayout />}>
          <Route path="/"                 element={<HomePage />} />
          <Route path="/services"         element={<ServicesPage />} />
          <Route path="/doctors"          element={<DoctorsPage />} />
          <Route path="/doctors/:id"      element={<DoctorDetailPage />} />
          <Route path="/book/:id"         element={<DoctorBookingPage />} />
          <Route path="/testimonials"     element={<TestimonialsPage />} />
          <Route path="/contact"          element={<ContactPage />} />
        </Route>

        {/* Auth — intentionally minimal chrome, no full navbar */}
        <Route path="/login"            element={<LoginPage />} />
        <Route path="/register"         element={<RegisterPage />} />
        <Route path="/forgot-password"  element={<ForgotPasswordPage />} />
        <Route path="/reset-password"   element={<ResetPasswordPage />} />
        <Route path="/dashboard"        element={<RoleRedirect />} />

        {/* Admin */}
        <Route path="/admin/*" element={
          <ProtectedRoute roles={['admin']}>
            <AdminDashboard />
          </ProtectedRoute>
        } />

        {/* Doctor */}
        <Route path="/doctor/*" element={
          <ProtectedRoute roles={['doctor']}>
            <DoctorDashboard />
          </ProtectedRoute>
        } />

        {/* Receptionist */}
        <Route path="/receptionist/*" element={
          <ProtectedRoute roles={['receptionist']}>
            <ReceptionistDashboard />
          </ProtectedRoute>
        } />

        {/* Patient */}
        <Route path="/patient/*" element={
          <ProtectedRoute roles={['patient']}>
            <PatientDashboard />
          </ProtectedRoute>
        } />

        {/* 404 */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 3500,
          style: { borderRadius: '12px', fontSize: '13px', fontWeight: '500' },
          success: { iconTheme: { primary: '#0d9488', secondary: '#fff' } },
          error:   { iconTheme: { primary: '#ef4444', secondary: '#fff' } },
        }}
      />
      <AppRoutes />
    </BrowserRouter>
  );
}
