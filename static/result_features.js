/**
 * Uzhavan AI — Interactive Result Features (static/result_features.js)
 * 1. Profit Slider ("What-if Price Simulation")
 * 2. Compare Mode ("Crop VS Crop")
 * 3. Multilingual Story Timeline labels (all 6 languages)
 */

(function () {
  const RT = {
    "தமிழ்": {
      simTitle: "விலை மாற்ற உருவகப்படுத்துதல் (What-if Price Simulation)",
      simCurrPrice: "தேர்ந்தெடுத்த விலை:",
      simRefPrice: "அடிப்படை விலை:",
      simRev: "எதிர்பார்க்கப்படும் வருவாய்:",
      simProf: "நிகர லாபம்:",
      simDiff: "மாற்றம்:",
      simDisclaimer: "இது திட்டமிடல் உருவகப்படுத்துதல் மட்டுமே. எதிர்கால சந்தை விலைகள் மாறலாம்.",
      cmpBtn: "⚖️ ஒப்பிடு",
      cmpSelected: "✓ தேர்ந்தெடுக்கப்பட்டது",
      cmpTitle: "பயிர் ஒப்பீடு (Crop VS Crop)",
      cmpClose: "மூடு",
      cmpBestFit: "உங்கள் பண்ணைக்கு சிறந்தது",
      cmpBestExplain: "{name} (மதிப்பெண் {s1}/10 vs {s2}/10) உங்கள் மண், நீர், பட்ஜெட் மற்றும் சந்தை நிலைக்கு சிறப்பாகப் பொருந்துகிறது.",
      cmpAskBtn: "💬 ஒப்பீடு பற்றி உழவனிடம் கேளுங்கள்",
      cmpMissing: "Comparison Data Not Available",
      tlSowing: "🌱 விதைப்பு காலம்",
      tlGrowth: "🌿 வளர்ச்சி காலம்",
      tlHarvest: "🌾 அறுவடை காலம்",
      tlCurrent: "தற்போதைய நிலை: விதைப்பு தொடக்கம்",
      tlUnavailable: "Crop Journey Data Not Available"
    },
    "English": {
      simTitle: "What-if Price Simulation",
      simCurrPrice: "Selected Price:",
      simRefPrice: "Reference Price:",
      simRev: "Simulated Revenue:",
      simProf: "Simulated Profit:",
      simDiff: "Difference:",
      simDisclaimer: "This is a planning simulation. Actual future market prices may differ.",
      cmpBtn: "⚖️ Compare",
      cmpSelected: "✓ Selected",
      cmpTitle: "Crop Comparison (Crop VS Crop)",
      cmpClose: "Close",
      cmpBestFit: "Best Fit for Your Farm",
      cmpBestExplain: "{name} ranks higher (Final Score {s1}/10 vs {s2}/10) for your selected soil, water level, budget, and current available market signals.",
      cmpAskBtn: "💬 Ask Uzhavan About This Comparison",
      cmpMissing: "Comparison Data Not Available",
      tlSowing: "🌱 Sowing Window",
      tlGrowth: "🌿 Crop Growth Period",
      tlHarvest: "🌾 Estimated Harvest Window",
      tlCurrent: "Current Position: Active Sowing Window",
      tlUnavailable: "Crop Journey Data Not Available"
    },
    "हिन्दी": {
      simTitle: "मूल्य परिवर्तन सिमुलेशन (What-if Price Simulation)",
      simCurrPrice: "चयनित भाव:",
      simRefPrice: "संदर्भ भाव:",
      simRev: "अनुमानित आय:",
      simProf: "अनुमानित मुनाफा:",
      simDiff: "अंतर:",
      simDisclaimer: "यह केवल एक योजना सिमुलेशन है। भविष्य के वास्तविक मंडी भाव भिन्न हो सकते हैं।",
      cmpBtn: "⚖️ तुलना करें",
      cmpSelected: "✓ चयनित",
      cmpTitle: "फसल तुलना (Crop VS Crop)",
      cmpClose: "बंद करें",
      cmpBestFit: "आपके खेत के लिए सर्वोत्तम",
      cmpBestExplain: "{name} (अंक {s1}/10 बनाम {s2}/10) आपकी मिट्टी, पानी, बजट और बाजार संकेतों के लिए बेहतर है।",
      cmpAskBtn: "💬 उझवन से इस तुलना के बारे में पूछें",
      cmpMissing: "Comparison Data Not Available",
      tlSowing: "🌱 बुवाई समय",
      tlGrowth: "🌿 फसल अवधि",
      tlHarvest: "🌾 अनुमानित कटाई",
      tlCurrent: "वर्तमान स्थिति: बुवाई समय सक्रिय",
      tlUnavailable: "Crop Journey Data Not Available"
    },
    "తెలుగు": {
      simTitle: "ధర మార్పు అనుకరణ (What-if Price Simulation)",
      simCurrPrice: "ఎంచుకున్న ధర:",
      simRefPrice: "ప్రామాణిక ధర:",
      simRev: "అంచనా ఆదాయం:",
      simProf: "అంచనా లాభం:",
      simDiff: "తేడా:",
      simDisclaimer: "ఇది ప్రణాళికా అనుకరణ మాత్రమే. భవిష్యత్ మార్కెట్ ధరలు మారవచ్చు.",
      cmpBtn: "⚖️ పోల్చండి",
      cmpSelected: "✓ ఎంచుకోబడింది",
      cmpTitle: "పంట పోలిక (Crop VS Crop)",
      cmpClose: "మూసివేయండి",
      cmpBestFit: "మీ పొలానికి ఉత్తమ ఎంపిక",
      cmpBestExplain: "{name} (స్కోర్ {s1}/10 vs {s2}/10) మీ నేల, నీరు, బడ్జెట్ మరియు మార్కెట్ సంకేతాలకు బాగా సరిపోతుంది.",
      cmpAskBtn: "💬 ఈ పోలిక గురించి ఉళవన్‌ను అడగండి",
      cmpMissing: "Comparison Data Not Available",
      tlSowing: "🌱 విత్తే సమయం",
      tlGrowth: "🌿 పంట కాలం",
      tlHarvest: "🌾 కోత సమయం",
      tlCurrent: "ప్రస్తుత స్థితి: విత్తే సమయం ప్రారంభం",
      tlUnavailable: "Crop Journey Data Not Available"
    },
    "മലയാളം": {
      simTitle: "വില വ്യതിയാന സിമുലേഷൻ (What-if Price Simulation)",
      simCurrPrice: "തിരഞ്ഞെടുത്ത വില:",
      simRefPrice: "അടിസ്ഥാന വില:",
      simRev: "പ്രതീക്ഷിക്കുന്ന വരുമാനം:",
      simProf: "പ്രതീക്ഷിക്കുന്ന ലാഭം:",
      simDiff: "വ്യത്യാസം:",
      simDisclaimer: "ഇത് ഒരു ആസൂത്രണ സിമുലേഷൻ മാത്രമാണ്. ഭാവിയിലെ വിപണി വില വ്യത്യാസപ്പെടാം.",
      cmpBtn: "⚖️ താരതമ്യം ചെയ്യുക",
      cmpSelected: "✓ തിരഞ്ഞെടുത്തു",
      cmpTitle: "വിള താരതമ്യം (Crop VS Crop)",
      cmpClose: "അടയ്ക്കുക",
      cmpBestFit: "നിങ്ങളുടെ കൃഷിയിടത്തിന് ഏറ്റവും അനുയോജ്യം",
      cmpBestExplain: "{name} (സ്കോർ {s1}/10 vs {s2}/10) നിങ്ങളുടെ മണ്ണ്, ജലം, ബജറ്റ് എന്നിവയ്ക്ക് കൂടുതൽ അനുയോജ്യമാണ്.",
      cmpAskBtn: "💬 ഈ താരതമ്യത്തെക്കുറിച്ച് ഉഴവനോട് ചോദിക്കുക",
      cmpMissing: "Comparison Data Not Available",
      tlSowing: "🌱 വിതയ്ക്കേണ്ട സമയം",
      tlGrowth: "🌿 വളർച്ചാ കാലയളവ്",
      tlHarvest: "🌾 വിളവെടുപ്പ് സമയം",
      tlCurrent: "നിലവിലെ ഘട്ടം: വിതയ്ക്കൽ സമയം",
      tlUnavailable: "Crop Journey Data Not Available"
    },
    "ಕನ್ನಡ": {
      simTitle: "ಬೆಲೆ ಬದಲಾವಣೆ ಸಿಮ್ಯುಲೇಶನ್ (What-if Price Simulation)",
      simCurrPrice: "ಆಯ್ದ ಬೆಲೆ:",
      simRefPrice: "ಮೂಲ ಬೆಲೆ:",
      simRev: "ಅಂದಾಜು ಆದಾಯ:",
      simProf: "ಅಂದಾಜು ಲಾಭ:",
      simDiff: "ವ್ಯತ್ಯಾಸ:",
      simDisclaimer: "ಇದು ಯೋಜನಾ ಸಿಮ್ಯುಲೇಶನ್ ಮಾತ್ರ. ಭವಿಷ್ಯದ ಮಾರುಕಟ್ಟೆ ಬೆಲೆಗಳು ಬದಲಾಗಬಹುದು.",
      cmpBtn: "⚖️ ಹೋಲಿಸಿ",
      cmpSelected: "✓ ಆಯ್ಕೆಯಾಗಿದೆ",
      cmpTitle: "ಬೆಳೆ ಹೋಲಿಕೆ (Crop VS Crop)",
      cmpClose: "ಮುಚ್ಚಿ",
      cmpBestFit: "ನಿಮ್ಮ ಜಮೀನಿಗೆ ಉತ್ತಮ ಆಯ್ಕೆ",
      cmpBestExplain: "{name} (ಅಂಕ {s1}/10 vs {s2}/10) ನಿಮ್ಮ ಮಣ್ಣು, ನೀರು, ಬಜೆಟ್ ಮತ್ತು ಮಾರುಕಟ್ಟೆ ಸಂಕೇತಗಳಿಗೆ ಸೂಕ್ತವಾಗಿದೆ.",
      cmpAskBtn: "💬 ಈ ಹೋಲಿಕೆಯ ಬಗ್ಗೆ ಉಳವನ್ ಬಳಿ ಕೇಳಿ",
      cmpMissing: "Comparison Data Not Available",
      tlSowing: "🌱 ಬಿತ್ತನೆ ಅವಧಿ",
      tlGrowth: "🌿 ಬೆಳೆ ಅವಧಿ",
      tlHarvest: "🌾 ಕೊಯ್ಲು ಅವಧಿ",
      tlCurrent: "ಪ್ರಸ್ತುತ ಹಂತ: ಬಿತ್ತನೆ ಅವಧಿ",
      tlUnavailable: "Crop Journey Data Not Available"
    }
  };

  function getLangPack() {
    const lang = localStorage.getItem("uzhavan_lang") || "English";
    return RT[lang] || RT["English"];
  }

  function fmtINR(n) {
    return "₹" + Math.round(n).toLocaleString("en-IN");
  }

  // --- 1. Profit Slider ---
  window.updateProfitSim = function (sliderEl) {
    const idx = sliderEl.getAttribute("data-idx");
    const totalYield = parseFloat(sliderEl.getAttribute("data-yield-total") || "0");
    const cost = parseFloat(sliderEl.getAttribute("data-cost") || "0");
    const refProfit = parseFloat(sliderEl.getAttribute("data-ref-profit") || "0");
    const price = parseFloat(sliderEl.value || "0");

    const simRev = totalYield * price;
    const simProfit = simRev - cost;
    const diff = simProfit - refProfit;

    const elPrice = document.getElementById("sim-price-val-" + idx);
    const elRev = document.getElementById("sim-rev-val-" + idx);
    const elProf = document.getElementById("sim-prof-val-" + idx);
    const elDiff = document.getElementById("sim-diff-val-" + idx);

    if (elPrice) elPrice.textContent = "₹" + price.toFixed(2) + " / kg";
    if (elRev) elRev.textContent = fmtINR(simRev);
    if (elProf) elProf.textContent = fmtINR(simProfit);
    if (elDiff) {
      const sign = diff >= 0 ? "+" : "-";
      elDiff.textContent = sign + fmtINR(Math.abs(diff));
      elDiff.style.color = diff >= 0 ? "var(--green)" : "var(--red)";
    }
  };

  // --- 2. Compare Mode ---
  const selectedIndices = [];

  window.toggleCompareCrop = function (idx) {
    const pos = selectedIndices.indexOf(idx);
    if (pos >= 0) {
      selectedIndices.splice(pos, 1);
    } else {
      if (selectedIndices.length >= 2) {
        selectedIndices.shift();
      }
      selectedIndices.push(idx);
    }
    syncCompareButtons();
    renderComparePanel();
  };

  window.closeComparePanel = function () {
    selectedIndices.length = 0;
    syncCompareButtons();
    const panel = document.getElementById("compare-panel");
    if (panel) panel.style.display = "none";
  };

  function syncCompareButtons() {
    const t = getLangPack();
    document.querySelectorAll(".compare-toggle-btn").forEach(btn => {
      const idx = parseInt(btn.getAttribute("data-idx"), 10);
      const isSel = selectedIndices.includes(idx);
      btn.classList.toggle("active", isSel);
      btn.textContent = isSel ? t.cmpSelected : t.cmpBtn;
    });
  }

  function renderComparePanel() {
    const panel = document.getElementById("compare-panel");
    if (!panel) return;
    if (selectedIndices.length < 2) {
      panel.style.display = "none";
      return;
    }

    const crops = window.UZHAVAN_RESULTS || [];
    const a = crops[selectedIndices[0]];
    const b = crops[selectedIndices[1]];
    const t = getLangPack();

    if (!a || !b || a.estimated_profit == null || b.estimated_profit == null) {
      panel.style.display = "block";
      panel.innerHTML = "";
      const h = document.createElement("h3");
      h.textContent = t.cmpMissing;
      panel.appendChild(h);
      return;
    }

    const best = a.final_score >= b.final_score ? a : b;
    const other = best === a ? b : a;
    const explainText = t.cmpBestExplain
      .replace("{name}", best.crop_name)
      .replace("{s1}", best.final_score)
      .replace("{s2}", other.final_score);

    const rows = [
      ["Expected Profit", fmtINR(a.estimated_profit), fmtINR(b.estimated_profit), a.estimated_profit >= b.estimated_profit ? "a" : "b"],
      ["Cultivation Cost", fmtINR(a.total_cost), fmtINR(b.total_cost), a.total_cost <= b.total_cost ? "a" : "b"],
      ["Expected Yield", Math.round(a.yield_per_acre * a.acreage).toLocaleString("en-IN") + " kg", Math.round(b.yield_per_acre * b.acreage).toLocaleString("en-IN") + " kg", (a.yield_per_acre * a.acreage) >= (b.yield_per_acre * b.acreage) ? "a" : "b"],
      ["Crop Duration", a.duration_days + " Days", b.duration_days + " Days", a.duration_days <= b.duration_days ? "a" : "b"],
      ["Sowing Window", a.sowing_window, b.sowing_window, ""],
      ["Harvest Window", a.harvest_window, b.harvest_window, ""],
      ["Water Requirement", a.water_need, b.water_need, a.water_score >= b.water_score ? "a" : "b"],
      ["Soil Compatibility", a.soil_score + "/10", b.soil_score + "/10", a.soil_score >= b.soil_score ? "a" : "b"],
      ["Climate Risk", a.climate_risk, b.climate_risk, ""],
      ["Festival Demand", a.demand_badge + " (" + a.demand_score + "/10)", b.demand_badge + " (" + b.demand_score + "/10)", a.demand_score >= b.demand_score ? "a" : "b"],
      ["Price Source", a.price_label + " — " + a.price_source, b.price_label + " — " + b.price_source, ""],
    ];

    panel.style.display = "block";
    panel.innerHTML = "";

    // Header
    const hdr = document.createElement("div");
    hdr.className = "cmp-header";
    const title = document.createElement("h3");
    title.textContent = "⚖️ " + a.crop_name + "  VS  " + b.crop_name;
    const closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.className = "lang-btn";
    closeBtn.textContent = t.cmpClose;
    closeBtn.addEventListener("click", window.closeComparePanel);
    hdr.appendChild(title);
    hdr.appendChild(closeBtn);
    panel.appendChild(hdr);

    // Rows
    const grid = document.createElement("div");
    grid.className = "cmp-rows";
    rows.forEach(([label, valA, valB, strong]) => {
      const rowEl = document.createElement("div");
      rowEl.className = "cmp-row";

      const lblEl = document.createElement("div");
      lblEl.className = "cmp-row-label";
      lblEl.textContent = label;

      const cols = document.createElement("div");
      cols.className = "cmp-row-cols";

      const colA = document.createElement("div");
      colA.className = "cmp-cell" + (strong === "a" ? " cmp-strong" : "");
      colA.textContent = a.crop_name + ": " + valA;

      const vs = document.createElement("div");
      vs.className = "cmp-vs";
      vs.textContent = "VS";

      const colB = document.createElement("div");
      colB.className = "cmp-cell" + (strong === "b" ? " cmp-strong" : "");
      colB.textContent = b.crop_name + ": " + valB;

      cols.appendChild(colA);
      cols.appendChild(vs);
      cols.appendChild(colB);
      rowEl.appendChild(lblEl);
      rowEl.appendChild(cols);
      grid.appendChild(rowEl);
    });
    panel.appendChild(grid);

    // Best Fit for Your Farm
    const bestBox = document.createElement("div");
    bestBox.className = "cmp-best-box";
    const bestTitle = document.createElement("strong");
    bestTitle.textContent = "🌾 " + t.cmpBestFit + ": " + best.crop_name;
    const bestP = document.createElement("p");
    bestP.textContent = explainText;
    const askBtn = document.createElement("button");
    askBtn.type = "button";
    askBtn.className = "unavailable-btn";
    askBtn.style.marginTop = "8px";
    askBtn.textContent = t.cmpAskBtn;
    askBtn.addEventListener("click", () => {
      if (typeof window.toggleChatPanel === "function") {
        const chatPanel = document.getElementById("chat-panel");
        if (chatPanel && !chatPanel.classList.contains("open")) {
          window.toggleChatPanel();
        }
        if (typeof window.sendQuickChip === "function") {
          window.sendQuickChip("Compare " + a.crop_name + " and " + b.crop_name);
        }
      }
    });
    bestBox.appendChild(bestTitle);
    bestBox.appendChild(bestP);
    bestBox.appendChild(askBtn);
    panel.appendChild(bestBox);

    panel.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  // --- 3. Apply 6-Language Labels on Load ---
  document.addEventListener("DOMContentLoaded", () => {
    const t = getLangPack();
    document.querySelectorAll("[data-rt]").forEach(el => {
      const key = el.getAttribute("data-rt");
      if (t[key]) el.textContent = t[key];
    });
    syncCompareButtons();
  });
})();
