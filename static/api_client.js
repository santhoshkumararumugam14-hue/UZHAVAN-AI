/* Uzhavan AI — Backend URL Resolver (uses NEXT_PUBLIC_BACKEND_URL when hosted separately) */
(function () {
  const base = (window.NEXT_PUBLIC_BACKEND_URL || "").replace(/\/+$/, "");
  window.UZHAVAN_API_BASE = base;

  const origFetch = window.fetch.bind(window);
  window.fetch = function (input, init) {
    if (base && typeof input === "string" && input.startsWith("/")) {
      const nextInit = Object.assign({ credentials: "include" }, init || {});
      return origFetch(base + input, nextInit);
    }
    return origFetch(input, init);
  };

  document.addEventListener("DOMContentLoaded", () => {
    if (!base) return;
    document.querySelectorAll('form[action^="/"]').forEach(f => {
      const act = f.getAttribute("action");
      if (act && act.startsWith("/")) {
        f.setAttribute("action", base + act);
      }
    });
  });
})();
