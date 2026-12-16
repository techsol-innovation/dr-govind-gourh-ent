// ─────────────────────────────────────────────────────────────
//  Review helper on the QR page (/connect/)
//  The patient taps stars → picks chips → a review is composed from these pieces
//  (different wording every time) → copied → Google review box opens → patient pastes.
//  Edit freely. Keep phrases honest and general — the patient edits before posting.
//  {doc} = doctor name, {hosp} = hospital, {t} = what they came for
// ─────────────────────────────────────────────────────────────

export const REVIEW_HELP = {
  labels: { 1: 'Poor', 2: 'Fair', 3: 'Average', 4: 'Good', 5: 'Excellent' },
  labelsHi: { 1: 'खराब', 2: 'ठीक नहीं', 3: 'ठीक-ठाक', 4: 'अच्छा', 5: 'बहुत बढ़िया' },

  // "What did you visit for?" — [chip label, English phrase, Hindi phrase]
  topics: [
    ['Ear problem', 'an ear problem', 'कान की समस्या'],
    ['Hearing loss', 'hearing loss', 'कम सुनाई देने'],
    ['Sinus / blocked nose', 'sinus and a blocked nose', 'साइनस और नाक बंद रहने'],
    ['Tonsils / throat', 'a throat and tonsil problem', 'गले और टॉन्सिल की समस्या'],
    ['Vertigo', 'vertigo (giddiness)', 'चक्कर आने'],
    ['Thyroid', 'a thyroid swelling', 'थायराइड की गांठ'],
    ['Voice', 'a voice problem', 'आवाज़ की समस्या'],
    ['My child', 'my child’s ENT problem', 'बच्चे की ENT समस्या'],
    ['Surgery', 'ENT surgery', 'ENT ऑपरेशन'],
  ],

  en: {
    open: {
      5: ['Excellent experience with {doc} at {hosp}, Indore.', 'Highly recommend {doc}, ENT specialist at {hosp}, Indore.', 'Very happy with my treatment by {doc} (ENT) at {hosp}, Indore.', 'Had a very good experience with {doc}, ENT surgeon at {hosp}, Indore.'],
      4: ['Good experience with {doc}, ENT surgeon at {hosp}, Indore.', 'I had a good consultation with {doc} at {hosp}, Indore.', 'Satisfied with my ENT treatment by {doc} at {hosp}.'],
      3: ['I consulted {doc} (ENT) at {hosp}, Indore.', 'Average experience overall at the ENT OPD of {hosp}, Indore.'],
      2: ['I visited {doc} at {hosp}, Indore.'],
      1: ['I visited {doc} at {hosp}, Indore.'],
    },
    topic: ['I came for {t}.', 'I visited for {t}.', 'I consulted him for {t}.'],
    // chips shown for 3–5 stars: [chip label, sentence]
    good: [
      ['Explained clearly', 'He explained the problem and treatment clearly'],
      ['Listened patiently', 'He listened patiently to all my questions'],
      ['Thorough check-up', 'The examination was very thorough, with the scope shown on screen'],
      ['No unnecessary surgery', 'He tried medicines first and did not push unnecessary surgery'],
      ['Surgery went well', 'The surgery went smoothly and recovery was quick'],
      ['Felt better soon', 'I felt better within a few days'],
      ['Caring staff', 'The staff was helpful and caring'],
      ['Good with kids', 'He was very gentle and patient with my child'],
      ['Value for money', 'Treatment was honest and worth it'],
    ],
    // chips shown for 1–4 stars
    improve: [
      ['Long waiting', 'the waiting time was long'],
      ['Process slow', 'the billing / admission process could be faster'],
      ['Expensive', 'the cost felt high'],
      ['Needed more time', 'I wanted a little more time in the consultation'],
    ],
    improveLead: { 4: 'Only suggestion:', 3: 'What could be better:', 2: 'What could be better:', 1: 'What went wrong:' },
    close: {
      5: ['Thank you, doctor!', 'Highly recommended for any ENT problem in Indore.', 'Thank you to the doctor and the team.'],
      4: ['Overall a good experience.', 'Would recommend.'],
      3: ['', 'Hope this helps.'],
      2: [''],
      1: [''],
    },
  },

  hi: {
    open: {
      5: ['{hosp}, इंदौर में {doc} के साथ बहुत अच्छा अनुभव रहा।', '{doc} ({hosp}, इंदौर) बहुत अच्छे ENT डॉक्टर हैं।', '{doc} (ENT, {hosp} इंदौर) से इलाज करवाकर बहुत संतुष्ट हूँ।'],
      4: ['{hosp}, इंदौर में {doc} से अच्छा परामर्श मिला।', '{doc} से इलाज का अनुभव अच्छा रहा।'],
      3: ['मैंने {hosp}, इंदौर में {doc} को दिखाया।'],
      2: ['मैंने {hosp}, इंदौर में {doc} को दिखाया।'],
      1: ['मैंने {hosp}, इंदौर में {doc} को दिखाया।'],
    },
    topic: ['मैं {t} के लिए आया/आई था।', '{t} की वजह से दिखाया था।'],
    good: [
      ['अच्छे से समझाया', 'डॉक्टर साहब ने बीमारी और इलाज बहुत अच्छे से समझाया'],
      ['धैर्य से सुना', 'उन्होंने मेरी हर बात ध्यान से सुनी'],
      ['पूरी जाँच', 'जाँच बहुत अच्छे से की और स्क्रीन पर दिखाया'],
      ['बिना ज़रूरत ऑपरेशन नहीं', 'पहले दवाइयों से इलाज किया, बेवजह ऑपरेशन की सलाह नहीं दी'],
      ['ऑपरेशन अच्छा हुआ', 'ऑपरेशन अच्छे से हुआ और जल्दी आराम मिला'],
      ['जल्दी आराम', 'कुछ ही दिनों में आराम मिल गया'],
      ['स्टाफ अच्छा', 'स्टाफ का व्यवहार भी अच्छा था'],
      ['बच्चे के साथ अच्छे', 'बच्चे के साथ बहुत प्यार और धैर्य से पेश आए'],
    ],
    improve: [
      ['ज़्यादा इंतज़ार', 'इंतज़ार थोड़ा ज़्यादा करना पड़ा'],
      ['प्रक्रिया धीमी', 'बिलिंग/भर्ती की प्रक्रिया तेज़ हो सकती है'],
      ['महँगा', 'खर्च थोड़ा ज़्यादा लगा'],
      ['कम समय', 'परामर्श में थोड़ा और समय चाहिए था'],
    ],
    improveLead: { 4: 'बस एक सुझाव:', 3: 'क्या बेहतर हो सकता है:', 2: 'क्या बेहतर हो सकता है:', 1: 'क्या गलत लगा:' },
    close: {
      5: ['धन्यवाद डॉक्टर साहब!', 'कान, नाक, गले की किसी भी समस्या के लिए ज़रूर दिखाएँ।'],
      4: ['कुल मिलाकर अच्छा अनुभव रहा।'],
      3: [''], 2: [''], 1: [''],
    },
  },
};
