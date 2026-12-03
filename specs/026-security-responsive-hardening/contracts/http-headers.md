# Contract: Response Headers (FR-018, FR-019; research R6, R7)

All values are built by `lib/security/headers.ts` and applied through `next.config.ts` `headers()`.
If the smoke test shows that static assets miss them, `public/_headers` is added as well.

## Every response

| Header | Production value | Development difference |
|--------|------------------|------------------------|
| `Content-Security-Policy` | `default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https://*.supabase.co; font-src 'self' data:; connect-src 'self' https://*.supabase.co; worker-src 'self' blob:; object-src 'none'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'; upgrade-insecure-requests` | `script-src` also has `'unsafe-eval'`, and there is no `upgrade-insecure-requests` |
| `Strict-Transport-Security` | `max-age=31536000; includeSubDomains` | omitted |
| `X-Content-Type-Options` | `nosniff` | same |
| `X-Frame-Options` | `DENY` | same |
| `Referrer-Policy` | `strict-origin-when-cross-origin` | same |
| `Permissions-Policy` | `camera=(), microphone=(), geolocation=(), payment=(), usb=()` | same |
| `Cross-Origin-Opener-Policy` | `same-origin` | same |

`'unsafe-inline'` in `script-src` stays by decision (clarification Q1). It must never be removed
without a nonce plan.

## Signed-in responses

The proxy adds this to any non-static response for a request that carries a Supabase session cookie.

| Header | Value |
|--------|-------|
| `Cache-Control` | `private, no-store` |

API and download routes already send `no-store`, and that stays unchanged.

## Acceptance

- The unit test for the header builder snapshots both the production and development policies.
- The Playwright smoke test, run against the vinext preview build, checks that `/login`, a signed-in
  page, and one `/_next/static/*` asset each carry the "every response" headers. It also checks
  that the signed-in page has `no-store`.
