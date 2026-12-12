import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  collection,
  doc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  Bell,
  Building2,
  Download,
  FileText,
  HelpCircle,
  LayoutDashboard,
  LogOut,
  PackagePlus,
  PackageSearch,
  Receipt,
  Settings,
  ShieldCheck,
  Truck,
  Upload,
  CheckCircle2,
  XCircle,
  RefreshCw,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { COMPANY_INFO, INDIAN_STATES } from '../../data/siteData';
import { db, handleFirestoreError, OperationType } from '../../lib/firebase';
import {
  createAuditLog,
  createNotification,
  generatePickupCode,
  generateSupplierCode,
  makeDocId,
} from '../../lib/firestoreHelpers';
import { downloadPurchaseOrderPdf, downloadQuotationPdf } from '../../lib/pdfExport';
import { SeoHead } from '../../components/SeoHead';
import { SellWasteForm } from '../../components/SellWasteForm';
import { SupplierTwoFactorGate } from '../../components/SupplierTwoFactorGate';
import { SupplierOfferForm } from './SupplierOfferForm';
import {
  AppNotification,
  MaterialOffer,
  MeasurementUnit,
  PickupRequest,
  PurchaseOrder,
  Quotation,
  SupplierDocumentItem,
} from '../../types';

type SupplierTab =
  | 'overview'
  | 'profile'
  | 'submit-offer'
  | 'offers'
  | 'quotations'
  | 'pickups'
  | 'purchases'
  | 'documents'
  | 'notifications'
  | 'support'
  | 'settings';

const REQUIRED_KYC_TYPES = [
  'GST Certificate',
  'PAN Document',
  'Company Registration Certificate',
  'Authorised Signatory Document',
  'Bank Details / Cancelled Cheque',
];

const COMPANY_TYPES = [
  'Private Limited Company',
  'Public Limited Company',
  'LLP / Partnership',
  'Proprietorship',
  'Telecom Operator / Tower Co.',
  'OEM / Electronics Manufacturer',
  'Enterprise / IT Corporate',
  'PSU / Government Body',
];

export const SupplierPortal: React.FC = () => {
  const {
    firebaseUser,
    userProfile,
    supplierProfile,
    loading,
    signingIn,
    signingOut,
    twoFactorVerified,
    authError,
    authErrorCode,
    isStaff,
    signInWithGoogle,
    signInWithGoogleRedirect,
    signOut,
  } = useAuth();
  const { lang, setLanguage, pick } = useLanguage();

  const [activeTab, setActiveTab] = useState<SupplierTab>('overview');
  const [offers, setOffers] = useState<MaterialOffer[]>([]);
  const [quotations, setQuotations] = useState<Quotation[]>([]);
  const [purchases, setPurchases] = useState<PurchaseOrder[]>([]);
  const [pickups, setPickups] = useState<PickupRequest[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);

  // Offer filters & expanded timeline
  const [offerFilter, setOfferFilter] = useState<string>('All');
  const [expandedOfferId, setExpandedOfferId] = useState<string | null>(null);
  const [actionBanner, setActionBanner] = useState<string | null>(null);

  // Quotation response modal note
  const [responseNotes, setResponseNotes] = useState<Record<string, string>>({});

  // Supplier registration / profile form state
  const [companyName, setCompanyName] = useState('');
  const [companyType, setCompanyType] = useState(COMPANY_TYPES[0]);
  const [gstNumber, setGstNumber] = useState('');
  const [panNumber, setPanNumber] = useState('');
  const [cinNumber, setCinNumber] = useState('');
  const [contactPerson, setContactPerson] = useState('');
  const [designation, setDesignation] = useState('');
  const [mobile, setMobile] = useState('');
  const [email, setEmail] = useState('');
  const [billingAddress, setBillingAddress] = useState('');
  const [pickupLocation, setPickupLocation] = useState('');
  const [stateName, setStateName] = useState('Haryana');
  const [city, setCity] = useState('');
  const [pinCode, setPinCode] = useState('');
  const [bankAccountHolder, setBankAccountHolder] = useState('');
  const [bankName, setBankName] = useState('');
  const [accountNumberLast4, setAccountNumberLast4] = useState('');
  const [ifscCode, setIfscCode] = useState('');
  const [documents, setDocuments] = useState<SupplierDocumentItem[]>([]);
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);

  // Pickup request form
  const [pickupOfferId, setPickupOfferId] = useState('');
  const [pickupAddress, setPickupAddress] = useState('');
  const [pickupQty, setPickupQty] = useState<number>(1);
  const [pickupUnit, setPickupUnit] = useState<MeasurementUnit>('MT');
  const [pickupDate, setPickupDate] = useState(
    new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10)
  );
  const [savingPickup, setSavingPickup] = useState(false);

  // Populate profile form when supplierProfile loads
  useEffect(() => {
    if (supplierProfile) {
      setCompanyName(supplierProfile.companyName || '');
      setCompanyType(supplierProfile.companyType || COMPANY_TYPES[0]);
      setGstNumber(supplierProfile.gstNumber || '');
      setPanNumber(supplierProfile.panNumber || '');
      setCinNumber(supplierProfile.cinNumber || '');
      setContactPerson(supplierProfile.contactPerson || '');
      setDesignation(supplierProfile.designation || '');
      setMobile(supplierProfile.mobile || '');
      setEmail(supplierProfile.email || firebaseUser?.email || '');
      setBillingAddress(supplierProfile.billingAddress || '');
      setPickupLocation(supplierProfile.pickupLocation || '');
      setPickupAddress(supplierProfile.pickupLocation || '');
      setStateName(supplierProfile.state || 'Haryana');
      setCity(supplierProfile.city || '');
      setPinCode(supplierProfile.pinCode || '');
      setBankAccountHolder(supplierProfile.bankAccountHolder || '');
      setBankName(supplierProfile.bankName || '');
      setAccountNumberLast4(supplierProfile.accountNumberLast4 || '');
      setIfscCode(supplierProfile.ifscCode || '');
      setDocuments(supplierProfile.documents || []);
    } else if (firebaseUser) {
      setContactPerson(firebaseUser.displayName || '');
      setEmail(firebaseUser.email || '');
    }
  }, [supplierProfile, firebaseUser]);

  // Attach real-time Firestore listeners ONLY when authenticated AND 2FA verified
  useEffect(() => {
    if (!firebaseUser || !twoFactorVerified) {
      setOffers([]);
      setQuotations([]);
      setPurchases([]);
      setPickups([]);
      setNotifications([]);
      return;
    }
    const uid = firebaseUser.uid;

    const unsubOffers = onSnapshot(
      query(collection(db, 'materialOffers'), where('supplierUid', '==', uid)),
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...(d.data() as MaterialOffer) }));
        list.sort((a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0));
        setOffers(list);
      },
      (err) => console.warn('Material offers listener warning:', err)
    );

    const unsubQuotes = onSnapshot(
      query(
        collection(db, 'quotations'),
        where('supplierUid', '==', uid),
        where('status', 'in', ['Published', 'Accepted', 'Rejected', 'Revision Requested'])
      ),
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Quotation) }));
        list.sort((a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0));
        setQuotations(list);
      },
      (err) => console.warn('Quotations listener warning:', err)
    );

    const unsubPos = onSnapshot(
      query(collection(db, 'purchaseOrders'), where('supplierUid', '==', uid)),
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...(d.data() as PurchaseOrder) }));
        list.sort((a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0));
        setPurchases(list);
      },
      (err) => console.warn('Purchase orders listener warning:', err)
    );

    const unsubPickups = onSnapshot(
      query(collection(db, 'pickupRequests'), where('supplierUid', '==', uid)),
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...(d.data() as PickupRequest) }));
        list.sort((a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0));
        setPickups(list);
      },
      (err) => console.warn('Pickup requests listener warning:', err)
    );

    const unsubNotifs = onSnapshot(
      query(collection(db, 'notifications'), where('recipientUid', '==', uid)),
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...(d.data() as AppNotification) }));
        list.sort((a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0));
        setNotifications(list);
      },
      (err) => console.warn('Notifications listener warning:', err)
    );

    return () => {
      unsubOffers();
      unsubQuotes();
      unsubPos();
      unsubPickups();
      unsubNotifs();
    };
  }, [firebaseUser, twoFactorVerified]);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.isRead).length,
    [notifications]
  );

  // KPI metrics (PRD Section 6.3)
  const kpis = useMemo(() => {
    const pendingOffers = offers.filter(
      (o) => !['Completed', 'Cancelled', 'Rejected'].includes(o.status)
    ).length;
    const acceptedQuotes = quotations.filter((q) => q.status === 'Accepted').length;
    const completedTx = purchases.filter((p) => p.status === 'Completed').length;
    const pendingPayments = purchases
      .filter((p) => p.paymentStatus !== 'Paid' && p.status !== 'Cancelled')
      .reduce((s, p) => s + (p.totalAmount || 0), 0);
    const totalBusinessValue = purchases
      .filter((p) => p.status !== 'Cancelled')
      .reduce((s, p) => s + (p.totalAmount || 0), 0);

    return {
      totalOffers: offers.length,
      pendingOffers,
      quotationsReceived: quotations.length,
      acceptedQuotes,
      materialPickups: pickups.length,
      completedTx,
      pendingPayments,
      totalBusinessValue,
    };
  }, [offers, quotations, purchases, pickups]);

  const handleKycUpload = (docType: string, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!/\.(pdf|jpg|jpeg|png)$/i.test(file.name)) {
      setProfileError('KYC documents must be PDF, JPG, or PNG.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setProfileError('File size must be under 5 MB.');
      return;
    }
    setProfileError(null);
    setDocuments((prev) => {
      const filtered = prev.filter((d) => d.type !== docType);
      return [
        ...filtered,
        {
          type: docType,
          fileName: file.name.slice(0, 100),
          verified: false,
          uploadedAt: new Date().toISOString().slice(0, 10),
        },
      ].slice(0, 10);
    });
    e.target.value = '';
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) return;
    setProfileError(null);

    if (
      companyName.trim().length < 2 ||
      gstNumber.trim().length < 5 ||
      panNumber.trim().length < 5 ||
      contactPerson.trim().length < 2 ||
      mobile.trim().length < 8 ||
      billingAddress.trim().length < 5 ||
      pickupLocation.trim().length < 5 ||
      city.trim().length < 2 ||
      pinCode.trim().length < 4
    ) {
      setProfileError('Please complete all mandatory KYC, address, and contact fields.');
      return;
    }

    setSavingProfile(true);
    const uid = firebaseUser.uid;
    const isNew = !supplierProfile;
    const supplierCode = supplierProfile?.supplierCode || generateSupplierCode();

    try {
      if (isNew) {
        await setDoc(doc(db, 'suppliers', uid), {
          ownerUid: uid,
          supplierCode,
          companyName: companyName.trim().slice(0, 200),
          companyType: companyType.slice(0, 80),
          gstNumber: gstNumber.trim().toUpperCase().slice(0, 20),
          panNumber: panNumber.trim().toUpperCase().slice(0, 15),
          cinNumber: cinNumber.trim().toUpperCase().slice(0, 30),
          contactPerson: contactPerson.trim().slice(0, 120),
          designation: designation.trim().slice(0, 100),
          mobile: mobile.trim().slice(0, 20),
          email: (email || firebaseUser.email || '').trim().slice(0, 200),
          billingAddress: billingAddress.trim().slice(0, 400),
          pickupLocation: pickupLocation.trim().slice(0, 400),
          state: stateName.slice(0, 80),
          city: city.trim().slice(0, 80),
          pinCode: pinCode.trim().slice(0, 10),
          bankAccountHolder: bankAccountHolder.trim().slice(0, 150),
          bankName: bankName.trim().slice(0, 120),
          accountNumberLast4: accountNumberLast4.trim().slice(-4),
          ifscCode: ifscCode.trim().toUpperCase().slice(0, 20),
          documents,
          status: 'pending',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        await createNotification({
          recipientUid: uid,
          recipientRole: 'supplier',
          titleEn: 'Supplier Registration Received',
          titleHi: 'सप्लायर पंजीकरण प्राप्त हुआ',
          messageEn: `Welcome ${companyName}. Your supplier code is ${supplierCode}. Our team will verify your KYC documents shortly.`,
          messageHi: `स्वागत है ${companyName}। आपका सप्लायर कोड ${supplierCode} है। हमारी टीम शीघ्र ही आपके केवाईसी दस्तावेज़ सत्यापित करेगी।`,
          type: 'registration',
          relatedId: uid,
        });

        await createAuditLog({
          actorUid: uid,
          actorEmail: firebaseUser.email || '',
          actorRole: 'supplier',
          action: 'SUPPLIER_REGISTERED',
          entityType: 'suppliers',
          entityId: uid,
          summary: `${companyName} (${supplierCode}) registered from ${city}, ${stateName}`,
          erpSyncStatus: 'Pending',
        });

        setActionBanner(`Supplier registration submitted (${supplierCode}). You can now submit material offers.`);
      } else {
        await updateDoc(doc(db, 'suppliers', uid), {
          companyName: companyName.trim().slice(0, 200),
          companyType: companyType.slice(0, 80),
          gstNumber: gstNumber.trim().toUpperCase().slice(0, 20),
          panNumber: panNumber.trim().toUpperCase().slice(0, 15),
          cinNumber: cinNumber.trim().toUpperCase().slice(0, 30),
          contactPerson: contactPerson.trim().slice(0, 120),
          designation: designation.trim().slice(0, 100),
          mobile: mobile.trim().slice(0, 20),
          email: (email || firebaseUser.email || '').trim().slice(0, 200),
          billingAddress: billingAddress.trim().slice(0, 400),
          pickupLocation: pickupLocation.trim().slice(0, 400),
          state: stateName.slice(0, 80),
          city: city.trim().slice(0, 80),
          pinCode: pinCode.trim().slice(0, 10),
          bankAccountHolder: bankAccountHolder.trim().slice(0, 150),
          bankName: bankName.trim().slice(0, 120),
          accountNumberLast4: accountNumberLast4.trim().slice(-4),
          ifscCode: ifscCode.trim().toUpperCase().slice(0, 20),
          documents,
          updatedAt: serverTimestamp(),
        });
        setActionBanner('Company profile and KYC details updated successfully.');
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `suppliers/${uid}`);
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSubmitDraftOffer = async (offer: MaterialOffer) => {
    if (!offer.id || !firebaseUser) return;
    const nowIso = new Date().toISOString();
    try {
      await updateDoc(doc(db, 'materialOffers', offer.id), {
        status: 'Submitted',
        statusHistory: [
          ...(offer.statusHistory || []),
          {
            status: 'Submitted',
            note: 'Draft finalized and submitted by supplier.',
            by: supplierProfile?.companyName || 'Supplier',
            at: nowIso,
          },
        ].slice(-30),
        updatedAt: serverTimestamp(),
      });
      setActionBanner(`Offer ${offer.offerCode} submitted to AVITAAS procurement.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `materialOffers/${offer.id}`);
    }
  };

  const handleCancelOffer = async (offer: MaterialOffer) => {
    if (!offer.id || !firebaseUser) return;
    const nowIso = new Date().toISOString();
    try {
      await updateDoc(doc(db, 'materialOffers', offer.id), {
        status: 'Cancelled',
        statusHistory: [
          ...(offer.statusHistory || []),
          {
            status: 'Cancelled',
            note: 'Cancelled by supplier from portal.',
            by: supplierProfile?.companyName || 'Supplier',
            at: nowIso,
          },
        ].slice(-30),
        updatedAt: serverTimestamp(),
      });
      setActionBanner(`Offer ${offer.offerCode} cancelled.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `materialOffers/${offer.id}`);
    }
  };

  const handleQuotationResponse = async (
    q: Quotation,
    decision: 'Accepted' | 'Rejected' | 'Revision Requested'
  ) => {
    if (!q.id || !firebaseUser) return;
    const note = (responseNotes[q.id] || '').trim() || `Supplier marked quotation as ${decision}.`;
    const nowIso = new Date().toISOString();
    try {
      await updateDoc(doc(db, 'quotations', q.id), {
        status: decision,
        supplierResponseNote: note.slice(0, 600),
        respondedAt: nowIso,
        updatedAt: serverTimestamp(),
      });

      await createNotification({
        recipientUid: 'admin-desk',
        recipientRole: 'admin',
        titleEn: `Quotation ${q.quotationNumber}: ${decision}`,
        titleHi: `कोटेशन ${q.quotationNumber}: ${decision}`,
        messageEn: `${q.supplierName} responded "${decision}" to ${q.quotationNumber}. Note: ${note}`,
        messageHi: `${q.supplierName} ने कोटेशन ${q.quotationNumber} पर "${decision}" प्रतिक्रिया दी।`,
        type: 'quotation_response',
        relatedId: q.id,
      });

      await createAuditLog({
        actorUid: firebaseUser.uid,
        actorEmail: firebaseUser.email || '',
        actorRole: 'supplier',
        action: `QUOTATION_${decision.toUpperCase().replace(/\s+/g, '_')}`,
        entityType: 'quotations',
        entityId: q.id,
        summary: `${q.quotationNumber} v${q.version} marked ${decision} at ${nowIso}`,
        erpSyncStatus: decision === 'Accepted' ? 'Queued' : 'N/A',
      });

      setActionBanner(`Quotation ${q.quotationNumber} recorded as ${decision} (${new Date(nowIso).toLocaleString()}).`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `quotations/${q.id}`);
    }
  };

  const handleCreatePickup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser || !supplierProfile) return;
    if (pickupAddress.trim().length < 5 || pickupQty <= 0) return;

    setSavingPickup(true);
    const id = makeDocId('PKP');
    const pickupCode = generatePickupCode();
    try {
      const payload: Record<string, unknown> = {
        pickupCode,
        supplierUid: firebaseUser.uid,
        supplierName: supplierProfile.companyName.slice(0, 200),
        pickupAddress: pickupAddress.trim().slice(0, 400),
        state: supplierProfile.state.slice(0, 80),
        city: supplierProfile.city.slice(0, 80),
        availableQuantity: Number(pickupQty),
        unit: pickupUnit,
        preferredDate: pickupDate,
        status: 'Requested',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (pickupOfferId) payload.offerId = pickupOfferId;

      await setDoc(doc(db, 'pickupRequests', id), payload);
      await createNotification({
        recipientUid: firebaseUser.uid,
        recipientRole: 'supplier',
        titleEn: `Pickup Requested: ${pickupCode}`,
        titleHi: `पिकअप अनुरोध दर्ज: ${pickupCode}`,
        messageEn: `Material pickup ${pickupCode} requested for ${pickupDate} (${pickupQty} ${pickupUnit}).`,
        messageHi: `${pickupDate} के लिए सामग्री पिकअप ${pickupCode} (${pickupQty} ${pickupUnit}) अनुरोधित है।`,
        type: 'pickup',
        relatedId: id,
      });
      setActionBanner(`Pickup request ${pickupCode} created successfully.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `pickupRequests/${id}`);
    } finally {
      setSavingPickup(false);
    }
  };

  const handleMarkNotificationRead = async (n: AppNotification) => {
    if (!n.id || n.isRead) return;
    try {
      await updateDoc(doc(db, 'notifications', n.id), { isRead: true });
    } catch (err) {
      console.warn('Mark read failed:', err);
    }
  };

  // -------------------------------------------------------------------------
  // Loading / Sign-In Gate
  // -------------------------------------------------------------------------
  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <p className="text-sm font-medium text-slate-600">Loading AVITAAS Supplier Portal...</p>
      </div>
    );
  }

  if (!firebaseUser) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col">
        <SeoHead
          title="Supplier Portal Login — AVITAAS Recycling Hub"
          description="Secure B2B Supplier Login & Registration for AVITAAS Recycling Hub Private Limited."
        />
        <header className="bg-white border-b border-slate-200 px-6 h-16 flex items-center justify-between">
          <Link to={`/${lang}`} className="inline-flex items-center">
            <img
              src={COMPANY_INFO.logo}
              alt="AVITAAS Recycling Hub"
              className="h-11 w-auto object-contain mix-blend-multiply"
            />
          </Link>
          <div className="flex items-center gap-4 text-sm">
            <Link to={`/${lang}`} className="text-slate-600 hover:text-emerald-900">
              {pick('Back to Website', 'वेबसाइट पर वापस जाएं')}
            </Link>
          </div>
        </header>

        <div className="flex-1 flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border border-slate-200 rounded-xl p-8">
            <p className="text-xs font-semibold text-emerald-800">
              {pick('B2B Procurement Platform', 'बी2बी खरीद प्लेटफॉर्म')}
            </p>
            <h1 className="mt-2 text-2xl font-extrabold text-slate-900">
              {pick('AVITAAS Supplier Portal', 'अवितास सप्लायर पोर्टल')}
            </h1>
            <p className="mt-2.5 text-sm text-slate-600 leading-relaxed">
              {pick(
                'Sign in with your verified Google account to register your company KYC, submit multi-item material offers, review commercial quotations, schedule pickups, and download weighment documents.',
                'अपनी कंपनी केवाईसी पंजीकृत करने, सामग्री ऑफर सबमिट करने, कोटेशन स्वीकार करने और पिकअप ट्रैक करने के लिए अपने सत्यापित Google खाते से साइन इन करें।'
              )}
            </p>

            {authError && (
              <div className="mt-4 p-3.5 text-xs text-red-800 bg-red-50 border border-red-200 rounded-lg space-y-2">
                <p>{authError}</p>
                {authErrorCode === 'auth/unauthorized-domain' && (
                  <a
                    href="https://console.firebase.google.com/project/valid-runner-ck4jk/authentication/settings"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-block font-semibold underline text-red-900 hover:text-red-700"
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
              className="mt-6 w-full flex items-center justify-center gap-3 px-4 py-3 text-sm font-semibold text-white bg-emerald-900 hover:bg-emerald-800 disabled:opacity-60 rounded-lg transition-colors"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>
                {signingIn
                  ? pick('Signing in with Google...', 'Google से साइन इन हो रहा है...')
                  : pick('Continue with Google Account', 'Google खाते से जारी रखें')}
              </span>
            </button>

            {authError && authErrorCode === 'auth/popup-blocked' && (
              <button
                type="button"
                disabled={signingIn}
                onClick={() => void signInWithGoogleRedirect()}
                className="mt-3 w-full px-4 py-2.5 text-xs font-semibold text-emerald-900 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg transition-colors"
              >
                {pick('Pop-up blocked? Sign in via full-page redirect', 'पॉप-अप ब्लॉक है? रीडायरेक्ट से साइन इन करें')}
              </button>
            )}

            <div className="mt-6 pt-5 border-t border-slate-200 text-xs text-slate-500 space-y-1.5">
              <p>· Two-Factor Authentication (2FA) required on every sign-in &amp; after every logout</p>
              <p>· Access-controlled KYC &amp; bank metadata under DPDP safeguards</p>
              <p>· Unique Offer IDs, versioned quotations &amp; downloadable PDFs</p>
              <p>· ERP-ready transaction audit trail</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Factor 2 Gate: Strictly require Two-Factor Authentication on every login & after every logout
  if (!twoFactorVerified) {
    return <SupplierTwoFactorGate />;
  }

  // Sidebar menu (All 11 PRD Supplier Dashboard sections)
  const navItems: { id: SupplierTab; label: string; icon: React.ReactNode; badge?: number }[] = [
    { id: 'overview', label: 'Overview', icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'profile', label: 'My Company Profile', icon: <Building2 className="w-4 h-4" /> },
    { id: 'submit-offer', label: 'Submit Material Offer', icon: <PackagePlus className="w-4 h-4" /> },
    { id: 'offers', label: 'My Material Offers', icon: <PackageSearch className="w-4 h-4" /> },
    { id: 'quotations', label: 'Quotations', icon: <FileText className="w-4 h-4" /> },
    { id: 'pickups', label: 'Pickup Requests', icon: <Truck className="w-4 h-4" /> },
    { id: 'purchases', label: 'Purchase History', icon: <Receipt className="w-4 h-4" /> },
    { id: 'documents', label: 'Documents', icon: <Download className="w-4 h-4" /> },
    {
      id: 'notifications',
      label: 'Notifications',
      icon: <Bell className="w-4 h-4" />,
      badge: unreadCount,
    },
    { id: 'support', label: 'Support', icon: <HelpCircle className="w-4 h-4" /> },
    { id: 'settings', label: 'Account Settings', icon: <Settings className="w-4 h-4" /> },
  ];

  const filteredOffers =
    offerFilter === 'All' ? offers : offers.filter((o) => o.status === offerFilter);

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col lg:flex-row">
      <SeoHead
        title="Supplier Dashboard — AVITAAS Recycling Hub"
        description="Manage material offers, quotations, pickups, and documents on the AVITAAS Supplier Portal."
      />

      {/* Sidebar */}
      <aside className="w-full lg:w-64 bg-slate-950 text-slate-300 shrink-0 flex flex-col border-r border-slate-800">
        <div className="h-16 px-4 flex items-center justify-between border-b border-slate-800">
          <Link to={`/${lang}`} className="inline-flex items-center bg-white rounded-md px-2 py-1">
            <img
              src={COMPANY_INFO.logo}
              alt="AVITAAS Recycling Hub"
              className="h-8 w-auto object-contain"
            />
          </Link>
          <span className="text-[11px] font-mono text-emerald-400">SUPPLIER</span>
        </div>

        <nav className="flex-1 p-3 space-y-0.5 overflow-x-auto lg:overflow-y-auto flex lg:block gap-1">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setActiveTab(item.id);
                setActionBanner(null);
              }}
              className={`w-full flex items-center justify-between gap-2.5 px-3 py-2.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                activeTab === item.id
                  ? 'bg-emerald-900 text-white'
                  : 'text-slate-300 hover:bg-slate-900 hover:text-white'
              }`}
            >
              <span className="inline-flex items-center gap-2.5">
                {item.icon}
                <span>{item.label}</span>
              </span>
              {item.badge ? (
                <span className="font-mono text-[11px] font-bold text-emerald-300">
                  {item.badge}
                </span>
              ) : null}
            </button>
          ))}
        </nav>

        <div className="p-4 border-t border-slate-800 space-y-2">
          {isStaff && (
            <Link
              to="/admin"
              className="block w-full text-center px-3 py-2 text-xs font-semibold text-emerald-950 bg-emerald-300 hover:bg-emerald-200 rounded-lg transition-colors"
            >
              Switch to Admin Console
            </Link>
          )}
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

      {/* Workspace Main Viewport */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Contextual Bar */}
        <header className="h-16 bg-white border-b border-slate-200 px-6 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs text-slate-500 truncate">
              Supplier Portal /{' '}
              <span className="text-slate-900 font-semibold">
                {navItems.find((n) => n.id === activeTab)?.label}
              </span>
            </p>
            <p className="text-xs font-mono text-emerald-900 truncate">
              {supplierProfile
                ? `${supplierProfile.companyName} · ${supplierProfile.supplierCode} · Status: ${supplierProfile.status.toUpperCase()}`
                : 'Complete Company Registration to submit material offers'}
            </p>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            {supplierProfile && (
              <button
                type="button"
                onClick={() => setActiveTab('submit-offer')}
                className="px-4 py-2 text-xs font-semibold text-white bg-emerald-900 hover:bg-emerald-800 rounded-lg whitespace-nowrap"
              >
                New Material Offer
              </button>
            )}
          </div>
        </header>

        <main className="flex-1 p-6 max-w-6xl w-full mx-auto space-y-6">
          {actionBanner && (
            <div className="p-3.5 text-sm text-emerald-950 bg-emerald-50 border border-emerald-200 rounded-lg flex items-center justify-between gap-3">
              <span>{actionBanner}</span>
              <button
                type="button"
                onClick={() => setActionBanner(null)}
                className="text-xs font-semibold text-emerald-900 hover:underline"
              >
                Dismiss
              </button>
            </div>
          )}

          {/* Onboarding prompt if supplier hasn't registered KYC profile yet */}
          {!supplierProfile && activeTab !== 'profile' && activeTab !== 'settings' && (
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-sm font-bold text-amber-950">
                  Complete Supplier Company Registration
                </h2>
                <p className="mt-1 text-xs text-amber-900">
                  Register your GSTIN, PAN, billing address, pickup location, and KYC documents to unlock Material Offer submissions and quotations.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('profile')}
                className="px-4 py-2 text-xs font-semibold text-white bg-emerald-900 hover:bg-emerald-800 rounded-lg whitespace-nowrap shrink-0"
              >
                Register Company Now
              </button>
            </div>
          )}

          {/* 1. OVERVIEW */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  { label: 'Total Material Offers', val: kpis.totalOffers },
                  { label: 'Pending Offers', val: kpis.pendingOffers },
                  { label: 'Quotations Received', val: kpis.quotationsReceived },
                  { label: 'Accepted Quotations', val: kpis.acceptedQuotes },
                  { label: 'Material Pickups', val: kpis.materialPickups },
                  { label: 'Completed Transactions', val: kpis.completedTx },
                  {
                    label: 'Pending Payments',
                    val: `INR ${kpis.pendingPayments.toLocaleString('en-IN')}`,
                  },
                  {
                    label: 'Total Business Value',
                    val: `INR ${kpis.totalBusinessValue.toLocaleString('en-IN')}`,
                  },
                ].map((stat) => (
                  <div key={stat.label} className="bg-white border border-slate-200 rounded-xl p-5">
                    <p className="text-xs text-slate-500">{stat.label}</p>
                    <p className="mt-2 text-2xl font-bold font-mono tabular-nums text-slate-900">
                      {stat.val}
                    </p>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-white border border-slate-200 rounded-xl p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="text-sm font-bold text-slate-900">Recent Material Offers</h2>
                    <button
                      type="button"
                      onClick={() => setActiveTab('offers')}
                      className="text-xs font-semibold text-emerald-900 hover:underline"
                    >
                      View All
                    </button>
                  </div>
                  {offers.length === 0 ? (
                    <p className="text-xs text-slate-500 py-6">
                      No material offers submitted yet. Submit your first scrap offer to begin.
                    </p>
                  ) : (
                    <div className="divide-y divide-slate-100">
                      {offers.slice(0, 5).map((off) => (
                        <div key={off.id} className="py-3 flex items-center justify-between gap-3">
                          <div className="min-w-0">
                            <p className="text-xs font-mono font-semibold text-slate-900">
                              {off.offerCode}
                            </p>
                            <p className="text-xs text-slate-600 truncate">
                              {off.category} · {off.totalQuantity} {off.unit}
                            </p>
                          </div>
                          <span className="text-xs font-semibold text-emerald-900 whitespace-nowrap">
                            {off.status}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="bg-white border border-slate-200 rounded-xl p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="text-sm font-bold text-slate-900">Recent Quotations</h2>
                    <button
                      type="button"
                      onClick={() => setActiveTab('quotations')}
                      className="text-xs font-semibold text-emerald-900 hover:underline"
                    >
                      View All
                    </button>
                  </div>
                  {quotations.length === 0 ? (
                    <p className="text-xs text-slate-500 py-6">
                      Commercial quotations issued by AVITAAS will appear here.
                    </p>
                  ) : (
                    <div className="divide-y divide-slate-100">
                      {quotations.slice(0, 5).map((qt) => (
                        <div key={qt.id} className="py-3 flex items-center justify-between gap-3">
                          <div className="min-w-0">
                            <p className="text-xs font-mono font-semibold text-slate-900">
                              {qt.quotationNumber} (v{qt.version})
                            </p>
                            <p className="text-xs text-slate-600 font-mono">
                              INR {qt.totalAmount.toLocaleString('en-IN')} · Valid thru {qt.validUntil}
                            </p>
                          </div>
                          <span className="text-xs font-semibold text-slate-800 whitespace-nowrap">
                            {qt.status}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* 2. MY COMPANY PROFILE & REGISTRATION */}
          {activeTab === 'profile' && (
            <form onSubmit={handleSaveProfile} className="space-y-6">
              {profileError && (
                <div className="p-3.5 text-sm text-red-800 bg-red-50 border border-red-200 rounded-lg">
                  {profileError}
                </div>
              )}

              <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200">
                  <div>
                    <h2 className="text-base font-bold text-slate-900">
                      Company &amp; Statutory Registration (KYC)
                    </h2>
                    <p className="text-xs text-slate-500">
                      Required for GST billing, CPCB Form-6 compliance, and supplier approval.
                    </p>
                  </div>
                  {supplierProfile && (
                    <div className="text-xs font-mono text-slate-700">
                      Code: <strong>{supplierProfile.supplierCode}</strong> · Status:{' '}
                      <strong className="uppercase text-emerald-900">
                        {supplierProfile.status}
                      </strong>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  <div className="lg:col-span-2">
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Company Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={companyName}
                      onChange={(e) => setCompanyName(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Company Type *
                    </label>
                    <select
                      value={companyType}
                      onChange={(e) => setCompanyType(e.target.value)}
                      className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                    >
                      {COMPANY_TYPES.map((ct) => (
                        <option key={ct} value={ct}>
                          {ct}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      GST Number *
                    </label>
                    <input
                      type="text"
                      required
                      value={gstNumber}
                      onChange={(e) => setGstNumber(e.target.value)}
                      placeholder="06AABCU9603R1ZM"
                      className="w-full px-3 py-2 text-sm font-mono uppercase border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      PAN Number *
                    </label>
                    <input
                      type="text"
                      required
                      value={panNumber}
                      onChange={(e) => setPanNumber(e.target.value)}
                      placeholder="AABCU9603R"
                      className="w-full px-3 py-2 text-sm font-mono uppercase border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      CIN (where applicable)
                    </label>
                    <input
                      type="text"
                      value={cinNumber}
                      onChange={(e) => setCinNumber(e.target.value)}
                      placeholder="U37100HR2024PTC..."
                      className="w-full px-3 py-2 text-sm font-mono uppercase border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Contact Person *
                    </label>
                    <input
                      type="text"
                      required
                      value={contactPerson}
                      onChange={(e) => setContactPerson(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Designation
                    </label>
                    <input
                      type="text"
                      value={designation}
                      onChange={(e) => setDesignation(e.target.value)}
                      placeholder="Procurement / EHS Head"
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Mobile Number *
                    </label>
                    <input
                      type="tel"
                      required
                      value={mobile}
                      onChange={(e) => setMobile(e.target.value)}
                      placeholder="+91 98XXX XXXXX"
                      className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Email Address *
                    </label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      State *
                    </label>
                    <select
                      value={stateName}
                      onChange={(e) => setStateName(e.target.value)}
                      className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                    >
                      {INDIAN_STATES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        City *
                      </label>
                      <input
                        type="text"
                        required
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        PIN Code *
                      </label>
                      <input
                        type="text"
                        required
                        value={pinCode}
                        onChange={(e) => setPinCode(e.target.value)}
                        className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                      />
                    </div>
                  </div>
                  <div className="md:col-span-2 lg:col-span-3">
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Billing Address *
                    </label>
                    <input
                      type="text"
                      required
                      value={billingAddress}
                      onChange={(e) => setBillingAddress(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div className="md:col-span-2 lg:col-span-3">
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Default Material Pickup Location *
                    </label>
                    <input
                      type="text"
                      required
                      value={pickupLocation}
                      onChange={(e) => setPickupLocation(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>
                </div>
              </div>

              {/* Bank Reference Details */}
              <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                <h2 className="text-base font-bold text-slate-900">
                  Bank Settlement Reference (Access-Controlled)
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Account Holder Name
                    </label>
                    <input
                      type="text"
                      value={bankAccountHolder}
                      onChange={(e) => setBankAccountHolder(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Bank Name
                    </label>
                    <input
                      type="text"
                      value={bankName}
                      onChange={(e) => setBankName(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Account Last 4 Digits
                    </label>
                    <input
                      type="text"
                      maxLength={4}
                      value={accountNumberLast4}
                      onChange={(e) => setAccountNumberLast4(e.target.value)}
                      placeholder="4821"
                      className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      IFSC Code
                    </label>
                    <input
                      type="text"
                      value={ifscCode}
                      onChange={(e) => setIfscCode(e.target.value)}
                      placeholder="HDFC0001234"
                      className="w-full px-3 py-2 text-sm font-mono uppercase border border-slate-300 rounded-lg"
                    />
                  </div>
                </div>
              </div>

              {/* KYC Document Register */}
              <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                <h2 className="text-base font-bold text-slate-900">KYC Compliance Documents</h2>
                <div className="divide-y divide-slate-200">
                  {REQUIRED_KYC_TYPES.map((docType) => {
                    const existing = documents.find((d) => d.type === docType);
                    return (
                      <div
                        key={docType}
                        className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div>
                          <p className="text-sm font-medium text-slate-900">{docType}</p>
                          <p className="text-xs text-slate-500">
                            {existing
                              ? `${existing.fileName} · Uploaded ${existing.uploadedAt} · ${
                                  existing.verified ? 'Verified by AVITAAS' : 'Pending Verification'
                                }`
                              : 'Not uploaded yet (PDF, JPG, PNG max 5MB)'}
                          </p>
                        </div>
                        <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-emerald-900 border border-emerald-900/30 hover:bg-emerald-50 rounded-lg cursor-pointer whitespace-nowrap shrink-0">
                          <Upload className="w-3.5 h-3.5" />
                          <span>{existing ? 'Replace File' : 'Upload File'}</span>
                          <input
                            type="file"
                            className="hidden"
                            onChange={(e) => handleKycUpload(docType, e)}
                          />
                        </label>
                      </div>
                    );
                  })}
                </div>

                <div className="pt-4 border-t border-slate-200 flex justify-end">
                  <button
                    type="submit"
                    disabled={savingProfile}
                    className="px-6 py-2.5 text-sm font-semibold text-white bg-emerald-900 hover:bg-emerald-800 disabled:opacity-60 rounded-lg"
                  >
                    {savingProfile
                      ? 'Saving...'
                      : supplierProfile
                      ? 'Update Company Profile'
                      : 'Complete Supplier Registration'}
                  </button>
                </div>
              </div>
            </form>
          )}

          {/* 3. SUBMIT MATERIAL OFFER */}
          {activeTab === 'submit-offer' && (
            supplierProfile ? (
              <SupplierOfferForm
                supplier={supplierProfile}
                userEmail={firebaseUser.email || ''}
                onSuccess={() => {
                  setActionBanner('Material offer saved successfully with unique Offer ID.');
                  setActiveTab('offers');
                }}
              />
            ) : (
              <div className="bg-white border border-slate-200 rounded-xl p-8 text-center">
                <p className="text-sm text-slate-600">
                  Please register your Company Profile first before submitting a material offer.
                </p>
                <button
                  type="button"
                  onClick={() => setActiveTab('profile')}
                  className="mt-4 px-5 py-2.5 text-sm font-semibold text-white bg-emerald-900 rounded-lg"
                >
                  Go to Company Registration
                </button>
              </div>
            )
          )}

          {/* 4. MY MATERIAL OFFERS & STATUS HISTORY */}
          {activeTab === 'offers' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap gap-1.5">
                  {['All', 'Draft', 'Submitted', 'Under Review', 'Quotation Sent', 'Approved', 'Completed'].map(
                    (st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setOfferFilter(st)}
                        className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors ${
                          offerFilter === st
                            ? 'bg-emerald-900 text-white border-emerald-900'
                            : 'bg-white text-slate-700 border-slate-200'
                        }`}
                      >
                        {st}
                      </button>
                    )
                  )}
                </div>
              </div>

              {filteredOffers.length === 0 ? (
                <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
                  <p className="text-sm text-slate-600">No material offers match this filter.</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {filteredOffers.map((off) => (
                    <div
                      key={off.id}
                      className="bg-white border border-slate-200 rounded-xl p-5 space-y-4"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2 text-xs text-slate-500">
                            <span className="font-mono font-bold text-emerald-900">
                              {off.offerCode}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>Available {off.availableDate}</span>
                            <span aria-hidden="true">·</span>
                            <span className="font-semibold text-slate-900">{off.status}</span>
                          </div>
                          <h3 className="mt-1 text-base font-bold text-slate-900">
                            {off.category} — {off.totalQuantity} {off.unit}
                          </h3>
                          <p className="mt-1 text-xs text-slate-600">{off.description}</p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          {off.status === 'Draft' && (
                            <button
                              type="button"
                              onClick={() => handleSubmitDraftOffer(off)}
                              className="px-3.5 py-1.5 text-xs font-semibold text-white bg-emerald-900 hover:bg-emerald-800 rounded-lg"
                            >
                              Submit Now
                            </button>
                          )}
                          {!['Completed', 'Cancelled', 'Rejected'].includes(off.status) && (
                            <button
                              type="button"
                              onClick={() => handleCancelOffer(off)}
                              className="px-3 py-1.5 text-xs font-medium text-red-700 border border-red-200 hover:bg-red-50 rounded-lg"
                            >
                              Cancel
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedOfferId(expandedOfferId === off.id ? null : off.id || null)
                            }
                            className="px-3 py-1.5 text-xs font-semibold text-slate-700 border border-slate-200 hover:bg-slate-50 rounded-lg"
                          >
                            {expandedOfferId === off.id ? 'Hide Timeline' : 'Status History'}
                          </button>
                        </div>
                      </div>

                      {expandedOfferId === off.id && (
                        <div className="pt-4 border-t border-slate-200 space-y-3">
                          <p className="text-xs font-semibold text-slate-700">
                            Offer Status History &amp; Audit Trail
                          </p>
                          <div className="space-y-2">
                            {(off.statusHistory || []).map((entry, idx) => (
                              <div
                                key={idx}
                                className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-xs bg-slate-50 p-3 rounded-lg border border-slate-200"
                              >
                                <div>
                                  <span className="font-semibold text-emerald-900">
                                    {entry.status}
                                  </span>
                                  <span className="mx-2 text-slate-400">·</span>
                                  <span className="text-slate-700">{entry.note}</span>
                                </div>
                                <span className="font-mono text-slate-500">
                                  {entry.by} · {new Date(entry.at).toLocaleString('en-IN')}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* 5. QUOTATIONS */}
          {activeTab === 'quotations' && (
            <div className="space-y-4">
              {quotations.length === 0 ? (
                <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
                  <p className="text-sm text-slate-600">
                    No commercial quotations published yet. Once AVITAAS reviews your material offer, your quotation will appear here.
                  </p>
                </div>
              ) : (
                quotations.map((q) => (
                  <div key={q.id} className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200">
                      <div>
                        <p className="text-xs font-mono text-emerald-900">
                          {q.quotationNumber} · Version {q.version} · Offer {q.offerCode}
                        </p>
                        <h3 className="mt-1 text-lg font-bold text-slate-900 font-mono tabular-nums">
                          INR {q.totalAmount.toLocaleString('en-IN')}
                        </h3>
                        <p className="text-xs text-slate-500">
                          Valid Until: {q.validUntil} · Status: <strong>{q.status}</strong>
                          {q.respondedAt ? ` · Responded ${new Date(q.respondedAt).toLocaleString('en-IN')}` : ''}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => downloadQuotationPdf(q)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-emerald-900 border border-emerald-900/30 hover:bg-emerald-50 rounded-lg whitespace-nowrap"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Download Quotation PDF</span>
                      </button>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="border-b border-slate-200 text-slate-500">
                            <th className="py-2 pr-4">Material</th>
                            <th className="py-2 pr-4 text-right">Qty</th>
                            <th className="py-2 pr-4">Unit</th>
                            <th className="py-2 pr-4 text-right">Rate (INR)</th>
                            <th className="py-2 text-right">Amount (INR)</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 font-mono tabular-nums">
                          {q.items.map((it, idx) => (
                            <tr key={idx}>
                              <td className="py-2 pr-4 font-sans text-slate-800">{it.material}</td>
                              <td className="py-2 pr-4 text-right">{it.quantity}</td>
                              <td className="py-2 pr-4 font-sans">{it.unit}</td>
                              <td className="py-2 pr-4 text-right">
                                {it.rate.toLocaleString('en-IN')}
                              </td>
                              <td className="py-2 text-right">
                                {it.amount.toLocaleString('en-IN')}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    <div className="flex flex-wrap gap-6 text-xs text-slate-600 pt-2 border-t border-slate-100 font-mono">
                      <span>Subtotal: INR {q.subtotal.toLocaleString('en-IN')}</span>
                      <span>Transport: INR {q.transportCharges.toLocaleString('en-IN')}</span>
                      <span>
                        Tax ({q.taxPercent}%): INR {q.taxAmount.toLocaleString('en-IN')}
                      </span>
                    </div>

                    <p className="text-xs text-slate-500">{q.terms}</p>

                    {q.status === 'Published' && q.id && (
                      <div className="pt-4 border-t border-slate-200 space-y-3">
                        <input
                          type="text"
                          value={responseNotes[q.id] || ''}
                          onChange={(e) =>
                            setResponseNotes({ ...responseNotes, [q.id!]: e.target.value })
                          }
                          placeholder="Optional remarks or price revision request note..."
                          className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                        />
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => handleQuotationResponse(q, 'Accepted')}
                            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-emerald-900 hover:bg-emerald-800 rounded-lg"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Accept Quotation</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleQuotationResponse(q, 'Revision Requested')}
                            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-amber-900 bg-amber-50 border border-amber-300 hover:bg-amber-100 rounded-lg"
                          >
                            <RefreshCw className="w-3.5 h-3.5" />
                            <span>Request Price Revision</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleQuotationResponse(q, 'Rejected')}
                            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-red-800 bg-red-50 border border-red-200 hover:bg-red-100 rounded-lg"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            <span>Reject</span>
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          )}

          {/* 6. PICKUP REQUESTS */}
          {activeTab === 'pickups' && (
            <div className="space-y-6">
              {supplierProfile && (
                <form
                  onSubmit={handleCreatePickup}
                  className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
                >
                  <h2 className="text-base font-bold text-slate-900">Request Material Pickup</h2>
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <div className="md:col-span-2">
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Pickup Address *
                      </label>
                      <input
                        type="text"
                        required
                        value={pickupAddress}
                        onChange={(e) => setPickupAddress(e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Linked Offer (Optional)
                      </label>
                      <select
                        value={pickupOfferId}
                        onChange={(e) => setPickupOfferId(e.target.value)}
                        className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                      >
                        <option value="">General Pickup</option>
                        {offers.map((o) => (
                          <option key={o.id} value={o.id}>
                            {o.offerCode} ({o.category})
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Preferred Date *
                      </label>
                      <input
                        type="date"
                        required
                        value={pickupDate}
                        onChange={(e) => setPickupDate(e.target.value)}
                        className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        Available Quantity *
                      </label>
                      <input
                        type="number"
                        min={0.1}
                        step="any"
                        required
                        value={pickupQty}
                        onChange={(e) => setPickupQty(Number(e.target.value))}
                        className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Unit</label>
                      <select
                        value={pickupUnit}
                        onChange={(e) => setPickupUnit(e.target.value as MeasurementUnit)}
                        className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                      >
                        {['MT', 'KG', 'Pieces', 'Lots', 'Units'].map((u) => (
                          <option key={u} value={u}>
                            {u}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="md:col-span-2 flex items-end justify-end">
                      <button
                        type="submit"
                        disabled={savingPickup}
                        className="px-5 py-2.5 text-sm font-semibold text-white bg-emerald-900 hover:bg-emerald-800 rounded-lg"
                      >
                        {savingPickup ? 'Scheduling...' : 'Submit Pickup Request'}
                      </button>
                    </div>
                  </div>
                </form>
              )}

              <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-slate-500">
                        <th className="p-3.5">Pickup ID</th>
                        <th className="p-3.5">Address</th>
                        <th className="p-3.5 text-right">Quantity</th>
                        <th className="p-3.5">Preferred Date</th>
                        <th className="p-3.5">Assigned Vehicle</th>
                        <th className="p-3.5">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {pickups.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="p-8 text-center text-slate-500">
                            No pickup requests submitted yet.
                          </td>
                        </tr>
                      ) : (
                        pickups.map((pk) => (
                          <tr key={pk.id}>
                            <td className="p-3.5 font-mono font-semibold text-emerald-900">
                              {pk.pickupCode}
                            </td>
                            <td className="p-3.5 text-slate-700 max-w-xs truncate">
                              {pk.pickupAddress}
                            </td>
                            <td className="p-3.5 text-right font-mono tabular-nums">
                              {pk.availableQuantity} {pk.unit}
                            </td>
                            <td className="p-3.5 font-mono">{pk.preferredDate}</td>
                            <td className="p-3.5 text-slate-600">
                              {pk.vehicleNumber
                                ? `${pk.vehicleNumber} (${pk.driverName || 'Driver'} ${pk.driverPhone || ''})`
                                : 'Awaiting dispatch assignment'}
                            </td>
                            <td className="p-3.5 font-semibold text-slate-900">{pk.status}</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* 7. PURCHASE HISTORY */}
          {activeTab === 'purchases' && (
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-500">
                      <th className="p-3.5">PO / Transaction ID</th>
                      <th className="p-3.5">Material</th>
                      <th className="p-3.5 text-right">Qty</th>
                      <th className="p-3.5 text-right">Total (INR)</th>
                      <th className="p-3.5">Weighment</th>
                      <th className="p-3.5">Payment</th>
                      <th className="p-3.5">Status</th>
                      <th className="p-3.5 text-right">PDF</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {purchases.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="p-8 text-center text-slate-500">
                          No purchase orders issued yet. Accepted quotations are converted into Purchase Orders by AVITAAS.
                        </td>
                      </tr>
                    ) : (
                      purchases.map((po) => (
                        <tr key={po.id}>
                          <td className="p-3.5 font-mono">
                            <p className="font-semibold text-emerald-900">{po.poNumber}</p>
                            <p className="text-[11px] text-slate-500">{po.transactionId}</p>
                          </td>
                          <td className="p-3.5 text-slate-700 max-w-xs truncate">
                            {po.materialDescription}
                          </td>
                          <td className="p-3.5 text-right font-mono tabular-nums">
                            {po.approvedQuantity} {po.unit}
                          </td>
                          <td className="p-3.5 text-right font-mono tabular-nums font-semibold">
                            {po.totalAmount.toLocaleString('en-IN')}
                          </td>
                          <td className="p-3.5 font-mono text-slate-600">
                            {po.weighmentSlipNo
                              ? `${po.weighmentSlipNo} (${po.weighmentNetKg || 0} KG)`
                              : 'Pending'}
                          </td>
                          <td className="p-3.5">
                            <p className="font-semibold text-slate-800">{po.paymentStatus}</p>
                            {po.paymentAdviceRef && (
                              <p className="text-[11px] font-mono text-slate-500">
                                {po.paymentAdviceRef}
                              </p>
                            )}
                          </td>
                          <td className="p-3.5 font-semibold text-slate-900">{po.status}</td>
                          <td className="p-3.5 text-right">
                            <button
                              type="button"
                              onClick={() => downloadPurchaseOrderPdf(po)}
                              className="inline-flex items-center gap-1 text-emerald-900 hover:underline font-semibold"
                            >
                              <Download className="w-3.5 h-3.5" />
                              <span>PO PDF</span>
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

          {/* 8. SUPPLIER DOCUMENTS */}
          {activeTab === 'documents' && (
            <div className="space-y-6">
              <div className="bg-white border border-slate-200 rounded-xl p-6">
                <h2 className="text-base font-bold text-slate-900">
                  Permitted Transaction Documents
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  All downloads are strictly scoped to your supplier account ({supplierProfile?.supplierCode || firebaseUser.uid}).
                </p>

                <div className="mt-5 divide-y divide-slate-200">
                  {quotations.map((q) => (
                    <div key={`doc-q-${q.id}`} className="py-3 flex items-center justify-between gap-4">
                      <div>
                        <p className="text-sm font-semibold text-slate-900">
                          Quotation {q.quotationNumber} (v{q.version})
                        </p>
                        <p className="text-xs text-slate-500">
                          Offer {q.offerCode} · Status: {q.status}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => downloadQuotationPdf(q)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-emerald-900 border border-emerald-900/30 rounded-lg hover:bg-emerald-50"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Download PDF</span>
                      </button>
                    </div>
                  ))}

                  {purchases.map((po) => (
                    <div key={`doc-po-${po.id}`} className="py-3 flex items-center justify-between gap-4">
                      <div>
                        <p className="text-sm font-semibold text-slate-900">
                          Purchase Order &amp; Weighment Summary — {po.poNumber}
                        </p>
                        <p className="text-xs text-slate-500">
                          Txn {po.transactionId} · Payment: {po.paymentStatus}{' '}
                          {po.paymentAdviceRef ? `(${po.paymentAdviceRef})` : ''}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => downloadPurchaseOrderPdf(po)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-emerald-900 border border-emerald-900/30 rounded-lg hover:bg-emerald-50"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Download PDF</span>
                      </button>
                    </div>
                  ))}

                  {quotations.length === 0 && purchases.length === 0 && (
                    <p className="py-6 text-xs text-slate-500">
                      Quotations, Purchase Orders, Weighment Slips, and Payment Advices will appear here as your transactions progress.
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* 9. NOTIFICATIONS */}
          {activeTab === 'notifications' && (
            <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-200">
              {notifications.length === 0 ? (
                <p className="p-8 text-center text-xs text-slate-500">
                  No notifications yet.
                </p>
              ) : (
                notifications.map((n) => (
                  <div
                    key={n.id}
                    className={`p-5 flex items-start justify-between gap-4 ${
                      n.isRead ? 'bg-white' : 'bg-emerald-50/40'
                    }`}
                  >
                    <div>
                      <p className="text-sm font-bold text-slate-900">
                        {pick(n.titleEn, n.titleHi)}
                      </p>
                      <p className="mt-1 text-xs text-slate-600">
                        {pick(n.messageEn, n.messageHi)}
                      </p>
                    </div>
                    {!n.isRead && (
                      <button
                        type="button"
                        onClick={() => handleMarkNotificationRead(n)}
                        className="text-xs font-semibold text-emerald-900 hover:underline whitespace-nowrap"
                      >
                        Mark Read
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>
          )}

          {/* 10. SUPPORT */}
          {activeTab === 'support' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-3 text-sm">
                <h2 className="text-base font-bold text-slate-900">Supplier Support Desk</h2>
                <p className="text-xs text-slate-600">
                  Need assistance with KYC approval, weighment reconciliation, or pickup scheduling? Reach our Ambala procurement office:
                </p>
                <p>
                  <a
                    href={`tel:${COMPANY_INFO.phoneTel}`}
                    className="font-mono text-xs text-slate-900 hover:text-emerald-800"
                  >
                    {COMPANY_INFO.phone}
                  </a>
                </p>
                <p>
                  <a
                    href={`mailto:${COMPANY_INFO.email}`}
                    className="font-mono text-xs text-slate-900 hover:text-emerald-800"
                  >
                    {COMPANY_INFO.email}
                  </a>
                </p>
                <p className="text-xs text-slate-500">{COMPANY_INFO.addressEn}</p>
              </div>
              <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6">
                <h2 className="text-base font-bold text-slate-900 mb-4">Raise Support Enquiry</h2>
                <SellWasteForm enquiryType="contact" compact />
              </div>
            </div>
          )}

          {/* 11. ACCOUNT SETTINGS */}
          {activeTab === 'settings' && (
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-6 max-w-2xl">
              <div>
                <h2 className="text-base font-bold text-slate-900">Account Settings</h2>
                <p className="text-xs text-slate-500">
                  Signed in securely via verified Google authentication.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs border-y border-slate-200 py-5">
                <div>
                  <p className="text-slate-500">Account Name</p>
                  <p className="mt-1 font-semibold text-slate-900">
                    {userProfile?.displayName || firebaseUser.displayName}
                  </p>
                </div>
                <div>
                  <p className="text-slate-500">Email</p>
                  <p className="mt-1 font-mono text-slate-900">{firebaseUser.email}</p>
                </div>
                <div>
                  <p className="text-slate-500">Assigned Role</p>
                  <p className="mt-1 font-mono uppercase text-emerald-900">
                    {userProfile?.role || 'supplier'}
                  </p>
                </div>
                <div>
                  <p className="text-slate-500">Display Language</p>
                  <div className="mt-1.5 flex gap-2">
                    <button
                      type="button"
                      onClick={() => setLanguage('en')}
                      className={`px-3 py-1 text-xs font-semibold rounded border ${
                        lang === 'en'
                          ? 'bg-emerald-900 text-white border-emerald-900'
                          : 'border-slate-300 text-slate-700'
                      }`}
                    >
                      English
                    </button>
                    <button
                      type="button"
                      onClick={() => setLanguage('hi')}
                      className={`px-3 py-1 text-xs font-semibold rounded border ${
                        lang === 'hi'
                          ? 'bg-emerald-900 text-white border-emerald-900'
                          : 'border-slate-300 text-slate-700'
                      }`}
                    >
                      हिन्दी
                    </button>
                  </div>
                </div>
              </div>
              <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-lg text-xs text-emerald-950 flex items-center gap-2.5">
                <ShieldCheck className="w-4 h-4 text-emerald-800 shrink-0" />
                <span>
                  Two-Factor Authentication (2FA) is active for this session and will be required again after you sign out.
                </span>
              </div>
              <button
                type="button"
                disabled={signingOut}
                onClick={() => void signOut()}
                className="px-4 py-2 text-xs font-semibold text-red-800 border border-red-200 hover:bg-red-50 disabled:opacity-60 rounded-lg"
              >
                {signingOut ? 'Signing Out...' : 'Sign Out of Supplier Portal'}
              </button>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};
