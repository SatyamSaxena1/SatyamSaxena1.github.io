# Satyam Saxena - portfolio

https://blinkedit.me/ (also served at https://satyamsaxena1.github.io/)

A grand-hotel portfolio with a night and a day theme: an Art Deco skin of brass fittings, cream type and a neon marquee for the name, over a starry night sky (cream stationery with a sunburst by day). The sky is a plain 2D canvas; everything is plain HTML, CSS and JavaScript, so it deploys straight to GitHub Pages with no build step.

- `index.html` - landing page with the landmark-projects grid.
- `railway/index.html` - the animated Railway Vision story: timeline, labelling method, screenshots and results.
- `zettelkasten/gust/` - the gust: saved posts blow around a room and file themselves into 45 drawers. Live three.js over one still picture of the room; `tools/gust/room.py` renders that picture in Blender.
- `zettelkasten/story/` - the slip-box story: six looping scenes from a heap of saved posts to a web of ideas. Live three.js over still pictures; `tools/story/pictures.py` renders them in Blender.
- `assets/css/theme.css` - the shared design system (dark and light tokens).
- `assets/css/hotel.css` - the grand-hotel theme, layered straight after `theme.css` on every page (night/day tokens, brass buttons, neon marquee, Art Deco type). Remove that one link to get the previous look back.
- `assets/js/sky.js` - the night-sky background (seeded stars, moon, city glow, the odd shooting star; a sunburst in the day theme). No libraries; still for reduced-motion users and paused in hidden tabs.
- `assets/fonts/` - self-hosted Limelight, Marcellus, Josefin Sans, Cormorant Garamond and Caveat (Latin, from Fontsource), all SIL OFL 1.1; notices in `assets/fonts/OFL.txt`.
- `assets/js/site.js` - theme toggle, scroll reveals, counters and the screenshot lightbox.
- `assets/js/route-map.js` and `assets/data/route.json` - the interactive route map on the railway page (MapLibre, OpenStreetMap tiles, a logged 71 km GPS run between Gonda and Bahraich).
- `assets/story/` - screenshots used on the railway page (cropped and blurred where needed).

Source code for the railway system is proprietary and not published; see the documentation-only project at https://github.com/SatyamSaxena1/railway-overhead-line-detection.

- `grc/index.html` — plain-words product page for the GRC compliance platform: what it is, five edges over the usual approach, a comparison table and a pinned real-screens tour (logic in `assets/js/grc-page.js`, styles in `assets/css/grc-page.css`, numbers in `assets/data/grc-packs.json`, computed from the GRC repo).
- `assets/css/grc.css` — teal feature card and timeline accent for GRC on the landing page.
- `privacy-monitor/index.html` — warm amber/coral project story for the Privacy Monitor jailbreak beta.
- `assets/css/privacy-monitor.css` — scoped project/card/timeline palette, contrasting the main violet/blue theme.
- `repo/` — Sileo/Zebra beta repository, generated from AppBehaviorMonitor distribution sources.
