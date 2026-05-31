/**
 * @admaxxer/pixel — the official Admaxxer analytics SDK for framework apps
 * (Next.js, Remix, SvelteKit, SolidStart, Nuxt, Vue, React, Gatsby, …).
 *
 * Exports:
 *   - initPixel({ websiteId, endpoint? }) — inject the hosted pixel <script>.
 *   - identify(idOrEmail, traits?)        — stitch anonymous visitor → known user.
 *   - track(eventName, props?)            — fire a custom funnel/goal event.
 *   - default export === initPixel (back-compat with v0.4.x).
 *
 * WHY AN SDK AND NOT JUST THE <script> TAG:
 *   In SSR frameworks, calling `window.admaxxer.identify(...)` directly from a
 *   component CRASHES during server render (`window` is not defined) and races
 *   the deferred hosted script's load. Every export here is SSR-SAFE (no-ops
 *   when there's no `window`) and BUFFERS calls until the hosted pixel has
 *   inited, then replays them in order — so you can call identify()/track()
 *   anywhere, including at module top-level, with no guards.
 *
 * The hosted pixel (loaded by initPixel) owns all wire/transport logic; these
 * wrappers only bootstrap it and proxy onto the `window.admaxxer` global it
 * installs (`window.admaxxer(event, props)` fires an event; `.identify(...)`
 * stitches identity; `._inited` flips true once it's ready).
 */

export interface InitPixelOptions {
  /** Your Admaxxer pixel website id (admx_…), from /dashboard/pixel. */
  websiteId: string;
  /** Optional override for the hosted pixel URL (must be https://). */
  endpoint?: string;
}

export type IdentifyTraits = Record<string, unknown>;
export type TrackProps = Record<string, unknown>;

interface AdmaxxerGlobal {
  (eventName: string, props?: TrackProps): void;
  identify?: (idOrEmail: string, traits?: IdentifyTraits) => void;
  _inited?: boolean;
  q?: unknown[];
}

type AdmxWindow = Window & {
  admaxxer?: AdmaxxerGlobal;
  __admxPending?: Array<(api: AdmaxxerGlobal) => void>;
  __admxPolling?: boolean;
};

function win(): AdmxWindow | null {
  return typeof window !== "undefined" ? (window as unknown as AdmxWindow) : null;
}

/**
 * True only in a real browser DOM. Guards the GL#305 family: SSR (no document)
 * AND sandbox runtimes that shim `document` but lack a real `createElement`
 * (Cloudflare Workers, Vercel Edge, Bun --eval, some Shopify Custom Pixel cases).
 */
function canInjectScript(): boolean {
  return (
    typeof document !== "undefined" &&
    typeof (document as { createElement?: unknown }).createElement === "function"
  );
}

/**
 * Inject the Admaxxer pixel <script> into the current document.
 * SSR-safe (no-ops server-side / in sandbox runtimes) and idempotent
 * (guarded by the `data-admaxxer-loaded` attribute).
 */
export function initPixel(options: InitPixelOptions): void {
  const w = win();
  if (!w || !canInjectScript()) return; // SSR / sandbox runtime — no-op
  if (!options || !options.websiteId) return;
  if (document.querySelector("script[data-admaxxer-loaded]")) return;

  // GL#297 / GL#300: the hosted pixel is /js/script.js (NOT /pixel.js — that
  // path returns the SPA HTML shell and silently fails to execute as JS).
  let src = "https://admaxxer.com/js/script.js";
  if (options.endpoint) {
    try {
      const parsed = new URL(options.endpoint);
      if (parsed.protocol !== "https:") {
        // eslint-disable-next-line no-console
        console.warn("[admaxxer] endpoint must be a valid https:// URL; pixel not loaded");
        return;
      }
      src = options.endpoint;
    } catch {
      // eslint-disable-next-line no-console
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

/**
 * Run `fn` against the loaded + inited pixel global. If the hosted pixel isn't
 * ready yet, buffer `fn` and replay it (in order) once `window.admaxxer._inited`
 * flips true. No-op under SSR. Gives up after ~15s so an ad-blocked pixel that
 * never loads can't leak a polling interval.
 */
function whenReady(fn: (api: AdmaxxerGlobal) => void): void {
  const w = win();
  if (!w) return; // SSR — no-op (the whole point of the SDK)

  const current = w.admaxxer;
  if (current && current._inited) {
    try {
      fn(current);
    } catch {
      /* never throw into the caller's render/handler */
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
          /* ignore */
        }
      }
    } else if (Date.now() - started > 15000) {
      clearInterval(iv);
      w.__admxPolling = false;
      w.__admxPending = [];
    }
  }, 50);
}

/**
 * Identify the current visitor as a known user — the stitch that links the
 * anonymous ad-click to the paying customer, so future revenue is attributed
 * to its acquiring channel. Pass an email (a string containing '@') OR a stable
 * user id plus traits. SSR-safe; buffered until the pixel loads; idempotent —
 * safe to call on every authenticated page load.
 */
export function identify(idOrEmail: string, traits?: IdentifyTraits): void {
  whenReady((api) => {
    if (typeof api.identify === "function") api.identify(idOrEmail, traits);
  });
}

/**
 * Fire a custom funnel/goal event (e.g. 'signup', 'trial_started',
 * 'subscription_started'). Pass any plain-object props to segment by later.
 * SSR-safe; buffered until the pixel loads.
 */
export function track(eventName: string, props?: TrackProps): void {
  whenReady((api) => {
    api(eventName, props);
  });
}

export default initPixel;
