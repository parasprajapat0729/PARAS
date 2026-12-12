import { CertificateRecord } from '../types';

export const IMAGES = {
  hero: '/src/assets/images/hero_recycling_facility_1796295111050.jpg',
  ewaste: '/src/assets/images/service_ewaste_sorting_1796295111430.jpg',
  pcb: '/src/assets/images/service_pcb_recovery_1796295113097.jpg',
  cable: '/src/assets/images/service_cable_processing_1796295112343.jpg',
  telecom: '/src/assets/images/service_telecom_scrap_1796295114759.jpg',
  plastic: '/src/assets/images/service_plastic_recycling_1796295123863.jpg',
};

export const COMPANY_INFO = {
  legalNameEn: 'AVITAAS RECYCLING HUB PRIVATE LIMITED',
  legalNameHi: 'अवितास रीसाइक्लिंग हब प्राइवेट लिमिटेड',
  shortName: 'AVITAAS',
  website: 'https://avitaasrecycling.com',
  logo: '/assets/aistudio/LOGO.jpg_612b1276.jpeg',
  addressEn: 'Village Abdulagarh, Tehsil Barara, Ambala, Haryana – 133201, India',
  addressHi: 'ग्राम अब्दुल्लागढ़, तहसील बराड़ा, अंबाला, हरियाणा – 133201, भारत',
  phone: '+91 9091555551',
  phoneTel: '+919091555551',
  procurementPhone: '+91 9091555551',
  email: 'avitaasrecyclinghub@gmail.com',
  complianceEmail: 'avitaasrecyclinghub@gmail.com',
  notificationEmails: ['avitaasrecyclinghub@gmail.com', 'pkumar.75036@gmail.com'],
  eprCategoriesEn: ['E-Waste EPR', 'Plastic Waste EPR', 'Battery Waste EPR'],
  eprCategoriesHi: ['ई-वेस्ट ईपीआर', 'प्लास्टिक वेस्ट ईपीआर', 'बैटरी वेस्ट ईपीआर'],
  mapEmbedUrl:
    'https://www.openstreetmap.org/export/embed.html?bbox=76.95%2C30.18%2C77.12%2C30.28&layer=mapnik&marker=30.23%2C77.04',
};

export interface ProcessingStream {
  id: string;
  index: string;
  categoryEn: string;
  categoryHi: string;
  highlightEn: string;
  highlightHi: string;
  scopeEn: string;
  scopeHi: string;
}

export const PROCESSING_STREAMS: ProcessingStream[] = [
  {
    id: 'ewaste-recycling',
    index: '01',
    categoryEn: 'E-Waste Recycling',
    categoryHi: 'ई-वेस्ट रीसाइक्लिंग',
    highlightEn: 'Mechanical Dismantling & Recovery',
    highlightHi: 'मैकेनिकल डिसमेंटलिंग एवं रिकवरी',
    scopeEn: 'Depollution, automated shredding, and closed-loop metal & polymer recovery',
    scopeHi: 'डिपोल्यूशन, स्वचालित श्रेडिंग और क्लोज्ड-लूप धातु व पॉलिमर रिकवरी',
  },
  {
    id: 'ewaste-refurbishment',
    index: '02',
    categoryEn: 'E-Waste Refurbishment',
    categoryHi: 'ई-वेस्ट नवीनीकरण',
    highlightEn: 'Diagnostics & Data Sanitization',
    highlightHi: 'डायग्नोस्टिक्स एवं सुरक्षित डेटा वाइपिंग',
    scopeEn: 'Certified hardware testing, secure erasure, and circular enterprise reuse',
    scopeHi: 'प्रमाणित हार्डवेयर परीक्षण, सुरक्षित डेटा इरेज़र और पुनः उपयोग लाइन',
  },
  {
    id: 'plastic-recycling',
    index: '03',
    categoryEn: 'Plastic Recycling',
    categoryHi: 'प्लास्टिक रीसाइक्लिंग',
    highlightEn: 'ABS, HIPS & Engineering Polymers',
    highlightHi: 'ABS, HIPS एवं इंजीनियरिंग पॉलिमर',
    scopeEn: 'Polymer segregation, washing, and clean regrind & pellet extrusion',
    scopeHi: 'पॉलिमर पृथक्करण, धुलाई और स्वच्छ रीग्राइंड व पेलेट उत्पादन',
  },
  {
    id: 'cable-wire-processing',
    index: '04',
    categoryEn: 'Cable & Wire Processing',
    categoryHi: 'केबल एवं वायर प्रोसेसिंग',
    highlightEn: 'Zero-Burning Dry Granulation',
    highlightHi: 'बिना जलाए ड्राई ग्रैनुलेशन',
    scopeEn: 'High-purity copper & aluminium separation with dust-controlled air tables',
    scopeHi: 'धूल-नियंत्रित एयर टेबल द्वारा उच्च शुद्धता कॉपर एवं एल्युमिनियम पृथक्करण',
  },
];

export const EWASTE_HAZARDS = [
  {
    element: 'Lead (Pb)',
    sourceEn: 'Circuit board solder, CRT glass, lead-acid UPS batteries',
    sourceHi: 'सर्किट बोर्ड सोल्डर, सीआरटी ग्लास, यूपीएस बैटरी',
    riskEn: 'Leaches into soil and groundwater when dumped in landfills, causing severe neurological and kidney damage.',
    riskHi: 'लैंडफिल में फेंकने पर मिट्टी और भूजल को दूषित करता है, जिससे गंभीर तंत्रिका और स्वास्थ्य समस्याएं होती हैं।',
  },
  {
    element: 'Mercury (Hg)',
    sourceEn: 'LCD backlights, relays, industrial switches, sensors',
    sourceHi: 'एलसीडी बैकलाइट, रिले, औद्योगिक स्विच और सेंसर',
    riskEn: 'Vaporizes during informal burning and bioaccumulates in water bodies and food chains.',
    riskHi: 'अनौपचारिक दहन के दौरान वाष्पीकृत होकर जल स्रोतों और खाद्य श्रृंखला में जमा हो जाता है।',
  },
  {
    element: 'Cadmium (Cd)',
    sourceEn: 'Rechargeable batteries, SMD chip resistors, older connectors',
    sourceHi: 'रिचार्जेबल बैटरी, चिप रेसिस्टर और पुराने कनेक्टर',
    riskEn: 'Persistent toxic heavy metal that contaminates agricultural soil and affects respiratory and renal health.',
    riskHi: 'स्थायी विषैली भारी धातु जो कृषि भूमि को प्रदूषित करती है और श्वसन स्वास्थ्य को नुकसान पहुंचाती है।',
  },
  {
    element: 'Brominated Flame Retardants (BFRs)',
    sourceEn: 'Plastic casings of monitors, servers, printers, and cables',
    sourceHi: 'मॉनिटर, सर्वर, प्रिंटर और केबल के प्लास्टिक कवर',
    riskEn: 'Uncontrolled burning releases persistent dioxins and furans into ambient air.',
    riskHi: 'खुले में जलाने पर हवा में अत्यंत विषैले डाइऑक्सिन और फ्यूरान गैसें उत्सर्जित होती हैं।',
  },
];

export const EWASTE_RECOVERABLE_RESOURCES = [
  {
    materialEn: 'Precious Metals (Gold, Silver, Palladium)',
    materialHi: 'कीमती धातुएं (सोना, चांदी, पैलेडियम)',
    sourceEn: 'Server motherboards, telecom RRU/BBU boards, IC chips, gold-finger RAM & edge connectors.',
    sourceHi: 'सर्वर मदरबोर्ड, टेलीकॉम आरआरयू/बीबीयू बोर्ड, आईसी चिप्स और रैम कनेक्टर।',
  },
  {
    materialEn: 'Base Metals (Copper, Aluminium, Steel)',
    materialHi: 'आधार धातुएं (तांबा, एल्युमिनियम, स्टील)',
    sourceEn: 'Power & telecom cables, transformer windings, heat sinks, server chassis, and motor coils.',
    sourceHi: 'पावर व टेलीकॉम केबल, ट्रांसफॉर्मर वाइंडिंग, हीट सिंक, सर्वर चेसिस और मोटर कॉइल।',
  },
  {
    materialEn: 'Engineering Plastics (ABS, HIPS, PC)',
    materialHi: 'इंजीनियरिंग प्लास्टिक (ABS, HIPS, PC)',
    sourceEn: 'IT enclosures, printer bodies, telecom cabinets, and electrical switchgear housings.',
    sourceHi: 'आईटी केसिंग, प्रिंटर बॉडी, टेलीकॉम कैबिनेट और इलेक्ट्रिकल स्विचगियर बॉक्स।',
  },
  {
    materialEn: 'Reusable Enterprise IT Components',
    materialHi: 'पुनः उपयोग योग्य एंटरप्राइज आईटी घटक',
    sourceEn: 'Tested laptops, workstations, enterprise drives (after certified data wipe), and networking switches.',
    sourceHi: 'परीक्षित लैपटॉप, वर्कस्टेशन, सुरक्षित डेटा वाइप के बाद हार्डवेयर और नेटवर्किंग स्विच।',
  },
];

export const EWASTE_LIFECYCLE_STEPS = [
  {
    step: '01',
    titleEn: 'Compliant Collection & Reverse Logistics',
    titleHi: 'वैधानिक संग्रहण एवं रिवर्स लॉजिस्टिक्स',
    descEn: 'Scheduled pickups from corporate offices, data centers, telecom circles, and factories with Form-6 manifest documentation.',
    descHi: 'कॉर्पोरेट ऑफिस, डेटा सेंटर, टेलीकॉम सर्कल और कारखानों से फॉर्म-6 दस्तावेज़ के साथ निर्धारित पिकअप।',
  },
  {
    step: '02',
    titleEn: 'Gated Intake & Electronic Weighment',
    titleHi: 'गेटेड एंट्री एवं इलेक्ट्रॉनिक वेमेंट',
    descEn: 'Every consignment is digitally weighed, photographed, barcoded, and logged against its unique supplier offer ID.',
    descHi: 'प्रत्येक खेप का डिजिटल तौल, लॉट टैगिंग और यूनिक ऑफर आईडी के साथ पारदर्शी रिकॉर्डिंग।',
  },
  {
    step: '03',
    titleEn: 'Secure Data Destruction & Triage',
    titleHi: 'सुरक्षित डेटा नष्ट करना एवं ग्रेडिंग',
    descEn: 'Storage media undergoes certified software sanitization or physical degaussing/shredding; viable IT hardware routes to refurbishment.',
    descHi: 'स्टोरेज डिवाइस का प्रमाणित डेटा वाइप या भौतिक श्रेडिंग; उपयोगी उपकरणों का नवीनीकरण परीक्षण।',
  },
  {
    step: '04',
    titleEn: 'Depollution & Hazardous Isolation',
    titleHi: 'डिपोल्यूशन एवं हानिकारक तत्व पृथक्करण',
    descEn: 'Batteries, capacitors, toner cartridges, and mercury-bearing components are safely removed before mechanical processing.',
    descHi: 'मैकेनिकल प्रोसेसिंग से पहले बैटरी, कैपेसिटर और अन्य खतरनाक घटकों का सुरक्षित पृथक्करण।',
  },
  {
    step: '05',
    titleEn: 'Mechanical Separation & Resource Recovery',
    titleHi: 'मैकेनिकल सेपरेशन एवं धातु रिकवरी',
    descEn: 'Dry shredding, magnetic/eddy-current sorting, electrostatic PCB beneficiation, and air-table cable granulation recover clean fractions.',
    descHi: 'ड्राई श्रेडिंग, चुंबकीय और इलेक्ट्रोस्टैटिक सेपरेशन से शुद्ध धातु और पॉलिमर की पुनर्प्राप्ति।',
  },
  {
    step: '06',
    titleEn: 'EPR Documentation & Green Certificates',
    titleHi: 'ईपीआर दस्तावेज़ एवं रीसाइक्लिंग प्रमाण-पत्र',
    descEn: 'Complete audit trail, GST settlement, weighment records, and recycling certificates aligned with E-Waste (Management) Rules, 2022.',
    descHi: 'ई-वेस्ट (प्रबंधन) नियम, 2022 के अनुरूप ऑडिट ट्रेल, वेमेंट रिकॉर्ड और रीसाइक्लिंग प्रमाण-पत्र।',
  },
];

export interface ServiceItem {
  slug: string;
  index: string;
  titleEn: string;
  titleHi: string;
  shortEn: string;
  shortHi: string;
  descriptionEn: string;
  descriptionHi: string;
  image: string;
  seoKeyword: string;
  processStepsEn: string[];
  processStepsHi: string[];
  acceptedMaterialsEn: string[];
  acceptedMaterialsHi: string[];
  environmentalBenefitEn: string;
  environmentalBenefitHi: string;
  complianceNoteEn: string;
  complianceNoteHi: string;
}

export const SERVICES: ServiceItem[] = [
  {
    slug: 'e-waste-recycling',
    index: '01',
    titleEn: 'E-Waste Recycling',
    titleHi: 'ई-वेस्ट रीसाइक्लिंग',
    shortEn: 'Industrial-scale dismantling, shredding, and compliant material recovery for end-of-life electronics across India.',
    shortHi: 'भारत भर में अनुपयोगी इलेक्ट्रॉनिक उपकरणों का औद्योगिक स्तर पर विघटन, श्रेडिंग और प्रमाणित सामग्री रिकवरी।',
    descriptionEn:
      'AVITAAS operates a dedicated industrial e-waste recycling plant at Ambala, Haryana engineered for bulk corporate IT fleets, OEM manufacturing rejects, and institutional electronic scrap. Every consignment is logged through gated weighment, depolluted to isolate hazardous components like batteries and capacitors, and processed via closed-loop mechanical separation to recover metals and polymers responsibly.',
    descriptionHi:
      'अवितास अंबाला, हरियाणा में एक आधुनिक औद्योगिक ई-वेस्ट रीसाइक्लिंग संयंत्र संचालित करता है जो कॉर्पोरेट आईटी उपकरण, ओईएम रिजेक्ट्स और संस्थागत इलेक्ट्रॉनिक स्क्रैप के सुरक्षित प्रबंधन के लिए निर्मित है। प्रत्येक खेप को डिजिटल वेमेंट, सुरक्षित पृथक्करण और क्लोज्ड-लूप मैकेनिकल प्रोसेसिंग के माध्यम से संसाधित किया जाता है।',
    image: IMAGES.ewaste,
    seoKeyword: 'E-Waste Recycling Company in India',
    processStepsEn: [
      'Gate entry logging, Form-6 manifest verification & digital weighbridge measurement',
      'Depollution and safe isolation of batteries, capacitors, toners, and mercury lamps',
      'Certified IT asset data sanitization or physical drive shredding for enterprise security',
      'Automated multi-stage shredding with magnetic and eddy-current metal sorting',
      'Certified material recovery documentation and destruction certificates for EPR audits',
    ],
    processStepsHi: [
      'गेट एंट्री लॉगिंग, फॉर्म-6 मैनिफेस्ट सत्यापन और डिजिटल वेमेंट',
      'बैटरी, कैपेसिटर, टोनर और हानिकारक घटकों का सुरक्षित पृथक्करण',
      'एंटरप्राइज डेटा सुरक्षा हेतु प्रमाणित डेटा वाइपिंग या भौतिक श्रेडिंग',
      'स्वचालित मल्टी-स्टेज श्रेडिंग और चुंबकीय धातु पृथक्करण',
      'ईपीआर ऑडिट हेतु प्रमाणित रीसाइक्लिंग एवं सामग्री रिकवरी दस्तावेज़',
    ],
    acceptedMaterialsEn: ['Enterprise Servers & Storage Arrays', 'Desktops, Laptops & Workstations', 'Printers, Copiers & POS Terminals', 'Power Supplies, UPS & Consumer Electronics'],
    acceptedMaterialsHi: ['एंटरप्राइज सर्वर एवं स्टोरेज', 'डेस्कटॉप, लैपटॉप एवं वर्कस्टेशन', 'प्रिंटर, कॉपियर एवं पीओएस मशीनें', 'यूपीएस, पावर सप्लाई एवं इलेक्ट्रॉनिक उपकरण'],
    environmentalBenefitEn: 'Diverts toxic heavy metals including lead, mercury, cadmium, and brominated flame retardants away from landfills while returning high-purity metals and plastics to circular supply chains.',
    environmentalBenefitHi: 'सीसा, पारा और कैडमियम जैसी विषैली भारी धातुओं को लैंडफिल में जाने से रोकता है और शुद्ध धातु व पॉलिमर को पुनः उपयोग के लिए लौटाता है।',
    complianceNoteEn: 'Aligned with E-Waste (Management) Rules, 2022 and subsequent CPCB / HSPCB operating authorisations.',
    complianceNoteHi: 'ई-वेस्ट (प्रबंधन) नियम, 2022 तथा सीपीसीबी एवं एचएसपीसीबी के दिशानिर्देशों के पूर्णतः अनुरूप।',
  },
  {
    slug: 'e-waste-refurbishment',
    index: '02',
    titleEn: 'E-Waste Refurbishment',
    titleHi: 'ई-वेस्ट नवीनीकरण (रिफर्बिशमेंट)',
    shortEn: 'Structured diagnostics, secure data sanitization, and component-level restoration for reusable IT assets.',
    shortHi: 'पुनः उपयोग योग्य आईटी उपकरणों का सुरक्षित डेटा वाइपिंग, डायग्नोस्टिक्स और घटक-स्तरीय नवीनीकरण।',
    descriptionEn:
      'Our dedicated technical diagnostics bays extend the functional life of enterprise laptops, servers, networking switches, and workstations. Assets undergo NIST-aligned data erasure, thermal and load diagnostics, and graded component replacement before re-entering circular enterprise supply chains.',
    descriptionHi:
      'हमारी समर्पित तकनीकी प्रयोगशालाएं कॉर्पोरेट लैपटॉप, सर्वर, नेटवर्किंग स्विच और वर्कस्टेशन का सुरक्षित डेटा इरेज़र और गुणवत्ता परीक्षण करके उन्हें पुनः उपयोग के योग्य बनाती हैं।',
    image: IMAGES.hero,
    seoKeyword: 'E-Waste Refurbishment',
    processStepsEn: [
      'Asset serialization, intake grading & cosmetic/hardware triage',
      'Certified multi-pass data sanitization with audit wipe reports',
      'Component replacement, BIOS validation & stress-testing',
      'Packaging and circular remarketing or responsible recycling of non-viable units',
    ],
    processStepsHi: [
      'एसेट सीरियलाइज़ेशन और हार्डवेयर ग्रेडिंग',
      'प्रमाणित डेटा सैनिटाइजेशन एवं वाइप रिपोर्ट',
      'घटक प्रतिस्थापन और स्ट्रेस टेस्टिंग',
      'सर्कुलर पुनः उपयोग अथवा अनुपयोगी इकाइयों की सुरक्षित रीसाइक्लिंग',
    ],
    acceptedMaterialsEn: ['Corporate Laptops & Ultrabooks', 'Enterprise Rack Servers', 'LCD/LED Monitors & Docks', 'Enterprise Routers & Managed Switches'],
    acceptedMaterialsHi: ['कॉर्पोरेट लैपटॉप', 'एंटरप्राइज रैक सर्वर', 'मॉनिटर एवं डॉकिंग स्टेशन', 'एंटरप्राइज राउटर एवं स्विच'],
    environmentalBenefitEn: 'Extending a commercial workstation lifecycle by 3 years cuts embodied carbon emissions by over 60% compared to virgin manufacturing.',
    environmentalBenefitHi: 'व्यावसायिक कंप्यूटर का जीवनकाल 3 वर्ष बढ़ाने से नए निर्माण की तुलना में 60% से अधिक कार्बन उत्सर्जन कम होता है।',
    complianceNoteEn: 'Operated under approved E-Waste Refurbishment scope with traceable serial-level asset accounting.',
    complianceNoteHi: 'सीरियल-स्तरीय एसेट ट्रैकिंग के साथ अनुमोदित ई-वेस्ट नवीनीकरण मानकों के अंतर्गत संचालित।',
  },
  {
    slug: 'telecom-equipment-recycling',
    index: '03',
    titleEn: 'Telecom Equipment Recycling',
    titleHi: 'टेलीकॉम उपकरण रीसाइक्लिंग',
    shortEn: 'Pan-India procurement and compliant dismantling of decommissioned RRU, BBU, BTS, and core telecom networks.',
    shortHi: 'डीकमीशन किए गए RRU, BBU, BTS और कोर टेलीकॉम नेटवर्क उपकरणों की संपूर्ण भारत से खरीद और सुरक्षित रीसाइक्लिंग।',
    descriptionEn:
      'Telecom infrastructure upgrades (4G/5G rollouts) generate high-density metallic and electronic scrap across circles. AVITAAS offers structured pan-India B2B procurement, circle-level pickup scheduling, weighment transparency, and specialized recovery for telecom operators, tower companies, and OEM integrators.',
    descriptionHi:
      '4G/5G अपग्रेड के दौरान निकलने वाले टेलीकॉम स्क्रैप के लिए अवितास पूरे भारत में बी2बी खरीद, सर्कल-स्तरीय पिकअप, पारदर्शी तौल और विशेषज्ञ धातु रिकवरी सेवाएं प्रदान करता है।',
    image: IMAGES.telecom,
    seoKeyword: 'Telecom Scrap Buyer in India',
    processStepsEn: [
      'Circle warehouse inspection & batch lot grading (RRU, BBU, BTS, Microwave)',
      'Scheduled GPS-dispatched pickup and Form-6 / manifest documentation',
      'Aluminum chassis separation, RF filter extraction & high-grade PCB recovery',
      'Full financial settlement with weighment slips and recycling certificates',
    ],
    processStepsHi: [
      'वेयरहाउस निरीक्षण एवं लॉट ग्रेडिंग (RRU, BBU, BTS)',
      'निर्धारित वाहन पिकअप एवं वैधानिक दस्तावेज़ीकरण',
      'एल्युमिनियम चेसिस, आरएफ फिल्टर और उच्च-ग्रेड पीसीबी पृथक्करण',
      'वेमेंट स्लिप और रीसाइक्लिंग प्रमाण-पत्र के साथ पारदर्शी भुगतान',
    ],
    acceptedMaterialsEn: ['Remote Radio Units (RRU)', 'Baseband Units (BBU)', 'BTS Cabinets & Rectifiers', 'Core Switches, Optical Transceivers & Microwave Links'],
    acceptedMaterialsHi: ['रिमोट रेडियो यूनिट्स (RRU)', 'बेसबैंड यूनिट्स (BBU)', 'बीटीएस कैबिनेट एवं रेक्टिफायर', 'कोर स्विच एवं माइक्रोवेव लिंक'],
    environmentalBenefitEn: 'Recovers high-purity aluminum housings, silver-plated cavities, and precious-metal-bearing telecom boards without open burning or acid dumping.',
    environmentalBenefitHi: 'बिना किसी प्रदूषण के उच्च शुद्धता वाले एल्युमिनियम, सिल्वर कैविटी और कीमती धातु युक्त टेलीकॉम बोर्ड की सुरक्षित रिकवरी।',
    complianceNoteEn: 'Full chain-of-custody documentation compatible with telecom operator EHS and CPCB reporting mandates.',
    complianceNoteHi: 'टेलीकॉम ऑपरेटरों के ईएचएस और सीपीसीबी रिपोर्टिंग मानकों के अनुरूप पूर्ण चेन-ऑफ-कस्टडी दस्तावेज़।',
  },
  {
    slug: 'pcb-recycling',
    index: '04',
    titleEn: 'PCB Recycling',
    titleHi: 'पीसीबी (प्रिंटेड सर्किट बोर्ड) रीसाइक्लिंग',
    shortEn: 'High-yield mechanical beneficiation and precious metal recovery from motherboards and industrial assemblies.',
    shortHi: 'मदरबोर्ड और औद्योगिक इलेक्ट्रॉनिक असेंबली से उच्च-दक्षता वाली मैकेनिकल प्रोसेसिंग और धातु रिकवरी।',
    descriptionEn:
      'Printed circuit boards contain concentrated copper, gold, silver, palladium, and tin embedded in fiberglass resin. AVITAAS employs dry mechanical pulverization, electrostatic separation, and dust-controlled air classification to extract clean metallic concentrates without toxic open-air chemical leaching.',
    descriptionHi:
      'प्रिंटेड सर्किट बोर्ड में तांबा, सोना, चांदी और पैलेडियम जैसी मूल्यवान धातुएं होती हैं। अवितास ड्राई मैकेनिकल पल्मराइजेशन और इलेक्ट्रोस्टैटिक सेपरेशन तकनीक द्वारा बिना विषैले उत्सर्जन के धातु संकेंद्रण प्राप्त करता है।',
    image: IMAGES.pcb,
    seoKeyword: 'PCB Recycling Company',
    processStepsEn: [
      'Grade classification (Telecom boards, Server motherboards, IC-rich & power PCBs)',
      'Controlled depopulation of hazardous electrolytic components',
      'Dry multi-stage shredding & electrostatic copper/precious-metal concentration',
      'Closed-baghouse air filtration ensuring zero particulate discharge',
    ],
    processStepsHi: [
      'ग्रेड वर्गीकरण (टेलीकॉम बोर्ड, सर्वर मदरबोर्ड, आईसी बोर्ड)',
      'हानिकारक घटकों का नियंत्रित पृथक्करण',
      'ड्राई श्रेडिंग एवं इलेक्ट्रोस्टैटिक धातु संकेंद्रण',
      'शून्य धूल उत्सर्जन के लिए क्लोज्ड बैगहाउस एयर फिल्ट्रेशन',
    ],
    acceptedMaterialsEn: ['Server & Telecom High-Grade PCBs', 'Desktop & Laptop Motherboards', 'RAM Modules, Finger Cards & Processors', 'Industrial Automation Control Boards'],
    acceptedMaterialsHi: ['सर्वर एवं टेलीकॉम उच्च-ग्रेड पीसीबी', 'डेस्कटॉप एवं लैपटॉप मदरबोर्ड', 'रैम मॉड्यूल, कार्ड एवं प्रोसेसर', 'औद्योगिक ऑटोमेशन कंट्रोल बोर्ड'],
    environmentalBenefitEn: 'Urban mining of 1 metric ton of high-grade PCBs recovers significantly more gold and copper than mining 100 tons of raw ore.',
    environmentalBenefitHi: '1 मीट्रिक टन उच्च-ग्रेड पीसीबी की रीसाइक्लिंग से कच्चे अयस्क के खनन की तुलना में कहीं अधिक तांबा और सोना सुरक्षित रूप से प्राप्त होता है।',
    complianceNoteEn: 'Zero-effluent mechanical dry separation aligned with Haryana SPCB air emission limits.',
    complianceNoteHi: 'हरियाणा राज्य प्रदूषण नियंत्रण बोर्ड के वायु उत्सर्जन मानकों के अनुरूप शून्य-अपशिष्ट ड्राई सेपरेशन।',
  },
  {
    slug: 'cable-wire-recycling',
    index: '05',
    titleEn: 'Cable & Wire Processing',
    titleHi: 'केबल एवं वायर प्रोसेसिंग',
    shortEn: 'Automated dry granulation producing bright, high-purity copper and aluminium granules without open burning.',
    shortHi: 'बिना जलाए स्वचालित ड्राई ग्रैनुलेशन लाइन द्वारा उच्च शुद्धता वाले कॉपर और एल्युमिनियम ग्रैन्यूल्स।',
    descriptionEn:
      'Instead of hazardous open burning of insulation, AVITAAS processes insulated copper cables, armoured power cables, telecom harnesses, and aluminium conductors through automated dry granulators and air-gravity tables—delivering clean metallic granules and reusable PVC/XLPE jacket fractions.',
    descriptionHi:
      'केबल जलाने की हानिकारक प्रक्रिया के बजाय, अवितास स्वचालित ड्राई ग्रैनुलेटर और एयर-ग्रैविटी टेबल का उपयोग करके तांबे, एल्युमिनियम और पीवीसी इन्सुलेशन को उच्च शुद्धता के साथ अलग करता है।',
    image: IMAGES.cable,
    seoKeyword: 'Cable and Wire Recycling',
    processStepsEn: [
      'Incoming cable sorting by conductor metal (Copper vs. Aluminium) and armouring',
      'Pre-shredding and steel armour magnetic extraction',
      'High-speed granulation & air-density separation table',
      'Packaging of clean copper/aluminium chop and segregated polymer sheathing',
    ],
    processStepsHi: [
      'धातु के अनुसार केबल छंटाई (कॉपर बनाम एल्युमिनियम)',
      'प्री-श्रेडिंग और स्टील आर्मर का चुंबकीय पृथक्करण',
      'हाई-स्पीड ग्रैनुलेशन और एयर-डेंसिटी टेबल सेपरेशन',
      'शुद्ध कॉपर/एल्युमिनियम ग्रैन्यूल्स और पॉलिमर की पैकेजिंग',
    ],
    acceptedMaterialsEn: ['Insulated Copper Power & Control Cables', 'Telecom Jelly-Filled & Feeder Cables', 'Aluminium Overhead & Armoured Conductors', 'Automotive & Appliance Wiring Harnesses'],
    acceptedMaterialsHi: ['इंसुलेटेड कॉपर पावर एवं कंट्रोल केबल', 'टेलीकॉम फीडर केबल', 'एल्युमिनियम आर्मर्ड कंडक्टर', 'ऑटोमोटिव एवं उपकरण वायरिंग हार्नेस'],
    environmentalBenefitEn: 'Eliminates dioxin and furan emissions caused by illegal cable burning while returning furnace-ready copper to Indian industry.',
    environmentalBenefitHi: 'केबल जलाने से होने वाले विषैले डाइऑक्सिन उत्सर्जन को समाप्त करता है और उद्योग को तैयार तांबा लौटाता है।',
    complianceNoteEn: 'Dedicated dry wire processing line operated under verified CTO scope and air pollution controls.',
    complianceNoteHi: 'अनुमोदित सीटीओ और वायु प्रदूषण नियंत्रण मानकों के अंतर्गत संचालित ड्राई वायर प्रोसेसिंग लाइन।',
  },
  {
    slug: 'plastic-recycling',
    index: '06',
    titleEn: 'Plastic Recycling',
    titleHi: 'प्लास्टिक रीसाइक्लिंग',
    shortEn: 'Recovery of clean ABS, HIPS, and polycarbonate engineering polymers from electronic housings.',
    shortHi: 'इलेक्ट्रॉनिक उपकरणों के कवर से स्वच्छ ABS, HIPS और पॉलीकार्बोनेट इंजीनियरिंग पॉलिमर की रीसाइक्लिंग।',
    descriptionEn:
      'Electronic enclosures represent a substantial portion of e-waste by weight. Our dedicated polymer recycling division separates brominated from non-brominated plastics, washes and sorts ABS, HIPS, PC, and PP fractions, and extrudes uniform regrind and pellets for industrial molding.',
    descriptionHi:
      'इलेक्ट्रॉनिक अपशिष्ट में प्लास्टिक का बड़ा हिस्सा होता है। हमारा समर्पित पॉलिमर रीसाइक्लिंग डिवीजन ABS, HIPS और पॉलीकार्बोनेट को अलग कर औद्योगिक उपयोग हेतु उच्च-गुणवत्ता वाले ग्रैन्यूल्स तैयार करता है।',
    image: IMAGES.plastic,
    seoKeyword: 'Plastic Recycling',
    processStepsEn: [
      'Polymer identification and segregation of ABS, HIPS, PC-ABS, and PP housings',
      'Size reduction via heavy-duty granulators and metallic contaminant removal',
      'Density sink-float separation and hot-wash cleaning',
      'Extrusion pelletizing and batch MFI quality verification',
    ],
    processStepsHi: [
      'ABS, HIPS, PC-ABS और PP प्लास्टिक की पहचान व छंटाई',
      'हैवी-ड्यूटी ग्रैनुलेशन एवं धातु अशुद्धियों को हटाना',
      'डेंसिटी सेपरेशन और हॉट-वॉश क्लीनिंग',
      'एक्सट्रूज़न पेलेटाइजिंग और गुणवत्ता परीक्षण',
    ],
    acceptedMaterialsEn: ['IT & Monitor ABS/HIPS Housings', 'Printer & Copier Polymer Casings', 'Telecom & Electrical Enclosures', 'Eligible Industrial Injection-Molding Rejects'],
    acceptedMaterialsHi: ['आईटी और मॉनिटर के ABS/HIPS केसिंग', 'प्रिंटर और कॉपियर प्लास्टिक कवर', 'टेलीकॉम एवं इलेक्ट्रिकल बॉक्स', 'योग्य औद्योगिक प्लास्टिक स्क्रैप'],
    environmentalBenefitEn: 'Replaces virgin petroleum-derived engineering resins, cutting polymer manufacturing energy consumption by up to 75%.',
    environmentalBenefitHi: 'वर्जिन पेट्रोलियम प्लास्टिक के स्थान पर पुनःचक्रित पॉलिमर प्रदान कर 75% तक ऊर्जा की बचत करता है।',
    complianceNoteEn: 'Compliant with Plastic Waste Management Rules and E-Waste polymer recovery guidelines.',
    complianceNoteHi: 'प्लास्टिक अपशिष्ट प्रबंधन नियमों और ई-वेस्ट पॉलिमर रिकवरी मानकों के अनुरूप।',
  },
  {
    slug: 'industrial-waste-management',
    index: '07',
    titleEn: 'Industrial Waste Management',
    titleHi: 'औद्योगिक अपशिष्ट प्रबंधन',
    shortEn: 'Authorized B2B industrial scrap management, documentation, and circular material recovery for factories.',
    shortHi: 'कारखानों और निर्माताओं के लिए अधिकृत औद्योगिक स्क्रैप प्रबंधन, दस्तावेज़ीकरण और सामग्री रिकवरी।',
    descriptionEn:
      'Manufacturing plants across Haryana, Punjab, Himachal Pradesh, and NCR rely on AVITAAS for transparent, compliant clearance of electrical switchgear, production line rejects, industrial motors, mixed ferrous/non-ferrous scrap, and eligible waste streams under valid regulatory authorisations.',
    descriptionHi:
      'हरियाणा, पंजाब, हिमाचल प्रदेश और एनसीआर के उद्योग इलेक्ट्रिकल स्विचगियर, मोटर, उत्पादन रिजेक्ट्स और अनुमोदित औद्योगिक अपशिष्ट के पारदर्शी और वैधानिक निस्तारण के लिए अवितास पर भरोसा करते हैं।',
    image: IMAGES.hero,
    seoKeyword: 'Industrial Waste Management',
    processStepsEn: [
      'On-site waste audit & authorization compatibility check',
      'Dedicated B2B contract pricing and scheduled factory clearance',
      'Weighbridge verification, GST billing & compliance manifests',
      'Circular recovery reporting for annual ESG and pollution board filings',
    ],
    processStepsHi: [
      'ऑन-साइट अपशिष्ट ऑडिट और प्राधिकरण जांच',
      'समर्पित बी2बी अनुबंध मूल्य निर्धारण और नियमित क्लियरेंस',
      'वेब्रिज सत्यापन, जीएसटी बिलिंग और वैधानिक मैनिफेस्ट',
      'वार्षिक ईएसजी और प्रदूषण बोर्ड रिपोर्टिंग हेतु रिकवरी प्रमाण-पत्र',
    ],
    acceptedMaterialsEn: ['Industrial Motors, Transformers & Switchgear', 'Factory Electrical Panels & Busbars', 'OEM Electronic Production Scrap', 'Eligible Authorized Industrial Waste Categories'],
    acceptedMaterialsHi: ['औद्योगिक मोटर, ट्रांसफॉर्मर एवं स्विचगियर', 'फैक्ट्री इलेक्ट्रिकल पैनल और बसबार', 'ओईएम इलेक्ट्रॉनिक उत्पादन स्क्रैप', 'अनुमोदित औद्योगिक अपशिष्ट श्रेणियां'],
    environmentalBenefitEn: 'Creates auditable zero-landfill waste diversion programs for manufacturing facilities across North India.',
    environmentalBenefitHi: 'उत्तर भारत के औद्योगिक संयंत्रों के लिए ऑडिट-योग्य ज़ीरो-लैंडफिल अपशिष्ट प्रबंधन सुनिश्चित करता है।',
    complianceNoteEn: 'Strictly governed by Hazardous and Other Wastes Rules and applicable HSPCB consents.',
    complianceNoteHi: 'खतरनाक एवं अन्य अपशिष्ट नियमों तथा लागू एचएसपीसीबी स्वीकृतियों के अधीन संचालित।',
  },
];

export interface WasteCategory {
  id: string;
  titleEn: string;
  titleHi: string;
  summaryEn: string;
  summaryHi: string;
  image: string;
  itemsEn: string[];
  itemsHi: string[];
  preferredUnits: string;
  recoveryHighlightEn: string;
  recoveryHighlightHi: string;
}

export const WASTE_CATEGORIES: WasteCategory[] = [
  {
    id: 'it-equipment',
    titleEn: 'IT Equipment',
    titleHi: 'आईटी उपकरण (IT Equipment)',
    summaryEn: 'End-of-life enterprise computing hardware, data center assets, and corporate office electronics.',
    summaryHi: 'कॉर्पोरेट ऑफिस इलेक्ट्रॉनिक्स, डेटा सेंटर सर्वर और अनुपयोगी कंप्यूटर हार्डवेयर।',
    image: IMAGES.ewaste,
    itemsEn: ['Servers & Storage Racks', 'Laptops & Ultrabooks', 'Desktop Computers & Workstations', 'Computer Accessories, Monitors & Peripherals'],
    itemsHi: ['सर्वर एवं स्टोरेज रैक', 'लैपटॉप एवं अल्ट्राबुक', 'डेस्कटॉप कंप्यूटर एवं वर्कस्टेशन', 'कंप्यूटर एक्सेसरीज़ एवं मॉनिटर'],
    preferredUnits: 'KG / MT / Units',
    recoveryHighlightEn: 'Data sanitization option + up to 96% material recovery',
    recoveryHighlightHi: 'डेटा सैनिटाइजेशन विकल्प + 96% तक सामग्री रिकवरी',
  },
  {
    id: 'telecom-equipment',
    titleEn: 'Telecom Equipment',
    titleHi: 'टेलीकॉम उपकरण (Telecom Equipment)',
    summaryEn: 'Decommissioned cellular tower infrastructure, radio units, and enterprise networking systems.',
    summaryHi: 'डीकमीशन किए गए सेलुलर टावर उपकरण, रेडियो यूनिट और एंटरप्राइज नेटवर्किंग डिवाइस।',
    image: IMAGES.telecom,
    itemsEn: ['RRU (Remote Radio Units)', 'BBU (Baseband Units)', 'BTS Equipment & Cabinets', 'Telecom Network Equipment & Networking Devices'],
    itemsHi: ['आरआरयू (Remote Radio Units)', 'बीबीयू (Baseband Units)', 'बीटीएस उपकरण एवं कैबिनेट', 'टेलीकॉम नेटवर्क एवं नेटवर्किंग डिवाइस'],
    preferredUnits: 'MT / Lots / Pieces',
    recoveryHighlightEn: 'Pan-India circle pickup & verified Form-6 manifest',
    recoveryHighlightHi: 'संपूर्ण भारत से पिकअप और सत्यापित फॉर्म-6 मैनिफेस्ट',
  },
  {
    id: 'electronic-components',
    titleEn: 'Electronic Components',
    titleHi: 'इलेक्ट्रॉनिक घटक (Electronic Components)',
    summaryEn: 'High-grade and mixed circuit boards, populated assemblies, and semiconductor scrap.',
    summaryHi: 'उच्च-ग्रेड एवं मिश्रित प्रिंटेड सर्किट बोर्ड, मदरबोर्ड और इलेक्ट्रॉनिक असेंबली।',
    image: IMAGES.pcb,
    itemsEn: ['Printed Circuit Boards (PCBs)', 'Server & Desktop Motherboards', 'Populated Electronic Assemblies', 'ICs, Connectors & Electronic Components'],
    itemsHi: ['प्रिंटेड सर्किट बोर्ड (PCBs)', 'सर्वर एवं डेस्कटॉप मदरबोर्ड', 'इलेक्ट्रॉनिक असेंबली', 'आईसी, कनेक्टर एवं इलेक्ट्रॉनिक घटक'],
    preferredUnits: 'KG / MT',
    recoveryHighlightEn: 'Dry electrostatic precious & base metal beneficiation',
    recoveryHighlightHi: 'ड्राई इलेक्ट्रोस्टैटिक धातु संकेंद्रण तकनीक',
  },
  {
    id: 'electrical-waste',
    titleEn: 'Electrical Waste',
    titleHi: 'इलेक्ट्रिकल अपशिष्ट (Electrical Waste)',
    summaryEn: 'Insulated copper and aluminium cables, industrial motors, switchgear, and conductors.',
    summaryHi: 'इंसुलेटेड कॉपर व एल्युमिनियम केबल, औद्योगिक मोटर और इलेक्ट्रिकल घटक।',
    image: IMAGES.cable,
    itemsEn: ['Copper Cables & Control Wires', 'Aluminium Cables & Conductors', 'Electric Motors & Coils', 'Switchgear & Electrical Components'],
    itemsHi: ['कॉपर केबल एवं वायर', 'एल्युमिनियम केबल एवं कंडक्टर', 'इलेक्ट्रिक मोटर एवं कॉइल', 'स्विचगियर एवं इलेक्ट्रिकल घटक'],
    preferredUnits: 'KG / MT',
    recoveryHighlightEn: 'Zero-burning dry cable granulation & clean conductor recovery',
    recoveryHighlightHi: 'बिना जलाए ड्राई केबल ग्रैनुलेशन एवं शुद्ध धातु रिकवरी',
  },
  {
    id: 'plastic-waste',
    titleEn: 'Plastic Waste',
    titleHi: 'प्लास्टिक अपशिष्ट (Plastic Waste)',
    summaryEn: 'Eligible recyclable engineering polymers and dismantled electronic plastic housings.',
    summaryHi: 'पुनःचक्रण योग्य इंजीनियरिंग पॉलिमर और इलेक्ट्रॉनिक उपकरणों के प्लास्टिक घटक।',
    image: IMAGES.plastic,
    itemsEn: ['Eligible Recyclable Plastic Materials', 'Electronic Plastic Components (ABS / HIPS)', 'Polycarbonate & Industrial Casings', 'Sorted Post-Industrial Polymer Scrap'],
    itemsHi: ['योग्य पुनःचक्रण प्लास्टिक सामग्री', 'इलेक्ट्रॉनिक प्लास्टिक घटक (ABS / HIPS)', 'पॉलीकार्बोनेट एवं औद्योगिक केसिंग', 'छंटा हुआ औद्योगिक पॉलिमर स्क्रैप'],
    preferredUnits: 'KG / MT',
    recoveryHighlightEn: 'Dedicated polymer washing, sorting & pellet extrusion',
    recoveryHighlightHi: 'समर्पित पॉलिमर धुलाई, छंटाई और पेलेट उत्पादन',
  },
  {
    id: 'industrial-waste',
    titleEn: 'Industrial Waste',
    titleHi: 'औद्योगिक अपशिष्ट (Industrial Waste)',
    summaryEn: 'Applicable industrial waste categories accepted strictly under relevant regulatory authorisations.',
    summaryHi: 'संबंधित वैधानिक प्राधिकरणों के अंतर्गत स्वीकार्य औद्योगिक अपशिष्ट श्रेणियां।',
    image: IMAGES.hero,
    itemsEn: ['OEM Electronic Manufacturing Rejects', 'Industrial Electrical & Control Panels', 'Plant Decommissioning Metallic Scrap', 'Authorized Non-Hazardous & Regulated Industrial Streams'],
    itemsHi: ['ओईएम इलेक्ट्रॉनिक निर्माण रिजेक्ट्स', 'औद्योगिक इलेक्ट्रिकल एवं कंट्रोल पैनल', 'संयंत्र डीकमीशनिंग धातु स्क्रैप', 'अधिकृत औद्योगिक अपशिष्ट श्रेणियां'],
    preferredUnits: 'MT / Lots',
    recoveryHighlightEn: 'Contractual B2B clearance & complete compliance trail',
    recoveryHighlightHi: 'अनुबंध आधारित बी2बी क्लियरेंस और पूर्ण अनुपालन रिकॉर्ड',
  },
];

export const DEFAULT_CERTIFICATES: CertificateRecord[] = [
  {
    id: 'cert-cpcb-ewaste',
    titleEn: 'EPR Authorisation — E-Waste Recycling',
    titleHi: 'ईपीआर प्राधिकरण — ई-वेस्ट रीसाइक्लिंग',
    authority: 'Central Pollution Control Board (CPCB), MoEF&CC',
    certificateNumber: 'CPCB E-Waste EPR Registration',
    category: 'EPR Authorisation',
    issueDate: '',
    validUntil: '',
    scopeEn: 'Authorized Extended Producer Responsibility (EPR) recycler for E-Waste under E-Waste (Management) Rules, 2022 and amendments, supporting EPR credit generation and compliant corporate recycling.',
    scopeHi: 'ई-वेस्ट (प्रबंधन) नियम, 2022 के अंतर्गत अधिकृत ईपीआर (EPR) ई-वेस्ट रीसाइक्लर पंजीकरण एवं ईपीआर अनुपालन।',
    isActive: true,
    isPublic: true,
  },
  {
    id: 'cert-cpcb-plastic-epr',
    titleEn: 'EPR Authorisation — Plastic Waste Recycling',
    titleHi: 'ईपीआर प्राधिकरण — प्लास्टिक अपशिष्ट रीसाइक्लिंग',
    authority: 'Central Pollution Control Board (CPCB), MoEF&CC',
    certificateNumber: 'CPCB Plastic Waste EPR Registration',
    category: 'EPR Authorisation',
    issueDate: '',
    validUntil: '',
    scopeEn: 'Authorized Extended Producer Responsibility (EPR) registration for Plastic Waste recycling under Plastic Waste Management Rules, enabling traceable polymer recovery and EPR compliance for producers and brand owners.',
    scopeHi: 'प्लास्टिक अपशिष्ट प्रबंधन नियमों के अंतर्गत अधिकृत प्लास्टिक वेस्ट ईपीआर (EPR) पंजीकरण एवं पॉलिमर रिकवरी।',
    isActive: true,
    isPublic: true,
  },
  {
    id: 'cert-cpcb-battery-epr',
    titleEn: 'EPR Authorisation — Battery Waste Management',
    titleHi: 'ईपीआर प्राधिकरण — बैटरी अपशिष्ट प्रबंधन',
    authority: 'Central Pollution Control Board (CPCB), MoEF&CC',
    certificateNumber: 'CPCB Battery Waste EPR Registration',
    category: 'EPR Authorisation',
    issueDate: '',
    validUntil: '',
    scopeEn: 'Authorized Extended Producer Responsibility (EPR) registration for Battery Waste under Battery Waste Management Rules, 2022, covering compliant collection, safe handling, and authorized battery recycling.',
    scopeHi: 'बैटरी अपशिष्ट प्रबंधन नियम, 2022 के अंतर्गत अधिकृत बैटरी वेस्ट ईपीआर (EPR) पंजीकरण एवं सुरक्षित निस्तारण।',
    isActive: true,
    isPublic: true,
  },
  {
    id: 'cert-hspcb-cto',
    titleEn: 'Haryana State Pollution Control Board — Consent to Operate (CTO)',
    titleHi: 'हरियाणा राज्य प्रदूषण नियंत्रण बोर्ड — संचालन सहमति (CTO)',
    authority: 'Haryana State Pollution Control Board (HSPCB)',
    certificateNumber: 'HSPCB Consent to Operate (CTO)',
    category: 'Consent to Operate',
    issueDate: '',
    validUntil: '',
    scopeEn: 'Consent to Operate under Water (Prevention & Control of Pollution) Act and Air Act for Ambala recycling plant at Village Abdulagarh, Tehsil Barara.',
    scopeHi: 'ग्राम अब्दुल्लागढ़, तहसील बराड़ा, अंबाला संयंत्र के लिए जल एवं वायु अधिनियम के अंतर्गत संचालन सहमति (CTO)।',
    isActive: true,
    isPublic: true,
  },
  {
    id: 'cert-hspcb-cte',
    titleEn: 'Haryana State Pollution Control Board — Consent to Establish (CTE)',
    titleHi: 'हरियाणा राज्य प्रदूषण नियंत्रण बोर्ड — स्थापना सहमति (CTE)',
    authority: 'Haryana State Pollution Control Board (HSPCB)',
    certificateNumber: 'HSPCB Consent to Establish (CTE)',
    category: 'Consent to Establish',
    issueDate: '',
    validUntil: '',
    scopeEn: 'Approved industrial establishment consent for E-Waste Recycling, Refurbishment, Cable Processing, and Plastic Recovery lines.',
    scopeHi: 'ई-वेस्ट रीसाइक्लिंग, नवीनीकरण, केबल प्रोसेसिंग और प्लास्टिक रिकवरी लाइनों के लिए अनुमोदित स्थापना सहमति।',
    isActive: true,
    isPublic: true,
  },
  {
    id: 'cert-hwm-rules',
    titleEn: 'Hazardous & Other Wastes Management Authorisation',
    titleHi: 'खतरनाक एवं अन्य अपशिष्ट प्रबंधन प्राधिकरण',
    authority: 'HSPCB / MoEF&CC Framework',
    certificateNumber: 'Hazardous & Other Wastes Authorisation',
    category: 'Hazardous Waste Rules',
    issueDate: '',
    validUntil: '',
    scopeEn: 'Safe storage, handling, depollution, and authorized transfer of regulated e-waste fractions under Hazardous and Other Wastes (Management and Transboundary Movement) Rules.',
    scopeHi: 'खतरनाक एवं अन्य अपशिष्ट नियमों के अंतर्गत विनियमित अंशों का सुरक्षित भंडारण और प्रबंधन।',
    isActive: true,
    isPublic: true,
  },
  {
    id: 'cert-iso-9001',
    titleEn: 'ISO 9001:2015 — Quality Management System',
    titleHi: 'ISO 9001:2015 — गुणवत्ता प्रबंधन प्रणाली',
    authority: 'Accredited ISO Certification Body',
    certificateNumber: 'ISO 9001',
    category: 'ISO Certification',
    issueDate: '',
    validUntil: '',
    scopeEn: 'Quality management across B2B waste procurement, incoming weighment, dismantling, refurbishment, and material dispatch.',
    scopeHi: 'बी2बी खरीद, वेमेंट, विघटन, नवीनीकरण और सामग्री प्रेषण में प्रमाणित गुणवत्ता प्रबंधन।',
    isActive: true,
    isPublic: true,
  },
  {
    id: 'cert-iso-14001',
    titleEn: 'ISO 14001:2015 — Environmental Management System',
    titleHi: 'ISO 14001:2015 — पर्यावरण प्रबंधन प्रणाली',
    authority: 'Accredited ISO Certification Body',
    certificateNumber: 'ISO 14001',
    category: 'ISO Certification',
    issueDate: '',
    validUntil: '',
    scopeEn: 'Environmental Management System (EMS) ensuring zero open burning, emission control, and responsible resource recovery across plant operations.',
    scopeHi: 'सभी रीसाइक्लिंग संचालन में पर्यावरण प्रबंधन, उत्सर्जन नियंत्रण और सुरक्षित संसाधन रिकवरी।',
    isActive: true,
    isPublic: true,
  },
  {
    id: 'cert-iso-45001',
    titleEn: 'ISO 45001:2018 — Occupational Health & Safety',
    titleHi: 'ISO 45001:2018 — व्यावसायिक स्वास्थ्य एवं सुरक्षा',
    authority: 'Accredited ISO Certification Body',
    certificateNumber: 'ISO 45001',
    category: 'ISO Certification',
    issueDate: '',
    validUntil: '',
    scopeEn: 'Occupational Health & Safety management protocols including closed dust extraction, mandatory PPE, and safe industrial dismantling standards.',
    scopeHi: 'धूल नियंत्रण, अनिवार्य सुरक्षा उपकरण (PPE) और सुरक्षित औद्योगिक विघटन हेतु व्यावसायिक स्वास्थ्य एवं सुरक्षा मानक।',
    isActive: true,
    isPublic: true,
  },
  {
    id: 'cert-iso-27001',
    titleEn: 'ISO/IEC 27001:2022 — Information Security Management',
    titleHi: 'ISO/IEC 27001:2022 — सूचना सुरक्षा प्रबंधन प्रणाली',
    authority: 'Accredited ISO Certification Body',
    certificateNumber: 'ISO 27001',
    category: 'ISO Certification',
    issueDate: '',
    validUntil: '',
    scopeEn: 'Information security governance for enterprise IT asset disposition (ITAD), certified data sanitization, physical drive destruction, and supplier record confidentiality.',
    scopeHi: 'एंटरप्राइज आईटी उपकरणों के सुरक्षित डेटा वाइपिंग, ड्राइव श्रेडिंग और सप्लायर दस्तावेज़ गोपनीयता हेतु सूचना सुरक्षा मानक।',
    isActive: true,
    isPublic: true,
  },
  {
    id: 'cert-iso-50001',
    titleEn: 'ISO 50001:2018 — Energy Management System',
    titleHi: 'ISO 50001:2018 — ऊर्जा प्रबंधन प्रणाली',
    authority: 'Accredited ISO Certification Body',
    certificateNumber: 'ISO 50001',
    category: 'ISO Certification',
    issueDate: '',
    validUntil: '',
    scopeEn: 'Energy efficiency management and continual reduction of operational power footprint across shredding, granulation, and polymer processing lines.',
    scopeHi: 'श्रेडिंग, ग्रैनुलेशन और पॉलिमर प्रोसेसिंग लाइनों में ऊर्जा दक्षता और सतत ऊर्जा बचत प्रबंधन।',
    isActive: true,
    isPublic: true,
  },
];

export const INDIAN_STATES = [
  'Haryana',
  'Delhi NCR',
  'Punjab',
  'Uttar Pradesh',
  'Maharashtra',
  'Gujarat',
  'Karnataka',
  'Tamil Nadu',
  'Telangana',
  'Rajasthan',
  'Himachal Pradesh',
  'Uttarakhand',
  'Madhya Pradesh',
  'West Bengal',
  'Chandigarh',
  'Other',
];

export const ERP_API_ENDPOINTS = [
  { method: 'POST', path: '/api/v1/suppliers', module: 'Supplier Management', description: 'Sync approved supplier KYC, GSTIN, PAN, and bank reference to AVITAAS ERP master.' },
  { method: 'GET', path: '/api/v1/suppliers/{id}', module: 'Supplier Management', description: 'Retrieve supplier ledger code, active status, and compliance verification state.' },
  { method: 'POST', path: '/api/v1/material-offers', module: 'Procurement', description: 'Push verified multi-item material offers with unique Offer ID (AV-SUP-YYYY-XXXXX).' },
  { method: 'GET', path: '/api/v1/material-offers/{id}', module: 'Procurement', description: 'Fetch offer status history, assigned executive, and inspection milestones.' },
  { method: 'POST', path: '/api/v1/quotations', module: 'Quotations', description: 'Sync versioned commercial quotations, item rates, transport, and tax breakdown.' },
  { method: 'POST', path: '/api/v1/purchase-orders', module: 'Purchase Management', description: 'Create ERP Purchase Entry from accepted quotation with unique Transaction ID.' },
  { method: 'GET', path: '/api/v1/purchases/{id}', module: 'Gate Entry & Weighment', description: 'Pull Gate Entry ticket, electronic weighbridge net weight, and CPCB Form-6 status.' },
  { method: 'POST', path: '/api/v1/webhooks/erp', module: 'Accounting & Payments', description: 'Receive signed ERP webhooks for weighment completion, purchase bills, and payment advice.' },
];

export const CAREER_OPENINGS = [
  {
    id: 'job-1',
    titleEn: 'Procurement Executive — Telecom & Corporate E-Waste',
    titleHi: 'खरीद कार्यकारी (Procurement Executive) — टेलीकॉम एवं ई-वेस्ट',
    locationEn: 'Ambala, Haryana / Pan-India Travel',
    locationHi: 'अंबाला, हरियाणा / भारत भर में यात्रा',
    department: 'Procurement & B2B Sales',
    type: 'Full-Time',
    experience: '2–5 Years',
  },
  {
    id: 'job-2',
    titleEn: 'Plant Operations Engineer — Mechanical Shredding & PCB Line',
    titleHi: 'प्लांट ऑपरेशंस इंजीनियर — श्रेडिंग एवं पीसीबी लाइन',
    locationEn: 'Village Abdulagarh, Barara, Ambala',
    locationHi: 'ग्राम अब्दुल्लागढ़, बराड़ा, अंबाला',
    department: 'Plant Operations',
    type: 'Full-Time',
    experience: '3–7 Years',
  },
  {
    id: 'job-3',
    titleEn: 'EHS & Regulatory Compliance Officer (CPCB / HSPCB)',
    titleHi: 'ईएचएस एवं विनियामक अनुपालन अधिकारी (CPCB / HSPCB)',
    locationEn: 'Ambala, Haryana',
    locationHi: 'अंबाला, हरियाणा',
    department: 'Compliance & Sustainability',
    type: 'Full-Time',
    experience: '3–6 Years',
  },
  {
    id: 'job-4',
    titleEn: 'IT Asset Refurbishment & Diagnostics Technician',
    titleHi: 'आईटी नवीनीकरण एवं डायग्नोस्टिक्स तकनीशियन',
    locationEn: 'Ambala, Haryana',
    locationHi: 'अंबाला, हरियाणा',
    department: 'Refurbishment Lab',
    type: 'Full-Time',
    experience: '1–4 Years',
  },
];
