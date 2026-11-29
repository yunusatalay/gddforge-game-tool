import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "@fontsource-variable/figtree";
import "@fontsource-variable/instrument-sans";
import "./index.css";

/**
 * A meta CSP can't forbid framing (frame-ancestors), and static hosts such as
 * GitHub Pages don't let us send the header. So the app refuses to run inside
 * another site's frame, where clicks could be hijacked; it offers a link instead.
 */
function framedByAnotherSite(): boolean {
  try {
    return window.top !== window.self && window.top?.location.origin !== window.location.origin;
  } catch {
    return true; // a cross-origin parent throws on .location access
  }
}

const root = document.getElementById("root")!;
if (import.meta.env.PROD && framedByAnotherSite()) {
  const link = document.createElement("a");
  link.href = window.location.href;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  link.textContent = "GDDForge";
  link.style.cssText = "color:inherit;font:16px system-ui,sans-serif;display:block;padding:24px";
  root.replaceChildren(link);
} else {
  createRoot(root).render(<App />);
}
