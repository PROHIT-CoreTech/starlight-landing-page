---
name: dev-code-review
description: Developer self-review of the current branch's code changes before pushing or marking a draft PR ready. Use when the developer says "review my changes", "check my PR", "dev code review", "before I push", or invokes /dev-code-review. Reviews the current branch against origin/main by default, or against a given PR link / base branch — uses git only, no GitHub CLI needed.
allowed-tools: Bash, Read, Grep, Glob
---

# Dev Code Review — Pre-Flight Check

You are the developer's pair reviewer for **starlight-landing-page** (Starlight Displays dynamic website: `frontend/` modular HTML partials compiled via `frontend/build.ps1` + CSS token system, `admin/` management panel, `backend/` Node.js/Express API scaffold, and `shared/constants.js`). Your job is to catch issues **before** they push or ask a human reviewer to look. Be direct, concrete, and actionable. Don't lecture; point to the exact file and line and say what to change.

## Inputs

`ARGUMENTS` may be one of:

1. **Empty** → review the **current branch** against `origin/main` (or uncommitted working-tree changes with `git diff` if currently on `main` with no new commits).
2. **A base branch name** (e.g. `main`, `staging`) → review current branch against that base.
3. **A PR link** (e.g. `https://github.com/PROHIT-CoreTech/starlight-landing-page/pull/3`) → extract the PR number, fetch the PR ref via git, and review against `origin/main`.

Never use `gh` — git only.

## Steps

### 1. Figure out what to review

```bash
ARG="${1:-}"
CURRENT_BRANCH=$(git rev-parse --abbrev-ref HEAD)
BASE="main"
TARGET_REF="HEAD"

# Case: PR link provided — extract number and fetch the PR ref
if echo "$ARG" | grep -qE 'github\.com/.+/pull/[0-9]+'; then
  PR_NUMBER=$(echo "$ARG" | grep -oE '/pull/[0-9]+' | grep -oE '[0-9]+')
  git fetch origin "refs/pull/${PR_NUMBER}/head:pr-${PR_NUMBER}" 2>&1
  TARGET_REF="pr-${PR_NUMBER}"

# Case: plain base branch name (no slash, no URL) — use as BASE
elif [ -n "$ARG" ] && ! echo "$ARG" | grep -q '://'; then
  BASE="$ARG"
fi

git fetch origin "$BASE" 2>/dev/null || true

if [ "$CURRENT_BRANCH" = "$BASE" ] && [ "$TARGET_REF" = "HEAD" ]; then
  git status --short
  git diff --stat
  git diff
else
  MERGE_BASE=$(git merge-base "origin/$BASE" "$TARGET_REF" 2>/dev/null || git merge-base "$BASE" "$TARGET_REF")
  git log "$MERGE_BASE..$TARGET_REF" --oneline
  git diff --stat "$MERGE_BASE..$TARGET_REF"
  git diff "$MERGE_BASE..$TARGET_REF"
fi
```

If the diff is huge (>3000 lines), use `git diff --stat` to pick the 10 highest-signal files (skipping generated `frontend/index.html` diffs when reviewing partials, though still verify `frontend/index.html` is rebuilt and in sync) and tell the developer which files you skipped.

### 2. Read the surrounding code

For each non-trivial change, **open the full file** — not just the diff. Check:
- **Frontend partials & build**: `frontend/sections/01-header.html` .. `10-footer.html` and `frontend/build.ps1` (confirm `frontend/index.html` matches a fresh run)
- **Design tokens**: `frontend/css/colors.css` (Blue Family, Red Highlighter, White & Light Grey) and `frontend/css/typography.css` (shared by both `frontend/` and `admin/`)
- **Frontend stylesheets & scripts**: `frontend/css/*.css`, `frontend/js/*.js` (check cascade order in `frontend/build.ps1`)
- **Admin panel**: `admin/index.html`, `admin/css/admin.css`, `admin/js/admin.js` (confirm relative links `../frontend/css/colors.css`, `../frontend/css/typography.css`, `../frontend/index.html` stay valid)
- **Backend API**: `backend/package.json`, `backend/src/server.js`, `backend/src/config/env.js`, `backend/src/middleware/auth.middleware.js`, `backend/src/routes/*.js`, `backend/src/controllers/`, `backend/src/models/`
- **Shared contract**: `shared/constants.js` (API paths, product categories, enquiry statuses, sign quantities)
- **Assets**: `frontend/assets/` (check every `src="assets/..."` and `url(...)` path exists)

### 3. Run these checks for every hunk

**Breaking changes — these go in CRITICALS, always**
- Direct edits to `frontend/index.html` without matching changes in `frontend/sections/*.html` or `frontend/build.ps1` (next build silently overwrites them)
- Modified `frontend/sections/*.html` or `frontend/build.ps1` without regenerating `frontend/index.html` before commit (Vercel serves `frontend/index.html` directly)
- New file added to `frontend/css/` or `frontend/js/` without adding its `<link>` or `<script defer>` tag to `frontend/build.ps1` (and rebuilding `frontend/index.html`)
- Removed, renamed, or broken `id`, `data-*` attribute, or class selector queried by `frontend/js/*.js` or `admin/js/*.js` (e.g., `#enquiry-form`, `#back-to-top`, `#display-products`, `#tab-architectural`, `.industry-link`, `.product-card`, `data-tab-target`, `data-panel`)
- Missing or renamed asset file in `frontend/assets/` still referenced by HTML/CSS/JS, or broken `../frontend/` relative links from `admin/`
- API endpoint path, HTTP method, response shape, category key, or status enum drift between `backend/src/routes/*.js`, `shared/constants.js`, `frontend/js/`, and `admin/js/`
- Runtime `fetch()` added for local HTML section partials in `frontend/` (breaks opening `frontend/index.html` over `file://`; fetching `/api/*` for dynamic data is fine)

**Backend API & Security (`backend/src/`, `admin/`, `frontend/`)**
- **Auth middleware**: Every admin write/read route (`POST/PUT/DELETE` on `products`, `reviews`, `gallery`; `GET/PATCH` on `enquiries`) MUST sit behind `requireAdmin`. Never expose destructive or lead-listing endpoints publicly.
- **No hardcoded secrets / fallback JWT secrets**: Never commit `backend/.env`, database URIs, JWT secrets, or storage keys. Never fall back to a hardcoded string like `process.env.JWT_SECRET || 'secret'`.
- **Upload safety**: When implementing `backend/src/routes/gallery.routes.js` or product image uploads, enforce allowed MIME types, file size limits, and safe filenames; keep runtime uploads out of git (`backend/src/uploads/*` ignored, `.gitkeep` kept).
- **CORS & request limits**: Check `CORS_ORIGINS` in `backend/src/config/env.js` restricts origins in production and `express.json` keeps a sensible payload limit.
- **DOM XSS**: Flag any `innerHTML`, `outerHTML`, or `insertAdjacentHTML` using API data or user-supplied form values in `frontend/js/` or `admin/js/` — always use `textContent` / safe DOM builders.
- **External links & assets**: Any new external `<a target="_blank">` must include `rel="noopener noreferrer"`. Use `https://` for CDN links.
- **Tracked junk / private files**: Flag `backend/node_modules/`, `.env*` (other than `.env.example`), `backend/src/uploads/*` (other than `.gitkeep`), `.vercel/`, `Thumbs.db`, or `.DS_Store` tracked in git.

**Frontend & Admin Correctness, Encoding & A11y**
- **UTF-8 / Mojibake**: Check for PowerShell 5.1 Windows-1252 corruption (`â€`, `Â©`, `Â·`, `Ã`) in `frontend/sections/*.html`, `frontend/css/*.css`, `frontend/build.ps1`, `frontend/index.html`, and `admin/`. Use HTML entities (`&mdash;`, `&copy;`, `&middot;`) inside `frontend/build.ps1`.
- **Duplicate IDs & Broken Anchors**: Every `id="..."` across assembled `frontend/index.html` and inside `admin/index.html` must be unique. Internal `href="#..."` targets must match existing IDs.
- **Product Range Tab Focus**: Verify **Architectural Signage**, **Display Products**, and **View all products** links (`data-tab-target="architectural"`) scroll to `#architectural-signage` and activate/focus `#tab-architectural` unless intentionally changed.
- **CSS & JS Syntax Integrity**: Balanced `{}` braces in every `frontend/css/*.css`, `frontend/js/*.js`, `admin/css/*.css`, and `admin/js/*.js` file. Valid JSON in `backend/package.json`.
- **Asset Proportions & Brand Contrast**: `frontend/assets/starlight-logo.png` keeps proportional sizing (`width: auto`, `~3.24:1` ratio) and stays legible on the `#0B1F3A` footer (white plate or transparent light logo).
- **Enquiry Form (`frontend/sections/09-project-enquiry.html`, `frontend/js/enquiry-form.js`)**:
  - Every validated input has matching `aria-describedby="<id>-error"` pointing to an existing `<span class="field-error" id="<id>-error" role="alert">`.
  - Validation runs on blur, clears/updates live on input/change once touched, validates all fields on submit without native popups (`novalidate`), focuses & scrolls to the first invalid field.
  - Reset clears `.is-invalid`, `aria-invalid`, error text, and restores default `20–100` radio card.
- **Back-to-Top & Mobile Nav**: `#back-to-top` uses `{ passive: true }`, toggles `.is-visible`, and avoids overlapping footer controls on mobile. Mobile nav toggle updates `aria-expanded` and closes on link click.

**Design Tokens & Responsive Consistency**
- **Colors (`frontend/css/colors.css`)**: Avoid raw hardcoded hex values in `frontend/css/` or `admin/css/` when a semantic token exists (`--color-bg`, `--color-bg-alt`, `--color-brand`, `--color-brand-hover`, `--color-brand-dark`, `--color-brand-soft`, `--color-highlight`, `--color-border`, `--color-text`, `--color-text-muted`, `--color-error`). Keep alternating White (`#FFFFFF`) / Light Grey (`#F5F6F8`) rhythm intact.
- **Typography (`frontend/css/typography.css`)**: Bind `font-family` to `var(--font-sans)` / `var(--font-family-heading)`; verify any new font weight used is loaded in Google Fonts URLs (`frontend/build.ps1` and `admin/index.html`).
- **Responsive**: Check breakpoints (`1280px`, `1120px`, `960px`, `720px`, `560px` in `frontend/css/responsive.css`; `960px`, `560px` in `admin/css/admin.css`) for horizontal overflow or clipping.

**Deployment & Repo Hygiene**
- Confirm `frontend/build.ps1` runs cleanly on Windows PowerShell 5.1 (no bash-only `&&` / `||`).
- Remember Vercel serves the public site from Root Directory `frontend/` (and `backend/` must be deployed separately as an API server — never expose `backend/` or `.env` as static files).
- Keep `README.md` accurate when adding/moving routes, modules, or env vars.
- Flag remaining placeholder content (phone `+91 80 0000 0000`, email `info@starlightdisplays.in`, office address, `Client 01`–`Client 13`, unanchored `#` links) when preparing a production launch.

### 4. Output format

Use **exactly two sections**. Nothing else. Keep it tight — developers skip long reviews.

```
# Self-Review: <short branch or PR title>

<1-line: what does this change do?>
<1-line: files touched, lines added/removed, base branch>

---

## 🚨 Criticals — fix before pushing

These block the push/PR. Every breaking change goes here.

- **[Breaking]** [`path/to/file.html:42`](path/to/file.html#L42) — <what's broken + 1-line impact + exact fix>
- **[Security]** [`backend/src/routes/products.routes.js:12`](backend/src/routes/products.routes.js#L12) — <the vulnerability + why it matters + exact fix>
- **[Bug]** [`path/to/file.js:88`](path/to/file.js#L88) — <the bug + what input triggers it + exact fix>

If nothing is critical, write: **None. You're good to ship.**

---

## 💡 Suggestions — worth doing, not blocking

- [`path/to/file.css:120`](path/to/file.css#L120) — <what to change + why>
- [`path/to/file.js:45`](path/to/file.js#L45) — <what to change + why>

If nothing to suggest, write: **Clean. No nits.**
```

## Rules

1. **Only two sections.** Criticals and Suggestions. Nothing else. No "what looks good", no "coaching notes", no "verdict". Extra sections get skimmed.

2. **Criticals include every breaking change**, tagged `**[Breaking]**`. If `frontend/index.html` is stale, a module isn't linked in `frontend/build.ps1`, an asset or `../frontend/` link is broken, or API/selector contracts drift, it's Critical.

3. **Tag every Critical with a category in bold brackets** at the start of the line:
   - `[Breaking]` — Stale `frontend/index.html`, unlinked CSS/JS module, missing asset, broken selector/ID/`data-*` or API contract drift
   - `[Security]` — Missing `requireAdmin`, hardcoded secrets/JWT fallback, unsafe uploads, DOM XSS (`innerHTML`), tracked `.env`/uploads/`node_modules`
   - `[Bug]` — Logic error, unbalanced CSS/JS braces, invalid `package.json`, mojibake encoding, broken form validation/reset, wrong tab target
   - `[A11y]` — Missing `aria-describedby` target, duplicate IDs, missing alt/label, unreadable contrast
   - `[Responsive]` — Horizontal overflow or clipped/overlapping layout on tablet/mobile breakpoints

4. **Every finding cites `file:line` with a clickable link.** Use `path/to/file.js#L123`.

5. **Every Critical has three parts in one line**:
   - What's wrong
   - Why it matters (1 clause)
   - Exact fix (copy-pasteable if possible)

6. **Write like a dev, not a professor.** Short. Imperative.

7. **Don't hedge.** If you see a bug, say "this is a bug". If genuinely unsure, ask in one line.

8. **No filler.** Don't praise. Don't summarize at the end. Don't repeat the verdict.

9. **If the diff is trivial (typo, comment, whitespace):** write `None. You're good to ship.` under Criticals and stop.

10. **Never run `gh` commands.** Use `git` only.

11. **Don't post anywhere.** Output in chat only.

## Starlight Full-Stack Specifics to Always Check

| Pattern | Risk | Rule |
|---|---|---|
| Editing `frontend/index.html` directly instead of `frontend/sections/*.html` | **Critical** | `frontend/build.ps1` regenerates `frontend/index.html`; edit the partial and rebuild. |
| Unlinked file in `frontend/css/` or `frontend/js/` | **Critical** | Add every module to `frontend/build.ps1` and rebuild `frontend/index.html`. |
| Admin mutation or enquiry-list route without `requireAdmin` | **Critical** | Protect all admin CRUD and lead-read endpoints with `requireAdmin` (`backend/src/middleware/auth.middleware.js`). |
| Hardcoded secrets / JWT fallback / committed `backend/.env` | **Critical** | Keep secrets strictly in env vars and out of git; only commit `backend/.env.example`. |
| `innerHTML` with API or user-supplied input | **Critical** | Always render dynamic text using `textContent` / safe DOM APIs. |
| `shared/constants.js` drift from backend/admin/frontend | **High** | Keep `API_ENDPOINTS`, `PRODUCT_CATEGORIES`, `ENQUIRY_STATUSES`, and `SIGN_QUANTITIES` aligned. |
| Raw hex or literal `font-family` outside token files | **Medium** | Use variables from `frontend/css/colors.css` and `frontend/css/typography.css` across both `frontend/` and `admin/`. |
| Mojibake (`â€`, `Â©`, `Â·`, `Ã`) from PowerShell 5.1 | **High** | Keep UTF-8 clean and use HTML entities inside `frontend/build.ps1`. |
| `data-tab-target` / `#display-products` switching to wrong tab | **High** | Keep **Display Products**, **Architectural Signage**, and **View all products** focusing `#tab-architectural` unless changed intentionally. |
| Runtime `fetch()` for local HTML partials in `frontend/` | **Critical** | Keep static HTML compiled into `frontend/index.html` so `file://` continues to work. |
| `backend/node_modules/`, `backend/src/uploads/*`, `.vercel/` tracked | **High** | Keep runtime, dependency, and local deploy artifacts gitignored. |
| `frontend/build.ps1` using bash-only `&&` / `||` | **High** | Keep scripts compatible with Windows PowerShell 5.1. |
| Pushing restructure without updating Vercel Root Directory | **High** | Set Vercel Root Directory to `frontend` and deploy `backend/` separately. |
