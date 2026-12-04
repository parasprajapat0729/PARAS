import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { collection, doc, getDoc, getDocs, query, where } from 'firebase/firestore';
import { ArrowRight, MapPin, Phone, Mail, ShieldCheck } from 'lucide-react';
import { PublicLayout } from '../../components/PublicLayout';
import { SafeImage } from '../../components/SafeImage';
import { SellWasteForm } from '../../components/SellWasteForm';
import { SeoHead } from '../../components/SeoHead';
import { useLanguage } from '../../context/LanguageContext';
import {
  COMPANY_INFO,
  DEFAULT_CERTIFICATES,
  IMAGES,
  PROCESSING_CAPACITIES,
  SERVICES,
  WASTE_CATEGORIES,
} from '../../data/siteData';
import { db } from '../../lib/firebase';
import { CertificateRecord, CmsContentBlock } from '../../types';

export const HomePage: React.FC = () => {
  const { lang, t, localizePath, pick } = useLanguage();
  const [cmsHome, setCmsHome] = useState<CmsContentBlock | null>(null);
  const [certificates, setCertificates] = useState<CertificateRecord[]>(DEFAULT_CERTIFICATES);

  useEffect(() => {
    let active = true;

    async function loadPublicData() {
      try {
        const cmsSnap = await getDoc(doc(db, 'cmsContent', 'homepage'));
        if (active && cmsSnap.exists()) {
          setCmsHome(cmsSnap.data() as CmsContentBlock);
        }
      } catch {
        // Fallback to default copy cleanly
      }

      try {
        const certQuery = query(
          collection(db, 'certificates'),
          where('isActive', '==', true),
          where('isPublic', '==', true)
        );
        const certSnap = await getDocs(certQuery);
        if (active && !certSnap.empty) {
          const today = new Date().toISOString().slice(0, 10);
          const validDocs = certSnap.docs
            .map((d) => ({ id: d.id, ...(d.data() as CertificateRecord) }))
            .filter((c) => !c.validUntil || c.validUntil >= today);
          if (validDocs.length > 0) {
            setCertificates(validDocs);
          }
        }
      } catch {
        // Fallback to default regulatory certificates
      }
    }

    loadPublicData();
    return () => {
      active = false;
    };
  }, []);

  const heroHeadline =
    lang === 'hi'
      ? cmsHome?.heroHeadlineHi || t('heroHeadline')
      : cmsHome?.heroHeadlineEn || t('heroHeadline');
  const heroDescription =
    lang === 'hi'
      ? cmsHome?.heroDescriptionHi || t('heroDescription')
      : cmsHome?.heroDescriptionEn || t('heroDescription');
  const contactPhone = cmsHome?.contactPhone || COMPANY_INFO.phone;
  const contactEmail = cmsHome?.contactEmail || COMPANY_INFO.email;

  return (
    <PublicLayout>
      <SeoHead
        title={
          lang === 'hi'
            ? cmsHome?.seoTitleHi || 'अवितास रीसाइक्लिंग हब — भारत में औद्योगिक ई-वेस्ट रीसाइक्लिंग'
            : cmsHome?.seoTitleEn ||
              'AVITAAS Recycling Hub — Industrial E-Waste Recycling Company in India'
        }
        description={heroDescription}
      />

      {/* Optional Admin-managed Announcement Bar */}
      {(cmsHome?.announcementEn || cmsHome?.announcementHi) && (
        <div className="bg-emerald-950 text-emerald-100 text-xs py-2 px-4 text-center border-b border-emerald-900">
          {pick(cmsHome?.announcementEn || '', cmsHome?.announcementHi || cmsHome?.announcementEn || '')}
        </div>
      )}

      {/* 1. Hero Section */}
      <section className="relative bg-slate-950 text-white overflow-hidden">
        <div className="absolute inset-0">
          <SafeImage
            src={IMAGES.hero}
            alt="AVITAAS Recycling Hub Industrial E-Waste Processing Facility in Ambala, Haryana"
            className="w-full h-full object-cover opacity-55"
            loading="eager"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-slate-950/92 via-emerald-950/75 to-slate-950/35" />
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 lg:py-28">
          <div className="max-w-3xl">
            <p className="text-xs font-medium tracking-wide text-emerald-300">
              {t('heroKicker')}
            </p>
            <h1 className="mt-4 text-3xl sm:text-5xl lg:text-[3.5rem] font-extrabold tracking-tight leading-[1.08] text-white">
              {heroHeadline}
            </h1>
            <p className="mt-6 text-base sm:text-lg text-slate-200 leading-relaxed max-w-2xl">
              {heroDescription}
            </p>

            <div className="mt-9 flex flex-wrap items-center gap-4">
              <Link
                to={localizePath('/sell-waste')}
                className="inline-flex items-center gap-2 px-6 py-3.5 text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-600 rounded-lg transition-colors whitespace-nowrap"
              >
                <span>{t('ctaSellWaste')}</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to={localizePath('/services')}
                className="inline-flex items-center px-6 py-3.5 text-sm font-semibold text-white border border-white/30 hover:bg-white/10 rounded-lg transition-colors whitespace-nowrap"
              >
                {t('ctaExploreServices')}
              </Link>
              <Link
                to={localizePath('/contact')}
                className="inline-flex items-center px-4 py-3.5 text-sm font-medium text-emerald-200 hover:text-white transition-colors whitespace-nowrap"
              >
                {t('ctaContactUs')}
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Approved Processing Capacities — Full-Width 4-Column Strip */}
      <section className="bg-slate-50 border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-3 mb-7">
            <div>
              <h2 className="text-lg font-bold text-slate-900">{t('sectionCapacityTitle')}</h2>
              <p className="mt-1 text-xs text-slate-500 max-w-2xl">{t('sectionCapacityNote')}</p>
            </div>
            <Link
              to={localizePath('/infrastructure')}
              className="text-xs font-semibold text-emerald-900 hover:text-emerald-700 inline-flex items-center gap-1 whitespace-nowrap"
            >
              <span>{t('navInfrastructure')}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 bg-white border border-slate-200 rounded-xl">
            {PROCESSING_CAPACITIES.map((cap) => (
              <div key={cap.id} className="p-6">
                <p className="text-xs font-medium text-slate-500">
                  {pick(cap.categoryEn, cap.categoryHi)}
                </p>
                <div className="mt-2 flex items-baseline gap-2">
                  <span className="text-3xl font-bold font-mono tabular-nums text-emerald-950">
                    {cap.value}
                  </span>
                  <span className="text-xs font-semibold text-emerald-800">
                    {pick(cap.unitEn, cap.unitHi)}
                  </span>
                </div>
                <p className="mt-2 text-xs text-slate-500">
                  {pick(cap.annualNoteEn, cap.annualNoteHi)}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3. Company Introduction */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-xs font-semibold text-emerald-800">
                {pick(COMPANY_INFO.legalNameEn, COMPANY_INFO.legalNameHi)}
              </p>
              <h2 className="mt-3 text-3xl sm:text-4xl font-bold tracking-tight text-slate-900">
                {t('sectionIntroTitle')}
              </h2>
              <p className="mt-5 text-base text-slate-600 leading-relaxed">
                {t('sectionIntroLead')}
              </p>
              <p className="mt-4 text-sm text-slate-600 leading-relaxed">
                {pick(
                  'Situated at Village Abdulagarh, Tehsil Barara, Ambala (Haryana), our integrated facility brings together mechanical dismantling, PCB precious metal beneficiation, dry cable granulation, polymer recovery, and enterprise IT refurbishment with digital supplier procurement.',
                  'ग्राम अब्दुल्लागढ़, तहसील बराड़ा, अंबाला (हरियाणा) में स्थित हमारा एकीकृत संयंत्र मैकेनिकल डिसमेंटलिंग, पीसीबी धातु रिकवरी, ड्राई केबल ग्रैनुलेशन, प्लास्टिक रीसाइक्लिंग और डिजिटल सप्लायर खरीद को एक साथ जोड़ता है।'
                )}
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-6 pt-6 border-t border-slate-200">
                <Link
                  to={localizePath('/about')}
                  className="inline-flex items-center gap-2 text-sm font-semibold text-emerald-900 hover:text-emerald-700"
                >
                  <span>{t('navAbout')}</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  to="/supplier"
                  className="inline-flex items-center gap-2 text-sm font-semibold text-slate-700 hover:text-emerald-900"
                >
                  <span>{t('ctaSupplierPortal')}</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="h-full min-h-[340px] rounded-xl overflow-hidden border border-slate-200">
                <SafeImage
                  src={IMAGES.ewaste}
                  alt="AVITAAS E-Waste Dismantling and Sorting Line"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Our Services (7 Industrial Services) */}
      <section className="py-20 bg-slate-50 border-y border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-12">
            <div className="max-w-2xl">
              <h2 className="text-3xl font-bold tracking-tight text-slate-900">
                {t('sectionServicesTitle')}
              </h2>
              <p className="mt-3 text-base text-slate-600">{t('sectionServicesSub')}</p>
            </div>
            <Link
              to={localizePath('/services')}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-900 hover:text-emerald-700 whitespace-nowrap"
            >
              <span>{t('allServices')}</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {SERVICES.map((svc, idx) => (
              <Link
                key={svc.slug}
                to={localizePath(`/services/${svc.slug}`)}
                className={`group bg-white border border-slate-200 rounded-xl overflow-hidden hover:border-emerald-700 transition-colors flex flex-col ${
                  idx === 0 ? 'lg:col-span-2' : ''
                }`}
              >
                <div className={`overflow-hidden ${idx === 0 ? 'h-60' : 'h-48'}`}>
                  <SafeImage
                    src={svc.image}
                    alt={pick(svc.titleEn, svc.titleHi)}
                    className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                  />
                </div>
                <div className="p-6 flex-1 flex flex-col justify-between">
                  <div>
                    <p className="text-xs font-mono text-emerald-800">{svc.index}.</p>
                    <h3 className="mt-1.5 text-lg font-bold text-slate-900 group-hover:text-emerald-900">
                      {pick(svc.titleEn, svc.titleHi)}
                    </h3>
                    <p className="mt-2.5 text-sm text-slate-600 leading-relaxed">
                      {pick(svc.shortEn, svc.shortHi)}
                    </p>
                  </div>
                  <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between text-xs font-semibold text-emerald-900">
                    <span>{t('viewDetails')}</span>
                    <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 5. Waste We Accept */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-12">
            <div className="max-w-2xl">
              <h2 className="text-3xl font-bold tracking-tight text-slate-900">
                {t('sectionWasteTitle')}
              </h2>
              <p className="mt-3 text-base text-slate-600">{t('sectionWasteSub')}</p>
            </div>
            <Link
              to={localizePath('/waste')}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-900 hover:text-emerald-700 whitespace-nowrap"
            >
              <span>{t('viewDetails')}</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {WASTE_CATEGORIES.map((cat) => (
              <div
                key={cat.id}
                className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col"
              >
                <div className="h-44 overflow-hidden">
                  <SafeImage
                    src={cat.image}
                    alt={pick(cat.titleEn, cat.titleHi)}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-6 flex-1 flex flex-col">
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                    <span className="font-mono">{cat.preferredUnits}</span>
                  </div>
                  <h3 className="mt-1.5 text-lg font-bold text-slate-900">
                    {pick(cat.titleEn, cat.titleHi)}
                  </h3>
                  <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                    {pick(cat.summaryEn, cat.summaryHi)}
                  </p>
                  <ul className="mt-4 space-y-1.5 text-xs text-slate-600 flex-1">
                    {pick(cat.itemsEn, cat.itemsHi).map((item) => (
                      <li key={item} className="flex items-start gap-2">
                        <span className="text-emerald-800 font-bold" aria-hidden="true">·</span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                  <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
                    <Link
                      to={`${localizePath('/waste')}#${cat.id}`}
                      className="text-xs font-semibold text-slate-700 hover:text-emerald-900"
                    >
                      {t('viewDetails')}
                    </Link>
                    <Link
                      to={`${localizePath('/sell-waste')}?category=${encodeURIComponent(cat.titleEn)}`}
                      className="text-xs font-semibold text-emerald-900 hover:text-emerald-700 inline-flex items-center gap-1"
                    >
                      <span>{t('submitEnquiry')}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 6. Why Choose AVITAAS */}
      <section className="py-20 bg-emerald-950 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-12">
            <h2 className="text-3xl font-bold tracking-tight text-white">
              {t('sectionWhyTitle')}
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-10 gap-y-10">
            {[
              { idx: '01', title: t('why1Title'), desc: t('why1Desc') },
              { idx: '02', title: t('why2Title'), desc: t('why2Desc') },
              { idx: '03', title: t('why3Title'), desc: t('why3Desc') },
              { idx: '04', title: t('why4Title'), desc: t('why4Desc') },
              { idx: '05', title: t('why5Title'), desc: t('why5Desc') },
              { idx: '06', title: t('why6Title'), desc: t('why6Desc') },
            ].map((item) => (
              <div key={item.idx} className="pt-5 border-t border-emerald-800/80">
                <p className="text-xs font-mono text-emerald-300">{item.idx}</p>
                <h3 className="mt-2 text-lg font-semibold text-white">{item.title}</h3>
                <p className="mt-2.5 text-sm text-emerald-100/80 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 7. Certifications & Compliance */}
      <section className="py-20 bg-slate-50 border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-12">
            <div className="max-w-2xl">
              <h2 className="text-3xl font-bold tracking-tight text-slate-900">
                {t('sectionComplianceTitle')}
              </h2>
              <p className="mt-3 text-base text-slate-600">{t('sectionComplianceSub')}</p>
            </div>
            <Link
              to={localizePath('/compliance')}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-900 hover:text-emerald-700 whitespace-nowrap"
            >
              <span>{t('allCompliance')}</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {certificates.slice(0, 6).map((cert) => (
              <div
                key={cert.id || cert.certificateNumber}
                className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                    <span className="font-medium text-emerald-900">{cert.category}</span>
                    <ShieldCheck className="w-4 h-4 text-emerald-800 shrink-0" aria-hidden="true" />
                  </div>
                  <h3 className="mt-2 text-base font-bold text-slate-900">
                    {pick(cert.titleEn, cert.titleHi)}
                  </h3>
                  <p className="mt-2 text-xs text-slate-600 leading-relaxed">
                    {pick(cert.scopeEn, cert.scopeHi)}
                  </p>
                </div>
                <div className="mt-5 pt-4 border-t border-slate-100 text-xs text-slate-500 space-y-1">
                  <p className="truncate">{cert.authority}</p>
                  <p className="font-mono text-slate-700">
                    {cert.certificateNumber} · {pick('Valid thru', 'वैधता')} {cert.validUntil}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 8. Prominent Sell Your Waste Business Enquiry Section */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
            <div className="lg:col-span-5">
              <p className="text-xs font-semibold text-emerald-800">
                {pick('B2B Material Procurement', 'बी2बी सामग्री खरीद')}
              </p>
              <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
                {t('sectionEnquiryTitle')}
              </h2>
              <p className="mt-4 text-sm text-slate-600 leading-relaxed">
                {t('sectionEnquirySub')}
              </p>

              <div className="mt-8 p-6 bg-slate-50 border border-slate-200 rounded-xl">
                <h3 className="text-sm font-bold text-slate-900">
                  {pick('Regular Corporate or Telecom Supplier?', 'नियमित कॉर्पोरेट या टेलीकॉम सप्लायर हैं?')}
                </h3>
                <p className="mt-2 text-xs text-slate-600 leading-relaxed">
                  {pick(
                    'Use the AVITAAS Supplier Portal to upload GST/PAN KYC, submit multi-item material offers with unique Offer IDs, review commercial quotations, schedule pickups, and download weighment slips.',
                    'जीएसटी/पैन केवाईसी अपलोड करने, यूनिक ऑफर आईडी के साथ सामग्री ऑफर सबमिट करने, कोटेशन देखने और पिकअप शेड्यूल करने के लिए अवितास सप्लायर पोर्टल का उपयोग करें।'
                  )}
                </p>
                <Link
                  to="/supplier"
                  className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-emerald-900 hover:text-emerald-700"
                >
                  <span>{t('ctaSupplierPortal')}</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>

            <div className="lg:col-span-7 bg-slate-50 border border-slate-200 rounded-xl p-6 sm:p-8">
              <SellWasteForm enquiryType="sell_waste" />
            </div>
          </div>
        </div>
      </section>

      {/* 9. Contact & Plant Map Section */}
      <section className="py-16 bg-slate-50 border-t border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
            <div className="lg:col-span-5 flex flex-col justify-center">
              <h2 className="text-2xl font-bold text-slate-900">{t('sectionContactTitle')}</h2>
              <div className="mt-6 space-y-5 text-sm text-slate-700">
                <div className="flex items-start gap-3">
                  <MapPin className="w-5 h-5 text-emerald-800 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-slate-900">
                      {pick(COMPANY_INFO.legalNameEn, COMPANY_INFO.legalNameHi)}
                    </p>
                    <p className="mt-0.5 text-slate-600">
                      {pick(COMPANY_INFO.addressEn, COMPANY_INFO.addressHi)}
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Phone className="w-5 h-5 text-emerald-800 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-mono text-slate-900">{contactPhone}</p>
                    <p className="font-mono text-xs text-slate-500">
                      {pick('Procurement Desk:', 'खरीद डेस्क:')} {COMPANY_INFO.procurementPhone}
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Mail className="w-5 h-5 text-emerald-800 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-mono text-slate-900">{contactEmail}</p>
                    <p className="font-mono text-xs text-slate-500">{COMPANY_INFO.complianceEmail}</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-7 min-h-[300px] rounded-xl overflow-hidden border border-slate-200 bg-white">
              <iframe
                title="AVITAAS Recycling Hub Plant Location — Ambala, Haryana"
                src={COMPANY_INFO.mapEmbedUrl}
                className="w-full h-full min-h-[300px] border-0"
                loading="lazy"
              />
            </div>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
};
