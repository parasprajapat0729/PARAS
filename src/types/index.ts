import { Timestamp } from 'firebase/firestore';

export type Language = 'en' | 'hi';

export type UserRole =
  | 'super_admin'
  | 'admin'
  | 'purchase_manager'
  | 'sales_executive'
  | 'accounts_user'
  | 'content_manager'
  | 'supplier';

export type MeasurementUnit = 'KG' | 'MT' | 'Pieces' | 'Lots' | 'Units';

export type SupplierStatus = 'pending' | 'approved' | 'rejected' | 'suspended';

export type OfferStatus =
  | 'Draft'
  | 'Submitted'
  | 'Under Review'
  | 'Material Inspection'
  | 'Quotation Sent'
  | 'Negotiation'
  | 'Approved'
  | 'Rejected'
  | 'Pickup Scheduled'
  | 'Material Received'
  | 'Weighment Pending'
  | 'Completed'
  | 'Cancelled';

export type QuotationStatus =
  | 'Draft'
  | 'Published'
  | 'Accepted'
  | 'Rejected'
  | 'Revision Requested';

export type PurchaseOrderStatus =
  | 'Issued'
  | 'In Transit'
  | 'Material Received'
  | 'Weighment Verified'
  | 'Completed'
  | 'Cancelled';

export type PickupStatus =
  | 'Requested'
  | 'Scheduled'
  | 'Dispatched'
  | 'Picked Up'
  | 'Delivered'
  | 'Cancelled';

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  role: UserRole;
  phone?: string;
  isActive: boolean;
  createdAt?: Timestamp | Date;
  updatedAt?: Timestamp | Date;
}

export interface SupplierDocumentItem {
  type: string;
  fileName: string;
  verified: boolean;
  expiryDate?: string;
  uploadedAt: string;
}

export interface SupplierProfile {
  id?: string;
  ownerUid: string;
  supplierCode: string;
  companyName: string;
  companyType: string;
  gstNumber: string;
  panNumber: string;
  cinNumber?: string;
  contactPerson: string;
  designation?: string;
  mobile: string;
  email: string;
  billingAddress: string;
  pickupLocation: string;
  state: string;
  city: string;
  pinCode: string;
  bankAccountHolder?: string;
  bankName?: string;
  accountNumberLast4?: string;
  ifscCode?: string;
  documents?: SupplierDocumentItem[];
  status: SupplierStatus;
  adminRemarks?: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface OfferLineItem {
  category: string;
  subcategory: string;
  description: string;
  quantity: number;
  unit: MeasurementUnit;
  expectedPrice: number;
  condition: string;
}

export interface OfferStatusHistoryItem {
  status: OfferStatus;
  note: string;
  by: string;
  at: string;
}

export interface MaterialOffer {
  id?: string;
  offerCode: string;
  supplierUid: string;
  supplierName: string;
  state: string;
  city: string;
  category: string;
  subcategory?: string;
  description: string;
  items: OfferLineItem[];
  totalQuantity: number;
  unit: MeasurementUnit;
  expectedTotalValue: number;
  pickupLocation: string;
  availableDate: string;
  contactPerson: string;
  contactPhone?: string;
  remarks?: string;
  documentNames?: string[];
  status: OfferStatus;
  assignedTo?: string;
  internalRemarks?: string;
  statusHistory: OfferStatusHistoryItem[];
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface QuotationLineItem {
  material: string;
  quantity: number;
  unit: MeasurementUnit;
  rate: number;
  amount: number;
}

export interface Quotation {
  id?: string;
  quotationNumber: string;
  version: number;
  offerId: string;
  offerCode: string;
  supplierUid: string;
  supplierName: string;
  items: QuotationLineItem[];
  subtotal: number;
  transportCharges: number;
  taxPercent: number;
  taxAmount: number;
  totalAmount: number;
  validUntil: string;
  terms: string;
  status: QuotationStatus;
  supplierResponseNote?: string;
  respondedAt?: string;
  createdBy: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface PurchaseOrder {
  id?: string;
  poNumber: string;
  transactionId: string;
  quotationId?: string;
  offerId?: string;
  supplierUid: string;
  supplierName: string;
  purchaseDate: string;
  materialDescription: string;
  approvedQuantity: number;
  unit: MeasurementUnit;
  rate: number;
  taxAmount: number;
  transportCharges: number;
  totalAmount: number;
  deliveryLocation: string;
  weighmentSlipNo?: string;
  weighmentNetKg?: number;
  paymentStatus: 'Pending' | 'Partially Paid' | 'Paid';
  paymentAdviceRef?: string;
  status: PurchaseOrderStatus;
  erpSyncStatus: 'Pending' | 'Queued' | 'Synced';
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface PickupRequest {
  id?: string;
  pickupCode: string;
  offerId?: string;
  supplierUid: string;
  supplierName: string;
  pickupAddress: string;
  state: string;
  city: string;
  availableQuantity: number;
  unit: MeasurementUnit;
  preferredDate: string;
  vehicleNumber?: string;
  driverName?: string;
  driverPhone?: string;
  status: PickupStatus;
  completionNote?: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface CertificateRecord {
  id?: string;
  titleEn: string;
  titleHi: string;
  authority: string;
  certificateNumber: string;
  category: string;
  issueDate: string;
  validUntil: string;
  scopeEn: string;
  scopeHi: string;
  isActive: boolean;
  isPublic: boolean;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface PublicEnquiry {
  id?: string;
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
  status: 'New' | 'Contacted' | 'Converted' | 'Closed';
  createdAt?: Timestamp;
}

export interface CmsContentBlock {
  id?: string;
  section: string;
  heroHeadlineEn?: string;
  heroHeadlineHi?: string;
  heroDescriptionEn?: string;
  heroDescriptionHi?: string;
  contactPhone?: string;
  contactEmail?: string;
  seoTitleEn?: string;
  seoTitleHi?: string;
  announcementEn?: string;
  announcementHi?: string;
  updatedBy: string;
  updatedAt?: Timestamp;
}

export interface AppNotification {
  id?: string;
  recipientUid: string;
  recipientRole: 'supplier' | 'admin';
  titleEn: string;
  titleHi: string;
  messageEn: string;
  messageHi: string;
  type: string;
  relatedId?: string;
  isRead: boolean;
  createdAt?: Timestamp;
}

export interface AuditLogEntry {
  id?: string;
  actorUid: string;
  actorEmail: string;
  actorRole: string;
  action: string;
  entityType: string;
  entityId: string;
  summary: string;
  erpSyncStatus: 'Pending' | 'Queued' | 'Synced' | 'N/A';
  createdAt?: Timestamp;
}
