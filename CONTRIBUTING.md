# Contributing

Contributions are welcome! To keep `file-diff-viewer` fast, private, and safe for developers inside organizations, every Pull Request must follow these rules:

## Security & Privacy Rules (Enforced by CI)

- **No external CDNs, fonts, trackers, or third-party API calls.** Keep everything self-contained and offline-ready.
- **Keep strict CSP intact** (`connect-src 'none'`, `script-src 'self'`, `style-src 'self'`).
- **No unsafe DOM or storage APIs:** never use `.innerHTML =`, `.outerHTML =`, `document.write()`, `eval()`, `new Function()`, `localStorage`, `sessionStorage`, `document.cookie`, `fetch()`, or `XMLHttpRequest`.
- **Keep `vendor/diff.min.js` checksum synced** in `.github/workflows/ci.yml` if updating `jsdiff`.

## Workflow

1. Create a feature branch off `main` (e.g., `feat/my-feature`).
2. Make focused changes and verify syntax locally:
   ```bash
   node --check app.js
   ```
3. Open a Pull Request against `main` and make sure **Static Security & Syntax Check** passes.
