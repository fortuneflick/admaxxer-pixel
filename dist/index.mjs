// src/index.ts
function win() {
  return typeof window !== "undefined" ? window : null;
}
function canInjectScript() {
  return typeof document !== "undefined" && typeof document.createElement === "function";
}
function initPixel(options) {
  const w = win();
  if (!w || !canInjectScript()) return;
  if (!options || !options.websiteId) return;
  if (document.querySelector("script[data-admaxxer-loaded]")) return;
  let src = "https://admaxxer.com/js/script.js";
  if (options.endpoint) {
    try {
      const parsed = new URL(options.endpoint);
      if (parsed.protocol !== "https:") {
        console.warn("[admaxxer] endpoint must be a valid https:// URL; pixel not loaded");
        return;
      }
      src = options.endpoint;
    } catch {
      console.warn("[admaxxer] endpoint must be a valid https:// URL; pixel not loaded");
      return;
    }
  }
  const script = document.createElement("script");
  script.async = true;
  script.src = src;
  script.setAttribute("data-website-id", options.websiteId);
  script.setAttribute("data-admaxxer-loaded", "true");
  document.head.appendChild(script);
}
function whenReady(fn) {
  const w = win();
  if (!w) return;
  const current = w.admaxxer;
  if (current && current._inited) {
    try {
      fn(current);
    } catch {
    }
    return;
  }
  (w.__admxPending = w.__admxPending || []).push(fn);
  if (w.__admxPolling) return;
  w.__admxPolling = true;
  const started = Date.now();
  const iv = setInterval(() => {
    const api = w.admaxxer;
    if (api && api._inited) {
      clearInterval(iv);
      w.__admxPolling = false;
      const pending = w.__admxPending || [];
      w.__admxPending = [];
      for (const f of pending) {
        try {
          f(api);
        } catch {
        }
      }
    } else if (Date.now() - started > 15e3) {
      clearInterval(iv);
      w.__admxPolling = false;
      w.__admxPending = [];
    }
  }, 50);
}
function identify(idOrEmail, traits) {
  whenReady((api) => {
    if (typeof api.identify === "function") api.identify(idOrEmail, traits);
  });
}
function track(eventName, props) {
  whenReady((api) => {
    api(eventName, props);
  });
}
var index_default = initPixel;
export {
  index_default as default,
  identify,
  initPixel,
  track
};
