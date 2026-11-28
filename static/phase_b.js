/* Uzhavan AI — Phase B Frontend (My Farm Diary, Disease Doctor, Fertilizer Calculator, Price Alert) */
(function () {
  let fertDonutInstance = null;
  let lastDiseaseResult = null;

  async function loadPriceAlertsAndProfile() {
    try {
      const res = await fetch("/api/farm-profile");
      const data = await res.json();
      const profile = data.profile || {};
      const alerts = data.alerts || [];

      const banner = document.getElementById("price-alert-banner");
      if (banner) {
        if (alerts.length > 0) {
          banner.style.display = "block";
          banner.innerHTML = `🔔 <strong>Price Alert:</strong> ${alerts[0].message}`;
        } else {
          banner.style.display = "none";
        }
      }

      const fertCrop = document.getElementById("fert-crop-select");
      const fertAcres = document.getElementById("fert-acres-input");
      const fertDist = document.getElementById("fert-district-input");
      if (fertAcres && profile.land_acre && !fertAcres.dataset.userEdited) {
        fertAcres.value = profile.land_acre;
      }
      if (fertDist && profile.district && !fertDist.dataset.userEdited) {
        fertDist.value = profile.district;
      }
      if (fertCrop && profile.crop && !fertCrop.dataset.userEdited) {
        const opt = Array.from(fertCrop.options).find(o => o.value === profile.crop);
        if (opt) fertCrop.value = profile.crop;
      }
    } catch (e) { /* ignore */ }
  }

  async function loadFarmDiary() {
    const wrap = document.getElementById("diary-tasks-wrap");
    const progText = document.getElementById("diary-progress-text");
    const progFill = document.getElementById("diary-progress-fill");
    const metaEl = document.getElementById("diary-farm-meta");
    if (!wrap) return;

    try {
      const res = await fetch("/api/diary", { credentials: "include", cache: "no-store" });
      if (res.status === 401) {
        wrap.innerHTML = `<div class="unavailable-state"><div class="unavailable-icon">🔒</div><h3 class="unavailable-title">Login Required</h3><p class="unavailable-text">Please login to view and save your personal Farm Diary.</p><a href="/login?next=/" class="unavailable-btn" style="text-decoration:none;display:inline-flex;align-items:center;">🔑 Login</a></div>`;
        return;
      }
      const data = await res.json();
      const diary = data.diary || {};
      const profile = data.profile || {};

      if (metaEl) {
        metaEl.textContent = profile.logged_in
          ? `Farm: ${profile.district} · ${profile.soil} Soil · ${profile.land_acre} Acres (${profile.phone})`
          : `Guest Farm Preview (${profile.district} · ${profile.land_acre} Acres) — Login to sync across devices`;
      }

      const pct = diary.progress_pct || 0;
      const circumference = 2 * Math.PI * 30;
      const offset = circumference - (pct / 100) * circumference;
      if (progText) {
        progText.innerHTML = `
          <div class="diary-ring-header">
            <svg class="diary-ring-svg" viewBox="0 0 76 76" aria-hidden="true">
              <circle cx="38" cy="38" r="30" fill="none" stroke="#E2E8F0" stroke-width="8"></circle>
              <circle cx="38" cy="38" r="30" fill="none" stroke="#1A7F37" stroke-width="8" stroke-linecap="round"
                stroke-dasharray="${circumference}" stroke-dashoffset="${offset}" transform="rotate(-90 38 38)"></circle>
              <text x="38" y="42" text-anchor="middle" font-size="14" font-weight="800" fill="#1A7F37">${pct}%</text>
            </svg>
            <div>
              <div>Crop ${pct}% Complete (${diary.done_count || 0}/${diary.total || 0} Tasks Done)</div>
              <div style="font-size:0.82rem; color:#64748B;">${(diary.total || 0) - (diary.done_count || 0)} Tasks Remaining</div>
            </div>
          </div>
        `;
      }
      if (progFill) progFill.style.width = `${pct}%`;

      const tasks = diary.tasks || [];
      if (!tasks.length) {
        wrap.innerHTML = `<div class="unavailable-state"><div class="unavailable-icon">📒</div><h3 class="unavailable-title">No Diary Yet - Get Recommendation First</h3><p class="unavailable-text">Submit a crop recommendation on Home to auto-generate your Sow-to-Harvest Farm Diary.</p></div>`;
        return;
      }

      let foundFirstPending = false;
      wrap.innerHTML = `<div class="diary-timeline-list">` + tasks.map(t => {
        let stateCls = "future";
        if (t.done) {
          stateCls = "done";
        } else if (!foundFirstPending) {
          stateCls = "today";
          foundFirstPending = true;
        }
        return `
        <div class="diary-timeline-node ${stateCls}">
          <span class="diary-timeline-dot" aria-hidden="true"></span>
          <label class="diary-task-item ${t.done ? "done" : ""}">
            <input type="checkbox" ${t.done ? "checked" : ""} onchange="toggleDiaryTask(${t.id}, this.checked)">
            <div class="diary-task-body">
              <div class="diary-task-title">Day ${t.day_num} — ${t.title}</div>
              <div class="diary-task-meta">${t.crop_name} · ${t.task_date} · ${t.district}</div>
            </div>
            <span class="diary-badge">${t.done ? "✅ Done" : (stateCls === "today" ? "🟡 Today" : "Pending")}</span>
          </label>
        </div>
      `;
      }).join("") + `</div>`;
    } catch (e) {
      wrap.innerHTML = `<div style="padding:16px;">Unable to load farm diary.</div>`;
    }
  }

  async function toggleDiaryTask(taskId, done) {
    try {
      await fetch("/api/diary/toggle", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ task_id: taskId, done }),
      });
      if (done && typeof showToast === "function") showToast("Diary Saved ✅");
      await loadFarmDiary();
    } catch (e) { /* ignore */ }
  }

  async function analyzeLeafPhoto() {
    const fileInput = document.getElementById("disease-photo-input");
    const statusEl = document.getElementById("doctor-status-msg");
    const resultCard = document.getElementById("doctor-result-card");
    const symptomBox = document.getElementById("symptom-checker-box");
    if (!fileInput || !fileInput.files || !fileInput.files.length) {
      if (statusEl) statusEl.textContent = "Please choose or capture a leaf photo first.";
      return;
    }

    if (statusEl) {
      statusEl.innerHTML = `<div class="skeleton-shimmer" style="display:flex;align-items:center;justify-content:center;font-weight:800;color:#1A7F37;">Doctor Checking... 🩺</div>`;
    }
    const fd = new FormData();
    fd.append("photo", fileInput.files[0]);

    try {
      const [res] = await Promise.all([
        fetch("/api/disease-doctor/analyze", { method: "POST", body: fd }),
        new Promise(r => setTimeout(r, 1200)),
      ]);
      const data = await res.json();
      if (!data.available) {
        if (statusEl) {
          statusEl.innerHTML = `<span class="doctor-fallback-badge">⚠️ ${data.error || "Live Data Not Available - Try Symptom Checker"}</span>`;
        }
        if (symptomBox) symptomBox.style.display = "block";
        if (resultCard) resultCard.style.display = "none";
        return;
      }
      if (statusEl) statusEl.textContent = "";
      renderDiseaseResult(data);
    } catch (e) {
      if (statusEl) statusEl.innerHTML = `<span class="doctor-fallback-badge">⚠️ Live Data Not Available - Try Symptom Checker</span>`;
      if (symptomBox) symptomBox.style.display = "block";
    }
  }

  async function runSymptomChecker() {
    const yellowEl = document.getElementById("symp-yellow");
    const spotsEl = document.getElementById("symp-spots");
    const cropEl = document.getElementById("symp-crop");
    const statusEl = document.getElementById("doctor-status-msg");
    try {
      const res = await fetch("/api/disease-doctor/symptoms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          yellow_leaf: yellowEl ? yellowEl.value === "yes" : true,
          spots: spotsEl ? spotsEl.value === "yes" : false,
          crop_hint: cropEl ? cropEl.value : "",
        }),
      });
      const data = await res.json();
      if (statusEl) statusEl.textContent = "";
      renderDiseaseResult(data);
    } catch (e) { /* ignore */ }
  }

  function renderDiseaseResult(d) {
    lastDiseaseResult = d;
    const card = document.getElementById("doctor-result-card");
    if (!card) return;
    const conf = d.confidence_pct || 82;
    card.style.display = "block";
    card.innerHTML = `
      <div class="doctor-res-header">
        <div>
          <h3 style="margin:0;">🦠 ${d.disease_name}</h3>
          <div class="doctor-tamil-name">${d.tamil_name || ""}</div>
        </div>
        <span class="timeline-pill">${conf}% Confidence</span>
      </div>
      <div class="doctor-conf-bar"><div class="doctor-conf-fill" style="width:${conf}%;"></div></div>
      <div class="doctor-solution-box">
        <strong>Tamil Solution:</strong> ${d.solution_tamil || "-"}
      </div>
      <div class="doctor-res-grid">
        <div><strong>Dosage:</strong> ${d.dosage || "-"}</div>
        <div><strong>Estimated Cost:</strong> ₹${d.cost_inr || 400}</div>
        <div><strong>Where to Buy:</strong> ${d.shop || "Local TANFED / PACS Agro Centre"}</div>
        <div><strong>Prevention:</strong> ${d.prevention || "-"}</div>
        <div><strong>Source:</strong> ${d.source || "TNAU"}</div>
      </div>
      <div style="margin-top:14px; display:flex; flex-wrap:wrap; gap:8px;">
        <button type="button" class="btn-submit" style="width:auto; padding:10px 16px;" onclick="addDiseaseToDiary()">
          📒 Add to Diary
        </button>
        <button type="button" class="btn-submit" style="width:auto; padding:10px 16px; background:#1565C0;" onclick="if(typeof askChatbotAboutDisease==='function') askChatbotAboutDisease('${(d.disease_name || '').replace(/'/g, '')}')">
          💬 Ask Chatbot about this disease
        </button>
        <button type="button" class="doctor-gallery-btn" onclick="document.getElementById('doctor-result-card').style.display='none'; document.getElementById('disease-photo-input').value='';">
          🔄 Try Another Photo
        </button>
      </div>
      <div id="doctor-diary-msg" style="margin-top:8px; font-weight:700; color:#1B5E20;"></div>
    `;
  }

  async function addDiseaseToDiary() {
    if (!lastDiseaseResult) return;
    const msgEl = document.getElementById("doctor-diary-msg");
    try {
      await fetch("/api/diary/add", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          crop_name: lastDiseaseResult.crop || "Crop",
          title: lastDiseaseResult.spray_task || `Spray treatment for ${lastDiseaseResult.disease_name}`,
          day_num: 30,
        }),
      });
      if (msgEl) msgEl.textContent = "✅ Added to My Farm Diary!";
    } catch (e) { /* ignore */ }
  }

  async function calculateFertilizerUI() {
    const crop = document.getElementById("fert-crop-select")?.value || "Black Gram";
    const acres = document.getElementById("fert-acres-input")?.value || "2.5";
    const district = document.getElementById("fert-district-input")?.value || "Chengalpattu";
    const tableWrap = document.getElementById("fert-table-wrap");
    const canvas = document.getElementById("fertDonutChart");
    if (!tableWrap) return;

    try {
      const res = await fetch(`/api/fertilizer?crop=${encodeURIComponent(crop)}&acres=${encodeURIComponent(acres)}&district=${encodeURIComponent(district)}`);
      const d = await res.json();
      tableWrap.innerHTML = `
        <table class="tn-dist-table">
          <thead>
            <tr><th>Fertilizer (TNAU 2024)</th><th>Quantity (${d.acres} Acres)</th><th>Est. Cost</th></tr>
          </thead>
          <tbody>
            <tr><td><strong>Urea</strong></td><td>${d.urea_kg} kg</td><td>₹${d.urea_cost.toLocaleString("en-IN")}</td></tr>
            <tr><td><strong>DAP</strong></td><td>${d.dap_kg} kg</td><td>₹${d.dap_cost.toLocaleString("en-IN")}</td></tr>
            <tr><td><strong>Potash (MOP)</strong></td><td>${d.mop_kg} kg</td><td>₹${d.mop_cost.toLocaleString("en-IN")}</td></tr>
            <tr><td><strong>Total Fertilizer Cost</strong></td><td>-</td><td><strong>₹${d.total_cost.toLocaleString("en-IN")}</strong></td></tr>
          </tbody>
        </table>
        <div class="graph-summary-line">🏪 <strong>Where to Buy:</strong> ${d.shop} (Source: ${d.source})</div>
      `;

      if (canvas && typeof Chart !== "undefined") {
        if (fertDonutInstance) fertDonutInstance.destroy();
        fertDonutInstance = new Chart(canvas, {
          type: "doughnut",
          data: {
            labels: ["Urea", "DAP", "Potash (MOP)"],
            datasets: [{
              data: [d.urea_cost, d.dap_cost, d.mop_cost],
              backgroundColor: ["#2E7D32", "#1976D2", "#F57C00"],
              borderWidth: 2,
            }],
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
          },
        });
      }
    } catch (e) {
      tableWrap.innerHTML = `<div style="padding:12px;">Unable to calculate fertilizer.</div>`;
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    loadPriceAlertsAndProfile();
  });

  window.loadFarmDiary = loadFarmDiary;
  window.toggleDiaryTask = toggleDiaryTask;
  window.analyzeLeafPhoto = analyzeLeafPhoto;
  window.runSymptomChecker = runSymptomChecker;
  window.addDiseaseToDiary = addDiseaseToDiary;
  window.calculateFertilizerUI = calculateFertilizerUI;
})();
