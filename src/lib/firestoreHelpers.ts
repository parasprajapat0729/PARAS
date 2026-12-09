import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import { Language } from '../types';

export function makeDocId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8).toUpperCase();
  return `${prefix}-${Date.now().toString(36).toUpperCase()}-${rand}`;
}

export function generateSupplierCode(): string {
  const yr = new Date().getFullYear();
  const seq = String(Math.floor(1000 + Math.random() * 9000));
  return `AV-SUP-${yr}-${seq}`;
}

export function generateOfferCode(): string {
  const yr = new Date().getFullYear();
  const seq = String(Math.floor(10000 + Math.random() * 90000));
  return `AV-SUP-${yr}-${seq}`;
}

export function generateQuotationNumber(): string {
  const yr = new Date().getFullYear();
  const seq = String(Math.floor(1000 + Math.random() * 9000));
  return `AV-QT-${yr}-${seq}`;
}

export function generatePoNumber(): string {
  const yr = new Date().getFullYear();
  const seq = String(Math.floor(1000 + Math.random() * 9000));
  return `AV-PO-${yr}-${seq}`;
}

export function generateTransactionId(): string {
  const yr = new Date().getFullYear();
  const seq = String(Math.floor(10000 + Math.random() * 90000));
  return `AV-TXN-${yr}-${seq}`;
}

export function generatePickupCode(): string {
  const yr = new Date().getFullYear();
  const seq = String(Math.floor(1000 + Math.random() * 9000));
  return `AV-PKP-${yr}-${seq}`;
}

export async function createAuditLog(params: {
  actorUid: string;
  actorEmail: string;
  actorRole: string;
  action: string;
  entityType: string;
  entityId: string;
  summary: string;
  erpSyncStatus?: 'Pending' | 'Queued' | 'Synced' | 'N/A';
}) {
  const id = makeDocId('LOG');
  const path = `auditLogs/${id}`;
  try {
    await setDoc(doc(db, 'auditLogs', id), {
      actorUid: params.actorUid,
      actorEmail: params.actorEmail.slice(0, 200),
      actorRole: params.actorRole.slice(0, 50),
      action: params.action.slice(0, 120),
      entityType: params.entityType.slice(0, 60),
      entityId: params.entityId.slice(0, 128),
      summary: params.summary.slice(0, 500),
      erpSyncStatus: params.erpSyncStatus || 'Queued',
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    console.warn('Audit log write skipped:', err);
  }
}

export async function createNotification(params: {
  recipientUid: string;
  recipientRole: 'supplier' | 'admin';
  titleEn: string;
  titleHi: string;
  messageEn: string;
  messageHi: string;
  type: string;
  relatedId?: string;
}) {
  const id = makeDocId('NTF');
  const path = `notifications/${id}`;
  try {
    const payload: Record<string, unknown> = {
      recipientUid: params.recipientUid.slice(0, 128),
      recipientRole: params.recipientRole,
      titleEn: params.titleEn.slice(0, 180),
      titleHi: params.titleHi.slice(0, 220),
      messageEn: params.messageEn.slice(0, 500),
      messageHi: params.messageHi.slice(0, 600),
      type: params.type.slice(0, 50),
      isRead: false,
      createdAt: serverTimestamp(),
    };
    if (params.relatedId) {
      payload.relatedId = params.relatedId.slice(0, 128);
    }
    await setDoc(doc(db, 'notifications', id), payload);
  } catch (err) {
    console.warn('Notification write skipped:', err);
  }
}

export async function notifyEnquiryByEmail(payload: {
  enquiryType: 'sell_waste' | 'contact' | 'career' | 'supplier_offer';
  referenceId: string;
  companyName?: string;
  contactName: string;
  email: string;
  phone: string;
  state?: string;
  city?: string;
  category?: string;
  estimatedQuantity?: string;
  unit?: string;
  message: string;
}): Promise<{ emailSent: boolean }> {
  try {
    const resp = await fetch('/api/enquiries/notify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!resp.ok) {
      return { emailSent: false };
    }
    const data = (await resp.json()) as { emailSent?: boolean };
    return { emailSent: Boolean(data.emailSent) };
  } catch {
    return { emailSent: false };
  }
}

export async function submitPublicEnquiry(input: {
  enquiryType: 'sell_waste' | 'contact' | 'career';
  companyName?: string;
  contactName: string;
  email: string;
  phone: string;
  state?: string;
  city?: string;
  category?: string;
  estimatedQuantity?: string;
  unit?: string;
  message: string;
  language: Language;
}) {
  const id = makeDocId('ENQ');
  const path = `enquiries/${id}`;
  const payload: Record<string, unknown> = {
    enquiryType: input.enquiryType,
    contactName: input.contactName.trim().slice(0, 120),
    email: input.email.trim().slice(0, 200),
    phone: input.phone.trim().slice(0, 25),
    message: input.message.trim().slice(0, 1500),
    language: input.language,
    status: 'New',
    createdAt: serverTimestamp(),
  };
  if (input.companyName?.trim()) payload.companyName = input.companyName.trim().slice(0, 200);
  if (input.state?.trim()) payload.state = input.state.trim().slice(0, 80);
  if (input.city?.trim()) payload.city = input.city.trim().slice(0, 80);
  if (input.category?.trim()) payload.category = input.category.trim().slice(0, 100);
  if (input.estimatedQuantity?.trim())
    payload.estimatedQuantity = input.estimatedQuantity.trim().slice(0, 40);
  if (input.unit?.trim()) payload.unit = input.unit.trim().slice(0, 20);

  try {
    await setDoc(doc(db, 'enquiries', id), payload);
    const emailResult = await notifyEnquiryByEmail({
      enquiryType: input.enquiryType,
      referenceId: id,
      companyName: input.companyName,
      contactName: input.contactName,
      email: input.email,
      phone: input.phone,
      state: input.state,
      city: input.city,
      category: input.category,
      estimatedQuantity: input.estimatedQuantity,
      unit: input.unit,
      message: input.message,
    });
    return { id, emailSent: emailResult.emailSent };
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}
