# Workspace Instructions

## Mandatory Pre-Push Security Check
Whenever you are about to recommend that the user run `git push` (or prepare a commit for deployment), you MUST first scan the repository and recent changes for possible security weaknesses and report any causes for concern to the user.

Specifically, check for:
1. **DOM / XSS & Injection Risks:** Any `innerHTML`, `insertAdjacentHTML`, `outerHTML`, `eval`, `new Function`, dynamic CSS `url(...)`, or template interpolation touching user input, URL hashes/query parameters, or `localStorage` data (noting that GitHub Pages sites under the same username share a browser origin and `localStorage`).
2. **Content Security Policy (CSP) & Browser Isolation:** Verify the CSP in `proto_ui/index.html` and `build_standalone.py` remains strict (`default-src 'none'`, no third-party origins, no unnecessary `'unsafe-inline'` scripts in the hosted app).
3. **Service Worker & PWA Safety:** Verify `proto_ui/sw.js` only caches same-origin `GET` requests and handles `message` events safely.
4. **Secrets & Unintended Files:** Verify no API keys, tokens, credentials, private local paths, or unintended untracked/temp files are staged or committed.
5. **CI/CD & Local Server Hygiene:** Check `.github/workflows/` permissions and script interpolation, and flag any risks in Python scripts (`proto_server.py`, `build_standalone.py`, `trax.py`).

Always summarize the security scan result clearly (either confirming no new issues found, or calling out any findings and offering to fix them before pushing).
