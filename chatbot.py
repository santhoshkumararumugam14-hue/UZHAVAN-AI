"""
Uzhavan AI — Grounded Multilingual Farm Chatbot (chatbot.py)
Strict Grounding Policy:
- Reads ONLY from active session farm profile, Primary/Secondary outputs,
  crops.json, festivals.json, and crop_rotation.json.
- Never modifies Primary (recommend.py) or Secondary (demand.py).
- Auto-detects and replies natively in ALL 6 supported languages:
  Tamil, English, Hindi, Telugu, Malayalam, Kannada (+ Tanglish).
- Never fabricates profit, yield, sowing dates, or weather values.
"""

import os
import re
import json
import time

BASE_DIR = os.path.dirname(__file__)
CROPS_PATH = os.path.join(BASE_DIR, "crops.json")
FESTIVALS_PATH = os.path.join(BASE_DIR, "festivals.json")
ROTATION_PATH = os.path.join(BASE_DIR, "crop_rotation.json")

_CHAT_RATE: dict[str, list[float]] = {}
MAX_MSG_LEN = 500


def _load_json(path: str) -> dict:
    if not os.path.exists(path):
        return {}
    with open(path, encoding="utf-8") as f:
        return json.load(f)


# ---------------------------------------------------------------------------
# 1. Auto Language Detection
# ---------------------------------------------------------------------------
TANGLISH_MARKERS = {
    "enna", "eppo", "evlo", "podalam", "pannanum", "nalla", "irukum", "irukkum",
    "apram", "ku", "la", "pathi", "dhaan", "venum", "labam", "labham", "elaabam",
    "thanni", "neer", "selavu", "mudiyum", "payir", "vidhai", "aruvadai",
    "mazhai", "varuthu", "illa", "enga", "unga", "naan", "pannuven", "sollunga",
    "vanakkam", "nandri", "puriyala", "kelunga", "edhachum"
}

HINGLISH_MARKERS = {
    "kaunsa", "kaise", "kya", "kitna", "kab", "boya", "fasal", "paani",
    "kheti", "munafa", "ke liye", "chahiye", "mausam", "beej", "katayi"
}


def detect_language(text: str, app_lang: str = "English") -> str:
    """Detect user's message language/style automatically across all 6 languages + Tanglish."""
    if text:
        for ch in text:
            cp = ord(ch)
            if 0x0B80 <= cp <= 0x0BFF:
                return "Tamil"
            if 0x0900 <= cp <= 0x097F:
                return "Hindi"
            if 0x0C00 <= cp <= 0x0C7F:
                return "Telugu"
            if 0x0D00 <= cp <= 0x0D7F:
                return "Malayalam"
            if 0x0C80 <= cp <= 0x0CFF:
                return "Kannada"

        words = set(re.findall(r"[a-z]+", text.lower()))
        if words & TANGLISH_MARKERS:
            return "Tanglish"
        if words & HINGLISH_MARKERS:
            return "Hindi"

        if words:
            return "English"

    lang_map = {
        "தமிழ்": "Tamil",
        "English": "English",
        "हिन्दी": "Hindi",
        "తెలుగు": "Telugu",
        "മലയാളം": "Malayalam",
        "ಕನ್ನಡ": "Kannada",
    }
    return lang_map.get(app_lang, "English")


# ---------------------------------------------------------------------------
# 2. Crop Entity & Intent Extraction (All 6 Languages + Tanglish)
# ---------------------------------------------------------------------------
def _find_mentioned_crop(text: str, session_crops: list[dict], all_crops: list[dict]) -> tuple[dict | None, dict | None]:
    t_low = text.lower()
    for sc in sorted(session_crops, key=lambda x: len(x["crop_name"]), reverse=True):
        cname = sc["crop_name"].lower()
        base = cname.split()[0]
        if cname in t_low or (len(base) >= 4 and re.search(rf"\b{re.escape(base)}\b", t_low)):
            mc = next((c for c in all_crops if c["crop_name"].lower() == cname), None)
            return sc, mc

    for mc in sorted(all_crops, key=lambda x: len(x["crop_name"]), reverse=True):
        cname = mc["crop_name"].lower()
        base = cname.split()[0]
        if cname in t_low or (len(base) >= 4 and re.search(rf"\b{re.escape(base)}\b", t_low)):
            return None, mc

    return None, None


def detect_intent(text: str) -> str:
    t = text.lower().strip()

    if re.search(r"\b(hi|hello|hey|vanakkam|namaste|namaskaram|namaskara|good morning|good evening)\b", t) or any(
        k in t for k in ("வணக்கம்", "नमस्ते", "నమస్కారం", "നമസ്കാരം", "ನಮಸ್ಕಾರ")
    ):
        if len(t.split()) <= 4:
            return "greeting"

    if re.search(r"\b(help|menu|options|what can you do|epdi use)\b", t) or any(k in t for k in ("உதவி", "मदद", "సహాయం", "സഹായം", "ಸಹಾಯ")):
        return "help"

    if any(k in t for k in ("compare", " vs ", "versus")):
        return "compare"

    if any(k in t for k in ("after paddy", "paddy ku apram", "previous crop", "crop rotation", "rotation", "apram enna", "பயிர் சுழற்சி", "फसल चक्र", "పంట మార్పిడి", "വിള പരിക്രമണം", "ಬೆಳೆ ಪರಿವರ್ತನೆ")):
        return "rotation"

    if any(k in t for k in ("pongal", "diwali", "karthigai", "thai poosam", "thai", "ramzan", "navratri", "christmas", "festival", "திருவிழா", "பொங்கல்", "त्योहार", "పండుగ", "ഉത്സവം", "ಹಬ್ಬ")):
        return "festival_demand"

    if any(k in t for k in ("profit", "labam", "labham", "elaabam", "income", "earnings", "revenue", "evlo varum", "லாபம்", "வருவாய்", "मुनाफा", "लाभ", "లాభం", "ఆదాయం", "ലാഭം", "വരുമാനം", "ಲಾಭ", "ಆದಾಯ")):
        return "profit"

    if any(k in t for k in ("eppo sow", "eppo vidhai", "sowing", "sow ", "kab boya", "bona", "vidhaikalam", "vidhai", "விதைப்பு", "बुवाई", "విత్తే", "വിതയ്ക്കുന്ന", "ಬಿತ್ತನೆ")):
        return "sowing_date"

    if any(k in t for k in ("harvest", "aruvadai", "katayi", "eppo aruppu", "அறுவடை", "कटाई", "కోత", "വിളവെടുപ്പ്", "ಕೊಯ್ಲು")):
        return "harvest_date"

    if any(k in t for k in ("water", "thanni", "neer", "paani", "irrigation", "நீர்", "தண்ணீர்", "पानी", "నీరు", "నీటి", "വെള്ളം", "ജലം", "ನೀರು")):
        return "water"

    if any(k in t for k in ("budget", "selavu", "cost", "rupees", "₹", "rs", "mudiyum", "kharcha", "பட்ஜெட்", "செலவு", "बजट", "खर्च", "బడ్జెట్", "ఖర్చు", "ബജറ്റ്", "ചെലവ്", "ಬಜೆಟ್", "ವೆಚ್ಚ")):
        return "budget"

    if any(k in t for k in ("weather", "rain", "mazhai", "mausam", "temp", "climate", "forecast", "வானிலை", "மழை", "मौसम", "बारिश", "వాతావరణం", "వర్షం", "കാലാവസ്ഥ", "മഴ", "ಹವಾಮಾನ", "ಮಳೆ")):
        return "weather"

    if any(k in t for k in ("best crop", "enna crop", "enna payir", "payir panna", "kaunsa fasal", "recommend", "podalam", "suitable", "nalla irukum", "crop", "என்ன பயிர்", "பயிர்", "நல்லா இருக்கும்", "फसल", "పంట", "വിള", "ಬೆಳೆ")):
        return "best_crop"

    if any(k in t for k in ("cricket", "movie", "song", "politics", "actor", "joke", "python", "code", "bitcoin")):
        return "out_of_scope"

    return "fallback"


# ---------------------------------------------------------------------------
# 3. Localized Messages for ALL 6 Languages + Tanglish
# ---------------------------------------------------------------------------
LOC = {
    "Tamil": {
        "greet": "வணக்கம்{name}! நான் உழவன் AI. உங்கள் பண்ணைக்கு ஏற்ற பயிர், லாபம், விதைப்பு தேதி பற்றி கேளுங்கள்.",
        "no_profile": "உங்கள் பண்ணை விவரங்கள் இன்னும் சமர்ப்பிக்கப்படவில்லை. முதலில் படிவத்தில் மாவட்டம், மண் வகை, பட்ஜெட் ஆகியவற்றை உள்ளிடவும்.",
        "oos": "நான் உழவன் AI. பயிர், லாபம், விதைப்பு தேதி, நீர், வானிலை, சந்தை மற்றும் பட்ஜெட் தொடர்பாக உதவுவேன்.",
        "unclear": "புரியவில்லை. கீழே உள்ளவற்றில் ஒன்றைக் கேளுங்கள்:\n1. சிறந்த பயிர்\n2. லாபம்\n3. விதைப்பு தேதி",
        "best_hdr": "உங்கள் {dist} ({soil} மண், {season}) பண்ணைக்கு சிறந்த {n} பயிர்கள்:",
        "profit_tpl": "{crop} ({acres} ஏக்கர்) லாப விவரம்:\n• சாகுபடி செலவு: ₹{cost}\n• எதிர்பார்க்கப்படும் வருவாய்: ₹{rev}\n• நிகர லாபம்: ₹{prof}\n• மகசூல்: {yld} kg | விலை: ₹{price}/kg ({plabel})\nஆதாரம்: {psrc}",
        "sow_tpl": "{crop} கால அட்டவணை:\n• விதைப்பு காலம்: {sow}\n• பயிர் காலம்: {dur} நாட்கள் ({dsrc})\n• அறுவடை காலம்: {harv}\n• வானிலை குறிப்பு: {wnote}",
        "water_tpl": "{crop} நீர் தேவை: {need}. உங்கள் '{uwater}' அளவுக்கு Water Score: {wscore}/10.",
        "budget_tpl": "உங்கள் ₹{b} பட்ஜெட்டில் ({acres} ஏக்கர்) பயிரிடக்கூடியவை: {items}.",
        "budget_none": "உங்கள் ₹{b} பட்ஜெட்டில் ({acres} ஏக்கர்) பொருந்தும் பயிர்கள் இல்லை.",
        "weather_tpl": "{dist} வானிலை (Open-Meteo): {temp} °C, ஈரப்பதம் {hum}%, அடுத்த 7 நாள் மழை: {rain} mm.\nஆலோசனை: {adv}",
        "weather_unavail": "மாவட்ட வானிலை தரவு தற்போது கிடைக்கவில்லை.",
        "fest_tpl": "உங்கள் பட்ஜெட்டிற்கு {crop} சிறந்த தேர்வு.\nவிதைப்பு: {sow}\nஅறுவடை: {harv}\nFestival Demand: {badge} ({dscore}/10)\nஎதிர்பார்க்கப்படும் லாபம்: ₹{prof} ({plabel})",
        "fest_gen": "{fname} ({fdate}) Festival Demand பயிர்கள்: {crops}. உங்கள் பண்ணை விவரங்களைச் சமர்ப்பித்தால் துல்லியமான லாபம் கணக்கிடலாம்.",
        "rot_tpl": "{prev} அறுவடைக்குப் பிறகு {nxt} பயிரிடலாம்.\nகாரணம்: {reason}\n{nnote}\nஆதாரம்: {src}",
        "rot_ask": "Paddy, Wheat, Cotton, Sugarcane பயிர் சுழற்சி தரவு உள்ளது. எதைப் பற்றி அறிய வேண்டும்?",
    },
    "Tanglish": {
        "greet": "Vanakkam{name}! Naan Uzhavan AI. Unga farm-ku best crop, labam, sowing date, weather pathi kelunga.",
        "no_profile": "Unga farm details innum submit pannala. First form-la district, soil, water, budget fill panni submit pannunga — naan correct crop solluren.",
        "oos": "Naan Uzhavan AI. Payir, labam, sowing date, water, weather, mandi, budget pathi dhaan help pannuven.",
        "unclear": "Puriyala. Indha options-la edhachum kelunga:\n1. Best Crop\n2. Profit\n3. Sow Date",
        "best_hdr": "Unga {dist}, {soil} soil, {season} season-ku Top {n} crops:",
        "profit_tpl": "{crop} ({acres} Acres) Verified Profit:\n• Total Cost: ₹{cost}\n• Expected Revenue: ₹{rev}\n• Expected Net Profit: ₹{prof}\n• Yield: {yld} kg | Price: ₹{price}/kg ({plabel})\nSource: {psrc}",
        "sow_tpl": "{crop} Schedule:\n• Sowing Window: {sow}\n• Duration: {dur} days ({dsrc})\n• Estimated Harvest: {harv}\n• Weather Note: {wnote}",
        "water_tpl": "{crop} water need: {need}. Unga '{uwater}' water-ku Water Score: {wscore}/10.",
        "budget_tpl": "Unga ₹{b} budget-la ({acres} acres) mudiyum crops: {items}.",
        "budget_none": "Unga ₹{b} budget-la ({acres} acres) endha crop-um fit aagala.",
        "weather_tpl": "{dist} Weather (Open-Meteo): {temp} °C, Humidity {hum}%, 7-Day Rain: {rain} mm.\nAdvice: {adv}",
        "weather_unavail": "Live Data Not Available for district weather right now.",
        "fest_tpl": "Unga budget-ku {crop} strong option.\nSowing: {sow}\nHarvest: {harv}\nFestival Demand: {badge} ({dscore}/10)\nExpected Profit: ₹{prof} ({plabel})",
        "fest_gen": "{fname} ({fdate}) Festival Demand crops: {crops}. Unga farm form submit panna exact profit & harvest window solluven.",
        "rot_tpl": "{prev} ku apram {nxt} podalam.\nReason: {reason}\n{nnote}\nSource: {src}",
        "rot_ask": "Verified rotation records Paddy, Wheat, Cotton, Sugarcane-ku irukku. Edha pathi venum?",
    },
    "English": {
        "greet": "Hello{name}! I am Uzhavan AI. Ask me about your best crops, profit, sowing dates, or weather.",
        "no_profile": "You have not submitted your farm details yet. Please complete the farm form first so I can give grounded recommendations.",
        "oos": "I am Uzhavan AI. I can help with crops, profit, sowing dates, water, weather, mandi data, and budget.",
        "unclear": "Please ask one of these:\n1. Best Crop\n2. Profit\n3. Sow Date",
        "best_hdr": "Top {n} recommended crops for {dist} ({soil} soil, {season}):",
        "profit_tpl": "{crop} ({acres} Acres) Verified Economics:\n• Cultivation Cost: ₹{cost}\n• Expected Revenue: ₹{rev}\n• Expected Profit: ₹{prof}\n• Yield: {yld} kg | Price: ₹{price}/kg ({plabel})\nSource: {psrc}",
        "sow_tpl": "{crop} Schedule:\n• Sowing Window: {sow}\n• Crop Duration: {dur} days ({dsrc})\n• Estimated Harvest: {harv}\n• Weather Note: {wnote}",
        "water_tpl": "{crop} requires {need} water. Against your '{uwater}' availability, Water Score is {wscore}/10.",
        "budget_tpl": "Crops within your ₹{b} budget ({acres} acres): {items}.",
        "budget_none": "No recommended crops fit within ₹{b} for {acres} acres.",
        "weather_tpl": "{dist} Weather (Open-Meteo): {temp} °C, Humidity {hum}%, Next 7-Day Rain: {rain} mm.\nAdvice: {adv}",
        "weather_unavail": "Live Data Not Available for district weather right now.",
        "fest_tpl": "{crop} is a strong match for your profile.\nSowing: {sow}\nHarvest: {harv}\nFestival Demand: {badge} ({dscore}/10)\nExpected Profit: ₹{prof} ({plabel})",
        "fest_gen": "Festival Demand crops for {fname} ({fdate}): {crops}. Submit your farm form for exact profit and sowing dates.",
        "rot_tpl": "After {prev}, recommended crops are: {nxt}.\nReason: {reason}\n{nnote}\nSource: {src}",
        "rot_ask": "Verified crop rotation data is available for Paddy, Wheat, Cotton, and Sugarcane. Which previous crop did you grow?",
    },
    "Hindi": {
        "greet": "नमस्ते{name}! मैं उझवन AI हूँ। अपनी फसल, मुनाफा, बुवाई की तारीख और मौसम के बारे में पूछें।",
        "no_profile": "आपकी खेत की जानकारी अभी सबमिट नहीं हुई है। कृपया पहले फॉर्म में जिला, मिट्टी, पानी और बजट भरें।",
        "oos": "मैं उझवन AI हूँ। मैं फसल, मुनाफा, बुवाई की तारीख, पानी, मौसम और बजट में मदद कर सकता हूँ।",
        "unclear": "कृपया इनमें से कोई एक पूछें:\n1. सबसे अच्छी फसल\n2. मुनाफा\n3. बुवाई की तारीख",
        "best_hdr": "{dist} ({soil} मिट्टी, {season} मौसम) के लिए शीर्ष {n} फसलें:",
        "profit_tpl": "{crop} ({acres} एकड़) सत्यापित मुनाफा:\n• कुल लागत: ₹{cost}\n• अनुमानित आय: ₹{rev}\n• शुद्ध मुनाफा: ₹{prof}\n• उपज: {yld} kg | भाव: ₹{price}/kg ({plabel})\nस्रोत: {psrc}",
        "sow_tpl": "{crop} समय-सारणी:\n• बुवाई समय: {sow}\n• फसल अवधि: {dur} दिन ({dsrc})\n• अनुमानित कटाई: {harv}\n• मौसम सलाह: {wnote}",
        "water_tpl": "{crop} को {need} पानी की आवश्यकता है। आपकी '{uwater}' उपलब्धता के लिए Water Score: {wscore}/10।",
        "budget_tpl": "आपके ₹{b} बजट ({acres} एकड़) में उपयुक्त फसलें: {items}।",
        "budget_none": "आपके ₹{b} बजट ({acres} एकड़) में कोई फसल फिट नहीं है।",
        "weather_tpl": "{dist} मौसम (Open-Meteo): {temp} °C, नमी {hum}%, अगले 7 दिन वर्षा: {rain} mm।\nसलाह: {adv}",
        "weather_unavail": "जिले का लाइव मौसम डेटा अभी उपलब्ध नहीं है।",
        "fest_tpl": "आपके बजट के लिए {crop} बेहतरीन विकल्प है।\nबुवाई: {sow}\nकटाई: {harv}\nFestival Demand: {badge} ({dscore}/10)\nअनुमानित मुनाफा: ₹{prof} ({plabel})",
        "fest_gen": "{fname} ({fdate}) Festival Demand फसलें: {crops}। सटीक मुनाफे के लिए फॉर्म सबमिट करें।",
        "rot_tpl": "{prev} के बाद {nxt} उगा सकते हैं।\nकारण: {reason}\n{nnote}\nस्रोत: {src}",
        "rot_ask": "Paddy, Wheat, Cotton, Sugarcane के लिए सत्यापित फसल चक्र डेटा उपलब्ध है। आपने पहले क्या उगाया था?",
    },
    "Telugu": {
        "greet": "నమస్కారం{name}! నేను ఉళవన్ AI. మీ పొలానికి తగిన పంట, లాభం, విత్తే తేదీ మరియు వాతావరణం గురించి అడగండి.",
        "no_profile": "మీ పొలం వివరాలు ఇంకా సమర్పించబడలేదు. దయచేసి ముందుగా ఫారమ్‌లో జిల్లా, నేల, నీరు మరియు బడ్జెట్ నమోదు చేయండి.",
        "oos": "నేను ఉళవన్ AI. పంట, లాభం, విత్తే తేదీ, నీరు, వాతావరణం మరియు బడ్జెట్ గురించి మాత్రమే సహాయం చేయగలను.",
        "unclear": "దయచేసి వీటిలో ఒకటి అడగండి:\n1. ఉత్తమ పంట\n2. లాభం\n3. విత్తే తేదీ",
        "best_hdr": "మీ {dist} ({soil} నేల, {season} సీజన్) కోసం టాప్ {n} పంటలు:",
        "profit_tpl": "{crop} ({acres} ఎకరాలు) లాభ వివరాలు:\n• సాగు ఖర్చు: ₹{cost}\n• ఆశించిన ఆదాయం: ₹{rev}\n• నికర లాభం: ₹{prof}\n• దిగుబడి: {yld} kg | ధర: ₹{price}/kg ({plabel})\nఆధారం: {psrc}",
        "sow_tpl": "{crop} షెడ్యూల్:\n• విత్తే సమయం: {sow}\n• పంట కాలం: {dur} రోజులు ({dsrc})\n• కోత సమయం: {harv}\n• వాతావరణ సూచన: {wnote}",
        "water_tpl": "{crop} కు {need} నీరు అవసరం. మీ '{uwater}' నీటి లభ్యతకు Water Score: {wscore}/10.",
        "budget_tpl": "మీ ₹{b} బడ్జెట్‌లో ({acres} ఎకరాలు) సరిపోయే పంటలు: {items}.",
        "budget_none": "మీ ₹{b} బడ్జెట్‌లో ({acres} ఎకరాలు) ఏ పంట సరిపోలేదు.",
        "weather_tpl": "{dist} వాతావరణం (Open-Meteo): {temp} °C, తేమ {hum}%, 7 రోజుల వర్షం: {rain} mm.\nసలహా: {adv}",
        "weather_unavail": "ప్రస్తుతం జిల్లా వాతావరణ డేటా అందుబాటులో లేదు.",
        "fest_tpl": "మీ బడ్జెట్‌కు {crop} మంచి ఎంపిక.\nవిత్తే సమయం: {sow}\nకోత సమయం: {harv}\nFestival Demand: {badge} ({dscore}/10)\nఆశించిన లాభం: ₹{prof} ({plabel})",
        "fest_gen": "{fname} ({fdate}) Festival Demand పంటలు: {crops}. ఖచ్చితమైన లాభం కోసం పొలం వివరాలు సమర్పించండి.",
        "rot_tpl": "{prev} తర్వాత {nxt} సాగు చేయవచ్చు.\nకారణం: {reason}\n{nnote}\nఆధారం: {src}",
        "rot_ask": "Paddy, Wheat, Cotton, Sugarcane కోసం ధృవీకరించబడిన పంట మార్పిడి డేటా ఉంది. మీరు ముందుగా ఏ పంట వేశారు?",
    },
    "Malayalam": {
        "greet": "നമസ്കാരം{name}! ഞാൻ ഉഴവൻ AI ആണ്. നിങ്ങളുടെ കൃഷിയിടത്തിന് അനുയോജ്യമായ വിള, ലാഭം, വിതയ്ക്കുന്ന തീയതി, കാലാവസ്ഥ എന്നിവയെക്കുറിച്ച് ചോദിക്കൂ.",
        "no_profile": "നിങ്ങളുടെ കൃഷിയിട വിവരങ്ങൾ ഇതുവരെ സമർപ്പിച്ചിട്ടില്ല. ദയവായി ആദ്യം ഫോമിൽ ജില്ല, മണ്ണ്, ജലം, ബജറ്റ് എന്നിവ നൽകുക.",
        "oos": "ഞാൻ ഉഴവൻ AI ആണ്. വിള, ലാഭം, വിതയ്ക്കുന്ന തീയതി, ജലം, കാലാവസ്ഥ, ബജറ്റ് എന്നിവയിൽ സഹായിക്കാൻ കഴിയും.",
        "unclear": "ദയവായി ഇവയിലൊന്ന് ചോദിക്കൂ:\n1. മികച്ച വിള\n2. ലാഭം\n3. വിതയ്ക്കുന്ന തീയതി",
        "best_hdr": "{dist} ({soil} മണ്ണ്, {season} കാലം) എന്നതിനുള്ള മികച്ച {n} വിളകൾ:",
        "profit_tpl": "{crop} ({acres} ഏക്കർ) ലാഭ വിവരങ്ങൾ:\n• കൃഷി ചെലവ്: ₹{cost}\n• പ്രതീക്ഷിക്കുന്ന വരുമാനം: ₹{rev}\n• അറ്റാദായം: ₹{prof}\n• വിളവ്: {yld} kg | വില: ₹{price}/kg ({plabel})\nഉറവിടം: {psrc}",
        "sow_tpl": "{crop} സമയക്രമം:\n• വിതയ്ക്കേണ്ട സമയം: {sow}\n• വിള കാലയളവ്: {dur} ദിവസം ({dsrc})\n• വിളവെടുപ്പ്: {harv}\n• കാലാവസ്ഥാ കുറിപ്പ്: {wnote}",
        "water_tpl": "{crop} വിളയ്ക്ക് {need} ജലം ആവശ്യമാണ്. നിങ്ങളുടെ '{uwater}' ജലലഭ്യതയ്ക്ക് Water Score: {wscore}/10.",
        "budget_tpl": "നിങ്ങളുടെ ₹{b} ബജറ്റിൽ ({acres} ഏക്കർ) അനുയോജ്യമായ വിളകൾ: {items}.",
        "budget_none": "നിങ്ങളുടെ ₹{b} ബജറ്റിൽ ({acres} ഏക്കർ) വിളകളൊന്നും ലഭ്യമല്ല.",
        "weather_tpl": "{dist} കാലാവസ്ഥ (Open-Meteo): {temp} °C, ഈർപ്പം {hum}%, 7 ദിവസത്തെ മഴ: {rain} mm.\nനിർദ്ദേശം: {adv}",
        "weather_unavail": "ജില്ലയിലെ തത്സമയ കാലാവസ്ഥ ഇപ്പോൾ ലഭ്യമല്ല.",
        "fest_tpl": "നിങ്ങളുടെ ബജറ്റിന് {crop} മികച്ച തിരഞ്ഞെടുപ്പാണ്.\nവിതയ്ക്കൽ: {sow}\nവിളവെടുപ്പ്: {harv}\nFestival Demand: {badge} ({dscore}/10)\nപ്രതീക്ഷിക്കുന്ന ലാഭം: ₹{prof} ({plabel})",
        "fest_gen": "{fname} ({fdate}) Festival Demand വിളകൾ: {crops}. കൃത്യമായ ലാഭത്തിനായി കൃഷി വിവരങ്ങൾ സമർപ്പിക്കുക.",
        "rot_tpl": "{prev} വിളയ്ക്ക് ശേഷം {nxt} കൃഷി ചെയ്യാം.\nകാരണം: {reason}\n{nnote}\nഉറവിടം: {src}",
        "rot_ask": "Paddy, Wheat, Cotton, Sugarcane എന്നിവയ്ക്ക് വിള പരിക്രമണ വിവരങ്ങൾ ലഭ്യമാണ്. മുൻപ് ഏത് വിളയാണ് ചെയ്തത്?",
    },
    "Kannada": {
        "greet": "ನಮಸ್ಕಾರ{name}! ನಾನು ಉಳವನ್ AI. ನಿಮ್ಮ ಜಮೀನಿಗೆ ಸೂಕ್ತ ಬೆಳೆ, ಲಾಭ, ಬಿತ್ತನೆ ದಿನಾಂಕ ಮತ್ತು ಹವಾಮಾನದ ಬಗ್ಗೆ ಕೇಳಿ.",
        "no_profile": "ನಿಮ್ಮ ಜಮೀನಿನ ವಿವರಗಳನ್ನು ಇನ್ನೂ ಸಲ್ಲಿಸಲಾಗಿಲ್ಲ. ದಯವಿಟ್ಟು ಮೊದಲು ಫಾರ್ಮ್‌ನಲ್ಲಿ ಜಿಲ್ಲೆ, ಮಣ್ಣು, ನೀರು ಮತ್ತು ಬಜೆಟ್ ನಮೂದಿಸಿ.",
        "oos": "ನಾನು ಉಳವನ್ AI. ಬೆಳೆ, ಲಾಭ, ಬಿತ್ತನೆ ದಿನಾಂಕ, ನೀರು, ಹವಾಮಾನ ಮತ್ತು ಬಜೆಟ್ ಬಗ್ಗೆ ಮಾತ್ರ ಸಹಾಯ ಮಾಡಬಲ್ಲೆ.",
        "unclear": "ದಯವಿಟ್ಟು ಇವುಗಳಲ್ಲಿ ಒಂದನ್ನು ಕೇಳಿ:\n1. ಅತ್ಯುತ್ತಮ ಬೆಳೆ\n2. ಲಾಭ\n3. ಬಿತ್ತನೆ ದಿನಾಂಕ",
        "best_hdr": "{dist} ({soil} ಮಣ್ಣು, {season} ಋತು) ಗಾಗಿ ಪ್ರಮುಖ {n} ಬೆಳೆಗಳು:",
        "profit_tpl": "{crop} ({acres} ಎಕರೆ) ಲಾಭದ ವಿವರ:\n• ಬೇಸಾಯ ವೆಚ್ಚ: ₹{cost}\n• ನಿರೀಕ್ಷಿತ ಆದಾಯ: ₹{rev}\n• ನಿವ್ವಳ ಲಾಭ: ₹{prof}\n• ಇಳುವರಿ: {yld} kg | ಬೆಲೆ: ₹{price}/kg ({plabel})\nಮೂಲ: {psrc}",
        "sow_tpl": "{crop} ವೇಳಾಪಟ್ಟಿ:\n• ಬಿತ್ತನೆ ಅವಧಿ: {sow}\n• ಬೆಳೆ ಅವಧಿ: {dur} ದಿನಗಳು ({dsrc})\n• ಕೊಯ್ಲು ಅವಧಿ: {harv}\n• ಹವಾಮಾನ ಸಲಹೆ: {wnote}",
        "water_tpl": "{crop} ಗೆ {need} ನೀರು ಬೇಕಾಗುತ್ತದೆ. ನಿಮ್ಮ '{uwater}' ನೀರಿನ ಲಭ್ಯತೆಗೆ Water Score: {wscore}/10.",
        "budget_tpl": "ನಿಮ್ಮ ₹{b} ಬಜೆಟ್‌ನಲ್ಲಿ ({acres} ಎಕರೆ) ಬೆಳೆಯಬಹುದಾದವು: {items}.",
        "budget_none": "ನಿಮ್ಮ ₹{b} ಬಜೆಟ್‌ನಲ್ಲಿ ({acres} ಎಕರೆ) ಯಾವುದೇ ಬೆಳೆ ಹೊಂದಿಕೆಯಾಗುತ್ತಿಲ್ಲ.",
        "weather_tpl": "{dist} ಹವಾಮಾನ (Open-Meteo): {temp} °C, ತೇವಾಂಶ {hum}%, 7 ದಿನದ ಮಳೆ: {rain} mm.\nಸಲಹೆ: {adv}",
        "weather_unavail": "ಜಿಲ್ಲೆಯ ಲೈವ್ ಹವಾಮಾನ ಡೇಟಾ ಸದ್ಯ ಲಭ್ಯವಿಲ್ಲ.",
        "fest_tpl": "ನಿಮ್ಮ ಬಜೆಟ್‌ಗೆ {crop} ಉತ್ತಮ ಆಯ್ಕೆಯಾಗಿದೆ.\nಬಿತ್ತನೆ: {sow}\nಕೊಯ್ಲು: {harv}\nFestival Demand: {badge} ({dscore}/10)\nನಿರೀಕ್ಷಿತ ಲಾಭ: ₹{prof} ({plabel})",
        "fest_gen": "{fname} ({fdate}) Festival Demand ಬೆಳೆಗಳು: {crops}. ನಿಖರ ಲಾಭಕ್ಕಾಗಿ ಜಮೀನಿನ ವಿವರ ಸಲ್ಲಿಸಿ.",
        "rot_tpl": "{prev} ನಂತರ {nxt} ಬೆಳೆಯಬಹುದು.\nಕಾರಣ: {reason}\n{nnote}\nಮೂಲ: {src}",
        "rot_ask": "Paddy, Wheat, Cotton, Sugarcane ಬೆಳೆ ಪರಿವರ್ತನೆ ಡೇಟಾ ಲಭ್ಯವಿದೆ. ನೀವು ಹಿಂದೆ ಯಾವ ಬೆಳೆ ಬೆಳೆದಿದ್ದೀರಿ?",
    },
}


# ---------------------------------------------------------------------------
# 4. Rate Limiting & Grounded Handler
# ---------------------------------------------------------------------------
def check_chat_rate_limit(session_key: str) -> bool:
    now = time.time()
    hits = [t for t in _CHAT_RATE.get(session_key, []) if now - t < 60]
    if len(hits) >= 20:
        _CHAT_RATE[session_key] = hits
        return True
    hits.append(now)
    _CHAT_RATE[session_key] = hits
    return False


def handle_chat_message(
    message: str,
    app_lang: str,
    report_full: dict | None,
    last_crop_name: str | None = None,
) -> dict:
    clean_msg = (message or "").strip()[:MAX_MSG_LEN]
    lang = detect_language(clean_msg, app_lang)
    L = LOC.get(lang, LOC["English"])

    crops_master = _load_json(CROPS_PATH).get("crops", [])
    festivals_list = _load_json(FESTIVALS_PATH).get("festivals", [])
    rotations_list = _load_json(ROTATION_PATH).get("rotations", [])

    session_crops = (report_full or {}).get("results") or []
    profile = report_full or {}

    sc_match, mc_match = _find_mentioned_crop(clean_msg, session_crops, crops_master)
    if sc_match:
        active_crop_name = sc_match["crop_name"]
    elif mc_match:
        active_crop_name = mc_match["crop_name"]
    else:
        active_crop_name = last_crop_name

    intent = detect_intent(clean_msg)
    if (sc_match or mc_match) and intent == "fallback":
        intent = "crop_detail"

    default_chips = ["Best Crop for Me?", "Profit Evlo?", "Eppo Sow Pannanum?", "Pongal Demand?"]

    if intent == "greeting":
        name = f" {profile['farmer_name']}" if profile.get("farmer_name") else ""
        return {"reply": L["greet"].format(name=name), "lang": lang, "intent": intent, "active_crop": active_crop_name, "chips": default_chips}

    if intent == "help":
        return {"reply": L["unclear"], "lang": lang, "intent": intent, "active_crop": active_crop_name, "chips": default_chips}

    if intent == "out_of_scope":
        return {"reply": L["oos"], "lang": lang, "intent": intent, "active_crop": active_crop_name, "chips": default_chips}

    if intent == "festival_demand":
        matched_fest = None
        for f in festivals_list:
            if f["festival_name"].lower().split()[0] in clean_msg.lower():
                matched_fest = f
                break

        if session_crops:
            fest_crops = [c for c in session_crops if c.get("demand_score", 0) >= 7]
            if matched_fest:
                specific = [c for c in session_crops if matched_fest["festival_name"].lower() in c.get("festival_label", "").lower()]
                if specific:
                    fest_crops = specific

            if fest_crops:
                top_c = fest_crops[0]
                reply = L["fest_tpl"].format(
                    crop=top_c["crop_name"],
                    sow=top_c["sowing_window"],
                    harv=top_c["harvest_window"],
                    badge=top_c["demand_badge"],
                    dscore=top_c["demand_score"],
                    prof=f"{top_c['estimated_profit']:,}",
                    plabel=top_c["price_label"],
                )
                return {"reply": reply, "lang": lang, "intent": intent, "active_crop": top_c["crop_name"], "chips": default_chips}

        if matched_fest:
            reply = L["fest_gen"].format(
                fname=matched_fest["festival_name"],
                fdate=matched_fest["date"],
                crops=", ".join(matched_fest["high_demand_crops"]),
            )
            return {"reply": reply, "lang": lang, "intent": intent, "active_crop": active_crop_name, "chips": default_chips}

        return {"reply": L["no_profile"], "lang": lang, "intent": intent, "active_crop": active_crop_name, "chips": default_chips}

    if intent == "rotation":
        prev = profile.get("previous_crop", "")
        target_prev = None
        for r in rotations_list:
            if r["previous_crop"].lower() in clean_msg.lower():
                target_prev = r
                break
        if not target_prev and prev:
            for r in rotations_list:
                if r["previous_crop"].lower() in prev.lower():
                    target_prev = r
                    break

        if target_prev:
            reply = L["rot_tpl"].format(
                prev=target_prev["previous_crop"],
                nxt=", ".join(target_prev["recommended_next"]),
                reason=target_prev["reason"],
                nnote=target_prev["nitrogen_note"],
                src=target_prev["source"],
            )
            return {"reply": reply, "lang": lang, "intent": intent, "active_crop": active_crop_name, "chips": default_chips}

        return {"reply": L["rot_ask"], "lang": lang, "intent": intent, "active_crop": active_crop_name, "chips": ["Paddy ku apram enna podalam?"]}

    if not session_crops:
        return {"reply": L["no_profile"], "lang": lang, "intent": intent, "active_crop": active_crop_name, "chips": default_chips}

    target_crop = sc_match
    if not target_crop and active_crop_name:
        target_crop = next((c for c in session_crops if c["crop_name"].lower() == active_crop_name.lower()), None)
    if not target_crop:
        target_crop = session_crops[0]
        active_crop_name = target_crop["crop_name"]

    if intent == "compare":
        c1, c2 = session_crops[0], (session_crops[1] if len(session_crops) > 1 else None)
        found = [c for c in session_crops if c["crop_name"].lower() in clean_msg.lower()]
        if len(found) >= 2:
            c1, c2 = found[0], found[1]
        if not c2:
            return {"reply": L["unclear"], "lang": lang, "intent": intent, "active_crop": c1["crop_name"], "chips": default_chips}
        best = c1 if c1["final_score"] >= c2["final_score"] else c2
        reply = (
            f"{c1['crop_name']} vs {c2['crop_name']}:\n"
            f"• Final Score: {c1['final_score']}/10 vs {c2['final_score']}/10\n"
            f"• Est. Profit: ₹{c1['estimated_profit']:,} vs ₹{c2['estimated_profit']:,}\n"
            f"• Water Need: {c1['water_need']} vs {c2['water_need']}\n"
            f"• Harvest: {c1['harvest_window']} vs {c2['harvest_window']}\n"
            f"Best Fit: {best['crop_name']} ({best['why_notes']})"
        )
        return {"reply": reply, "lang": lang, "intent": intent, "active_crop": best["crop_name"], "chips": default_chips}

    if intent == "best_crop":
        top3 = session_crops[:3]
        hdr = L["best_hdr"].format(
            dist=profile.get("district", ""),
            soil=profile.get("soil", ""),
            season=profile.get("season", ""),
            n=len(top3),
        )
        lines = [
            f"{idx}. {c['crop_name']} ({c['final_score']}/10) — ₹{c['estimated_profit']:,} | {c['sowing_window']} → {c['harvest_window']} | {c['climate_risk']}"
            for idx, c in enumerate(top3, 1)
        ]
        return {"reply": hdr + "\n" + "\n".join(lines), "lang": lang, "intent": intent, "active_crop": top3[0]["crop_name"], "chips": default_chips}

    if intent in ("profit", "crop_detail"):
        c = target_crop
        reply = L["profit_tpl"].format(
            crop=c["crop_name"],
            acres=c["acreage"],
            cost=f"{c['total_cost']:,}",
            rev=f"{c['gross_revenue']:,}",
            prof=f"{c['estimated_profit']:,}",
            yld=f"{int(c['yield_per_acre'] * c['acreage']):,}",
            price=c["price_per_kg"],
            plabel=c["price_label"],
            psrc=c["price_source"],
        )
        return {"reply": reply, "lang": lang, "intent": intent, "active_crop": c["crop_name"], "chips": default_chips}

    if intent in ("sowing_date", "harvest_date"):
        c = target_crop
        wa = profile.get("weather_action") or {}
        reply = L["sow_tpl"].format(
            crop=c["crop_name"],
            sow=c["sowing_window"],
            dur=c["duration_days"],
            dsrc=c["duration_source"],
            harv=c["harvest_window"],
            wnote=wa.get("advice", "Live Data Not Available"),
        )
        return {"reply": reply, "lang": lang, "intent": intent, "active_crop": c["crop_name"], "chips": default_chips}

    if intent == "water":
        c = target_crop
        reply = L["water_tpl"].format(
            crop=c["crop_name"],
            need=c["water_need"],
            uwater=profile.get("water", ""),
            wscore=c["water_score"],
        )
        return {"reply": reply, "lang": lang, "intent": intent, "active_crop": c["crop_name"], "chips": default_chips}

    if intent == "budget":
        b = profile.get("budget", 0)
        affordable = [c for c in session_crops if c["total_cost"] <= b]
        if not affordable:
            reply = L["budget_none"].format(b=f"{b:,.0f}", acres=profile.get("acreage"))
        else:
            items = ", ".join(f"{c['crop_name']} (₹{c['total_cost']:,})" for c in affordable[:3])
            reply = L["budget_tpl"].format(b=f"{b:,.0f}", acres=profile.get("acreage"), items=items)
        return {"reply": reply, "lang": lang, "intent": intent, "active_crop": active_crop_name, "chips": default_chips}

    if intent == "weather":
        wa = profile.get("weather_action") or {}
        if wa.get("available"):
            reply = L["weather_tpl"].format(
                dist=profile.get("district", ""),
                temp=wa["temp_c"],
                hum=wa["humidity_pct"],
                rain=wa["rain_7d_mm"],
                adv=wa["advice"],
            )
        else:
            reply = L["weather_unavail"]
        return {"reply": reply, "lang": lang, "intent": intent, "active_crop": active_crop_name, "chips": default_chips}

    return {"reply": L["unclear"], "lang": lang, "intent": "fallback", "active_crop": active_crop_name, "chips": default_chips}
