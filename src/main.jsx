import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './contexts/AuthContext'
import Layout from './components/Layout'
import ImpersonationBanner from './components/ImpersonationBanner'
import UpdateGate from './components/UpdateGate'
import { isNativeApp } from './native'
import LandingPage from './pages/LandingPage'
import LoginPage from './pages/LoginPage'
import FeaturesPage from './pages/FeaturesPage'
import ContactPage from './pages/ContactPage'
import PrivacyPolicyPage from './pages/PrivacyPolicyPage'

// Admin pages
import DashboardPage from './pages/DashboardPage'
import CustomerLoginPage from './pages/CustomerLoginPage'
import DownloadFormsPage from './pages/DownloadFormsPage'
import SanctionPage from './pages/SanctionPage'
import DisbursementPage from './pages/DisbursementPage'
import RevenuePage from './pages/RevenuePage'
import ExecutivePage from './pages/ExecutivePage'
import AuditLogPage from './pages/AuditLogPage'
import WhatsAppIntakePage from './pages/WhatsAppIntakePage'

// Executive pages
import LeadEntryPage from './pages/LeadEntryPage'

import ChecklistsPage from './pages/ChecklistsPage'
import CreditQueryPage from './pages/CreditQueryPage'
import EligibilityPage from './pages/EligibilityPage'
import LeadArchivesPage from './pages/LeadArchivesPage'

import HurdlePage from './pages/HurdlePage'
import AiBotPage from './pages/AiBotPage'

import './index.css'

// Protected Route wrapper
function ProtectedRoute({ children, allowedRoles }) {
  const { user, loading, effectiveRole } = useAuth();

  if (loading) {
    return <div className="flex items-center justify-center min-h-screen">Loading...</div>;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(effectiveRole) && !allowedRoles.includes(user.role)) {
    // Admin can access all routes (for impersonation preview)
    if (user.role === 'admin') return children;
    
    // Redirect to appropriate dashboard based on role
    if (user.role === 'admin') return <Navigate to="/admin/dashboard" replace />;
    if (user.role === 'operations_head') return <Navigate to="/operations/dashboard" replace />;
    if (user.role === 'executive') return <Navigate to="/executive/leads" replace />;
    if (user.role === 'ai_bot') return <Navigate to="/ai-bot" replace />;
    return <Navigate to="/dashboard" replace />;
  }

  return children;
}

// Role-based redirect component
function RoleRedirect() {
  const { user, loading } = useAuth();

  if (loading) {
    return <div className="flex items-center justify-center min-h-screen">Loading...</div>;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (user.role === 'admin') return <Navigate to="/admin/dashboard" replace />;
  if (user.role === 'operations_head') return <Navigate to="/operations/dashboard" replace />;
  if (user.role === 'executive') return <Navigate to="/executive/leads" replace />;
  if (user.role === 'ai_bot') return <Navigate to="/ai-bot" replace />;
  return <Navigate to="/dashboard" replace />;
}

function AppRoutes() {
  const { isImpersonating } = useAuth();
  
  return (
    <>
      <ImpersonationBanner />
      <Layout>
        <Routes>
        {/* Public routes */}
        {/* The app has no marketing page: open straight on login / the dashboard. */}
        <Route path="/" element={isNativeApp ? <RoleRedirect /> : <LandingPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/features" element={<FeaturesPage />} />
        <Route path="/contact" element={<ContactPage />} />
        <Route path="/privacy-policy" element={<PrivacyPolicyPage />} />

        {/* Legacy routes - redirect based on role */}
        <Route path="/dashboard" element={<RoleRedirect />} />
        <Route path="/leads" element={<RoleRedirect />} />
        <Route path="/executive" element={<RoleRedirect />} />

        {/* Admin routes */}
        <Route path="/admin/dashboard" element={
          <ProtectedRoute allowedRoles={['admin']}>
            <DashboardPage />
          </ProtectedRoute>
        } />
        <Route path="/admin/leads" element={
          <ProtectedRoute allowedRoles={['admin']}>
            <LeadEntryPage />
          </ProtectedRoute>
        } />
        <Route path="/admin/customer-login" element={
          <ProtectedRoute allowedRoles={['admin']}>
            <CustomerLoginPage />
          </ProtectedRoute>
        } />
        <Route path="/admin/download-forms" element={
          <ProtectedRoute allowedRoles={['admin']}>
            <DownloadFormsPage />
          </ProtectedRoute>
        } />
        <Route path="/admin/sanction" element={
          <ProtectedRoute allowedRoles={['admin']}>
            <SanctionPage />
          </ProtectedRoute>
        } />
        <Route path="/admin/disburse" element={
          <ProtectedRoute allowedRoles={['admin']}>
            <DisbursementPage />
          </ProtectedRoute>
        } />
        <Route path="/admin/revenue" element={
          <ProtectedRoute allowedRoles={['admin']}>
            <RevenuePage />
          </ProtectedRoute>
        } />
        {/* Legacy redirect - old customer-tracking path */}
        <Route path="/admin/customer-tracking" element={<Navigate to="/admin/customer-login" replace />} />

        <Route path="/admin/credit-query" element={
          <ProtectedRoute allowedRoles={['admin']}>
            <CreditQueryPage />
          </ProtectedRoute>
        } />
        <Route path="/admin/executives" element={
          <ProtectedRoute allowedRoles={['admin']}>
            <ExecutivePage />
          </ProtectedRoute>
        } />
        <Route path="/admin/audit-log" element={
          <ProtectedRoute allowedRoles={['admin']}>
            <AuditLogPage />
          </ProtectedRoute>
        } />
        <Route path="/admin/whatsapp-intake" element={
          <ProtectedRoute allowedRoles={['admin']}>
            <WhatsAppIntakePage />
          </ProtectedRoute>
        } />
        <Route path="/admin/lead-archives" element={
          <ProtectedRoute allowedRoles={['admin']}>
            <LeadArchivesPage />
          </ProtectedRoute>
        } />
        <Route path="/admin/hurdles" element={
          <ProtectedRoute allowedRoles={['admin']}>
            <HurdlePage />
          </ProtectedRoute>
        } />

        {/* AI Bot login - save / fetch documents by customer name */}
        <Route path="/ai-bot" element={
          <ProtectedRoute allowedRoles={['ai_bot']}>
            <AiBotPage />
          </ProtectedRoute>
        } />

        {/* Executive routes */}
        <Route path="/executive/dashboard" element={
          <ProtectedRoute allowedRoles={['executive']}>
            <DashboardPage />
          </ProtectedRoute>
        } />
        <Route path="/executive/leads" element={
          <ProtectedRoute allowedRoles={['executive']}>
            <LeadEntryPage />
          </ProtectedRoute>
        } />

        <Route path="/executive/customer-login" element={
          <ProtectedRoute allowedRoles={['executive']}>
            <CustomerLoginPage />
          </ProtectedRoute>
        } />
        <Route path="/executive/checklists" element={
          <ProtectedRoute allowedRoles={['executive']}>
            <ChecklistsPage />
          </ProtectedRoute>
        } />
        <Route path="/executive/credit-query" element={
          <ProtectedRoute allowedRoles={['executive']}>
            <CreditQueryPage />
          </ProtectedRoute>
        } />
        <Route path="/executive/sanction" element={
          <ProtectedRoute allowedRoles={['executive']}>
            <SanctionPage />
          </ProtectedRoute>
        } />
        <Route path="/executive/disburse" element={
          <ProtectedRoute allowedRoles={['executive']}>
            <DisbursementPage />
          </ProtectedRoute>
        } />
        <Route path="/executive/hurdles" element={
          <ProtectedRoute allowedRoles={['executive']}>
            <HurdlePage />
          </ProtectedRoute>
        } />

        {/* Operations Head routes - all features except Revenue and delete operations */}
        <Route path="/operations/dashboard" element={
          <ProtectedRoute allowedRoles={['operations_head']}>
            <DashboardPage />
          </ProtectedRoute>
        } />
        <Route path="/operations/leads" element={
          <ProtectedRoute allowedRoles={['operations_head']}>
            <LeadEntryPage />
          </ProtectedRoute>
        } />
        <Route path="/operations/customer-login" element={
          <ProtectedRoute allowedRoles={['operations_head']}>
            <CustomerLoginPage />
          </ProtectedRoute>
        } />
        <Route path="/operations/checklists" element={
          <ProtectedRoute allowedRoles={['operations_head']}>
            <ChecklistsPage />
          </ProtectedRoute>
        } />
        <Route path="/operations/credit-query" element={
          <ProtectedRoute allowedRoles={['operations_head']}>
            <CreditQueryPage />
          </ProtectedRoute>
        } />
        <Route path="/operations/sanction" element={
          <ProtectedRoute allowedRoles={['operations_head']}>
            <SanctionPage />
          </ProtectedRoute>
        } />
        <Route path="/operations/disburse" element={
          <ProtectedRoute allowedRoles={['operations_head']}>
            <DisbursementPage />
          </ProtectedRoute>
        } />
        <Route path="/operations/download-forms" element={
          <ProtectedRoute allowedRoles={['operations_head']}>
            <DownloadFormsPage />
          </ProtectedRoute>
        } />
        <Route path="/operations/lead-archives" element={
          <ProtectedRoute allowedRoles={['operations_head']}>
            <LeadArchivesPage />
          </ProtectedRoute>
        } />
        <Route path="/operations/hurdles" element={
          <ProtectedRoute allowedRoles={['operations_head']}>
            <HurdlePage />
          </ProtectedRoute>
        } />
        <Route path="/operations/whatsapp-intake" element={
          <ProtectedRoute allowedRoles={['operations_head']}>
            <WhatsAppIntakePage />
          </ProtectedRoute>
        } />

        {/* Legacy redirects */}
        <Route path="/executive/customers" element={<Navigate to="/executive/customer-login" replace />} />

        {/* Legacy compatibility - keep old paths working with role-based redirect */}
        <Route path="/eligibility" element={<RoleRedirect />} />
        <Route path="/checklists" element={<RoleRedirect />} />
        <Route path="/download-forms" element={<RoleRedirect />} />
        <Route path="/sanction" element={<RoleRedirect />} />
        <Route path="/disburse" element={<RoleRedirect />} />

        {/* Catch-all */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Layout>
    </>
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
        <UpdateGate />
      </AuthProvider>
    </BrowserRouter>
  </React.StrictMode>,
)
