/* Uzhavan AI — Part C Interactive UI Helpers */
(function () {
  function showToast(msg) {
    const el = document.getElementById("uzhavan-toast");
    if (!el) return;
    el.textContent = msg;
    el.style.display = "block";
    clearTimeout(el._timer);
    el._timer = setTimeout(() => {
      el.style.display = "none";
    }, 2800);
  }

  function setQuickLang(mode) {
    localStorage.setItem("uzhavan_quick_lang", mode);
    document.querySelectorAll(".lang-pill-btn").forEach(b => {
      b.classList.toggle("active", b.dataset.qlang === mode);
    });
    if (mode === "Tamil" && typeof setLang === "function") {
      setLang("தமிழ்");
    } else if (mode === "English" && typeof setLang === "function") {
      setLang("English");
    } else if (mode === "Tanglish" && typeof setLang === "function") {
      setLang("English");
      applyExtraLang("Tanglish");
    }
  }

  function runDemoMode() {
    const farmerInput = document.getElementById("farmer-name");
    const stateSel = document.getElementById("state-select");
    const distSearch = document.getElementById("district-search");
    const landSlider = document.getElementById("land-slider");
    const landNum = document.getElementById("land-num");
    const budgetSlider = document.getElementById("budget-slider");
    const budgetNum = document.getElementById("budget-num");
    const sowInput = document.getElementById("sowing-date");

    if (farmerInput && !farmerInput.value.trim()) farmerInput.value = "Murugan";
    if (stateSel) {
      stateSel.value = "Tamil Nadu";
      if (typeof updateDistricts === "function") updateDistricts("Tamil Nadu");
    }
    if (typeof selectDistrict === "function") {
      selectDistrict("Chengalpattu");
    } else if (distSearch) {
      distSearch.value = "Chengalpattu";
    }
    const clayRadio = document.querySelector('input[name="soilType"][value="Clay"]');
    if (clayRadio) clayRadio.checked = true;
    const medWater = document.querySelector('input[name="waterLevel"][value="Medium"]');
    if (medWater) medWater.checked = true;
    if (landSlider) landSlider.value = "2.5";
    if (landNum) landNum.value = "2.5";
    if (budgetSlider) budgetSlider.value = "18000";
    if (budgetNum) budgetNum.value = "18000";
    if (sowInput && !sowInput.value) {
      sowInput.value = new Date().toISOString().slice(0, 10);
    }

    const submitBtn = document.getElementById("submit-btn") || document.querySelector('#crop-form button[type="submit"]');
    if (submitBtn) {
      submitBtn.click();
    } else {
      const form = document.getElementById("crop-form");
      if (form) form.requestSubmit ? form.requestSubmit() : form.submit();
    }
  }

  async function hydrateHeroCard() {
    const wBadge = document.getElementById("c2-hero-weather");
    const pBadge = document.getElementById("c2-hero-price");
    try {
      const [wRes, pRes] = await Promise.all([
        fetch("/api/weather-live?district=Chengalpattu"),
        fetch("/api/price-history?crop=Black+Gram&mandi=Chengalpattu"),
      ]);
      const w = await wRes.json();
      if (wBadge) {
        wBadge.textContent = w.available
          ? `⛅ Weather: ${w.today_temp_c}°C, Rain ${w.rain_pct}%`
          : "⛅ Weather: Live Data Not Available";
      }
      const p = await pRes.json();
      if (pBadge && p.available && p.summary) {
        const sign = p.summary.change >= 0 ? "▲ +" : "▼ ";
        pBadge.textContent = `📈 Black Gram ₹${p.summary.latest}/kg ${sign}${p.summary.change_pct}%`;
      }
    } catch (e) { /* ignore */ }
  }

  function triggerDoctorCamera(captureMode) {
    const inp = document.getElementById("disease-photo-input");
    if (!inp) return;
    if (captureMode) {
      inp.setAttribute("capture", "environment");
    } else {
      inp.removeAttribute("capture");
    }
    inp.click();
  }

  function handleDoctorFileSelected() {
    const inp = document.getElementById("disease-photo-input");
    const prev = document.getElementById("doctor-photo-preview");
    if (inp && inp.files && inp.files[0] && prev) {
      const reader = new FileReader();
      reader.onload = e => {
        prev.src = e.target.result;
        prev.style.display = "block";
      };
      reader.readAsDataURL(inp.files[0]);
      if (typeof analyzeLeafPhoto === "function") {
        analyzeLeafPhoto();
      }
    }
  }

  function askChatbotAboutDisease(diseaseName) {
    if (typeof toggleChatPanel === "function") {
      toggleChatPanel();
    } else {
      document.getElementById("chat-fab")?.click();
    }
    setTimeout(() => {
      const input = document.getElementById("chat-input") || document.getElementById("uzhavan-chat-input");
      if (input) {
        input.value = `How to treat ${diseaseName}?`;
        input.focus();
      }
    }, 250);
  }

  const EXTRA_LANG = {
    "தமிழ்": {
      intelPill: "உழவன் நண்பன் வேளாண் நுண்ணறிவு",
      heroGuestGreet: "உழவன் நண்பன் AI-க்கு வரவேற்கிறோம்! 👋",
      heroGuestSub: "🌾 கீழே உங்கள் மாவட்டம், மண் & நில அளவை தேர்வு செய்யுங்கள் (அல்லது உள்நுழையவும்)",
      heroUserPrefix: "வணக்கம்",
      navDiary: "நாட்குறிப்பு", navDoctor: "மருத்துவர்", navFertilizer: "உரம்", navChat: "உதவி",
      featSuggest: "பயிர் பரிந்துரை", featDoctor: "பயிர் மருத்துவர்", featDiary: "பண்ணை நாட்குறிப்பு", featChat: "தமிழில் கேளுங்கள்",
      demoBtn: "🎯 மாதிரி",
      diaryTitle: "📒 என் பண்ணை நாட்குறிப்பு",
      doctorTitle: "🩺 பயிர் நோய் மருத்துவர்", doctorCam: "📸 இலை புகைப்படம் எடுக்க", doctorGal: "📁 கேலரியில் பதிவேற்ற",
      sympTitle: "🌿 அறிகுறி சரிபார்ப்பு (TNAU 12 நோய்கள்)", sympYellow: "1. இலை மஞ்சளாக உள்ளதா?", sympSpots: "2. இலையில் புள்ளிகள் உள்ளதா?", sympCrop: "பயிர்", sympBtn: "🩺 அறிகுறியை சரிபார்",
      fertTitle: "🧪 உரக் கணக்கீடு (TNAU 2024)", fertCrop: "பயிர்", fertAcres: "நிலம் (ஏக்கர்)", fertDist: "மாவட்டம்", fertBtn: "🧮 உரம் & செலவு கணக்கிடு", fertSplit: "உரச் செலவு பகிர்வு",
      chatTitle: "உழவன் நண்பன்", chatPh: "பயிர், லாபம், விதைப்பு தேதி பற்றி கேளுங்கள்..."
    },
    "Tanglish": {
      intelPill: "KisanMitra Agri-Intel Active",
      heroGuestGreet: "Vanakkam! KisanMitra AI-ku Varaverkirom! 👋",
      heroGuestSub: "🌾 Keezhe ungal District, Mann & Nilam select pannunga (illai Login pannunga)",
      heroUserPrefix: "Vanakkam",
      navDiary: "Diary", navDoctor: "Doctor", navFertilizer: "Uram", navChat: "Chat",
      featSuggest: "Payir Suggestion", featDoctor: "Noi Doctor", featDiary: "Pannai Diary", featChat: "Chatbot Kelunga",
      demoBtn: "🎯 Demo Mode",
      diaryTitle: "📒 En Pannai Diary",
      doctorTitle: "🩺 Payir Noi Doctor", doctorCam: "📸 Ilai Photo Edukkanum", doctorGal: "📁 Gallery Upload",
      sympTitle: "🌿 Symptom Checker (TNAU 12 Diseases)", sympYellow: "1. Leaf yellow ah?", sympSpots: "2. Pulli irukka?", sympCrop: "Payir", sympBtn: "🩺 Check Pannunga",
      fertTitle: "🧪 Uram Calculator (TNAU 2024)", fertCrop: "Payir", fertAcres: "Nilam (Acre)", fertDist: "District", fertBtn: "🧮 Uram & Cost Calculate", fertSplit: "Uram Cost Split",
      chatTitle: "KisanMitra AI", chatPh: "Payir, labam, vidhaippu thethi kelunga..."
    },
    "English": {
      intelPill: "KisanMitra Agri-Intel Active",
      heroGuestGreet: "Welcome to KisanMitra AI! 👋",
      heroGuestSub: "🌾 Select your district, soil & land size below (or Login to load your saved farm)",
      heroUserPrefix: "Welcome",
      navDiary: "Diary", navDoctor: "Doctor", navFertilizer: "Fertilizer", navChat: "Chat",
      featSuggest: "Get Crop Suggestion", featDoctor: "Disease Doctor", featDiary: "My Farm Diary", featChat: "Ask Chatbot",
      demoBtn: "🎯 Demo Mode",
      diaryTitle: "📒 My Farm Diary",
      doctorTitle: "🩺 Disease Doctor", doctorCam: "📸 Take Photo of Leaf", doctorGal: "📁 Upload from Gallery",
      sympTitle: "🌿 Symptom Checker (TNAU 12-Disease Guide)", sympYellow: "1. Is leaf yellow?", sympSpots: "2. Are there spots on leaf?", sympCrop: "Crop", sympBtn: "🩺 Check Symptoms",
      fertTitle: "🧪 Fertilizer Calculator (TNAU 2024)", fertCrop: "Crop", fertAcres: "Land (Acres)", fertDist: "District", fertBtn: "🧮 Calculate NPK & Cost", fertSplit: "Fertilizer Cost Split",
      chatTitle: "KisanMitra AI", chatPh: "Ask about crops, profit, sowing date..."
    },
    "हिन्दी": {
      intelPill: "किसान मित्र एग्री-इंटेल सक्रिय",
      heroGuestGreet: "किसान मित्र AI में आपका स्वागत है! 👋",
      heroGuestSub: "🌾 नीचे अपना ज़िला, मिट्टी और भूमि चुनें (या लॉगिन करें)",
      heroUserPrefix: "नमस्ते",
      navDiary: "डायरी", navDoctor: "डॉक्टर", navFertilizer: "उर्वरक", navChat: "चैट",
      featSuggest: "फसल सुझाव लें", featDoctor: "रोग डॉक्टर", featDiary: "मेरी खेती डायरी", featChat: "चैटबॉट से पूछें",
      demoBtn: "🎯 डेमो मोड",
      diaryTitle: "📒 मेरी खेती डायरी",
      doctorTitle: "🩺 फसल रोग डॉक्टर", doctorCam: "📸 पत्ती की फोटो लें", doctorGal: "📁 गैलरी से अपलोड करें",
      sympTitle: "🌿 लक्षण जांच (TNAU 12 रोग)", sympYellow: "1. क्या पत्ती पीली है?", sympSpots: "2. क्या पत्ती पर धब्बे हैं?", sympCrop: "फसल", sympBtn: "🩺 लक्षण जांचें",
      fertTitle: "🧪 उर्वरक कैलकुलेटर (TNAU 2024)", fertCrop: "फसल", fertAcres: "भूमि (एकड़)", fertDist: "जिला", fertBtn: "🧮 NPK और लागत जोड़ें", fertSplit: "उर्वरक लागत विभाजन",
      chatTitle: "किसान मित्र AI", chatPh: "फसल, लाभ, बुवाई की तारीख पूछें..."
    },
    "తెలుగు": {
      intelPill: "కిసాన్ మిత్ర అగ్రి-ఇంటెల్ యాక్టివ్",
      heroGuestGreet: "కిసాన్ మిత్ర AI కు స్వాగతం! 👋",
      heroGuestSub: "🌾 క్రింద మీ జిల్లా, నేల & భూమిని ఎంచుకోండి (లేదా లాగిన్ చేయండి)",
      heroUserPrefix: "నమస్కారం",
      navDiary: "డైరీ", navDoctor: "డాక్టర్", navFertilizer: "ఎరువు", navChat: "చాట్",
      featSuggest: "పంట సూచన", featDoctor: "వ్యాధి డాక్టర్", featDiary: "నా పొలం డైరీ", featChat: "చాట్‌బాట్‌ను అడగండి",
      demoBtn: "🎯 డెమో మోడ్",
      diaryTitle: "📒 నా పొలం డైరీ",
      doctorTitle: "🩺 పంట వ్యాధి డాక్టర్", doctorCam: "📸 ఆకు ఫోటో తీయండి", doctorGal: "📁 గ్యాలరీ నుండి అప్‌లోడ్",
      sympTitle: "🌿 లక్షణాల తనిఖీ (TNAU 12 వ్యాధులు)", sympYellow: "1. ఆకు పసుపుగా ఉందా?", sympSpots: "2. ఆకుపై మచ్చలు ఉన్నాయా?", sympCrop: "పంట", sympBtn: "🩺 లక్షణాలు తనిఖీ చేయండి",
      fertTitle: "🧪 ఎరువుల లెక్క (TNAU 2024)", fertCrop: "పంట", fertAcres: "భూమి (ఎకరాలు)", fertDist: "జిల్లా", fertBtn: "🧮 NPK & ఖర్చు లెక్కించు", fertSplit: "ఎరువుల ఖర్చు విభజన",
      chatTitle: "కిసాన్ మిత్ర AI", chatPh: "పంటలు, లాభం, విత్తే తేదీ అడగండి..."
    },
    "മലയാളം": {
      intelPill: "കിസാൻ മിത്ര അഗ്രി-ഇന്റൽ സജീവം",
      heroGuestGreet: "കിസാൻ മിത്ര AI-ലേക്ക് സ്വാഗതം! 👋",
      heroGuestSub: "🌾 താഴെ ജില്ല, മണ്ണ്, ഭൂമി എന്നിവ തിരഞ്ഞെടുക്കുക (അല്ലെങ്കിൽ ലോഗിൻ ചെയ്യുക)",
      heroUserPrefix: "നമസ്കാരം",
      navDiary: "ഡയറി", navDoctor: "ഡോക്ടർ", navFertilizer: "വളം", navChat: "ചാറ്റ്",
      featSuggest: "വിള നിർദ്ദേശം", featDoctor: "രോഗ ഡോക്ടർ", featDiary: "എന്റെ കൃഷി ഡയറി", featChat: "ചാറ്റ്ബോട്ടിനോട് ചോദിക്കുക",
      demoBtn: "🎯 ഡെമോ മോഡ്",
      diaryTitle: "📒 എന്റെ കൃഷി ഡയറി",
      doctorTitle: "🩺 വിള രോഗ ഡോക്ടർ", doctorCam: "📸 ഇലയുടെ ഫോട്ടോ എടുക്കുക", doctorGal: "📁 ഗാലറിയിൽ നിന്ന് അപ്‌ലോഡ്",
      sympTitle: "🌿 ലക്ഷണ പരിശോധന (TNAU)", sympYellow: "1. ഇല മഞ്ഞയാണോ?", sympSpots: "2. ഇലയിൽ പാടുകളുണ്ടോ?", sympCrop: "വിള", sympBtn: "🩺 ലക്ഷണങ്ങൾ പരിശോധിക്കുക",
      fertTitle: "🧪 വളം കാൽക്കുലേറ്റർ (TNAU 2024)", fertCrop: "വിള", fertAcres: "ഭൂമി (ഏക്കർ)", fertDist: "ജില്ല", fertBtn: "🧮 NPK & ചെലവ് കണക്കാക്കുക", fertSplit: "വളം ചെലവ് വിഭജനം",
      chatTitle: "കിസാൻ മിത്ര AI", chatPh: "വിളകൾ, ലാഭം, വിതയ്ക്കുന്ന തീയതി ചോദിക്കുക..."
    },
    "ಕನ್ನಡ": {
      intelPill: "ಕಿಸಾನ್ ಮಿತ್ರ ಅಗ್ರಿ-ಇಂಟೆಲ್ ಸಕ್ರಿಯ",
      heroGuestGreet: "ಕಿಸಾನ್ ಮಿತ್ರ AI ಗೆ ಸ್ವಾಗತ! 👋",
      heroGuestSub: "🌾 ಕೆಳಗೆ ನಿಮ್ಮ ಜಿಲ್ಲೆ, ಮಣ್ಣು ಮತ್ತು ಭೂಮಿ ಆಯ್ಕೆಮಾಡಿ (ಅಥವಾ ಲಾಗಿನ್ ಮಾಡಿ)",
      heroUserPrefix: "ನಮಸ್ಕಾರ",
      navDiary: "ಡೈರಿ", navDoctor: "ಡಾಕ್ಟರ್", navFertilizer: "ಗೊಬ್ಬರ", navChat: "ಚಾಟ್",
      featSuggest: "ಬೆಳೆ ಸಲಹೆ", featDoctor: "ರೋಗ ಡಾಕ್ಟರ್", featDiary: "ನನ್ನ ಕೃಷಿ ಡೈರಿ", featChat: "ಚಾಟ್‌ಬಾಟ್ ಕೇಳಿ",
      demoBtn: "🎯 ಡೆಮೋ ಮೋಡ್",
      diaryTitle: "📒 ನನ್ನ ಕೃಷಿ ಡೈರಿ",
      doctorTitle: "🩺 ಬೆಳೆ ರೋಗ ಡಾಕ್ಟರ್", doctorCam: "📸 ಎಲೆಯ ಫೋಟೋ ತೆಗೆಯಿರಿ", doctorGal: "📁 ಗ್ಯಾಲರಿಯಿಂದ ಅಪ್‌ಲೋಡ್",
      sympTitle: "🌿 ಲಕ್ಷಣ ಪರಿಶೀಲನೆ (TNAU)", sympYellow: "1. ಎಲೆ ಹಳದಿಯಾಗಿದೆಯೇ?", sympSpots: "2. ಎಲೆಯ ಮೇಲೆ ಚುಕ್ಕೆಗಳಿವೆಯೇ?", sympCrop: "ಬೆಳೆ", sympBtn: "🩺 ಲಕ್ಷಣಗಳನ್ನು ಪರಿಶೀಲಿಸಿ",
      fertTitle: "🧪 ಗೊಬ್ಬರ ಕ್ಯಾಲ್ಕುಲೇಟರ್ (TNAU 2024)", fertCrop: "ಬೆಳೆ", fertAcres: "ಭೂಮಿ (ಎಕರೆ)", fertDist: "ಜಿಲ್ಲೆ", fertBtn: "🧮 NPK ಮತ್ತು ವೆಚ್ಚ ಲೆಕ್ಕಿಸಿ", fertSplit: "ಗೊಬ್ಬರ ವೆಚ್ಚ ವಿಭಜನೆ",
      chatTitle: "ಕಿಸಾನ್ ಮಿತ್ರ AI", chatPh: "ಬೆಳೆ, ಲಾಭ, ಬಿತ್ತನೆ ದಿನಾಂಕ ಕೇಳಿ..."
    }
  };

  function applyExtraLang(lang) {
    const t = EXTRA_LANG[lang] || EXTRA_LANG["English"];
    const set = (id, val) => { const el = document.getElementById(id); if (el && val) el.textContent = val; };
    set("c2-intel-pill-text", t.intelPill);

    const greetEl = document.getElementById("c2-hero-greeting");
    const farmEl = document.getElementById("c2-hero-farm");
    if (greetEl) {
      if (greetEl.dataset.loggedIn === "1" && greetEl.dataset.baseName) {
        greetEl.textContent = `${t.heroUserPrefix} ${greetEl.dataset.baseName}! 👋`;
      } else {
        greetEl.textContent = t.heroGuestGreet;
      }
    }
    if (farmEl && farmEl.dataset.loggedIn !== "1") {
      farmEl.textContent = t.heroGuestSub;
    }

    // Sync yellow quick-language pill active state
    const pillTarget = lang === "தமிழ்" ? "Tamil" : (lang === "Tanglish" ? "Tanglish" : (lang === "English" ? "English" : ""));
    document.querySelectorAll(".lang-pill-btn").forEach(b => {
      b.classList.toggle("active", b.dataset.qlang === pillTarget);
    });

    set("nav-diary-label", t.navDiary);
    set("nav-doctor-label", t.navDoctor);
    set("nav-fertilizer-label", t.navFertilizer);
    set("nav-chat-label", t.navChat);
    set("feat-btn-suggest", t.featSuggest);
    set("feat-btn-doctor", t.featDoctor);
    set("feat-btn-diary", t.featDiary);
    set("feat-btn-chat", t.featChat);
    set("demo-mode-btn", t.demoBtn);
    set("diary-title", t.diaryTitle);
    set("doctor-title", t.doctorTitle);
    set("doctor-cam-btn", t.doctorCam);
    set("doctor-gallery-btn", t.doctorGal);
    set("symp-title", t.sympTitle);
    set("lbl-symp-yellow", t.sympYellow);
    set("lbl-symp-spots", t.sympSpots);
    set("lbl-symp-crop", t.sympCrop);
    set("btn-check-symptoms", t.sympBtn);
    set("fert-title", t.fertTitle);
    set("lbl-fert-crop", t.fertCrop);
    set("lbl-fert-acres", t.fertAcres);
    set("lbl-fert-district", t.fertDist);
    set("btn-calc-fert", t.fertBtn);
    set("fert-split-title", t.fertSplit);
    const chatTitleEl = document.querySelector(".chat-title");
    if (chatTitleEl) chatTitleEl.textContent = t.chatTitle;
    const chatInp = document.getElementById("chat-input");
    if (chatInp) chatInp.placeholder = t.chatPh;
  }

  function animateProfitCounters() {
    document.querySelectorAll(".crop-profit-val, [data-countup]").forEach(el => {
      const raw = (el.textContent || "").replace(/[^\d]/g, "");
      const target = parseInt(raw, 10);
      if (!target || target <= 0 || el.dataset.counted) return;
      el.dataset.counted = "1";
      const start = performance.now();
      const dur = 650;
      const step = now => {
        const p = Math.min((now - start) / dur, 1);
        const val = Math.round(target * p);
        el.textContent = "₹" + val.toLocaleString("en-IN");
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    hydrateHeroCard();
    applyExtraLang(localStorage.getItem("uzhavan_lang") || "தமிழ்");
    animateProfitCounters();
  });

  window.applyExtraLang = applyExtraLang;

  window.showToast = showToast;
  window.setQuickLang = setQuickLang;
  window.runDemoMode = runDemoMode;
  window.triggerDoctorCamera = triggerDoctorCamera;
  window.handleDoctorFileSelected = handleDoctorFileSelected;
  window.askChatbotAboutDisease = askChatbotAboutDisease;
})();
