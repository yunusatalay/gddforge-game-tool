// Runs before the page paints, so a light-theme visitor never sees a dark flash.
// Keep in sync with src/lib/theme.ts (same key, same colours).
(function () {
  var t = null;
  try {
    t = localStorage.getItem("gddforge:theme");
  } catch (e) {
    /* storage blocked: fall back to the system setting */
  }
  if (t !== "light" && t !== "dark") {
    t = window.matchMedia && window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
  }
  document.documentElement.dataset.theme = t;
  var meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content", t === "light" ? "#f4f1eb" : "#0d131c");
})();
