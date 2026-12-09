import React, { useState } from 'react';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { Plus, Trash2, Upload } from 'lucide-react';
import { WASTE_CATEGORIES } from '../../data/siteData';
import { db, handleFirestoreError, OperationType } from '../../lib/firebase';
import {
  createAuditLog,
  createNotification,
  generateOfferCode,
  makeDocId,
  notifyEnquiryByEmail,
} from '../../lib/firestoreHelpers';
import { MeasurementUnit, OfferLineItem, SupplierProfile } from '../../types';

const UNITS: MeasurementUnit[] = ['KG', 'MT', 'Pieces', 'Lots', 'Units'];
const CONDITIONS = [
  'Working / Refurbishable',
  'Scrap / End-of-Life',
  'Mixed Lot (Tested & Untested)',
  'Dismantled / Segregated',
  'OEM Manufacturing Rejects',
];

interface SupplierOfferFormProps {
  supplier: SupplierProfile;
  userEmail: string;
  onSuccess: () => void;
}

export const SupplierOfferForm: React.FC<SupplierOfferFormProps> = ({
  supplier,
  userEmail,
  onSuccess,
}) => {
  const [items, setItems] = useState<OfferLineItem[]>([
    {
      category: WASTE_CATEGORIES[0].titleEn,
      subcategory: 'Enterprise Servers / Laptops',
      description: '',
      quantity: 1,
      unit: 'MT',
      expectedPrice: 0,
      condition: CONDITIONS[1],
    },
  ]);
  const [pickupLocation, setPickupLocation] = useState(supplier.pickupLocation || '');
  const [availableDate, setAvailableDate] = useState(
    new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10)
  );
  const [contactPerson, setContactPerson] = useState(supplier.contactPerson || '');
  const [contactPhone, setContactPhone] = useState(supplier.mobile || '');
  const [remarks, setRemarks] = useState('');
  const [documentNames, setDocumentNames] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const addItem = () => {
    if (items.length >= 20) return;
    setItems([
      ...items,
      {
        category: WASTE_CATEGORIES[1].titleEn,
        subcategory: '',
        description: '',
        quantity: 1,
        unit: 'MT',
        expectedPrice: 0,
        condition: CONDITIONS[1],
      },
    ]);
  };

  const removeItem = (idx: number) => {
    if (items.length <= 1) return;
    setItems(items.filter((_, i) => i !== idx));
  };

  const updateItem = <K extends keyof OfferLineItem>(
    idx: number,
    key: K,
    value: OfferLineItem[K]
  ) => {
    setItems((prev) => prev.map((it, i) => (i === idx ? { ...it, [key]: value } : it)));
  };

  const handleFileAttach = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    const allowedExt = /\.(pdf|jpg|jpeg|png|webp|xlsx|csv)$/i;
    const validNames: string[] = [];
    for (const file of files) {
      if (!allowedExt.test(file.name)) {
        setError('Only PDF, JPG, PNG, WEBP, XLSX, or CSV files are allowed.');
        return;
      }
      if (file.size > 5 * 1024 * 1024) {
        setError('Each attached file must be under 5 MB.');
        return;
      }
      validNames.push(file.name.slice(0, 80));
    }
    setError(null);
    setDocumentNames((prev) => [...prev, ...validNames].slice(0, 10));
    e.target.value = '';
  };

  const totalQty = items.reduce((acc, it) => acc + (Number(it.quantity) || 0), 0);
  const expectedTotal = items.reduce(
    (acc, it) => acc + (Number(it.quantity) || 0) * (Number(it.expectedPrice) || 0),
    0
  );

  const handleSave = async (targetStatus: 'Draft' | 'Submitted') => {
    setError(null);
    if (items.some((it) => it.description.trim().length < 3 || Number(it.quantity) <= 0)) {
      setError('Every material item needs a description (min 3 chars) and quantity greater than 0.');
      return;
    }
    if (pickupLocation.trim().length < 3 || contactPerson.trim().length < 2) {
      setError('Please enter pickup location and contact person.');
      return;
    }

    setSaving(true);
    const id = makeDocId('OFF');
    const offerCode = generateOfferCode();
    const nowIso = new Date().toISOString();
    const primaryItem = items[0];
    const summaryDescription = items
      .map((it) => `${it.category}: ${it.description} (${it.quantity} ${it.unit})`)
      .join(' | ')
      .slice(0, 1480);

    const payload: Record<string, unknown> = {
      offerCode,
      supplierUid: supplier.ownerUid,
      supplierName: supplier.companyName.slice(0, 200),
      state: supplier.state.slice(0, 80),
      city: supplier.city.slice(0, 80),
      category: primaryItem.category.slice(0, 100),
      subcategory: (primaryItem.subcategory || 'General').slice(0, 120),
      description: summaryDescription,
      items: items.map((it) => ({
        category: it.category,
        subcategory: it.subcategory || 'General',
        description: it.description.trim(),
        quantity: Number(it.quantity) || 0,
        unit: it.unit,
        expectedPrice: Number(it.expectedPrice) || 0,
        condition: it.condition,
      })),
      totalQuantity: Number(totalQty.toFixed(2)),
      unit: primaryItem.unit,
      expectedTotalValue: Number(expectedTotal.toFixed(2)),
      pickupLocation: pickupLocation.trim().slice(0, 400),
      availableDate: availableDate.slice(0, 30),
      contactPerson: contactPerson.trim().slice(0, 120),
      contactPhone: contactPhone.trim().slice(0, 25),
      remarks: remarks.trim().slice(0, 1000),
      documentNames,
      status: targetStatus,
      statusHistory: [
        {
          status: targetStatus,
          note:
            targetStatus === 'Draft'
              ? 'Saved as draft by supplier.'
              : 'Material offer submitted to AVITAAS procurement desk.',
          by: supplier.companyName,
          at: nowIso,
        },
      ],
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    try {
      await setDoc(doc(db, 'materialOffers', id), payload);

      await createNotification({
        recipientUid: supplier.ownerUid,
        recipientRole: 'supplier',
        titleEn:
          targetStatus === 'Draft'
            ? `Draft Saved: ${offerCode}`
            : `Material Offer Received: ${offerCode}`,
        titleHi:
          targetStatus === 'Draft'
            ? `ड्राफ्ट सहेजा गया: ${offerCode}`
            : `सामग्री ऑफर प्राप्त हुआ: ${offerCode}`,
        messageEn: `Your material offer ${offerCode} (${totalQty} ${primaryItem.unit}) has been recorded with status ${targetStatus}.`,
        messageHi: `आपका सामग्री ऑफर ${offerCode} (${totalQty} ${primaryItem.unit}) ${targetStatus} स्थिति में दर्ज किया गया है।`,
        type: 'offer',
        relatedId: id,
      });

      if (targetStatus === 'Submitted') {
        await createNotification({
          recipientUid: 'admin-desk',
          recipientRole: 'admin',
          titleEn: `New Material Offer: ${offerCode}`,
          titleHi: `नया सामग्री ऑफर: ${offerCode}`,
          messageEn: `${supplier.companyName} submitted ${primaryItem.category} (${totalQty} ${primaryItem.unit}) from ${supplier.city}, ${supplier.state}.`,
          messageHi: `${supplier.companyName} ने ${supplier.city}, ${supplier.state} से ${primaryItem.category} ऑफर सबमिट किया।`,
          type: 'offer_submitted',
          relatedId: id,
        });

        await notifyEnquiryByEmail({
          enquiryType: 'supplier_offer',
          referenceId: offerCode,
          companyName: supplier.companyName,
          contactName: contactPerson,
          email: userEmail || supplier.email,
          phone: contactPhone || supplier.mobile,
          state: supplier.state,
          city: supplier.city,
          category: primaryItem.category,
          estimatedQuantity: String(Number(totalQty.toFixed(2))),
          unit: primaryItem.unit,
          message: [
            summaryDescription,
            `Pickup Location: ${pickupLocation}`,
            `Available Date: ${availableDate}`,
            remarks ? `Remarks: ${remarks}` : null,
          ]
            .filter(Boolean)
            .join('\n'),
        });
      }

      await createAuditLog({
        actorUid: supplier.ownerUid,
        actorEmail: userEmail,
        actorRole: 'supplier',
        action: targetStatus === 'Draft' ? 'OFFER_DRAFT_CREATED' : 'OFFER_SUBMITTED',
        entityType: 'materialOffers',
        entityId: id,
        summary: `${offerCode} (${items.length} line items, ${totalQty} ${primaryItem.unit})`,
        erpSyncStatus: targetStatus === 'Submitted' ? 'Queued' : 'N/A',
      });

      onSuccess();
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `materialOffers/${id}`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {error && (
        <div role="alert" className="p-3.5 text-sm text-red-800 bg-red-50 border border-red-200 rounded-lg">
          {error}
        </div>
      )}

      {/* Multi-item line builder */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-bold text-slate-900">Material Line Items</h2>
            <p className="text-xs text-slate-500">
              Add one or more material categories in a single consolidated offer.
            </p>
          </div>
          <button
            type="button"
            onClick={addItem}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-emerald-900 border border-emerald-900/30 hover:bg-emerald-50 rounded-lg whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Material Item</span>
          </button>
        </div>

        <div className="space-y-5 divide-y divide-slate-200">
          {items.map((item, idx) => (
            <div key={idx} className={idx > 0 ? 'pt-5' : ''}>
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-mono font-semibold text-emerald-900">
                  Item #{idx + 1}
                </span>
                {items.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeItem(idx)}
                    className="inline-flex items-center gap-1 text-xs text-red-700 hover:text-red-900"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Remove</span>
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Material Category *
                  </label>
                  <select
                    value={item.category}
                    onChange={(e) => updateItem(idx, 'category', e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                  >
                    {WASTE_CATEGORIES.map((c) => (
                      <option key={c.id} value={c.titleEn}>
                        {c.titleEn}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Subcategory
                  </label>
                  <input
                    type="text"
                    value={item.subcategory}
                    onChange={(e) => updateItem(idx, 'subcategory', e.target.value)}
                    placeholder="e.g., RRU / Server Motherboards / Copper Cable"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Material Condition
                  </label>
                  <select
                    value={item.condition}
                    onChange={(e) => updateItem(idx, 'condition', e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                  >
                    {CONDITIONS.map((cond) => (
                      <option key={cond} value={cond}>
                        {cond}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="mt-3 grid grid-cols-1 md:grid-cols-12 gap-4">
                <div className="md:col-span-5">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Material Description *
                  </label>
                  <input
                    type="text"
                    value={item.description}
                    onChange={(e) => updateItem(idx, 'description', e.target.value)}
                    placeholder="Specs, make/model, segregation state..."
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Approx Qty *
                  </label>
                  <input
                    type="number"
                    min={0.01}
                    step="any"
                    value={item.quantity}
                    onChange={(e) => updateItem(idx, 'quantity', Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Unit *</label>
                  <select
                    value={item.unit}
                    onChange={(e) => updateItem(idx, 'unit', e.target.value as MeasurementUnit)}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                  >
                    {UNITS.map((u) => (
                      <option key={u} value={u}>
                        {u}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="md:col-span-3">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Expected Rate (INR / Unit)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="any"
                    value={item.expectedPrice}
                    onChange={(e) => updateItem(idx, 'expectedPrice', Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Logistics & Supporting Documents */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <h2 className="text-base font-bold text-slate-900">Pickup &amp; Contact Details</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Material Pickup Location *
            </label>
            <input
              type="text"
              value={pickupLocation}
              onChange={(e) => setPickupLocation(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Available Date *
            </label>
            <input
              type="date"
              value={availableDate}
              onChange={(e) => setAvailableDate(e.target.value)}
              className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              On-Site Contact Person *
            </label>
            <input
              type="text"
              value={contactPerson}
              onChange={(e) => setContactPerson(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Contact Mobile
            </label>
            <input
              type="tel"
              value={contactPhone}
              onChange={(e) => setContactPhone(e.target.value)}
              className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Material Photos / Packing Lists (PDF, JPG, PNG, XLSX)
            </label>
            <label className="flex items-center gap-2 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-50 border border-dashed border-slate-300 rounded-lg cursor-pointer hover:border-emerald-700">
              <Upload className="w-4 h-4 text-emerald-800" />
              <span>Attach supporting file references</span>
              <input type="file" multiple className="hidden" onChange={handleFileAttach} />
            </label>
            {documentNames.length > 0 && (
              <p className="mt-1.5 text-xs text-slate-500 truncate">
                Attached ({documentNames.length}): {documentNames.join(', ')}
              </p>
            )}
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Additional Remarks
            </label>
            <textarea
              rows={3}
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="Loading dock access, weighment requirements, EPR certificate requirements..."
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
        </div>

        <div className="pt-4 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="text-xs text-slate-600 space-y-0.5">
            <p>
              Total Quantity:{' '}
              <span className="font-mono font-bold text-slate-900">
                {totalQty.toLocaleString('en-IN')} {items[0]?.unit}
              </span>
            </p>
            <p>
              Expected Estimated Value:{' '}
              <span className="font-mono font-bold text-emerald-900">
                INR {expectedTotal.toLocaleString('en-IN')}
              </span>
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              disabled={saving}
              onClick={() => handleSave('Draft')}
              className="px-4 py-2.5 text-sm font-semibold text-slate-700 border border-slate-300 hover:bg-slate-50 rounded-lg whitespace-nowrap"
            >
              Save as Draft
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => handleSave('Submitted')}
              className="px-5 py-2.5 text-sm font-semibold text-white bg-emerald-900 hover:bg-emerald-800 disabled:opacity-60 rounded-lg whitespace-nowrap"
            >
              {saving ? 'Processing...' : 'Submit Material Offer'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
