import {
  CAREER_OPENINGS,
  COMPANY_INFO,
  DEFAULT_CERTIFICATES,
  EWASTE_HAZARDS,
  EWASTE_LIFECYCLE_STEPS,
  EWASTE_RECOVERABLE_RESOURCES,
  PROCESSING_STREAMS,
  SERVICES,
  WASTE_CATEGORIES,
} from '../data/siteData';
import type { Language } from '../types';

function detectHindi(text: string, uiLang: Language): boolean {
  if (/[\u0900-\u097F]/.test(text)) return true;
  if (uiLang === 'hi') {
    const latinWordCount = (text.match(/[a-zA-Z]{2,}/g) || []).length;
    if (latinWordCount === 0) return true;
  }
  return false;
}

function includesAny(haystack: string, needles: string[]): boolean {
  return needles.some((n) => haystack.includes(n));
}

/**
 * Strictly grounded knowledge responder built exclusively from official
 * avitaasrecycling.com website data (siteData.ts). Used as an automatic
 * resilience fallback whenever /api/chat is unavailable (e.g. static hosting
 * or transient network errors) so visitors always receive an accurate answer.
 */
export function answerFromAvitaasWebsite(rawQuery: string, uiLang: Language): string {
  const query = rawQuery.trim();
  const q = query.toLowerCase();
  const isHi = detectHindi(query, uiLang);

  // 1. Simple greetings
  if (
    /^(hi|hii|hello|hey|namaste|namaskar|good morning|good afternoon|good evening|नमस्ते|नमस्कार|हेलो|हाय)[\s!.,?]*$/i.test(
      q
    )
  ) {
    return isHi
      ? `नमस्ते! मैं **AVI** हूँ, **${COMPANY_INFO.legalNameHi}** (${COMPANY_INFO.website}) का सहायक।\n\nआप हमारी ई-वेस्ट रीसाइक्लिंग सेवाओं, ई-वेस्ट/प्लास्टिक वेस्ट/बैटरी वेस्ट ईपीआर (EPR), ISO प्रमाणन (9001, 14001, 45001, 27001, 50001), स्वीकार्य स्क्रैप श्रेणियों या अपना वेस्ट बेचने के बारे में कुछ भी पूछ सकते हैं।`
      : `Hello! I am **AVI**, the assistant for **${COMPANY_INFO.legalNameEn}** (${COMPANY_INFO.website}).\n\nYou can ask about our recycling services, EPR authorisations for E-Waste, Plastic Waste & Battery Waste, ISO certifications (9001, 14001, 45001, 27001, 50001), accepted waste categories, or how to sell your waste.`;
  }

  // 2. EPR (E-Waste, Plastic Waste, Battery Waste)
  if (
    includesAny(q, [
      'epr',
      'extended producer',
      'battery waste',
      'battery epr',
      'plastic epr',
      'ewaste epr',
      'e-waste epr',
      'ईपीआर',
      'बैटरी',
      'producer responsibility',
    ])
  ) {
    return isHi
      ? `जी हाँ, **${COMPANY_INFO.legalNameHi}** के पास तीनों अपशिष्ट श्रेणियों के लिए अधिकृत **ईपीआर (EPR — Extended Producer Responsibility)** पंजीकरण हैं:\n\n- **ई-वेस्ट ईपीआर (E-Waste EPR)** — ई-वेस्ट (प्रबंधन) नियम, 2022 के अंतर्गत\n- **प्लास्टिक वेस्ट ईपीआर (Plastic Waste EPR)** — प्लास्टिक अपशिष्ट प्रबंधन नियमों के अंतर्गत\n- **बैटरी वेस्ट ईपीआर (Battery Waste EPR)** — बैटरी अपशिष्ट प्रबंधन नियम, 2022 के अंतर्गत\n\nअधिक जानकारी या ईपीआर दस्तावेज़ों के लिए **${COMPANY_INFO.phone}** या **${COMPANY_INFO.email}** पर संपर्क करें।`
      : `Yes, **${COMPANY_INFO.legalNameEn}** holds authorized **Extended Producer Responsibility (EPR)** registrations across all three waste streams:\n\n- **E-Waste EPR** — under E-Waste (Management) Rules, 2022\n- **Plastic Waste EPR** — under Plastic Waste Management Rules\n- **Battery Waste EPR** — under Battery Waste Management Rules, 2022\n\nFor EPR compliance support or documentation, please contact us at **${COMPANY_INFO.phone}** or **${COMPANY_INFO.email}**.`;
  }

  // 3. ISO & Regulatory Certifications / Compliance
  if (
    includesAny(q, [
      'iso',
      '9001',
      '14001',
      '45001',
      '27001',
      '50001',
      'certif',
      'compliance',
      'cpcb',
      'hspcb',
      'cto',
      'cte',
      'license',
      'licence',
      'authoris',
      'authoriz',
      'प्रमाण',
      'अनुपालन',
      'लाइसेंस',
      'सर्टिफिकेट',
    ])
  ) {
    const isoList = DEFAULT_CERTIFICATES.filter((c) => c.category === 'ISO Certification')
      .map((c) => `- **${c.certificateNumber}** — ${isHi ? c.titleHi : c.titleEn}`)
      .join('\n');

    return isHi
      ? `**${COMPANY_INFO.legalNameHi}** के प्रमुख वैधानिक अनुपालन एवं प्रमाणन:\n\n**ईपीआर (EPR) प्राधिकरण:**\n- ई-वेस्ट ईपीआर (E-Waste EPR)\n- प्लास्टिक वेस्ट ईपीआर (Plastic Waste EPR)\n- बैटरी वेस्ट ईपीआर (Battery Waste EPR)\n\n**प्रदूषण नियंत्रण बोर्ड अनुमोदन:**\n- हरियाणा राज्य प्रदूषण नियंत्रण बोर्ड (HSPCB) — Consent to Operate (CTO) एवं Consent to Establish (CTE)\n- खतरनाक एवं अन्य अपशिष्ट प्रबंधन प्राधिकरण\n\n**ISO प्रमाणन:**\n${isoList}\n\nअधिक जानकारी के लिए **${COMPANY_INFO.phone}** या **${COMPANY_INFO.email}** पर संपर्क करें।`
      : `**${COMPANY_INFO.legalNameEn}** holds the following regulatory and ISO certifications listed on **avitaasrecycling.com**:\n\n**EPR Authorisations (CPCB):**\n- E-Waste EPR (E-Waste Management Rules, 2022)\n- Plastic Waste EPR (Plastic Waste Management Rules)\n- Battery Waste EPR (Battery Waste Management Rules, 2022)\n\n**Pollution Control Board Approvals:**\n- HSPCB Consent to Operate (CTO) & Consent to Establish (CTE)\n- Hazardous & Other Wastes Management Authorisation\n\n**ISO Certifications:**\n${isoList}\n\nFor verification or compliance queries, reach us at **${COMPANY_INFO.phone}** or **${COMPANY_INFO.email}**.`;
  }

  // 4. Contact / Address / Location / Phone / Email
  if (
    includesAny(q, [
      'contact',
      'phone',
      'number',
      'call',
      'email',
      'mail',
      'address',
      'location',
      'where',
      'ambala',
      'haryana',
      'barara',
      'office',
      'plant',
      'पता',
      'संपर्क',
      'फोन',
      'नंबर',
      'ईमेल',
      'कहां',
      'अंबाला',
    ])
  ) {
    return isHi
      ? `**${COMPANY_INFO.legalNameHi}** से संपर्क विवरण:\n\n- **पता (संयंत्र एवं पंजीकृत कार्यालय):** ${COMPANY_INFO.addressHi}\n- **फोन / खरीद हेल्पलाइन:** ${COMPANY_INFO.phone}\n- **ईमेल:** ${COMPANY_INFO.email}\n- **वेबसाइट:** ${COMPANY_INFO.website}`
      : `You can reach **${COMPANY_INFO.legalNameEn}** using the official contact details on **avitaasrecycling.com**:\n\n- **Registered / Plant Address:** ${COMPANY_INFO.addressEn}\n- **Phone / Procurement Desk:** ${COMPANY_INFO.phone}\n- **Email:** ${COMPANY_INFO.email}\n- **Website:** ${COMPANY_INFO.website}`;
  }

  // 5. Sell waste / Supplier portal / Quotation / Pickup / Rates
  if (
    includesAny(q, [
      'sell',
      'scrap',
      'quote',
      'quotation',
      'price',
      'rate',
      'buy',
      'supplier',
      'portal',
      'register',
      'pickup',
      'enquiry',
      'inquiry',
      'बेच',
      'स्क्रैप',
      'कोटेशन',
      'सप्लायर',
      'पिकअप',
      'भाव',
      'रेट',
    ])
  ) {
    const mentionsPrice = includesAny(q, ['price', 'rate', 'per kg', 'cost', 'भाव', 'रेट', 'कीमत']);
    const priceNoteEn = mentionsPrice
      ? 'Live per-kg scrap buying rates are not published on avitaasrecycling.com because commercial quotations depend on material grade, quantity, and location.\n\n'
      : '';
    const priceNoteHi = mentionsPrice
      ? 'स्क्रैप की लाइव प्रति-किलो दरें वेबसाइट पर प्रकाशित नहीं हैं क्योंकि कोटेशन सामग्री के ग्रेड, मात्रा और स्थान पर निर्भर करता है।\n\n'
      : '';

    return isHi
      ? `${priceNoteHi}आप **${COMPANY_INFO.legalNameHi}** को दो आसान तरीकों से अपना अपशिष्ट बेच सकते हैं:\n\n- **त्वरित पूछताछ ("Sell Your Waste"):** वेबसाइट के **अपना स्क्रैप बेचें** पेज पर सामग्री श्रेणी, मात्रा और संपर्क विवरण भरें।\n- **सप्लायर पोर्टल (B2B / नियमित सप्लायर):** **Supplier Portal** में लॉगिन कर जीएसटी/पैन केवाईसी अपलोड करें, मल्टी-आइटम ऑफर सबमिट करें, कोटेशन प्राप्त करें और पिकअप व वेमेंट स्लिप ट्रैक करें।\n\nसीधी सहायता के लिए **${COMPANY_INFO.phone}** पर कॉल करें या **${COMPANY_INFO.email}** पर लिखें।`
      : `${priceNoteEn}You can sell electronic, telecom, cable, plastic, or industrial waste to **${COMPANY_INFO.legalNameEn}** in two ways on **avitaasrecycling.com**:\n\n- **Quick Material Enquiry ("Sell Your Waste"):** Submit material category, approximate quantity, city/state, and contact details directly on the **Sell Your Waste** page.\n- **B2B Supplier Portal:** Regular corporate, OEM, and telecom suppliers can sign in to the **Supplier Portal** to submit KYC (GSTIN/PAN), create multi-item material offers, receive quotations, schedule pickups, and download weighment/PO documents.\n\nFor immediate commercial assistance, call **${COMPANY_INFO.phone}** or email **${COMPANY_INFO.email}**.`;
  }

  // 6. Specific service inquiries (PCB, Cable, Telecom, Plastic, Refurbishment, Industrial)
  const specificServiceChecks: { keys: string[]; slug: string }[] = [
    { keys: ['pcb', 'circuit board', 'motherboard', 'पीसीबी', 'मदरबोर्ड'], slug: 'pcb-recycling' },
    { keys: ['cable', 'wire', 'copper', 'aluminium', 'केबल', 'वायर', 'तांबा'], slug: 'cable-wire-recycling' },
    { keys: ['telecom', 'rru', 'bbu', 'bts', 'tower', 'टेलीकॉम'], slug: 'telecom-equipment-recycling' },
    { keys: ['refurbish', 'data wipe', 'data destruction', 'itad', 'sanitiz', 'नवीनीकरण', 'रिफर्बिश'], slug: 'e-waste-refurbishment' },
    { keys: ['plastic', 'polymer', 'abs', 'hips', 'प्लास्टिक'], slug: 'plastic-recycling' },
    { keys: ['industrial waste', 'factory', 'switchgear', 'motor', 'औद्योगिक'], slug: 'industrial-waste-management' },
  ];

  for (const check of specificServiceChecks) {
    if (includesAny(q, check.keys)) {
      const svc = SERVICES.find((s) => s.slug === check.slug);
      if (svc) {
        const steps = (isHi ? svc.processStepsHi : svc.processStepsEn)
          .slice(0, 4)
          .map((s) => `- ${s}`)
          .join('\n');
        return isHi
          ? `**${svc.titleHi}**\n${svc.descriptionHi}\n\n**प्रमुख प्रक्रिया चरण:**\n${steps}\n\nअधिक जानकारी या कोटेशन के लिए **${COMPANY_INFO.phone}** या **${COMPANY_INFO.email}** पर संपर्क करें।`
          : `**${svc.titleEn}**\n${svc.descriptionEn}\n\n**Key Process Highlights:**\n${steps}\n\n**Compliance:** ${svc.complianceNoteEn}\n\nContact us at **${COMPANY_INFO.phone}** or **${COMPANY_INFO.email}** for procurement enquiries.`;
      }
    }
  }

  // 7. E-Waste hazards / lifecycle / urban mining / what is e-waste
  if (
    includesAny(q, [
      'hazard',
      'toxic',
      'lead',
      'mercury',
      'cadmium',
      'urban mining',
      'process',
      'lifecycle',
      'stage',
      'how do you recycle',
      'हानिकारक',
      'प्रक्रिया',
      'चरण',
      'ई-वेस्ट क्या',
    ])
  ) {
    const stages = EWASTE_LIFECYCLE_STEPS.map(
      (st) => `- **${st.step}. ${isHi ? st.titleHi : st.titleEn}:** ${isHi ? st.descHi : st.descEn}`
    ).join('\n');
    const hazards = EWASTE_HAZARDS.map((h) => h.element).join(', ');
    const resources = EWASTE_RECOVERABLE_RESOURCES.map((r) =>
      isHi ? r.materialHi : r.materialEn
    ).join('; ');

    return isHi
      ? `**अवितास ई-वेस्ट रीसाइक्लिंग प्रक्रिया (ई-वेस्ट नियम, 2022 अनुरूप):**\n${stages}\n\n**सुरक्षित रूप से अलग किए जाने वाले हानिकारक तत्व:** ${hazards}।\n**पुनर्प्राप्त संसाधन:** ${resources}।`
      : `**AVITAAS End-to-End E-Waste Recycling Process (E-Waste Rules, 2022 Aligned):**\n${stages}\n\n**Hazardous Substances Safely Contained:** ${hazards}.\n**Resources Recovered ("Urban Mining"):** ${resources}.`;
  }

  // 8. Waste categories accepted
  if (
    includesAny(q, [
      'accept',
      'waste',
      'material',
      'category',
      'categories',
      'laptop',
      'server',
      'computer',
      'printer',
      'monitor',
      'it equipment',
      'स्वीकार',
      'श्रेणी',
      'सामग्री',
      'लैपटॉप',
      'सर्वर',
    ])
  ) {
    const list = WASTE_CATEGORIES.map(
      (cat) => `- **${isHi ? cat.titleHi : cat.titleEn}:** ${(isHi ? cat.itemsHi : cat.itemsEn).slice(0, 3).join(', ')}`
    ).join('\n');
    return isHi
      ? `**${COMPANY_INFO.legalNameHi}** निम्नलिखित अपशिष्ट श्रेणियां स्वीकार करता है:\n\n${list}\n- **बैटरी अपशिष्ट:** बैटरी वेस्ट ईपीआर (EPR) अनुपालन ढांचे के अंतर्गत\n\nसामग्री बेचने के लिए **Sell Your Waste** फॉर्म भरें या **${COMPANY_INFO.phone}** पर कॉल करें।`
      : `**${COMPANY_INFO.legalNameEn}** accepts the following waste categories:\n\n${list}\n- **Battery Waste:** Covered under AVITAAS's Battery Waste EPR compliance framework\n\nTo offer material, use our **Sell Your Waste** page or call **${COMPANY_INFO.phone}**.`;
  }

  // 9. Services & processing streams overview
  if (
    includesAny(q, [
      'service',
      'offer',
      'do you do',
      'capability',
      'capabilities',
      'infrastructure',
      'facility',
      'stream',
      'machinery',
      'erp',
      'सेवा',
      'सुविधा',
      'इंफ्रास्ट्रक्चर',
      'संयंत्र',
    ])
  ) {
    const svcList = SERVICES.map(
      (s) => `- **${s.index}. ${isHi ? s.titleHi : s.titleEn}** — ${isHi ? s.shortHi : s.shortEn}`
    ).join('\n');
    const streams = PROCESSING_STREAMS.map((st) =>
      isHi ? st.categoryHi : st.categoryEn
    ).join(', ');
    return isHi
      ? `**${COMPANY_INFO.legalNameHi}** की 7 प्रमुख रीसाइक्लिंग एवं अपशिष्ट प्रबंधन सेवाएं:\n\n${svcList}\n\n**समर्पित प्रोसेसिंग लाइनें:** ${streams}।\nअधिक जानकारी के लिए **${COMPANY_INFO.phone}** या **${COMPANY_INFO.email}** पर संपर्क करें।`
      : `**${COMPANY_INFO.legalNameEn}** offers 7 core industrial recycling and waste management services:\n\n${svcList}\n\n**Dedicated Processing Streams:** ${streams}.\nFor B2B enquiries, contact **${COMPANY_INFO.phone}** or **${COMPANY_INFO.email}**.`;
  }

  // 10. Careers / Jobs
  if (includesAny(q, ['career', 'job', 'hiring', 'vacancy', 'opening', 'work with', 'नौकरी', 'करियर', 'भर्ती'])) {
    const jobs = CAREER_OPENINGS.map(
      (j) => `- **${isHi ? j.titleHi : j.titleEn}** (${isHi ? j.locationHi : j.locationEn}, ${j.experience})`
    ).join('\n');
    return isHi
      ? `**अवितास रीसाइक्लिंग हब में वर्तमान करियर अवसर:**\n\n${jobs}\n\nआवेदन करने के लिए वेबसाइट के **करियर (Careers)** पेज पर जाएं या **${COMPANY_INFO.email}** पर संपर्क करें।`
      : `**Current Career Openings at AVITAAS Recycling Hub:**\n\n${jobs}\n\nYou can apply via the **Careers** page on avitaasrecycling.com or email **${COMPANY_INFO.email}**.`;
  }

  // 11. About AVITAAS / Sustainability / Privacy
  if (
    includesAny(q, [
      'about',
      'avitaas',
      'company',
      'who are you',
      'sustainab',
      'environment',
      'esg',
      'privacy',
      'dpdp',
      'अवितास',
      'कंपनी',
      'पर्यावरण',
    ])
  ) {
    return isHi
      ? `**${COMPANY_INFO.legalNameHi}** (${COMPANY_INFO.website}) अंबाला, हरियाणा (ग्राम अब्दुल्लागढ़, तहसील बराड़ा – 133201) में स्थित एक औद्योगिक ई-वेस्ट एवं अपशिष्ट रीसाइक्लिंग कंपनी है।\n\n- **ईपीआर (EPR) प्राधिकरण:** ई-वेस्ट, प्लास्टिक वेस्ट और बैटरी वेस्ट\n- **ISO प्रमाणन:** ISO 9001, 14001, 45001, 27001 और 50001\n- **मुख्य सेवाएं:** ई-वेस्ट रीसाइक्लिंग, नवीनीकरण, टेलीकॉम उपकरण, पीसीबी, केबल एवं वायर, प्लास्टिक रीसाइक्लिंग और औद्योगिक अपशिष्ट प्रबंधन\n- **संपर्क:** ${COMPANY_INFO.phone} | ${COMPANY_INFO.email}`
      : `**${COMPANY_INFO.legalNameEn}** (${COMPANY_INFO.website}) is an industrial e-waste and waste management company headquartered at ${COMPANY_INFO.addressEn}.\n\n- **EPR Authorisations:** E-Waste, Plastic Waste, and Battery Waste\n- **ISO Certifications:** ISO 9001, ISO 14001, ISO 45001, ISO 27001, and ISO 50001\n- **Core Operations:** E-Waste Recycling, E-Waste Refurbishment, Telecom Equipment Recycling, PCB Recycling, Cable & Wire Processing, Plastic Recycling, and Industrial Waste Management\n- **Contact:** ${COMPANY_INFO.phone} | ${COMPANY_INFO.email}`;
  }

  // 12. Strict grounding fallback for off-topic or unpublished questions
  return isHi
    ? `मैं केवल **avitaasrecycling.com** पर उपलब्ध आधिकारिक जानकारी के आधार पर उत्तर दे सकता हूँ।\n\nयह जानकारी वेबसाइट पर उपलब्ध नहीं है। आप अवितास की रीसाइक्लिंग सेवाओं, ई-वेस्ट/प्लास्टिक वेस्ट/बैटरी वेस्ट ईपीआर (EPR), ISO प्रमाणन या अपना स्क्रैप बेचने के बारे में पूछ सकते हैं, या सीधे **${COMPANY_INFO.phone}** अथवा **${COMPANY_INFO.email}** पर संपर्क कर सकते हैं।`
    : `I can only answer questions using official information from **avitaasrecycling.com**.\n\nThat specific detail is not listed on the website. Feel free to ask about AVITAAS's recycling services, EPR for E-Waste, Plastic Waste & Battery Waste, ISO certifications, accepted waste categories, or selling scrap—or contact AVITAAS directly at **${COMPANY_INFO.phone}** or **${COMPANY_INFO.email}**.`;
}
