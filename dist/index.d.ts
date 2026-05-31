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
interface InitPixelOptions {
    /** Your Admaxxer pixel website id (admx_…), from /dashboard/pixel. */
    websiteId: string;
    /** Optional override for the hosted pixel URL (must be https://). */
    endpoint?: string;
}
type IdentifyTraits = Record<string, unknown>;
type TrackProps = Record<string, unknown>;
/**
 * Inject the Admaxxer pixel <script> into the current document.
 * SSR-safe (no-ops server-side / in sandbox runtimes) and idempotent
 * (guarded by the `data-admaxxer-loaded` attribute).
 */
declare function initPixel(options: InitPixelOptions): void;
/**
 * Identify the current visitor as a known user — the stitch that links the
 * anonymous ad-click to the paying customer, so future revenue is attributed
 * to its acquiring channel. Pass an email (a string containing '@') OR a stable
 * user id plus traits. SSR-safe; buffered until the pixel loads; idempotent —
 * safe to call on every authenticated page load.
 */
declare function identify(idOrEmail: string, traits?: IdentifyTraits): void;
/**
 * Fire a custom funnel/goal event (e.g. 'signup', 'trial_started',
 * 'subscription_started'). Pass any plain-object props to segment by later.
 * SSR-safe; buffered until the pixel loads.
 */
declare function track(eventName: string, props?: TrackProps): void;

export { type IdentifyTraits, type InitPixelOptions, type TrackProps, initPixel as default, identify, initPixel, track };
