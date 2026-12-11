# Krishna Reddy — Portfolio v2

A data-focused personal portfolio for **Data Analyst, Data Scientist, Data Engineer, ML Engineer and Software** roles.
Hand-built with plain HTML, CSS and JavaScript — no framework, no build step, no external JS libraries.

> Live at **https://krishna-reddy.netlify.app**. Every push to `main` redeploys it automatically via Netlify.

## Highlights

- **3D data universe (Three.js)** — ~5k glowing particles morph raw cloud → 3D table → clusters → 3D bar chart; each role lens has its own formation (bars, clusters, table, neural net, code helix). Mouse parallax, click to burst. Three.js loads from a CDN on demand; falls back gracefully offline.
- **Live data-pipeline panel** — a canvas particle engine: raw points → cleaned rows → model clusters → bar chart.
- **Motion layer** — kinetic word-by-word headings, 3D tilt on cards/screenshots, magnetic buttons, cursor glow, drifting aurora. All disabled under prefers-reduced-motion.
- **Role lens** — visitors choose *Data Analyst / Data Scientist / Data Engineer / ML Engineer / Software*; the pitch,
  pipeline focus, project order ("Top match" badges) and skill groups all re-tune.
  Every view is shareable: `index.html?role=engineer` (`analyst`, `scientist`, `engineer`, `ml`, `software`).
- **Live projects from GitHub (BGVRkReddy18)** — 6 featured case studies (InsightAgent, ForecastIQ, FinGuard, ClaimSense, Churn MLOps, Student-Dropout/IEEE) with real metrics, screenshots, live demo + code links; 5 more in a compact grid.
- **Skill groups** — five cards (Languages, Analysis, ML & AI, Data Eng & Backend, Tools) with Core / Proficient / Familiar dots; relevant groups light up per role.
- **⌘K / Ctrl+K command menu**, dark/light theme (remembers choice), mobile menu, reduced-motion support, SEO + JSON-LD.

## Structure

```
index.html          All content (text, projects, timeline, certifications, contact details)
css/style.css       Design system (colour tokens at the top) + layout + responsive rules
js/hero3d.js        3D hero (Three.js particles + formations)
js/pipeline.js      Pipeline panel animation
js/viz.js           Project preview animations (feeds, hotspot grid, honeypot log)
js/main.js          Role lens, skills matrix data, command menu, theme, form, reveal effects
assets/             Résumé PDF + project screenshots (assets/projects/*.webp)
_backup_v1/         Previous version of the site (safe to exclude when deploying)
```

## Run locally

```bash
python3 -m http.server 3000
# open http://localhost:3000
```
(Double-clicking `index.html` also works.)

## Common edits

| What | Where |
|---|---|
| Project links / numbers | `index.html` → `#work`; each `<article class="project">` has its metrics, Live demo and Code links |
| Add a new project | `index.html` → copy an `<article class="project">` block; set `data-roles="engineer analyst …"` (first role = best match) |
| Skills & levels | `index.html` → `#skills` section; each tool is `<li class="tool" data-level="core|pro|fam">`; card `data-roles` controls lens highlighting |
| Role pitch text | `js/main.js` → `ROLES` |
| Accent colour | `css/style.css` → `--accent` / `--accent-rgb` (dark and light themes; currently electric blue) |
| Contact details | `index.html` → `#contact` section (the scripts read email/LinkedIn/GitHub from there) |
| Résumé | replace `assets/Krishna_Reddy_Resume.pdf` (keep the filename) |

## Deploy

**GitHub Pages:** push the folder to a repo → *Settings → Pages* → branch `main`, folder `/root`.
**Vercel / Netlify:** import the repo; no build command, output directory is the project root.

## Publishing updates (no Claude needed)

The site is live at **https://krishna-reddy.netlify.app** (hosted on Netlify).

**Automatic:** commit and push to GitHub (`main`), or edit a file on github.com. Netlify redeploys within about a minute.

**Manual (from this laptop):**
1. Edit the files: `index.html` for text, `assets/` for images and the résumé PDF.
2. Open Terminal and run:
   ```
   cd ~/Desktop/portfolio2 && ./deploy.sh
   ```
   If it asks you to log in, click **Authorize** in the browser tab that opens.
3. Check the site in a private window.

**No-terminal backup:** run nothing. Log in at app.netlify.com → krishna-reddy → **Deploys**, then drag the `_deploy` folder onto the page. To include new edits, first copy the changed files into `_deploy`.

**Contact form messages:** these arrive by email, and are also listed at app.netlify.com → krishna-reddy → **Forms**.
