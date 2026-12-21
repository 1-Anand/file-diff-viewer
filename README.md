# File Diff Viewer

A fast, private, **Diffchecker-style** browser tool to compare **before vs. after** code, Terraform/YAML/JSON configs, or plain text — **100% client-side with zero external network requests**.

## 🌐 Live Demo

**Try it now:** [https://1-anand.github.io/file-diff-viewer/](https://1-anand.github.io/file-diff-viewer/)

[![Live Demo](https://img.shields.io/badge/Live%20Demo-GitHub%20Pages-0f766e?style=flat-square)](https://1-anand.github.io/file-diff-viewer/)
[![Privacy](https://img.shields.io/badge/Network%20Calls-Zero%20(CSP%20Enforced)-1a7f37?style=flat-square)](#security--privacy)

---

## ✨ Features

- **Split & Unified Views** — Compare side-by-side (like Diffchecker) or inline (like `git diff` / GitHub PRs).
- **Word-Level Highlighting** — Pinpoints exact changed tokens inside modified lines.
- **Comparison Options** — Ignore whitespace, ignore case, and collapse unchanged lines (with 3 lines of context).
- **File Upload & Drag-and-Drop** — Drop local files straight onto either pane (with a 10 MB browser safety limit).
- **Quick Navigation** — Jump between changes with **Prev / Next** buttons or keyboard shortcuts (`j`/`n` and `k`/`p`).
- **Export & Share** — Copy unified `.diff` patch to clipboard or download it as a `.diff` file.
- **Light & Dark Themes** — Clean monospace styling that stays readable for long code reviews.
- **Productivity Helpers** — Editable filenames, **Swap ⇄**, **Load Sample**, **Edit Inputs** (keeps your text), and `Ctrl/Cmd + Enter` shortcut.

---

## 🔒 Security & Privacy

Designed to be safe for developers working inside organizations who don't want to paste code into third-party diff websites:

- **100% Client-Side Processing** — All diff computation runs in your browser's memory; nothing is uploaded, logged, or stored.
- **Zero External CDNs** — No Tailwind CDN, no Google Fonts, no external JS. `jsdiff 5.2.0` is vendored locally in `vendor/diff.min.js`.
- **Strict Content-Security-Policy (CSP)** — Blocks every outbound network call (`default-src 'none'; connect-src 'none'; script-src 'self'; style-src 'self'; form-action 'none'`). You can confirm zero extra requests in your browser DevTools → Network tab.
- **XSS-Safe Rendering** — Renders all input using `document.createElement()` and `textContent` (never `innerHTML` for user data).
- **No Tracking** — Zero cookies, zero `localStorage`, zero analytics, and `referrer: no-referrer`.
- **Static & Open Source** — Hosted via GitHub Pages with HTTPS enforced.

> **Org Policy Tip:** Even with a zero-network browser tool, always follow your company's data-classification policy before pasting production secrets, credentials, or restricted source code into any web page (you can also clone this repo and open `index.html` locally offline).

---

## 📁 Project Structure

```text
.
├── index.html          # Semantic markup & strict CSP header
├── styles.css          # Self-contained light/dark Diffchecker-style CSS
├── app.js              # Safe DOM diff rendering, shortcuts, & export logic
├── vendor/
│   └── diff.min.js     # Vendored jsdiff 5.2.0 (UMD, no CDN required)
└── README.md
```

---

## 🚀 Run Locally (Offline)

1. Clone or download this repository:
   ```bash
   git clone https://github.com/1-Anand/file-diff-viewer.git
   ```
2. Open `index.html` directly in any modern browser — no build step, no Node.js, and no internet connection required.

## License

Free to use, fork, and host on your own GitHub Pages.
