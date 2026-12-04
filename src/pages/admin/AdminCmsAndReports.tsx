import React, { useEffect, useState } from 'react';
import { doc, getDoc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';
import { Download, Plus, ShieldCheck } from 'lucide-react';
import { ERP_API_ENDPOINTS } from '../../data/siteData';
import { db, handleFirestoreError, OperationType } from '../../lib/firebase';
import { createAuditLog, makeDocId } from '../../lib/firestoreHelpers';
import { downloadCsvExcel, downloadReportPdf } from '../../lib/pdfExport';
import {
  AuditLogEntry,
  CertificateRecord,
  CmsContentBlock,
  MaterialOffer,
  PublicEnquiry,
  PurchaseOrder,
  Quotation,
  SupplierProfile,
  UserProfile,
  UserRole,
} from '../../types';

interface AdminCmsAndReportsProps {
  section: 'cms' | 'enquiries' | 'reports' | 'users-erp';
  actorUid: string;
  actorEmail: string;
  actorRole: UserRole;
  suppliers: SupplierProfile[];
  offers: MaterialOffer[];
  quotations: Quotation[];
  purchases: PurchaseOrder[];
  enquiries: PublicEnquiry[];
  certificates: CertificateRecord[];
  users: UserProfile[];
  auditLogs: AuditLogEntry[];
  onBanner: (msg: string) => void;
}

const ALL_ROLES: UserRole[] = [
  'super_admin',
  'admin',
  'purchase_manager',
  'sales_executive',
  'accounts_user',
  'content_manager',
  'supplier',
];

export const AdminCmsAndReports: React.FC<AdminCmsAndReportsProps> = ({
  section,
  actorUid,
  actorEmail,
  actorRole,
  suppliers,
  offers,
  quotations,
  purchases,
  enquiries,
  certificates,
  users,
  auditLogs,
  onBanner,
}) => {
  const [heroHeadlineEn, setHeroHeadlineEn] = useState(
    'Building a Sustainable Future Through Responsible Recycling.'
  );
  const [heroHeadlineHi, setHeroHeadlineHi] = useState(
    'जिम्मेदार रीसाइक्लिंग के माध्यम से एक टिकाऊ भविष्य का निर्माण।'
  );
  const [heroDescriptionEn, setHeroDescriptionEn] = useState(
    'Transforming electronic and industrial waste into valuable resources through responsible recycling, advanced technology and environmental commitment.'
  );
  const [heroDescriptionHi, setHeroDescriptionHi] = useState(
    'जिम्मेदार रीसाइक्लिंग, आधुनिक तकनीक और पर्यावरण के प्रति प्रतिबद्धता के माध्यम से इलेक्ट्रॉनिक और औद्योगिक अपशिष्ट को मूल्यवान संसाधनों में परिवर्तित करना।'
  );
  const [announcementEn, setAnnouncementEn] = useState('');
  const [announcementHi, setAnnouncementHi] = useState('');
  const [contactPhone, setContactPhone] = useState('+91 171 284 7200');
  const [contactEmail, setContactEmail] = useState('procurement@avitaasrecycling.in');
  const [seoTitleEn, setSeoTitleEn] = useState(
    'AVITAAS Recycling Hub — Industrial E-Waste Recycling Company in India'
  );
  const [seoTitleHi, setSeoTitleHi] = useState(
    'अवितास रीसाइक्लिंग हब — भारत में औद्योगिक ई-वेस्ट रीसाइक्लिंग'
  );
  const [savingCms, setSavingCms] = useState(false);

  const [certTitleEn, setCertTitleEn] = useState('');
  const [certTitleHi, setCertTitleHi] = useState('');
  const [certAuthority, setCertAuthority] = useState(
    'Haryana State Pollution Control Board (HSPCB)'
  );
  const [certNumber, setCertNumber] = useState('');
  const [certCategory, setCertCategory] = useState('Consent to Operate');
  const [certIssueDate, setCertIssueDate] = useState(new Date().toISOString().slice(0, 10));
  const [certValidUntil, setCertValidUntil] = useState('2030-03-31');
  const [certScopeEn, setCertScopeEn] = useState('');
  const [certScopeHi, setCertScopeHi] = useState('');
  const [savingCert, setSavingCert] = useState(false);

  useEffect(() => {
    if (section !== 'cms') return;
    getDoc(doc(db, 'cmsContent', 'homepage'))
      .then((snap) => {
        if (snap.exists()) {
          const d = snap.data() as CmsContentBlock;
          if (d.heroHeadlineEn) setHeroHeadlineEn(d.heroHeadlineEn);
          if (d.heroHeadlineHi) setHeroHeadlineHi(d.heroHeadlineHi);
          if (d.heroDescriptionEn) setHeroDescriptionEn(d.heroDescriptionEn);
          if (d.heroDescriptionHi) setHeroDescriptionHi(d.heroDescriptionHi);
          if (d.announcementEn !== undefined) setAnnouncementEn(d.announcementEn);
          if (d.announcementHi !== undefined) setAnnouncementHi(d.announcementHi);
          if (d.contactPhone) setContactPhone(d.contactPhone);
          if (d.contactEmail) setContactEmail(d.contactEmail);
          if (d.seoTitleEn) setSeoTitleEn(d.seoTitleEn);
          if (d.seoTitleHi) setSeoTitleHi(d.seoTitleHi);
        }
      })
      .catch(() => {});
  }, [section]);

  const handleSaveCms = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingCms(true);
    try {
      await setDoc(doc(db, 'cmsContent', 'homepage'), {
        section: 'homepage',
        heroHeadlineEn: heroHeadlineEn.trim().slice(0, 250),
        heroHeadlineHi: heroHeadlineHi.trim().slice(0, 300),
        heroDescriptionEn: heroDescriptionEn.trim().slice(0, 600),
        heroDescriptionHi: heroDescriptionHi.trim().slice(0, 700),
        announcementEn: announcementEn.trim().slice(0, 300),
        announcementHi: announcementHi.trim().slice(0, 350),
        contactPhone: contactPhone.trim().slice(0, 40),
        contactEmail: contactEmail.trim().slice(0, 120),
        seoTitleEn: seoTitleEn.trim().slice(0, 120),
        seoTitleHi: seoTitleHi.trim().slice(0, 150),
        updatedBy: actorEmail.slice(0, 150),
        updatedAt: serverTimestamp(),
      });
      await createAuditLog({
        actorUid,
        actorEmail,
        actorRole,
        action: 'CMS_HOMEPAGE_UPDATED',
        entityType: 'cmsContent',
        entityId: 'homepage',
        summary: 'Updated bilingual English & Hindi homepage content and SEO metadata.',
        erpSyncStatus: 'N/A',
      });
      onBanner('Bilingual website CMS content & SEO metadata published live.');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'cmsContent/homepage');
    } finally {
      setSavingCms(false);
    }
  };

  const handleAddCertificate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!certTitleEn.trim() || !certNumber.trim() || !certScopeEn.trim()) return;
    setSavingCert(true);
    const id = makeDocId('CERT');
    try {
      await setDoc(doc(db, 'certificates', id), {
        titleEn: certTitleEn.trim().slice(0, 200),
        titleHi: (certTitleHi.trim() || certTitleEn.trim()).slice(0, 250),
        authority: certAuthority.trim().slice(0, 180),
        certificateNumber: certNumber.trim().slice(0, 80),
        category: certCategory.trim().slice(0, 80),
        issueDate: certIssueDate,
        validUntil: certValidUntil,
        scopeEn: certScopeEn.trim().slice(0, 600),
        scopeHi: (certScopeHi.trim() || certScopeEn.trim()).slice(0, 700),
        isActive: true,
        isPublic: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await createAuditLog({
        actorUid,
        actorEmail,
        actorRole,
        action: 'CERTIFICATE_ADDED',
        entityType: 'certificates',
        entityId: id,
        summary: `Added certificate ${certNumber} valid until ${certValidUntil}`,
        erpSyncStatus: 'N/A',
      });
      setCertTitleEn('');
      setCertTitleHi('');
      setCertNumber('');
      setCertScopeEn('');
      setCertScopeHi('');
      onBanner(`Compliance certificate ${certNumber} published.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `certificates/${id}`);
    } finally {
      setSavingCert(false);
    }
  };

  const toggleCertPublic = async (cert: CertificateRecord) => {
    if (!cert.id) return;
    try {
      await updateDoc(doc(db, 'certificates', cert.id), {
        isPublic: !cert.isPublic,
        updatedAt: serverTimestamp(),
      });
      onBanner(`Certificate ${cert.certificateNumber} visibility updated.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `certificates/${cert.id}`);
    }
  };

  const updateEnquiryStatus = async (enq: PublicEnquiry, status: PublicEnquiry['status']) => {
    if (!enq.id) return;
    try {
      await updateDoc(doc(db, 'enquiries', enq.id), { status });
      onBanner(`Enquiry from ${enq.contactName} updated to ${status}.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `enquiries/${enq.id}`);
    }
  };

  const updateUserRole = async (u: UserProfile, role: UserRole) => {
    try {
      await updateDoc(doc(db, 'users', u.uid), {
        role,
        updatedAt: serverTimestamp(),
      });
      await createAuditLog({
        actorUid,
        actorEmail,
        actorRole,
        action: 'USER_ROLE_CHANGED',
        entityType: 'users',
        entityId: u.uid,
        summary: `Changed ${u.email} role to ${role}`,
        erpSyncStatus: 'N/A',
      });
      onBanner(`Updated ${u.email} role to ${role}.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${u.uid}`);
    }
  };

  const reportDefs = [
    {
      id: 'suppliers',
      name: 'Supplier Registration Report',
      desc: 'All registered B2B suppliers with GSTIN, PAN, location, and KYC status.',
      columns: ['Code', 'Company', 'GSTIN', 'State', 'City', 'Status', 'Contact'],
      rows: suppliers.map((s) => [
        s.supplierCode,
        s.companyName,
        s.gstNumber,
        s.state,
        s.city,
        s.status,
        `${s.contactPerson} (${s.mobile})`,
      ]),
    },
    {
      id: 'offers',
      name: 'Material Offer Report',
      desc: 'Submitted material offers with category, quantity, location, and pipeline stage.',
      columns: ['Offer ID', 'Supplier', 'Category', 'Quantity', 'Expected INR', 'Location', 'Status'],
      rows: offers.map((o) => [
        o.offerCode,
        o.supplierName,
        o.category,
        `${o.totalQuantity} ${o.unit}`,
        String(o.expectedTotalValue),
        `${o.city}, ${o.state}`,
        o.status,
      ]),
    },
    {
      id: 'quotations',
      name: 'Quotation Report',
      desc: 'Commercial quotations with versions, totals, validity, and supplier responses.',
      columns: ['Quote No', 'Ver', 'Offer', 'Supplier', 'Total INR', 'Valid Until', 'Status'],
      rows: quotations.map((q) => [
        q.quotationNumber,
        `v${q.version}`,
        q.offerCode,
        q.supplierName,
        String(q.totalAmount),
        q.validUntil,
        q.status,
      ]),
    },
    {
      id: 'purchases',
      name: 'Purchase Report',
      desc: 'Converted Purchase Orders with transaction IDs, weighment, payment, and ERP sync.',
      columns: ['PO No', 'Txn ID', 'Supplier', 'Qty', 'Total INR', 'Payment', 'Status'],
      rows: purchases.map((p) => [
        p.poNumber,
        p.transactionId,
        p.supplierName,
        `${p.approvedQuantity} ${p.unit}`,
        String(p.totalAmount),
        p.paymentStatus,
        p.status,
      ]),
    },
    {
      id: 'category',
      name: 'Material Category Report',
      desc: 'Offer volume and estimated procurement value aggregated by waste category.',
      columns: ['Category', 'Total Offers', 'Total Qty', 'Expected Value INR'],
      rows: Object.entries(
        offers.reduce<Record<string, { count: number; qty: number; val: number }>>((acc, o) => {
          const cur = acc[o.category] || { count: 0, qty: 0, val: 0 };
          cur.count += 1;
          cur.qty += o.totalQuantity || 0;
          cur.val += o.expectedTotalValue || 0;
          acc[o.category] = cur;
          return acc;
        }, {})
      ).map(([cat, v]) => [cat, String(v.count), String(v.qty.toFixed(2)), String(v.val)]),
    },
    {
      id: 'location',
      name: 'Location-wise Procurement Report',
      desc: 'State-wise supplier density and offer volume across India.',
      columns: ['State', 'Suppliers', 'Material Offers', 'Expected Value INR'],
      rows: Object.entries(
        suppliers.reduce<Record<string, { sup: number }>>((acc, s) => {
          const cur = acc[s.state] || { sup: 0 };
          cur.sup += 1;
          acc[s.state] = cur;
          return acc;
        }, {})
      ).map(([st, v]) => {
        const stOffers = offers.filter((o) => o.state === st);
        const val = stOffers.reduce((a, o) => a + (o.expectedTotalValue || 0), 0);
        return [st, String(v.sup), String(stOffers.length), String(val)];
      }),
    },
    {
      id: 'monthly',
      name: 'Monthly Business Report',
      desc: 'Summary of procurement value, purchase orders, and supplier conversion.',
      columns: ['Metric', 'Value'],
      rows: [
        ['Total Registered Suppliers', String(suppliers.length)],
        ['Approved Active Suppliers', String(suppliers.filter((s) => s.status === 'approved').length)],
        ['Total Material Offers', String(offers.length)],
        ['Total Published Quotations', String(quotations.length)],
        ['Total Purchase Orders', String(purchases.length)],
        [
          'Total Purchase Value (INR)',
          String(purchases.reduce((a, p) => a + (p.totalAmount || 0), 0)),
        ],
      ],
    },
    {
      id: 'pending',
      name: 'Pending Transaction Report',
      desc: 'Open offers, pending quotations, and unpaid purchase transactions requiring action.',
      columns: ['Type', 'Reference', 'Supplier', 'Amount / Qty', 'Current State'],
      rows: [
        ...offers
          .filter((o) => !['Completed', 'Cancelled', 'Rejected'].includes(o.status))
          .map((o) => ['Offer', o.offerCode, o.supplierName, `${o.totalQuantity} ${o.unit}`, o.status]),
        ...purchases
          .filter((p) => p.paymentStatus !== 'Paid' && p.status !== 'Cancelled')
          .map((p) => ['Unpaid PO', p.poNumber, p.supplierName, `INR ${p.totalAmount}`, p.paymentStatus]),
      ],
    },
  ];

  if (section === 'cms') {
    return (
      <div className="space-y-8">
        <form onSubmit={handleSaveCms} className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Bilingual Website Content &amp; SEO Editor (English &amp; Hindi)
            </h2>
            <p className="text-xs text-slate-500">
              Changes publish immediately to /en and /hi without developer intervention.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Hero Headline (English)</label>
              <input type="text" value={heroHeadlineEn} onChange={(e) => setHeroHeadlineEn(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Hero Headline (हिन्दी)</label>
              <input type="text" value={heroHeadlineHi} onChange={(e) => setHeroHeadlineHi(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Hero Description (English)</label>
              <textarea rows={3} value={heroDescriptionEn} onChange={(e) => setHeroDescriptionEn(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Hero Description (हिन्दी)</label>
              <textarea rows={3} value={heroDescriptionHi} onChange={(e) => setHeroDescriptionHi(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">SEO Page Title (English)</label>
              <input type="text" value={seoTitleEn} onChange={(e) => setSeoTitleEn(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">SEO Page Title (हिन्दी)</label>
              <input type="text" value={seoTitleHi} onChange={(e) => setSeoTitleHi(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Top Announcement (EN — Optional)</label>
              <input type="text" value={announcementEn} onChange={(e) => setAnnouncementEn(e.target.value)} placeholder="Leave blank to hide banner" className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Top Announcement (हिन्दी — वैकल्पिक)</label>
              <input type="text" value={announcementHi} onChange={(e) => setAnnouncementHi(e.target.value)} placeholder="बैनर छिपाने के लिए खाली छोड़ें" className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Public Contact Phone</label>
              <input type="text" value={contactPhone} onChange={(e) => setContactPhone(e.target.value)} className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Public Procurement Email</label>
              <input type="email" value={contactEmail} onChange={(e) => setContactEmail(e.target.value)} className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg" />
            </div>
          </div>
          <div className="flex justify-end pt-3 border-t border-slate-200">
            <button type="submit" disabled={savingCms} className="px-5 py-2.5 text-sm font-semibold text-white bg-emerald-900 hover:bg-emerald-800 rounded-lg">
              {savingCms ? 'Publishing...' : 'Publish Bilingual CMS Changes'}
            </button>
          </div>
        </form>

        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-6">
          <div>
            <h2 className="text-base font-bold text-slate-900">Compliance &amp; Regulatory Certificates Manager</h2>
            <p className="text-xs text-slate-500">Only active, public, and non-expired certificates are displayed on the corporate website.</p>
          </div>
          <form onSubmit={handleAddCertificate} className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 bg-slate-50 border border-slate-200 rounded-lg">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Title (English) *</label>
              <input type="text" required value={certTitleEn} onChange={(e) => setCertTitleEn(e.target.value)} placeholder="HSPCB Consent to Operate" className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Title (हिन्दी)</label>
              <input type="text" value={certTitleHi} onChange={(e) => setCertTitleHi(e.target.value)} placeholder="एचएसपीसीबी संचालन सहमति" className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Certificate Number *</label>
              <input type="text" required value={certNumber} onChange={(e) => setCertNumber(e.target.value)} placeholder="HSPCB/AMB/CTO/2026/..." className="w-full px-3 py-2 text-xs font-mono bg-white border border-slate-300 rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Authority *</label>
              <input type="text" required value={certAuthority} onChange={(e) => setCertAuthority(e.target.value)} className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Category</label>
              <select value={certCategory} onChange={(e) => setCertCategory(e.target.value)} className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg">
                {['CPCB Registration', 'Consent to Establish', 'Consent to Operate', 'Hazardous Waste Rules', 'ISO Certification', 'Other Regulatory'].map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Issue Date</label>
                <input type="date" value={certIssueDate} onChange={(e) => setCertIssueDate(e.target.value)} className="w-full px-2 py-2 text-xs font-mono bg-white border border-slate-300 rounded-lg" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Valid Until *</label>
                <input type="date" required value={certValidUntil} onChange={(e) => setCertValidUntil(e.target.value)} className="w-full px-2 py-2 text-xs font-mono bg-white border border-slate-300 rounded-lg" />
              </div>
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">Scope Summary (EN) *</label>
              <input type="text" required value={certScopeEn} onChange={(e) => setCertScopeEn(e.target.value)} placeholder="Approved scope and authorized capacity reference..." className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg" />
            </div>
            <div className="flex items-end">
              <button type="submit" disabled={savingCert} className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-emerald-900 hover:bg-emerald-800 rounded-lg">
                <Plus className="w-3.5 h-3.5" />
                <span>{savingCert ? 'Adding...' : 'Add Certificate'}</span>
              </button>
            </div>
          </form>

          <div className="divide-y divide-slate-200">
            {certificates.length === 0 ? (
              <p className="text-xs text-slate-500 py-4">
                No custom Firestore certificates uploaded yet (default regulatory certificates are displayed publicly until you add records here).
              </p>
            ) : (
              certificates.map((cert) => (
                <div key={cert.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{cert.titleEn}</p>
                    <p className="text-xs font-mono text-slate-500">
                      {cert.certificateNumber} · {cert.authority} · Valid thru {cert.validUntil}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleCertPublic(cert)}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-lg border whitespace-nowrap ${
                      cert.isPublic
                        ? 'text-emerald-900 border-emerald-300 bg-emerald-50'
                        : 'text-slate-600 border-slate-300 bg-slate-50'
                    }`}
                  >
                    {cert.isPublic ? 'Publicly Visible' : 'Hidden from Public'}
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    );
  }

  if (section === 'enquiries') {
    return (
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="p-5 border-b border-slate-200">
          <h2 className="text-base font-bold text-slate-900">
            Website Business Enquiries &amp; Career Applications ({enquiries.length})
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-500">
                <th className="p-3.5">Type</th>
                <th className="p-3.5">Contact &amp; Company</th>
                <th className="p-3.5">Material / Message</th>
                <th className="p-3.5">Location</th>
                <th className="p-3.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {enquiries.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-slate-500">No website enquiries received yet.</td>
                </tr>
              ) : (
                enquiries.map((enq) => (
                  <tr key={enq.id}>
                    <td className="p-3.5 font-mono uppercase text-emerald-900">{enq.enquiryType}</td>
                    <td className="p-3.5">
                      <p className="font-semibold text-slate-900">{enq.contactName}</p>
                      <p className="text-slate-500">{enq.companyName || 'Individual'}</p>
                      <p className="font-mono text-[11px] text-slate-500">{enq.email} · {enq.phone}</p>
                    </td>
                    <td className="p-3.5 max-w-sm">
                      {enq.category && (
                        <p className="font-semibold text-slate-800">
                          {enq.category} {enq.estimatedQuantity ? `(${enq.estimatedQuantity} ${enq.unit || ''})` : ''}
                        </p>
                      )}
                      <p className="text-slate-600 line-clamp-2">{enq.message}</p>
                    </td>
                    <td className="p-3.5 text-slate-600">
                      {[enq.city, enq.state].filter(Boolean).join(', ') || '—'}
                    </td>
                    <td className="p-3.5">
                      <select
                        value={enq.status}
                        onChange={(e) => updateEnquiryStatus(enq, e.target.value as PublicEnquiry['status'])}
                        className="px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
                      >
                        {['New', 'Contacted', 'Converted', 'Closed'].map((s) => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </select>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  if (section === 'reports') {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {reportDefs.map((rep) => (
          <div key={rep.id} className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between">
            <div>
              <p className="text-xs font-mono text-emerald-900">{rep.rows.length} rows ready</p>
              <h3 className="mt-1 text-base font-bold text-slate-900">{rep.name}</h3>
              <p className="mt-1.5 text-xs text-slate-600">{rep.desc}</p>
            </div>
            <div className="mt-5 pt-4 border-t border-slate-100 flex items-center gap-3">
              <button
                type="button"
                onClick={() => downloadCsvExcel(`AVITAAS_${rep.id}_report`, rep.columns, rep.rows)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-emerald-900 hover:bg-emerald-800 rounded-lg"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export Excel (CSV)</span>
              </button>
              <button
                type="button"
                onClick={() => downloadReportPdf(rep.name, rep.columns, rep.rows)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 border border-slate-300 hover:bg-slate-50 rounded-lg"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download PDF</span>
              </button>
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="p-5 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900">Role-Based Access Control (RBAC) — Platform Users</h2>
            <p className="text-xs text-slate-500">Assign Super Admin, Admin, Purchase Manager, Sales Executive, Accounts, Content Manager, or Supplier roles.</p>
          </div>
          <ShieldCheck className="w-5 h-5 text-emerald-800" />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-500">
                <th className="p-3.5">User</th>
                <th className="p-3.5">Email</th>
                <th className="p-3.5">Assigned Role</th>
                <th className="p-3.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((u) => (
                <tr key={u.uid}>
                  <td className="p-3.5 font-semibold text-slate-900">{u.displayName}</td>
                  <td className="p-3.5 font-mono text-slate-600">{u.email}</td>
                  <td className="p-3.5">
                    <select
                      value={u.role}
                      disabled={actorRole !== 'super_admin' && actorRole !== 'admin'}
                      onChange={(e) => updateUserRole(u, e.target.value as UserRole)}
                      className="px-2.5 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded-md"
                    >
                      {ALL_ROLES.map((r) => (
                        <option key={r} value={r}>{r}</option>
                      ))}
                    </select>
                  </td>
                  <td className="p-3.5 font-semibold text-emerald-900">{u.isActive ? 'Active' : 'Disabled'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <h2 className="text-base font-bold text-slate-900">AVITAAS ERP Integration API v1 Contracts</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="py-2 pr-4">Method</th>
                <th className="py-2 pr-4">Endpoint</th>
                <th className="py-2 pr-4">ERP Module</th>
                <th className="py-2">Contract Description</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {ERP_API_ENDPOINTS.map((ep) => (
                <tr key={ep.path + ep.method}>
                  <td className="py-2 pr-4 font-mono font-bold text-emerald-900">{ep.method}</td>
                  <td className="py-2 pr-4 font-mono text-slate-800">{ep.path}</td>
                  <td className="py-2 pr-4 text-slate-700">{ep.module}</td>
                  <td className="py-2 text-slate-600">{ep.description}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="p-5 border-b border-slate-200">
          <h2 className="text-base font-bold text-slate-900">Immutable System Audit &amp; ERP Synchronisation Logs ({auditLogs.length})</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-500">
                <th className="p-3.5">Action</th>
                <th className="p-3.5">Actor</th>
                <th className="p-3.5">Entity</th>
                <th className="p-3.5">Summary</th>
                <th className="p-3.5">ERP Sync</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {auditLogs.slice(0, 30).map((log) => (
                <tr key={log.id}>
                  <td className="p-3.5 font-mono font-semibold text-slate-900">{log.action}</td>
                  <td className="p-3.5 text-slate-600">{log.actorEmail} ({log.actorRole})</td>
                  <td className="p-3.5 font-mono text-slate-500">{log.entityType}</td>
                  <td className="p-3.5 text-slate-700">{log.summary}</td>
                  <td className="p-3.5 font-mono text-emerald-900">{log.erpSyncStatus}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
