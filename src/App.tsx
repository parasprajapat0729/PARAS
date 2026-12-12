import React, { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AiChatbot } from './components/AiChatbot';
import { AuthProvider } from './context/AuthContext';
import { LanguageProvider } from './context/LanguageContext';
import { HomePage } from './pages/public/HomePage';
import {
  AboutPage,
  CareersPage,
  CompliancePage,
  ContactPage,
  GalleryPage,
  InfrastructurePage,
  LegalPage,
  SellWastePage,
  ServiceDetailPage,
  ServicesListPage,
  SustainabilityPage,
  WasteCategoriesPage,
} from './pages/public/CorporatePages';
import { SupplierPortal } from './pages/supplier/SupplierPortal';
import { AdminDashboard } from './pages/admin/AdminDashboard';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

function AppRoutes() {
  return (
    <>
      <ScrollToTop />
      <Routes>
        <Route path="/" element={<Navigate to="/en" replace />} />
        {['en', 'hi'].map((prefix) => (
          <React.Fragment key={prefix}>
            <Route path={`/${prefix}`} element={<HomePage />} />
            <Route path={`/${prefix}/about`} element={<AboutPage />} />
            <Route path={`/${prefix}/services`} element={<ServicesListPage />} />
            <Route path={`/${prefix}/services/:slug`} element={<ServiceDetailPage />} />
            <Route path={`/${prefix}/waste`} element={<WasteCategoriesPage />} />
            <Route path={`/${prefix}/infrastructure`} element={<InfrastructurePage />} />
            <Route path={`/${prefix}/compliance`} element={<CompliancePage />} />
            <Route path={`/${prefix}/sustainability`} element={<SustainabilityPage />} />
            <Route path={`/${prefix}/gallery`} element={<GalleryPage />} />
            <Route path={`/${prefix}/careers`} element={<CareersPage />} />
            <Route path={`/${prefix}/contact`} element={<ContactPage />} />
            <Route path={`/${prefix}/sell-waste`} element={<SellWastePage />} />
            <Route path={`/${prefix}/privacy`} element={<LegalPage mode="privacy" />} />
            <Route path={`/${prefix}/terms`} element={<LegalPage mode="terms" />} />
          </React.Fragment>
        ))}
        <Route path="/supplier/*" element={<SupplierPortal />} />
        <Route path="/admin/*" element={<AdminDashboard />} />
        <Route path="*" element={<Navigate to="/en" replace />} />
      </Routes>
    </>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <AuthProvider>
          <LanguageProvider>
            <AppRoutes />
            <AiChatbot />
          </LanguageProvider>
        </AuthProvider>
      </BrowserRouter>
    </ErrorBoundary>
  );
}
