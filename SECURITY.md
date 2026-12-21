# Security Policy

## Architecture Guarantees

`file-diff-viewer` is a **100% client-side, static web application** designed so code, Terraform files, JSON configs, and text never leave the user's browser:

- **Strict Content-Security-Policy (CSP):** `default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'none'; font-src 'none'; object-src 'none'; form-action 'none'; base-uri 'none';`
- **Zero External CDNs:** `jsdiff 5.2.0` is vendored locally in `vendor/diff.min.js` and its SHA-256 checksum is verified on every PR by GitHub Actions CI.
- **XSS-Safe Rendering:** User inputs are rendered via `document.createElement()` and `textContent` — never `innerHTML`. Standalone exported HTML reports escape all special characters and ship with `default-src 'none'` CSP and zero JavaScript.
- **No Tracking or Persistence:** No cookies, no `localStorage`, no `sessionStorage`, no analytics, and `referrer: no-referrer`.

## Verifying Locally

1. Open `https://1-anand.github.io/file-diff-viewer/` in your browser.
2. Open DevTools (`F12`) → **Network** tab and reload.
3. Confirm only local files (`index.html`, `styles.css`, `app.js`, `vendor/diff.min.js`) load, and zero requests fire when pasting, comparing, searching, or exporting.

## Reporting a Vulnerability

If you spot a security issue, XSS vector, or supply-chain concern, please open a private security advisory under the repository's **Security → Advisories** tab on GitHub instead of posting sensitive details publicly.
