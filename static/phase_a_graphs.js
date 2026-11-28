/* Uzhavan AI — Phase A Interactive Graphs (Chart.js) */
(function () {
  let weatherChartInstance = null;
  let priceTrendChartInstance = null;
  let profitBarChartInstance = null;
  let costDonutChartInstance = null;
  let selectedRangeDays = 30;

  function setPriceRangeDays(days, btn) {
    selectedRangeDays = days;
    document.querySelectorAll(".range-toggle-btn").forEach(b => b.classList.remove("active"));
    if (btn) btn.classList.add("active");
    loadPriceTrendGraph();
  }

  function renderWeatherGraph() {
    const canvas = document.getElementById("weatherChart");
    const data = window.UZHAVAN_WEATHER;
    if (!canvas || !data || !data.available || !Array.isArray(data.forecast_7d) || !data.forecast_7d.length) {
      return;
    }
    if (typeof Chart === "undefined") return;
    if (weatherChartInstance) weatherChartInstance.destroy();

    const labels = data.forecast_7d.map(d => d.date_label);
    const temps = data.forecast_7d.map(d => d.temp_c);
    const rains = data.forecast_7d.map(d => d.rain_pct);

    weatherChartInstance = new Chart(canvas, {
      data: {
        labels,
        datasets: [
          {
            type: "line",
            label: "Temp (°C)",
            data: temps,
            borderColor: "#E65100",
            backgroundColor: "rgba(230, 81, 0, 0.15)",
            borderWidth: 2.5,
            tension: 0.3,
            yAxisID: "yTemp",
            pointRadius: 4,
          },
          {
            type: "bar",
            label: "Rain %",
            data: rains,
            backgroundColor: "rgba(25, 118, 210, 0.45)",
            borderColor: "#1976D2",
            borderWidth: 1,
            yAxisID: "yRain",
            borderRadius: 4,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: "index", intersect: false },
        scales: {
          yTemp: { type: "linear", position: "left", title: { display: true, text: "Temp (°C)" } },
          yRain: { type: "linear", position: "right", min: 0, max: 100, grid: { drawOnChartArea: false }, title: { display: true, text: "Rain %" } },
        },
      },
    });
  }

  const todayDividerPlugin = {
    id: "todayDivider",
    afterDatasetsDraw(chart) {
      const idx = chart.config.options._todayIndex;
      if (idx === undefined || idx === null || idx < 0) return;
      const meta = chart.getDatasetMeta(0);
      if (!meta || !meta.data || !meta.data[idx]) return;
      const x = meta.data[idx].x;
      const { top, bottom } = chart.chartArea;
      const ctx = chart.ctx;
      ctx.save();
      ctx.beginPath();
      ctx.setLineDash([5, 4]);
      ctx.strokeStyle = "#374151";
      ctx.lineWidth = 1.5;
      ctx.moveTo(x, top);
      ctx.lineTo(x, bottom);
      ctx.stroke();
      ctx.fillStyle = "#374151";
      ctx.font = "bold 11px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("TODAY", x, top + 12);
      ctx.restore();
    },
  };

  async function loadPriceTrendGraph() {
    const cropSel = document.getElementById("ph-crop-select");
    const mandiSel = document.getElementById("ph-mandi-select");
    const summaryEl = document.getElementById("ph-summary-text");
    const warnEl = document.getElementById("ph-forecast-note");
    const canvas = document.getElementById("priceTrendChart");
    if (!cropSel || !mandiSel || !canvas) return;

    const crop = cropSel.value;
    const mandi = mandiSel.value;
    try {
      const res = await fetch(`/api/price-history?crop=${encodeURIComponent(crop)}&mandi=${encodeURIComponent(mandi)}`);
      const data = await res.json();

      if (!data.available || !data.history || !data.history.length) {
        if (priceTrendChartInstance) {
          priceTrendChartInstance.destroy();
          priceTrendChartInstance = null;
        }
        if (summaryEl) summaryEl.textContent = "No historical price records available for this crop and mandi.";
        if (warnEl) warnEl.textContent = "Not enough data for forecast - Need 7 days history";
        return;
      }

      const hist = (data.history || []).slice(-selectedRangeDays);
      const fc = data.forecast_available ? (data.forecast || []) : [];
      const labels = hist.map(h => h.date_label).concat(fc.map(f => f.date_label));
      const actualSeries = hist.map(h => h.price).concat(fc.map(() => null));
      const forecastSeries = hist.map((h, i) => (i === hist.length - 1 ? h.price : null)).concat(fc.map(f => f.price));

      if (summaryEl) summaryEl.textContent = data.summary ? data.summary.text : "";
      if (warnEl) warnEl.textContent = data.forecast_available ? "" : (data.forecast_note || "Not enough data for forecast - Need 7 days history");

      if (typeof Chart === "undefined") return;
      if (priceTrendChartInstance) priceTrendChartInstance.destroy();

      const datasets = [
        {
          label: "Actual History (₹/kg)",
          data: actualSeries,
          borderColor: "#1565C0",
          backgroundColor: "rgba(21, 101, 192, 0.1)",
          borderWidth: 2.5,
          tension: 0.25,
          pointRadius: 2.5,
        },
      ];
      if (data.forecast_available && fc.length) {
        datasets.push({
          label: "7-Day Forecast (Moving Avg)",
          data: forecastSeries,
          borderColor: "#C62828",
          borderDash: [6, 5],
          borderWidth: 2.5,
          tension: 0.25,
          pointRadius: 3,
        });
      }

      priceTrendChartInstance = new Chart(canvas, {
        type: "line",
        data: { labels, datasets },
        plugins: [todayDividerPlugin],
        options: {
          responsive: true,
          maintainAspectRatio: false,
          _todayIndex: hist.length - 1,
          interaction: { mode: "index", intersect: false },
          scales: {
            y: { title: { display: true, text: "Price (₹/kg)" } },
          },
        },
      });
    } catch (e) {
      if (summaryEl) summaryEl.textContent = "Live Data Not Available - Price History Unavailable";
    }
  }

  function renderProfitBarGraph() {
    const canvas = document.getElementById("profitBarChart");
    const listEl = document.getElementById("profit-bar-breakdown");
    const results = window.UZHAVAN_RESULTS || [];
    if (!canvas || !results.length || typeof Chart === "undefined") return;
    if (profitBarChartInstance) profitBarChartInstance.destroy();

    const labels = results.map(r => r.crop_name);
    const profits = results.map(r => r.profit_per_acre !== undefined ? r.profit_per_acre : Math.round(r.estimated_profit / (r.acreage || 1)));
    const colors = profits.map(p => (p >= 0 ? "#2E7D32" : "#C62828"));

    profitBarChartInstance = new Chart(canvas, {
      type: "bar",
      data: {
        labels,
        datasets: [
          {
            label: "Profit (₹/Acre)",
            data: profits,
            backgroundColor: colors,
            borderRadius: 6,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label(ctx) {
                const r = results[ctx.dataIndex];
                const inc = r.revenue_per_acre !== undefined ? r.revenue_per_acre : Math.round(r.gross_revenue / (r.acreage || 1));
                const cst = r.cost_per_acre || Math.round(r.total_cost / (r.acreage || 1));
                const prf = profits[ctx.dataIndex];
                return `${r.crop_name}: Income ₹${inc.toLocaleString("en-IN")} - Cost ₹${cst.toLocaleString("en-IN")} = Profit ₹${prf.toLocaleString("en-IN")}`;
              },
            },
          },
        },
        scales: {
          y: { title: { display: true, text: "Profit (₹/Acre)" } },
        },
      },
    });

    if (listEl) {
      listEl.innerHTML = results.map((r, i) => {
        const inc = r.revenue_per_acre !== undefined ? r.revenue_per_acre : Math.round(r.gross_revenue / (r.acreage || 1));
        const cst = r.cost_per_acre || Math.round(r.total_cost / (r.acreage || 1));
        const prf = profits[i];
        return `<div><strong>${r.crop_name}:</strong> Income ₹${inc.toLocaleString("en-IN")} - Cost ₹${cst.toLocaleString("en-IN")} = <strong style="color:${prf >= 0 ? '#1B5E20' : '#B71C1C'}">Profit ₹${prf.toLocaleString("en-IN")}</strong></div>`;
      }).join("");
    }
  }

  function renderCostDonutGraph() {
    const canvas = document.getElementById("costDonutChart");
    const sel = document.getElementById("cost-crop-select");
    const detailEl = document.getElementById("cost-donut-details");
    const results = window.UZHAVAN_RESULTS || [];
    if (!canvas || !results.length || typeof Chart === "undefined") return;

    const idx = sel ? parseInt(sel.value || "0", 10) : 0;
    const crop = results[idx] || results[0];
    const cb = crop.cost_breakdown || { seed: 0, fertilizer: 0, labour: 0, other: 0 };
    const values = [cb.seed || 0, cb.fertilizer || 0, cb.labour || 0, cb.other || 0];
    const total = values.reduce((a, b) => a + b, 0) || crop.cost_per_acre || 1;
    const labels = ["Seed", "Fertilizer", "Labour", "Other"];

    if (costDonutChartInstance) costDonutChartInstance.destroy();
    costDonutChartInstance = new Chart(canvas, {
      type: "doughnut",
      data: {
        labels,
        datasets: [
          {
            data: values,
            backgroundColor: ["#2E7D32", "#1976D2", "#F57C00", "#7B1FA2"],
            borderWidth: 2,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        onClick(evt, elements) {
          if (elements.length && detailEl) {
            const i = elements[0].index;
            const pct = ((values[i] / total) * 100).toFixed(1);
            detailEl.innerHTML = `<strong>${crop.crop_name} — ${labels[i]}:</strong> ₹${values[i].toLocaleString("en-IN")} (${pct}% of ₹${total.toLocaleString("en-IN")}/acre) · Source: ${crop.cost_source || "TNAU 2024"}`;
          }
        },
        plugins: {
          tooltip: {
            callbacks: {
              label(ctx) {
                const v = values[ctx.dataIndex];
                const pct = ((v / total) * 100).toFixed(1);
                return `${labels[ctx.dataIndex]}: ₹${v.toLocaleString("en-IN")} (${pct}%)`;
              },
            },
          },
        },
      },
    });

    if (detailEl) {
      detailEl.innerHTML = labels.map((l, i) => {
        const pct = ((values[i] / total) * 100).toFixed(0);
        return `<span><strong>${l}:</strong> ₹${values[i].toLocaleString("en-IN")} (${pct}%)</span>`;
      }).join(" · ") + ` = <strong>Total ₹${total.toLocaleString("en-IN")}/acre</strong> (${crop.cost_source || "TNAU 2024"})`;
    }
  }

  function checkOfflineBanner() {
    const banner = document.getElementById("global-fallback-banner");
    if (banner && navigator.onLine === false) {
      banner.style.display = "block";
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    checkOfflineBanner();
    renderWeatherGraph();
    renderProfitBarGraph();
    renderCostDonutGraph();
    loadPriceTrendGraph();
  });

  window.addEventListener("offline", checkOfflineBanner);
  window.loadPriceTrendGraph = loadPriceTrendGraph;
  window.renderCostDonutGraph = renderCostDonutGraph;
  window.setPriceRangeDays = setPriceRangeDays;
})();
