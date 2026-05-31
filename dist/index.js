"use strict";
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/index.ts
var index_exports = {};
__export(index_exports, {
  default: () => index_default,
  identify: () => identify,
  initPixel: () => initPixel,
  track: () => track
});
module.exports = __toCommonJS(index_exports);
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
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  identify,
  initPixel,
  track
});
