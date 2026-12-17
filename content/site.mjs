// ─────────────────────────────────────────────────────────────
//  SITE + DOCTOR CONFIG — edit here, then run `node build.mjs`
// ─────────────────────────────────────────────────────────────

// Change this ONE line when the custom domain is bought (no trailing slash).
export const SITE_URL = process.env.SITE_URL || 'https://drgovindgourh.com';

export const DOCTOR = {
  name: 'Dr. Govind Gourh',
  alias: 'Dr. Govind Gaur',
  hindiName: 'डॉ. गोविंद गौर',
  shortTitle: 'ENT, Head & Neck Surgeon',
  title: 'Consultant – ENT, Head & Neck Surgeon',
  degrees: 'MBBS, MS (ENT), DNB',
  mantra: 'सर्वे भवन्तु सुखिनः सर्वे सन्तु निरामयाः',
  mantraMeaning: 'May all be happy, may all be free from illness',
  regCouncil: 'Madhya Pradesh Medical Council',
  regNumber: 'MP12507',
  membership: 'Life Member, Association of Otolaryngologists of India (AOI)',
  experienceYears: '14+',
  surgicalYears: '11+',
  photo: 'dr-govind-gourh-portrait.webp', // portrait on light background (public/)
  cutout: 'dr-govind-gourh.webp',          // transparent cut-out used in the home hero
  avatar: 'dr-govind-gourh-avatar.webp',   // small round photo (menu, blog author)
};

export const HOSPITAL = {
  name: 'Kokilaben Dhirubhai Ambani Hospital',
  short: 'Kokilaben Hospital',
  department: 'Department of ENT, Head & Neck Surgery',
  street: 'Eastern Ring Road, Opposite Prestige College',
  area: 'Vijay Nagar / Nipania',
  landmark: 'Near Bombay Hospital Square, Tulsi Nagar',
  city: 'Indore',
  state: 'Madhya Pradesh',
  pincode: '452010',
  geo: { lat: 22.7521, lng: 75.9020 },
  mapEmbed: 'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3679.356232537233!2d75.89945237591642!3d22.752119926391456!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x39630325d7efc461%3A0xe54e1957c742f9b8!2sKokilaben%20Dhirubhai%20Ambani%20Hospital%2C%20Indore!5e0!3m2!1sen!2sin!4v1700000000000!5m2!1sen!2sin',
  directions: 'https://www.google.com/maps/dir/?api=1&destination=Kokilaben+Dhirubhai+Ambani+Hospital+Indore',
  reviews: 'https://www.google.com/search?q=Dr+Govind+Gourh+ENT+Kokilaben+Hospital+Indore+reviews',
  areaServed: ['Indore', 'Vijay Nagar', 'Nipania', 'Bicholi Mardana', 'Palasia', 'Bhawarkua', 'Rajendra Nagar', 'Rau', 'Ujjain', 'Dewas', 'Bhopal', 'Ratlam', 'Mhow', 'Pithampur', 'Dhar', 'Khargone', 'Khandwa', 'Neemuch', 'Mandsaur', 'Sagar', 'Jabalpur', 'Madhya Pradesh', 'Central India'],
};

export const REGIONAL_HUBS = [
  { city: 'Ujjain & Nagda', dist: '~55 km · 1 hr', focus: 'Ear drum repair (tympanoplasty), sinusitis FESS, tonsil & adenoid surgery, paediatric ENT and same-day audiology.' },
  { city: 'Dewas & Sonkatch', dist: '~38 km · 45 min', focus: 'Direct Eastern Ring Road access to Kokilaben Hospital for vertigo, blocked nose, allergies and thyroid evaluation.' },
  { city: 'Bhopal, Sehore & Vidisha', dist: 'Statewide referral', focus: 'Second opinions and planned micro-ear, endoscopic sinus, voice and thyroid surgery with minimal hospital stay.' },
  { city: 'Ratlam, Mandsaur & Neemuch', dist: 'Malwa belt', focus: 'Comprehensive head & neck lump evaluation, biopsy/FNAC, thyroidectomy and chronic ear infection surgery.' },
  { city: 'Khargone, Khandwa, Dhar & Barwani', dist: 'Nimar belt', focus: 'Paediatric mouth breathing, snoring, hearing loss workup, mastoidectomy and allergic rhinitis management.' },
  { city: 'Mhow, Pithampur & Sanwer', dist: 'Indore metro belt', focus: 'Mon–Sat OPD consultations, occupational noise hearing checks, voice disorder care and urgent ENT procedures.' },
];

export const CONTACT = {
  deskPhone: '+919713773204',
  deskDisplay: '+91 97137 73204',
  directPhone: '+919713773204',
  directDisplay: '+91 97137 73204',
  whatsapp: '919713773204',
  email: 'drgovindgourh.ent@gmail.com',
};

export const HOURS = {
  rows: [
    ['Monday – Friday', '10:00 AM – 5:30 PM'],
    ['Saturday', '10:00 AM – 5:00 PM'],
    ['Sunday', 'Emergency on-call'],
  ],
  schema: [
    { days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'], opens: '10:00', closes: '17:30' },
    { days: ['Saturday'], opens: '10:00', closes: '17:00' },
  ],
  fee: '₹1,000',
  emergency: '24×7 ENT emergency & airway care through Kokilaben Hospital Emergency',
};

// Add real profile URLs here (empty = hidden). They also feed the schema "sameAs".
export const SOCIAL = {
  instagram: '',       // e.g. https://www.instagram.com/drgovindgaur/
  youtube: '',         // e.g. https://www.youtube.com/@drgovindgaur?sub_confirmation=1  (this ending opens "Subscribe" directly)
  facebook: '',        // e.g. https://www.facebook.com/drgovindgaur
  linkedin: '',
  googleBusiness: 'https://search.google.com/local/reviews?placeid=ChIJ45vbfgMDYzkR2GRsFgnJzLY',  // the Google Maps / Business Profile link (used for "Read reviews")
  googleReview: 'https://search.google.com/local/writereview?placeid=ChIJ45vbfgMDYzkR2GRsFgnJzLY',    // the "Ask for reviews" link from Google Business Profile, e.g. https://g.page/r/XXXXXXXX/review
};

// The QR code always opens SITE_URL + this path. Change the links above any time — no need to reprint the QR.
export const QR_PATH = '/connect/';

export const QUALIFICATIONS = [
  { degree: 'MBBS', place: 'NSCB Medical College, Jabalpur', year: '2005' },
  { degree: 'MS – ENT & Head and Neck Surgery', place: 'MGM Medical College, Indore', year: '2012' },
  { degree: 'DNB – Otorhinolaryngology', place: 'National Board of Examinations, New Delhi', year: '2013' },
];

export const CAREER = [
  { period: 'Apr 2023 – Present', role: 'Consultant – ENT, Head & Neck Surgeon', place: 'Kokilaben Dhirubhai Ambani Hospital, Indore',
    text: 'Microscopic ear surgery, endoscopic sinus surgery (FESS), thyroid and head–neck surgery, voice surgery and paediatric ENT, with full ICU and emergency back-up.' },
  { period: 'Jan 2020 – Apr 2023', role: 'Consultant ENT Surgeon', place: 'Bombay Hospital, Indore',
    text: 'High-volume ENT outpatient practice, micro-laryngeal surgery, mastoidectomy, tonsil and adenoid surgery and emergency airway management.' },
  { period: '2016 – 2019', role: 'Senior Resident', place: 'AIIMS Raipur',
    text: 'Three years of advanced training in head & neck oncology, temporal bone dissection, endoscopic skull-base work and airway emergencies.' },
  { period: 'Until 2016', role: 'Medical & Surgical Officer', place: 'Health Services, Government of Madhya Pradesh',
    text: 'Community ENT care, ear screening camps and rural outreach.' },
];

export const AWARDS = [
  { title: '1st & 2nd Prize – Resident Paper Presentation', where: 'MID-AOICON 2018, Raipur' },
  { title: 'Research: Papillary Thyroid Carcinoma', where: 'Surgical margins, nerve preservation & post-operative calcium' },
  { title: 'Study: Composite Graft Tympanoplasty', where: 'Graft uptake and hearing gain with cartilage–perichondrium grafts' },
  { title: 'Cadaveric Dissection Training', where: 'AIIMS Raipur, GMC Raipur & GMC Nagpur' },
];

// General FAQs (homepage + /faq/). Treatment FAQs live in treatments.mjs.
export const FAQS = [
  { cat: 'OPD & Appointment', q: 'Where does Dr. Govind Gourh (Dr. Govind Gaur) see patients in Indore?',
    a: 'Dr. Govind Gourh consults at the Department of ENT, Head & Neck Surgery, Kokilaben Dhirubhai Ambani Hospital, Eastern Ring Road, opposite Prestige College, Vijay Nagar / Nipania, Indore 452010. The OPD runs Monday to Friday 10:00 AM – 5:30 PM and Saturday 10:00 AM – 5:00 PM.' },
  { cat: 'OPD & Appointment', q: 'How do I book an appointment with the ENT specialist?',
    a: 'Use the Book Appointment page to send your details on WhatsApp, or call/message the clinic directly on +91 97137 73204. Walk-ins are accepted during OPD hours, but a booking reduces waiting time.' },
  { cat: 'OPD & Appointment', q: 'What is the consultation fee?',
    a: 'The in-clinic consultation fee is ₹1,000. It covers the examination, review of previous reports and a full discussion of medical and surgical options. Tests such as endoscopy, audiometry or scans are charged separately by the hospital if they are needed.' },
  { cat: 'OPD & Appointment', q: 'Why is the doctor searched as both “Gourh” and “Gaur”?',
    a: 'Both spellings refer to the same surgeon — Dr. Govind Gourh, MS (ENT), DNB, MPMC Reg. MP12507. “Gourh” is the registered spelling; “Gaur” (डॉ. गोविंद गौर) is how the name is commonly written and searched in Madhya Pradesh.' },
  { cat: 'OPD & Appointment', q: 'How do I choose the right ENT doctor in Indore?',
    a: 'Look for a surgeon with a recognised ENT post-graduate degree (MS ENT and/or DNB), a valid State Medical Council registration, experience in the specific procedure you may need, and a hospital with endoscopy, audiology, ICU and emergency support. Most importantly, choose a doctor who explains your reports clearly and tries appropriate medical treatment before advising surgery.' },
  { cat: 'Surgery & Hospital', q: 'Do all ENT problems need surgery?',
    a: 'No. The majority of ear, nose and throat conditions — sinusitis, allergies, ear infections, most vertigo and many voice problems — settle with medicines, nasal sprays, exercises or voice therapy. Surgery is advised only when there is a structural problem, a complication, or when a full course of medical treatment has not worked.' },
  { cat: 'Surgery & Hospital', q: 'Are ENT surgeries painful and how long is the hospital stay?',
    a: 'Most modern ENT operations are done through the nose, through the ear canal or through small, well-hidden incisions, under a microscope or endoscope. Pain is usually mild and well controlled with tablets. Many procedures are day-care or need a one-night stay; thyroid and larger head–neck operations usually need 1–3 days.' },
  { cat: 'Surgery & Hospital', q: 'Is cashless insurance available for ENT surgery?',
    a: 'Kokilaben Hospital Indore works with most major insurers and TPAs, and cashless treatment is usually possible for planned ENT surgery. Bring your insurance card and ID; the hospital insurance desk will confirm your specific policy before admission.' },
  { cat: 'Children', q: 'At what age can a child see an ENT specialist?',
    a: 'At any age, including newborns. Common reasons are snoring or mouth breathing, repeated tonsillitis, ear pain or discharge, delayed speech, hearing concerns, nose bleeds or a swallowed or inserted foreign body.' },
  { cat: 'Emergencies', q: 'What ENT problems need emergency care?',
    a: 'Go to emergency immediately for difficulty in breathing or noisy breathing, heavy nose bleeding that does not stop with 15 minutes of pressure, sudden hearing loss, a swallowed coin, battery or bone, facial weakness, or a rapidly growing neck swelling. Kokilaben Hospital Indore has a 24×7 emergency department.' },
];

export const HINDI_FAQS = [
  { q: 'इंदौर में कान, नाक, गला (ENT) के सबसे अच्छे डॉक्टर कहाँ दिखाएँ?',
    a: 'डॉ. गोविंद गौर (Dr. Govind Gourh), MBBS, MS ENT (MGM इंदौर), DNB, पूर्व सीनियर रेज़िडेंट AIIMS रायपुर — कोकिलाबेन धीरूभाई अंबानी हॉस्पिटल, विजय नगर / निपानिया, इंदौर में सोमवार से शनिवार ओपीडी में मरीज़ देखते हैं। यहाँ एंडोस्कोपी, माइक्रोस्कोपी और सुनने की जाँच एक ही दिन हो जाती है।' },
  { q: 'क्या हर कान या साइनस की बीमारी में ऑपरेशन ज़रूरी है?',
    a: 'नहीं। ज़्यादातर मरीज़ सही दवाइयों, नेज़ल स्प्रे और देखभाल से ठीक हो जाते हैं। ऑपरेशन (जैसे टिम्पेनोप्लास्टी या FESS) की सलाह तभी दी जाती है जब दवाइयों से आराम न मिले या पर्दे में पुराना छेद/पॉलिप जैसी समस्या हो।' },
  { q: 'कान के पर्दे का ऑपरेशन (Tympanoplasty) और साइनस सर्जरी (FESS) में कितना समय लगता है?',
    a: 'आधुनिक माइक्रोस्कोपिक टिम्पेनोप्लास्टी और एंडोस्कोपिक साइनस सर्जरी (FESS) में आमतौर पर 1 रात या डे-केयर भर्ती की ज़रूरत होती है, और ज़्यादातर मरीज़ 7 से 10 दिनों में सामान्य काम पर लौट आते हैं। चेहरे पर कोई बाहरी कट नहीं लगता।' },
  { q: 'अपॉइंटमेंट, फीस और इमरजेंसी की जानकारी क्या है?',
    a: 'ओपीडी कंसल्टेशन फीस ₹1,000 है। अपॉइंटमेंट के लिए +91 97137 73204 पर कॉल या WhatsApp करें। इमरजेंसी (साँस में तकलीफ़, भारी नकसीर, अचानक कम सुनाई देना) के लिए कोकिलाबेन हॉस्पिटल का 24×7 इमरजेंसी विभाग उपलब्ध है।' },
];
