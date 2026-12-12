import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  collection,
  doc,
  onSnapshot,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  BarChart3,
  Building2,
  Download,
  FileSpreadsheet,
  FileText,
  Globe,
  LayoutDashboard,
  LogOut,
  Mail,
  Package,
  Receipt,
  ShieldCheck,
  Truck,
  Users,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { COMPANY_INFO, INDIAN_STATES } from '../../data/siteData';
import { db, handleFirestoreError, OperationType } from '../../lib/firebase';
import {
  createAuditLog,
  createNotification,
  generatePoNumber,
  generateQuotationNumber,
  generateTransactionId,
  makeDocId,
} from '../../lib/firestoreHelpers';
import {
  downloadCsvExcel,
  downloadPurchaseOrderPdf,
  downloadQuotationPdf,
} from '../../lib/pdfExport';
import { SeoHead } from '../../components/SeoHead';
import { AdminCmsAndReports } from './AdminCmsAndReports';
import {
  AuditLogEntry,
  CertificateRecord,
  MaterialOffer,
  OfferStatus,
  PickupRequest,
  PickupStatus,
  PublicEnquiry,
  PurchaseOrder,
  PurchaseOrderStatus,
  Quotation,
  QuotationLineItem,
  SupplierProfile,
  SupplierStatus,
  UserProfile,
} from '../../types';

type AdminTab =
  | 'overview'
  | 'suppliers'
  | 'offers'
  | 'quotations'
  | 'purchases'
  | 'pickups'
  | 'enquiries'
  | 'cms'
  | 'reports'
  | 'users-erp';

const ALL_OFFER_STATUSES: OfferStatus[] = [
  'Draft',
  'Submitted',
  'Under Review',
  'Material Inspection',
  'Quotation Sent',
  'Negotiation',
  'Approved',
  'Rejected',
  'Pickup Scheduled',
  'Material Received',
  'Weighment Pending',
  'Completed',
  'Cancelled',
];

const CHART_COLORS = ['#064E3B', '#047857', '#059669', '#10B981', '#334155', '#64748B'];

export const AdminDashboard: React.FC = () => {
  const { firebaseUser, userProfile, loading, signingIn, signingOut, authError, authErrorCode, isStaff, signInWithGoogle, signOut } =
    useAuth();
  const { lang } = useLanguage();

  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [banner, setBanner] = useState<string | null>(null);

  const [suppliers, setSuppliers] = useState<SupplierProfile[]>([]);
  const [offers, setOffers] = useState<MaterialOffer[]>([]);
  const [quotations, setQuotations] = useState<Quotation[]>([]);
  const [purchases, setPurchases] = useState<PurchaseOrder[]>([]);
  const [pickups, setPickups] = useState<PickupRequest[]>([]);
  const [enquiries, setEnquiries] = useState<PublicEnquiry[]>([]);
  const [certificates, setCertificates] = useState<CertificateRecord[]>([]);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);

  const [supplierSearch, setSupplierSearch] = useState('');
  const [supplierStateFilter, setSupplierStateFilter] = useState('All');
  const [offerCategoryFilter, setOfferCategoryFilter] = useState('All');

  const [quotingOffer, setQuotingOffer] = useState<MaterialOffer | null>(null);
  const [quoteItems, setQuoteItems] = useState<QuotationLineItem[]>([]);
  const [quoteTransport, setQuoteTransport] = useState<number>(0);
  const [quoteTaxPct, setQuoteTaxPct] = useState<number>(18);
  const [quoteValidUntil, setQuoteValidUntil] = useState(
    new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10)
  );
  const [quoteTerms, setQuoteTerms] = useState(
    'Final purchase rates and quantities are subject to authorised approval, physical weighment verification at AVITAAS Ambala facility, and applicable GST & CPCB compliance.'
  );
  const [savingQuote, setSavingQuote] = useState(false);

  const [vehicleEdits, setVehicleEdits] = useState<
    Record<string, { vehicle: string; driver: string; phone: string }>
  >({});

  useEffect(() => {
    if (!firebaseUser || !isStaff) return;

    const safeSub = <T,>(
      colName: string,
      setter: React.Dispatch<React.SetStateAction<T[]>>
    ) =>
      onSnapshot(
        collection(db, colName),
        (snap) => {
          const rows = snap.docs.map((d) => ({ id: d.id, ...(d.data() as object) })) as T[];
          setter(rows);
        },
        (err) => console.warn(`Admin listener (${colName}) warning:`, err)
      );

    const unsubs = [
      safeSub<SupplierProfile>('suppliers', setSuppliers),
      safeSub<MaterialOffer>('materialOffers', setOffers),
      safeSub<Quotation>('quotations', setQuotations),
      safeSub<PurchaseOrder>('purchaseOrders', setPurchases),
      safeSub<PickupRequest>('pickupRequests', setPickups),
      safeSub<PublicEnquiry>('enquiries', setEnquiries),
      safeSub<CertificateRecord>('certificates', setCertificates),
      safeSub<UserProfile>('users', setUsers),
      safeSub<AuditLogEntry>('auditLogs', setAuditLogs),
    ];

    return () => unsubs.forEach((u) => u());
  }, [firebaseUser, isStaff]);

  const kpis = useMemo(() => {
    const activeSuppliers = suppliers.filter((s) => s.status === 'approved').length;
    const newOffers = offers.filter((o) => ['Submitted', 'Under Review'].includes(o.status)).length;
    const pendingQuotes = quotations.filter((q) =>
      ['Draft', 'Published', 'Revision Requested'].includes(q.status)
    ).length;
    const acceptedOffers = quotations.filter((q) => q.status === 'Accepted').length;
    const pendingPickups = pickups.filter(
      (p) => !['Delivered', 'Cancelled'].includes(p.status)
    ).length;
    const totalPurchasedQty = purchases
      .filter((p) => p.status !== 'Cancelled')
      .reduce((acc, p) => acc + (p.approvedQuantity || 0), 0);
    const monthlyProcurementValue = purchases
      .filter((p) => p.status !== 'Cancelled')
      .reduce((acc, p) => acc + (p.totalAmount || 0), 0);
    const pendingSupplierPayments = purchases
      .filter((p) => p.paymentStatus !== 'Paid' && p.status !== 'Cancelled')
      .reduce((acc, p) => acc + (p.totalAmount || 0), 0);

    return {
      totalSuppliers: suppliers.length,
      activeSuppliers,
      newOffers,
      pendingQuotes,
      acceptedOffers,
      pendingPickups,
      totalPurchasedQty,
      monthlyProcurementValue,
      pendingSupplierPayments,
    };
  }, [suppliers, offers, quotations, pickups, purchases]);

  const categoryChartData = useMemo(() => {
    const map: Record<string, number> = {};
    offers.forEach((o) => {
      map[o.category] = (map[o.category] || 0) + (o.totalQuantity || 1);
    });
    const entries = Object.entries(map).map(([name, value]) => ({ name, value }));
    return entries.length > 0
      ? entries
      : [
          { name: 'IT Equipment', value: 0 },
          { name: 'Telecom', value: 0 },
          { name: 'PCBs', value: 0 },
        ];
  }, [offers]);

  const stateChartData = useMemo(() => {
    const map: Record<string, number> = {};
    suppliers.forEach((s) => {
      map[s.state] = (map[s.state] || 0) + 1;
    });
    return Object.entries(map).map(([state, count]) => ({ state, count }));
  }, [suppliers]);

  const procurementChartData = useMemo(() => {
    const map: Record<string, number> = {};
    purchases.forEach((p) => {
      const month = (p.purchaseDate || new Date().toISOString().slice(0, 7)).slice(0, 7);
      map[month] = (map[month] || 0) + (p.totalAmount || 0);
    });
    return Object.entries(map)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([month, amount]) => ({ month, amount }));
  }, [purchases]);

  const handleSupplierStatus = async (sup: SupplierProfile, status: SupplierStatus) => {
    const docId = sup.id || sup.ownerUid;
    try {
      await updateDoc(doc(db, 'suppliers', docId), {
        status,
        updatedAt: serverTimestamp(),
      });
      await createNotification({
        recipientUid: sup.ownerUid,
        recipientRole: 'supplier',
        titleEn: `Supplier Account ${status.toUpperCase()}`,
        titleHi: `सप्लायर खाता स्थिति: ${status.toUpperCase()}`,
        messageEn: `AVITAAS updated your supplier registration (${sup.supplierCode}) status to ${status}.`,
        messageHi: `अवितास ने आपके सप्लायर पंजीकरण (${sup.supplierCode}) की स्थिति ${status} कर दी है।`,
        type: 'supplier_status',
        relatedId: docId,
      });
      await createAuditLog({
        actorUid: firebaseUser!.uid,
        actorEmail: firebaseUser!.email || '',
        actorRole: userProfile?.role || 'super_admin',
        action: `SUPPLIER_${status.toUpperCase()}`,
        entityType: 'suppliers',
        entityId: docId,
        summary: `${sup.companyName} (${sup.supplierCode}) marked ${status}`,
        erpSyncStatus: status === 'approved' ? 'Queued' : 'N/A',
      });
      setBanner(`Supplier ${sup.companyName} updated to ${status}.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `suppliers/${docId}`);
    }
  };

  const handleVerifyAllDocs = async (sup: SupplierProfile) => {
    const docId = sup.id || sup.ownerUid;
    const updatedDocs = (sup.documents || []).map((d) => ({ ...d, verified: true }));
    try {
      await updateDoc(doc(db, 'suppliers', docId), {
        documents: updatedDocs,
        updatedAt: serverTimestamp(),
      });
      setBanner(`All KYC documents verified for ${sup.companyName}.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `suppliers/${docId}`);
    }
  };

  const handleUpdateOfferStatus = async (offer: MaterialOffer, newStatus: OfferStatus) => {
    if (!offer.id || !firebaseUser) return;
    const nowIso = new Date().toISOString();
    try {
      await updateDoc(doc(db, 'materialOffers', offer.id), {
        status: newStatus,
        statusHistory: [
          ...(offer.statusHistory || []),
          {
            status: newStatus,
            note: `Status updated by ${firebaseUser.email || 'AVITAAS Admin'}.`,
            by: firebaseUser.email || 'AVITAAS Staff',
            at: nowIso,
          },
        ].slice(-30),
        updatedAt: serverTimestamp(),
      });
      await createNotification({
        recipientUid: offer.supplierUid,
        recipientRole: 'supplier',
        titleEn: `Offer ${offer.offerCode}: ${newStatus}`,
        titleHi: `ऑफर ${offer.offerCode}: ${newStatus}`,
        messageEn: `Your material offer ${offer.offerCode} has moved to "${newStatus}".`,
        messageHi: `आपका सामग्री ऑफर ${offer.offerCode} अब "${newStatus}" चरण में है।`,
        type: 'offer_status',
        relatedId: offer.id,
      });
      setBanner(`Offer ${offer.offerCode} moved to ${newStatus}.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `materialOffers/${offer.id}`);
    }
  };

  const openQuotationBuilder = (offer: MaterialOffer) => {
    setQuotingOffer(offer);
    setQuoteItems(
      (offer.items || []).map((it) => ({
        material: `${it.category} — ${it.description}`,
        quantity: it.quantity,
        unit: it.unit,
        rate: it.expectedPrice || 0,
        amount: Number(((it.quantity || 0) * (it.expectedPrice || 0)).toFixed(2)),
      }))
    );
    setQuoteTransport(0);
    setQuoteTaxPct(18);
  };

  const handlePublishQuotation = async (publishStatus: 'Draft' | 'Published') => {
    if (!quotingOffer || !quotingOffer.id || !firebaseUser) return;
    setSavingQuote(true);
    const id = makeDocId('QT');
    const existingForOffer = quotations.filter((q) => q.offerId === quotingOffer.id);
    const version = existingForOffer.length + 1;
    const quotationNumber = existingForOffer[0]?.quotationNumber || generateQuotationNumber();
    const subtotal = quoteItems.reduce((a, i) => a + i.quantity * i.rate, 0);
    const taxAmount = Number(((subtotal + quoteTransport) * (quoteTaxPct / 100)).toFixed(2));
    const totalAmount = Number((subtotal + quoteTransport + taxAmount).toFixed(2));

    try {
      await setDoc(doc(db, 'quotations', id), {
        quotationNumber,
        version,
        offerId: quotingOffer.id,
        offerCode: quotingOffer.offerCode,
        supplierUid: quotingOffer.supplierUid,
        supplierName: quotingOffer.supplierName,
        items: quoteItems.map((i) => ({
          ...i,
          amount: Number((i.quantity * i.rate).toFixed(2)),
        })),
        subtotal: Number(subtotal.toFixed(2)),
        transportCharges: Number(quoteTransport),
        taxPercent: Number(quoteTaxPct),
        taxAmount,
        totalAmount,
        validUntil: quoteValidUntil,
        terms: quoteTerms.slice(0, 1500),
        status: publishStatus,
        createdBy: firebaseUser.email || 'AVITAAS Procurement',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      if (publishStatus === 'Published') {
        await handleUpdateOfferStatus(quotingOffer, 'Quotation Sent');
        await createNotification({
          recipientUid: quotingOffer.supplierUid,
          recipientRole: 'supplier',
          titleEn: `Quotation Published: ${quotationNumber} (v${version})`,
          titleHi: `कोटेशन जारी: ${quotationNumber} (v${version})`,
          messageEn: `AVITAAS issued quotation ${quotationNumber} for INR ${totalAmount.toLocaleString('en-IN')} valid until ${quoteValidUntil}.`,
          messageHi: `अवितास ने INR ${totalAmount.toLocaleString('en-IN')} का कोटेशन ${quotationNumber} जारी किया है।`,
          type: 'quotation_published',
          relatedId: id,
        });
      }

      await createAuditLog({
        actorUid: firebaseUser.uid,
        actorEmail: firebaseUser.email || '',
        actorRole: userProfile?.role || 'super_admin',
        action: publishStatus === 'Published' ? 'QUOTATION_PUBLISHED' : 'QUOTATION_DRAFTED',
        entityType: 'quotations',
        entityId: id,
        summary: `${quotationNumber} v${version} for ${quotingOffer.offerCode} — INR ${totalAmount}`,
        erpSyncStatus: publishStatus === 'Published' ? 'Queued' : 'N/A',
      });

      setQuotingOffer(null);
      setBanner(`Quotation ${quotationNumber} (v${version}) saved as ${publishStatus}.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `quotations/${id}`);
    } finally {
      setSavingQuote(false);
    }
  };

  const handleConvertToPO = async (q: Quotation) => {
    if (!q.id || !firebaseUser) return;
    const id = makeDocId('PO');
    const poNumber = generatePoNumber();
    const transactionId = generateTransactionId();
    const totalQty = q.items.reduce((a, i) => a + (i.quantity || 0), 0);
    const avgRate = totalQty > 0 ? Number((q.subtotal / totalQty).toFixed(2)) : 0;

    try {
      await setDoc(doc(db, 'purchaseOrders', id), {
        poNumber,
        transactionId,
        quotationId: q.id,
        offerId: q.offerId,
        supplierUid: q.supplierUid,
        supplierName: q.supplierName,
        purchaseDate: new Date().toISOString().slice(0, 10),
        materialDescription: q.items.map((i) => i.material).join('; ').slice(0, 800),
        approvedQuantity: Number(totalQty.toFixed(2)),
        unit: q.items[0]?.unit || 'MT',
        rate: avgRate,
        taxAmount: q.taxAmount,
        transportCharges: q.transportCharges,
        totalAmount: q.totalAmount,
        deliveryLocation: COMPANY_INFO.addressEn,
        paymentStatus: 'Pending',
        status: 'Issued',
        erpSyncStatus: 'Queued',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      await createNotification({
        recipientUid: q.supplierUid,
        recipientRole: 'supplier',
        titleEn: `Purchase Order Issued: ${poNumber}`,
        titleHi: `परचेज ऑर्डर जारी: ${poNumber}`,
        messageEn: `Purchase Order ${poNumber} (${transactionId}) issued for INR ${q.totalAmount.toLocaleString('en-IN')}.`,
        messageHi: `परचेज ऑर्डर ${poNumber} (INR ${q.totalAmount.toLocaleString('en-IN')}) जारी किया गया है।`,
        type: 'po_issued',
        relatedId: id,
      });

      await createAuditLog({
        actorUid: firebaseUser.uid,
        actorEmail: firebaseUser.email || '',
        actorRole: userProfile?.role || 'super_admin',
        action: 'PURCHASE_ORDER_CREATED',
        entityType: 'purchaseOrders',
        entityId: id,
        summary: `Converted ${q.quotationNumber} into ${poNumber} (${transactionId})`,
        erpSyncStatus: 'Queued',
      });

      setBanner(`Converted quotation ${q.quotationNumber} into Purchase Order ${poNumber}.`);
      setActiveTab('purchases');
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `purchaseOrders/${id}`);
    }
  };

  const handleUpdatePO = async (
    po: PurchaseOrder,
    updates: Partial<
      Pick<
        PurchaseOrder,
        | 'status'
        | 'paymentStatus'
        | 'erpSyncStatus'
        | 'weighmentSlipNo'
        | 'weighmentNetKg'
        | 'paymentAdviceRef'
      >
    >
  ) => {
    if (!po.id) return;
    try {
      await updateDoc(doc(db, 'purchaseOrders', po.id), {
        ...updates,
        updatedAt: serverTimestamp(),
      });
      setBanner(`Purchase Order ${po.poNumber} updated.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `purchaseOrders/${po.id}`);
    }
  };

  const handleUpdatePickup = async (pk: PickupRequest, status: PickupStatus) => {
    if (!pk.id) return;
    const edit = vehicleEdits[pk.id];
    try {
      const payload: Record<string, unknown> = {
        status,
        updatedAt: serverTimestamp(),
      };
      if (edit?.vehicle) payload.vehicleNumber = edit.vehicle.slice(0, 30);
      if (edit?.driver) payload.driverName = edit.driver.slice(0, 100);
      if (edit?.phone) payload.driverPhone = edit.phone.slice(0, 25);

      await updateDoc(doc(db, 'pickupRequests', pk.id), payload);
      await createNotification({
        recipientUid: pk.supplierUid,
        recipientRole: 'supplier',
        titleEn: `Pickup ${pk.pickupCode}: ${status}`,
        titleHi: `पिकअप ${pk.pickupCode}: ${status}`,
        messageEn: `Pickup ${pk.pickupCode} status updated to ${status}${edit?.vehicle ? ` · Vehicle ${edit.vehicle}` : ''}.`,
        messageHi: `पिकअप ${pk.pickupCode} की स्थिति ${status} हो गई है।`,
        type: 'pickup_status',
        relatedId: pk.id,
      });
      setBanner(`Pickup ${pk.pickupCode} updated to ${status}.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `pickupRequests/${pk.id}`);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <p className="text-sm font-medium text-slate-600">Loading AVITAAS Admin Console...</p>
      </div>
    );
  }

  if (!firebaseUser) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center p-6">
        <SeoHead
          title="Admin Login — AVITAAS Recycling Hub"
          description="Authorized internal management console for AVITAAS Recycling Hub Private Limited."
        />
        <div className="max-w-md w-full bg-slate-900 border border-slate-800 rounded-xl p-8">
          <div className="mb-4 inline-flex items-center bg-white rounded-lg px-3 py-1.5">
            <img
              src={COMPANY_INFO.logo}
              alt="AVITAAS Recycling Hub"
              className="h-10 w-auto object-contain"
            />
          </div>
          <p className="text-xs font-mono text-emerald-400">AVITAAS INTERNAL MANAGEMENT</p>
          <h1 className="mt-2 text-2xl font-extrabold">Admin Dashboard Sign-In</h1>
          <p className="mt-2 text-sm text-slate-400">
            Restricted to verified AVITAAS Super Admin, Procurement, Accounts, and Content Management staff.
          </p>
          {authError && (
            <div className="mt-4 p-3 text-xs text-red-200 bg-red-950/60 border border-red-800 rounded-lg space-y-1.5">
              <p>{authError}</p>
              {authErrorCode === 'auth/unauthorized-domain' && (
                <a
                  href="https://console.firebase.google.com/project/valid-runner-ck4jk/authentication/settings"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-block font-semibold underline text-emerald-300 hover:text-emerald-200"
                >
                  Open Firebase Authorized Domains Settings →
                </a>
              )}
            </div>
          )}
          <button
            type="button"
            disabled={signingIn}
            onClick={() => void signInWithGoogle()}
            className="mt-6 w-full flex items-center justify-center gap-2 px-4 py-3 text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-600 disabled:opacity-60 rounded-lg"
          >
            <ShieldCheck className="w-4 h-4" />
            <span>{signingIn ? 'Signing in...' : 'Sign in with Authorized Google Account'}</span>
          </button>
          <div className="mt-5 text-center">
            <Link to={`/${lang}`} className="text-xs text-slate-400 hover:text-white">
              Return to Corporate Website
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (!isStaff) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white border border-slate-200 rounded-xl p-8">
          <h1 className="text-xl font-bold text-slate-900">Restricted Administrative Access</h1>
          <p className="mt-2 text-sm text-slate-600">
            Your account (<span className="font-mono">{firebaseUser.email}</span>) currently holds the{' '}
            <strong className="font-mono">{userProfile?.role || 'supplier'}</strong> role. Admin console access requires an AVITAAS staff role.
          </p>
          <div className="mt-6 flex items-center gap-3">
            <Link
              to="/supplier"
              className="px-4 py-2 text-xs font-semibold text-white bg-emerald-900 rounded-lg"
            >
              Open Supplier Portal
            </Link>
            <button
              type="button"
              disabled={signingOut}
              onClick={() => void signOut()}
              className="px-4 py-2 text-xs font-semibold text-slate-700 border border-slate-300 rounded-lg disabled:opacity-60"
            >
              {signingOut ? 'Signing Out...' : 'Sign Out'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  const navItems: { id: AdminTab; label: string; icon: React.ReactNode }[] = [
    { id: 'overview', label: 'Dashboard Overview', icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'suppliers', label: 'Supplier Management', icon: <Building2 className="w-4 h-4" /> },
    { id: 'offers', label: 'Material Offers', icon: <Package className="w-4 h-4" /> },
    { id: 'quotations', label: 'Quotations', icon: <FileText className="w-4 h-4" /> },
    { id: 'purchases', label: 'Purchases & Weighment', icon: <Receipt className="w-4 h-4" /> },
    { id: 'pickups', label: 'Pickup Dispatch', icon: <Truck className="w-4 h-4" /> },
    { id: 'enquiries', label: 'Website Enquiries', icon: <Mail className="w-4 h-4" /> },
    { id: 'cms', label: 'CMS & Certificates', icon: <Globe className="w-4 h-4" /> },
    { id: 'reports', label: 'Reports (Excel / PDF)', icon: <FileSpreadsheet className="w-4 h-4" /> },
    { id: 'users-erp', label: 'RBAC & ERP Logs', icon: <Users className="w-4 h-4" /> },
  ];

  const filteredSuppliers = suppliers.filter((s) => {
    const q = supplierSearch.toLowerCase();
    const matchesSearch =
      !q ||
      s.companyName.toLowerCase().includes(q) ||
      s.gstNumber.toLowerCase().includes(q) ||
      s.supplierCode.toLowerCase().includes(q) ||
      s.city.toLowerCase().includes(q);
    const matchesState = supplierStateFilter === 'All' || s.state === supplierStateFilter;
    return matchesSearch && matchesState;
  });

  const filteredOffers =
    offerCategoryFilter === 'All'
      ? offers
      : offers.filter((o) => o.category === offerCategoryFilter);

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col lg:flex-row">
      <SeoHead
        title="Admin Dashboard — AVITAAS Recycling Hub"
        description="Enterprise supplier management, procurement, quotation, purchase order, CMS, and reporting console."
      />

      <aside className="w-full lg:w-64 bg-slate-950 text-slate-300 shrink-0 flex flex-col border-r border-slate-800">
        <div className="h-16 px-4 flex items-center justify-between border-b border-slate-800">
          <Link to={`/${lang}`} className="inline-flex items-center bg-white rounded-md px-2 py-1">
            <img
              src={COMPANY_INFO.logo}
              alt="AVITAAS Recycling Hub"
              className="h-8 w-auto object-contain"
            />
          </Link>
          <span className="text-[11px] font-mono text-emerald-400">ADMIN</span>
        </div>

        <nav className="flex-1 p-3 space-y-0.5 overflow-x-auto lg:overflow-y-auto flex lg:block gap-1">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setActiveTab(item.id);
                setBanner(null);
              }}
              className={`w-full flex items-center gap-2.5 px-3 py-2.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                activeTab === item.id
                  ? 'bg-emerald-900 text-white'
                  : 'text-slate-300 hover:bg-slate-900 hover:text-white'
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          ))}
        </nav>

        <div className="p-4 border-t border-slate-800 space-y-2">
          <Link
            to="/supplier"
            className="block w-full text-center px-3 py-2 text-xs font-medium text-slate-200 border border-slate-700 hover:bg-slate-900 rounded-lg"
          >
            Open Supplier Portal
          </Link>
          <button
            type="button"
            disabled={signingOut}
            onClick={() => void signOut()}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-slate-300 hover:text-white hover:bg-slate-900 disabled:opacity-60 rounded-lg"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>{signingOut ? 'Signing Out...' : 'Sign Out'}</span>
          </button>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-white border-b border-slate-200 px-6 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs text-slate-500">
              Admin Console /{' '}
              <span className="text-slate-900 font-semibold">
                {navItems.find((n) => n.id === activeTab)?.label}
              </span>
            </p>
            <p className="text-xs font-mono text-emerald-900 truncate">
              {firebaseUser.email} · Role: {(userProfile?.role || 'super_admin').toUpperCase()}
            </p>
          </div>
          <Link
            to={`/${lang}`}
            className="text-xs font-semibold text-slate-700 hover:text-emerald-900 whitespace-nowrap"
          >
            View Live Website →
          </Link>
        </header>

        <main className="flex-1 p-6 max-w-7xl w-full mx-auto space-y-6">
          {banner && (
            <div className="p-3.5 text-sm text-emerald-950 bg-emerald-50 border border-emerald-200 rounded-lg flex items-center justify-between gap-3">
              <span>{banner}</span>
              <button
                type="button"
                onClick={() => setBanner(null)}
                className="text-xs font-semibold text-emerald-900 hover:underline"
              >
                Dismiss
              </button>
            </div>
          )}

          {activeTab === 'overview' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {[
                  { label: 'Total Registered Suppliers', val: kpis.totalSuppliers },
                  { label: 'Active Approved Suppliers', val: kpis.activeSuppliers },
                  { label: 'New Material Offers', val: kpis.newOffers },
                  { label: 'Pending Quotations', val: kpis.pendingQuotes },
                  { label: 'Accepted Offers / Quotes', val: kpis.acceptedOffers },
                  { label: 'Pending Pickups', val: kpis.pendingPickups },
                  {
                    label: 'Total Purchased Quantity',
                    val: `${kpis.totalPurchasedQty.toLocaleString('en-IN')} Units/MT`,
                  },
                  {
                    label: 'Procurement Value (Total)',
                    val: `INR ${kpis.monthlyProcurementValue.toLocaleString('en-IN')}`,
                  },
                  {
                    label: 'Pending Supplier Payments',
                    val: `INR ${kpis.pendingSupplierPayments.toLocaleString('en-IN')}`,
                  },
                ].map((k) => (
                  <div key={k.label} className="bg-white border border-slate-200 rounded-xl p-5">
                    <p className="text-xs text-slate-500">{k.label}</p>
                    <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900">
                      {k.val}
                    </p>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-white border border-slate-200 rounded-xl p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="text-sm font-bold text-slate-900">
                      Monthly Procurement Value (INR)
                    </h2>
                    <BarChart3 className="w-4 h-4 text-emerald-800" />
                  </div>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={
                          procurementChartData.length > 0
                            ? procurementChartData
                            : [{ month: new Date().toISOString().slice(0, 7), amount: 0 }]
                        }
                      >
                        <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                        <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                        <YAxis tick={{ fontSize: 11 }} />
                        <Tooltip />
                        <Bar dataKey="amount" fill="#064E3B" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="bg-white border border-slate-200 rounded-xl p-6">
                  <h2 className="text-sm font-bold text-slate-900 mb-4">
                    Material Category Distribution
                  </h2>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={categoryChartData}
                          dataKey="value"
                          nameKey="name"
                          cx="50%"
                          cy="50%"
                          outerRadius={85}
                          label
                        >
                          {categoryChartData.map((_, i) => (
                            <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="bg-white border border-slate-200 rounded-xl p-6 lg:col-span-2">
                  <h2 className="text-sm font-bold text-slate-900 mb-4">
                    State-wise Supplier Distribution &amp; Website Enquiry Conversion
                  </h2>
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
                    <div className="md:col-span-8 h-56">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart
                          data={
                            stateChartData.length > 0
                              ? stateChartData
                              : [{ state: 'Haryana', count: 0 }]
                          }
                        >
                          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                          <XAxis dataKey="state" tick={{ fontSize: 11 }} />
                          <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                          <Tooltip />
                          <Bar dataKey="count" fill="#047857" radius={[4, 4, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                    <div className="md:col-span-4 space-y-3 text-xs border-t md:border-t-0 md:border-l border-slate-200 pt-4 md:pt-0 md:pl-6">
                      <p className="font-semibold text-slate-700">Enquiry Funnel</p>
                      <div className="flex justify-between">
                        <span className="text-slate-500">Total Website Enquiries</span>
                        <span className="font-mono font-bold">{enquiries.length}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">Converted Enquiries</span>
                        <span className="font-mono font-bold text-emerald-900">
                          {enquiries.filter((e) => e.status === 'Converted').length}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-500">Offers Converted to PO</span>
                        <span className="font-mono font-bold text-emerald-900">
                          {purchases.length}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'suppliers' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-3">
                  <input
                    type="search"
                    value={supplierSearch}
                    onChange={(e) => setSupplierSearch(e.target.value)}
                    placeholder="Search company, GSTIN, code, city..."
                    className="px-3.5 py-2 text-xs bg-white border border-slate-300 rounded-lg w-64"
                  />
                  <select
                    value={supplierStateFilter}
                    onChange={(e) => setSupplierStateFilter(e.target.value)}
                    className="px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
                  >
                    <option value="All">All States</option>
                    {INDIAN_STATES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    downloadCsvExcel(
                      'AVITAAS_Suppliers',
                      ['Code', 'Company', 'GST', 'PAN', 'State', 'City', 'Mobile', 'Status'],
                      filteredSuppliers.map((s) => [
                        s.supplierCode,
                        s.companyName,
                        s.gstNumber,
                        s.panNumber,
                        s.state,
                        s.city,
                        s.mobile,
                        s.status,
                      ])
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-emerald-900 hover:bg-emerald-800 rounded-lg"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export Suppliers to Excel</span>
                </button>
              </div>

              <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-slate-500">
                        <th className="p-3.5">Supplier</th>
                        <th className="p-3.5">GST / PAN</th>
                        <th className="p-3.5">Location</th>
                        <th className="p-3.5">KYC Docs</th>
                        <th className="p-3.5">Status</th>
                        <th className="p-3.5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredSuppliers.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="p-8 text-center text-slate-500">
                            No registered suppliers match your filters.
                          </td>
                        </tr>
                      ) : (
                        filteredSuppliers.map((sup) => (
                          <tr key={sup.id || sup.ownerUid}>
                            <td className="p-3.5">
                              <p className="font-semibold text-slate-900">{sup.companyName}</p>
                              <p className="font-mono text-[11px] text-emerald-900">
                                {sup.supplierCode} · {sup.contactPerson} ({sup.mobile})
                              </p>
                            </td>
                            <td className="p-3.5 font-mono text-slate-600">
                              <p>{sup.gstNumber}</p>
                              <p className="text-[11px] text-slate-500">{sup.panNumber}</p>
                            </td>
                            <td className="p-3.5 text-slate-700">
                              {sup.city}, {sup.state}
                            </td>
                            <td className="p-3.5">
                              <p className="text-slate-700">
                                {(sup.documents || []).length} uploaded ·{' '}
                                {(sup.documents || []).filter((d) => d.verified).length} verified
                              </p>
                              {(sup.documents || []).some((d) => !d.verified) && (
                                <button
                                  type="button"
                                  onClick={() => handleVerifyAllDocs(sup)}
                                  className="text-[11px] font-semibold text-emerald-900 hover:underline mt-0.5"
                                >
                                  Verify KYC Docs
                                </button>
                              )}
                            </td>
                            <td className="p-3.5 font-mono uppercase font-semibold text-slate-900">
                              {sup.status}
                            </td>
                            <td className="p-3.5 text-right space-x-2 whitespace-nowrap">
                              <button
                                type="button"
                                onClick={() => handleSupplierStatus(sup, 'approved')}
                                className="px-2.5 py-1 text-xs font-semibold text-emerald-900 bg-emerald-50 border border-emerald-200 rounded hover:bg-emerald-100"
                              >
                                Approve
                              </button>
                              <button
                                type="button"
                                onClick={() => handleSupplierStatus(sup, 'rejected')}
                                className="px-2.5 py-1 text-xs font-semibold text-red-800 bg-red-50 border border-red-200 rounded hover:bg-red-100"
                              >
                                Reject
                              </button>
                              <button
                                type="button"
                                onClick={() => handleSupplierStatus(sup, 'suspended')}
                                className="px-2.5 py-1 text-xs font-semibold text-slate-700 border border-slate-300 rounded hover:bg-slate-100"
                              >
                                Suspend
                              </button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'offers' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-3">
                <select
                  value={offerCategoryFilter}
                  onChange={(e) => setOfferCategoryFilter(e.target.value)}
                  className="px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
                >
                  <option value="All">All Material Categories</option>
                  {Array.from(new Set(offers.map((o) => o.category))).map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              {quotingOffer && (
                <div className="bg-white border-2 border-emerald-900 rounded-xl p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="text-base font-bold text-slate-900">
                        Create Commercial Quotation for {quotingOffer.offerCode}
                      </h2>
                      <p className="text-xs text-slate-500">
                        Supplier: {quotingOffer.supplierName} ({quotingOffer.city}, {quotingOffer.state})
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setQuotingOffer(null)}
                      className="text-xs font-semibold text-slate-600 hover:text-slate-900"
                    >
                      Close
                    </button>
                  </div>

                  <div className="space-y-3">
                    {quoteItems.map((it, idx) => (
                      <div key={idx} className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
                        <div className="md:col-span-6">
                          <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                            Material Description
                          </label>
                          <input
                            type="text"
                            value={it.material}
                            onChange={(e) =>
                              setQuoteItems((prev) =>
                                prev.map((row, i) =>
                                  i === idx ? { ...row, material: e.target.value } : row
                                )
                              )
                            }
                            className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg"
                          />
                        </div>
                        <div className="md:col-span-2">
                          <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                            Qty ({it.unit})
                          </label>
                          <input
                            type="number"
                            value={it.quantity}
                            onChange={(e) =>
                              setQuoteItems((prev) =>
                                prev.map((row, i) =>
                                  i === idx ? { ...row, quantity: Number(e.target.value) } : row
                                )
                              )
                            }
                            className="w-full px-3 py-1.5 text-xs font-mono border border-slate-300 rounded-lg"
                          />
                        </div>
                        <div className="md:col-span-2">
                          <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                            Rate (INR)
                          </label>
                          <input
                            type="number"
                            value={it.rate}
                            onChange={(e) =>
                              setQuoteItems((prev) =>
                                prev.map((row, i) =>
                                  i === idx ? { ...row, rate: Number(e.target.value) } : row
                                )
                              )
                            }
                            className="w-full px-3 py-1.5 text-xs font-mono border border-slate-300 rounded-lg"
                          />
                        </div>
                        <div className="md:col-span-2 text-right font-mono text-xs font-bold text-slate-900 pb-2">
                          INR {(it.quantity * it.rate).toLocaleString('en-IN')}
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-3 border-t border-slate-200">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Transportation Charges (INR)
                      </label>
                      <input
                        type="number"
                        value={quoteTransport}
                        onChange={(e) => setQuoteTransport(Number(e.target.value))}
                        className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        GST / Tax (%)
                      </label>
                      <input
                        type="number"
                        value={quoteTaxPct}
                        onChange={(e) => setQuoteTaxPct(Number(e.target.value))}
                        className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Quotation Valid Until
                      </label>
                      <input
                        type="date"
                        value={quoteValidUntil}
                        onChange={(e) => setQuoteValidUntil(e.target.value)}
                        className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Terms &amp; Conditions
                    </label>
                    <textarea
                      rows={2}
                      value={quoteTerms}
                      onChange={(e) => setQuoteTerms(e.target.value)}
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                    />
                  </div>

                  <div className="flex items-center justify-end gap-3 pt-2">
                    <button
                      type="button"
                      disabled={savingQuote}
                      onClick={() => handlePublishQuotation('Draft')}
                      className="px-4 py-2 text-xs font-semibold text-slate-700 border border-slate-300 rounded-lg"
                    >
                      Save Draft
                    </button>
                    <button
                      type="button"
                      disabled={savingQuote}
                      onClick={() => handlePublishQuotation('Published')}
                      className="px-5 py-2 text-xs font-semibold text-white bg-emerald-900 hover:bg-emerald-800 rounded-lg"
                    >
                      {savingQuote ? 'Publishing...' : 'Publish to Supplier Portal'}
                    </button>
                  </div>
                </div>
              )}

              <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-slate-500">
                        <th className="p-3.5">Offer ID</th>
                        <th className="p-3.5">Supplier &amp; Location</th>
                        <th className="p-3.5">Material &amp; Qty</th>
                        <th className="p-3.5 text-right">Expected INR</th>
                        <th className="p-3.5">Status Workflow</th>
                        <th className="p-3.5 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredOffers.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="p-8 text-center text-slate-500">
                            No material offers submitted yet.
                          </td>
                        </tr>
                      ) : (
                        filteredOffers.map((off) => (
                          <tr key={off.id}>
                            <td className="p-3.5 font-mono font-semibold text-emerald-900">
                              {off.offerCode}
                            </td>
                            <td className="p-3.5">
                              <p className="font-semibold text-slate-900">{off.supplierName}</p>
                              <p className="text-slate-500">
                                {off.city}, {off.state}
                              </p>
                            </td>
                            <td className="p-3.5 max-w-xs">
                              <p className="font-semibold text-slate-800">
                                {off.category} · {off.totalQuantity} {off.unit}
                              </p>
                              <p className="text-slate-500 truncate">{off.description}</p>
                            </td>
                            <td className="p-3.5 text-right font-mono tabular-nums">
                              {off.expectedTotalValue.toLocaleString('en-IN')}
                            </td>
                            <td className="p-3.5">
                              <select
                                value={off.status}
                                onChange={(e) =>
                                  handleUpdateOfferStatus(off, e.target.value as OfferStatus)
                                }
                                className="px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
                              >
                                {ALL_OFFER_STATUSES.map((st) => (
                                  <option key={st} value={st}>
                                    {st}
                                  </option>
                                ))}
                              </select>
                            </td>
                            <td className="p-3.5 text-right whitespace-nowrap">
                              <button
                                type="button"
                                onClick={() => openQuotationBuilder(off)}
                                className="px-3 py-1.5 text-xs font-semibold text-white bg-emerald-900 hover:bg-emerald-800 rounded-lg"
                              >
                                Create Quotation
                              </button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'quotations' && (
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-500">
                      <th className="p-3.5">Quotation</th>
                      <th className="p-3.5">Supplier / Offer</th>
                      <th className="p-3.5 text-right">Total (INR)</th>
                      <th className="p-3.5">Valid Until</th>
                      <th className="p-3.5">Status &amp; Supplier Note</th>
                      <th className="p-3.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {quotations.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="p-8 text-center text-slate-500">
                          No quotations created yet. Open Material Offers to generate a quotation.
                        </td>
                      </tr>
                    ) : (
                      quotations.map((q) => (
                        <tr key={q.id}>
                          <td className="p-3.5 font-mono font-semibold text-emerald-900">
                            {q.quotationNumber} (v{q.version})
                          </td>
                          <td className="p-3.5">
                            <p className="font-semibold text-slate-900">{q.supplierName}</p>
                            <p className="font-mono text-[11px] text-slate-500">{q.offerCode}</p>
                          </td>
                          <td className="p-3.5 text-right font-mono tabular-nums font-bold">
                            {q.totalAmount.toLocaleString('en-IN')}
                          </td>
                          <td className="p-3.5 font-mono">{q.validUntil}</td>
                          <td className="p-3.5">
                            <p className="font-semibold text-slate-900">{q.status}</p>
                            {q.supplierResponseNote && (
                              <p className="text-[11px] text-slate-500 max-w-xs truncate">
                                {q.supplierResponseNote}
                              </p>
                            )}
                          </td>
                          <td className="p-3.5 text-right space-x-2 whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => downloadQuotationPdf(q)}
                              className="px-2.5 py-1.5 text-xs font-semibold text-slate-700 border border-slate-300 rounded-lg hover:bg-slate-50"
                            >
                              PDF
                            </button>
                            {q.status === 'Accepted' && (
                              <button
                                type="button"
                                onClick={() => handleConvertToPO(q)}
                                className="px-3 py-1.5 text-xs font-semibold text-white bg-emerald-900 hover:bg-emerald-800 rounded-lg"
                              >
                                Convert to PO
                              </button>
                            )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'purchases' && (
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-500">
                      <th className="p-3.5">PO / Transaction ID</th>
                      <th className="p-3.5">Supplier</th>
                      <th className="p-3.5 text-right">Total INR</th>
                      <th className="p-3.5">Order Status</th>
                      <th className="p-3.5">Payment</th>
                      <th className="p-3.5">ERP Sync</th>
                      <th className="p-3.5 text-right">PDF</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {purchases.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="p-8 text-center text-slate-500">
                          No Purchase Orders issued yet. Convert an Accepted quotation into a Purchase Order.
                        </td>
                      </tr>
                    ) : (
                      purchases.map((po) => (
                        <tr key={po.id}>
                          <td className="p-3.5 font-mono">
                            <p className="font-semibold text-emerald-900">{po.poNumber}</p>
                            <p className="text-[11px] text-slate-500">{po.transactionId}</p>
                          </td>
                          <td className="p-3.5">
                            <p className="font-semibold text-slate-900">{po.supplierName}</p>
                            <p className="text-[11px] text-slate-500">
                              {po.approvedQuantity} {po.unit}
                            </p>
                          </td>
                          <td className="p-3.5 text-right font-mono font-bold tabular-nums">
                            {po.totalAmount.toLocaleString('en-IN')}
                          </td>
                          <td className="p-3.5">
                            <select
                              value={po.status}
                              onChange={(e) =>
                                handleUpdatePO(po, {
                                  status: e.target.value as PurchaseOrderStatus,
                                })
                              }
                              className="px-2 py-1 text-xs bg-white border border-slate-300 rounded"
                            >
                              {[
                                'Issued',
                                'In Transit',
                                'Material Received',
                                'Weighment Verified',
                                'Completed',
                                'Cancelled',
                              ].map((s) => (
                                <option key={s} value={s}>
                                  {s}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="p-3.5">
                            <select
                              value={po.paymentStatus}
                              onChange={(e) =>
                                handleUpdatePO(po, {
                                  paymentStatus: e.target.value as PurchaseOrder['paymentStatus'],
                                })
                              }
                              className="px-2 py-1 text-xs bg-white border border-slate-300 rounded"
                            >
                              {['Pending', 'Partially Paid', 'Paid'].map((s) => (
                                <option key={s} value={s}>
                                  {s}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="p-3.5">
                            <select
                              value={po.erpSyncStatus}
                              onChange={(e) =>
                                handleUpdatePO(po, {
                                  erpSyncStatus: e.target.value as PurchaseOrder['erpSyncStatus'],
                                })
                              }
                              className="px-2 py-1 text-xs font-mono bg-white border border-slate-300 rounded"
                            >
                              {['Pending', 'Queued', 'Synced'].map((s) => (
                                <option key={s} value={s}>
                                  {s}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="p-3.5 text-right">
                            <button
                              type="button"
                              onClick={() => downloadPurchaseOrderPdf(po)}
                              className="text-emerald-900 font-semibold hover:underline"
                            >
                              PO PDF
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'pickups' && (
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-500">
                      <th className="p-3.5">Pickup ID</th>
                      <th className="p-3.5">Supplier &amp; Address</th>
                      <th className="p-3.5">Qty &amp; Date</th>
                      <th className="p-3.5">Assign Vehicle / Driver</th>
                      <th className="p-3.5">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {pickups.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="p-8 text-center text-slate-500">
                          No pickup requests submitted yet.
                        </td>
                      </tr>
                    ) : (
                      pickups.map((pk) => {
                        const pkId = pk.id || '';
                        const cur = vehicleEdits[pkId] || {
                          vehicle: pk.vehicleNumber || '',
                          driver: pk.driverName || '',
                          phone: pk.driverPhone || '',
                        };
                        return (
                          <tr key={pkId}>
                            <td className="p-3.5 font-mono font-semibold text-emerald-900">
                              {pk.pickupCode}
                            </td>
                            <td className="p-3.5 max-w-xs">
                              <p className="font-semibold text-slate-900">{pk.supplierName}</p>
                              <p className="text-slate-500 truncate">{pk.pickupAddress}</p>
                            </td>
                            <td className="p-3.5 font-mono">
                              <p>
                                {pk.availableQuantity} {pk.unit}
                              </p>
                              <p className="text-slate-500">{pk.preferredDate}</p>
                            </td>
                            <td className="p-3.5">
                              <div className="flex gap-1.5">
                                <input
                                  type="text"
                                  placeholder="HR-01-XX-0000"
                                  value={cur.vehicle}
                                  onChange={(e) =>
                                    setVehicleEdits({
                                      ...vehicleEdits,
                                      [pkId]: { ...cur, vehicle: e.target.value },
                                    })
                                  }
                                  className="px-2 py-1 text-xs font-mono border border-slate-300 rounded w-28"
                                />
                                <input
                                  type="text"
                                  placeholder="Driver Name"
                                  value={cur.driver}
                                  onChange={(e) =>
                                    setVehicleEdits({
                                      ...vehicleEdits,
                                      [pkId]: { ...cur, driver: e.target.value },
                                    })
                                  }
                                  className="px-2 py-1 text-xs border border-slate-300 rounded w-28"
                                />
                              </div>
                            </td>
                            <td className="p-3.5">
                              <select
                                value={pk.status}
                                onChange={(e) =>
                                  handleUpdatePickup(pk, e.target.value as PickupStatus)
                                }
                                className="px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
                              >
                                {[
                                  'Requested',
                                  'Scheduled',
                                  'Dispatched',
                                  'Picked Up',
                                  'Delivered',
                                  'Cancelled',
                                ].map((st) => (
                                  <option key={st} value={st}>
                                    {st}
                                  </option>
                                ))}
                              </select>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {(activeTab === 'cms' ||
            activeTab === 'enquiries' ||
            activeTab === 'reports' ||
            activeTab === 'users-erp') && (
            <AdminCmsAndReports
              section={activeTab}
              actorUid={firebaseUser.uid}
              actorEmail={firebaseUser.email || ''}
              actorRole={userProfile?.role || 'super_admin'}
              suppliers={suppliers}
              offers={offers}
              quotations={quotations}
              purchases={purchases}
              enquiries={enquiries}
              certificates={certificates}
              users={users}
              auditLogs={auditLogs}
              onBanner={(msg) => setBanner(msg)}
            />
          )}
        </main>
      </div>
    </div>
  );
};
