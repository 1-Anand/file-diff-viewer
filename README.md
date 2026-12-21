# File Diff Viewer

A fast, private, **side-by-side & unified diff viewer** in your browser to compare **before vs. after** code, Terraform/YAML/JSON configs, or raw `git diff` patches — **100% client-side with zero external network requests**.

## 🌐 Live Demo

**Try it now:** [https://1-anand.github.io/file-diff-viewer/](https://1-anand.github.io/file-diff-viewer/)

[![Live Demo](https://img.shields.io/badge/Live%20Demo-GitHub%20Pages-0f766e?style=flat-square)](https://1-anand.github.io/file-diff-viewer/)
[![CI](https://github.com/1-Anand/file-diff-viewer/actions/workflows/ci.yml/badge.svg)](https://github.com/1-Anand/file-diff-viewer/actions/workflows/ci.yml)
[![Privacy](https://img.shields.io/badge/Network%20Calls-Zero%20(CSP%20Enforced)-1a7f37?style=flat-square)](#security--privacy)

---

## ✨ Features

- **3 View Modes** — **Split** (side-by-side comparison), **Unified** (inline like `git diff`), and **Git Patch** (paste raw multi-file `git diff` / `git show` / `.patch` output directly with per-file `+add` / `-del` badges).
- **Word & Character Highlighting** — Switch between `Word` and `Char` granularity on modified lines, with selectable tab width (`2` / `4` / `8`).
- **Comparison Options** — Ignore whitespace, ignore case, **Normalize CRLF/LF**, **Trim trailing whitespace**, **Collapse unchanged lines** (3-line context), and **Line Wrap**.
- **In-Diff Live Search** — Search with match counter (`1/7`), `Enter` / `Shift+Enter` navigation, and auto-scroll.
- **Format & Sort JSON** — Pretty-print and recursively sort JSON keys on either pane before comparing (great for Terraform/ARM/API outputs).
- **File Upload & Drag-and-Drop** — Drop local files or `.patch`/`.diff` files (10 MB browser safety limit).
- **Export & Share** — Copy unified `.diff` patch, download `.diff`, or **Export standalone offline `.html` report** (zero JS, strict CSP, print-friendly).
- **Auto OS Dark/Light Theme & Smooth Animations** — Respects `prefers-color-scheme` (no `localStorage`) and `prefers-reduced-motion`, with smooth view/toast/hunk transitions and a GitHub-style proportional diff bar.
- **Focus Mode, Print CSS & Quick Copy** — **Expand/Restore** full-width diff view, print-ready layout, one-click **Copy** on both input panels, editable filenames, **Swap ⇄**, **Load Sample**, **Sample Patch**, and **Edit Inputs**.

### Keyboard Shortcuts

| Shortcut | Action |
|---|---|
| `Ctrl` / `Cmd` + `Enter` | Run comparison |
| `j` or `n` | Jump to next change |
| `k` or `p` | Jump to previous change |
| `Enter` / `Shift+Enter` | Step through search matches |
| `?` / `Esc` | Open / close keyboard shortcuts modal |

---

## 🔒 Security & Privacy

Designed to be safe for developers working inside organizations who don't want to paste code into third-party diff websites:

- **100% Client-Side Processing** — Everything runs in browser memory; nothing is uploaded, logged, or stored.
- **Zero External CDNs** — No Tailwind CDN, no Google Fonts, no external JS. `jsdiff 5.2.0` is vendored in `vendor/diff.min.js` with SHA-256 integrity verified in CI.
- **Strict Content-Security-Policy (CSP)** — `default-src 'none'; connect-src 'none'; script-src 'self'; style-src 'self'; form-action 'none'`. Zero outbound calls allowed by the browser itself.
- **XSS-Safe Rendering** — 100% `document.createElement()` + `textContent` (never `innerHTML` for user input).
- **No Tracking** — Zero cookies, zero `localStorage`, zero analytics, and `referrer: no-referrer`.
- **Automated CI Gate** — GitHub Actions checks syntax, CSP, zero CDNs, unsafe DOM/network APIs, and the `jsdiff` SHA-256 hash on every PR.

See [SECURITY.md](SECURITY.md) for verification steps and disclosure policy, and [CONTRIBUTING.md](CONTRIBUTING.md) for PR guidelines.

> **Org Policy Tip:** Always follow your organization's data-classification policy before pasting restricted credentials or production secrets into any web page. You can also clone this repo and open `index.html` locally offline.

---

## 📁 Project Structure

```text
.
├── .github/workflows/ci.yml  # Static security, CSP, syntax, & SHA-256 CI gate
├── index.html                # Semantic markup & strict CSP header
├── styles.css                # Self-contained light/dark responsive theme CSS
├── app.js                    # Safe DOM diff/patch engine, search, JSON format, & exports
├── vendor/diff.min.js        # Vendored jsdiff 5.2.0 (UMD, no CDN)
├── SECURITY.md               # Security architecture & verification guide
├── CONTRIBUTING.md           # Contribution & security rules
└── README.md
```

## 🚀 Run Locally (Offline)

```bash
git clone https://github.com/1-Anand/file-diff-viewer.git
```
Open `index.html` in any modern browser — no build step, no Node.js, and no internet connection required.

## License

Free to use, fork, and host on your own GitHub Pages.
