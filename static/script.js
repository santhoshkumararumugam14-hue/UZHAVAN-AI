/* ==========================================================================
   KisanMitra AI — script.js
   Full multilingual system, district search, form logic, voice input,
   splash screen, bottom navigation, history management.
   ========================================================================== */

// ====================== TRANSLATIONS ======================
const T = {
  "தமிழ்": {
    brandTitle: "உழவன் நண்பன்",
    brandSub: "ஸ்மார்ட் பயிர் பரிந்துரை",
    heroBadge: "🌾 இந்திய விவசாயிகளுக்காக உருவாக்கப்பட்டது",
    heroTitle: "சிறப்பாக விளைவிங்க. நல்லா சம்பாதிங்க.",
    heroDesc: "உங்க நிலம், பருவம், தண்ணீர் வசதி, பட்ஜெட்டுக்கு ஏத்த சரியான பயிரை கண்டுபிடிங்க.",
    heroCta: "பயிர் பரிந்துரை பெறுங்கள் 🌾",
    freeBadge: "100% இலவசம்",
    featTitle: "உழவன் நண்பன் எப்படி உதவுகிறது",
    feat1Title: "சரியான பயிர் தேர்வு",
    feat1Desc: "உங்க மண், ஈரப்பதம், காலநிலைக்கு பொருத்தமான பயிர்களை கண்டுபிடிங்க.",
    feat2Title: "லாபக் கணக்கு",
    feat2Desc: "சாகுபடி செலவு, வருவாய், நிகர லாபத்தை முன்கூட்டியே தெரிஞ்சுக்கோங்க.",
    feat3Title: "மண்டி விலை",
    feat3Desc: "சந்தை விலை போக்கு, தேவை நிலவரம் பத்தி தெரிஞ்சுக்கோங்க.",
    infoBanner: "💡 இது ICAR மற்றும் மாநில வேளாண் பல்கலைக்கழக தரவுகளை அடிப்படையாகக் கொண்டது.",
    formBadge: "பண்ணை விவரங்கள்",
    formTitle: "உங்க பண்ணை விவரங்களை சொல்லுங்க",
    formDesc: "தனிப்பயனாக்கப்பட்ட பயிர் பரிந்துரைக்கு உங்க விவரங்களை உள்ளிடுங்க.",
    lblName: "விவசாயி பெயர்",
    phName: "உதா: ராமேஷ் குமார்",
    lblState: "மாநிலம்",
    lblDistrict: "மாவட்டம்",
    phDistrict: "மாவட்டம் தேடுங்கள்...",
    lblSoil: "மண் வகை",
    soilClay: "களிமண்",
    soilClayHelp: "அதிக நீர் பிடிப்பு (நெல், வாழை)",
    soilRed: "செம்மண்",
    soilRedHelp: "நல்ல வடிகால் (நிலக்கடலை, சிறுதானியம்)",
    soilBlack: "கரிசல் மண்",
    soilBlackHelp: "ஈரப்பதம் தக்கவைக்கும் (பருத்தி, சோயா)",
    soilLoamy: "வண்டல் மண்",
    soilLoamyHelp: "வளமான மண் (கோதுமை, கரும்பு, காய்கறி)",
    soilSandy: "மணல் மண்",
    soilSandyHelp: "வேகமாக வடிகால் (தென்னை, கம்பு)",
    lblLand: "நிலத்தின் அளவு",
    unitAcre: "ஏக்கர்",
    lblWater: "நீர் வசதி",
    waterLow: "குறைவு",
    waterMed: "நடுத்தரம்",
    waterHigh: "அதிகம்",
    lblSeason: "பருவம்",
    seasonKharif: "காரிஃப்",
    seasonRabi: "ரபி",
    seasonSummer: "கோடை",
    lblSowing: "விதைப்பு தேதி",
    valSowing: "சரியான விதைப்பு தேதியை உள்ளிடவும்.",
    lblBudget: "பட்ஜெட்",
    phBudget: "உதா: 35000",
    lblPrevCrop: "முந்தைய பயிர்",
    optOptional: "(விருப்பத்திற்குரியது)",
    prevNone: "எதுவுமில்லை / தரிசு",
    prevPaddy: "நெல்",
    prevWheat: "கோதுமை",
    prevCotton: "பருத்தி",
    prevSugarcane: "கரும்பு",
    prevOther: "வேறு",
    submitBtn: "🌾 சிறந்த பயிர்களைப் பரிந்துரைக்கவும்",
    trustNote: "உங்க பகுதியின் வேளாண் காலநிலை அடிப்படையில் AI பகுப்பாய்வு. கட்டணம் இல்லை.",
    valName: "விவசாயி பெயரை உள்ளிடுங்கள்.",
    valDistrict: "மாவட்டத்தை தேர்வு செய்யுங்கள்.",
    valSoil: "மண் வகையை தேர்வு செய்யுங்கள்.",
    valWater: "நீர் வசதியை தேர்வு செய்யுங்கள்.",
    valSeason: "பருவத்தை தேர்வு செய்யுங்கள்.",
    valLand: "நிலத்தின் அளவு 0 ஏக்கருக்கு மேல் இருக்க வேண்டும்.",
    valBudget: "குறைந்தபட்ச பட்ஜெட் ₹1,000 இருக்க வேண்டும்.",
    navHome: "முகப்பு",
    navMandi: "மண்டி",
    navWeather: "வானிலை",
    navDistricts: "மாவட்ட தரவு",
    distDataTitle: "மாவட்டத் தரவு (அனைத்து மாநிலங்கள்)",
    navHistory: "வரலாறு",
    mandiTitle: "மண்டி விலைகள்",
    mandiUnavail: "அதிகாரப்பூர்வ மண்டி தரவு கிடைக்கவில்லை",
    mandiUnavailDesc: "தயவுசெய்து சிறிது நேரம் கழித்து மீண்டும் முயற்சிக்கவும்.",
    mandiRetryBtn: "மீண்டும் முயற்சி",
    weatherTitle: "வானிலை நிலவரம்",
    weatherUnavail: "மாவட்டத்தை தேர்வு செய்யுங்கள்",
    weatherUnavailDesc: "Open-Meteo நேரடி 7-நாள் வானிலையைப் பார்க்க முகப்பில் மாநிலம் மற்றும் மாவட்டத்தைத் தேர்ந்தெடுக்கவும்.",
    weatherLoading: "வானிலை ஏற்றப்படுகிறது...",
    weatherRetryError: "Internet Check Pannunga, Try Again",
    weatherRetryBtn: "மீண்டும் முயற்சி",
    weatherHumidity: "ஈரப்பதம்",
    weatherWind: "காற்று வேகம்",
    weatherPrecip: "மழை அளவு",
    weather7DayTitle: "7-நாள் வானிலை முன்னறிவிப்பு",
    weatherRainfallChart: "7-நாள் மழைப்பொழிவு வரைபடம் (mm)",
    historyTitle: "உங்கள் முந்தைய தேடல்கள்",
    historyEmpty: "இதுவரை எந்த பயிர் பரிந்துரையும் கோரப்படவில்லை.",
    historyEmptyDesc: "நீங்கள் பயிர் பரிந்துரை பெற்ற பிறகு, உங்கள் தேடல்கள் இங்கே தோன்றும்.",
    retryBtn: "மீண்டும் முயற்சிக்கவும்",
    footerBrand: "உழவன் நண்பன்",
    footerSub: "இந்தியாவின் ஒவ்வொரு விவசாயிக்கும் நவீன வேளாண்மை",
    footerCopy: "© 2026 உழவன் நண்பன்",
    navLogin: "🔑 உள்நுழை",
    authLoginBadge: "கடவுச்சொல் உள்நுழைவு",
    authLoginTitle: "விவசாயி உள்நுழைவு",
    authLoginSub: "உங்கள் சேமிக்கப்பட்ட பண்ணை வரலாற்றைப் பார்க்க மொபைல் எண் மற்றும் கடவுச்சொல்லுடன் உள்நுழையவும்.",
    authSignupBadge: "புதிய கணக்கு",
    authSignupTitle: "விவசாயி கணக்கு உருவாக்குங்கள்",
    authSignupSub: "உங்கள் பயிர் பரிந்துரைகளை சேமிக்க மொபைல் எண் மற்றும் கடவுச்சொல்லுடன் பதிவு செய்யுங்கள்.",
    lblAuthFullname: "முழு பெயர்",
    lblAuthMobile: "மொபைல் எண்",
    lblAuthPreflang: "விருப்ப மொழி",
    lblAuthPassword: "கடவுச்சொல்",
    lblAuthConfirm: "கடவுச்சொல்லை உறுதிப்படுத்துக",
    btnLoginSubmit: "உள்நுழைக",
    btnSignupSubmit: "கணக்கை உருவாக்கு",
    btnLogout: "வெளியேறு",
    authNoAcct: "புதிய பயனரா?",
    authGotoSignup: "கணக்கு உருவாக்கு",
    authHasAcct: "ஏற்கனவே கணக்கு உள்ளதா?",
    authGotoLogin: "உள்நுழை",
    footerHelpline: "கிசான் உதவி எண்",
    voiceUnsupported: "இந்த உலாவி குரல் உள்ளீட்டை ஆதரிக்கவில்லை.",
    voiceListening: "கேட்கிறது..."
  },
  "English": {
    brandTitle: "KisanMitra AI",
    brandSub: "Smart Crop Recommendation",
    heroBadge: "🌾 Built for Every Farmer in India",
    heroTitle: "Grow Smarter. Earn Better.",
    heroDesc: "Find the right crop for your land, season, water availability, and budget.",
    heroCta: "Get Crop Recommendation 🌾",
    freeBadge: "100% Free",
    featTitle: "How KisanMitra AI Helps You",
    feat1Title: "Smart Crop Match",
    feat1Desc: "Find crops suited to your soil type, moisture level, and local climate.",
    feat2Title: "Profit Estimate",
    feat2Desc: "Plan expected cultivation cost, gross revenue, and net earnings per acre.",
    feat3Title: "Mandi Trends",
    feat3Desc: "Understand current market price trends and demand forecasts.",
    infoBanner: "💡 Based on ICAR & State Agricultural University verified datasets.",
    formBadge: "FARM DETAILS",
    formTitle: "Tell Us About Your Farm",
    formDesc: "Enter your details for a personalized crop recommendation.",
    lblName: "Farmer Name",
    phName: "e.g. Ramesh Kumar",
    lblState: "State",
    lblDistrict: "District",
    phDistrict: "Search district...",
    lblSoil: "Soil Type",
    soilClay: "Clay Soil",
    soilClayHelp: "High water retention (Paddy, Banana)",
    soilRed: "Red Soil",
    soilRedHelp: "Well-drained (Groundnut, Millet)",
    soilBlack: "Black Soil",
    soilBlackHelp: "Moisture retentive (Cotton, Soybean)",
    soilLoamy: "Loamy Soil",
    soilLoamyHelp: "Fertile & balanced (Wheat, Sugarcane, Veg)",
    soilSandy: "Sandy Soil",
    soilSandyHelp: "Fast draining (Coconut, Bajra)",
    lblLand: "Land Size",
    unitAcre: "Acres",
    lblWater: "Water Availability",
    waterLow: "Low",
    waterMed: "Medium",
    waterHigh: "High",
    lblSeason: "Season",
    seasonKharif: "Kharif",
    seasonRabi: "Rabi",
    seasonSummer: "Summer",
    lblSowing: "Sowing Date",
    valSowing: "Please enter a valid sowing date.",
    lblBudget: "Budget",
    phBudget: "e.g. 35000",
    lblPrevCrop: "Previous Crop",
    optOptional: "(Optional)",
    prevNone: "None / Fallow",
    prevPaddy: "Paddy / Rice",
    prevWheat: "Wheat",
    prevCotton: "Cotton",
    prevSugarcane: "Sugarcane",
    prevOther: "Other",
    submitBtn: "🌾 Recommend Best Crops",
    trustNote: "Instant AI analysis based on your region's agro-climatic zone. No fee required.",
    valName: "Please enter farmer name.",
    valDistrict: "Please select a district.",
    valSoil: "Please select soil type.",
    valWater: "Please select water availability.",
    valSeason: "Please select a season.",
    valLand: "Land size must be greater than 0 acres.",
    valBudget: "Minimum budget must be at least ₹1,000.",
    navHome: "Home",
    navMandi: "Mandi",
    navWeather: "Weather",
    navDistricts: "District Data",
    distDataTitle: "District Data (All States)",
    navHistory: "History",
    mandiTitle: "Mandi Prices",
    mandiUnavail: "Official Mandi Data Unavailable",
    mandiUnavailDesc: "Please try again later.",
    mandiRetryBtn: "Retry",
    weatherTitle: "Weather Forecast",
    weatherUnavail: "Select District for Live Weather",
    weatherUnavailDesc: "Select a state and district on the Home tab to load live 7-day Open-Meteo forecast.",
    weatherLoading: "Weather Loading...",
    weatherRetryError: "Internet Check Pannunga, Try Again",
    weatherRetryBtn: "Retry",
    weatherHumidity: "Humidity",
    weatherWind: "Wind",
    weatherPrecip: "Precipitation",
    weather7DayTitle: "7-Day Weather Forecast",
    weatherRainfallChart: "7-Day Expected Rainfall (mm)",
    historyTitle: "Your Past Queries",
    historyEmpty: "No crop recommendations requested yet.",
    historyEmptyDesc: "After you get a crop recommendation, your queries will appear here.",
    retryBtn: "Retry",
    footerBrand: "KisanMitra AI",
    footerSub: "Smart Farming for Every Farmer in India",
    footerCopy: "© 2026 KisanMitra AI",
    navLogin: "🔑 Login",
    authLoginBadge: "PASSWORD LOGIN",
    authLoginTitle: "Farmer Login",
    authLoginSub: "Sign in with your mobile number and password to view your saved farm history.",
    authSignupBadge: "CREATE ACCOUNT",
    authSignupTitle: "Create Farmer Account",
    authSignupSub: "Register with your mobile number and password to save your crop recommendations.",
    lblAuthFullname: "Full Name",
    lblAuthMobile: "Mobile Number",
    lblAuthPreflang: "Preferred Language",
    lblAuthPassword: "Password",
    lblAuthConfirm: "Confirm Password",
    btnLoginSubmit: "Login",
    btnSignupSubmit: "Create Account",
    btnLogout: "Logout",
    authNoAcct: "New to KisanMitra AI?",
    authGotoSignup: "Create Account",
    authHasAcct: "Already have an account?",
    authGotoLogin: "Login",
    footerHelpline: "Kisan Helpline",
    voiceUnsupported: "Voice input is not supported by this browser.",
    voiceListening: "Listening..."
  },
  "हिन्दी": {
    brandTitle: "उझवन AI",
    brandSub: "स्मार्ट फसल सलाह",
    heroBadge: "🌾 भारत के हर किसान के लिए",
    heroTitle: "बेहतर उगाएं। ज़्यादा कमाएं।",
    heroDesc: "अपनी ज़मीन, मौसम, पानी और बजट के हिसाब से सही फसल चुनें।",
    heroCta: "फसल सलाह पाएं 🌾",
    freeBadge: "100% मुफ़्त",
    featTitle: "उझवन AI कैसे मदद करता है",
    feat1Title: "सही फसल चयन",
    feat1Desc: "आपकी मिट्टी, नमी और जलवायु के अनुसार उपयुक्त फसलें।",
    feat2Title: "मुनाफ़े का अनुमान",
    feat2Desc: "खेती की लागत, कमाई और शुद्ध मुनाफ़ा पहले से जानें।",
    feat3Title: "मंडी भाव",
    feat3Desc: "बाज़ार की ताज़ा कीमतें और माँग का रुझान समझें।",
    infoBanner: "💡 ICAR और राज्य कृषि विश्वविद्यालय के सत्यापित आँकड़ों पर आधारित।",
    formBadge: "खेत का विवरण",
    formTitle: "अपने खेत के बारे में बताएं",
    formDesc: "व्यक्तिगत फसल सलाह के लिए अपनी जानकारी भरें।",
    lblName: "किसान का नाम",
    phName: "जैसे: रमेश कुमार",
    lblState: "राज्य",
    lblDistrict: "ज़िला",
    phDistrict: "ज़िला खोजें...",
    lblSoil: "मिट्टी का प्रकार",
    soilClay: "चिकनी मिट्टी",
    soilClayHelp: "अधिक जल धारण (धान, केला)",
    soilRed: "लाल मिट्टी",
    soilRedHelp: "अच्छी जल निकासी (मूंगफली, बाजरा)",
    soilBlack: "काली मिट्टी",
    soilBlackHelp: "नमी धारक (कपास, सोयाबीन)",
    soilLoamy: "दोमट मिट्टी",
    soilLoamyHelp: "उपजाऊ मिट्टी (गेहूँ, गन्ना, सब्ज़ी)",
    soilSandy: "बलुई मिट्टी",
    soilSandyHelp: "तेज़ जल निकासी (नारियल, बाजरा)",
    lblLand: "ज़मीन का आकार",
    unitAcre: "एकड़",
    lblWater: "पानी की उपलब्धता",
    waterLow: "कम",
    waterMed: "मध्यम",
    waterHigh: "अधिक",
    lblSeason: "मौसम",
    seasonKharif: "खरीफ़",
    seasonRabi: "रबी",
    seasonSummer: "ज़ायद",
    lblSowing: "बुवाई की तारीख",
    valSowing: "कृपया बुवाई की सही तारीख चुनें।",
    lblBudget: "बजट",
    phBudget: "जैसे: 35000",
    lblPrevCrop: "पिछली फसल",
    optOptional: "(वैकल्पिक)",
    prevNone: "कोई नहीं / खाली",
    prevPaddy: "धान",
    prevWheat: "गेहूँ",
    prevCotton: "कपास",
    prevSugarcane: "गन्ना",
    prevOther: "अन्य",
    submitBtn: "🌾 सर्वोत्तम फसल सुझाएं",
    trustNote: "आपके क्षेत्र की कृषि-जलवायु पर आधारित तत्काल AI विश्लेषण। पूरी तरह मुफ़्त।",
    valName: "कृपया किसान का नाम दर्ज करें।",
    valDistrict: "कृपया ज़िला चुनें।",
    valSoil: "कृपया मिट्टी का प्रकार चुनें।",
    valWater: "कृपया पानी की उपलब्धता चुनें।",
    valSeason: "कृपया मौसम चुनें।",
    valLand: "ज़मीन का आकार 0 एकड़ से अधिक होना चाहिए।",
    valBudget: "न्यूनतम बजट ₹1,000 होना चाहिए।",
    navHome: "होम",
    navMandi: "मंडी",
    navWeather: "मौसम",
    navDistricts: "ज़िला डेटा",
    distDataTitle: "ज़िला डेटा (सभी राज्य)",
    navHistory: "इतिहास",
    mandiTitle: "मंडी भाव",
    mandiUnavail: "आधिकारिक मंडी डेटा उपलब्ध नहीं",
    mandiUnavailDesc: "कृपया कुछ समय बाद पुनः प्रयास करें।",
    mandiRetryBtn: "पुनः प्रयास",
    weatherTitle: "मौसम का हाल",
    weatherUnavail: "लाइव मौसम के लिए ज़िला चुनें",
    weatherUnavailDesc: "Open-Meteo से 7-दिन का लाइव मौसम देखने के लिए होम टैब में राज्य और ज़िला चुनें।",
    weatherLoading: "मौसम लोड हो रहा है...",
    weatherRetryError: "Internet Check Pannunga, Try Again",
    weatherRetryBtn: "पुनः प्रयास",
    weatherHumidity: "नमी",
    weatherWind: "हवा",
    weatherPrecip: "वर्षा",
    weather7DayTitle: "7-दिन का मौसम पूर्वानुमान",
    weatherRainfallChart: "7-दिन की संभावित वर्षा (mm)",
    historyTitle: "आपकी पिछली खोजें",
    historyEmpty: "अभी तक कोई फसल सलाह नहीं माँगी गई।",
    historyEmptyDesc: "फसल सलाह लेने के बाद आपकी खोजें यहाँ दिखेंगी।",
    retryBtn: "पुनः प्रयास",
    footerBrand: "उझवन AI",
    footerSub: "भारत के हर किसान के लिए स्मार्ट कृषि",
    footerCopy: "© 2026 उझवन AI",
    navLogin: "🔑 लॉगिन",
    authLoginBadge: "पासवर्ड लॉगिन",
    authLoginTitle: "किसान लॉगिन",
    authLoginSub: "अपना सहेजा गया खेत इतिहास देखने के लिए मोबाइल नंबर और पासवर्ड से लॉगिन करें।",
    authSignupBadge: "नया खाता",
    authSignupTitle: "किसान खाता बनाएं",
    authSignupSub: "अपनी फसल सलाह सहेजने के लिए मोबाइल नंबर और पासवर्ड से पंजीकरण करें।",
    lblAuthFullname: "पूरा नाम",
    lblAuthMobile: "मोबाइल नंबर",
    lblAuthPreflang: "पसंदीदा भाषा",
    lblAuthPassword: "पासवर्ड",
    lblAuthConfirm: "पासवर्ड की पुष्टि करें",
    btnLoginSubmit: "लॉगिन करें",
    btnSignupSubmit: "खाता बनाएं",
    btnLogout: "लॉगआउट",
    authNoAcct: "उझवन AI पर नए हैं?",
    authGotoSignup: "खाता बनाएं",
    authHasAcct: "पहले से खाता है?",
    authGotoLogin: "लॉगिन",
    footerHelpline: "किसान हेल्पलाइन",
    voiceUnsupported: "यह ब्राउज़र वॉइस इनपुट सपोर्ट नहीं करता।",
    voiceListening: "सुन रहा हूँ..."
  },
  "తెలుగు": {
    brandTitle: "ఉళవన్ AI",
    brandSub: "స్మార్ట్ పంట సిఫార్సు",
    heroBadge: "🌾 భారతదేశంలోని ప్రతి రైతు కోసం",
    heroTitle: "తెలివిగా సాగు చేయండి. అధికంగా సంపాదించండి.",
    heroDesc: "మీ భూమి, సీజన్, నీటి లభ్యత, బడ్జెట్‌కు తగిన సరైన పంటను కనుగొనండి.",
    heroCta: "పంట సిఫార్సు పొందండి 🌾",
    freeBadge: "100% ఉచితం",
    featTitle: "ఉళవన్ AI ఎలా సహాయపడుతుంది",
    feat1Title: "సరైన పంట ఎంపిక",
    feat1Desc: "మీ నేల, తేమ, వాతావరణానికి సరిపోయే పంటలను కనుగొనండి.",
    feat2Title: "లాభాల అంచనా",
    feat2Desc: "సాగు ఖర్చు, ఆదాయం, నికర లాభాన్ని ముందుగానే తెలుసుకోండి.",
    feat3Title: "మార్కెట్ ధరలు",
    feat3Desc: "ప్రస్తుత మార్కెట్ ధరల ధోరణులు, డిమాండ్ అంచనాలను తెలుసుకోండి.",
    infoBanner: "💡 ICAR & రాష్ట్ర వ్యవసాయ విశ్వవిద్యాలయ ధృవీకృత డేటా ఆధారితం.",
    formBadge: "వ్యవసాయ వివరాలు",
    formTitle: "మీ పొలం వివరాలు చెప్పండి",
    formDesc: "వ్యక్తిగత పంట సిఫార్సు కోసం మీ వివరాలను నమోదు చేయండి.",
    lblName: "రైతు పేరు",
    phName: "ఉదా: రమేష్ కుమార్",
    lblState: "రాష్ట్రం",
    lblDistrict: "జిల్లా",
    phDistrict: "జిల్లా వెతకండి...",
    lblSoil: "నేల రకం",
    soilClay: "బంకమట్టి నేల",
    soilClayHelp: "అధిక నీటి నిల్వ (వరి, అరటి)",
    soilRed: "ఎర్ర నేల",
    soilRedHelp: "మంచి నీటి పారుదల (వేరుశనగ, చిరుధాన్యాలు)",
    soilBlack: "నల్లరేగడి నేల",
    soilBlackHelp: "తేమ నిల్వ (ప్రత్తి, సోయాబీన్)",
    soilLoamy: "ఒండ్రు నేల",
    soilLoamyHelp: "సారవంతమైన నేల (గోధుమ, చెరకు)",
    soilSandy: "ఇసుక నేల",
    soilSandyHelp: "వేగంగా నీరు పోయే నేల (కొబ్బరి, సజ్జ)",
    lblLand: "భూమి విస్తీర్ణం",
    unitAcre: "ఎకరాలు",
    lblWater: "నీటి లభ్యత",
    waterLow: "తక్కువ",
    waterMed: "మధ్యస్థం",
    waterHigh: "ఎక్కువ",
    lblSeason: "సీజన్",
    seasonKharif: "ఖరీఫ్",
    seasonRabi: "రబీ",
    seasonSummer: "వేసవి",
    lblSowing: "విత్తే తేదీ",
    valSowing: "దయచేసి విత్తే తేదీని ఎంచుకోండి.",
    lblBudget: "బడ్జెట్",
    phBudget: "ఉదా: 35000",
    lblPrevCrop: "మునుపటి పంట",
    optOptional: "(ఐచ్ఛికం)",
    prevNone: "ఏదీ లేదు / బీడు",
    prevPaddy: "వరి",
    prevWheat: "గోధుమ",
    prevCotton: "ప్రత్తి",
    prevSugarcane: "చెరకు",
    prevOther: "ఇతర",
    submitBtn: "🌾 ఉత్తమ పంటలను సిఫార్సు చేయండి",
    trustNote: "మీ ప్రాంతపు వ్యవసాయ వాతావరణం ఆధారంగా తక్షణ AI విశ్లేషణ. ఉచితం.",
    valName: "దయచేసి రైతు పేరు నమోదు చేయండి.",
    valDistrict: "దయచేసి జిల్లాను ఎంచుకోండి.",
    valSoil: "దయచేసి నేల రకాన్ని ఎంచుకోండి.",
    valWater: "దయచేసి నీటి లభ్యతను ఎంచుకోండి.",
    valSeason: "దయచేసి సీజన్‌ను ఎంచుకోండి.",
    valLand: "భూమి విస్తీర్ణం 0 ఎకరాల కంటే ఎక్కువ ఉండాలి.",
    valBudget: "కనిష్ట బడ్జెట్ ₹1,000 ఉండాలి.",
    navHome: "హోమ్",
    navMandi: "మార్కెట్",
    navWeather: "వాతావరణం",
    navDistricts: "జిల్లా డేటా",
    distDataTitle: "జిల్లా డేటా (అన్ని రాష్ట్రాలు)",
    navHistory: "చరిత్ర",
    mandiTitle: "మార్కెట్ ధరలు",
    mandiUnavail: "అధికారిక మార్కెట్ డేటా అందుబాటులో లేదు",
    mandiUnavailDesc: "దయచేసి తర్వాత మళ్ళీ ప్రయత్నించండి.",
    mandiRetryBtn: "మళ్ళీ ప్రయత్నించు",
    weatherTitle: "వాతావరణ సమాచారం",
    weatherUnavail: "లైవ్ వాతావరణం కోసం జిల్లా ఎంచుకోండి",
    weatherUnavailDesc: "Open-Meteo 7-రోజుల లైవ్ వాతావరణం కోసం హోమ్ ట్యాబ్‌లో రాష్ట్రం మరియు జిల్లా ఎంచుకోండి.",
    weatherLoading: "వాతావరణం లోడ్ అవుతోంది...",
    weatherRetryError: "Internet Check Pannunga, Try Again",
    weatherRetryBtn: "మళ్ళీ ప్రయత్నించు",
    weatherHumidity: "తేమ",
    weatherWind: "గాలి వేగం",
    weatherPrecip: "వర్షపాతం",
    weather7DayTitle: "7-రోజుల వాతావరణ సూచన",
    weatherRainfallChart: "7-రోజుల వర్షపాతం చార్ట్ (mm)",
    historyTitle: "మీ గత అభ్యర్థనలు",
    historyEmpty: "ఇంకా ఎటువంటి పంట సిఫార్సు అభ్యర్థించబడలేదు.",
    historyEmptyDesc: "పంట సిఫార్సు పొందిన తర్వాత మీ అభ్యర్థనలు ఇక్కడ కనిపిస్తాయి.",
    retryBtn: "మళ్ళీ ప్రయత్నించు",
    footerBrand: "ఉళవన్ AI",
    footerSub: "భారతదేశంలోని ప్రతి రైతు కోసం స్మార్ట్ వ్యవసాయం",
    footerCopy: "© 2026 ఉళవన్ AI",
    navLogin: "🔑 లాగిన్",
    authLoginBadge: "పాస్‌వర్డ్ లాగిన్",
    authLoginTitle: "రైతు లాగిన్",
    authLoginSub: "మీ సేవ్ చేసిన పొలం చరిత్ర చూడటానికి మొబైల్ నంబర్ మరియు పాస్‌వర్డ్‌తో సైన్ ఇన్ చేయండి.",
    authSignupBadge: "కొత్త ఖాతా",
    authSignupTitle: "రైతు ఖాతా సృష్టించండి",
    authSignupSub: "మీ పంట సిఫార్సులను సేవ్ చేయడానికి మొబైల్ నంబర్ మరియు పాస్‌వర్డ్‌తో నమోదు చేసుకోండి.",
    lblAuthFullname: "పూర్తి పేరు",
    lblAuthMobile: "మొబైల్ నంబర్",
    lblAuthPreflang: "ఇష్టమైన భాష",
    lblAuthPassword: "పాస్‌వర్డ్",
    lblAuthConfirm: "పాస్‌వర్డ్ నిర్ధారించండి",
    btnLoginSubmit: "లాగిన్",
    btnSignupSubmit: "ఖాతా సృష్టించండి",
    btnLogout: "లాగౌట్",
    authNoAcct: "ఉళవన్ AI కి కొత్తవారా?",
    authGotoSignup: "ఖాతా సృష్టించండి",
    authHasAcct: "ఇప్పటికే ఖాతా ఉందా?",
    authGotoLogin: "లాగిన్",
    footerHelpline: "కిసాన్ హెల్ప్‌లైన్",
    voiceUnsupported: "ఈ బ్రౌజర్ వాయిస్ ఇన్‌పుట్‌ను సపోర్ట్ చేయదు.",
    voiceListening: "వింటున్నాను..."
  },
  "മലയാളം": {
    brandTitle: "ഉഴവൻ AI",
    brandSub: "സ്മാർട്ട് വിള ശുപാർശ",
    heroBadge: "🌾 ഇന്ത്യയിലെ ഓരോ കർഷകനും വേണ്ടി",
    heroTitle: "മികച്ച കൃഷി ചെയ്യുക. കൂടുതൽ നേടുക.",
    heroDesc: "നിങ്ങളുടെ ഭൂമി, കാലാവസ്ഥ, ജലലഭ്യത, ബജറ്റ് എന്നിവയ്ക്കനുസരിച്ച് ശരിയായ വിള കണ്ടെത്തുക.",
    heroCta: "വിള ശുപാർശ നേടൂ 🌾",
    freeBadge: "100% സൗജന്യം",
    featTitle: "ഉഴവൻ AI എങ്ങനെ സഹായിക്കുന്നു",
    feat1Title: "ശരിയായ വിള തിരഞ്ഞെടുപ്പ്",
    feat1Desc: "നിങ്ങളുടെ മണ്ണ്, ഈർപ്പം, കാലാവസ്ഥ എന്നിവയ്ക്ക് അനുയോജ്യമായ വിളകൾ.",
    feat2Title: "ലാഭ കണക്ക്",
    feat2Desc: "കൃഷി ചെലവ്, വരുമാനം, അറ്റാദായം മുൻകൂട്ടി അറിയുക.",
    feat3Title: "വിപണി വില",
    feat3Desc: "ഇപ്പോഴത്തെ വിലനിലവാരവും ഡിമാൻഡ് പ്രവണതകളും മനസ്സിലാക്കുക.",
    infoBanner: "💡 ICAR, സംസ്ഥാന കാർഷിക സർവകലാശാല ഡാറ്റ അടിസ്ഥാനം.",
    formBadge: "കൃഷിയിട വിവരങ്ങൾ",
    formTitle: "നിങ്ങളുടെ കൃഷിയിടം പറ്റി പറയൂ",
    formDesc: "വ്യക്തിഗത വിള ശുപാർശയ്ക്ക് വിവരങ്ങൾ നൽകുക.",
    lblName: "കർഷകന്റെ പേര്",
    phName: "ഉദാ: രമേഷ് കുമാർ",
    lblState: "സംസ്ഥാനം",
    lblDistrict: "ജില്ല",
    phDistrict: "ജില്ല തിരയുക...",
    lblSoil: "മണ്ണിന്റെ തരം",
    soilClay: "കളിമണ്ണ്",
    soilClayHelp: "കൂടുതൽ ജലസംഭരണം (നെല്ല്, വാഴ)",
    soilRed: "ചെമ്മണ്ണ്",
    soilRedHelp: "നല്ല നീർവാർച്ച (നിലക്കടല, ചെറുധാന്യം)",
    soilBlack: "കറുത്ത മണ്ണ്",
    soilBlackHelp: "ഈർപ്പം നിലനിർത്തും (പരുത്തി, സോയാബീൻ)",
    soilLoamy: "എക്കൽ മണ്ണ്",
    soilLoamyHelp: "ഫലഭൂയിഷ്ഠമായ മണ്ണ് (ഗോതമ്പ്, കരിമ്പ്)",
    soilSandy: "മണൽ മണ്ണ്",
    soilSandyHelp: "വേഗത്തിൽ വാർന്നുപോകും (തെങ്ങ്, കമ്പ്)",
    lblLand: "ഭൂമിയുടെ വിസ്തീർണ്ണം",
    unitAcre: "ഏക്കർ",
    lblWater: "ജലലഭ്യത",
    waterLow: "കുറവ്",
    waterMed: "ഇടത്തരം",
    waterHigh: "കൂടുതൽ",
    lblSeason: "കൃഷിക്കാലം",
    seasonKharif: "ഖാരിഫ്",
    seasonRabi: "റാബി",
    seasonSummer: "വേനൽ",
    lblSowing: "വിതയ്ക്കുന്ന തീയതി",
    valSowing: "വിതയ്ക്കുന്ന തീയതി നൽകുക.",
    lblBudget: "ബജറ്റ്",
    phBudget: "ഉദാ: 35000",
    lblPrevCrop: "മുൻ വിള",
    optOptional: "(നിർബന്ധമില്ല)",
    prevNone: "ഒന്നുമില്ല / തരിശ്",
    prevPaddy: "നെല്ല്",
    prevWheat: "ഗോതമ്പ്",
    prevCotton: "പരുത്തി",
    prevSugarcane: "കരിമ്പ്",
    prevOther: "മറ്റുള്ളവ",
    submitBtn: "🌾 മികച്ച വിളകൾ ശുപാർശ ചെയ്യുക",
    trustNote: "നിങ്ങളുടെ പ്രദേശത്തെ കാർഷിക കാലാവസ്ഥ അടിസ്ഥാനമാക്കിയ AI വിശകലനം. സൗജന്യം.",
    valName: "കർഷകന്റെ പേര് നൽകുക.",
    valDistrict: "ജില്ല തിരഞ്ഞെടുക്കുക.",
    valSoil: "മണ്ണിന്റെ തരം തിരഞ്ഞെടുക്കുക.",
    valWater: "ജലലഭ്യത തിരഞ്ഞെടുക്കുക.",
    valSeason: "കൃഷിക്കാലം തിരഞ്ഞെടുക്കുക.",
    valLand: "ഭൂമിയുടെ വിസ്തീർണ്ണം 0 ഏക്കറിൽ കൂടുതൽ ആയിരിക്കണം.",
    valBudget: "കുറഞ്ഞ ബജറ്റ് ₹1,000 ആയിരിക്കണം.",
    navHome: "ഹോം",
    navMandi: "വിപണി",
    navWeather: "കാലാവസ്ഥ",
    navDistricts: "ജില്ലാ വിവരം",
    distDataTitle: "ജില്ലാ വിവരം (എല്ലാ സംസ്ഥാനങ്ങളും)",
    navHistory: "ചരിത്രം",
    mandiTitle: "വിപണി വിലകൾ",
    mandiUnavail: "ഔദ്യോഗിക വിപണി ഡാറ്റ ലഭ്യമല്ല",
    mandiUnavailDesc: "ദയവായി പിന്നീട് വീണ്ടും ശ്രമിക്കുക.",
    mandiRetryBtn: "വീണ്ടും ശ്രമിക്കുക",
    weatherTitle: "കാലാവസ്ഥാ വിവരം",
    weatherUnavail: "തത്സമയ കാലാവസ്ഥയ്ക്കായി ജില്ല തിരഞ്ഞെടുക്കുക",
    weatherUnavailDesc: "Open-Meteo 7-ദിവസത്തെ തത്സമയ കാലാവസ്ഥയ്ക്കായി ഹോം ടാബിൽ സംസ്ഥാനവും ജില്ലയും തിരഞ്ഞെടുക്കുക.",
    weatherLoading: "കാലാവസ്ഥ ലോഡ് ചെയ്യുന്നു...",
    weatherRetryError: "Internet Check Pannunga, Try Again",
    weatherRetryBtn: "വീണ്ടും ശ്രമിക്കുക",
    weatherHumidity: "ഈർപ്പം",
    weatherWind: "കാറ്റ്",
    weatherPrecip: "മഴ",
    weather7DayTitle: "7-ദിവസത്തെ കാലാവസ്ഥാ പ്രവചനം",
    weatherRainfallChart: "7-ദിവസത്തെ മഴ ചാർട്ട് (mm)",
    historyTitle: "നിങ്ങളുടെ മുൻ അന്വേഷണങ്ങൾ",
    historyEmpty: "ഇതുവരെ വിള ശുപാർശ അഭ്യർത്ഥിച്ചിട്ടില്ല.",
    historyEmptyDesc: "വിള ശുപാർശ ലഭിച്ചതിന് ശേഷം നിങ്ങളുടെ അന്വേഷണങ്ങൾ ഇവിടെ കാണാം.",
    retryBtn: "വീണ്ടും ശ്രമിക്കുക",
    footerBrand: "ഉഴവൻ AI",
    footerSub: "ഇന്ത്യയിലെ എല്ലാ കർഷകർക്കും സ്മാർട്ട് കൃഷി",
    footerCopy: "© 2026 ഉഴവൻ AI",
    navLogin: "🔑 ലോഗിൻ",
    authLoginBadge: "പാസ്‌വേഡ് ലോഗിൻ",
    authLoginTitle: "കർഷക ലോഗിൻ",
    authLoginSub: "സേവ് ചെയ്ത കൃഷി ചരിത്രം കാണാൻ മൊബൈൽ നമ്പറും പാസ്‌വേഡും നൽകുക.",
    authSignupBadge: "പുതിയ അക്കൗണ്ട്",
    authSignupTitle: "കർഷക അക്കൗണ്ട് തുടങ്ങുക",
    authSignupSub: "വിള ശുപാർശകൾ സേവ് ചെയ്യാൻ മൊബൈൽ നമ്പറും പാസ്‌വേഡും നൽകി രജിസ്റ്റർ ചെയ്യുക.",
    lblAuthFullname: "മുഴുവൻ പേര്",
    lblAuthMobile: "മൊബൈൽ നമ്പർ",
    lblAuthPreflang: "ഇഷ്ടപ്പെട്ട ഭാഷ",
    lblAuthPassword: "പാസ്‌വേഡ്",
    lblAuthConfirm: "പാസ്‌വേഡ് ഉറപ്പാക്കുക",
    btnLoginSubmit: "ലോഗിൻ",
    btnSignupSubmit: "അക്കൗണ്ട് തുടങ്ങുക",
    btnLogout: "ലോഗൗട്ട്",
    authNoAcct: "ഉഴവൻ AI-യിൽ പുതിയതാണോ?",
    authGotoSignup: "അക്കൗണ്ട് തുടങ്ങുക",
    authHasAcct: "അക്കൗണ്ട് ഉണ്ടോ?",
    authGotoLogin: "ലോഗിൻ",
    footerHelpline: "കിസാൻ ഹെൽപ്പ്‌ലൈൻ",
    voiceUnsupported: "ഈ ബ്രൗസർ വോയ്‌സ് ഇൻപുട്ട് പിന്തുണയ്ക്കുന്നില്ല.",
    voiceListening: "കേൾക്കുന്നു..."
  },
  "ಕನ್ನಡ": {
    brandTitle: "ಉಳವನ್ AI",
    brandSub: "ಸ್ಮಾರ್ಟ್ ಬೆಳೆ ಶಿಫಾರಸು",
    heroBadge: "🌾 ಭಾರತದ ಪ್ರತಿ ರೈತನಿಗಾಗಿ",
    heroTitle: "ಬುದ್ಧಿವಂತಿಕೆಯಿಂದ ಬೆಳೆಯಿರಿ. ಹೆಚ್ಚು ಗಳಿಸಿ.",
    heroDesc: "ನಿಮ್ಮ ಭೂಮಿ, ಋತು, ನೀರಿನ ಲಭ್ಯತೆ ಮತ್ತು ಬಜೆಟ್‌ಗೆ ಸೂಕ್ತ ಬೆಳೆ ಹುಡುಕಿ.",
    heroCta: "ಬೆಳೆ ಶಿಫಾರಸು ಪಡೆಯಿರಿ 🌾",
    freeBadge: "100% ಉಚಿತ",
    featTitle: "ಉಳವನ್ AI ಹೇಗೆ ಸಹಾಯ ಮಾಡುತ್ತದೆ",
    feat1Title: "ಸರಿಯಾದ ಬೆಳೆ ಆಯ್ಕೆ",
    feat1Desc: "ನಿಮ್ಮ ಮಣ್ಣು, ತೇವಾಂಶ, ಹವಾಮಾನಕ್ಕೆ ಸೂಕ್ತ ಬೆಳೆಗಳನ್ನು ಹುಡುಕಿ.",
    feat2Title: "ಲಾಭದ ಅಂದಾಜು",
    feat2Desc: "ಕೃಷಿ ವೆಚ್ಚ, ಆದಾಯ, ನಿವ್ವಳ ಲಾಭವನ್ನು ಮುಂಚಿತವಾಗಿ ತಿಳಿಯಿರಿ.",
    feat3Title: "ಮಂಡಿ ಬೆಲೆಗಳು",
    feat3Desc: "ಪ್ರಸ್ತುತ ಮಾರುಕಟ್ಟೆ ಬೆಲೆ ಮತ್ತು ಬೇಡಿಕೆ ಪ್ರವೃತ್ತಿಯನ್ನು ಅರ್ಥಮಾಡಿಕೊಳ್ಳಿ.",
    infoBanner: "💡 ICAR ಮತ್ತು ರಾಜ್ಯ ಕೃಷಿ ವಿಶ್ವವಿದ್ಯಾಲಯ ದೃಢೀಕೃತ ಡೇಟಾ ಆಧಾರಿತ.",
    formBadge: "ಜಮೀನು ವಿವರಗಳು",
    formTitle: "ನಿಮ್ಮ ಜಮೀನಿನ ಬಗ್ಗೆ ಹೇಳಿ",
    formDesc: "ವೈಯಕ್ತಿಕ ಬೆಳೆ ಶಿಫಾರಸಿಗಾಗಿ ವಿವರಗಳನ್ನು ನಮೂದಿಸಿ.",
    lblName: "ರೈತನ ಹೆಸರು",
    phName: "ಉದಾ: ರಮೇಶ್ ಕುಮಾರ್",
    lblState: "ರಾಜ್ಯ",
    lblDistrict: "ಜಿಲ್ಲೆ",
    phDistrict: "ಜಿಲ್ಲೆ ಹುಡುಕಿ...",
    lblSoil: "ಮಣ್ಣಿನ ವಿಧ",
    soilClay: "ಜೇಡಿ ಮಣ್ಣು",
    soilClayHelp: "ಹೆಚ್ಚು ನೀರು ಹಿಡಿದಿಡುವ (ಭತ್ತ, ಬಾಳೆ)",
    soilRed: "ಕೆಂಪು ಮಣ್ಣು",
    soilRedHelp: "ಉತ್ತಮ ಬಸಿಯುವಿಕೆ (ಕಡಲೆಕಾಯಿ, ಸಿರಿಧಾನ್ಯ)",
    soilBlack: "ಕಪ್ಪು ಮಣ್ಣು",
    soilBlackHelp: "ತೇವಾಂಶ ಉಳಿಸುವ (ಹತ್ತಿ, ಸೋಯಾಬೀನ್)",
    soilLoamy: "ಮೆಕ್ಕಲು ಮಣ್ಣು",
    soilLoamyHelp: "ಫಲವತ್ತಾದ ಮಣ್ಣು (ಗೋಧಿ, ಕಬ್ಬು)",
    soilSandy: "ಮರಳು ಮಣ್ಣು",
    soilSandyHelp: "ವೇಗವಾಗಿ ಬಸಿಯುವ (ತೆಂಗು, ಸಜ್ಜೆ)",
    lblLand: "ಜಮೀನಿನ ವಿಸ್ತೀರ್ಣ",
    unitAcre: "ಎಕರೆ",
    lblWater: "ನೀರಿನ ಲಭ್ಯತೆ",
    waterLow: "ಕಡಿಮೆ",
    waterMed: "ಮಧ್ಯಮ",
    waterHigh: "ಹೆಚ್ಚು",
    lblSeason: "ಋತು",
    seasonKharif: "ಖಾರೀಫ್",
    seasonRabi: "ರಬಿ",
    seasonSummer: "ಬೇಸಿಗೆ",
    lblSowing: "ಬಿತ್ತನೆ ದಿನಾಂಕ",
    valSowing: "ದಯವಿಟ್ಟು ಬಿತ್ತನೆ ದಿನಾಂಕವನ್ನು ನಮೂದಿಸಿ.",
    lblBudget: "ಬಜೆಟ್",
    phBudget: "ಉದಾ: 35000",
    lblPrevCrop: "ಹಿಂದಿನ ಬೆಳೆ",
    optOptional: "(ಐಚ್ಛಿಕ)",
    prevNone: "ಯಾವುದೂ ಇಲ್ಲ / ಬಂಜರು",
    prevPaddy: "ಭತ್ತ",
    prevWheat: "ಗೋಧಿ",
    prevCotton: "ಹತ್ತಿ",
    prevSugarcane: "ಕಬ್ಬು",
    prevOther: "ಇತರ",
    submitBtn: "🌾 ಅತ್ಯುತ್ತಮ ಬೆಳೆಗಳನ್ನು ಶಿಫಾರಸು ಮಾಡಿ",
    trustNote: "ನಿಮ್ಮ ಪ್ರದೇಶದ ಹವಾಮಾನ ಆಧಾರಿತ ತ್ವರಿತ AI ವಿಶ್ಲೇಷಣೆ. ಉಚಿತ.",
    valName: "ದಯವಿಟ್ಟು ರೈತನ ಹೆಸರನ್ನು ನಮೂದಿಸಿ.",
    valDistrict: "ದಯವಿಟ್ಟು ಜಿಲ್ಲೆಯನ್ನು ಆಯ್ಕೆಮಾಡಿ.",
    valSoil: "ದಯವಿಟ್ಟು ಮಣ್ಣಿನ ವಿಧವನ್ನು ಆಯ್ಕೆಮಾಡಿ.",
    valWater: "ದಯವಿಟ್ಟು ನೀರಿನ ಲಭ್ಯತೆಯನ್ನು ಆಯ್ಕೆಮಾಡಿ.",
    valSeason: "ದಯವಿಟ್ಟು ಋತುವನ್ನು ಆಯ್ಕೆಮಾಡಿ.",
    valLand: "ಜಮೀನಿನ ವಿಸ್ತೀರ್ಣ 0 ಎಕರೆಗಿಂತ ಹೆಚ್ಚಿರಬೇಕು.",
    valBudget: "ಕನಿಷ್ಠ ಬಜೆಟ್ ₹1,000 ಆಗಿರಬೇಕು.",
    navHome: "ಹೋಮ್",
    navMandi: "ಮಂಡಿ",
    navWeather: "ಹವಾಮಾನ",
    navDistricts: "ಜಿಲ್ಲಾ ಡೇಟಾ",
    distDataTitle: "ಜಿಲ್ಲಾ ಡೇಟಾ (ಎಲ್ಲಾ ರಾಜ್ಯಗಳು)",
    navHistory: "ಇತಿಹಾಸ",
    mandiTitle: "ಮಂಡಿ ಬೆಲೆಗಳು",
    mandiUnavail: "ಅಧಿಕೃತ ಮಂಡಿ ಡೇಟಾ ಲಭ್ಯವಿಲ್ಲ",
    mandiUnavailDesc: "ದಯವಿಟ್ಟು ನಂತರ ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.",
    mandiRetryBtn: "ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ",
    weatherTitle: "ಹವಾಮಾನ ಮಾಹಿತಿ",
    weatherUnavail: "ಲೈವ್ ಹವಾಮಾನಕ್ಕಾಗಿ ಜಿಲ್ಲೆ ಆಯ್ಕೆಮಾಡಿ",
    weatherUnavailDesc: "Open-Meteo 7-ದಿನದ ಲೈವ್ ಹವಾಮಾನಕ್ಕಾಗಿ ಹೋಮ್ ಟ್ಯಾಬ್‌ನಲ್ಲಿ ರಾಜ್ಯ ಮತ್ತು ಜಿಲ್ಲೆ ಆಯ್ಕೆಮಾಡಿ.",
    weatherLoading: "ಹವಾಮಾನ ಲೋಡ್ ಆಗುತ್ತಿದೆ...",
    weatherRetryError: "Internet Check Pannunga, Try Again",
    weatherRetryBtn: "ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ",
    weatherHumidity: "ತೇವಾಂಶ",
    weatherWind: "ಗಾಳಿ",
    weatherPrecip: "ಮಳೆ",
    weather7DayTitle: "7-ದಿನದ ಹವಾಮಾನ ಮುನ್ಸೂಚನೆ",
    weatherRainfallChart: "7-ದಿನದ ಮಳೆ ಚಾರ್ಟ್ (mm)",
    historyTitle: "ನಿಮ್ಮ ಹಿಂದಿನ ವಿಚಾರಣೆಗಳು",
    historyEmpty: "ಇನ್ನೂ ಯಾವುದೇ ಬೆಳೆ ಶಿಫಾರಸು ಕೋರಲಾಗಿಲ್ಲ.",
    historyEmptyDesc: "ಬೆಳೆ ಶಿಫಾರಸು ಪಡೆದ ನಂತರ ನಿಮ್ಮ ವಿಚಾರಣೆಗಳು ಇಲ್ಲಿ ಕಾಣಿಸುತ್ತವೆ.",
    retryBtn: "ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ",
    footerBrand: "ಉಳವನ್ AI",
    footerSub: "ಭಾರತದ ಪ್ರತಿ ರೈತರಿಗಾಗಿ ಸ್ಮಾರ್ಟ್ ಕೃಷಿ",
    footerCopy: "© 2026 ಉಳವನ್ AI",
    navLogin: "🔑 ಲಾಗಿನ್",
    authLoginBadge: "ಪಾಸ್‌ವರ್ಡ್ ಲಾಗಿನ್",
    authLoginTitle: "ರೈತ ಲಾಗಿನ್",
    authLoginSub: "ನಿಮ್ಮ ಉಳಿಸಿದ ಜಮೀನು ಇತಿಹಾಸವನ್ನು ನೋಡಲು ಮೊಬೈಲ್ ಸಂಖ್ಯೆ ಮತ್ತು ಪಾಸ್‌ವರ್ಡ್‌ನೊಂದಿಗೆ ಸೈನ್ ಇನ್ ಮಾಡಿ.",
    authSignupBadge: "ಹೊಸ ಖಾತೆ",
    authSignupTitle: "ರೈತ ಖಾತೆ ರಚಿಸಿ",
    authSignupSub: "ನಿಮ್ಮ ಬೆಳೆ ಶಿಫಾರಸುಗಳನ್ನು ಉಳಿಸಲು ಮೊಬೈಲ್ ಸಂಖ್ಯೆ ಮತ್ತು ಪಾಸ್‌ವರ್ಡ್‌ನೊಂದಿಗೆ ನೋಂದಾಯಿಸಿ.",
    lblAuthFullname: "ಪೂರ್ಣ ಹೆಸರು",
    lblAuthMobile: "ಮೊಬೈಲ್ ಸಂಖ್ಯೆ",
    lblAuthPreflang: "ಆದ್ಯತೆಯ ಭಾಷೆ",
    lblAuthPassword: "ಪಾಸ್‌ವರ್ಡ್",
    lblAuthConfirm: "ಪಾಸ್‌ವರ್ಡ್ ದೃಢೀಕರಿಸಿ",
    btnLoginSubmit: "ಲಾಗಿನ್",
    btnSignupSubmit: "ಖಾತೆ ರಚಿಸಿ",
    btnLogout: "ಲಾಗೌಟ್",
    authNoAcct: "ಉಳವನ್ AI ಗೆ ಹೊಸಬರೇ?",
    authGotoSignup: "ಖಾತೆ ರಚಿಸಿ",
    authHasAcct: "ಈಗಾಗಲೇ ಖಾತೆ ಇದೆಯೇ?",
    authGotoLogin: "ಲಾಗಿನ್",
    footerHelpline: "ಕಿಸಾನ್ ಸಹಾಯವಾಣಿ",
    voiceUnsupported: "ಈ ಬ್ರೌಸರ್ ಧ್ವನಿ ಇನ್‌ಪುಟ್ ಅನ್ನು ಬೆಂಬಲಿಸುವುದಿಲ್ಲ.",
    voiceListening: "ಕೇಳುತ್ತಿದೆ..."
  }
};

// ====================== STATE ======================
let currentLang = "தமிழ்";
let districtsData = {};
let currentDistricts = [];
let selectedDistrict = "";
let highlightedIdx = -1;

// ====================== INIT ======================
document.addEventListener("DOMContentLoaded", () => {
  initTheme();
  showSplash();
  loadLang();
  loadDistricts();
  initSliders();
  initVoice();
  applyLang();
});

// ====================== THEME (DARK / LIGHT) ======================
function initTheme() {
  const saved = localStorage.getItem("uzhavan_theme") || "light";
  document.documentElement.setAttribute("data-theme", saved);
  updateThemeButton(saved);
}

function toggleTheme() {
  const current = document.documentElement.getAttribute("data-theme") || "light";
  const next = current === "dark" ? "light" : "dark";
  document.documentElement.setAttribute("data-theme", next);
  localStorage.setItem("uzhavan_theme", next);
  updateThemeButton(next);
}

function updateThemeButton(theme) {
  const btn = document.getElementById("theme-toggle");
  if (btn) btn.textContent = theme === "dark" ? "☀️" : "🌙";
}

// ====================== SPLASH ======================
function showSplash() {
  const splash = document.getElementById("splash");
  if (!splash) return;
  const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const delay = prefersReduced ? 500 : 1500;
  setTimeout(() => { splash.classList.add("hidden"); }, delay);
}

// ====================== LANGUAGE ======================
function loadLang() {
  const saved = localStorage.getItem("uzhavan_lang");
  if (saved && T[saved]) currentLang = saved;
}

function saveLang() {
  localStorage.setItem("uzhavan_lang", currentLang);
}

function setLang(lang) {
  if (!T[lang]) return;
  currentLang = lang;
  saveLang();
  applyLang();
  closeLangDropdown();
}

function toggleLangDropdown() {
  const dd = document.getElementById("lang-dropdown");
  if (dd) dd.classList.toggle("open");
}

function closeLangDropdown() {
  const dd = document.getElementById("lang-dropdown");
  if (dd) dd.classList.remove("open");
}

function applyLang() {
  const t = T[currentLang] || T["English"];
  // Update current language display
  const el = (id) => document.getElementById(id);
  const setText = (id, v) => { const e = el(id); if (e) e.textContent = v; };
  const setPlaceholder = (id, v) => { const e = el(id); if (e) e.placeholder = v; };

  setText("lang-current", currentLang);
  setText("brand-title", t.brandTitle);
  setText("brand-sub", t.brandSub);
  setText("hero-badge", t.heroBadge);
  setText("hero-title", t.heroTitle);
  setText("hero-desc", t.heroDesc);
  setText("hero-cta", t.heroCta);
  setText("feat-title", t.featTitle);
  setText("feat1-title", t.feat1Title);
  setText("feat1-desc", t.feat1Desc);
  setText("feat2-title", t.feat2Title);
  setText("feat2-desc", t.feat2Desc);
  setText("feat3-title", t.feat3Title);
  setText("feat3-desc", t.feat3Desc);
  setText("info-banner-text", t.infoBanner);
  setText("form-badge", t.formBadge);
  setText("form-title", t.formTitle);
  setText("form-desc", t.formDesc);
  setText("lbl-name", t.lblName);
  setPlaceholder("farmer-name", t.phName);
  setText("lbl-state", t.lblState);
  setText("lbl-district", t.lblDistrict);
  setPlaceholder("district-search", t.phDistrict);
  setText("lbl-soil", t.lblSoil);
  setText("soil-clay-t", t.soilClay);
  setText("soil-clay-h", t.soilClayHelp);
  setText("soil-red-t", t.soilRed);
  setText("soil-red-h", t.soilRedHelp);
  setText("soil-black-t", t.soilBlack);
  setText("soil-black-h", t.soilBlackHelp);
  setText("soil-loamy-t", t.soilLoamy);
  setText("soil-loamy-h", t.soilLoamyHelp);
  setText("soil-sandy-t", t.soilSandy);
  setText("soil-sandy-h", t.soilSandyHelp);
  setText("lbl-land", t.lblLand);
  setText("unit-acre", t.unitAcre);
  setText("lbl-water", t.lblWater);
  setText("water-low-t", t.waterLow);
  setText("water-med-t", t.waterMed);
  setText("water-high-t", t.waterHigh);
  setText("lbl-season", t.lblSeason);
  setText("season-kharif-t", t.seasonKharif);
  setText("season-rabi-t", t.seasonRabi);
  setText("season-summer-t", t.seasonSummer);
  setText("lbl-sowing", t.lblSowing);
  setText("lbl-budget", t.lblBudget);
  setPlaceholder("budget-input", t.phBudget);
  setText("lbl-prev-crop", t.lblPrevCrop);
  setText("opt-optional", t.optOptional);
  setText("prev-none", t.prevNone);
  setText("prev-paddy", t.prevPaddy);
  setText("prev-wheat", t.prevWheat);
  setText("prev-cotton", t.prevCotton);
  setText("prev-sugarcane", t.prevSugarcane);
  setText("prev-other", t.prevOther);
  setText("submit-text", t.submitBtn);
  setText("trust-note", t.trustNote);
  setText("nav-home-label", t.navHome);
  setText("nav-mandi-label", t.navMandi);
  setText("nav-weather-label", t.navWeather);
  setText("nav-districts-label", t.navDistricts);
  setText("dist-data-title", t.distDataTitle);
  setText("nav-history-label", t.navHistory);
  setText("mandi-title", t.mandiTitle);
  setText("mandi-unavail-title", t.mandiUnavail);
  setText("mandi-unavail-desc", t.mandiUnavailDesc);
  setText("mandi-retry-btn", t.mandiRetryBtn);
  setText("weather-title", t.weatherTitle);
  setText("weather-unavail-title", t.weatherUnavail);
  setText("weather-unavail-desc", t.weatherUnavailDesc);
  setText("history-title", t.historyTitle);
  setText("history-empty-title", t.historyEmpty);
  setText("history-empty-desc", t.historyEmptyDesc);
  setText("footer-brand", t.footerBrand);
  setText("footer-sub", t.footerSub);
  setText("footer-copy", t.footerCopy);
  setText("footer-helpline-label", t.footerHelpline);

  // Auth & Profile pages
  setText("nav-login-btn", t.navLogin);
  setText("auth-login-badge", t.authLoginBadge);
  setText("auth-login-title", t.authLoginTitle);
  setText("auth-login-sub", t.authLoginSub);
  setText("auth-signup-badge", t.authSignupBadge);
  setText("auth-signup-title", t.authSignupTitle);
  setText("auth-signup-sub", t.authSignupSub);
  setText("lbl-auth-fullname", t.lblAuthFullname);
  setText("lbl-auth-mobile", t.lblAuthMobile);
  setText("lbl-auth-preflang", t.lblAuthPreflang);
  setText("lbl-auth-password", t.lblAuthPassword);
  setText("lbl-auth-confirm", t.lblAuthConfirm);
  setText("btn-login-submit", t.btnLoginSubmit);
  if (typeof window.applyExtraLang === "function") {
    window.applyExtraLang(currentLang);
  }
  setText("btn-signup-submit", t.btnSignupSubmit);
  setText("btn-logout", t.btnLogout);
  setText("auth-no-acct", t.authNoAcct);
  setText("auth-goto-signup", t.authGotoSignup);
  setText("auth-has-acct", t.authHasAcct);
  setText("auth-goto-login", t.authGotoLogin);

  // Update active class on lang dropdown
  document.querySelectorAll("#lang-dropdown button").forEach(btn => {
    btn.classList.toggle("active", btn.dataset.lang === currentLang);
  });
}

// Close dropdown on outside click
document.addEventListener("click", (e) => {
  const wrap = document.querySelector(".lang-wrap");
  if (wrap && !wrap.contains(e.target)) closeLangDropdown();
});

// ====================== DISTRICTS ======================
async function loadDistricts() {
  try {
    const res = await fetch("/districts.json");
    districtsData = await res.json();
    const stateSelect = document.getElementById("state-select");
    if (stateSelect) updateDistricts(stateSelect.value || "Tamil Nadu");
  } catch (e) {
    console.error("Failed to load districts:", e);
  }
}

function updateDistricts(state) {
  currentDistricts = districtsData[state] || [];
  selectedDistrict = "";
  const display = document.getElementById("district-selected-display");
  if (display) display.textContent = "";
  const hidden = document.getElementById("district-hidden");
  if (hidden) hidden.value = "";
  const searchInput = document.getElementById("district-search");
  if (searchInput) searchInput.value = "";
  renderDistrictList(currentDistricts);
  const distFilter = document.getElementById("dist-state-filter");
  if (distFilter && state) {
    const hasOpt = Array.from(distFilter.options).some(o => o.value === state);
    if (hasOpt) {
      distFilter.value = state;
      filterTnDistricts();
    }
  }
}

function renderDistrictList(list) {
  const container = document.getElementById("district-list");
  if (!container) return;
  container.innerHTML = "";
  if (list.length === 0) {
    const noMatch = document.createElement("div");
    noMatch.className = "district-no-match";
    noMatch.textContent = "No matching districts";
    container.appendChild(noMatch);
    return;
  }
  list.forEach((d, i) => {
    const item = document.createElement("div");
    item.className = "district-item" + (d === selectedDistrict ? " selected" : "");
    item.textContent = d;
    item.dataset.index = i;
    item.addEventListener("click", () => selectDistrict(d));
    container.appendChild(item);
  });
  highlightedIdx = -1;
}

function selectDistrict(name) {
  selectedDistrict = name;
  const hidden = document.getElementById("district-hidden");
  const display = document.getElementById("district-selected-display");
  const search = document.getElementById("district-search");
  const list = document.getElementById("district-list");
  if (hidden) hidden.value = name;
  if (display) display.textContent = "✓ " + name;
  if (search) search.value = name;
  if (list) list.classList.remove("open");

  const stateEl = document.getElementById("state-select");
  if (stateEl && name) {
    fetchDistrictWeather(stateEl.value, name);
    if (stateEl.value === "Tamil Nadu") {
      fetchDistrictProfile(name);
    } else {
      const card = document.getElementById("district-info-card");
      if (card) card.style.display = "none";
    }
  }
}

function mapSoilToRadio(soilStr) {
  const s = (soilStr || "").toLowerCase();
  if (s.includes("black")) return "Black";
  if (s.includes("red") || s.includes("laterite")) return "Red";
  if (s.includes("sandy")) return "Sandy";
  if (s.includes("clay")) return "Clay";
  if (s.includes("alluvial") || s.includes("loam")) return "Loamy";
  return "Clay";
}

async function fetchDistrictProfile(district) {
  const card = document.getElementById("district-info-card");
  if (!card) return;
  try {
    const res = await fetch(`/api/district-info?district=${encodeURIComponent(district)}`);
    const data = await res.json();
    if (!res.ok || !data.available) {
      card.style.display = "none";
      return;
    }

    // Auto-fill Soil Type & Water Level ONLY when district changes
    const soils = data.main_soils || [];
    if (soils.length > 0) {
      const targetSoil = mapSoilToRadio(soils[0]);
      const radio = document.querySelector(`input[name="soilType"][value="${targetSoil}"]`);
      if (radio) radio.checked = true;
    }
    if (data.water_level) {
      const wRadio = document.querySelector(`input[name="waterLevel"][value="${data.water_level}"]`);
      if (wRadio) wRadio.checked = true;
    }

    const soilTxt = soils.length ? soils.join(", ") : "Data Not Available";
    const rainTxt = data.avg_rainfall_mm ? `${data.avg_rainfall_mm} mm/year` : "Data Not Available";
    const waterTxt = data.water_level || "Data Not Available";
    const mandiTxt = data.main_mandi || "Data Not Available";
    const cropsTxt = (data.popular_crops || []).length ? data.popular_crops.join(", ") : "Data Not Available";

    card.style.display = "block";
    card.innerHTML = `
      <div class="district-info-title">
        <span>📍 ${escapeHtml(data.district)}</span>
        <span class="intel-label-tag live">Verified Profile</span>
      </div>
      <div class="district-info-grid">
        <div class="district-info-row"><strong>Soil:</strong> ${escapeHtml(soilTxt)}</div>
        <div class="district-info-row"><strong>Rainfall:</strong> ${escapeHtml(rainTxt)}</div>
        <div class="district-info-row"><strong>Water:</strong> ${escapeHtml(waterTxt)}</div>
        <div class="district-info-row"><strong>Mandi:</strong> ${escapeHtml(mandiTxt)}</div>
        <div class="district-info-row" style="grid-column:1/-1;"><strong>Popular Crops:</strong> ${escapeHtml(cropsTxt)}</div>
      </div>
    `;
  } catch (e) {
    card.style.display = "none";
  }
}

function getWmoInfo(code) {
  const c = parseInt(code);
  if (c === 0) return { icon: "☀️", label: "Clear" };
  if (c >= 1 && c <= 3) return { icon: "☁️", label: "Cloudy" };
  if (c === 45 || c === 48) return { icon: "🌫️", label: "Fog" };
  if (c >= 51 && c <= 57) return { icon: "🌦️", label: "Drizzle" };
  if (c >= 61 && c <= 67) return { icon: "🌧️", label: "Rain" };
  if (c >= 71 && c <= 77) return { icon: "❄️", label: "Snow" };
  if (c >= 80 && c <= 82) return { icon: "🌧️", label: "Showers" };
  if (c >= 95 && c <= 99) return { icon: "⛈️", label: "Thunderstorm" };
  return { icon: "🌤️", label: "Fair" };
}

function fmtDmy(isoStr) {
  if (!isoStr || !isoStr.includes("-")) return isoStr || "";
  const [y, m, d] = isoStr.slice(0, 10).split("-");
  return `${d}/${m}/${y}`;
}

async function fetchDistrictWeather(state, district) {
  if (!state || !district) return;
  const t = T[currentLang] || T["English"];
  const homeCard = document.getElementById("home-weather-card");
  const weatherBox = document.getElementById("weather-live-box");

  const loadingHtml = `<div class="weather-loading-row"><span class="weather-spinner" aria-hidden="true"></span><span>${escapeHtml(t.weatherLoading)}</span></div>`;
  if (homeCard) {
    homeCard.style.display = "block";
    homeCard.innerHTML = loadingHtml;
  }
  if (weatherBox) {
    weatherBox.className = "home-weather-card";
    weatherBox.innerHTML = loadingHtml;
  }

  try {
    const res = await fetch(`/api/weather?state=${encodeURIComponent(state)}&district=${encodeURIComponent(district)}`);
    const data = await res.json();
    if (!res.ok || !data.available) {
      const errMsg = data.error === "District coordinates not available"
        ? "District coordinates not available"
        : (t.weatherRetryError || "Internet Check Pannunga, Try Again");
      const errHtml = `
        <div class="unavailable-state" style="padding:16px;">
          <div class="unavailable-icon" style="font-size:36px;margin-bottom:8px;" aria-hidden="true">⚠️</div>
          <h3 class="unavailable-title" style="font-size:16px;">${escapeHtml(errMsg)}</h3>
          <p class="unavailable-text" style="margin-bottom:12px;">${escapeHtml(data.reason || "")}</p>
          <button type="button" class="unavailable-btn" onclick="fetchDistrictWeather('${escapeHtml(state)}','${escapeHtml(district)}')">
            <span>🔄</span><span>${escapeHtml(t.weatherRetryBtn || "Retry")}</span>
          </button>
        </div>`;
      if (homeCard) homeCard.innerHTML = errHtml;
      if (weatherBox) {
        weatherBox.className = "";
        weatherBox.innerHTML = errHtml;
      }
      return;
    }

    const c = data.current || {};
    const wmo = getWmoInfo(c.weather_code);
    if (homeCard) {
      homeCard.innerHTML = `
        <div class="hw-top">
          <span class="hw-loc">📍 ${escapeHtml(data.district)}, ${escapeHtml(data.state)}</span>
          <span class="hw-cond">${wmo.icon} ${c.temp_c ?? "—"} °C</span>
        </div>
        <div class="hw-metrics">
          <div class="hw-metric"><div class="hw-metric-lbl">${escapeHtml(t.weatherHumidity)}</div><div class="hw-metric-val">${c.humidity_pct ?? "—"}%</div></div>
          <div class="hw-metric"><div class="hw-metric-lbl">${escapeHtml(t.weatherPrecip)}</div><div class="hw-metric-val">${c.precip_mm ?? "—"} mm</div></div>
          <div class="hw-metric"><div class="hw-metric-lbl">${escapeHtml(t.weatherWind)}</div><div class="hw-metric-val">${c.wind_speed_10m ?? "—"} km/h</div></div>
          <div class="hw-metric"><div class="hw-metric-lbl">Status</div><div class="hw-metric-val">${escapeHtml(wmo.label)}</div></div>
        </div>
        <div class="intel-meta">Source: ${escapeHtml(data.source)} · Updated: ${escapeHtml(data.retrieval_timestamp)}</div>
      `;
    }

    // Populate Weather Page with 7 real daily cards + real rainfall chart
    if (weatherBox) {
      const days = data.daily_forecast || [];
      const cardsHtml = days.map(d => {
        const dt = new Date(d.date + "T00:00:00");
        const dayName = dt.toLocaleDateString("en-IN", { weekday: "short" });
        const dwmo = getWmoInfo(d.weather_code);
        return `
          <div class="forecast-day-card">
            <div class="forecast-day-name">${escapeHtml(dayName)}</div>
            <div class="forecast-day-date">${escapeHtml(fmtDmy(d.date))}</div>
            <div class="forecast-day-icon">${dwmo.icon}</div>
            <div class="forecast-day-temps">${d.temp_max ?? "—"}° / ${d.temp_min ?? "—"}°</div>
            <div class="forecast-day-rain">💧 ${d.precipitation_sum ?? 0} mm</div>
          </div>`;
      }).join("");

      const maxRain = Math.max(1, ...days.map(d => parseFloat(d.precipitation_sum) || 0));
      const barsHtml = days.map(d => {
        const val = parseFloat(d.precipitation_sum) || 0;
        const hPct = Math.max(4, Math.round((val / maxRain) * 100));
        const dt = new Date(d.date + "T00:00:00");
        const dayLbl = dt.toLocaleDateString("en-IN", { weekday: "short" });
        return `
          <div class="rain-bar-col">
            <span class="rain-bar-val">${val}</span>
            <div class="rain-bar" style="height:${hPct}%;"></div>
            <span class="rain-bar-lbl">${escapeHtml(dayLbl)}</span>
          </div>`;
      }).join("");

      weatherBox.className = "";
      weatherBox.innerHTML = `
        <div class="crop-card">
          <div class="intel-box-title">
            <span>📍 ${escapeHtml(data.district)}, ${escapeHtml(data.state)} — ${escapeHtml(t.weather7DayTitle)}</span>
            <span class="intel-label-tag live">Source: ${escapeHtml(data.source)}</span>
          </div>
          <div class="intel-meta" style="margin-top:4px;">
            Coordinates: ${data.latitude}, ${data.longitude} · Retrieved: ${escapeHtml(data.retrieval_timestamp)}
          </div>
          <div class="forecast-7day-grid">${cardsHtml}</div>
          <div class="rain-chart-box">
            <div class="rain-chart-title">🌧️ ${escapeHtml(t.weatherRainfallChart)}</div>
            <div class="rain-bars">${barsHtml}</div>
          </div>
        </div>`;
    }
  } catch (e) {
    const errHtml = `
      <div class="unavailable-state" style="padding:16px;">
        <div class="unavailable-icon" style="font-size:36px;margin-bottom:8px;" aria-hidden="true">📡</div>
        <h3 class="unavailable-title" style="font-size:16px;">${escapeHtml(t.weatherRetryError || "Internet Check Pannunga, Try Again")}</h3>
        <button type="button" class="unavailable-btn" onclick="fetchDistrictWeather('${escapeHtml(state)}','${escapeHtml(district)}')">
          <span>🔄</span><span>${escapeHtml(t.weatherRetryBtn || "Retry")}</span>
        </button>
      </div>`;
    if (homeCard) homeCard.innerHTML = errHtml;
    if (weatherBox) {
      weatherBox.className = "";
      weatherBox.innerHTML = errHtml;
    }
  }
}

function filterDistricts(query) {
  const q = query.toLowerCase().trim();
  if (!q) {
    renderDistrictList(currentDistricts);
    return;
  }
  const filtered = currentDistricts.filter(d => d.toLowerCase().includes(q));
  renderDistrictList(filtered);
}

// District search events
document.addEventListener("focusin", (e) => {
  if (e.target && e.target.id === "district-search") {
    const list = document.getElementById("district-list");
    if (list) {
      renderDistrictList(currentDistricts);
      list.classList.add("open");
    }
  }
});

document.addEventListener("input", (e) => {
  if (e.target && e.target.id === "district-search") {
    filterDistricts(e.target.value);
    const list = document.getElementById("district-list");
    if (list && !list.classList.contains("open")) list.classList.add("open");
  }
});

// Keyboard navigation for district list
document.addEventListener("keydown", (e) => {
  if (document.activeElement && document.activeElement.id !== "district-search") return;
  const list = document.getElementById("district-list");
  if (!list || !list.classList.contains("open")) return;
  const items = list.querySelectorAll(".district-item");
  if (!items.length) return;

  if (e.key === "ArrowDown") {
    e.preventDefault();
    highlightedIdx = Math.min(highlightedIdx + 1, items.length - 1);
    updateHighlight(items);
  } else if (e.key === "ArrowUp") {
    e.preventDefault();
    highlightedIdx = Math.max(highlightedIdx - 1, 0);
    updateHighlight(items);
  } else if (e.key === "Enter" && highlightedIdx >= 0) {
    e.preventDefault();
    items[highlightedIdx].click();
  } else if (e.key === "Escape") {
    list.classList.remove("open");
  }
});

function updateHighlight(items) {
  items.forEach((it, i) => it.classList.toggle("highlighted", i === highlightedIdx));
  if (items[highlightedIdx]) items[highlightedIdx].scrollIntoView({ block: "nearest" });
}

// Close district list on outside click
document.addEventListener("click", (e) => {
  const wrap = document.querySelector(".district-search-wrap");
  const list = document.getElementById("district-list");
  if (wrap && list && !wrap.contains(e.target)) list.classList.remove("open");
});

// ====================== SLIDERS ======================
function initSliders() {
  // Land size
  const landSlider = document.getElementById("land-slider");
  const landNum = document.getElementById("land-num");
  const landDisplay = document.getElementById("land-display");
  if (landSlider && landNum) {
    const syncLand = (val) => {
      const v = Math.max(0.5, Math.min(50, parseFloat(val) || 0.5));
      landSlider.value = v;
      landNum.value = v;
      if (landDisplay) landDisplay.textContent = v.toFixed(1);
    };
    landSlider.addEventListener("input", () => syncLand(landSlider.value));
    landNum.addEventListener("input", () => syncLand(landNum.value));
    landNum.addEventListener("blur", () => syncLand(landNum.value));
    syncLand(landSlider.value);
  }

  // Budget
  const budgetSlider = document.getElementById("budget-slider");
  const budgetNum = document.getElementById("budget-input");
  const budgetDisplay = document.getElementById("budget-display");
  if (budgetSlider && budgetNum) {
    const syncBudget = (val) => {
      const v = Math.max(1000, Math.min(500000, parseInt(val) || 1000));
      budgetSlider.value = v;
      budgetNum.value = v;
      if (budgetDisplay) budgetDisplay.textContent = "₹" + formatINR(v);
    };
    budgetSlider.addEventListener("input", () => syncBudget(budgetSlider.value));
    budgetNum.addEventListener("input", () => syncBudget(budgetNum.value));
    budgetNum.addEventListener("blur", () => syncBudget(budgetNum.value));
    syncBudget(budgetSlider.value);
  }
}

function formatINR(num) {
  const n = parseInt(num);
  if (isNaN(n)) return "0";
  return n.toLocaleString("en-IN");
}

// ====================== VOICE INPUT ======================
function initVoice() {
  const btn = document.getElementById("voice-btn");
  if (!btn) return;
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRecognition) {
    btn.title = T[currentLang]?.voiceUnsupported || "Voice input not supported";
    btn.addEventListener("click", () => {
      const t = T[currentLang] || T["English"];
      alert(t.voiceUnsupported);
    });
    return;
  }
  btn.addEventListener("click", () => startVoice(SpeechRecognition));
}

function startVoice(SpeechRecognition) {
  const recognition = new SpeechRecognition();
  recognition.lang = getVoiceLang();
  recognition.interimResults = false;
  recognition.maxAlternatives = 1;
  const btn = document.getElementById("voice-btn");
  const input = document.getElementById("farmer-name");
  btn.classList.add("listening");
  recognition.start();
  recognition.onresult = (e) => {
    const text = e.results[0][0].transcript;
    if (input) input.value = text;
    btn.classList.remove("listening");
  };
  recognition.onerror = () => btn.classList.remove("listening");
  recognition.onend = () => btn.classList.remove("listening");
}

function getVoiceLang() {
  const map = {
    "தமிழ்": "ta-IN", "English": "en-IN", "हिन्दी": "hi-IN",
    "తెలుగు": "te-IN", "മലയാളം": "ml-IN", "ಕನ್ನಡ": "kn-IN"
  };
  return map[currentLang] || "en-IN";
}

// ====================== FORM VALIDATION ======================
function validateForm(e) {
  const t = T[currentLang] || T["English"];
  const msgEl = document.getElementById("validation-msg");
  const show = (msg) => {
    if (msgEl) {
      msgEl.querySelector("span").textContent = msg;
      msgEl.classList.add("show");
      msgEl.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
    return false;
  };
  if (msgEl) msgEl.classList.remove("show");

  const name = document.getElementById("farmer-name");
  if (!name || !name.value.trim()) { e.preventDefault(); return show(t.valName); }

  if (!selectedDistrict) { e.preventDefault(); return show(t.valDistrict); }

  const soil = document.querySelector('input[name="soilType"]:checked');
  if (!soil) { e.preventDefault(); return show(t.valSoil); }

  const water = document.querySelector('input[name="waterLevel"]:checked');
  if (!water) { e.preventDefault(); return show(t.valWater); }

  const season = document.querySelector('input[name="season"]:checked');
  if (!season) { e.preventDefault(); return show(t.valSeason); }

  const sowing = document.getElementById("sowing-date");
  if (!sowing || !sowing.value) { e.preventDefault(); return show(t.valSowing); }

  const landSlider = document.getElementById("land-slider");
  if (!landSlider || parseFloat(landSlider.value) <= 0) { e.preventDefault(); return show(t.valLand); }

  const budget = document.getElementById("budget-input");
  if (!budget || parseInt(budget.value) < 1000) { e.preventDefault(); return show(t.valBudget); }

  // Save to history
  saveToHistory({
    name: name.value.trim(),
    state: document.getElementById("state-select")?.value,
    district: selectedDistrict,
    soil: soil.value,
    water: water.value,
    season: season.value,
    landSize: landSlider.value,
    budget: budget.value,
    date: new Date().toISOString()
  });

  // Show loading
  const btn = document.getElementById("submit-btn");
  if (btn) btn.classList.add("loading");

  return true;
}

// ====================== BOTTOM NAVIGATION ======================
function switchSection(name) {
  document.querySelectorAll(".tab-section").forEach(s => s.classList.remove("active"));
  document.querySelectorAll(".nav-item").forEach(n => n.classList.remove("active"));

  const section = document.getElementById("section-" + name);
  const nav = document.getElementById("nav-" + name);
  if (section) section.classList.add("active");
  if (nav) nav.classList.add("active");

  if (name === "history") loadHistory();
  if (name === "mandi") retryMandiCheck();
  if (name === "districts") loadTnDistrictsTable();
  if (name === "diary" && typeof loadFarmDiary === "function") loadFarmDiary();
  if (name === "fertilizer" && typeof calculateFertilizerUI === "function") calculateFertilizerUI();

  window.scrollTo({ top: 0, behavior: "smooth" });
}

// ====================== HISTORY ======================
function saveToHistory(data) {
  try {
    let history = JSON.parse(localStorage.getItem("uzhavan_history") || "[]");
    history.unshift(data);
    if (history.length > 20) history = history.slice(0, 20);
    localStorage.setItem("uzhavan_history", JSON.stringify(history));
  } catch (e) { /* ignore */ }
}

function loadHistory() {
  const container = document.getElementById("history-list");
  const emptyState = document.getElementById("history-empty");
  if (!container) return;

  let history = [];
  try { history = JSON.parse(localStorage.getItem("uzhavan_history") || "[]"); } catch (e) {}

  if (history.length === 0) {
    container.innerHTML = "";
    if (emptyState) emptyState.style.display = "block";
    return;
  }

  if (emptyState) emptyState.style.display = "none";
  container.innerHTML = history.map(h => {
    const d = new Date(h.date);
    const dateStr = d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
    return `<div class="history-card">
      <div class="history-card-header">
        <span class="history-card-name">${escapeHtml(h.name)}</span>
        <span class="history-card-date">${dateStr}</span>
      </div>
      <div class="history-card-detail">
        ${escapeHtml(h.district)}, ${escapeHtml(h.state)} · ${escapeHtml(h.soil)} soil · ${escapeHtml(h.season)} · ₹${formatINR(h.budget)}
      </div>
    </div>`;
  }).join("");
}

function escapeHtml(str) {
  if (!str) return "";
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}

// ====================== MANDI RETRY & REFRESH ======================
async function refreshMandiPrices(mandiName) {
  const btn = document.getElementById("refresh-mandi-btn");
  if (btn) {
    btn.disabled = true;
    btn.textContent = "🔄 Refreshing...";
  }
  try {
    const csrfEl = document.getElementById("uzhavan-chat-root");
    const csrf = csrfEl ? csrfEl.getAttribute("data-csrf") || "" : "";
    await fetch("/api/mandi/refresh", {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-CSRF-Token": csrf },
      body: JSON.stringify({ mandi: mandiName || selectedDistrict || "Chengalpattu" }),
    });
    if (document.getElementById("mandi-live-box")) {
      await retryMandiCheck();
    } else {
      window.location.reload();
    }
  } catch (e) {
    if (btn) {
      btn.disabled = false;
      btn.textContent = "🔄 Refresh Mandi Price";
    }
  }
}

async function retryMandiCheck() {
  const box = document.getElementById("mandi-live-box");
  if (!box) return;
  const mandi = selectedDistrict || "Chengalpattu";
  box.innerHTML = `<div class="weather-loading-row" style="justify-content:center;"><span class="weather-spinner" aria-hidden="true"></span><span>Loading ${escapeHtml(mandi)} Mandi...</span></div>`;
  try {
    const res = await fetch(`/api/mandi/prices?mandi=${encodeURIComponent(mandi)}`);
    const data = await res.json();
    const rows = (data.items || []).map(it => {
      const dotCls = it.price_source === "live" ? "dot-live" : (it.price_source === "cached" ? "dot-cached" : "dot-msp");
      return `
        <div class="crop-profit-row" style="border-bottom:1px solid var(--gray-200); padding:8px 0;">
          <span class="crop-profit-label"><strong>${escapeHtml(it.crop)}</strong><br><small>${escapeHtml(it.trend_text)}</small></span>
          <span class="crop-profit-value" style="text-align:right;">
            ₹${it.price_used}/kg<br>
            <small class="mandi-status-dot"><span class="${dotCls}"></span> ${escapeHtml(it.status)}</small>
          </span>
        </div>`;
    }).join("");
    box.className = "crop-card";
    box.innerHTML = `
      <div class="intel-box-title">
        <span>📈 ${escapeHtml(data.mandi)} Mandi — 10 Crops</span>
        <button type="button" class="demand-filter-btn" id="refresh-mandi-btn" onclick="refreshMandiPrices('${escapeHtml(data.mandi)}')">🔄 Refresh Mandi Price</button>
      </div>
      <div style="margin-top:8px;">${rows}</div>
    `;
  } catch (e) {
    box.innerHTML = `<p class="unavailable-text">Unable to load mandi prices.</p>`;
  }
}

// ====================== DISTRICT DATA TAB (ALL STATES) ======================
let tnDistrictsCache = [];

async function loadTnDistrictsTable() {
  const wrap = document.getElementById("tn-dist-table-wrap");
  const srcEl = document.getElementById("tn-dist-sources");
  const stateSel = document.getElementById("dist-state-filter");
  if (!wrap) return;
  if (tnDistrictsCache.length === 0) {
    wrap.innerHTML = `<div style="padding:20px;text-align:center;">Loading districts...</div>`;
    try {
      const res = await fetch("/api/all-districts");
      const data = await res.json();
      tnDistrictsCache = data.districts || [];
      if (stateSel && Array.isArray(data.states)) {
        const totalCount = tnDistrictsCache.length;
        stateSel.innerHTML = `<option value="ALL">All States (${totalCount})</option>` +
          data.states.map(s => `<option value="${escapeHtml(s.state)}">${escapeHtml(s.state)} (${s.count})</option>`).join("");
        const mainState = document.getElementById("state-select")?.value;
        if (mainState && data.states.some(s => s.state === mainState)) {
          stateSel.value = mainState;
        }
      }
      if (srcEl && data.sources && data.sources.official_sources) {
        const s = data.sources.official_sources;
        srcEl.innerHTML = `
          <div><strong>District Lists (All 12 States):</strong> Official State Government Directories &amp; Census/LGD (districts.json)</div>
          <div><strong>Tamil Nadu Soils &amp; Crops:</strong> ${escapeHtml(s.soils_and_crops)}</div>
          <div><strong>Tamil Nadu Rainfall:</strong> ${escapeHtml(s.avg_rainfall_mm)}</div>
          <div><strong>Tamil Nadu Water Level:</strong> ${escapeHtml(s.water_level)}</div>
          <div><strong>Tamil Nadu Main Mandi:</strong> ${escapeHtml(s.main_mandi)}</div>
          <div><strong>Access Date:</strong> ${escapeHtml(data.sources.access_date || "2026-11-27")}</div>
        `;
      }
    } catch (e) {
      wrap.innerHTML = `<div style="padding:20px;text-align:center;">Unable to load district data.</div>`;
      return;
    }
  }
  filterTnDistricts();
}

function filterTnDistricts(query) {
  const searchInput = document.getElementById("tn-dist-search");
  const stateSel = document.getElementById("dist-state-filter");
  const q = (typeof query === "string" ? query : (searchInput?.value || "")).toLowerCase().trim();
  const st = stateSel ? stateSel.value : "ALL";
  const filtered = tnDistrictsCache.filter(d => {
    const matchState = st === "ALL" || d.state === st;
    const matchText = !q || d.district.toLowerCase().includes(q) || (d.state || "").toLowerCase().includes(q);
    return matchState && matchText;
  });
  renderTnDistrictsTable(filtered);
}

function renderTnDistrictsTable(list) {
  const wrap = document.getElementById("tn-dist-table-wrap");
  if (!wrap) return;
  if (!list.length) {
    wrap.innerHTML = `<div style="padding:20px;text-align:center;">No matching districts found.</div>`;
    return;
  }
  const rows = list.map(d => `
    <tr>
      <td>${escapeHtml(d.state || "Tamil Nadu")}</td>
      <td><strong>${escapeHtml(d.district)}</strong></td>
      <td>${escapeHtml((d.main_soils || []).join(", ") || "Data Not Available")}</td>
      <td>${d.avg_rainfall_mm ? escapeHtml(d.avg_rainfall_mm + " mm") : "Data Not Available"}</td>
      <td>${escapeHtml(d.water_level || "Data Not Available")}</td>
      <td>${escapeHtml(d.main_mandi || "Data Not Available")}</td>
      <td>${escapeHtml((d.popular_crops || []).join(", ") || "Data Not Available")}</td>
    </tr>
  `).join("");
  wrap.innerHTML = `
    <table class="tn-dist-table">
      <thead>
        <tr>
          <th>State</th>
          <th>District</th>
          <th>Main Soils</th>
          <th>Average Rainfall</th>
          <th>Water Level</th>
          <th>Main Mandi</th>
          <th>Popular Crops</th>
        </tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>
  `;
}

// ====================== RESULT FILTER TOGGLE ======================
function filterCropCards(mode) {
  const allBtn = document.getElementById("filter-all-btn");
  const festBtn = document.getElementById("filter-fest-btn");
  const notice = document.getElementById("festival-empty-notice");
  if (allBtn) allBtn.classList.toggle("active", mode === "all");
  if (festBtn) festBtn.classList.toggle("active", mode === "festival");

  let visible = 0;
  document.querySelectorAll(".crop-card[data-demand-score]").forEach(card => {
    const score = parseFloat(card.getAttribute("data-demand-score") || "0");
    const show = mode === "all" || score >= 7;
    card.style.display = show ? "block" : "none";
    if (show) visible++;
  });
  if (notice) notice.style.display = visible === 0 ? "block" : "none";
}

// ====================== SERVICE WORKER ======================
if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("/service-worker.js").catch(() => {});
}
