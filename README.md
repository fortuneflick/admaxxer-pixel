# @admaxxer/pixel

The official **SSR-safe** analytics SDK for the [Admaxxer](https://admaxxer.com)
pixel. Drop it into any framework — Next.js, Remix, SvelteKit, Nuxt, Vue, React,
Gatsby, SolidStart — and call `identify()` / `track()` anywhere, including from
server components or at module top-level, with **no `typeof window` guards**.

> **Why an SDK and not just the `<script>` tag?** In an SSR framework, calling
> `window.admaxxer.identify(...)` directly from a component crashes during
> server render (`window is not defined`) and races the deferred script's load.
> Every export here is SSR-safe: it no-ops when there's no `window`, and
> **buffers** your calls until the hosted pixel has loaded, then replays them in
> order.

## Install

```sh
npm install github:fortuneflick/admaxxer-pixel
```

## Quick start

```ts
import { initPixel, identify, track } from '@admaxxer/pixel';

// 1. Boot the pixel once (e.g. in your root layout / app entry).
initPixel({ websiteId: 'YOUR_WEBSITE_ID' });

// 2. Identify the user when they sign up or on any authenticated page load.
identify(user.email);

// 3. Fire funnel events at each step.
track('trial_started', { plan: 'pro' });
```

Find your `websiteId` (an `admx_…` value) in your Admaxxer dashboard under
**Pixel**.

## The three exports (all SSR-safe)

### `initPixel({ websiteId, endpoint? })`

Injects the hosted pixel `<script>` into the current document. SSR-safe (no-ops
on the server) and idempotent (safe to call more than once — injection is
guarded). Call it once, early in your app.

```ts
import { initPixel } from '@admaxxer/pixel';

initPixel({ websiteId: 'YOUR_WEBSITE_ID' });
```

Optional `endpoint` lets you point at a first-party proxy or a non-default
script variant (e.g. `script.plus.js`, `script.cookieless.js`, `script.hash.js`).
It must be an `https://` URL and is a trusted-caller option — never pass user
input.

```ts
initPixel({
  websiteId: 'YOUR_WEBSITE_ID',
  endpoint: 'https://your-domain.com/js/script.js',
});
```

### `identify(idOrEmail, traits?)`

Links the anonymous visitor in the current browser to a known user — the stitch
that ties the original ad click to the paying customer, so future revenue is
attributed to the channel that acquired them. Pass an email, or a stable user id
plus traits. Idempotent — safe to call on every authenticated page load.

```ts
import { identify } from '@admaxxer/pixel';

// By email:
identify(user.email);

// By stable id + traits:
identify(user.id, {
  email: user.email,
  plan: user.plan,
  signed_up_at: user.createdAt,
});
```

### `track(eventName, props?)`

Fires a custom funnel/goal event. Pass any plain-object props you want to
segment by later.

```ts
import { track } from '@admaxxer/pixel';

track('signup');
track('trial_started', { plan: 'pro' });
track('subscription_started', { plan: 'annual', mrr: 49 });
track('activated', { milestone: 'first_project_created' });
```

> The default export is `initPixel` (back-compat with v0.4.x).

## SaaS funnel example

A complete SaaS funnel — install once, identify on signup, then fire an event at
each stage. Every call below is SSR-safe, so this works unchanged whether it runs
on the server or the client:

```ts
import { initPixel, identify, track } from '@admaxxer/pixel';

// On app start:
initPixel({ websiteId: 'YOUR_WEBSITE_ID' });

// On signup — the load-bearing call that attributes all future revenue:
function onSignup(user) {
  identify(user.id, { email: user.email, plan: user.plan });
  track('signup');
}

// As the user moves through your funnel:
track('trial_started', { plan: 'pro' });
track('subscription_started', { plan: 'pro', mrr: 49 });
```

### Revenue / MRR comes from Stripe, not the pixel

You do **not** track subscription dollars with `track()`. Recurring revenue —
paid conversions, MRR, and cancellations — flows in automatically once you
connect Stripe with a restricted key in your Admaxxer dashboard. The events
above are the **funnel + attribution** layer; Stripe is the **revenue** layer,
and the two are stitched together by the `identify()` call. See the
[SaaS analytics guide](https://admaxxer.com/documentation/saas-analytics) for
the full walkthrough.

## Notes

- **SSR-safe everywhere.** All three exports no-op during server render and
  buffer until the pixel loads, then replay in order. No `typeof window` guards
  needed.
- **`initPixel` is idempotent** — repeat calls are no-ops (injection is guarded
  by a `data-admaxxer-loaded` attribute on the injected `<script>`).
- **Sandbox runtimes.** `initPixel` also no-ops in sandboxed JS runtimes that
  expose a stub `document` without a real DOM (Cloudflare Workers, Vercel Edge,
  Bun `--eval`). It fails closed rather than throwing into your request handler.
- **First-party cookies.** Cookies set by the pixel are scoped to your own
  origin (the page that loads the script), not to `admaxxer.com`.

## Plain (non-framework) sites

If you're not using a bundler, you don't need this package — add the hosted
`<script>` to your `<head>` and use the `window.admaxxer` global it installs. If
you ever call that global from code that might run during a server render,
guard it:

```js
if (typeof window !== 'undefined') {
  window.admaxxer.identify(user.email);
  window.admaxxer('trial_started', { plan: 'pro' });
}
```

## Version history

- **0.5.0** — Added the SSR-safe `identify()` and `track()` exports alongside
  `initPixel`. Calls are buffered until the pixel loads and replayed in order,
  so you can call them anywhere in a framework app with no guards.
- **0.4.0** — `initPixel` now silently no-ops in sandboxed JS runtimes that
  expose a stub `document` without a real DOM (Cloudflare Workers, Vercel Edge,
  Bun `--eval`), instead of throwing.
- **0.3.0** — Fixed the hosted script URL the loader injects so events actually
  send. Earlier versions shipped zero events; upgrade if you're below 0.3.0.

## License

MIT
