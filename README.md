# portfolio

King Joshua Marcos's portfolio. Plain HTML, CSS and JS, no build step.

Live at [portfolio-ebon-pi-34.vercel.app](https://portfolio-ebon-pi-34.vercel.app).

## Two landing pages

The same portfolio pitched two ways, so an application can link the one that
fits the role:

| URL | File | Pitch |
|-----|------|-------|
| [`/`](https://portfolio-ebon-pi-34.vercel.app/) | `index.html` | Full Stack Developer: projects and case studies first, videos after |
| [`/video`](https://portfolio-ebon-pi-34.vercel.app/video) | `video.html` | AI Video Creator: product ads, launch videos and the process first, software as a cross-link |

The video page links its own resume, `resume-video.html` (AI Video Editor), printed to PDF with `python scripts/build-resume-pdf.py --video`. `/video` is a rewrite in `vercel.json`; locally, open `video.html`. Both pages
share `assets/css/home.css` and `assets/js/home.js`, and each has its own
title, description and social card (`assets/og-image.png`,
`assets/og-video.png`). The video cards are the same markup on both pages, so
an edit to one ad's copy goes in both files.

## What it is

Vanilla HTML, CSS and JS. No framework, no bundler, no `node_modules`.

- **Hero**: one orange card with the nav sitting on it, the headline on the
  left, the pitch on the right, and a numbered list along the bottom. A strip
  of shipped projects tucks under the card.
- **3D avatar**: the figure in the hero is `assets/js/avatar.js`, a stylized
  3D me built from three.js primitives (no model file). It waves on load and
  when the cursor reaches it, follows the cursor with its head, blinks and
  breathes, and renders only while the hero is on screen. The motion is
  physics, not keyframes: every joint is a damped spring stepped at a fixed
  240 Hz, gravity pulls on the arm, the hand trails the forearm by inertia,
  and limbs are capsules centred on their joints so they bend without gaps. Reduced motion
  gets one still frame. three.js is a minified local copy
  (`assets/vendor/three/three.module.min.js`, r170, MIT) loaded through an
  import map, so there's still no build step. If WebGL or the module isn't
  available, the duotone photo (`assets/hero/hero-duotone.*`) shows instead.
- **Theme toggle**: dark by default, light on request, remembered in
  `localStorage`. Every themed color is a CSS custom property redefined per
  theme. The hero and contact cards stay orange in both.
- **Videos**: every launch video is a plain `<video>` with `preload="none"`
  and a poster, so the page loads one small JPG per video until someone
  presses play, and only one plays at a time.
- **Scroll reveals**: `IntersectionObserver` toggles a class, CSS handles the
  transition. No animation library.

## Structure

`index.html`: hero → shipped strip → about → project grid → launch videos
and product ads → stack → contact.

`video.html`: hero → tools strip → about → product ads → launch videos and
Shorts → process → developer cross-link → contact.

Five case studies (ModlyAI, Holdfast, github-repo-hygiene-skill,
Grandma's Lighthouse, Marketing Skill) live on their own pages.

## Videos

`assets/videos/` holds web copies of the launch videos, re-encoded from the
masters in each project (H.264, 720p for 16:9 and 720x1280 for the vertical
Nook episodes, `+faststart`), with posters in `assets/videos/posters/`. The
ModlyAI and Holdfast caption files are copied from those projects. To add or
replace one, re-encode with any ffmpeg:

```bash
ffmpeg -i master.mp4 -vf scale=1280:-2 -c:v libx264 -preset slow -crf 27 -pix_fmt yuv420p -c:a aac -b:a 112k -movflags +faststart assets/videos/name.mp4
```

## Resume

`resume.html` is the source of truth for the resume. The web page is the page
itself; the PDF at `assets/resume/King-Joshua-Marcos-Resume.pdf` is that same
page printed through its `@media print` rules by headless Edge or Chrome, so the
two can't drift apart. The site has no build step, so the PDF is committed:

```bash
python scripts/build-resume-pdf.py
```

Re-run it and commit both files whenever the resume changes. It needs Python 3
and Edge or Chrome, nothing else.

## Running it locally

Any static file server works, since it's just HTML:

```bash
python -m http.server 4173
```

Opening `index.html` directly via `file://` also works, though a couple of
browsers restrict relative asset loading from `file://` more than an actual
server would.

## License

MIT, see [LICENSE](LICENSE).
