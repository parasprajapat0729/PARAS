import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ChevronDown, Globe, Menu, X } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useAuth } from '../context/AuthContext';
import { COMPANY_INFO, SERVICES } from '../data/siteData';

export const PublicLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { lang, setLanguage, t, localizePath, pick } = useLanguage();
  const { isStaff, firebaseUser } = useAuth();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openMenu, setOpenMenu] = useState<'company' | 'services' | null>(null);

  const isActive = (subPath: string) => {
    const full = localizePath(subPath);
    return location.pathname === full;
  };

  return (
    <div className="min-h-screen flex flex-col bg-white text-slate-900">
      {/* Clean 3-Zone Top Bar */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-[72px] flex items-center justify-between gap-8">
          {/* Zone 1: Brand Logo */}
          <Link
            to={localizePath('/')}
            aria-label="AVITAAS Recycling Hub Home"
            className="inline-flex items-center shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 rounded"
          >
            <img
              src={COMPANY_INFO.logo}
              alt="AVITAAS Recycling Hub"
              className="h-12 w-auto object-contain mix-blend-multiply"
            />
          </Link>

          {/* Zone 2: Concise Single-Line Navigation */}
          <nav
            aria-label="Primary Navigation"
            className="hidden lg:flex items-center gap-6 text-sm font-medium text-slate-700"
          >
            {/* Company dropdown covering About, Infrastructure, Sustainability, Gallery, Careers */}
            <div
              className="relative"
              onMouseEnter={() => setOpenMenu('company')}
              onMouseLeave={() => setOpenMenu(null)}
            >
              <button
                type="button"
                onClick={() => setOpenMenu(openMenu === 'company' ? null : 'company')}
                className="inline-flex items-center gap-1 py-2 hover:text-emerald-900 transition-colors whitespace-nowrap shrink-0"
              >
                <span>{t('navCompany')}</span>
                <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
              {openMenu === 'company' && (
                <div className="absolute left-0 top-full pt-1 w-56">
                  <div className="bg-white border border-slate-200 rounded-lg shadow-lg py-2">
                    {[
                      { path: '/about', label: t('navAbout') },
                      { path: '/infrastructure', label: t('navInfrastructure') },
                      { path: '/sustainability', label: t('navSustainability') },
                      { path: '/gallery', label: t('navGallery') },
                      { path: '/careers', label: t('navCareers') },
                    ].map((item) => (
                      <Link
                        key={item.path}
                        to={localizePath(item.path)}
                        onClick={() => setOpenMenu(null)}
                        className="block px-4 py-2 text-sm text-slate-700 hover:bg-emerald-50 hover:text-emerald-900 transition-colors"
                      >
                        {item.label}
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Services dropdown covering all 7 SEO pages */}
            <div
              className="relative"
              onMouseEnter={() => setOpenMenu('services')}
              onMouseLeave={() => setOpenMenu(null)}
            >
              <button
                type="button"
                onClick={() => setOpenMenu(openMenu === 'services' ? null : 'services')}
                className="inline-flex items-center gap-1 py-2 hover:text-emerald-900 transition-colors whitespace-nowrap shrink-0"
              >
                <span>{t('navServices')}</span>
                <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
              {openMenu === 'services' && (
                <div className="absolute left-0 top-full pt-1 w-72">
                  <div className="bg-white border border-slate-200 rounded-lg shadow-lg py-2">
                    <Link
                      to={localizePath('/services')}
                      onClick={() => setOpenMenu(null)}
                      className="block px-4 py-2 text-sm font-semibold text-emerald-900 border-b border-slate-100 hover:bg-emerald-50"
                    >
                      {t('allServices')}
                    </Link>
                    {SERVICES.map((svc) => (
                      <Link
                        key={svc.slug}
                        to={localizePath(`/services/${svc.slug}`)}
                        onClick={() => setOpenMenu(null)}
                        className="block px-4 py-2 text-sm text-slate-700 hover:bg-emerald-50 hover:text-emerald-900 transition-colors"
                      >
                        {svc.index}. {pick(svc.titleEn, svc.titleHi)}
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <Link
              to={localizePath('/waste')}
              className={`py-2 hover:text-emerald-900 transition-colors whitespace-nowrap shrink-0 ${
                isActive('/waste') ? 'text-emerald-900 font-semibold' : ''
              }`}
            >
              {t('navWaste')}
            </Link>

            <Link
              to={localizePath('/compliance')}
              className={`py-2 hover:text-emerald-900 transition-colors whitespace-nowrap shrink-0 ${
                isActive('/compliance') ? 'text-emerald-900 font-semibold' : ''
              }`}
            >
              {t('navCompliance')}
            </Link>

            <Link
              to={localizePath('/contact')}
              className={`py-2 hover:text-emerald-900 transition-colors whitespace-nowrap shrink-0 ${
                isActive('/contact') ? 'text-emerald-900 font-semibold' : ''
              }`}
            >
              {t('navContact')}
            </Link>
          </nav>

          {/* Zone 3: Language Switch, Portal Access & Primary CTA */}
          <div className="hidden lg:flex items-center gap-4 shrink-0">
            <button
              type="button"
              onClick={() => setLanguage(lang === 'en' ? 'hi' : 'en')}
              aria-label="Switch Website Language"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-emerald-900 transition-colors whitespace-nowrap shrink-0 py-1.5 px-2 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700"
            >
              <Globe className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{lang === 'en' ? 'हिन्दी' : 'English'}</span>
            </button>

            <Link
              to="/supplier"
              className="text-sm font-medium text-slate-700 hover:text-emerald-900 transition-colors whitespace-nowrap shrink-0"
            >
              {t('navSupplierLogin')}
            </Link>

            {isStaff && firebaseUser && (
              <Link
                to="/admin"
                className="text-sm font-semibold text-emerald-900 hover:text-emerald-700 transition-colors whitespace-nowrap shrink-0"
              >
                {t('navAdmin')}
              </Link>
            )}

            <Link
              to={localizePath('/sell-waste')}
              className="px-4 py-2 text-sm font-semibold text-white bg-emerald-900 hover:bg-emerald-800 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700"
            >
              {t('navSellWaste')}
            </Link>
          </div>

          {/* Mobile Controls */}
          <div className="flex lg:hidden items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setLanguage(lang === 'en' ? 'hi' : 'en')}
              className="px-2.5 py-1.5 text-xs font-medium text-slate-700 border border-slate-200 rounded-md whitespace-nowrap"
            >
              {lang === 'en' ? 'हिन्दी' : 'EN'}
            </button>
            <button
              type="button"
              aria-label="Toggle navigation menu"
              onClick={() => setMobileOpen(!mobileOpen)}
              className="p-2 text-slate-700 hover:text-emerald-900 rounded-md"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Full 12-Link Drawer */}
        {mobileOpen && (
          <div className="lg:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-1 max-h-[80vh] overflow-y-auto">
            {[
              { to: localizePath('/'), label: t('navHome') },
              { to: localizePath('/about'), label: t('navAbout') },
              { to: localizePath('/services'), label: t('navServices') },
              { to: localizePath('/waste'), label: t('navWaste') },
              { to: localizePath('/infrastructure'), label: t('navInfrastructure') },
              { to: localizePath('/compliance'), label: t('navCompliance') },
              { to: localizePath('/sustainability'), label: t('navSustainability') },
              { to: localizePath('/gallery'), label: t('navGallery') },
              { to: localizePath('/careers'), label: t('navCareers') },
              { to: localizePath('/contact'), label: t('navContact') },
              { to: '/supplier', label: t('navSupplierLogin') },
              ...(isStaff ? [{ to: '/admin', label: t('navAdmin') }] : []),
            ].map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className="block px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-emerald-50 hover:text-emerald-900 rounded-md"
              >
                {item.label}
              </Link>
            ))}
            <div className="pt-3 border-t border-slate-100">
              <Link
                to={localizePath('/sell-waste')}
                onClick={() => setMobileOpen(false)}
                className="block w-full text-center px-4 py-2.5 text-sm font-semibold text-white bg-emerald-900 rounded-lg"
              >
                {t('navSellWaste')}
              </Link>
            </div>
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-1">{children}</main>

      {/* Corporate Footer */}
      <footer className="bg-slate-950 text-slate-300 border-t border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
            <div>
              <Link
                to={localizePath('/')}
                aria-label="AVITAAS Recycling Hub Home"
                className="inline-flex items-center bg-white rounded-lg px-3 py-1.5"
              >
                <img
                  src={COMPANY_INFO.logo}
                  alt="AVITAAS Recycling Hub"
                  className="h-11 w-auto object-contain"
                />
              </Link>
              <p className="mt-3 text-xs font-medium text-emerald-400">
                {pick(COMPANY_INFO.legalNameEn, COMPANY_INFO.legalNameHi)}
              </p>
              <p className="mt-4 text-sm text-slate-400 leading-relaxed">{t('footerIntro')}</p>
              <div className="mt-5 space-y-1.5 text-xs text-slate-400">
                <p>{pick(COMPANY_INFO.addressEn, COMPANY_INFO.addressHi)}</p>
                <p>
                  <a
                    href={`tel:${COMPANY_INFO.phoneTel}`}
                    className="font-mono text-slate-300 hover:text-emerald-400 transition-colors"
                  >
                    {COMPANY_INFO.phone}
                  </a>
                </p>
                <p>
                  <a
                    href={`mailto:${COMPANY_INFO.email}`}
                    className="font-mono text-slate-300 hover:text-emerald-400 transition-colors"
                  >
                    {COMPANY_INFO.email}
                  </a>
                </p>
              </div>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-white">{t('footerQuickLinks')}</h3>
              <ul className="mt-4 space-y-2.5 text-sm">
                {[
                  { to: localizePath('/'), label: t('navHome') },
                  { to: localizePath('/about'), label: t('navAbout') },
                  { to: localizePath('/waste'), label: t('navWaste') },
                  { to: localizePath('/infrastructure'), label: t('navInfrastructure') },
                  { to: localizePath('/sustainability'), label: t('navSustainability') },
                  { to: localizePath('/gallery'), label: t('navGallery') },
                  { to: localizePath('/careers'), label: t('navCareers') },
                  { to: localizePath('/contact'), label: t('navContact') },
                ].map((link) => (
                  <li key={link.to}>
                    <Link to={link.to} className="text-slate-400 hover:text-white transition-colors">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-white">{t('footerServices')}</h3>
              <ul className="mt-4 space-y-2.5 text-sm">
                {SERVICES.map((svc) => (
                  <li key={svc.slug}>
                    <Link
                      to={localizePath(`/services/${svc.slug}`)}
                      className="text-slate-400 hover:text-white transition-colors"
                    >
                      {pick(svc.titleEn, svc.titleHi)}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-white">{t('footerLegal')}</h3>
              <ul className="mt-4 space-y-2.5 text-sm">
                <li>
                  <Link
                    to={localizePath('/compliance')}
                    className="text-slate-400 hover:text-white transition-colors"
                  >
                    {t('navCompliance')}
                  </Link>
                </li>
                <li>
                  <Link
                    to="/supplier"
                    className="text-slate-400 hover:text-white transition-colors"
                  >
                    {t('navSupplierLogin')}
                  </Link>
                </li>
                <li>
                  <Link
                    to="/admin"
                    className="text-slate-400 hover:text-white transition-colors"
                  >
                    {t('navAdmin')}
                  </Link>
                </li>
                <li>
                  <Link
                    to={localizePath('/privacy')}
                    className="text-slate-400 hover:text-white transition-colors"
                  >
                    {t('footerPrivacy')}
                  </Link>
                </li>
                <li>
                  <Link
                    to={localizePath('/terms')}
                    className="text-slate-400 hover:text-white transition-colors"
                  >
                    {t('footerTerms')}
                  </Link>
                </li>
              </ul>

              <div className="mt-6 pt-6 border-t border-slate-800">
                <p className="text-xs text-slate-400 mb-2">
                  {pick('Ready to recycle with AVITAAS?', 'अवितास के साथ रीसाइक्लिंग शुरू करें')}
                </p>
                <Link
                  to={localizePath('/sell-waste')}
                  className="inline-flex items-center text-xs font-semibold text-emerald-400 hover:text-emerald-300 transition-colors"
                >
                  {t('navSellWaste')} →
                </Link>
              </div>
            </div>
          </div>

          <div className="mt-12 pt-8 border-t border-slate-800 flex flex-col md:flex-row items-start md:items-center justify-between gap-5 text-xs text-slate-500">
            <p>
              © {new Date().getFullYear()} {COMPANY_INFO.legalNameEn}. {t('footerRights')}
            </p>

            {/* Social Media Logo Links */}
            <div className="flex items-center gap-3" aria-label="AVITAAS Social Media">
              <a
                href="https://www.linkedin.com"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="LinkedIn"
                title="LinkedIn"
                className="w-9 h-9 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 hover:text-white hover:bg-[#0A66C2] hover:border-[#0A66C2] flex items-center justify-center transition-colors"
              >
                <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current" aria-hidden="true">
                  <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77Z" />
                </svg>
              </a>
              <a
                href="https://twitter.com"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Twitter"
                title="Twitter"
                className="w-9 h-9 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 hover:text-white hover:bg-[#1DA1F2] hover:border-[#1DA1F2] flex items-center justify-center transition-colors"
              >
                <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current" aria-hidden="true">
                  <path d="M22.46 6c-.77.35-1.6.58-2.46.69a4.3 4.3 0 0 0 1.88-2.38 8.59 8.59 0 0 1-2.72 1.04 4.28 4.28 0 0 0-7.29 3.9A12.14 12.14 0 0 1 3.15 4.8a4.28 4.28 0 0 0 1.32 5.71 4.24 4.24 0 0 1-1.94-.54v.05a4.28 4.28 0 0 0 3.43 4.2 4.3 4.3 0 0 1-1.93.07 4.28 4.28 0 0 0 4 2.97A8.58 8.58 0 0 1 2 19.54a12.1 12.1 0 0 0 6.56 1.92c7.88 0 12.2-6.53 12.2-12.2 0-.19 0-.37-.01-.56A8.72 8.72 0 0 0 22.46 6Z" />
                </svg>
              </a>
              <a
                href="https://www.instagram.com"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Instagram"
                title="Instagram"
                className="w-9 h-9 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 hover:text-white hover:bg-[#E1306C] hover:border-[#E1306C] flex items-center justify-center transition-colors"
              >
                <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current" aria-hidden="true">
                  <path d="M7.8 2h8.4C19.4 2 22 4.6 22 7.8v8.4a5.8 5.8 0 0 1-5.8 5.8H7.8C4.6 22 2 19.4 2 16.2V7.8A5.8 5.8 0 0 1 7.8 2m-.2 2A3.6 3.6 0 0 0 4 7.6v8.8C4 18.39 5.61 20 7.6 20h8.8a3.6 3.6 0 0 0 3.6-3.6V7.6C20 5.61 18.39 4 16.4 4H7.6m9.65 1.5a1.25 1.25 0 0 1 1.25 1.25A1.25 1.25 0 0 1 17.25 8 1.25 1.25 0 0 1 16 6.75a1.25 1.25 0 0 1 1.25-1.25M12 7a5 5 0 0 1 5 5 5 5 0 0 1-5 5 5 5 0 0 1-5-5 5 5 0 0 1 5-5m0 2a3 3 0 0 0-3 3 3 3 0 0 0 3 3 3 3 0 0 0 3-3 3 3 0 0 0-3-3Z" />
                </svg>
              </a>
              <a
                href="https://www.facebook.com"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Facebook"
                title="Facebook"
                className="w-9 h-9 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 hover:text-white hover:bg-[#1877F2] hover:border-[#1877F2] flex items-center justify-center transition-colors"
              >
                <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current" aria-hidden="true">
                  <path d="M14 13.5h2.5l1-4H14v-2c0-1.03 0-2 2-2h1.5V2.14c-.326-.043-1.557-.14-2.857-.14C11.928 2 10 3.657 10 6.7v2.8H7v4h3V22h4v-8.5Z" />
                </svg>
              </a>
            </div>

            <p className="font-mono">
              {pick('Ambala, Haryana – 133201, India', 'अंबाला, हरियाणा – 133201, भारत')}
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
};
