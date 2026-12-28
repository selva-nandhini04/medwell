/**
 * Clinic content.
 *
 * Every string below is taken from the live site (https://medwell.co.in/, as published in
 * its JS bundle on 2026-12-04) unless it is marked PLACEHOLDER. Do not add clinical claims,
 * credentials or statistics that the clinic has not published.
 */

export const CLINIC = {
  name: 'Medwell',
  descriptor: "Women's Speciality Clinic",
  tagline: 'Where every woman’s story matters.',
  founded: 2021,
  city: 'Thanjavur',
  phoneDisplay: '96776 05596',
  phoneHref: 'tel:+919677605596',
  whatsappHref: 'https://wa.me/919677605596',
  email: 'medwell2021@gmail.com',
  bookingHref: 'https://docterz.com/book-appointment',
  address: ['MIG, 10/261, near M TEENZ SHOWROOM,', 'New Housing Unit,', 'Thanjavur, Tamil Nadu 613005'],
  hours: [
    { days: 'Monday – Saturday', time: '10:00 AM – 08:00 PM' },
    { days: 'Sunday / Holidays', time: 'On Appointment Basis' },
  ],
  hoursNote: 'Appointment booking is recommended for reduced wait times.',
  mapEmbed:
    "https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3919.79589062777!2d79.11531737583815!3d10.750208259675166!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3baab9f9d9d68c8f%3A0x6823936a2e186b24!2sMedwell%20Women's%20Clinic!5e0!3m2!1sen!2sin!4v1777522249974!5m2!1sen!2sin",
  directionsHref: 'https://maps.google.com/?cid=7504003488378546980',
  about: "A women's speciality clinic dedicated to clinical excellence and compassionate care in Tamil Nadu.",
  /** The current site links Facebook/Instagram to "#". PLACEHOLDER: add real profile URLs here. */
  social: [] as { label: string; href: string }[],
}

export const PHILOSOPHY = {
  intro:
    "Our clinic was founded on the belief that women's health needs a more personal, empathetic approach. We're not just another clinic; we're your partners in wellness.",
  origin:
    'Medwell was founded in 2021 with a singular purpose: to create a specialized environment where high-end gynaecological care feels like home.',
  belief: 'We believe in a holistic, whole-person approach to wellness that empowers women at every life stage.',
  bridge:
    'We bridge science and soul to provide compassionate healthcare that respects your unique journey through every life stage.',
  soul: 'Medwell is a comforting hand, where science meets the soul.',
  values: [
    { title: 'Compassion', desc: 'Treating every patient with dignity and deep empathy.' },
    { title: 'Empowerment', desc: 'Educating women to take charge of their own health.' },
    { title: 'Trust', desc: 'Building lifelong relationships through transparency.' },
    { title: 'Excellence', desc: 'Clinical standards that meet global benchmarks.' },
  ],
}

export interface Service {
  id: string
  badge: string
  title: string
  summary: string
  items: string[]
  /** visual signature for the generative card art */
  motif: 'rings' | 'wave' | 'bloom' | 'tide' | 'grid'
}

export const SERVICES: Service[] = [
  {
    id: 'gynae',
    badge: 'Core Gynaecology',
    title: 'General & Advanced Gynaecology',
    summary: 'Comprehensive care for every concern.',
    items: [
      'PCOS Management',
      'PMS & Menstrual Irregularities',
      'Fibroids & Endometriosis',
      'Infections & Routine Checkups',
      'Breast Health Screening',
      'Pelvic Pain Therapy',
    ],
    motif: 'rings',
  },
  {
    id: 'maternity',
    badge: 'Maternity',
    title: 'Pregnancy & Maternity Care',
    summary: 'Expert antenatal and postnatal care.',
    items: [
      'Pre-conception Planning',
      'High-Risk Pregnancy Support',
      'Growth Scans & Monitoring',
      'Birth Preparation & Guidance',
      'Postnatal Recovery Care',
      'Breastfeeding Support',
    ],
    motif: 'bloom',
  },
  {
    id: 'fertility',
    badge: 'Fertility',
    title: 'Fertility & Reproductive Health',
    summary: 'Supporting your path to parenthood.',
    items: [
      'Fertility Evaluation',
      'Hormonal Studies',
      'Ovulation Tracking',
      'Natural Conception Counseling',
      'Lifestyle Optimization',
      'Emotional Support',
    ],
    motif: 'wave',
  },
  {
    id: 'menopause',
    badge: 'Midlife Wellness',
    title: 'Menopause & Midlife Wellness',
    summary: 'Specialized mid-life wellness support.',
    items: [
      'Hormonal Evaluation',
      'Hot Flash Management',
      'Bone Health & Dexa Scans',
      'Cardiovascular Screening',
      'Mood & Sleep Support',
      'Non-Hormonal Options',
    ],
    motif: 'tide',
  },
  {
    id: 'preventive',
    badge: 'Preventive Care',
    title: 'Preventive & Holistic Wellness',
    summary: 'Proactive screenings and health checks.',
    items: [
      'Annual Wellness Checkups',
      'Pap Smears & Cervical Health',
      'Cancer Screening (Breast & Cervical)',
      'Diet & Weight Management',
      'Mental Wellness Support',
      'Sexual Health Guidance',
    ],
    motif: 'grid',
  },
]

export const LIFE_STAGES = [
  {
    id: 'blossom',
    title: 'Blossom Years',
    span: 'Puberty & Young Adulthood',
    summary: 'Supporting you through the first chapters of womanhood.',
    tag: "Young Women's Health",
    story:
      "She stood in front of the mirror, feeling both confused and curious about the changes her body was going through. Her mother held her hand and walked her into Medwell. Dr. Anusuya smiled warmly and said: 'Your body is writing its beautiful first chapter—let's understand it together.'",
    tamil: 'பயம் தேவையில்லை — இங்கே நீ நம்பகமாக பேசலாம்.',
    promise: "We're here to build trust & lifelong health literacy",
    body: 'Many young women arrive carrying years of silent confusion. We see it as our privilege to replace that silence with clarity — gently, patiently, completely. A girl who understands her body grows into a woman who trusts herself.',
    bullets: [
      'Gentle, educational first gynaecology visits',
      'Menstrual health — irregular cycles, PCOS, pain management',
      'Hormonal balance & acne wellness guidance',
      'Family planning & contraception counselling',
      'Safe space for questions — without embarrassment',
      'Emotional & mental wellbeing support',
      'Nutrition & lifestyle guidance for young women',
    ],
    sign: 'No judgment. Ever.',
  },
  {
    id: 'flourishing',
    title: 'Flourishing Years',
    span: 'Pregnancy & Motherhood',
    summary: 'Expert care for your journey into new beginnings.',
    tag: 'Maternity Care',
    story:
      "She sat in the waiting room, one hand on her belly, the other clutching her husband's. She had been trying to imagine this moment for two years. Now it was real — and she was terrified. Dr. Anusuya walked in, sat down beside her, and said: 'Tell me your story from the very beginning.'",
    tamil: 'நீ தனியாக இல்லை — நாங்கள் உன்னோடு இருக்கிறோம்.',
    promise: "We're here to partner in hope & new beginnings",
    body: 'Pregnancy is not just a medical event. It is a profound human transformation. At Medwell, every appointment is an act of reverence for the miracle happening inside you — from your first anxious visit to the joyful moment you hold your baby.',
    bullets: [
      'Pre-pregnancy planning & fertility counselling',
      'Complete antenatal & prenatal care',
      'High-risk pregnancy monitoring — diabetes, hypertension, twins',
      'Natural delivery preparation & painless labour support',
      'Growth scans & fetal wellbeing assessment',
      'Postnatal care — physical recovery & emotional support',
      'Breastfeeding guidance & new mother support',
    ],
    sign: '5000+ mothers trusted us',
  },
  {
    id: 'wisdom',
    title: 'Wisdom Years',
    span: 'Menopause & Beyond',
    summary: 'Graceful navigation through life’s mature transitions.',
    tag: 'Midlife & Beyond',
    story:
      "She thought she was going crazy. The sleeplessness, the sudden tears, the hot flashes that arrived without warning. Her family didn't understand. She didn't understand. At Medwell, for the first time — someone called it by its name, explained every symptom with kindness, and gave her back herself.",
    tamil: 'இது முடிவல்ல — இது ஒரு புதிய தொடக்கம்.',
    promise: "We're here to honour your wisdom & renew your energy",
    body: "Menopause is not a disease. It is a transition — and like all great transitions, it deserves to be met with knowledge, grace, and a team that truly understands what you're going through.",
    bullets: [
      'Personalised menopause symptom management',
      'Hormone & non-hormone treatment options',
      'Bone health, heart health & metabolic assessment',
      'Mood, sleep & emotional wellbeing support',
      'Breast & cervical cancer screening',
      'Cardiovascular & weight management guidance',
      'Preventive wellness check-ups',
    ],
    sign: 'Your strength, renewed',
  },
]

/** Figures as published by the clinic on its own site. Confirm before launch. */
export const STATS = [
  { value: 15, suffix: '+', label: 'Years of practice' },
  { value: 10, suffix: 'k+', label: 'Patients served' },
  { value: 5000, suffix: '+', label: 'Mothers who trusted us' },
  { value: 2021, suffix: '', label: 'Medwell founded', plain: true },
]

export const DIFFERENTIATORS = [
  {
    title: 'A first visit that starts with listening',
    body: 'We prioritize comfort and take the time to listen before any clinical examination. Your first visit is mainly about understanding you.',
  },
  {
    title: 'Holistic PCOS care',
    body: 'We combine medical management with diet, lifestyle guidance, and emotional support for a complete PCOS wellness plan.',
  },
  {
    title: 'Care for your daughter, too',
    body: 'We provide specialized care for the "Blossom Years," helping young women understand their bodies with confidence.',
  },
  {
    title: 'Easy to reach',
    body: 'We are located prominently with easy access and patient parking available.',
  },
  {
    title: 'Support circles',
    body: 'We host confidential group support circles for women navigating shared journeys. A safe space to listen and be heard.',
  },
]

export const WELCOME_OFFER = [
  'First-visit special discounted wellness check',
  'Priority scheduling for new patients',
  'Book instantly via Docterz App',
]

export const DOCTOR = {
  name: 'Dr. Anusuya V.',
  role: 'Founder & Chief Consultant',
  qualifications: 'DGO, MD — Obstetrics & Gynaecology',
  letterTitle: ['I Started Medwell', 'Because of You'],
  letter: [
    "Maybe you've been carrying a worry quietly for months, unsure if it was worth mentioning. Maybe you've felt rushed, unheard, or left with more questions than answers.",
    'I founded Medwell with one simple belief — every woman deserves healthcare that is warm, thorough, and deeply personal. A place where you’re seen, heard, and cared for at every stage of life.',
  ],
  origin:
    'Seeing a gap in personalized care for women in our region, Dr. Anusuya envisioned a space that combined advanced diagnostic capabilities with a warm, supportive atmosphere.',
  legacy: 'Today, we serve as a beacon of health for thousands of families.',
  /** cropped from the team photograph (public/img/clinic-photo.jpg) */
  portrait: '/img/dr-anusuya.webp' as string | null,
}

/**
 * Testimonials as published on medwell.co.in ("Patient Stories" page).
 * PLACEHOLDER: replace or supplement with Google Business Profile reviews once the clinic
 * has confirmed permission to reproduce them. Do not invent reviews or ratings.
 */
export const TESTIMONIALS = [
  {
    name: 'Priya R',
    context: 'New Mother',
    quote:
      'The team at Medwell supported me through my high-risk pregnancy with such care and expertise. I felt like family.',
  },
  {
    name: 'Saritha K',
    context: 'Wisdom Phase',
    quote: 'Navigating menopause was overwhelming until I found Dr. Anusuya. Her holistic approach changed my life.',
  },
  {
    name: 'Lakshmi V',
    context: 'Fertility Journey',
    quote: 'We visited many clinics, but the empathy we found at Medwell was unmatched. We truly felt heard.',
  },
  {
    name: 'Meera M',
    context: 'Regular Patient',
    quote: 'I appreciate the preventive health focuses here. The annual checkups are thorough and professional.',
  },
  // from the live home page ("Voices of Medwell")
  {
    name: 'Priya Raman',
    context: 'New Mother',
    quote: 'The warmth and attention I received at Medwell transformed my pregnancy into a journey of joy rather than anxiety.',
  },
  {
    name: 'Saritha K',
    context: 'Mid-life Patient',
    quote: 'A truly specialized clinic that understands the nuances of women’s health. Dr. Anusuya is a gem.',
  },
]

/**
 * Google Business Profile reviews, chosen by the clinic team (December 2026). Quoted word for
 * word (only spacing and punctuation tidied); "…" marks where Google's preview cut the review short. Names are shortened to a first
 * name and initial. Per-review star ratings were not supplied, so only the profile's overall
 * rating is shown. Do not add, edit or paraphrase reviews.
 */
export const GOOGLE_REVIEWS = {
  rating: 4.9,
  count: 147,
  href: 'https://share.google/LUqcQX0NoHLg8Dkyf',
  items: [
    { name: 'Sindhu R.', text: 'My heartfelt thanks to Medwell Clinic and Dr. Anushya for making my motherhood journey so beautiful and memorable. Dr. Anushya is truly an amazing doctor – kind, friendly, caring, and supportive, just like an elder sister.' },
    { name: 'Keerthika C.', text: 'I first started coming here for a different medical issue and felt so comfortable with Dr. Anushya that I decided to continue with her for my entire pregnancy journey. She always welcomes with a warm smile that instantly gives a great hope.' },
    { name: 'Sushmi A.', text: 'I had a wonderful experience with my doctor Anusya throughout my twin pregnancy and delivery. Since it was a twin pregnancy and I had to undergo a C-section, I was extremely scared, especially about the surgery and anesthesia…' },
    { name: 'M. Sithik', text: 'I had a wonderful experience with Dr. ANUSUYA Mam during my delivery. She was very patient, kind, and supportive throughout the entire process. She explained everything clearly and handled the delivery with great care and professionalism.' },
    { name: 'Ayshwarya', text: 'I am truly grateful to my wonderful gynaecologist and the entire team for the exceptional care, support, and kindness they showed me throughout my second…' },
    { name: 'Sathish K.', text: 'Dr. Anushya mam has been an incredible support throughout my wife’s pregnancy journey. She is extremely kind, empathetic, and always responsive whenever we had concerns.' },
    { name: 'Karishma R.', text: 'My heartfelt thanks to Medwell Hospital for taking care of me throughout my pregnancy journey and helping me welcome my little prince into this world. Highly recommended for pregnancy and maternity care!' },
    { name: 'Ajai P.', text: 'There are no words enough to thank you for what you have done for us. The day was filled with fear and hope — but your reassurance, expertise, and steady hands made everything feel safe.' },
    { name: 'Kathiravan R.', text: 'Dr. Anusuya is one of the best, kind and well knowledged obgyn doctor in Thanjavur. Very thorough in her investigations and do not prescribe unwanted tests or medications. She cares for the well being of her patients.' },
    { name: 'Mathlin A.', text: 'I had my C-section delivery with this doctor, and I am truly grateful for the care I received. From the very beginning, the doctor was kind, calm, and very supportive, which helped reduce my fear and stress.' },
    { name: 'Balaji K.', text: 'My wife chose Dr. Anushya as her gynecologist, and the doctor is truly excellent in her duty. She tells you only what is needed in a simple way, without overcomplicating things or making you fear for your life.' },
    { name: 'Monica T.', text: 'I had a very good experience at Medwell Women’s Clinic. I visited for treatment for stomach pain, and the doctor was very kind, patient, and professional. She clearly explained the cause of my problem…' },
    { name: 'Siva R.', text: 'Thank you for your outstanding dedication and care. I can’t explain my words because I married in 2019, after 6 years I conceived for the treatment of Anusuya mam, now I am blessed with boy baby in normal delivery. Heart full thanks to you and your team mam 🙏' },
    { name: 'Ajay S.', text: 'I am very grateful to Dr. Anushya. She is soft-spoken, clear in her explanations, and highly knowledgeable. She was fully dedicated and stayed by our side…' },
    { name: 'Priya N.', text: 'A special thanks to Dr. Anusuya mam, she did a great job with both of my 2 pregnancies. She is very knowledgeable and makes informed decisions. She explained everything to me in a very clear manner.' },
    { name: 'Sudha', text: 'We are very much grateful to Dr Anusuya mam. She is very kind, caring, humble and honestly explains before she proceeds with her treatment…' },
    { name: 'Bhuvaneswari V.', text: 'I approached Anusuya mam for my second delivery. She is very friendly and guided me well. She responds to me at any time and gave proper treatment. I had good experience throughout my pregnancy. Thank you mam for your great care.' },
    { name: 'Vasantha V.', text: 'During labour the doctor and nurses guided me well, and doctor explained each step. I had a safe and positive experience. I would recommend this Medwell clinic for normal delivery. And doctor was so friendly ❤️' },
    { name: 'B. S. Raadan', text: 'Well equipped clinic, Dr. Anusuya mam speaking kindly and answering all our doubts. Scan, blood test, pharmacy everything is available inside the clinic… Patients no need to wait for a long time.' },
    { name: 'Arthi R.', text: 'Dr. Anusya is a very positive person and she explains all queries in detail. My go to person!! I strongly recommend her for people who are in and around Thanjavur.' },
  ],
}

/** "Patient FAQ" on the live Patient Stories page. */
export const FAQ = [
  {
    q: 'Is my first visit scary?',
    a: 'Not at all. We prioritize comfort and take the time to listen before any clinical examination. Your first visit is mainly about understanding you.',
  },
  {
    q: 'Do you treat PCOS holistically?',
    a: 'Yes. We combine medical management with diet, lifestyle guidance, and emotional support for a complete PCOS wellness plan.',
  },
  {
    q: 'Can I book for my teenage daughter?',
    a: 'Absolutely. We provide specialized care for the "Blossom Years," helping young women understand their bodies with confidence.',
  },
  {
    q: 'Is the clinic accessible?',
    a: 'Yes. We are located prominently with easy access and patient parking available.',
  },
]

/** "Community Belonging" on the live Patient Stories page. */
export const SUPPORT_CIRCLES = {
  kicker: 'Community belonging',
  title: 'You are not alone',
  body: 'We host confidential group support circles for women navigating shared journeys. A safe space to listen and be heard.',
  topics: ['Infertility', 'Pregnancy Loss', 'Menopause', 'PCOS Support'],
  quote: 'I found a community here I didn’t know I needed.',
  quoteBy: 'Circle participant',
}

/** "You don't need a big problem to come to us" on the live Services page. */
export const REASSURANCE = {
  title: 'You don’t need a big problem\n*to come to us.*',
  body: 'A small worry. A quiet concern. A body signal you’ve been ignoring. A question you’ve been afraid to ask. These are all reasons enough to walk through our door.',
  points: ['Small questions and big concerns — both are important', 'Mon–Sat · By appointment · 96776 05596'],
}

/** "Reason for visit" options in the live appointment form. */
export const VISIT_REASONS = ['Gynaecology', 'Pregnancy', 'Fertility', 'Menopause', 'General Checkup']
