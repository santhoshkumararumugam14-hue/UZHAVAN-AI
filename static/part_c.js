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
    document.querySelectorAll(".lang-pill-btn").forEach(b => {
      b.classList.toggle("active", b.dataset.qlang === mode);
    });
    if (mode === "Tamil" && typeof setLang === "function") {
      setLang("தமிழ்");
    } else if (mode === "English" && typeof setLang === "function") {
      setLang("English");
    } else if (mode === "Tanglish" && typeof setLang === "function") {
      setLang("English");
      const heroSub = document.getElementById("c2-hero-greeting");
      if (heroSub && heroSub.dataset.baseName) {
        heroSub.textContent = `Vanakkam ${heroSub.dataset.baseName}! 👋`;
      }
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

  document.addEventListener("DOMContentLoaded", () => {
    hydrateHeroCard();
  });

  window.showToast = showToast;
  window.setQuickLang = setQuickLang;
  window.runDemoMode = runDemoMode;
  window.triggerDoctorCamera = triggerDoctorCamera;
  window.handleDoctorFileSelected = handleDoctorFileSelected;
  window.askChatbotAboutDisease = askChatbotAboutDisease;
})();
