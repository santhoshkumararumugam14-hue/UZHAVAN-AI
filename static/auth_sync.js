/* KisanMitra AI — Single Source of Truth Auth State & Farm Auto-Fill */
(function () {
  function toggleUserMenu() {
    const menu = document.getElementById("nav-user-dropdown");
    const btn = document.getElementById("nav-user-btn");
    if (!menu) return;
    const open = menu.classList.toggle("open");
    if (btn) btn.setAttribute("aria-expanded", open ? "true" : "false");
  }

  function applyNavbarAuthState(me) {
    const loginBtn = document.getElementById("nav-login-btn");
    const userWrap = document.getElementById("nav-user-menu-wrap");
    const userNameEl = document.getElementById("nav-user-name");
    const greetEl = document.getElementById("c2-hero-greeting");

    if (me && me.authenticated) {
      if (loginBtn) loginBtn.style.display = "none";
      if (userWrap) userWrap.style.display = "inline-block";
      if (userNameEl) userNameEl.textContent = me.farmer_name;
      if (greetEl) {
        greetEl.dataset.loggedIn = "1";
        greetEl.dataset.baseName = me.farmer_name.split(" ")[0];
        if (typeof window.applyExtraLang === "function") {
          window.applyExtraLang(localStorage.getItem("uzhavan_lang") || "தமிழ்");
        }
      }
    } else {
      if (loginBtn) loginBtn.style.display = "inline-flex";
      if (userWrap) userWrap.style.display = "none";
      if (greetEl) {
        greetEl.dataset.loggedIn = "0";
        delete greetEl.dataset.baseName;
      }
    }
  }

  function autoFillFarmerForm(me, profile) {
    const nameEl = document.getElementById("farmer-name");
    if (nameEl && !nameEl.dataset.userEdited) {
      nameEl.value = me.farmer_name || "";
    }

    if (!profile || !profile.farm_profile_available) {
      return;
    }

    const stateSel = document.getElementById("state-select");
    if (stateSel && profile.state && !stateSel.dataset.userEdited) {
      stateSel.value = profile.state;
      if (typeof updateDistricts === "function") {
        updateDistricts(profile.state);
      }
    }

    if (profile.district && typeof selectDistrict === "function") {
      setTimeout(() => selectDistrict(profile.district), 120);
    }

    if (profile.soil) {
      const soilRadio = document.querySelector(`input[name="soilType"][value="${profile.soil}"]`);
      if (soilRadio) soilRadio.checked = true;
    }

    if (profile.water) {
      const waterRadio = document.querySelector(`input[name="waterLevel"][value="${profile.water}"]`);
      if (waterRadio) waterRadio.checked = true;
    }

    if (profile.land_acre) {
      const ls = document.getElementById("land-slider");
      const ln = document.getElementById("land-num");
      const ld = document.getElementById("land-display");
      if (ls) ls.value = profile.land_acre;
      if (ln && !ln.dataset.userEdited) ln.value = profile.land_acre;
      if (ld) ld.textContent = profile.land_acre;
    }

    if (profile.budget) {
      const bs = document.getElementById("budget-slider");
      const bn = document.getElementById("budget-input");
      const bd = document.getElementById("budget-display");
      if (bs) bs.value = profile.budget;
      if (bn && !bn.dataset.userEdited) bn.value = profile.budget;
      if (bd) bd.textContent = Number(profile.budget).toLocaleString("en-IN");
    }

    const farmEl = document.getElementById("c2-hero-farm");
    if (farmEl && profile.district) {
      farmEl.dataset.loggedIn = "1";
      farmEl.textContent = `🌾 ${profile.district} · ${profile.land_acre || 2.5} Acre · ${profile.soil || "Clay"} Soil`;
    }
  }

  async function syncAuthState() {
    try {
      const res = await fetch("/api/auth/me", { credentials: "include", cache: "no-store" });
      if (!res.ok) return;
      const me = await res.json();
      applyNavbarAuthState(me);

      if (me.authenticated) {
        const pRes = await fetch("/api/farm-profile", { credentials: "include", cache: "no-store" });
        if (pRes.ok) {
          const pData = await pRes.json();
          autoFillFarmerForm(me, pData.profile);
        } else {
          autoFillFarmerForm(me, null);
        }
      }
    } catch (e) { /* ignore */ }
  }

  document.addEventListener("DOMContentLoaded", () => {
    const nameEl = document.getElementById("farmer-name");
    if (nameEl) {
      nameEl.addEventListener("input", () => {
        nameEl.dataset.userEdited = "1";
      });
    }
    document.addEventListener("click", (e) => {
      const wrap = document.getElementById("nav-user-menu-wrap");
      const menu = document.getElementById("nav-user-dropdown");
      if (wrap && menu && !wrap.contains(e.target)) {
        menu.classList.remove("open");
      }
    });
    syncAuthState();
  });

  window.toggleUserMenu = toggleUserMenu;
  window.syncAuthState = syncAuthState;
})();
