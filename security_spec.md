# AVITAAS Recycling Hub — Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **Default-Deny Baseline**: Every unspecified document path is denied for both read and write.
2. **RBAC Immutability**: Standard users cannot self-assign staff roles (`super_admin`, `admin`, `purchase_manager`, `sales_executive`, `accounts_user`, `content_manager`); self-registration is strictly restricted to `role == 'supplier'`.
3. **Supplier PII Isolation**: Supplier KYC profiles (GST, PAN, bank account last 4, mobile, billing address) are readable only by the owning supplier (`ownerUid == request.auth.uid`) or verified AVITAAS staff. Public unauthenticated reads are forbidden.
4. **Enquiry PII Isolation**: Public website visitors may create `enquiries` with `status == 'New'` and strict size/key limits, but cannot read, list, update, or delete any enquiry.
5. **Offer Ownership & Terminal Locking**: Suppliers can create material offers only for themselves (`supplierUid == request.auth.uid`) in `Draft` or `Submitted` state. Once an offer reaches `Completed`, `Rejected`, or `Cancelled`, suppliers cannot modify it.
6. **Quotation Action-Based Updates**: Suppliers may read only their own quotations (never `Draft` quotations) and may only transition `Published` -> `Accepted`, `Rejected`, or `Revision Requested` without altering rates, totals, or terms.
7. **Certificate Public Gate**: Unauthenticated visitors can only read certificates where `isActive == true && isPublic == true`.
8. **Immutable Audit Logs**: Audit logs cannot be updated or deleted by any client.
9. **Temporal Integrity**: `createdAt` must equal `request.time` on create and remain immutable on update; `updatedAt` must equal `request.time` on update.

## 2. The Dirty Dozen Adversarial Payloads (Must All Return PERMISSION_DENIED)
1. **Self-Assigned Super Admin**: `POST /users/{uid}` with `{ role: "super_admin", ... }` by non-admin user.
2. **Privilege Escalation on Profile Update**: `PATCH /users/{uid}` changing `role` from `"supplier"` to `"admin"`.
3. **Shadow Field Injection on Supplier Create**: `POST /suppliers/{uid}` including unexpected ghost key `isVerified: true`.
4. **Supplier Self-Approval**: `PATCH /suppliers/{uid}` by supplier attempting to change `status` from `"pending"` to `"approved"`.
5. **Cross-Tenant Supplier Read (PII Leak)**: `GET /suppliers/{otherUid}` by another authenticated supplier.
6. **Identity Spoofing on Offer Create**: `POST /materialOffers/{id}` with `supplierUid: "victim_uid"`.
7. **Offer Status Bypass**: `PATCH /materialOffers/{id}` by supplier setting `status: "Completed"` or `assignedTo: "hacked"`.
8. **Quotation Rate Tampering**: `PATCH /quotations/{id}` by supplier modifying `totalAmount` while accepting quotation.
9. **Draft Quotation Snooping**: `GET /quotations/{id}` by supplier while quotation `status == "Draft"`.
10. **Public Enquiry Scraping**: `LIST /enquiries` by unauthenticated visitor or non-staff supplier.
11. **ID Poisoning & Oversized Payload**: `POST /enquiries/{200-char-invalid-id}` or `message` > 1500 chars.
12. **Audit Log Tampering**: `DELETE /auditLogs/{id}` or `PATCH /auditLogs/{id}` by any user.
