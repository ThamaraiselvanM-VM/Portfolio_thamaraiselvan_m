# Thamaraiselvan M — Portfolio

A cinematic, single-page scroll-story portfolio. As you scroll, the page plays like a short film in chapters. It's a static site with **no build step**: plain HTML, CSS and JS, plus three animation libraries loaded from the jsDelivr CDN ([GSAP](https://gsap.com) + ScrollTrigger, and [Lenis](https://lenis.darkroom.engineering) for smooth scrolling). It deploys to Vercel with zero config (`vercel.json` only adds clean URLs, security headers and asset caching).

## What's inside

Every file the site needs sits at the top level, so nothing gets lost when uploading:

```
index.html              markup & all content (chapters, overlays)
styles.css              look, layout, responsive + reduced-motion rules
main.js                 scroll story (GSAP/ScrollTrigger/Lenis), particles, AI particle morph, skill orbits, nav, overlays
favicon.svg             browser-tab icon
project-payments.webp   project images (7 files, all named project-*.webp)
project-cabin.webp
project-lpg.webp
project-ships.webp
project-pnl.webp
project-service.webp
project-erp.webp
resume.pdf              PLACEHOLDER resume (replace with the real one, same name)
vercel.json             clean URLs, security headers, image caching
```

The old `assets/` folder is no longer used by the page; you can delete it and don't need to upload it.
The `.claude/` folder is only for local previews; don't upload it.

## The story

| Chapter | What happens |
| --- | --- |
| **Intro** | A spot-lit processor core (your signature object) on a dark green gradient. "THAMARAISELVAN M. / ENGINEER." is wider than the screen and glitches into place. On scroll the section pins, the core flies toward you and the headline splits apart. |
| **About** | A 3D particle morph: about 2,600 glowing particles form a rotating AI **brain**. As you scroll they swirl into a **globe**, then a **chip**, then the letters **"AI"**, each with a caption. Move the mouse to tilt it, or drag to spin it. Next to it: "FIRST, A SOLID FOUNDATION.", your experience and a resume link. |
| **Skills** | Four glowing orbits, one per toolkit group (Backend, Data & AI, Production, Quality), linked by dotted lines with signals travelling between them. One orbit at a time comes into focus and shows its skill names, so labels never overlap. Focus moves on its own every few seconds. Hover a group in the legend to focus it, or click to keep it there. The round **Explore my skills** button opens the full toolkit. |
| **Work 01–04** | FinTech, Truck Cabin, LPG and Ship Management each get a chapter. The image flies in from depth out of focus, is unveiled by a sliding mask while it settles from a zoom, then holds while pinned and drifts away. While on screen it slowly drifts, a light sheen sweeps across it, and it tilts toward the mouse with a moving glare. Clicking the image or **View case study** opens an overlay. |
| **More work** | Ships P&L, Service Date Prediction and ERP as smaller cards. Their images rise out of a mask one after another, and zoom with a sheen on hover. Each card opens its own overlay. |
| **Contact** | Every particle on the page converges into a central glow behind "LET'S BUILD SOMETHING.", then your email, LinkedIn, phone and resume. |

Throughout: drifting particles and bokeh, film grain, a vignette, and a diagonal green wipe on every chapter change. A hamburger menu and wordmark sit top-left. On the right, dots show the chapter list, plus the current chapter's name and a ring that fills as you move through it.

**Motion & accessibility.** There's a skip link, visible keyboard focus, real headings, and focus moves into each overlay and back out when it closes (Esc closes). **Motion: On/Off** (bottom-left, and in the menu) turns off smooth scrolling, pinning, wipes and every animation, and leaves a readable static page. It remembers your choice, and if your system has *reduce motion* on, the site starts with motion off. If the CDN can't be reached, the site still works as a normal static page.

**Mobile.** On phones, text stacks above the visuals, the side dots are hidden, pinning is turned off and the particle count is reduced.

## Performance

The canvases render at a capped pixel ratio (1× for the full-screen particle layer, 1.25× for the rest), so high-DPI and scaled
displays don't redraw 2–4× the pixels every frame. There are no page-wide blend modes and no scroll-scrubbed blur filters.
If a device still can't keep up (frames slower than ~40 fps for two seconds), the site automatically switches to a
**low-power mode**: half the particles, 1× canvases, and the always-running CSS decorations (image drift, sheens, grain) stop.

## Personalise

1. **Hero object**: the spot-lit chip is the inline `<svg class="hero__object">` in `index.html`. To use a dramatically lit portrait instead, replace that SVG with `<img class="hero__object" src="assets/portrait.png" alt="">`. A transparent PNG on a dark background works best.
2. **Resume**: replace `resume.pdf` in the root with your real file and keep the same name.
3. **Content**: all text is in `index.html`. The skill orbits are the `GROUPS` list in `main.js`.
4. **Project images**: the seven `project-*.webp` files next to `index.html`. To swap one, replace the file and keep the same name.
5. **Colours and fonts**: edit the CSS variables at the top of `styles.css` (`--bg0`, `--bg1`, `--accent`, `--violet`, `--mint`, `--blue`, `--f-head`, `--f-body`). The canvas visuals use the matching `RGB` values near the top of `main.js`.

## Run locally

Any static server works. With Python (already installed):

```powershell
python -m http.server 5173
```

Then open http://localhost:5173.

## Deploy to Vercel (via GitHub, no Node.js needed)

1. On **github.com**, create a new repository (Public), without a README.
2. Click **"uploading an existing file"**. In File Explorer, open the `T_P` folder, press **Ctrl+A**, then **Ctrl+click** the `.claude` and `assets` folders to deselect them. Drag the selected files into the upload box.
   Check that the list shows `index.html`, `styles.css`, `main.js`, `favicon.svg`, all seven `project-*.webp` images, `resume.pdf` and `vercel.json`, then click **Commit changes**.
3. On **vercel.com**, sign in with GitHub, then choose **Add New → Project** and **Import** the repository. Set Framework Preset to **Other**, leave Build Command and Output Directory empty, and click **Deploy**.
4. To update the site later, upload the changed files to the same repository (**Add file → Upload files**). Vercel redeploys automatically.

Quick check after deploying: open `https://<your-site>.vercel.app/project-payments.webp`. If it shows the image, every image will load.
