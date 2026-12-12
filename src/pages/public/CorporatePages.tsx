import React, { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { collection, getDocs, query, where } from 'firebase/firestore';
import { ArrowLeft, ArrowRight, CheckCircle2, ShieldCheck, MapPin, Phone, Mail } from 'lucide-react';
import { PublicLayout } from '../../components/PublicLayout';
import { IsoCertificationBadge, parseIsoStandard } from '../../components/IsoCertificationBadge';
import { SafeImage } from '../../components/SafeImage';
import { SellWasteForm } from '../../components/SellWasteForm';
import { SeoHead } from '../../components/SeoHead';
import { useLanguage } from '../../context/LanguageContext';
import {
  CAREER_OPENINGS,
  COMPANY_INFO,
  DEFAULT_CERTIFICATES,
  ERP_API_ENDPOINTS,
  EWASTE_HAZARDS,
  EWASTE_LIFECYCLE_STEPS,
  EWASTE_RECOVERABLE_RESOURCES,
  IMAGES,
  PROCESSING_STREAMS,
  SERVICES,
  WASTE_CATEGORIES,
} from '../../data/siteData';
import { db } from '../../lib/firebase';
import { CertificateRecord } from '../../types';

// ---------------------------------------------------------------------------
// About Us Page
// ---------------------------------------------------------------------------
export const AboutPage: React.FC = () => {
  const { pick, localizePath, t } = useLanguage();

  return (
    <PublicLayout>
      <SeoHead
        title={pick('About Us — AVITAAS Recycling Hub Private Limited', 'हमारे बारे में — अवितास रीसाइक्लिंग हब')}
        description={pick(
          'Learn about AVITAAS Recycling Hub Private Limited, our Ambala Haryana plant infrastructure, vision, leadership, and environmental commitment.',
          'अवितास रीसाइक्लिंग हब प्राइवेट लिमिटेड, हमारे अंबाला संयंत्र, विजन और पर्यावरण प्रतिबद्धता के बारे में जानें।'
        )}
      />

      <section className="bg-slate-50 border-b border-slate-200 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-semibold text-emerald-800">{t('navAbout')}</p>
          <h1 className="mt-2 text-3xl sm:text-5xl font-extrabold tracking-tight text-slate-900 max-w-3xl">
            {pick(
              'Engineering India’s Compliant Industrial Recycling Infrastructure',
              'भारत के वैधानिक औद्योगिक रीसाइक्लिंग बुनियादी ढांचे का निर्माण'
            )}
          </h1>
          <p className="mt-5 text-base text-slate-600 max-w-3xl leading-relaxed">
            {pick(
              'AVITAAS RECYCLING HUB PRIVATE LIMITED is an industrial e-waste recycling, refurbishment, and material recovery enterprise headquartered at Village Abdulagarh, Tehsil Barara, Ambala, Haryana. We bridge the gap between corporate waste generators and circular raw-material supply chains.',
              'अवितास रीसाइक्लिंग हब प्राइवेट लिमिटेड ग्राम अब्दुल्लागढ़, तहसील बराड़ा, अंबाला, हरियाणा में स्थित एक प्रमुख औद्योगिक ई-वेस्ट रीसाइक्लिंग और सामग्री रिकवरी कंपनी है।'
            )}
          </p>
        </div>
      </section>

      <section className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12 items-stretch">
          <div className="lg:col-span-6">
            <div className="h-full min-h-[320px] rounded-xl overflow-hidden border border-slate-200">
              <SafeImage
                src={IMAGES.hero}
                alt="AVITAAS Recycling Hub Ambala Plant"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
          <div className="lg:col-span-6 space-y-8 flex flex-col justify-center">
            <div>
              <h2 className="text-xl font-bold text-slate-900">
                {pick('Our Vision', 'हमारा दृष्टिकोण (Vision)')}
              </h2>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                {pick(
                  'To build India’s most transparent, high-recovery, and environmentally accountable industrial e-waste and waste management hub—returning critical metals and polymers back to domestic manufacturing.',
                  'भारत का सबसे पारदर्शी, उच्च-रिकवरी और पर्यावरण के प्रति उत्तरदायी औद्योगिक रीसाइक्लिंग केंद्र स्थापित करना।'
                )}
              </p>
            </div>
            <div className="pt-6 border-t border-slate-200">
              <h2 className="text-xl font-bold text-slate-900">
                {pick('Our Mission', 'हमारा मिशन (Mission)')}
              </h2>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                {pick(
                  'Deliver compliant, auditable B2B waste procurement and zero-open-burning processing lines powered by digital traceability from material offer to weighment and financial settlement.',
                  'सामग्री ऑफर से लेकर वेमेंट और भुगतान तक डिजिटल पारदर्शिता के साथ वैधानिक और सुरक्षित बी2बी रीसाइक्लिंग सेवाएं प्रदान करना।'
                )}
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="py-16 bg-slate-50 border-y border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-2xl font-bold text-slate-900 mb-8">
            {pick('Corporate Values & Management Principles', 'कॉर्पोरेट मूल्य एवं प्रबंधन सिद्धांत')}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              {
                idx: '01',
                titleEn: 'Regulatory First',
                titleHi: 'विनियामक अनुपालन सर्वोपरि',
                descEn: 'Strict adherence to CPCB, HSPCB, E-Waste Management Rules, and documented chain of custody.',
                descHi: 'सीपीसीबी, एचएसपीसीबी और ई-वेस्ट प्रबंधन नियमों का कड़ाई से पालन।',
              },
              {
                idx: '02',
                titleEn: 'Commercial Transparency',
                titleHi: 'व्यावसायिक पारदर्शिता',
                descEn: 'Electronic weighment slips, versioned quotations, and GST-compliant settlement for every supplier.',
                descHi: 'प्रत्येक सप्लायर के लिए डिजिटल वेमेंट स्लिप, स्पष्ट कोटेशन और जीएसटी बिलिंग।',
              },
              {
                idx: '03',
                titleEn: 'Worker Safety (EHS)',
                titleHi: 'श्रमिक सुरक्षा एवं स्वास्थ्य',
                descEn: 'Closed dust-extraction systems, mandatory PPE, and ISO 45001 aligned plant safety protocols.',
                descHi: 'आधुनिक डस्ट-फिल्ट्रेशन, अनिवार्य पीपीई और आईएसओ 45001 सुरक्षा मानक।',
              },
              {
                idx: '04',
                titleEn: 'Circular Innovation',
                titleHi: 'सर्कुलर तकनीक एवं नवाचार',
                descEn: 'Continuous investment in dry mechanical separation, refurbishment labs, and ERP integration.',
                descHi: 'ड्राई मैकेनिकल सेपरेशन, नवीनीकरण लैब और ईआरपी एकीकरण में निरंतर निवेश।',
              },
            ].map((val) => (
              <div key={val.idx} className="bg-white border border-slate-200 rounded-xl p-6">
                <p className="text-xs font-mono text-emerald-800">{val.idx}</p>
                <h3 className="mt-2 text-base font-bold text-slate-900">
                  {pick(val.titleEn, val.titleHi)}
                </h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                  {pick(val.descEn, val.descHi)}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-12 bg-white border border-slate-200 rounded-xl p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div>
              <h3 className="text-lg font-bold text-slate-900">
                {pick('Leadership & Plant Governance', 'नेतृत्व एवं संयंत्र संचालन')}
              </h3>
              <p className="mt-2 text-sm text-slate-600 max-w-2xl">
                {pick(
                  'Led by an industrial operations and compliance leadership team with deep domain experience across electronics recovery, non-ferrous metallurgy, telecom decommissioning, and environmental governance.',
                  'इलेक्ट्रॉनिक्स रिकवरी, धातु विज्ञान, टेलीकॉम डीकमीशनिंग और पर्यावरण अनुपालन में अनुभवी औद्योगिक नेतृत्व टीम द्वारा संचालित।'
                )}
              </p>
            </div>
            <Link
              to={localizePath('/contact')}
              className="px-5 py-2.5 text-sm font-semibold text-white bg-emerald-900 hover:bg-emerald-800 rounded-lg whitespace-nowrap"
            >
              {t('ctaContactUs')}
            </Link>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
};

// ---------------------------------------------------------------------------
// Services Index Page
// ---------------------------------------------------------------------------
export const ServicesListPage: React.FC = () => {
  const { pick, localizePath, t } = useLanguage();

  return (
    <PublicLayout>
      <SeoHead
        title={pick('Our Recycling Services — AVITAAS Recycling Hub India', 'हमारी सेवाएं — अवितास रीसाइक्लिंग हब')}
        description={pick(
          'Explore all 7 industrial recycling services at AVITAAS: E-Waste Recycling, Refurbishment, Telecom Scrap, PCB Recycling, Cable & Wire, Plastic, and Industrial Waste Management.',
          'अवितास की सभी 7 औद्योगिक रीसाइक्लिंग सेवाओं के बारे में जानें।'
        )}
      />

      <section className="bg-slate-50 border-b border-slate-200 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-semibold text-emerald-800">{t('navServices')}</p>
          <h1 className="mt-2 text-3xl sm:text-5xl font-extrabold tracking-tight text-slate-900">
            {t('sectionServicesTitle')}
          </h1>
          <p className="mt-4 text-base text-slate-600 max-w-2xl">{t('sectionServicesSub')}</p>
        </div>
      </section>

      <section className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          {SERVICES.map((svc) => (
            <div
              key={svc.slug}
              className="grid grid-cols-1 lg:grid-cols-12 border border-slate-200 rounded-xl overflow-hidden bg-white"
            >
              <div className="lg:col-span-4 min-h-[220px]">
                <SafeImage
                  src={svc.image}
                  alt={pick(svc.titleEn, svc.titleHi)}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="lg:col-span-8 p-6 sm:p-8 flex flex-col justify-between">
                <div>
                  <p className="text-xs font-mono text-emerald-800">
                    {svc.index} · {svc.seoKeyword}
                  </p>
                  <h2 className="mt-1.5 text-2xl font-bold text-slate-900">
                    {pick(svc.titleEn, svc.titleHi)}
                  </h2>
                  <p className="mt-3 text-sm text-slate-600 leading-relaxed">
                    {pick(svc.descriptionEn, svc.descriptionHi)}
                  </p>
                </div>
                <div className="mt-6 pt-5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-4">
                  <p className="text-xs text-slate-500">
                    {pick(svc.complianceNoteEn, svc.complianceNoteHi)}
                  </p>
                  <div className="flex items-center gap-4">
                    <Link
                      to={localizePath(`/services/${svc.slug}`)}
                      className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-900 hover:text-emerald-700 whitespace-nowrap"
                    >
                      <span>{t('viewDetails')}</span>
                      <ArrowRight className="w-4 h-4" />
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>
    </PublicLayout>
  );
};

// ---------------------------------------------------------------------------
// Individual SEO Service Detail Page
// ---------------------------------------------------------------------------
export const ServiceDetailPage: React.FC = () => {
  const { slug } = useParams();
  const { pick, localizePath, t } = useLanguage();
  const service = SERVICES.find((s) => s.slug === slug) || SERVICES[0];

  return (
    <PublicLayout>
      <SeoHead
        title={`${pick(service.titleEn, service.titleHi)} — AVITAAS Recycling Hub`}
        description={pick(service.shortEn, service.shortHi)}
      />

      <section className="bg-slate-50 border-b border-slate-200 py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <Link
            to={localizePath('/services')}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-900 hover:text-emerald-700"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{t('allServices')}</span>
          </Link>
          <p className="mt-4 text-xs font-mono text-slate-500">
            {service.index} · {service.seoKeyword}
          </p>
          <h1 className="mt-2 text-3xl sm:text-5xl font-extrabold tracking-tight text-slate-900">
            {pick(service.titleEn, service.titleHi)}
          </h1>
          <p className="mt-4 text-base text-slate-600 max-w-3xl leading-relaxed">
            {pick(service.descriptionEn, service.descriptionHi)}
          </p>
        </div>
      </section>

      <section className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12">
          <div className="lg:col-span-7 space-y-10">
            <div className="rounded-xl overflow-hidden border border-slate-200 aspect-[16/10]">
              <SafeImage
                src={service.image}
                alt={pick(service.titleEn, service.titleHi)}
                className="w-full h-full object-cover"
              />
            </div>

            <div>
              <h2 className="text-xl font-bold text-slate-900">
                {pick('Process Overview', 'प्रक्रिया का विवरण')}
              </h2>
              <ol className="mt-4 space-y-3">
                {pick(service.processStepsEn, service.processStepsHi).map((step, i) => (
                  <li
                    key={step}
                    className="flex items-start gap-4 p-4 bg-slate-50 border border-slate-200 rounded-lg"
                  >
                    <span className="font-mono text-xs font-bold text-emerald-900 mt-0.5">
                      0{i + 1}
                    </span>
                    <span className="text-sm text-slate-700">{step}</span>
                  </li>
                ))}
              </ol>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div className="p-6 bg-slate-50 border border-slate-200 rounded-xl">
                <h3 className="text-base font-bold text-slate-900">
                  {pick('Accepted Materials', 'स्वीकार्य सामग्री')}
                </h3>
                <ul className="mt-3 space-y-2 text-sm text-slate-600">
                  {pick(service.acceptedMaterialsEn, service.acceptedMaterialsHi).map((mat) => (
                    <li key={mat} className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-800 shrink-0 mt-0.5" />
                      <span>{mat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="p-6 bg-emerald-950 text-white rounded-xl flex flex-col justify-between">
                <div>
                  <h3 className="text-base font-bold text-white">
                    {pick('Environmental Benefits & Compliance', 'पर्यावरण लाभ एवं अनुपालन')}
                  </h3>
                  <p className="mt-3 text-sm text-emerald-100/90 leading-relaxed">
                    {pick(service.environmentalBenefitEn, service.environmentalBenefitHi)}
                  </p>
                </div>
                <p className="mt-5 pt-4 border-t border-emerald-800 text-xs text-emerald-300">
                  {pick(service.complianceNoteEn, service.complianceNoteHi)}
                </p>
              </div>
            </div>

            {/* Extra E-Waste Technical Breakdown on E-Waste Services */}
            {(service.slug === 'e-waste-recycling' || service.slug === 'e-waste-refurbishment') && (
              <div className="space-y-6 pt-6 border-t border-slate-200">
                <div>
                  <h3 className="text-lg font-bold text-slate-900">
                    {pick(
                      'Hazardous Substances Safely Contained During E-Waste Processing',
                      'ई-वेस्ट प्रोसेसिंग के दौरान सुरक्षित रूप से अलग किए जाने वाले हानिकारक तत्व'
                    )}
                  </h3>
                  <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {EWASTE_HAZARDS.map((h) => (
                      <div key={h.element} className="p-4 bg-slate-50 border border-slate-200 rounded-lg">
                        <p className="text-sm font-bold text-slate-900">{h.element}</p>
                        <p className="mt-1 text-xs font-medium text-emerald-900">
                          {pick(h.sourceEn, h.sourceHi)}
                        </p>
                        <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">
                          {pick(h.riskEn, h.riskHi)}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <h3 className="text-lg font-bold text-slate-900">
                    {pick(
                      'Secondary Raw Materials Recovered',
                      'पुनर्प्राप्त द्वितीयक कच्चा माल'
                    )}
                  </h3>
                  <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {EWASTE_RECOVERABLE_RESOURCES.map((r) => (
                      <div key={r.materialEn} className="p-4 bg-white border border-slate-200 rounded-lg">
                        <p className="text-sm font-bold text-emerald-950">
                          {pick(r.materialEn, r.materialHi)}
                        </p>
                        <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">
                          {pick(r.sourceEn, r.sourceHi)}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="lg:col-span-5">
            <div className="sticky top-24 bg-slate-50 border border-slate-200 rounded-xl p-6 sm:p-8">
              <h2 className="text-xl font-bold text-slate-900">
                {pick('Request Commercial Quotation', 'व्यावसायिक कोटेशन का अनुरोध करें')}
              </h2>
              <p className="mt-2 text-xs text-slate-600 mb-6">
                {pick(
                  'Share your material availability for this recycling line. Our procurement team responds within 24 hours.',
                  'इस रीसाइक्लिंग सेवा के लिए अपनी सामग्री का विवरण साझा करें।'
                )}
              </p>
              <SellWasteForm enquiryType="sell_waste" compact />
            </div>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
};

// ---------------------------------------------------------------------------
// Waste Categories Page
// ---------------------------------------------------------------------------
export const WasteCategoriesPage: React.FC = () => {
  const { pick, localizePath, t } = useLanguage();
  const [selectedId, setSelectedId] = useState<string>(WASTE_CATEGORIES[0].id);
  const activeCategory = WASTE_CATEGORIES.find((c) => c.id === selectedId) || WASTE_CATEGORIES[0];

  return (
    <PublicLayout>
      <SeoHead
        title={pick('Waste Categories We Accept — AVITAAS Recycling Hub', 'स्वीकार्य अपशिष्ट श्रेणियां — अवितास')}
        description={pick(
          'AVITAAS accepts IT Equipment, Telecom Equipment (RRU/BBU/BTS), Electronic Components & PCBs, Electrical Waste, Plastic Waste, and authorized Industrial Waste.',
          'अवितास आईटी उपकरण, टेलीकॉम उपकरण, पीसीबी, इलेक्ट्रिकल अपशिष्ट, प्लास्टिक और औद्योगिक अपशिष्ट स्वीकार करता है।'
        )}
      />

      <section className="bg-slate-50 border-b border-slate-200 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-semibold text-emerald-800">{t('navWaste')}</p>
          <h1 className="mt-2 text-3xl sm:text-5xl font-extrabold tracking-tight text-slate-900">
            {t('sectionWasteTitle')}
          </h1>
          <p className="mt-4 text-base text-slate-600 max-w-3xl">{t('sectionWasteSub')}</p>

          {/* Interactive Category Filter Tabs */}
          <div className="mt-8 flex flex-wrap gap-2">
            {WASTE_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedId(cat.id)}
                className={`px-4 py-2 text-sm font-medium rounded-lg border transition-colors whitespace-nowrap ${
                  selectedId === cat.id
                    ? 'bg-emerald-900 text-white border-emerald-900'
                    : 'bg-white text-slate-700 border-slate-200 hover:border-emerald-700'
                }`}
              >
                {pick(cat.titleEn, cat.titleHi)}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Spotlight Detail Panel for Selected Category */}
      <section className="py-14 bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
          <div className="lg:col-span-5 min-h-[280px] rounded-xl overflow-hidden border border-slate-200">
            <SafeImage
              src={activeCategory.image}
              alt={pick(activeCategory.titleEn, activeCategory.titleHi)}
              className="w-full h-full object-cover"
            />
          </div>
          <div className="lg:col-span-7 flex flex-col justify-between">
            <div>
              <p className="text-xs font-mono text-emerald-800">
                {pick('Preferred Measurement:', 'माप की इकाई:')} {activeCategory.preferredUnits}
              </p>
              <h2 className="mt-2 text-3xl font-bold text-slate-900">
                {pick(activeCategory.titleEn, activeCategory.titleHi)}
              </h2>
              <p className="mt-3 text-base text-slate-600 leading-relaxed">
                {pick(activeCategory.summaryEn, activeCategory.summaryHi)}
              </p>

              <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-3">
                {pick(activeCategory.itemsEn, activeCategory.itemsHi).map((item) => (
                  <div
                    key={item}
                    className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg text-sm font-medium text-slate-800 flex items-center gap-2.5"
                  >
                    <CheckCircle2 className="w-4 h-4 text-emerald-800 shrink-0" />
                    <span>{item}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-8 pt-6 border-t border-slate-200 flex flex-wrap items-center justify-between gap-4">
              <p className="text-xs text-slate-600">
                {pick(activeCategory.recoveryHighlightEn, activeCategory.recoveryHighlightHi)}
              </p>
              <div className="flex items-center gap-3">
                <Link
                  to={`${localizePath('/sell-waste')}?category=${encodeURIComponent(activeCategory.titleEn)}`}
                  className="px-5 py-2.5 text-sm font-semibold text-white bg-emerald-900 hover:bg-emerald-800 rounded-lg transition-colors whitespace-nowrap"
                >
                  {t('submitEnquiry')}
                </Link>
                <Link
                  to="/supplier"
                  className="px-5 py-2.5 text-sm font-semibold text-emerald-900 border border-emerald-900/30 hover:bg-emerald-50 rounded-lg transition-colors whitespace-nowrap"
                >
                  {t('ctaSupplierPortal')}
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Complete 6-Category Reference Matrix */}
      <section className="py-16 bg-slate-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {WASTE_CATEGORIES.map((cat) => (
            <div key={cat.id} id={cat.id} className="bg-white border border-slate-200 rounded-xl p-6">
              <h3 className="text-lg font-bold text-slate-900">
                {pick(cat.titleEn, cat.titleHi)}
              </h3>
              <ul className="mt-3 space-y-1.5 text-sm text-slate-600">
                {pick(cat.itemsEn, cat.itemsHi).map((i) => (
                  <li key={i}>· {i}</li>
                ))}
              </ul>
              <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedId(cat.id);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="text-slate-700 hover:text-emerald-900"
                >
                  {t('viewDetails')}
                </button>
                <Link
                  to={`${localizePath('/sell-waste')}?category=${encodeURIComponent(cat.titleEn)}`}
                  className="text-emerald-900 hover:text-emerald-700"
                >
                  {t('submitEnquiry')} →
                </Link>
              </div>
            </div>
          ))}
        </div>
      </section>
      {/* E-Waste Lifecycle & Rules Overview */}
      <section className="py-16 bg-white border-t border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-2xl font-bold text-slate-900">
            {pick(
              'Responsible E-Waste Handling Under India’s E-Waste (Management) Rules, 2022',
              'ई-वेस्ट (प्रबंधन) नियम, 2022 के अंतर्गत जिम्मेदार ई-वेस्ट प्रबंधन'
            )}
          </h2>
          <p className="mt-3 text-sm text-slate-600 max-w-3xl leading-relaxed">
            {pick(
              'Bulk consumers—including IT parks, corporate offices, banks, hospitals, telecom operators, educational institutions, and manufacturers—are required to channel end-of-life electronics strictly through authorized recyclers. AVITAAS manages end-to-end documentation, data destruction, and safe material recovery.',
              'कॉर्पोरेट ऑफिस, आईटी पार्क, बैंक, अस्पताल, टेलीकॉम ऑपरेटर और कारखानों को अपना इलेक्ट्रॉनिक अपशिष्ट केवल अधिकृत रीसाइक्लर्स को सौंपना आवश्यक है। अवितास संपूर्ण दस्तावेज़ीकरण, डेटा सुरक्षा और सुरक्षित सामग्री रिकवरी सुनिश्चित करता है।'
            )}
          </p>
          <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {EWASTE_LIFECYCLE_STEPS.map((st) => (
              <div key={st.step} className="p-5 bg-slate-50 border border-slate-200 rounded-xl">
                <p className="text-xs font-mono font-bold text-emerald-800">{st.step}</p>
                <h3 className="mt-1.5 text-sm font-bold text-slate-900">
                  {pick(st.titleEn, st.titleHi)}
                </h3>
                <p className="mt-2 text-xs text-slate-600 leading-relaxed">
                  {pick(st.descEn, st.descHi)}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </PublicLayout>
  );
};

// ---------------------------------------------------------------------------
// Infrastructure & ERP-Ready Architecture Page
// ---------------------------------------------------------------------------
export const InfrastructurePage: React.FC = () => {
  const { pick, t } = useLanguage();

  return (
    <PublicLayout>
      <SeoHead
        title={pick('Our Infrastructure — AVITAAS Recycling Hub Ambala', 'हमारा बुनियादी ढांचा — अवितास')}
        description={pick(
          'Explore AVITAAS Ambala facility infrastructure: E-Waste Recycling, Refurbishment, Plastic Recycling, Cable & Wire Processing, and ERP-ready operations.',
          'अंबाला स्थित अवितास संयंत्र का औद्योगिक बुनियादी ढांचा और तकनीक देखें।'
        )}
      />

      <section className="bg-slate-50 border-b border-slate-200 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-semibold text-emerald-800">{t('navInfrastructure')}</p>
          <h1 className="mt-2 text-3xl sm:text-5xl font-extrabold tracking-tight text-slate-900">
            {pick('Industrial Plant Infrastructure & Processing Lines', 'औद्योगिक संयंत्र एवं प्रोसेसिंग बुनियादी ढांचा')}
          </h1>
          <p className="mt-4 text-base text-slate-600 max-w-3xl">
            {pick(
              'Located in Ambala, Haryana, our facility integrates automated mechanical dismantling, dry metal separation, polymer recovery, calibrated weighbridges, and an API-first procurement architecture ready for AVITAAS ERP.',
              'अंबाला, हरियाणा में स्थित हमारा संयंत्र स्वचालित मैकेनिकल डिसमेंटलिंग, ड्राई मेटल सेपरेशन, पॉलिमर रिकवरी और डिजिटल वेमेंट को एकीकृत करता है।'
            )}
          </p>
        </div>
      </section>

      <section className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-14">
            {PROCESSING_STREAMS.map((stream) => (
              <div key={stream.id} className="p-6 bg-slate-50 border border-slate-200 rounded-xl">
                <p className="text-xs font-mono text-emerald-800">{stream.index}</p>
                <p className="mt-2 text-lg font-bold text-slate-900">
                  {pick(stream.categoryEn, stream.categoryHi)}
                </p>
                <p className="text-xs font-semibold text-emerald-800 mt-1">
                  {pick(stream.highlightEn, stream.highlightHi)}
                </p>
                <p className="mt-3 text-xs text-slate-600 leading-relaxed">
                  {pick(stream.scopeEn, stream.scopeHi)}
                </p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {[
              {
                img: IMAGES.hero,
                titleEn: 'Gated Receiving Bay & Electronic Weighbridge',
                titleHi: 'गेटेड रिसीविंग बे एवं इलेक्ट्रॉनिक वेब्रिज',
                descEn: 'Calibrated heavy-vehicle weighbridge, CCTV-monitored unloading bays, barcode lot tagging, and instant weighment slip generation for complete supplier transparency.',
                descHi: 'कैलिब्रेटेड वेब्रिज, सीसीटीवी-निगरानी अनलोडिंग बे और पारदर्शी वेमेंट स्लिप जनरेशन।',
              },
              {
                img: IMAGES.pcb,
                titleEn: 'Dry PCB Beneficiation & Air Pollution Control',
                titleHi: 'ड्राई पीसीबी प्रोसेसिंग एवं वायु प्रदूषण नियंत्रण',
                descEn: 'Multi-stage shredders, corona electrostatic metal separators, and pulse-jet baghouse dust collectors operating with zero liquid effluent.',
                descHi: 'मल्टी-स्टेज श्रेडर, इलेक्ट्रोस्टैटिक सेपरेटर और पल्स-जेट बैगहाउस फिल्ट्रेशन सिस्टम।',
              },
              {
                img: IMAGES.cable,
                titleEn: 'Dry Cable & Wire Granulation System',
                titleHi: 'ड्राई केबल एवं वायर ग्रैनुलेशन सिस्टम',
                descEn: 'Automated wire granulator and fluid-bed air table separating bright copper and aluminium granules from PVC/XLPE insulation without open burning.',
                descHi: 'स्वचालित ग्रैनुलेटर और एयर टेबल जो बिना जलाए शुद्ध तांबा और एल्युमिनियम को इन्सुलेशन से अलग करता है।',
              },
              {
                img: IMAGES.plastic,
                titleEn: 'Polymer Washing, Sorting & Pelletizing Line',
                titleHi: 'पॉलिमर वॉशिंग एवं पेलेटाइजिंग लाइन',
                descEn: 'Closed-loop wash and extrusion line converting dismantled ABS, HIPS, and PC electronic housings into clean, reusable industrial pellets.',
                descHi: 'इलेक्ट्रॉनिक उपकरणों के प्लास्टिक को उच्च-गुणवत्ता वाले औद्योगिक पेलेट्स में बदलने की समर्पित लाइन।',
              },
            ].map((block) => (
              <div key={block.titleEn} className="border border-slate-200 rounded-xl overflow-hidden">
                <div className="h-56">
                  <SafeImage
                    src={block.img}
                    alt={pick(block.titleEn, block.titleHi)}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-6">
                  <h2 className="text-lg font-bold text-slate-900">
                    {pick(block.titleEn, block.titleHi)}
                  </h2>
                  <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                    {pick(block.descEn, block.descHi)}
                  </p>
                </div>
              </div>
            ))}
          </div>

          {/* ERP-Ready Integration Architecture Preview */}
          <div className="mt-16 bg-slate-50 border border-slate-200 rounded-xl p-8">
            <h2 className="text-xl font-bold text-slate-900">
              {pick('AVITAAS ERP-Ready Digital Procurement Architecture', 'अवितास ईआरपी-रेडी डिजिटल खरीद संरचना')}
            </h2>
            <p className="mt-2 text-sm text-slate-600 max-w-3xl">
              {pick(
                'Supplier Registration → Material Offer → Commercial Quotation → Purchase Order → Gate Entry → Electronic Weighment → Material Inventory → GST Billing & Payment Settlement.',
                'सप्लायर पंजीकरण → सामग्री ऑफर → कोटेशन → परचेज ऑर्डर → गेट एंट्री → वेमेंट → इन्वेंट्री → जीएसटी बिलिंग एवं भुगतान।'
              )}
            </p>
            <div className="mt-6 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-2.5 pr-4 font-semibold">Method</th>
                    <th className="py-2.5 pr-4 font-semibold">Contract Endpoint</th>
                    <th className="py-2.5 pr-4 font-semibold">ERP Module</th>
                    <th className="py-2.5 font-semibold">Purpose</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {ERP_API_ENDPOINTS.map((ep) => (
                    <tr key={ep.path + ep.method}>
                      <td className="py-2.5 pr-4 font-mono font-semibold text-emerald-900">{ep.method}</td>
                      <td className="py-2.5 pr-4 font-mono text-slate-800">{ep.path}</td>
                      <td className="py-2.5 pr-4 text-slate-700">{ep.module}</td>
                      <td className="py-2.5 text-slate-600">{ep.description}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
};

// ---------------------------------------------------------------------------
// Compliance & Certifications Page (Live Firestore-backed)
// ---------------------------------------------------------------------------
export const CompliancePage: React.FC = () => {
  const { pick, t } = useLanguage();
  const [certs, setCerts] = useState<CertificateRecord[]>(DEFAULT_CERTIFICATES);
  const [categoryFilter, setCategoryFilter] = useState<string>('All');

  useEffect(() => {
    async function fetchCerts() {
      try {
        const q = query(
          collection(db, 'certificates'),
          where('isActive', '==', true),
          where('isPublic', '==', true)
        );
        const snap = await getDocs(q);
        if (!snap.empty) {
          const today = new Date().toISOString().slice(0, 10);
          const valid = snap.docs
            .map((d) => ({ id: d.id, ...(d.data() as CertificateRecord) }))
            .filter((c) => !c.validUntil || c.validUntil >= today);
          if (valid.length > 0) setCerts(valid);
        }
      } catch {
        // Keep defaults
      }
    }
    fetchCerts();
  }, []);

  const categories = ['All', ...Array.from(new Set(certs.map((c) => c.category)))];
  const visibleCerts =
    categoryFilter === 'All' ? certs : certs.filter((c) => c.category === categoryFilter);

  return (
    <PublicLayout>
      <SeoHead
        title={pick('Compliance & Certifications — AVITAAS Recycling Hub', 'अनुपालन एवं प्रमाणन — अवितास')}
        description={pick(
          'View active CPCB registrations, Haryana State Pollution Control Board CTE & CTO consents, E-Waste Management Rules compliance, and ISO certifications of AVITAAS.',
          'अवितास के सक्रिय सीपीसीबी, एचएसपीसीबी, सीटीई, सीटीओ और आईएसओ प्रमाण-पत्र देखें।'
        )}
      />

      <section className="bg-slate-50 border-b border-slate-200 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-semibold text-emerald-800">{t('navCompliance')}</p>
          <h1 className="mt-2 text-3xl sm:text-5xl font-extrabold tracking-tight text-slate-900">
            {t('sectionComplianceTitle')}
          </h1>
          <p className="mt-4 text-base text-slate-600 max-w-3xl">{t('sectionComplianceSub')}</p>

          <div className="mt-8 flex flex-wrap gap-2">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`px-3.5 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap ${
                  categoryFilter === cat
                    ? 'bg-emerald-900 text-white border-emerald-900'
                    : 'bg-white text-slate-700 border-slate-200 hover:border-emerald-700'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* ISO Certificate Logos Strip */}
          {certs.some((c) => parseIsoStandard(c.certificateNumber, c.titleEn)) && (
            <div className="mb-10 p-6 bg-slate-50 border border-slate-200 rounded-xl">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-5">
                <p className="text-xs font-semibold uppercase tracking-wider text-emerald-900">
                  {pick('ISO Certified Standards', 'ISO प्रमाणित मानक')}
                </p>
                <p className="text-xs text-slate-500">
                  {pick('Click any ISO seal to filter ISO certificates', 'ISO प्रमाण-पत्र फ़िल्टर करने के लिए किसी भी लोगो पर क्लिक करें')}
                </p>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
                {certs
                  .map((cert) => ({
                    cert,
                    iso: parseIsoStandard(cert.certificateNumber, cert.titleEn),
                  }))
                  .filter((entry): entry is { cert: CertificateRecord; iso: NonNullable<ReturnType<typeof parseIsoStandard>> } => entry.iso !== null)
                  .map(({ cert, iso }) => (
                    <button
                      key={`compliance-iso-${cert.id || iso.number}`}
                      type="button"
                      onClick={() => setCategoryFilter(cert.category)}
                      className="flex flex-col items-center text-center p-4 rounded-xl bg-white border border-slate-200 hover:border-emerald-700 transition-colors"
                    >
                      <IsoCertificationBadge standard={iso} size="md" />
                      <span className="mt-2.5 text-xs font-bold text-slate-900">{iso.shortLabel}</span>
                      <span className="mt-0.5 text-[11px] text-slate-500 leading-snug">
                        {pick(
                          cert.titleEn.replace(/^ISO(?:\/IEC)?\s*\d+(?::\d{4})?\s*[—-]\s*/i, ''),
                          cert.titleHi.replace(/^ISO(?:\/IEC)?\s*\d+(?::\d{4})?\s*[—-]\s*/i, '')
                        )}
                      </span>
                    </button>
                  ))}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {visibleCerts.map((cert) => {
              const isoStd = parseIsoStandard(cert.certificateNumber, cert.titleEn);
              return (
                <div
                  key={cert.id || cert.certificateNumber}
                  className="border border-slate-200 rounded-xl p-6 sm:p-8 flex flex-col justify-between bg-white"
                >
                  <div>
                    <div className="flex items-start justify-between gap-4">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                          <span className="font-semibold text-emerald-900">{cert.category}</span>
                          <span className="inline-flex items-center gap-1 text-emerald-800 font-medium">
                            <ShieldCheck className="w-3.5 h-3.5" />
                            {pick('Valid & Active', 'वैध एवं सक्रिय')}
                          </span>
                        </div>
                        <h2 className="mt-2.5 text-xl font-bold text-slate-900">
                          {pick(cert.titleEn, cert.titleHi)}
                        </h2>
                      </div>
                      {isoStd && <IsoCertificationBadge standard={isoStd} size="md" />}
                    </div>
                    <p className="mt-3 text-sm text-slate-600 leading-relaxed">
                      {pick(cert.scopeEn, cert.scopeHi)}
                    </p>
                  </div>
                  <div className="mt-6 pt-5 border-t border-slate-100 grid grid-cols-2 gap-4 text-xs">
                    <div>
                      <p className="text-slate-500">{pick('Issuing Authority', 'जारीकर्ता प्राधिकरण')}</p>
                      <p className="mt-0.5 font-medium text-slate-800">{cert.authority}</p>
                    </div>
                    <div>
                      <p className="text-slate-500">{pick('Certificate / Standard', 'प्रमाण-पत्र / मानक')}</p>
                      <p className="mt-0.5 font-mono text-slate-800">{cert.certificateNumber}</p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </PublicLayout>
  );
};

// ---------------------------------------------------------------------------
// Sustainability Page
// ---------------------------------------------------------------------------
export const SustainabilityPage: React.FC = () => {
  const { pick, t } = useLanguage();

  return (
    <PublicLayout>
      <SeoHead
        title={pick('Sustainability & ESG Impact — AVITAAS Recycling Hub', 'पर्यावरण संरक्षण — अवितास')}
        description={pick(
          'How AVITAAS advances India’s circular economy through zero-open-burning recycling, urban mining, and traceable hazardous waste containment.',
          'अवितास की पर्यावरण संरक्षण और सर्कुलर इकोनॉमी प्रतिबद्धता।'
        )}
      />

      <section className="bg-emerald-950 text-white py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-semibold text-emerald-300">{t('navSustainability')}</p>
          <h1 className="mt-2 text-3xl sm:text-5xl font-extrabold tracking-tight max-w-3xl">
            {pick(
              'Responsible Environmental Stewardship Across Every Recycling Lot',
              'प्रत्येक रीसाइक्लिंग लॉट में जिम्मेदार पर्यावरण संरक्षण'
            )}
          </h1>
          <p className="mt-5 text-base text-emerald-100/85 max-w-2xl leading-relaxed">
            {pick(
              'Informal scrap dismantling releases dioxins, heavy metals, and toxic leachates into Indian soil and groundwater. AVITAAS replaces hazardous practices with closed-loop industrial recovery.',
              'असंगठित रीसाइक्लिंग से मिट्टी और भूजल में विषैले तत्व फैलते हैं। अवितास इसे सुरक्षित, क्लोज्ड-लूप औद्योगिक रिकवरी से प्रतिस्थापित करता है।'
            )}
          </p>

          <div className="mt-12 grid grid-cols-1 sm:grid-cols-3 gap-8 pt-10 border-t border-emerald-800">
            <div>
              <p className="text-lg font-bold text-emerald-300">
                {pick('Zero Open Burning', 'शून्य खुला दहन')}
              </p>
              <p className="mt-2 text-sm text-emerald-100/85">
                {pick('Dry mechanical separation and dust-controlled air tables across all processing lines.', 'सभी प्रोसेसिंग लाइनों में ड्राई मैकेनिकल सेपरेशन और धूल-नियंत्रित सिस्टम।')}
              </p>
            </div>
            <div>
              <p className="text-lg font-bold text-emerald-300">
                {pick('Safe Hazardous Isolation', 'हानिकारक तत्वों का सुरक्षित पृथक्करण')}
              </p>
              <p className="mt-2 text-sm text-emerald-100/85">
                {pick('Batteries, leaded glass, capacitors, and mercury lamps isolated before shredding.', 'श्रेडिंग से पहले बैटरी, कैपेसिटर और पारा युक्त घटकों का सुरक्षित पृथक्करण।')}
              </p>
            </div>
            <div>
              <p className="text-lg font-bold text-emerald-300">
                {pick('Full Traceability', 'संपूर्ण पारदर्शिता')}
              </p>
              <p className="mt-2 text-sm text-emerald-100/85">
                {pick('Digital chain-of-custody, weighment slips, and EPR-ready compliance documentation.', 'डिजिटल चेन-ऑफ-कस्टडी, वेमेंट स्लिप और ईपीआर-अनुरूप दस्तावेज़ीकरण।')}
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-3 gap-8">
          {[
            {
              titleEn: 'Urban Mining & Resource Conservation',
              titleHi: 'अर्बन माइनिंग एवं संसाधन संरक्षण',
              descEn: 'Recovering copper, aluminium, steel, gold, silver, and engineering ABS plastics directly reduces pressure on virgin mining and energy-intensive smelting.',
              descHi: 'तांबा, एल्युमिनियम, सोना, चांदी और इंजीनियरिंग प्लास्टिक की रिकवरी से प्राकृतिक खनन पर दबाव कम होता है।',
            },
            {
              titleEn: 'Hazardous Fraction Containment',
              titleHi: 'हानिकारक तत्वों का सुरक्षित निस्तारण',
              descEn: 'Batteries, leaded glass, capacitors, and brominated polymers are isolated during intake depollution and transferred only to authorized TSDF / downstream processors.',
              descHi: 'बैटरी, कैपेसिटर और हानिकारक तत्वों को अलग कर केवल अधिकृत निस्तारण केंद्रों को भेजा जाता है।',
            },
            {
              titleEn: 'Enterprise ESG & EPR Reporting',
              titleHi: 'एंटरप्राइज ईएसजी एवं ईपीआर रिपोर्टिंग',
              descEn: 'Corporate waste generators receive itemized material recovery certificates and transaction records aligned with CPCB E-Waste Management Rules.',
              descHi: 'कॉर्पोरेट सप्लायर्स को सीपीसीबी ई-वेस्ट नियमों के अनुरूप पूर्ण सामग्री रिकवरी प्रमाण-पत्र प्रदान किए जाते हैं।',
            },
          ].map((item) => (
            <div key={item.titleEn} className="p-6 border border-slate-200 rounded-xl">
              <h2 className="text-lg font-bold text-slate-900">
                {pick(item.titleEn, item.titleHi)}
              </h2>
              <p className="mt-3 text-sm text-slate-600 leading-relaxed">
                {pick(item.descEn, item.descHi)}
              </p>
            </div>
          ))}
        </div>
      </section>
    </PublicLayout>
  );
};

// ---------------------------------------------------------------------------
// Gallery Page
// ---------------------------------------------------------------------------
export const GalleryPage: React.FC = () => {
  const { pick, t } = useLanguage();
  const [filter, setFilter] = useState('All');

  const items = [
    { img: IMAGES.hero, cat: 'Plant', titleEn: 'Main Automated Sorting & Conveyor Hall', titleHi: 'मुख्य ऑटोमेटेड सॉर्टिंग हॉल' },
    { img: IMAGES.ewaste, cat: 'E-Waste', titleEn: 'IT Asset Dismantling & Server Segregation', titleHi: 'आईटी हार्डवेयर और सर्वर डिसमेंटलिंग' },
    { img: IMAGES.pcb, cat: 'PCB', titleEn: 'High-Grade PCB & Precious Metal Tray Line', titleHi: 'उच्च-ग्रेड पीसीबी रिकवरी लाइन' },
    { img: IMAGES.cable, cat: 'Cable', titleEn: 'Copper Granulation & Stripped Wire Bins', titleHi: 'कॉपर ग्रैनुलेशन एवं केबल प्रोसेसिंग' },
    { img: IMAGES.telecom, cat: 'Telecom', titleEn: 'Palletized Telecom RRU / BBU Warehouse Bay', titleHi: 'टेलीकॉम RRU / BBU वेयरहाउस बे' },
    { img: IMAGES.plastic, cat: 'Plastic', titleEn: 'Sorted ABS Polymer Flakes & Recycled Pellets', titleHi: 'छंटे हुए ABS प्लास्टिक पेलेट्स' },
  ];

  const visible = filter === 'All' ? items : items.filter((i) => i.cat === filter);

  return (
    <PublicLayout>
      <SeoHead
        title={pick('Facility Gallery — AVITAAS Recycling Hub', 'सुविधा गैलरी — अवितास रीसाइक्लिंग हब')}
        description={pick('Photographs of AVITAAS industrial e-waste, PCB, telecom, cable, and plastic recycling operations.', 'अवितास संयंत्र की औद्योगिक तस्वीरें।')}
      />

      <section className="bg-slate-50 border-b border-slate-200 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-semibold text-emerald-800">{t('navGallery')}</p>
          <h1 className="mt-2 text-3xl sm:text-5xl font-extrabold tracking-tight text-slate-900">
            {pick('Inside AVITAAS Ambala Operations', 'अवितास अंबाला संयंत्र की झलक')}
          </h1>
          <div className="mt-6 flex flex-wrap gap-2">
            {['All', 'Plant', 'E-Waste', 'PCB', 'Cable', 'Telecom', 'Plastic'].map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setFilter(c)}
                className={`px-3.5 py-2 text-xs font-semibold rounded-lg border transition-colors ${
                  filter === c
                    ? 'bg-emerald-900 text-white border-emerald-900'
                    : 'bg-white text-slate-700 border-slate-200 hover:border-emerald-700'
                }`}
              >
                {c}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {visible.map((item) => (
            <figure key={item.titleEn} className="border border-slate-200 rounded-xl overflow-hidden bg-white">
              <div className="aspect-[4/3] overflow-hidden">
                <SafeImage
                  src={item.img}
                  alt={pick(item.titleEn, item.titleHi)}
                  className="w-full h-full object-cover"
                />
              </div>
              <figcaption className="p-4">
                <p className="text-xs font-mono text-emerald-800">{item.cat}</p>
                <p className="mt-1 text-sm font-semibold text-slate-900">
                  {pick(item.titleEn, item.titleHi)}
                </p>
              </figcaption>
            </figure>
          ))}
        </div>
      </section>
    </PublicLayout>
  );
};

// ---------------------------------------------------------------------------
// Careers Page
// ---------------------------------------------------------------------------
export const CareersPage: React.FC = () => {
  const { pick, t } = useLanguage();

  return (
    <PublicLayout>
      <SeoHead
        title={pick('Careers — AVITAAS Recycling Hub Private Limited', 'करियर — अवितास रीसाइक्लिंग हब')}
        description={pick('Join AVITAAS Recycling Hub in Ambala, Haryana across plant engineering, B2B procurement, EHS compliance, and IT refurbishment.', 'अवितास रीसाइक्लिंग हब के साथ अपना करियर बनाएं।')}
      />

      <section className="bg-slate-50 border-b border-slate-200 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-semibold text-emerald-800">{t('navCareers')}</p>
          <h1 className="mt-2 text-3xl sm:text-5xl font-extrabold tracking-tight text-slate-900">
            {pick('Build India’s Circular Industrial Future With Us', 'भारत के सर्कुलर उद्योग के निर्माण में हमारे साथ जुड़ें')}
          </h1>
        </div>
      </section>

      <section className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12">
          <div className="lg:col-span-6 space-y-4">
            <h2 className="text-xl font-bold text-slate-900 mb-4">
              {pick('Current Openings', 'वर्तमान रिक्तियां')}
            </h2>
            {CAREER_OPENINGS.map((job) => (
              <div key={job.id} className="p-6 border border-slate-200 rounded-xl">
                <p className="text-xs text-slate-500">
                  {job.department} · {job.type} · {job.experience}
                </p>
                <h3 className="mt-1.5 text-base font-bold text-slate-900">
                  {pick(job.titleEn, job.titleHi)}
                </h3>
                <p className="mt-2 text-xs text-emerald-900 font-medium">
                  {pick(job.locationEn, job.locationHi)}
                </p>
              </div>
            ))}
          </div>

          <div className="lg:col-span-6 bg-slate-50 border border-slate-200 rounded-xl p-6 sm:p-8">
            <h2 className="text-xl font-bold text-slate-900 mb-2">
              {pick('Apply Directly', 'सीधे आवेदन करें')}
            </h2>
            <p className="text-xs text-slate-600 mb-6">
              {pick('Submit your profile to the AVITAAS HR & Operations desk.', 'अवितास एचआर डेस्क को अपना आवेदन भेजें।')}
            </p>
            <SellWasteForm enquiryType="career" compact />
          </div>
        </div>
      </section>
    </PublicLayout>
  );
};

// ---------------------------------------------------------------------------
// Contact Us Page
// ---------------------------------------------------------------------------
export const ContactPage: React.FC = () => {
  const { pick, t } = useLanguage();

  return (
    <PublicLayout>
      <SeoHead
        title={pick('Contact Us — AVITAAS Recycling Hub Ambala, Haryana', 'संपर्क करें — अवितास रीसाइक्लिंग हब')}
        description={pick('Contact AVITAAS Recycling Hub Private Limited at Village Abdulagarh, Tehsil Barara, Ambala, Haryana – 133201.', 'अवितास रीसाइक्लिंग हब, अंबाला, हरियाणा से संपर्क करें।')}
      />

      <section className="bg-slate-50 border-b border-slate-200 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-semibold text-emerald-800">{t('navContact')}</p>
          <h1 className="mt-2 text-3xl sm:text-5xl font-extrabold tracking-tight text-slate-900">
            {t('sectionContactTitle')}
          </h1>
        </div>
      </section>

      <section className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12">
          <div className="lg:col-span-5 space-y-6">
            <div className="p-6 border border-slate-200 rounded-xl space-y-5 text-sm">
              <div className="flex items-start gap-3">
                <MapPin className="w-5 h-5 text-emerald-800 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold text-slate-900">
                    {pick(COMPANY_INFO.legalNameEn, COMPANY_INFO.legalNameHi)}
                  </p>
                  <p className="mt-1 text-slate-600">
                    {pick(COMPANY_INFO.addressEn, COMPANY_INFO.addressHi)}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Phone className="w-5 h-5 text-emerald-800 shrink-0 mt-0.5" />
                <div>
                  <a
                    href={`tel:${COMPANY_INFO.phoneTel}`}
                    className="font-mono text-slate-900 hover:text-emerald-800 transition-colors"
                  >
                    {COMPANY_INFO.phone}
                  </a>
                  <p className="text-xs text-slate-500">
                    {pick('Procurement & Support Hotline', 'खरीद एवं सहायता हेल्पलाइन')}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Mail className="w-5 h-5 text-emerald-800 shrink-0 mt-0.5" />
                <div>
                  <a
                    href={`mailto:${COMPANY_INFO.email}`}
                    className="font-mono text-slate-900 hover:text-emerald-800 transition-colors"
                  >
                    {COMPANY_INFO.email}
                  </a>
                  <p className="text-xs text-slate-500">
                    {pick('Business Enquiries & Compliance', 'व्यावसायिक पूछताछ एवं अनुपालन')}
                  </p>
                </div>
              </div>
            </div>

            <div className="h-72 rounded-xl overflow-hidden border border-slate-200">
              <iframe
                title="AVITAAS Facility Map"
                src={COMPANY_INFO.mapEmbedUrl}
                className="w-full h-full border-0"
                loading="lazy"
              />
            </div>
          </div>

          <div className="lg:col-span-7 bg-slate-50 border border-slate-200 rounded-xl p-6 sm:p-8">
            <h2 className="text-xl font-bold text-slate-900 mb-6">
              {pick('Send a Business Message', 'व्यावसायिक संदेश भेजें')}
            </h2>
            <SellWasteForm enquiryType="contact" />
          </div>
        </div>
      </section>
    </PublicLayout>
  );
};

// ---------------------------------------------------------------------------
// Dedicated Sell Your Waste Page
// ---------------------------------------------------------------------------
export const SellWastePage: React.FC = () => {
  const { pick, t } = useLanguage();
  const [searchParams] = useSearchParams();
  const defaultCategory = searchParams.get('category') || '';

  return (
    <PublicLayout>
      <SeoHead
        title={pick('Sell Your E-Waste & Industrial Scrap — AVITAAS Recycling Hub', 'अपना स्क्रैप बेचें — अवितास रीसाइक्लिंग हब')}
        description={pick('Submit corporate IT, telecom RRU/BBU, PCB, copper cable, or industrial scrap offers directly to AVITAAS Recycling Hub.', 'अवितास रीसाइक्लिंग हब को ई-वेस्ट, टेलीकॉम स्क्रैप और औद्योगिक अपशिष्ट बेचें।')}
      />

      <section className="bg-emerald-950 text-white py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold text-emerald-300">{t('navSellWaste')}</p>
            <h1 className="mt-2 text-3xl sm:text-5xl font-extrabold tracking-tight">
              {t('sectionEnquiryTitle')}
            </h1>
            <p className="mt-4 text-sm sm:text-base text-emerald-100/85">
              {t('sectionEnquirySub')}
            </p>
          </div>
          <Link
            to="/supplier"
            className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-emerald-950 bg-white hover:bg-emerald-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <span>{pick('Open Full Supplier Portal', 'सप्लायर पोर्टल खोलें')}</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>

      <section className="py-16 bg-white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-6 sm:p-10">
            <SellWasteForm enquiryType="sell_waste" defaultCategory={defaultCategory} />
          </div>
        </div>
      </section>
    </PublicLayout>
  );
};

// ---------------------------------------------------------------------------
// Legal Pages (Privacy Policy DPDP & Terms)
// ---------------------------------------------------------------------------
export const LegalPage: React.FC<{ mode: 'privacy' | 'terms' }> = ({ mode }) => {
  const { pick } = useLanguage();

  return (
    <PublicLayout>
      <SeoHead
        title={
          mode === 'privacy'
            ? 'Privacy Policy (DPDP Aligned) — AVITAAS Recycling Hub'
            : 'Terms & Conditions — AVITAAS Recycling Hub'
        }
        description="Legal governance, Digital Personal Data Protection compliance, and commercial terms of AVITAAS Recycling Hub Private Limited."
      />
      <section className="py-16 bg-white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          <h1 className="text-3xl font-extrabold text-slate-900">
            {mode === 'privacy'
              ? pick('Privacy Policy & Data Protection (DPDP Act)', 'गोपनीयता नीति एवं डेटा सुरक्षा')
              : pick('Terms & Conditions', 'नियम एवं शर्तें')}
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            {mode === 'privacy'
              ? pick(
                  'AVITAAS RECYCLING HUB PRIVATE LIMITED respects the confidentiality of supplier KYC records, GST/PAN identifiers, bank settlement details, commercial quotations, and business enquiries in alignment with the Digital Personal Data Protection framework of India. Sensitive supplier documents are access-controlled and never exposed publicly.',
                  'अवितास रीसाइक्लिंग हब प्राइवेट लिमिटेड भारत के डिजिटल व्यक्तिगत डेटा संरक्षण ढांचे के अनुरूप सप्लायर केवाईसी, जीएसटी/पैन और बैंक विवरण की पूर्ण गोपनीयता सुनिश्चित करता है।'
                )
              : pick(
                  'All material quotations issued through the AVITAAS Supplier Portal are subject to authorised management approval, physical lot verification, calibrated weighbridge weighment at our Ambala facility, GST invoicing compliance, and applicable CPCB / HSPCB waste handling regulations.',
                  'अवितास सप्लायर पोर्टल के माध्यम से जारी सभी कोटेशन अधिकृत अनुमोदन, भौतिक निरीक्षण, अंबाला संयंत्र पर वेमेंट सत्यापन और लागू सीपीसीबी/एचएसपीसीबी नियमों के अधीन हैं।'
                )}
          </p>
        </div>
      </section>
    </PublicLayout>
  );
};
