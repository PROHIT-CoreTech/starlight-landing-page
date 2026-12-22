# starlight-landing-page

Static HTML, CSS, and JavaScript website (COSIGN Modular Sign Systems) structured cleanly by section.

## Folder Structure

```
.
├── index.html                  # Generated entry point (works via file:// or HTTP)
├── build.ps1                   # Rebuilds index.html from sections/*.html
├── assets/                     # Images and SVG graphics
├── sections/                   # Standalone HTML partial for each section
│   ├── 01-header.html          # Utility bar + main navbar
│   ├── 02-hero.html            # Hero banner + brand credentials
│   ├── 03-product-range.html   # Product range tabs + 8-card grid
│   ├── 04-industries.html      # Interactive industries switcher
│   ├── 05-about.html           # About Cosign + global presence map
│   ├── 06-why-choose.html      # 4 value pillars
│   ├── 07-clients.html         # 2-row client wordmark grid
│   ├── 08-more-from-cosign.html# SignAgent, Lucoled & Downloads cards
│   ├── 09-project-enquiry.html # Enquiry invitation + form
│   └── 10-footer.html          # Directory, offices & legal footer
├── css/                        # Modular stylesheet per section
│   ├── colors.css              # Color palette tokens (Blue family, Red highlighter, White & Grey)
│   ├── typography.css          # Font families, weights & type scale tokens
│   ├── base.css                # Reset, layout container & helpers
│   ├── header.css
│   ├── hero.css
│   ├── product-range.css
│   ├── industries.css
│   ├── about.css
│   ├── why-choose.css
│   ├── clients.css
│   ├── more-from-cosign.css
│   ├── project-enquiry.css
│   ├── footer.css
│   └── responsive.css          # Shared tablet & mobile breakpoints
└── js/                         # Modular JavaScript per feature
    ├── navigation.js           # Mobile menu + active nav state
    ├── product-tabs.js         # Product category tab filtering
    ├── industries.js           # Industry switcher
    ├── enquiry-form.js         # Sign quantity selector + form validation
    └── main.js                 # Initializes all modules on DOMContentLoaded
```

## Editing & Rebuilding

- **Styles:** Edit any file inside `css/` directly — changes apply immediately on refresh.
- **Scripts:** Edit any file inside `js/` directly — changes apply immediately on refresh.
- **HTML sections:** Edit the matching file inside `sections/`, then run:

  ```powershell
  .\build.ps1
  ```

  This regenerates `index.html` cleanly with no Node or npm dependency required.
