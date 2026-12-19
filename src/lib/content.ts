// All site copy, in Tamil and English, taken from the original P.K Ganesan Documentation page.

export type Bi = { ta: string; en: string };

export const nav: { key: string; label: Bi }[] = [
  { key: "about", label: { ta: "எங்களைப் பற்றி", en: "About" } },
  { key: "services", label: { ta: "சேவைகள்", en: "Services" } },
  { key: "process", label: { ta: "செயல்முறை", en: "Process" } },
  { key: "contact", label: { ta: "தொடர்புக்கு", en: "Contact" } },
];

export const hero = {
  eyebrow: { ta: "P.K. கணேசன் · அரசு உரிமம் பெற்ற பத்திர எழுத்தர் · போடிநாயக்கனூர்", en: "P.K Ganesan · Licensed deed writers · Bodinayakanur" },
  title: { ta: "உங்கள் சொத்து ஆவணங்கள், சரியாக எழுதப்பட்டு.", en: "Property documents, written right." },
  sub: {
    ta: "சொத்து வாங்க, விற்கத் தேவையான பத்திரங்களை தெளிவாக எழுதித் தருகிறோம். பதிவு வரை உங்களுடன் இருக்கிறோம்.",
    en: "We draft the deeds you need to buy or sell property, and stay with you right through registration.",
  },
  ctaPrimary: { ta: "எங்களைத் தொடர்பு கொள்ள", en: "Contact us" },
  ctaSecondary: { ta: "சேவைகளைப் பார்க்க", en: "See our services" },
  beatOne: { ta: "விவரங்களைச் சரிபார்த்து, பத்திரத்தை தெளிவாக எழுதுகிறோம்.", en: "We check the details and write the deed clearly." },
  beatTwo: { ta: "பதிவு வரை உங்களுடன் இருக்கிறோம்.", en: "And we stay with you right through registration." },
  scroll: { ta: "கீழே உருட்டவும்", en: "Scroll" },
};

export const about = {
  label: { ta: "எங்களைப் பற்றி", en: "About us" },
  team: { ta: "எங்கள் குழு", en: "The people" },
  title: { ta: "60 ஆண்டுகளாக தொடர்ந்து மக்கள் சேவையில்", en: "Serving people for 60 years" },
  lead: {
    ta: "P.K. கணேசன் டாக்குமென்டேஷன், போடிநாயக்கனூரில் 3-வது தலைமுறையாக அரசு உரிமம் பெற்ற பத்திர எழுத்தர் அலுவலகம்.",
    en: "P.K Ganesan Documentation is a government-licensed deed writer office in Bodinayakanur, Theni, now in the third generation.",
  },
  years: { ta: "ஆண்டுகள்", en: "years" },
  generation: { ta: "தலைமுறை", en: "generation" },
  licenceLabel: { ta: "ஆவண உரிமம் எண்", en: "Document writer licence no." },
  licence: "C.63.PYK/1991 & C.01/2024",
  people: [
    {
      name: { ta: "P.K. கணேசன்", en: "P.K Ganesan" },
      role: { ta: "நிறுவனர் · அரசு உரிமம் பெற்ற பத்திர எழுத்தர்", en: "Founder · Licensed deed writer" },
      parent: { ta: "த/பெ. P. கந்தசாமி", en: "S/o P. Kanthasamy" },
      phones: ["92452 88713", "97916 18600"],
      photo: "/images/pk-ganesan.png",
    },
    {
      name: { ta: "S. வெங்கடேசன்", en: "S. Venkadesan" },
      role: { ta: "உதவி", en: "Assistant" },
      parent: null,
      phones: ["97870 52717"],
      photo: "/images/s-venkadesan.jpg",
    },
  ],
};

export const services = {
  label: { ta: "சேவைகள்", en: "What we write" },
  title: { ta: "சொத்து வாங்க, விற்க தேவையான எல்லா பத்திரங்களும்", en: "Every deed you need to buy or sell property" },
  lead: {
    ta: "உங்கள் சொத்து விவரங்களுக்கு ஏற்ப ஒவ்வொரு ஆவணமும் தனியாக எழுதப்படுகிறது.",
    en: "Each document is drafted for your property's own details, not copied from a template.",
  },
  ask: { ta: "WhatsApp-இல் கேட்க", en: "Ask on WhatsApp" },
  items: [
    { name: { ta: "கிரைய பத்திரம்", en: "Sale deed" }, desc: { ta: "சொத்தை விற்கும்போது, வாங்கும்போது எழுதப்படும் முக்கிய பத்திரம்.", en: "The main deed when property is sold or bought." } },
    { name: { ta: "கிரைய ஒப்பந்தம்", en: "Agreement of sale" }, desc: { ta: "முன்பணம், கால அவகாசம் உள்ளிட்ட நிபந்தனைகளுடன் விற்பனை ஒப்பந்தம்.", en: "Advance, timeline and conditions agreed before the final sale." } },
    { name: { ta: "தான / செட்டில்மென்ட் பத்திரம்", en: "Gift / settlement deed" }, desc: { ta: "குடும்பத்திற்குள் சொத்தை இலவசமாக மாற்றுவதற்கு.", en: "Transfer of property to family members without sale." } },
    { name: { ta: "பாகப்பிரிவினை பத்திரம்", en: "Partition deed" }, desc: { ta: "பங்குதாரர்களுக்குள் சொத்தைப் பிரித்துக் கொள்ள.", en: "Dividing joint property among co-owners." } },
    { name: { ta: "அடமானப் பத்திரம்", en: "Mortgage deed" }, desc: { ta: "சொத்தை ஈடாக வைத்து கடன் பெறுவதற்கு.", en: "Pledging property as security for a loan." } },
    { name: { ta: "வாடகை / குத்தகை ஒப்பந்தம்", en: "Rental and lease agreement" }, desc: { ta: "வீடு, கடை, நிலம் வாடகைக்கு விடுவதற்கு.", en: "For renting out a house, shop or land." } },
    { name: { ta: "பொது அதிகார பத்திரம்", en: "Power of attorney" }, desc: { ta: "உங்கள் சார்பில் சொத்து விவகாரங்களைக் கவனிக்க ஒருவரை நியமிக்க.", en: "Authorising someone to act for you on property matters." } },
    { name: { ta: "உயில்", en: "Will" }, desc: { ta: "உங்கள் சொத்து யாருக்குச் சேர வேண்டும் என்பதை எழுதி வைக்க.", en: "Writing down who should inherit your property." } },
    { name: { ta: "வில்லங்கச் சான்று மற்றும் நகல்", en: "Patta transfer and EC" }, desc: { ta: "பட்டா பெயர் மாற்றம், வில்லங்கச் சான்றிதழுக்கான விண்ணப்பங்கள்.", en: "Applications for patta name change and encumbrance certificate." } },
  ] as { name: Bi; desc: Bi }[],
};

export const process = {
  label: { ta: "செயல்முறை", en: "How it works" },
  title: { ta: "நான்கு படிகளில் உங்கள் ஆவணம்", en: "Your document in four steps" },
  steps: [
    { name: { ta: "ஆவணங்களைக் கொண்டு வாருங்கள்", en: "Bring your papers" }, desc: { ta: "சொத்து, இரு தரப்பினர் விவரங்களுடன் அலுவலகம் வாருங்கள்.", en: "Visit with the property and party details." } },
    { name: { ta: "பத்திரம் தயாரிப்பு", en: "We draft the deed" }, desc: { ta: "விவரங்களைச் சரிபார்த்து, பத்திரத்தை தெளிவாக எழுதுகிறோம்.", en: "We check the details and write the deed clearly." } },
    { name: { ta: "நீங்கள் சரிபார்க்கலாம்", en: "You review it" }, desc: { ta: "பெயர், எல்லை, தொகை எல்லாம் சரியா என்று பார்த்து உறுதி செய்யலாம்.", en: "Confirm names, boundaries and amounts before anything is signed." } },
    { name: { ta: "பதிவுக்கு உதவி", en: "Registration support" }, desc: { ta: "முத்திரைத் தாள், சார்பதிவாளர் அலுவலகப் பதிவுக்கு வழிகாட்டுகிறோம்.", en: "We guide you on stamp paper and the Sub-Registrar visit." } },
  ] as { name: Bi; desc: Bi }[],
};

export const checklist = {
  label: { ta: "தயாராக வைக்க", en: "Before you visit" },
  title: { ta: "வரும்போது இவற்றைக் கொண்டு வாருங்கள்", en: "What to bring with you" },
  lead: {
    ta: "பத்திர வகையைப் பொறுத்து தேவைகள் மாறும். இல்லாதவை இருந்தால் முன்பே கேளுங்கள்.",
    en: "What you need depends on the deed. If something is missing, ask us first.",
  },
  groups: [
    {
      id: "house",
      title: { ta: "வீட்டு மனை பத்திரமாக இருந்தால்", en: "If it is a house / plot deed" },
      items: [
        { ta: "முந்தைய (மூல) பத்திரம்", en: "Previous (parent) deed" },
        { ta: "பட்டா, சிட்டா, அடங்கல்", en: "Patta, chitta, adangal" },
        { ta: "வில்லங்கச் சான்றிதழ் (EC)", en: "Encumbrance certificate (EC)" },
        { ta: "இரு தரப்பினரின் ஆதார், பான் நகல்கள்", en: "Aadhaar and PAN copies of both parties" },
        { ta: "சர்வே எண், நான்கு எல்லை விவரம்", en: "Survey number and four-side boundaries" },
        { ta: "சொத்து வரி, மின் கட்டண ரசீது", en: "Property tax and electricity bill receipts" },
        { ta: "GEO location உடன் கூடிய இடத்தின் புகைப்படம்", en: "Photograph of the place with GEO location" },
      ] as Bi[],
    },
    {
      id: "land",
      title: { ta: "நிலமாக இருந்தால்", en: "If it is land" },
      items: [
        { ta: "முந்தைய (மூல) பத்திரம்", en: "Previous (parent) deed" },
        { ta: "பட்டா, சிட்டா, அடங்கல்", en: "Patta, chitta, adangal" },
        { ta: "வில்லங்கச் சான்றிதழ் (EC)", en: "Encumbrance certificate (EC)" },
        { ta: "இரு தரப்பினரின் ஆதார், பான் நகல்கள்", en: "Aadhaar and PAN copies of both parties" },
        { ta: "சர்வே எண், நான்கு எல்லை விவரம்", en: "Survey number and four-side boundaries" },
        { ta: "GEO location உடன் கூடிய இடத்தின் புகைப்படம்", en: "Photograph of the place with GEO location" },
      ] as Bi[],
    },
    {
      id: "vacant",
      title: { ta: "காலி மனை இடமாக இருந்தால்", en: "If it is a vacant plot" },
      items: [
        { ta: "முந்தைய (மூல) பத்திரம்", en: "Previous (parent) deed" },
        { ta: "பட்டா, சிட்டா, அடங்கல்", en: "Patta, chitta, adangal" },
        { ta: "வில்லங்கச் சான்றிதழ் (EC)", en: "Encumbrance certificate (EC)" },
        { ta: "இரு தரப்பினரின் ஆதார், பான் நகல்கள்", en: "Aadhaar and PAN copies of both parties" },
        { ta: "சர்வே எண், நான்கு எல்லை விவரம்", en: "Survey number and four-side boundaries" },
        { ta: "GEO location உடன் கூடிய இடத்தின் புகைப்படம்", en: "Photograph of the place with GEO location" },
      ] as Bi[],
    },
    {
      id: "marriage",
      title: { ta: "திருமணப் பதிவாக இருந்தால்", en: "If it is for marriage registration" },
      items: [
        { ta: "மணமகன், மணமகள் ஆதார்", en: "Bridegroom and bride Aadhaar" },
        { ta: "மணமகன், மணமகள் மதிப்பெண் சான்றிதழ் (10th அல்லது 12th)", en: "Bridegroom and bride mark sheets (10th or 12th)" },
        { ta: "சமூகச் சான்றிதழ்", en: "Community certificate" },
        { ta: "குடும்ப அட்டை", en: "Family card" },
        { ta: "திருமணப் பத்திரிக்கை", en: "Marriage invitation" },
        { ta: "மண்டப ரசீது", en: "Mandap receipt" },
        { ta: "அம்மா, அப்பா ஆதார் அட்டை", en: "Mother and father Aadhaar cards" },
      ] as Bi[],
    },
  ],
};

export const contact = {
  label: { ta: "தொடர்புக்கு", en: "Contact" },
  title: { ta: "எங்கள் அலுவலகத்திற்கு வாருங்கள்", en: "Visit or call our office" },
  copy: { ta: "நகலெடு", en: "Copy" },
  copied: { ta: "நகலெடுக்கப்பட்டது", en: "Copied" },
  call: { ta: "அழைக்க", en: "Call" },
  people: [
    { name: { ta: "P.K. கணேசன்", en: "P.K Ganesan" }, phones: ["97916 18600", "92452 88713"] },
    { name: { ta: "வெங்கடேசன்", en: "Venkadesan" }, phones: ["97870 52717"] },
  ],
  whatsapp: "97870 52717",
  addressLabel: { ta: "முகவரி", en: "Address" },
  address: { ta: "பழைய மீனாட்சி தியேட்டர் காம்ப்ளக்ஸ், போடிநாயக்கனூர்", en: "Old Meenakshi Theatre Complex, Bodinayakanur" },
  maps: { ta: "Google Maps-இல் பார்க்க", en: "Open in Google Maps" },
  mapsUrl:
    "https://www.google.com/maps/search/?api=1&query=Ganesan+documentation+Bodinayakanur&query_place_id=ChIJheZhEe8NBzsRFXzBQjr92KU",
  hoursLabel: { ta: "நேரம்", en: "Hours" },
  hours: { ta: "திங்கள் – சனி, காலை 9.30 – இரவு 8 மணி. ஞாயிறு விடுமுறை.", en: "Monday – Saturday, 9.30 am – 8 pm. Closed on Sundays." },
  open: { ta: "இப்போது திறந்துள்ளது", en: "Open now" },
  closed: { ta: "இப்போது மூடியுள்ளது", en: "Closed now" },
  disclaimer: {
    ta: "இந்த இணையதளம் பொதுவான தகவலுக்காக மட்டும். உங்கள் சொத்து தொடர்பான இறுதி முடிவுகளுக்கு, ஆவணங்களை நேரில் காட்டி ஆலோசிக்கவும்.",
    en: "This website is general information only. For decisions about your own property, bring your papers in and talk to us in person.",
  },
};

export const footer = {
  tagline: { ta: "P.K. கணேசன் · போடிநாயக்கனூர் பத்திர எழுத்தர்", en: "P.K Ganesan · Deed writers, Bodinayakanur" },
  top: { ta: "மேலே செல்ல", en: "Back to top" },
};

export const tel = (n: string) => `tel:+91${n.replace(/\s/g, "")}`;
export const wa = (n: string, text?: string) =>
  `https://wa.me/91${n.replace(/\s/g, "")}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
