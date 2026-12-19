import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, ArrowRight, Mail } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { COMPANY_INFO, INDIAN_STATES, WASTE_CATEGORIES } from '../data/siteData';
import { submitPublicEnquiry } from '../lib/firestoreHelpers';

interface SellWasteFormProps {
  enquiryType?: 'sell_waste' | 'contact' | 'career';
  defaultCategory?: string;
  compact?: boolean;
}

export const SellWasteForm: React.FC<SellWasteFormProps> = ({
  enquiryType = 'sell_waste',
  defaultCategory = '',
  compact = false,
}) => {
  const { lang, t, pick } = useLanguage();
  const [companyName, setCompanyName] = useState('');
  const [contactName, setContactName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [stateName, setStateName] = useState('Haryana');
  const [city, setCity] = useState('');
  const [category, setCategory] = useState(defaultCategory || WASTE_CATEGORIES[0].titleEn);
  const [estimatedQuantity, setEstimatedQuantity] = useState('');
  const [unit, setUnit] = useState('MT');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);
  const [emailSent, setEmailSent] = useState(false);
  const [fallbackMailto, setFallbackMailto] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (
      contactName.trim().length < 2 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ||
      phone.trim().length < 8 ||
      message.trim().length < 5
    ) {
      setError(t('formValidationError'));
      return;
    }

    setSubmitting(true);
    try {
      const result = await submitPublicEnquiry({
        enquiryType,
        companyName,
        contactName,
        email,
        phone,
        state: stateName,
        city,
        category: enquiryType === 'sell_waste' ? category : undefined,
        estimatedQuantity: enquiryType === 'sell_waste' ? estimatedQuantity : undefined,
        unit: enquiryType === 'sell_waste' ? unit : undefined,
        message,
        language: lang,
      });

      const mailSubject = encodeURIComponent(
        `[AVITAAS] ${enquiryType === 'sell_waste' ? `Sell Material - ${category}` : 'Business Enquiry'} (${result.id})`
      );
      const mailBody = encodeURIComponent(
        [
          `Reference ID: ${result.id}`,
          companyName ? `Company: ${companyName}` : null,
          `Contact Person: ${contactName}`,
          `Email: ${email}`,
          `Phone: ${phone}`,
          city || stateName ? `Location: ${[city, stateName].filter(Boolean).join(', ')}` : null,
          enquiryType === 'sell_waste' ? `Category: ${category}` : null,
          enquiryType === 'sell_waste' && estimatedQuantity
            ? `Approx. Quantity: ${estimatedQuantity} ${unit}`
            : null,
          '',
          `Details: ${message}`,
        ]
          .filter((line): line is string => line !== null)
          .join('\n')
      );
      const [primaryTo, ...ccList] = COMPANY_INFO.notificationEmails;
      const ccParam = ccList.length > 0 ? `&cc=${encodeURIComponent(ccList.join(','))}` : '';
      setFallbackMailto(`mailto:${primaryTo}?subject=${mailSubject}${ccParam}&body=${mailBody}`);
      setEmailSent(result.emailSent);
      setSubmittedRef(result.id);
      setCompanyName('');
      setContactName('');
      setEmail('');
      setPhone('');
      setCity('');
      setEstimatedQuantity('');
      setMessage('');
    } catch {
      setError(
        pick(
          'Could not submit enquiry right now. Please check your details and try again.',
          'अभी पूछताछ सबमिट नहीं की जा सकी। कृपया विवरण जांचकर पुनः प्रयास करें।'
        )
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (submittedRef) {
    return (
      <div className="bg-emerald-50/70 border border-emerald-200 rounded-xl p-8">
        <div className="flex items-start gap-4">
          <CheckCircle2 className="w-6 h-6 text-emerald-800 shrink-0 mt-0.5" />
          <div>
            <h3 className="text-lg font-bold text-slate-900">{t('formSuccessTitle')}</h3>
            <p className="mt-1.5 text-sm text-slate-600">{t('formSuccessMsg')}</p>
            <p className="mt-3 text-xs font-mono text-emerald-900">
              {pick('Reference ID:', 'संदर्भ संख्या:')} {submittedRef}
            </p>
            {emailSent && (
              <p className="mt-1.5 text-xs text-emerald-800">
                {pick(
                  `An email alert has been dispatched to ${COMPANY_INFO.email}.`,
                  `${COMPANY_INFO.email} पर ईमेल सूचना भेज दी गई है।`
                )}
              </p>
            )}
            <div className="mt-6 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => {
                  setSubmittedRef(null);
                  setEmailSent(false);
                  setFallbackMailto(null);
                }}
                className="px-4 py-2 text-sm font-semibold text-white bg-emerald-900 hover:bg-emerald-800 rounded-lg transition-colors"
              >
                {pick('Submit Another Enquiry', 'नई पूछताछ भेजें')}
              </button>
              {!emailSent && fallbackMailto && (
                <a
                  href={fallbackMailto}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-emerald-900 bg-white border border-emerald-300 hover:bg-emerald-50 rounded-lg transition-colors"
                >
                  <Mail className="w-4 h-4" />
                  <span>
                    {pick(
                      `Send Copy to ${COMPANY_INFO.email}`,
                      `${COMPANY_INFO.email} पर प्रति भेजें`
                    )}
                  </span>
                </a>
              )}
              <Link
                to="/supplier"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-900 hover:text-emerald-700"
              >
                <span>{pick('Register on Supplier Portal', 'सप्लायर पोर्टल पर पंजीकरण करें')}</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      {error && (
        <div
          role="alert"
          className="p-3.5 text-sm text-red-800 bg-red-50 border border-red-200 rounded-lg"
        >
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            {enquiryType === 'career'
              ? pick('Current Organization / Role', 'वर्तमान संस्था / पद')
              : t('formCompany')}
          </label>
          <input
            type="text"
            value={companyName}
            onChange={(e) => setCompanyName(e.target.value)}
            maxLength={180}
            placeholder={pick('e.g., Bharat Telecom Infra Pvt. Ltd.', 'उदा. भारत टेलीकॉम इंफ्रा प्रा. लि.')}
            className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-800 focus:border-emerald-800"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            {t('formName')} *
          </label>
          <input
            type="text"
            required
            value={contactName}
            onChange={(e) => setContactName(e.target.value)}
            maxLength={120}
            placeholder={pick('Full Name', 'पूरा नाम')}
            className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-800 focus:border-emerald-800"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            {t('formEmail')} *
          </label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            maxLength={180}
            placeholder="name@company.in"
            className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-800 focus:border-emerald-800"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            {t('formPhone')} *
          </label>
          <input
            type="tel"
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            maxLength={20}
            placeholder="+91 98XXX XXXXX"
            className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-800 focus:border-emerald-800"
          />
        </div>
      </div>

      {!compact && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              {t('formState')}
            </label>
            <select
              value={stateName}
              onChange={(e) => setStateName(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-800"
            >
              {INDIAN_STATES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              {t('formCity')}
            </label>
            <input
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              maxLength={80}
              placeholder={pick('e.g., Ambala / Gurugram / Noida', 'उदा. अंबाला / गुरुग्राम / नोएडा')}
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-800"
            />
          </div>
        </div>
      )}

      {enquiryType === 'sell_waste' && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="sm:col-span-1">
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              {t('formCategory')}
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-800"
            >
              {WASTE_CATEGORIES.map((cat) => (
                <option key={cat.id} value={cat.titleEn}>
                  {pick(cat.titleEn, cat.titleHi)}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              {t('formQuantity')}
            </label>
            <input
              type="text"
              value={estimatedQuantity}
              onChange={(e) => setEstimatedQuantity(e.target.value)}
              maxLength={30}
              placeholder="e.g., 15"
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-800"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              {t('formUnit')}
            </label>
            <select
              value={unit}
              onChange={(e) => setUnit(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-800"
            >
              {['MT', 'KG', 'Pieces', 'Lots', 'Units'].map((u) => (
                <option key={u} value={u}>
                  {u}
                </option>
              ))}
            </select>
          </div>
        </div>
      )}

      <div>
        <label className="block text-xs font-semibold text-slate-700 mb-1.5">
          {enquiryType === 'career'
            ? pick('Role Applying For & Experience Summary *', 'आवेदन पद एवं अनुभव का विवरण *')
            : `${t('formMessage')} *`}
        </label>
        <textarea
          required
          rows={compact ? 3 : 4}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          maxLength={1400}
          placeholder={
            enquiryType === 'career'
              ? pick('Mention target role, years of experience, and preferred location...', 'पद का नाम, अनुभव और पसंदीदा स्थान लिखें...')
              : pick(
                  'Describe material condition, approximate lot weight, and preferred pickup timeline...',
                  'सामग्री की स्थिति, अनुमानित वजन और पिकअप समय का विवरण लिखें...'
                )
          }
          className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-800"
        />
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2">
        <p className="text-xs text-slate-500">
          {pick(
            'Protected under AVITAAS privacy & data security policy.',
            'अवितास गोपनीयता एवं डेटा सुरक्षा नीति के अंतर्गत सुरक्षित।'
          )}
        </p>
        <button
          type="submit"
          disabled={submitting}
          className="px-6 py-3 text-sm font-semibold text-white bg-emerald-900 hover:bg-emerald-800 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0"
        >
          {submitting
            ? t('formSubmitting')
            : enquiryType === 'career'
            ? pick('Submit Application', 'आवेदन सबमिट करें')
            : t('formSubmit')}
        </button>
      </div>
    </form>
  );
};
